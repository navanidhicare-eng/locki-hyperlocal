import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { mapMongoDuplicateError } from '@/lib/apiResponse';
import { calculateLokiProEntitlement } from '@/lib/constants';
import { generateMemorableMemberId, generateMemorableReferralCode } from '@/lib/lineage';
import { connectMongo } from '@/lib/mongodb';
import { ActivationCodeModel } from '@/lib/models/ActivationCode';
import { BusinessListingModel } from '@/lib/models/BusinessListing';
import { MonthlyBonusPlanModel } from '@/lib/models/MonthlyBonusPlan';
import { ProviderModel } from '@/lib/models/Provider';
import { ReferralProfileModel } from '@/lib/models/ReferralProfile';
import { UserModel } from '@/lib/models/User';
import { WalletTransactionModel } from '@/lib/models/WalletTransaction';
import { WithdrawalRequestModel } from '@/lib/models/WithdrawalRequest';
import { processDueMilestoneInstallments } from '@/services/milestoneWorker';
import {
  activateProfileWithCode,
  addDaysUtc,
  adminCreditWallet,
  createUserBusinessListing,
  createWithdrawalRequest,
  ensureSuperAdminSeeded,
  generateBootstrapCodes,
  generateUserActivationCode,
  getScopedNetworkTree,
  loginUser,
  registerUser,
  reviewWithdrawalRequest,
  transferWalletFunds,
  verifyMemberLokiProEntitlement,
} from '@/services/referralService';

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  process.env.MONGODB_URI = replSet.getUri('loki_test_db');
  await connectMongo(process.env.MONGODB_URI);
  await Promise.all([
    ReferralProfileModel.syncIndexes(),
    MonthlyBonusPlanModel.syncIndexes(),
  ]);
});

beforeEach(async () => {
  await Promise.all([
    ReferralProfileModel.deleteMany({}),
    UserModel.deleteMany({}),
    ProviderModel.deleteMany({}),
    WalletTransactionModel.deleteMany({}),
    ActivationCodeModel.deleteMany({}),
    MonthlyBonusPlanModel.deleteMany({}),
    BusinessListingModel.deleteMany({}),
    WithdrawalRequestModel.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (replSet) {
    await replSet.stop();
  }
});

describe('Loki Referral, Wallet, Activation & 5-Level Bonus Engine (PM Spec)', () => {
  it('enforces strict email/phone normalization, unique indexes, 409 conflicts, and validated login', async () => {
    const admin = await ensureSuperAdminSeeded();

    const alice = await registerUser({
      name: 'Alice Partner',
      phone: '+91 98765-43210',
      email: '  Alice.Partner@Example.COM ',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });

    expect(alice.phone).toBe('+919876543210');
    expect(alice.normalizedPhone).toBe('+919876543210');
    expect(alice.email).toBe('alice.partner@example.com');
    expect(alice.status).toBe('INACTIVE');

    // Duplicate phone in different formats (0-prefixed, plain 10-digit, +91 spaced) -> 409 Phone conflict
    await expect(
      registerUser({
        name: 'Clone Phone',
        phone: '09876543210',
        email: 'other@example.com',
        password: 'password123',
        sponsorCode: admin.referralCode,
      })
    ).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/phone/i) });

    // Duplicate normalized email -> 409 Email conflict
    await expect(
      registerUser({
        name: 'Clone Email',
        phone: '9876543211',
        email: 'ALICE.PARTNER@example.com',
        password: 'password123',
        sponsorCode: admin.referralCode,
      })
    ).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/email/i) });

    // MongoDB E11000 duplicate key mapper handles race-condition unique index errors explicitly
    const mappedEmailDup = mapMongoDuplicateError({
      code: 11000,
      keyPattern: { email: 1 },
    });
    expect(mappedEmailDup?.status).toBe(409);
    expect(mappedEmailDup?.message).toMatch(/email/i);

    const mappedPhoneDup = mapMongoDuplicateError({
      code: 11000,
      keyPattern: { normalizedPhone: 1 },
    });
    expect(mappedPhoneDup?.status).toBe(409);
    expect(mappedPhoneDup?.message).toMatch(/phone/i);

    // Malformed login identifier -> 400 validation error
    await expect(loginUser('not-a-valid-phone', 'password123')).rejects.toMatchObject({
      status: 400,
    });
    await expect(loginUser('bad@email', 'password123')).rejects.toMatchObject({ status: 400 });

    // Wrong identifier or wrong password both return generic 401 Invalid credentials
    await expect(loginUser('nobody@example.com', 'password123')).rejects.toMatchObject({
      status: 401,
      message: 'Invalid credentials',
    });
    await expect(loginUser('9876543210', 'wrongpass')).rejects.toMatchObject({
      status: 401,
      message: 'Invalid credentials',
    });

    // INACTIVE user CAN log in with either email or formatted phone
    const byEmail = await loginUser('  ALICE.PARTNER@example.com ', 'password123');
    expect(byEmail._id.toString()).toBe(alice._id.toString());

    const byPhone = await loginUser('+91 98765 43210', 'password123');
    expect(byPhone._id.toString()).toBe(alice._id.toString());

    // SUSPENDED account is rejected cleanly (403)
    await ReferralProfileModel.updateOne({ _id: alice._id }, { $set: { status: 'SUSPENDED' } });
    await expect(loginUser('9876543210', 'password123')).rejects.toMatchObject({ status: 403 });
  });

  it('supports open P2P wallet transfers across any line while blocking self-transfers, negative/excess amounts, and suspended accounts', async () => {
    const admin = await ensureSuperAdminSeeded();

    // Branch A: Admin -> A -> B
    const userA = await registerUser({
      name: 'Leader A',
      phone: '9000000001',
      email: 'leadera@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });
    const userB = await registerUser({
      name: 'Downline B',
      phone: '9000000002',
      email: 'downlineb@example.com',
      password: 'password123',
      sponsorCode: userA.referralCode,
    });

    // Branch X (Side-line): Admin -> X -> Y
    const userX = await registerUser({
      name: 'Leader X',
      phone: '9000000003',
      email: 'leaderx@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });
    const userY = await registerUser({
      name: 'Sideline Y',
      phone: '9000000004',
      email: 'sideliney@example.com',
      password: 'password123',
      sponsorCode: userX.referralCode,
    });

    expect(userB.ancestors.map((a) => a.toString())).toEqual([
      admin._id.toString(),
      userA._id.toString(),
    ]);

    await adminCreditWallet({
      adminProfileId: admin._id.toString(),
      targetProfileId: userA._id.toString(),
      amount: 1000,
    });

    // Allowed: Downline transfer A -> B via Permanent ID (referralCode is rejected for transfers)
    await expect(
      transferWalletFunds({
        senderProfileId: userA._id.toString(),
        recipientIdentifier: userB.referralCode,
        amount: 400,
      })
    ).rejects.toMatchObject({ status: 404 });

    const downlineXfer = await transferWalletFunds({
      senderProfileId: userA._id.toString(),
      recipientIdentifier: userB.permanentId,
      amount: 400,
    });
    expect(downlineXfer.senderBalance).toBe(600);
    expect(downlineXfer.recipientBalance).toBe(400);

    // Allowed: Upline transfer B -> A (using formatted phone)
    const uplineXfer = await transferWalletFunds({
      senderProfileId: userB._id.toString(),
      recipientIdentifier: '9000000001',
      amount: 150,
    });
    expect(uplineXfer.senderBalance).toBe(250);
    expect(uplineXfer.recipientBalance).toBe(750);

    // Allowed: Open P2P cross-line transfers B -> Y and A -> X via Permanent ID
    const cross1 = await transferWalletFunds({
      senderProfileId: userB._id.toString(),
      recipientIdentifier: userY.permanentId,
      amount: 100,
    });
    expect(cross1.senderBalance).toBe(150);
    expect(cross1.recipientBalance).toBe(100);

    const cross2 = await transferWalletFunds({
      senderProfileId: userA._id.toString(),
      recipientIdentifier: userX.permanentId,
      amount: 200,
    });
    expect(cross2.senderBalance).toBe(550);
    expect(cross2.recipientBalance).toBe(200);

    // Blocked: Self-transfer (400)
    await expect(
      transferWalletFunds({
        senderProfileId: userA._id.toString(),
        recipientIdentifier: userA.permanentId,
        amount: 50,
      })
    ).rejects.toMatchObject({ status: 400 });

    // Blocked: Zero, negative, non-finite, or insufficient balance (400)
    await expect(
      transferWalletFunds({
        senderProfileId: userA._id.toString(),
        recipientIdentifier: userB.permanentId,
        amount: 0,
      })
    ).rejects.toMatchObject({ status: 400 });

    await expect(
      transferWalletFunds({
        senderProfileId: userA._id.toString(),
        recipientIdentifier: userB.permanentId,
        amount: -100,
      })
    ).rejects.toMatchObject({ status: 400 });

    await expect(
      transferWalletFunds({
        senderProfileId: userA._id.toString(),
        recipientIdentifier: userB.permanentId,
        amount: 99999,
      })
    ).rejects.toMatchObject({ status: 400 });

    // Blocked: Suspended receiver or suspended sender (403)
    await ReferralProfileModel.updateOne({ _id: userX._id }, { $set: { status: 'SUSPENDED' } });
    await expect(
      transferWalletFunds({
        senderProfileId: userA._id.toString(),
        recipientIdentifier: userX.permanentId,
        amount: 50,
      })
    ).rejects.toMatchObject({ status: 403 });

    await expect(
      transferWalletFunds({
        senderProfileId: userX._id.toString(),
        recipientIdentifier: userA.permanentId,
        amount: 50,
      })
    ).rejects.toMatchObject({ status: 403 });

    const freshA = await ReferralProfileModel.findById(userA._id).lean();
    const freshB = await ReferralProfileModel.findById(userB._id).lean();
    const freshX = await ReferralProfileModel.findById(userX._id).lean();
    const freshY = await ReferralProfileModel.findById(userY._id).lean();
    expect(freshA?.walletBalance).toBe(550);
    expect(freshB?.walletBalance).toBe(150);
    expect(freshX?.walletBalance).toBe(200);
    expect(freshY?.walletBalance).toBe(100);

    // Verify paired TRANSFER_OUT / TRANSFER_IN ledger rows exist for cross-line P2P transfer
    const crossTxOut = await WalletTransactionModel.findOne({
      profileId: userB._id,
      type: 'TRANSFER_OUT',
      relatedProfileId: userY._id,
    }).lean();
    const crossTxIn = await WalletTransactionModel.findOne({
      profileId: userY._id,
      type: 'TRANSFER_IN',
      relatedProfileId: userB._id,
    }).lean();
    expect(crossTxOut?.amount).toBe(100);
    expect(crossTxIn?.amount).toBe(100);
  });

  it('prevents duplicate/invalid ACT-XXXXXXXX redemption, concurrent double-redeem, and enforces balance/suspension guards', async () => {
    const admin = await ensureSuperAdminSeeded();
    const [boot1, boot2, boot3] = await generateBootstrapCodes(admin._id.toString(), 3);
    expect(boot1.code).toMatch(/^ACT[A-Z0-9]{8}$/);

    const u1 = await registerUser({
      name: 'Partner One',
      phone: '9111111111',
      email: 'p1@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });
    const u2 = await registerUser({
      name: 'Partner Two',
      phone: '9111111112',
      email: 'p2@example.com',
      password: 'password123',
      sponsorCode: u1.referralCode,
    });
    const u3 = await registerUser({
      name: 'Partner Three',
      phone: '9111111113',
      email: 'p3@example.com',
      password: 'password123',
      sponsorCode: u1.referralCode,
    });

    // Insufficient balance (< ₹1,000) fails with 400
    await expect(generateUserActivationCode(u1._id.toString())).rejects.toMatchObject({
      status: 400,
    });

    // SUSPENDED account cannot generate or redeem codes
    await ReferralProfileModel.updateOne({ _id: u3._id }, { $set: { status: 'SUSPENDED' } });
    await expect(generateUserActivationCode(u3._id.toString())).rejects.toMatchObject({
      status: 403,
    });
    await expect(activateProfileWithCode(u3._id.toString(), boot1.code)).rejects.toMatchObject({
      status: 403,
    });
    await ReferralProfileModel.updateOne({ _id: u3._id }, { $set: { status: 'INACTIVE' } });

    await expect(
      activateProfileWithCode(u1._id.toString(), 'ACTINVALID999')
    ).rejects.toMatchObject({ status: 400 });

    const act1 = await activateProfileWithCode(u1._id.toString(), boot1.code);
    expect(act1.profile.status).toBe('ACTIVE');
    expect(act1.code.status).toBe('USED');

    // Duplicate sequential redemption of USED code fails
    await expect(activateProfileWithCode(u2._id.toString(), boot1.code)).rejects.toMatchObject({
      status: 400,
    });

    // Already-active profile fails AND keeps boot2 UNUSED
    await expect(activateProfileWithCode(u1._id.toString(), boot2.code)).rejects.toMatchObject({
      status: 409,
    });
    const untouchedBoot2 = await ActivationCodeModel.findOne({ code: boot2.code }).lean();
    expect(untouchedBoot2?.status).toBe('UNUSED');

    // Concurrent double-redemption race: only 1 succeeds, 1 fails, L1 payout credited once
    const raceResults = await Promise.allSettled([
      activateProfileWithCode(u2._id.toString(), boot3.code),
      activateProfileWithCode(u3._id.toString(), boot3.code),
    ]);
    const fulfilled = raceResults.filter((r) => r.status === 'fulfilled');
    const rejected = raceResults.filter((r) => r.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    await adminCreditWallet({
      adminProfileId: admin._id.toString(),
      targetProfileId: u1._id.toString(),
      amount: 1200,
    });
    const userCode = await generateUserActivationCode(u1._id.toString());
    expect(userCode.code).toMatch(/^ACT[A-Z0-9]{8}$/);
    expect(userCode.status).toBe('UNUSED');
    const u1After = await ReferralProfileModel.findById(u1._id).lean();
    // 200 (one winner of u2/u3 L1) + 1200 admin credit - 1000 code gen = 400
    expect(u1After?.walletBalance).toBe(400);
  });

  it('credits exact L1-L5 instant payouts (200/50/30/20/10) and increments levelCounts', async () => {
    const admin = await ensureSuperAdminSeeded();
    const chain = [admin];

    let parentCode = admin.referralCode;
    for (let i = 1; i <= 6; i++) {
      const u = await registerUser({
        name: `User L${i}`,
        phone: `920000000${i}`,
        email: `userl${i}@example.com`,
        password: 'password123',
        sponsorCode: parentCode,
      });
      chain.push(u);
      parentCode = u.referralCode;
    }

    const [bootCode] = await generateBootstrapCodes(admin._id.toString(), 1);
    const u6 = chain[6];
    const res = await activateProfileWithCode(u6._id.toString(), bootCode.code);
    expect(res.instantPayouts).toHaveLength(5);

    const fresh = await Promise.all(
      chain.map((u) => ReferralProfileModel.findById(u._id).lean())
    );

    expect(fresh[0]?.walletBalance).toBe(0);
    expect(fresh[1]?.walletBalance).toBe(10);
    expect(fresh[1]?.levelCounts.l5).toBe(1);
    expect(fresh[2]?.walletBalance).toBe(20);
    expect(fresh[2]?.levelCounts.l4).toBe(1);
    expect(fresh[3]?.walletBalance).toBe(30);
    expect(fresh[3]?.levelCounts.l3).toBe(1);
    expect(fresh[4]?.walletBalance).toBe(50);
    expect(fresh[4]?.levelCounts.l2).toBe(1);
    expect(fresh[5]?.walletBalance).toBe(200);
    expect(fresh[5]?.levelCounts.l1).toBe(1);
    expect(fresh[6]?.walletBalance).toBe(0);
  });

  it('unlocks L1 MonthlyBonusPlan once at 25 active and pays 12 x 30-day installments idempotently', async () => {
    const admin = await ensureSuperAdminSeeded();
    const sponsor = await registerUser({
      name: 'Milestone Sponsor',
      phone: '9300000000',
      email: 'milestone@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });
    const [sponsorBoot] = await generateBootstrapCodes(admin._id.toString(), 1);
    await activateProfileWithCode(sponsor._id.toString(), sponsorBoot.code);

    const childBoots = await generateBootstrapCodes(admin._id.toString(), 26);

    for (let i = 0; i < 26; i++) {
      const child = await registerUser({
        name: `Child ${i + 1}`,
        phone: `93100000${String(i).padStart(2, '0')}`,
        email: `child${i + 1}@example.com`,
        password: 'password123',
        sponsorCode: sponsor.referralCode,
      });
      await activateProfileWithCode(child._id.toString(), childBoots[i].code);
    }

    const plans = await MonthlyBonusPlanModel.find({ profileId: sponsor._id }).lean();
    expect(plans).toHaveLength(1);
    expect(plans[0].levelReached).toBe(1);
    expect(plans[0].monthlyAmount).toBe(1000);
    expect(plans[0].monthsTotal).toBe(12);
    expect(plans[0].monthsPaid).toBe(0);
    expect(plans[0].status).toBe('ACTIVE');

    let sponsorFresh = await ReferralProfileModel.findById(sponsor._id).lean();
    expect(sponsorFresh?.walletBalance).toBe(5200);
    expect(sponsorFresh?.levelCounts.l1).toBe(26);

    let currentDue = new Date(plans[0].nextPayoutDate!);
    for (let month = 1; month <= 12; month++) {
      // Simulate concurrent double cron trigger on month 1
      if (month === 1) {
        const [r1, r2] = await Promise.all([
          processDueMilestoneInstallments(currentDue),
          processDueMilestoneInstallments(currentDue),
        ]);
        expect(r1.processedPlans + r2.processedPlans).toBe(1);
        expect(r1.totalCreditedAmount + r2.totalCreditedAmount).toBe(1000);
      } else {
        const summary = await processDueMilestoneInstallments(currentDue);
        expect(summary.processedPlans).toBe(1);
        expect(summary.totalCreditedAmount).toBe(1000);
      }

      const dup = await processDueMilestoneInstallments(currentDue);
      expect(dup.processedPlans).toBe(0);

      currentDue = addDaysUtc(currentDue, 30);
    }

    // Verify 12 MONTHLY_BONUS passbook entries (1/12 .. 12/12) and zero withdrawal entries
    const bonusTxs = await WalletTransactionModel.find({
      profileId: sponsor._id,
      type: 'MONTHLY_BONUS',
    })
      .sort({ createdAt: 1 })
      .lean();
    expect(bonusTxs).toHaveLength(12);
    expect(bonusTxs[0].note).toContain('1/12');
    expect(bonusTxs[11].note).toContain('12/12');
    expect(bonusTxs.every((t) => t.direction === 'CREDIT' && t.amount === 1000)).toBe(true);

    const month13 = await processDueMilestoneInstallments(currentDue);
    expect(month13.processedPlans).toBe(0);

    const completedPlan = await MonthlyBonusPlanModel.findById(plans[0]._id).lean();
    expect(completedPlan?.monthsPaid).toBe(12);
    expect(completedPlan?.status).toBe('COMPLETED');
    expect(completedPlan?.nextPayoutDate).toBeNull();

    sponsorFresh = await ReferralProfileModel.findById(sponsor._id).lean();
    expect(sponsorFresh?.walletBalance).toBe(17200);
  });

  it('auto-activates pending Loki business listings (isActive/isVisible) and refunds rejected withdrawals', async () => {
    const admin = await ensureSuperAdminSeeded();
    const partner = await registerUser({
      name: 'Raju Auto & Kirana',
      phone: '9400000001',
      email: 'raju@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });

    const pendingListing = await createUserBusinessListing(partner._id.toString(), {
      businessName: 'Raju Kirana & Auto Works',
      businessType: 'shop',
      categoryId: 'cat_shops',
      categoryName: 'Local Shops & Kirana',
      subCategoryId: 'sub_kirana',
      subCategoryName: 'Daily Essentials & Groceries',
      mandal: 'Chodavaram',
      address: 'Main Road, Chodavaram',
    });

    expect(pendingListing.status).toBe('PENDING_ACTIVATION');
    expect(pendingListing.isActive).toBe(false);
    expect(pendingListing.isVisible).toBe(false);

    const providerBefore = await ProviderModel.findOne({
      id: pendingListing.lokiProviderId,
    }).lean();
    expect(providerBefore?.kycStatus).toBe('pending');
    expect(providerBefore?.subscriptionStatus).toBe('unpaid');

    const [boot] = await generateBootstrapCodes(admin._id.toString(), 1);
    const act = await activateProfileWithCode(partner._id.toString(), boot.code);
    expect(act.activatedListingsCount).toBe(1);

    const activeListing = await BusinessListingModel.findById(pendingListing._id).lean();
    expect(activeListing?.status).toBe('ACTIVE');
    expect(activeListing?.isActive).toBe(true);
    expect(activeListing?.isVisible).toBe(true);

    const providerAfter = await ProviderModel.findOne({
      id: pendingListing.lokiProviderId,
    }).lean();
    expect(providerAfter?.kycStatus).toBe('approved');
    expect(providerAfter?.subscriptionStatus).toBe('active');
    expect(providerAfter?.isOnline).toBe(true);
    expect(providerAfter?.isActive).toBe(true);
    expect(providerAfter?.isVisible).toBe(true);
    expect(providerAfter?.businesses?.[0]?.status).toBe('approved');

    await adminCreditWallet({
      adminProfileId: admin._id.toString(),
      targetProfileId: partner._id.toString(),
      amount: 500,
    });
    const wdr = await createWithdrawalRequest({
      profileId: partner._id.toString(),
      amount: 300,
      payoutMethod: 'UPI',
      payoutDetails: 'raju@upi',
    });

    let freshPartner = await ReferralProfileModel.findById(partner._id).lean();
    expect(freshPartner?.walletBalance).toBe(200);

    await reviewWithdrawalRequest({
      adminProfileId: admin._id.toString(),
      withdrawalId: wdr._id.toString(),
      decision: 'REJECTED',
      note: 'Invalid UPI handle',
    });

    freshPartner = await ReferralProfileModel.findById(partner._id).lean();
    expect(freshPartner?.walletBalance).toBe(500);
  });

  it('activates pre-existing Loki providers matched by phone or email on code redemption', async () => {
    const admin = await ensureSuperAdminSeeded();

    // Existing Loki provider created prior to referral registration (matched by phone)
    await ProviderModel.create({
      id: 'prv_existing_auto',
      name: 'Suresh Auto Services',
      phone: '9555555555',
      email: 'suresh.auto@example.com',
      role: 'provider',
      category: 'cat_services',
      kycStatus: 'pending',
      subscriptionStatus: 'unpaid',
      isOnline: false,
      isActive: false,
      isVisible: false,
      businesses: [
        {
          id: 'biz_suresh_1',
          name: 'Suresh Auto',
          tradeCategory: 'cat_services',
          status: 'pending_activation',
          isActive: false,
        },
      ],
    });

    const suresh = await registerUser({
      name: 'Suresh Driver',
      phone: '+91 95555-55555',
      email: 'suresh.auto@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });

    const [boot] = await generateBootstrapCodes(admin._id.toString(), 1);
    const act = await activateProfileWithCode(suresh._id.toString(), boot.code);
    expect(act.activatedListingsCount).toBe(1);

    const syncedProvider = await ProviderModel.findOne({ id: 'prv_existing_auto' }).lean();
    expect(syncedProvider?.isActive).toBe(true);
    expect(syncedProvider?.isVisible).toBe(true);
    expect(syncedProvider?.kycStatus).toBe('approved');
    expect(syncedProvider?.subscriptionStatus).toBe('active');
    expect(syncedProvider?.isOnline).toBe(true);
    expect(syncedProvider?.businesses?.[0]?.status).toBe('approved');
    expect(syncedProvider?.businesses?.[0]?.isActive).toBe(true);
  });

  it('supersedes active L1 bonus plan when L2 completes mid-cycle and pays L2 for 12 fresh months', async () => {
    const admin = await ensureSuperAdminSeeded();
    const sponsor = await registerUser({
      name: 'Upgrade Sponsor',
      phone: '9600000000',
      email: 'upgrade-sponsor@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });
    const [sponsorBoot] = await generateBootstrapCodes(admin._id.toString(), 1);
    await activateProfileWithCode(sponsor._id.toString(), sponsorBoot.code);

    const childBoots = await generateBootstrapCodes(admin._id.toString(), 26);
    let firstChildId = '';
    let firstChildCode = '';

    for (let i = 0; i < 25; i++) {
      const child = await registerUser({
        name: `Upgrade Child ${i + 1}`,
        phone: `96100000${String(i).padStart(2, '0')}`,
        email: `upchild${i + 1}@example.com`,
        password: 'password123',
        sponsorCode: sponsor.referralCode,
      });
      if (i === 0) {
        firstChildId = child._id.toString();
        firstChildCode = child.referralCode;
      }
      await activateProfileWithCode(child._id.toString(), childBoots[i].code);
    }
    expect(firstChildId).toBeTruthy();

    const l1Initial = await MonthlyBonusPlanModel.findOne({
      profileId: sponsor._id,
      levelReached: 1,
    }).lean();
    expect(l1Initial?.status).toBe('ACTIVE');
    expect(l1Initial?.monthlyAmount).toBe(1000);

    // Pay 3 monthly installments of L1 (3 x 1000 = 3000)
    let dueDate = new Date(l1Initial!.nextPayoutDate!);
    for (let month = 1; month <= 3; month++) {
      const res = await processDueMilestoneInstallments(dueDate);
      expect(res.processedPlans).toBe(1);
      expect(res.totalCreditedAmount).toBe(1000);
      dueDate = addDaysUtc(dueDate, 30);
    }

    // Complete L2 (625 active at depth 2) mid-cycle via 1 real L2 activation
    await ReferralProfileModel.updateOne(
      { _id: sponsor._id },
      { $set: { 'levelCounts.l2': 624 } }
    );
    const grandchild = await registerUser({
      name: 'Grandchild 625',
      phone: '9620000625',
      email: 'grandchild625@example.com',
      password: 'password123',
      sponsorCode: firstChildCode,
    });
    const actL2 = await activateProfileWithCode(grandchild._id.toString(), childBoots[25].code);
    expect(actL2.unlockedMilestones.some((m) => m.levelReached === 2 && m.monthlyAmount === 2000)).toBe(true);

    const l1Superseded = await MonthlyBonusPlanModel.findOne({
      profileId: sponsor._id,
      levelReached: 1,
    }).lean();
    expect(l1Superseded?.status).toBe('SUPERSEDED');
    expect(l1Superseded?.supersededByLevel).toBe(2);
    expect(l1Superseded?.monthsPaid).toBe(3);
    expect(l1Superseded?.nextPayoutDate).toBeNull();

    const l2Active = await MonthlyBonusPlanModel.findOne({
      profileId: sponsor._id,
      levelReached: 2,
    }).lean();
    expect(l2Active?.status).toBe('ACTIVE');
    expect(l2Active?.monthlyAmount).toBe(2000);
    expect(l2Active?.monthsPaid).toBe(0);
    expect(l2Active?.monthsTotal).toBe(12);
    expect(l2Active?.nextPayoutDate).not.toBeNull();

    // Advance 12 cycles from L2's start date: only L2 credits (12 x 2000 = 24000)
    let l2Due = new Date(l2Active!.nextPayoutDate!);
    for (let month = 1; month <= 12; month++) {
      const res = await processDueMilestoneInstallments(l2Due);
      expect(res.processedPlans).toBe(1);
      expect(res.totalCreditedAmount).toBe(2000);
      l2Due = addDaysUtc(l2Due, 30);
    }

    const extraRun = await processDueMilestoneInstallments(l2Due);
    expect(extraRun.processedPlans).toBe(0);

    const l1Txs = await WalletTransactionModel.find({
      profileId: sponsor._id,
      type: 'MONTHLY_BONUS',
      levelDepth: 1,
    }).lean();
    const l2Txs = await WalletTransactionModel.find({
      profileId: sponsor._id,
      type: 'MONTHLY_BONUS',
      levelDepth: 2,
    }).lean();
    expect(l1Txs).toHaveLength(3);
    expect(l2Txs).toHaveLength(12);

    const sponsorAfterAll = await ReferralProfileModel.findById(sponsor._id).lean();
    // 25*200 (L1 instant) + 50 (L2 instant) + 3*1000 (L1 monthly) + 12*2000 (L2 monthly) = 32050
    expect(sponsorAfterAll?.walletBalance).toBe(32050);

    const l2Completed = await MonthlyBonusPlanModel.findById(l2Active!._id).lean();
    expect(l2Completed?.status).toBe('COMPLETED');
    expect(l2Completed?.monthsPaid).toBe(12);
    expect(l2Completed?.nextPayoutDate).toBeNull();
  });

  it('records lower-level milestones as SUPERSEDED if a higher level already exists and blocks stale cron credits', async () => {
    const admin = await ensureSuperAdminSeeded();
    const sponsor = await registerUser({
      name: 'Reverse Order Sponsor',
      phone: '9650000000',
      email: 'reverse-sponsor@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });
    const [boot1, boot2] = await generateBootstrapCodes(admin._id.toString(), 2);
    await activateProfileWithCode(sponsor._id.toString(), boot1.code);

    const futureDate = addDaysUtc(new Date(), 30);
    await MonthlyBonusPlanModel.create({
      profileId: sponsor._id,
      levelReached: 2,
      monthlyAmount: 2000,
      monthsTotal: 12,
      monthsPaid: 0,
      nextPayoutDate: futureDate,
      lastPayoutAt: null,
      status: 'ACTIVE',
      unlockedAt: new Date(),
    });

    await ReferralProfileModel.updateOne(
      { _id: sponsor._id },
      { $set: { 'levelCounts.l1': 24 } }
    );

    const child25 = await registerUser({
      name: 'Child 25 Reverse',
      phone: '9650000025',
      email: 'child25rev@example.com',
      password: 'password123',
      sponsorCode: sponsor.referralCode,
    });
    const act = await activateProfileWithCode(child25._id.toString(), boot2.code);
    expect(act.unlockedMilestones).toHaveLength(0);

    const l1Plan = await MonthlyBonusPlanModel.findOne({
      profileId: sponsor._id,
      levelReached: 1,
    }).lean();
    expect(l1Plan?.status).toBe('SUPERSEDED');
    expect(l1Plan?.supersededByLevel).toBe(2);
    expect(l1Plan?.nextPayoutDate).toBeNull();

    // DB partial unique index blocks forcing L1 ACTIVE while L2 is ACTIVE
    await expect(
      MonthlyBonusPlanModel.updateOne(
        { _id: l1Plan!._id },
        { $set: { status: 'ACTIVE', nextPayoutDate: new Date(Date.now() - 60_000) } }
      )
    ).rejects.toThrow(/uniq_active_bonus_per_profile/);

    // Even if L2 is already COMPLETED and a stale L1 row was left ACTIVE, cron marks L1 SUPERSEDED instead of paying
    await MonthlyBonusPlanModel.updateOne(
      { profileId: sponsor._id, levelReached: 2 },
      { $set: { status: 'COMPLETED', monthsPaid: 12, nextPayoutDate: null } }
    );
    await MonthlyBonusPlanModel.updateOne(
      { _id: l1Plan!._id },
      { $set: { status: 'ACTIVE', nextPayoutDate: new Date(Date.now() - 60_000) } }
    );
    const cronRes = await processDueMilestoneInstallments(new Date());
    expect(cronRes.processedPlans).toBe(0);
    expect(cronRes.totalCreditedAmount).toBe(0);

    const cleanedL1 = await MonthlyBonusPlanModel.findById(l1Plan!._id).lean();
    expect(cleanedL1?.status).toBe('SUPERSEDED');
    expect(cleanedL1?.supersededByLevel).toBe(2);
    expect(cleanedL1?.nextPayoutDate).toBeNull();
  });

  it('handles full consecutive upgrades L1 -> L2 -> L3 -> L4 -> L5 with at most one ACTIVE plan at all times', async () => {
    const admin = await ensureSuperAdminSeeded();
    const sponsor = await registerUser({
      name: 'Full Ladder Sponsor',
      phone: '9700000000',
      email: 'full-ladder@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });
    const d1 = await registerUser({
      name: 'Depth 1 Node',
      phone: '9700000001',
      email: 'd1@example.com',
      password: 'password123',
      sponsorCode: sponsor.referralCode,
    });
    const d2 = await registerUser({
      name: 'Depth 2 Node',
      phone: '9700000002',
      email: 'd2@example.com',
      password: 'password123',
      sponsorCode: d1.referralCode,
    });
    const d3 = await registerUser({
      name: 'Depth 3 Node',
      phone: '9700000003',
      email: 'd3@example.com',
      password: 'password123',
      sponsorCode: d2.referralCode,
    });
    const d4 = await registerUser({
      name: 'Depth 4 Node',
      phone: '9700000004',
      email: 'd4@example.com',
      password: 'password123',
      sponsorCode: d3.referralCode,
    });

    const codes = await generateBootstrapCodes(admin._id.toString(), 10);
    await activateProfileWithCode(sponsor._id.toString(), codes[0].code);
    await activateProfileWithCode(d1._id.toString(), codes[1].code);
    await activateProfileWithCode(d2._id.toString(), codes[2].code);
    await activateProfileWithCode(d3._id.toString(), codes[3].code);
    await activateProfileWithCode(d4._id.toString(), codes[4].code);

    // Helper verifying at most 1 ACTIVE plan exists for sponsor at all times
    async function expectSingleActivePlan(expectedLevel: number, expectedAmount: number) {
      const allPlans = await MonthlyBonusPlanModel.find({ profileId: sponsor._id })
        .sort({ levelReached: 1 })
        .lean();
      const activeOnes = allPlans.filter((p) => p.status === 'ACTIVE');
      expect(activeOnes).toHaveLength(1);
      expect(activeOnes[0].levelReached).toBe(expectedLevel);
      expect(activeOnes[0].monthlyAmount).toBe(expectedAmount);
      return activeOnes[0];
    }

    // 1) Unlock L1 (25) -> pay 2 installments (2 x 1000 = 2000)
    await ReferralProfileModel.updateOne({ _id: sponsor._id }, { $set: { 'levelCounts.l1': 24 } });
    const l1Trigger = await registerUser({
      name: 'L1 Trigger',
      phone: '9700000101',
      email: 'l1t@example.com',
      password: 'password123',
      sponsorCode: sponsor.referralCode,
    });
    await activateProfileWithCode(l1Trigger._id.toString(), codes[5].code);
    let currentPlan = await expectSingleActivePlan(1, 1000);
    let due = new Date(currentPlan.nextPayoutDate!);
    for (let m = 0; m < 2; m++) {
      const res = await processDueMilestoneInstallments(due);
      expect(res.processedPlans).toBe(1);
      expect(res.totalCreditedAmount).toBe(1000);
      due = addDaysUtc(due, 30);
    }

    // 2) Unlock L2 (625) -> L1 becomes SUPERSEDED(2), pay 3 installments of L2 (3 x 2000 = 6000)
    await ReferralProfileModel.updateOne({ _id: sponsor._id }, { $set: { 'levelCounts.l2': 624 } });
    const l2Trigger = await registerUser({
      name: 'L2 Trigger',
      phone: '9700000102',
      email: 'l2t@example.com',
      password: 'password123',
      sponsorCode: d1.referralCode,
    });
    await activateProfileWithCode(l2Trigger._id.toString(), codes[6].code);
    currentPlan = await expectSingleActivePlan(2, 2000);
    due = new Date(currentPlan.nextPayoutDate!);
    for (let m = 0; m < 3; m++) {
      const res = await processDueMilestoneInstallments(due);
      expect(res.processedPlans).toBe(1);
      expect(res.totalCreditedAmount).toBe(2000);
      due = addDaysUtc(due, 30);
    }

    // 3) Unlock L3 (15625) -> L2 becomes SUPERSEDED(3), pay 1 installment of L3 (5000)
    await ReferralProfileModel.updateOne({ _id: sponsor._id }, { $set: { 'levelCounts.l3': 15624 } });
    const l3Trigger = await registerUser({
      name: 'L3 Trigger',
      phone: '9700000103',
      email: 'l3t@example.com',
      password: 'password123',
      sponsorCode: d2.referralCode,
    });
    await activateProfileWithCode(l3Trigger._id.toString(), codes[7].code);
    currentPlan = await expectSingleActivePlan(3, 5000);
    due = new Date(currentPlan.nextPayoutDate!);
    const l3Res = await processDueMilestoneInstallments(due);
    expect(l3Res.processedPlans).toBe(1);
    expect(l3Res.totalCreditedAmount).toBe(5000);

    // 4) Unlock L4 (390625) -> L3 becomes SUPERSEDED(4), pay 4 installments of L4 (4 x 10000 = 40000)
    await ReferralProfileModel.updateOne({ _id: sponsor._id }, { $set: { 'levelCounts.l4': 390624 } });
    const l4Trigger = await registerUser({
      name: 'L4 Trigger',
      phone: '9700000104',
      email: 'l4t@example.com',
      password: 'password123',
      sponsorCode: d3.referralCode,
    });
    await activateProfileWithCode(l4Trigger._id.toString(), codes[8].code);
    currentPlan = await expectSingleActivePlan(4, 10000);
    due = new Date(currentPlan.nextPayoutDate!);
    for (let m = 0; m < 4; m++) {
      const res = await processDueMilestoneInstallments(due);
      expect(res.processedPlans).toBe(1);
      expect(res.totalCreditedAmount).toBe(10000);
      due = addDaysUtc(due, 30);
    }

    // 5) Unlock L5 (9765625) -> L4 becomes SUPERSEDED(5), pay full 12 installments of L5 (12 x 50000 = 600000)
    await ReferralProfileModel.updateOne({ _id: sponsor._id }, { $set: { 'levelCounts.l5': 9765624 } });
    const l5Trigger = await registerUser({
      name: 'L5 Trigger',
      phone: '9700000105',
      email: 'l5t@example.com',
      password: 'password123',
      sponsorCode: d4.referralCode,
    });
    await activateProfileWithCode(l5Trigger._id.toString(), codes[9].code);
    currentPlan = await expectSingleActivePlan(5, 50000);

    // Partial unique index guard: DB rejects inserting a second ACTIVE plan on a different level
    const guardPartner = await registerUser({
      name: 'Index Guard Partner',
      phone: '9700000999',
      email: 'index-guard@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });
    await MonthlyBonusPlanModel.create({
      profileId: guardPartner._id,
      levelReached: 5,
      monthlyAmount: 50000,
      monthsTotal: 12,
      monthsPaid: 0,
      nextPayoutDate: addDaysUtc(new Date(), 30),
      status: 'ACTIVE',
      unlockedAt: new Date(),
    });
    await expect(
      MonthlyBonusPlanModel.create({
        profileId: guardPartner._id,
        levelReached: 1,
        monthlyAmount: 1000,
        monthsTotal: 12,
        monthsPaid: 0,
        nextPayoutDate: addDaysUtc(new Date(), 30),
        status: 'ACTIVE',
        unlockedAt: new Date(),
      })
    ).rejects.toThrow(/uniq_active_bonus_per_profile/);
    await MonthlyBonusPlanModel.deleteMany({ profileId: guardPartner._id });

    due = new Date(currentPlan.nextPayoutDate!);
    for (let m = 0; m < 12; m++) {
      const res = await processDueMilestoneInstallments(due);
      expect(res.processedPlans).toBe(1);
      expect(res.totalCreditedAmount).toBe(50000);
      due = addDaysUtc(due, 30);
    }

    const finalExtraRun = await processDueMilestoneInstallments(due);
    expect(finalExtraRun.processedPlans).toBe(0);

    const plansFinal = await MonthlyBonusPlanModel.find({ profileId: sponsor._id })
      .sort({ levelReached: 1 })
      .lean();
    expect(plansFinal).toHaveLength(5);
    expect(plansFinal.map((p) => [p.levelReached, p.status, p.monthsPaid, p.supersededByLevel ?? null])).toEqual([
      [1, 'SUPERSEDED', 2, 2],
      [2, 'SUPERSEDED', 3, 3],
      [3, 'SUPERSEDED', 1, 4],
      [4, 'SUPERSEDED', 4, 5],
      [5, 'COMPLETED', 12, null],
    ]);

    const bonusTxs = await WalletTransactionModel.find({
      profileId: sponsor._id,
      type: 'MONTHLY_BONUS',
    }).lean();
    const totalBonusPaid = bonusTxs.reduce((sum, t) => sum + t.amount, 0);
    expect(totalBonusPaid).toBe(2 * 1000 + 3 * 2000 + 1 * 5000 + 4 * 10000 + 12 * 50000);
  });

  it('preserves COMPLETED L1 status when L2 unlocks after L1 finishes all 12 months', async () => {
    const admin = await ensureSuperAdminSeeded();
    const sponsor = await registerUser({
      name: 'Completed Then Upgrade Sponsor',
      phone: '9750000000',
      email: 'comp-up@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });
    const d1 = await registerUser({
      name: 'Comp D1',
      phone: '9750000001',
      email: 'comp-d1@example.com',
      password: 'password123',
      sponsorCode: sponsor.referralCode,
    });
    const [b0, b1, b2, b3] = await generateBootstrapCodes(admin._id.toString(), 4);
    await activateProfileWithCode(sponsor._id.toString(), b0.code);
    await activateProfileWithCode(d1._id.toString(), b1.code);

    await ReferralProfileModel.updateOne({ _id: sponsor._id }, { $set: { 'levelCounts.l1': 24 } });
    const c25 = await registerUser({
      name: 'Comp L1 25',
      phone: '9750000025',
      email: 'comp-25@example.com',
      password: 'password123',
      sponsorCode: sponsor.referralCode,
    });
    await activateProfileWithCode(c25._id.toString(), b2.code);

    const l1 = await MonthlyBonusPlanModel.findOne({ profileId: sponsor._id, levelReached: 1 }).lean();
    let due = new Date(l1!.nextPayoutDate!);
    for (let m = 0; m < 12; m++) {
      await processDueMilestoneInstallments(due);
      due = addDaysUtc(due, 30);
    }

    // Unlock L2 after L1 is already COMPLETED
    await ReferralProfileModel.updateOne({ _id: sponsor._id }, { $set: { 'levelCounts.l2': 624 } });
    const l2Child = await registerUser({
      name: 'Comp L2 625',
      phone: '9750000625',
      email: 'comp-625@example.com',
      password: 'password123',
      sponsorCode: d1.referralCode,
    });
    await activateProfileWithCode(l2Child._id.toString(), b3.code);

    const plans = await MonthlyBonusPlanModel.find({ profileId: sponsor._id })
      .sort({ levelReached: 1 })
      .lean();
    expect(plans).toHaveLength(2);
    expect(plans[0].status).toBe('COMPLETED');
    expect(plans[0].monthsPaid).toBe(12);
    expect(plans[1].levelReached).toBe(2);
    expect(plans[1].status).toBe('ACTIVE');
    expect(plans[1].monthlyAmount).toBe(2000);
    expect(plans[1].monthsPaid).toBe(0);
  });

  it('assigns memorable immutable LKI- Member IDs free of 0/O/1/I/L and retries collisions cleanly', async () => {
    const admin = await ensureSuperAdminSeeded();

    for (const sampleName of ['Ravi Kumar', 'Sunitha Devi', 'Oli Ila 01', 'A']) {
      const pid = generateMemorableMemberId(sampleName);
      const rcode = generateMemorableReferralCode(sampleName);
      expect(pid).toMatch(/^LKI[A-HJ-KMNP-Z]{4}[2-9]{2}$/);
      expect(rcode).toMatch(/^[A-Z]{4}[2-9]{4}$/);
      expect(pid).not.toContain('-');
      expect(rcode).not.toContain('-');
      expect(rcode).not.toMatch(/^REF/);
    }

    const p1 = await registerUser({
      name: 'Ravi Kumar',
      phone: '9811111111',
      email: 'ravi1@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });
    const p2 = await registerUser({
      name: 'Ravi Kumar',
      phone: '9822222222',
      email: 'ravi2@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });

    expect(p1.permanentId).toMatch(/^LKI[A-HJ-KMNP-Z]{4}[2-9]{2,3}$/);
    expect(p1.referralCode).toMatch(/^RAVI[2-9]{4,5}$/);
    expect(p1.permanentId).not.toBe(p1.referralCode);
    expect(p2.permanentId).toMatch(/^LKI[A-HJ-KMNP-Z]{4}[2-9]{2,3}$/);
    expect(p2.referralCode).toMatch(/^RAVI[2-9]{4,5}$/);
    expect(p1.permanentId).not.toBe(p2.permanentId);
    expect(p1.referralCode).not.toBe(p2.referralCode);

    // Permanent ID cannot be used as sponsor referralCode
    await expect(
      registerUser({
        name: 'Wrong Code Use',
        phone: '9811111177',
        email: 'wrongcode@example.com',
        password: 'password123',
        sponsorCode: p1.permanentId,
      })
    ).rejects.toMatchObject({ status: 400 });

    // Immutability guard: Mongoose ignores attempts to mutate `permanentId` or `referralCode` via save()
    const doc = await ReferralProfileModel.findById(p1._id);
    doc!.permanentId = 'LKIHACK99';
    doc!.referralCode = 'RAVIHACK99';
    await doc!.save();
    const fresh = await ReferralProfileModel.findById(p1._id).lean();
    expect(fresh?.permanentId).toBe(p1.permanentId);
    expect(fresh?.referralCode).toBe(p1.referralCode);

    // Legacy referral code lookup fallback resolves migrated accounts cleanly
    await ReferralProfileModel.collection.updateOne(
      { _id: p1._id },
      { $addToSet: { legacyReferralCodes: 'RAVI0OLD9' } }
    );
    const byLegacyChild = await registerUser({
      name: 'Legacy Sponsored Child',
      phone: '9811111199',
      email: 'legacy-child@example.com',
      password: 'password123',
      sponsorCode: 'RAVI0OLD9',
    });
    expect(byLegacyChild.sponsorId?.toString()).toBe(p1._id.toString());
  });

  it('verifies owner identity and calculates dynamic Loki Pro subscription days from activatedAt', async () => {
    const admin = await ensureSuperAdminSeeded();
    const partner = await registerUser({
      name: 'Kala Motors',
      phone: '9833333333',
      email: 'kala@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });

    // INACTIVE account cannot claim Loki Pro
    expect(calculateLokiProEntitlement(partner)).toMatchObject({
      isProActive: false,
      remainingDays: 0,
      proExpiresAt: null,
    });
    await expect(
      verifyMemberLokiProEntitlement({ permanentId: partner.permanentId, phone: '9833333333' })
    ).rejects.toMatchObject({ status: 403 });

    // Activate account -> activatedAt starts 365-day Pro window
    const [boot] = await generateBootstrapCodes(admin._id.toString(), 1);
    const activated = await activateProfileWithCode(partner._id.toString(), boot.code);
    const actTime = new Date(activated.profile.activatedAt!);

    // Referral code is rejected for Pro check; only Permanent ID succeeds
    await expect(
      verifyMemberLokiProEntitlement({ permanentId: partner.referralCode, phone: '9833333333' })
    ).rejects.toMatchObject({ status: 404 });

    // Valid owner phone (formatted differently) succeeds using Permanent ID
    const validPhoneCheck = await verifyMemberLokiProEntitlement({
      permanentId: partner.permanentId.toLowerCase(),
      phone: '+91 98333-33333',
      now: new Date(actTime.getTime() + 100.2 * 24 * 60 * 60 * 1000),
    });
    expect(validPhoneCheck.isProActive).toBe(true);
    expect(validPhoneCheck.remainingDays).toBe(265); // ceil(365 - 100.2) = 265
    expect(validPhoneCheck.durationDays).toBe(365);

    // Valid owner email with configurable durationDays (180 days)
    const customDuration = await verifyMemberLokiProEntitlement({
      permanentId: partner.permanentId,
      email: '  KALA@Example.com ',
      now: actTime,
      durationDays: 180,
    });
    expect(customDuration.isProActive).toBe(true);
    expect(customDuration.remainingDays).toBe(180);

    // Expired Pro window returns remainingDays = 0, isProActive = false
    const expiredCheck = await verifyMemberLokiProEntitlement({
      permanentId: partner.permanentId,
      phone: '9833333333',
      now: addDaysUtc(actTime, 366),
    });
    expect(expiredCheck.isProActive).toBe(false);
    expect(expiredCheck.remainingDays).toBe(0);

    // Non-owner phone or email blocked with 403 (prevents claiming another user's Pro window)
    await expect(
      verifyMemberLokiProEntitlement({ permanentId: partner.permanentId, phone: '9844444444' })
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      verifyMemberLokiProEntitlement({ permanentId: partner.permanentId, email: 'other@example.com' })
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      verifyMemberLokiProEntitlement({ permanentId: partner.permanentId })
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      verifyMemberLokiProEntitlement({ permanentId: 'LKINONE99', phone: '9833333333' })
    ).rejects.toMatchObject({ status: 404 });
  });

  it('shows only direct added referrer in upline stream and allows downline-only tree drill-down', async () => {
    const admin = await ensureSuperAdminSeeded();
    const a = await registerUser({
      name: 'Node A',
      phone: '9911111111',
      email: 'nodea@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });
    const b = await registerUser({
      name: 'Node B',
      phone: '9922222222',
      email: 'nodeb@example.com',
      password: 'password123',
      sponsorCode: a.referralCode,
    });
    const c = await registerUser({
      name: 'Node C',
      phone: '9933333333',
      email: 'nodec@example.com',
      password: 'password123',
      sponsorCode: b.referralCode,
    });
    const x = await registerUser({
      name: 'Sideline X',
      phone: '9944444444',
      email: 'sidex@example.com',
      password: 'password123',
      sponsorCode: admin.referralCode,
    });

    // B sees ONLY direct referrer A (never Super Admin) and downline child C
    const bTree = await getScopedNetworkTree(b._id.toString());
    expect(bTree.directSponsor?.id).toBe(a._id.toString());
    expect(bTree.uplines).toHaveLength(1);
    expect(bTree.uplines.some((u) => u.id === admin._id.toString())).toBe(false);
    expect(bTree.focus.isRoot).toBe(true);
    expect(bTree.children.map((ch) => ch.id)).toEqual([c._id.toString()]);

    // A can drill down into B -> sees C under B and breadcrumb You -> Node B
    const aDrilled = await getScopedNetworkTree(a._id.toString(), b._id.toString());
    expect(aDrilled.directSponsor?.id).toBe(admin._id.toString());
    expect(aDrilled.focus.id).toBe(b._id.toString());
    expect(aDrilled.breadcrumb.map((n) => n.name)).toEqual(['You', 'Node B']);
    expect(aDrilled.children.map((ch) => ch.id)).toEqual([c._id.toString()]);

    // B cannot drill UP to A or sideways to X (403 Forbidden)
    await expect(getScopedNetworkTree(b._id.toString(), a._id.toString())).rejects.toMatchObject({
      status: 403,
    });
    await expect(getScopedNetworkTree(b._id.toString(), x._id.toString())).rejects.toMatchObject({
      status: 403,
    });
  });
});
