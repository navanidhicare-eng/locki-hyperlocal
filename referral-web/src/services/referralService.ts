import { randomBytes, randomUUID } from 'node:crypto';
import { ClientSession, Types } from 'mongoose';
import {
  ACTIVATION_FEE_INR,
  calculateLokiProEntitlement,
  INSTANT_PAYOUT_BY_LEVEL,
  MILESTONE_RULES,
} from '@/lib/constants';
import {
  buildAncestorsArray,
  classifyLineageRelationship,
  extractTenDigitIndianMobile,
  generateMemorableMemberId,
  generateMemorableReferralCode,
  getUplineChainFromAncestors,
  isValidEmail,
  LineageRelation,
  normalizeEmail,
  normalizeMemberId,
  normalizePhone,
  normalizePhoneE164,
} from '@/lib/lineage';
import { hashPassword, isSuperAdminRole, verifyPassword } from '@/lib/auth';
import { isUniqueCodeDuplicateError, mapMongoDuplicateError } from '@/lib/apiResponse';
import { connectMongo, runInTransaction } from '@/lib/mongodb';
import {
  activateUserListingsInSession,
  CreateListingInput,
  upsertBusinessListingInSession,
} from '@/lib/lokiSync';
import { ActivationCodeModel } from '@/lib/models/ActivationCode';
import { BusinessListingModel } from '@/lib/models/BusinessListing';
import { MonthlyBonusPlanModel } from '@/lib/models/MonthlyBonusPlan';
import { IReferralProfile, ReferralProfileModel } from '@/lib/models/ReferralProfile';
import { UserModel } from '@/lib/models/User';
import { WalletTransactionModel, WalletTxType } from '@/lib/models/WalletTransaction';
import { WithdrawalRequestModel } from '@/lib/models/WithdrawalRequest';

export class DomainError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

async function allocateUniqueCode(
  fullName: string,
  kind: 'permanentId' | 'referralCode',
  session?: ClientSession
): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidate =
      kind === 'permanentId'
        ? generateMemorableMemberId(fullName, attempt >= 4 ? 3 : 2)
        : generateMemorableReferralCode(fullName, attempt >= 4 ? 5 : 4);
    const filter =
      kind === 'permanentId'
        ? { $or: [{ permanentId: candidate }, { referralCode: candidate }] }
        : {
            $or: [
              { referralCode: candidate },
              { permanentId: candidate },
              { legacyReferralCodes: candidate },
            ],
          };
    const query = ReferralProfileModel.exists(filter);
    const exists = session ? await query.session(session) : await query;
    if (!exists) {
      return candidate;
    }
  }
  throw new DomainError(`Unable to allocate a unique ${kind}. Please retry.`, 503);
}

function generateActivationToken(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(8);
  let suffix = '';
  for (let i = 0; i < 8; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `ACT${suffix}`;
}

export function addDaysUtc(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function toObjectId(id: string | Types.ObjectId): Types.ObjectId {
  return typeof id === 'string' ? new Types.ObjectId(id) : id;
}

export async function creditProfileInSession(params: {
  profileId: string | Types.ObjectId;
  amount: number;
  type: WalletTxType;
  relatedProfileId?: string | Types.ObjectId | null;
  levelDepth?: number | null;
  incrementLevelCount?: 1 | 2 | 3 | 4 | 5 | null;
  referenceId?: string | null;
  idempotencyKey?: string;
  note: string;
  session: ClientSession;
}): Promise<IReferralProfile> {
  if (params.amount <= 0) {
    throw new DomainError('Credit amount must be positive', 400);
  }

  const incPatch: Record<string, number> = {
    walletBalance: params.amount,
    lockVersion: 1,
  };
  if (params.incrementLevelCount) {
    incPatch[`levelCounts.l${params.incrementLevelCount}`] = 1;
  }

  const updated = await ReferralProfileModel.findOneAndUpdate(
    { _id: toObjectId(params.profileId) },
    { $inc: incPatch },
    { session: params.session, new: true }
  );

  if (!updated) {
    throw new DomainError(`Wallet profile ${String(params.profileId)} not found`, 404);
  }

  const balanceAfter = updated.walletBalance;
  const balanceBefore = balanceAfter - params.amount;

  await WalletTransactionModel.create(
    [
      {
        profileId: updated._id,
        type: params.type,
        direction: 'CREDIT',
        amount: params.amount,
        balanceBefore,
        balanceAfter,
        relatedProfileId: params.relatedProfileId ? toObjectId(params.relatedProfileId) : null,
        levelDepth: params.levelDepth ?? null,
        referenceId: params.referenceId || null,
        ...(params.idempotencyKey ? { idempotencyKey: params.idempotencyKey } : {}),
        note: params.note,
      },
    ],
    { session: params.session }
  );

  return updated.toObject();
}

export async function getCompanyTreasuryIdInSession(
  session: ClientSession
): Promise<Types.ObjectId | null> {
  const admin = await ReferralProfileModel.findOne({ role: 'super_admin' })
    .sort({ createdAt: 1 })
    .select('_id')
    .session(session);
  return admin ? admin._id : null;
}

export async function debitProfileInSession(params: {
  profileId: string | Types.ObjectId;
  amount: number;
  type: WalletTxType;
  relatedProfileId?: string | Types.ObjectId | null;
  levelDepth?: number | null;
  referenceId?: string | null;
  idempotencyKey?: string;
  note: string;
  allowNegative?: boolean;
  session: ClientSession;
}): Promise<IReferralProfile> {
  if (params.amount <= 0) {
    throw new DomainError('Debit amount must be positive', 400);
  }

  const pid = toObjectId(params.profileId);

  const filter = params.allowNegative
    ? { _id: pid }
    : { _id: pid, walletBalance: { $gte: params.amount } };

  const updated = await ReferralProfileModel.findOneAndUpdate(
    filter,
    { $inc: { walletBalance: -params.amount, lockVersion: 1 } },
    { session: params.session, new: true }
  );

  if (!updated) {
    const exists = await ReferralProfileModel.findById(pid).session(params.session);
    if (!exists) {
      throw new DomainError('Profile account not found', 404);
    }
    throw new DomainError(
      `Insufficient wallet balance. Required ₹${params.amount}, available ₹${exists.walletBalance}`,
      400
    );
  }

  const balanceAfter = updated.walletBalance;
  const balanceBefore = balanceAfter + params.amount;

  await WalletTransactionModel.create(
    [
      {
        profileId: updated._id,
        type: params.type,
        direction: 'DEBIT',
        amount: params.amount,
        balanceBefore,
        balanceAfter,
        relatedProfileId: params.relatedProfileId ? toObjectId(params.relatedProfileId) : null,
        levelDepth: params.levelDepth ?? null,
        referenceId: params.referenceId || null,
        ...(params.idempotencyKey ? { idempotencyKey: params.idempotencyKey } : {}),
        note: params.note,
      },
    ],
    { session: params.session }
  );

  return updated.toObject();
}

export async function ensureSuperAdminSeeded(): Promise<IReferralProfile> {
  await connectMongo();

  let adminProfile = await ReferralProfileModel.findOne({ role: 'super_admin' });
  if (adminProfile) {
    return adminProfile.toObject();
  }

  // Link to existing Loki Super Admin user if present in shared `users` collection
  let lokiAdmin = await UserModel.findOne({
    $or: [{ id: 'usr_admin_1' }, { role: 'admin' }, { email: 'admin@loki.com' }],
  });

  if (!lokiAdmin) {
    lokiAdmin = await UserModel.create({
      id: 'usr_admin_1',
      name: 'Super Admin',
      email: 'admin@loki.com',
      phone: '+91 98765 00001',
      passwordHash: hashPassword('admin123'),
      role: 'admin',
      walletBalance: 0,
    });
  }

  const adminPhone = lokiAdmin.phone || '+91 98765 00001';
  const adminE164 = normalizePhoneE164(adminPhone) || '+919876500001';
  const adminEmail = normalizeEmail(lokiAdmin.email || 'admin@loki.com');

  adminProfile = await ReferralProfileModel.create({
    lokiUserId: lokiAdmin.id,
    fullName: lokiAdmin.name || 'Super Admin',
    phone: adminE164,
    normalizedPhone: adminE164,
    email: adminEmail,
    passwordHash: lokiAdmin.passwordHash || hashPassword('admin123'),
    role: 'super_admin',
    permanentId: 'LKIADMN22',
    referralCode: 'LOKIADMIN',
    sponsorId: null,
    ancestors: [],
    status: 'ACTIVE',
    walletBalance: 0,
    lockVersion: 0,
    levelCounts: { l1: 0, l2: 0, l3: 0, l4: 0, l5: 0 },
    activatedAt: new Date(),
  });

  return adminProfile.toObject();
}

export async function lookupSponsorByCode(refCode: string) {
  await connectMongo();
  const clean = normalizeMemberId(refCode);
  if (!clean) return null;
  const sponsor = await ReferralProfileModel.findOne({
    $or: [{ referralCode: clean }, { legacyReferralCodes: clean }],
  }).lean();
  if (!sponsor) return null;
  return {
    id: sponsor._id.toString(),
    name: sponsor.fullName,
    permanentId: sponsor.permanentId,
    referralCode: sponsor.referralCode,
    status: sponsor.status,
  };
}

export async function registerUser(input: {
  name: string;
  phone: string;
  email: string;
  password: string;
  sponsorCode?: string;
}): Promise<IReferralProfile> {
  const fullName = input.name.trim();
  const rawPhone = (input.phone || '').trim();
  const rawEmail = (input.email || '').trim();
  const e164Phone = normalizePhoneE164(rawPhone);
  const tenDigits = extractTenDigitIndianMobile(rawPhone);
  const email = normalizeEmail(rawEmail);

  if (!fullName) {
    throw new DomainError('Full name is required', 400);
  }
  if (!e164Phone || !tenDigits) {
    throw new DomainError('Enter a valid 10 digit Indian mobile number', 400);
  }
  if (!rawEmail || !isValidEmail(email)) {
    throw new DomainError('Enter a valid email address', 400);
  }
  if (!input.sponsorCode || !input.sponsorCode.trim()) {
    throw new DomainError('Sponsor referral code is required to register', 400);
  }
  if (!input.password || input.password.length < 6) {
    throw new DomainError('Password must contain at least 6 characters', 400);
  }

  await ensureSuperAdminSeeded();

  const maxAttempts = 5;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await runInTransaction(async (session) => {
        const existingByPhone = await ReferralProfileModel.findOne({
          $or: [
            { normalizedPhone: e164Phone },
            { normalizedPhone: tenDigits },
            { phone: e164Phone },
            { phone: tenDigits },
          ],
        }).session(session);

        if (existingByPhone) {
          throw new DomainError('Phone number is already registered. Please sign in.', 409);
        }

        const existingByEmail = await ReferralProfileModel.findOne({ email }).session(session);
        if (existingByEmail) {
          throw new DomainError('Email address is already registered. Please sign in.', 409);
        }

        const cleanSponsorCode = normalizeMemberId(input.sponsorCode!);
        const sponsor = await ReferralProfileModel.findOne({
          $or: [{ referralCode: cleanSponsorCode }, { legacyReferralCodes: cleanSponsorCode }],
        })
          .session(session)
          .lean();
        if (!sponsor) {
          throw new DomainError('Invalid sponsor referral code', 400);
        }

        // Link existing Loki user cleanly by normalized phone or email without splitting accounts
        const allUsers = await UserModel.find({}).session(session);
        const lokiByPhone = allUsers.find((u) => extractTenDigitIndianMobile(u.phone || '') === tenDigits) || null;
        const lokiByEmail = allUsers.find((u) => normalizeEmail(u.email || '') === email) || null;

        if (lokiByPhone && lokiByEmail && lokiByPhone.id !== lokiByEmail.id) {
          throw new DomainError(
            'Email address and phone number belong to separate Loki accounts. Sign in with your existing account.',
            409
          );
        }

        let lokiUser = lokiByPhone || lokiByEmail;
        if (lokiByPhone && lokiByPhone.email && normalizeEmail(lokiByPhone.email) !== email) {
          throw new DomainError(
            'Phone number is already linked to another Loki account email. Please sign in.',
            409
          );
        }
        if (lokiByEmail && lokiByEmail.phone && extractTenDigitIndianMobile(lokiByEmail.phone) !== tenDigits) {
          throw new DomainError(
            'Email address is already linked to another Loki mobile number. Please sign in.',
            409
          );
        }

        const passwordHash = lokiUser?.passwordHash || hashPassword(input.password);

        if (!lokiUser) {
          const [createdLokiUser] = await UserModel.create(
            [
              {
                id: `usr_${randomUUID().slice(0, 8)}`,
                name: fullName,
                phone: e164Phone,
                email,
                passwordHash,
                role: 'customer',
                walletBalance: 0,
              },
            ],
            { session }
          );
          lokiUser = createdLokiUser;
        }

        const ancestors = buildAncestorsArray(sponsor.ancestors, sponsor._id).map((id) =>
          new Types.ObjectId(id)
        );
        const permanentId = await allocateUniqueCode(fullName, 'permanentId', session);
        const referralCode = await allocateUniqueCode(fullName, 'referralCode', session);

        const [createdProfile] = await ReferralProfileModel.create(
          [
            {
              lokiUserId: lokiUser.id,
              fullName,
              phone: e164Phone,
              normalizedPhone: e164Phone,
              email,
              passwordHash,
              role: 'user',
              permanentId,
              referralCode,
              sponsorId: sponsor._id,
              ancestors,
              status: 'INACTIVE',
              walletBalance: 0,
              lockVersion: 0,
              levelCounts: { l1: 0, l2: 0, l3: 0, l4: 0, l5: 0 },
              activatedAt: null,
            },
          ],
          { session }
        );

        return createdProfile.toObject();
      });
    } catch (err) {
      if (isUniqueCodeDuplicateError(err) && attempt < maxAttempts - 1) {
        continue;
      }
      const dup = mapMongoDuplicateError(err);
      if (dup) throw dup;
      throw err;
    }
  }
  throw new DomainError('Unable to complete registration. Please retry.', 503);
}

export async function loginUser(identifier: string, password: string): Promise<IReferralProfile> {
  const clean = (identifier || '').trim();
  if (!clean || !password) {
    throw new DomainError('Email or mobile number and password are required', 400);
  }

  let normalizedEmail: string | null = null;
  let e164Phone: string | null = null;
  let tenDigits: string | null = null;

  if (clean.includes('@')) {
    const candidateEmail = normalizeEmail(clean);
    if (!isValidEmail(candidateEmail)) {
      throw new DomainError('Enter a valid email address or 10 digit mobile number', 400);
    }
    normalizedEmail = candidateEmail;
  } else {
    e164Phone = normalizePhoneE164(clean);
    tenDigits = extractTenDigitIndianMobile(clean);
    if (!e164Phone || !tenDigits) {
      throw new DomainError('Enter a valid email address or 10 digit mobile number', 400);
    }
  }

  await connectMongo();
  const rootAdmin = await ensureSuperAdminSeeded();

  const query = normalizedEmail
    ? { email: normalizedEmail }
    : {
        $or: [
          { normalizedPhone: e164Phone },
          { normalizedPhone: tenDigits },
          { phone: e164Phone },
          { phone: tenDigits },
        ],
      };

  let profile = await ReferralProfileModel.findOne(query);

  // Seamless link if an existing Loki app user logs into referral-web for the first time
  if (!profile) {
    const lokiUsers = await UserModel.find({});
    const existingLoki = lokiUsers.find((u) => {
      if (normalizedEmail) {
        return normalizeEmail(u.email || '') === normalizedEmail;
      }
      return extractTenDigitIndianMobile(u.phone || '') === tenDigits;
    });

    if (existingLoki && verifyPassword(password, existingLoki.passwordHash)) {
      const linkedE164 =
        normalizePhoneE164(existingLoki.phone || '') ||
        e164Phone ||
        `+91${tenDigits || '0000000000'}`;
      const linkedEmail = normalizeEmail(
        existingLoki.email || `${normalizePhone(linkedE164)}@partner.loki`
      );
      const permanentId = await allocateUniqueCode(existingLoki.name, 'permanentId');
      const referralCode = await allocateUniqueCode(existingLoki.name, 'referralCode');
      profile = await ReferralProfileModel.create({
        lokiUserId: existingLoki.id,
        fullName: existingLoki.name,
        phone: linkedE164,
        normalizedPhone: linkedE164,
        email: linkedEmail,
        passwordHash: existingLoki.passwordHash!,
        role: existingLoki.role === 'admin' ? 'super_admin' : 'user',
        permanentId,
        referralCode,
        sponsorId: rootAdmin._id,
        ancestors: [rootAdmin._id],
        status: existingLoki.role === 'admin' ? 'ACTIVE' : 'INACTIVE',
        walletBalance: 0,
        lockVersion: 0,
        levelCounts: { l1: 0, l2: 0, l3: 0, l4: 0, l5: 0 },
        activatedAt: existingLoki.role === 'admin' ? new Date() : null,
      });
    }
  }

  if (!profile || !verifyPassword(password, profile.passwordHash)) {
    throw new DomainError('Invalid credentials', 401);
  }

  if (profile.status === 'SUSPENDED') {
    throw new DomainError('Account is suspended. Contact support.', 403);
  }

  return profile.toObject();
}

export async function generateUserActivationCode(profileId: string) {
  return runInTransaction(async (session) => {
    const pid = toObjectId(profileId);
    const profile = await ReferralProfileModel.findById(pid).session(session);
    if (!profile) {
      throw new DomainError('Profile not found', 404);
    }
    if (profile.status === 'SUSPENDED') {
      throw new DomainError('Suspended accounts cannot generate activation codes', 403);
    }

    const code = generateActivationToken();
    const [createdCode] = await ActivationCodeModel.create(
      [
        {
          code,
          generatedBy: pid,
          isBootstrap: false,
          amount: ACTIVATION_FEE_INR,
          status: 'UNUSED',
        },
      ],
      { session }
    );

    await debitProfileInSession({
      profileId: pid,
      amount: ACTIVATION_FEE_INR,
      type: 'CODE_GEN',
      referenceId: createdCode._id.toString(),
      idempotencyKey: `codegen:${createdCode._id.toString()}`,
      note: `Generated single use activation code ${code}`,
      session,
    });

    return createdCode.toObject();
  });
}

export async function generateBootstrapCodes(
  adminProfileId: string,
  count = 5,
  paymentNote?: string
) {
  const safeCount = Math.max(1, Math.min(50, Math.floor(count)));
  const cleanNote = (paymentNote || '').trim();
  if (cleanNote.length < 4) {
    throw new DomainError(
      'Cash/UPI payment reference is required (at least 4 characters) to issue bootstrap codes',
      400
    );
  }
  return runInTransaction(async (session) => {
    const admin = await ReferralProfileModel.findById(toObjectId(adminProfileId)).session(session);
    if (!admin || !isSuperAdminRole(admin.role)) {
      throw new DomainError('Forbidden: Super Admin access required', 403);
    }

    const docs = Array.from({ length: safeCount }).map(() => ({
      code: generateActivationToken(),
      generatedBy: admin._id,
      isBootstrap: true,
      paymentNote: cleanNote,
      amount: ACTIVATION_FEE_INR,
      status: 'UNUSED' as const,
    }));

    const created = await ActivationCodeModel.insertMany(docs, { session });

    const companyId = (await getCompanyTreasuryIdInSession(session)) || admin._id;
    await creditProfileInSession({
      profileId: companyId,
      amount: safeCount * ACTIVATION_FEE_INR,
      type: 'CODE_SALE',
      referenceId: created[0]._id.toString(),
      idempotencyKey: `bootstrapissue:${created[0]._id.toString()}`,
      note: `Bootstrap code sale (${safeCount} × ₹${ACTIVATION_FEE_INR}) — ${cleanNote}`,
      session,
    });

    return created.map((c) => c.toObject());
  });
}

export async function activateProfileWithCode(profileId: string, rawCode: string) {
  const cleanCode = rawCode.trim().toUpperCase();
  if (!cleanCode) {
    throw new DomainError('Activation code is required', 400);
  }

  return runInTransaction(async (session) => {
    const now = new Date();
    const pid = toObjectId(profileId);

    // 1. Atomically claim the single-use code (rejects USED / REVOKED / invalid)
    const claimedCode = await ActivationCodeModel.findOneAndUpdate(
      { code: cleanCode, status: 'UNUSED' },
      {
        $set: {
          status: 'USED',
          usedBy: pid,
          usedAt: now,
        },
      },
      { session, new: true }
    );

    if (!claimedCode) {
      throw new DomainError('Activation code is invalid, revoked, or already used', 400);
    }

    // 2. Atomically activate the INACTIVE profile
    const activatedProfile = await ReferralProfileModel.findOneAndUpdate(
      { _id: pid, status: 'INACTIVE' },
      {
        $set: { status: 'ACTIVE', activatedAt: now },
        $inc: { lockVersion: 1 },
      },
      { session, new: true }
    );

    if (!activatedProfile) {
      const existing = await ReferralProfileModel.findById(pid).session(session);
      if (!existing) {
        throw new DomainError('Profile account not found', 404);
      }
      if (existing.status === 'SUSPENDED') {
        throw new DomainError('Account is suspended. Contact support.', 403);
      }
      throw new DomainError('Account is already ACTIVE', 409);
    }

    const companyId = await getCompanyTreasuryIdInSession(session);
    const companyIdStr = companyId?.toString() ?? null;

    // 3. Walk up to 5 ancestors in reverse order: credit L1-L5 instant payouts + increment l1..l5 counters
    const uplineChain = getUplineChainFromAncestors(activatedProfile.ancestors || [], 5);
    const instantPayouts: Array<{ level: number; profileId: string; amount: number }> = [];
    const unlockedMilestones: Array<{ profileId: string; levelReached: number; monthlyAmount: number }> = [];

    for (const entry of uplineChain) {
      const payoutAmount = INSTANT_PAYOUT_BY_LEVEL[entry.level];
      const isCompanyUpline = companyIdStr !== null && entry.profileId === companyIdStr;

      let updatedUpline: IReferralProfile;
      if (isCompanyUpline) {
        // Super Admin (Company Account) is in the upline: reward stays in Company Account; only increment levelCount
        const levelField = `levelCounts.l${entry.level}`;
        const incDoc = await ReferralProfileModel.findByIdAndUpdate(
          toObjectId(entry.profileId),
          { $inc: { [levelField]: 1, lockVersion: 1 } },
          { session, new: true }
        );
        if (!incDoc) {
          throw new DomainError('Company upline account not found', 404);
        }
        updatedUpline = incDoc.toObject();
      } else {
        updatedUpline = await creditProfileInSession({
          profileId: entry.profileId,
          amount: payoutAmount,
          type: 'INSTANT_REF',
          relatedProfileId: activatedProfile._id,
          levelDepth: entry.level,
          incrementLevelCount: entry.level,
          referenceId: claimedCode._id.toString(),
          idempotencyKey: `instant:${activatedProfile._id.toString()}:L${entry.level}:${entry.profileId}`,
          note: `Level ${entry.level} instant referral payout from ${activatedProfile.fullName} (${activatedProfile.referralCode})`,
          session,
        });

        if (companyId) {
          await debitProfileInSession({
            profileId: companyId,
            amount: payoutAmount,
            type: 'COMMISSION_OUT',
            relatedProfileId: updatedUpline._id,
            levelDepth: entry.level,
            referenceId: claimedCode._id.toString(),
            idempotencyKey: `commout:${activatedProfile._id.toString()}:L${entry.level}:${entry.profileId}`,
            note: `Level ${entry.level} payout to ${updatedUpline.fullName} (${updatedUpline.referralCode}) for ${activatedProfile.referralCode}`,
            allowNegative: true,
            session,
          });
        }

        instantPayouts.push({
          level: entry.level,
          profileId: entry.profileId,
          amount: payoutAmount,
        });
      }

      const rule = MILESTONE_RULES[entry.level];
      let isLevelQualified = false;
      if (entry.level === 1) {
        isLevelQualified = updatedUpline.levelCounts.l1 >= rule.targetActive;
      } else {
        const qualifiedLegs = await ReferralProfileModel.countDocuments({
          sponsorId: updatedUpline._id,
          status: 'ACTIVE',
          maxQualifiedLevel: { $gte: entry.level - 1 },
        }).session(session);
        isLevelQualified = qualifiedLegs >= 25;
      }

      if (isLevelQualified) {
        await ReferralProfileModel.updateOne(
          { _id: updatedUpline._id },
          { $max: { maxQualifiedLevel: entry.level } },
          { session }
        );

        const existingPlan = await MonthlyBonusPlanModel.findOne({
          profileId: updatedUpline._id,
          levelReached: entry.level,
        }).session(session);

        if (!existingPlan) {
          const higherPlan = await MonthlyBonusPlanModel.findOne({
            profileId: updatedUpline._id,
            levelReached: { $gt: entry.level },
          })
            .sort({ levelReached: -1 })
            .session(session);

          if (higherPlan) {
            await MonthlyBonusPlanModel.findOneAndUpdate(
              { profileId: updatedUpline._id, levelReached: entry.level },
              {
                $setOnInsert: {
                  profileId: updatedUpline._id,
                  levelReached: entry.level,
                  monthlyAmount: rule.monthlyAmount,
                  monthsTotal: rule.totalMonths,
                  monthsPaid: 0,
                  nextPayoutDate: null,
                  lastPayoutAt: null,
                  status: 'SUPERSEDED',
                  unlockedAt: now,
                  supersededAt: now,
                  supersededByLevel: higherPlan.levelReached,
                },
              },
              { upsert: true, session, new: true }
            );
          } else {
            await MonthlyBonusPlanModel.updateMany(
              {
                profileId: updatedUpline._id,
                levelReached: { $lt: entry.level },
                status: 'ACTIVE',
              },
              {
                $set: {
                  status: 'SUPERSEDED',
                  nextPayoutDate: null,
                  supersededAt: now,
                  supersededByLevel: entry.level,
                },
              },
              { session }
            );

            await MonthlyBonusPlanModel.findOneAndUpdate(
              { profileId: updatedUpline._id, levelReached: entry.level },
              {
                $setOnInsert: {
                  profileId: updatedUpline._id,
                  levelReached: entry.level,
                  monthlyAmount: rule.monthlyAmount,
                  monthsTotal: rule.totalMonths,
                  monthsPaid: 0,
                  nextPayoutDate: addDaysUtc(now, 30),
                  lastPayoutAt: null,
                  status: 'ACTIVE',
                  unlockedAt: now,
                  supersededAt: null,
                  supersededByLevel: null,
                },
              },
              { upsert: true, session, new: true }
            );

            unlockedMilestones.push({
              profileId: entry.profileId,
              levelReached: entry.level,
              monthlyAmount: rule.monthlyAmount,
            });
          }
        }
      }
    }

    // 4. Activate user's Loki business listings (`isActive: true`, `isVisible: true`)
    const activatedListingsCount = await activateUserListingsInSession(
      activatedProfile.toObject(),
      session
    );

    return {
      profile: activatedProfile.toObject(),
      code: claimedCode.toObject(),
      instantPayouts,
      unlockedMilestones,
      activatedListingsCount,
    };
  });
}

function buildRecipientLookupQuery(identifier: string): Record<string, unknown> | null {
  const clean = identifier.trim();
  if (!clean) return null;

  const e164 = normalizePhoneE164(clean);
  const ten = extractTenDigitIndianMobile(clean);
  const orClauses: Array<Record<string, unknown>> = [
    { permanentId: clean.toUpperCase() },
    { email: normalizeEmail(clean) },
  ];
  if (Types.ObjectId.isValid(clean)) {
    orClauses.push({ _id: new Types.ObjectId(clean) });
  }
  if (e164 && ten) {
    orClauses.push(
      { normalizedPhone: e164 },
      { normalizedPhone: ten },
      { phone: e164 },
      { phone: ten }
    );
  }
  return { $or: orClauses };
}

export async function findProfileByIdentifier(identifier: string): Promise<IReferralProfile | null> {
  await connectMongo();
  const query = buildRecipientLookupQuery(identifier);
  if (!query) return null;
  return ReferralProfileModel.findOne(query).lean();
}

export async function validateTransferLineage(senderProfileId: string, recipientIdentifier: string) {
  await connectMongo();
  const sender = await ReferralProfileModel.findById(toObjectId(senderProfileId)).lean();
  if (!sender) throw new DomainError('Sender profile not found', 404);

  const recipient = await findProfileByIdentifier(recipientIdentifier);
  if (!recipient) {
    return {
      found: false,
      allowed: false,
      relation: null as LineageRelation | null,
      reason: 'Recipient not found by Permanent ID, mobile number, or email',
      recipient: null,
    };
  }

  const relation = classifyLineageRelationship(sender, recipient);
  const recipientPreview = {
    id: recipient._id.toString(),
    name: recipient.fullName,
    permanentId: recipient.permanentId,
    referralCode: recipient.permanentId,
    phone: recipient.phone,
  };

  if (sender.status === 'SUSPENDED') {
    return {
      found: true,
      allowed: false,
      relation,
      reason: 'Suspended accounts cannot send wallet transfers',
      recipient: recipientPreview,
    };
  }

  if (relation === 'SELF') {
    return {
      found: true,
      allowed: false,
      relation,
      reason: 'Cannot transfer wallet balance to yourself',
      recipient: recipientPreview,
    };
  }

  if (recipient.status === 'SUSPENDED') {
    return {
      found: true,
      allowed: false,
      relation,
      reason: 'Recipient account is suspended and cannot receive wallet transfers',
      recipient: recipientPreview,
    };
  }

  return {
    found: true,
    allowed: true,
    relation,
    reason: 'Verified member — peer to peer wallet transfer allowed',
    recipient: recipientPreview,
  };
}

export async function transferWalletFunds(params: {
  senderProfileId: string;
  recipientIdentifier: string;
  amount: number;
  note?: string;
}) {
  const rawAmount = Number(params.amount);
  if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
    throw new DomainError('Transfer amount must be a positive whole rupee amount', 400);
  }
  const amount = Math.floor(rawAmount);
  if (amount <= 0) {
    throw new DomainError('Transfer amount must be a positive whole rupee amount', 400);
  }

  return runInTransaction(async (session) => {
    const sender = await ReferralProfileModel.findById(toObjectId(params.senderProfileId)).session(
      session
    );
    if (!sender) throw new DomainError('Sender not found', 404);
    if (sender.status === 'SUSPENDED') {
      throw new DomainError('Suspended accounts cannot send wallet transfers', 403);
    }

    const lookupQuery = buildRecipientLookupQuery(params.recipientIdentifier);
    const recipient = lookupQuery
      ? await ReferralProfileModel.findOne(lookupQuery).session(session)
      : null;
    if (!recipient) {
      throw new DomainError('Recipient account not found', 404);
    }

    if (sender._id.equals(recipient._id)) {
      throw new DomainError('Self transfers are not permitted', 400);
    }

    if (recipient.status === 'SUSPENDED') {
      throw new DomainError('Recipient account is suspended', 403);
    }

    const relation = classifyLineageRelationship(sender, recipient);
    const refId = `xfer_${randomUUID().slice(0, 10)}`;
    const memo = params.note?.trim() || 'P2P wallet transfer';

    const updatedSender = await debitProfileInSession({
      profileId: sender._id,
      amount,
      type: 'TRANSFER_OUT',
      relatedProfileId: recipient._id,
      referenceId: refId,
      idempotencyKey: `${refId}:out`,
      note: `Transfer to ${recipient.fullName} (${recipient.permanentId}) [${relation}] — ${memo}`,
      session,
    });

    const updatedRecipient = await creditProfileInSession({
      profileId: recipient._id,
      amount,
      type: 'TRANSFER_IN',
      relatedProfileId: sender._id,
      referenceId: refId,
      idempotencyKey: `${refId}:in`,
      note: `Received from ${sender.fullName} (${sender.permanentId}) [${relation}] — ${memo}`,
      session,
    });

    return {
      transferId: refId,
      relation,
      amount,
      senderBalance: updatedSender.walletBalance,
      recipientBalance: updatedRecipient.walletBalance,
    };
  });
}

export async function createUserBusinessListing(profileId: string, input: CreateListingInput) {
  if (!input.businessName?.trim() || !input.categoryId?.trim() || !input.address?.trim()) {
    throw new DomainError('Business name, category, and address are required', 400);
  }

  return runInTransaction(async (session) => {
    const profile = await ReferralProfileModel.findById(toObjectId(profileId)).session(session);
    if (!profile) throw new DomainError('Profile not found', 404);
    return upsertBusinessListingInSession(profile.toObject(), input, session);
  });
}

/**
 * Verifies a user's Permanent ID (`LKI-...`) against owner contact (`phone` or `email`)
 * and dynamically calculates remaining Loki Pro subscription window from `activatedAt`.
 */
export async function verifyMemberLokiProEntitlement(params: {
  permanentId?: string;
  memberId?: string;
  phone?: string;
  email?: string;
  now?: Date;
  durationDays?: number;
}) {
  const cleanPermanentId = normalizeMemberId(params.permanentId || params.memberId || '');
  if (!cleanPermanentId) {
    throw new DomainError('Permanent ID is required', 400);
  }

  const rawPhone = (params.phone || '').trim();
  const rawEmail = (params.email || '').trim();
  if (!rawPhone && !rawEmail) {
    throw new DomainError('Owner verified mobile number or email is required', 400);
  }

  await connectMongo();
  const profile = await ReferralProfileModel.findOne({
    permanentId: cleanPermanentId,
  }).lean();
  if (!profile) {
    throw new DomainError('Permanent ID not found', 404);
  }

  if (rawPhone) {
    const inputTen = extractTenDigitIndianMobile(rawPhone);
    const ownerTen = extractTenDigitIndianMobile(profile.phone || '');
    if (!inputTen || !ownerTen || inputTen !== ownerTen) {
      throw new DomainError(
        'Owner verification failed: mobile number does not match this Permanent ID',
        403
      );
    }
  }

  if (rawEmail) {
    const inputEmail = normalizeEmail(rawEmail);
    const ownerEmail = normalizeEmail(profile.email || '');
    if (!isValidEmail(inputEmail) || !ownerEmail || inputEmail !== ownerEmail) {
      throw new DomainError(
        'Owner verification failed: email address does not match this Permanent ID',
        403
      );
    }
  }

  if (profile.status !== 'ACTIVE' || !profile.activatedAt) {
    throw new DomainError(
      'Account is not active yet. Complete ₹1,000 activation to unlock Loki Pro.',
      403
    );
  }

  const entitlement = calculateLokiProEntitlement(profile, params.now, params.durationDays);
  return {
    profileId: profile._id.toString(),
    permanentId: profile.permanentId,
    memberId: profile.permanentId,
    referralCode: profile.referralCode,
    fullName: profile.fullName,
    phone: profile.phone,
    email: profile.email,
    ...entitlement,
  };
}

export async function createWithdrawalRequest(params: {
  profileId: string;
  amount: number;
  payoutMethod: string;
  payoutDetails: string;
}) {
  const amount = Math.floor(Number(params.amount));
  if (!Number.isFinite(amount) || amount < 10000) {
    throw new DomainError('Minimum withdrawal amount is ₹10,000', 400);
  }
  if (!params.payoutDetails?.trim()) {
    throw new DomainError('UPI ID or bank details are required', 400);
  }

  return runInTransaction(async (session) => {
    const pid = toObjectId(params.profileId);
    const profile = await ReferralProfileModel.findById(pid).session(session);
    if (!profile) throw new DomainError('Profile not found', 404);
    if (profile.status !== 'ACTIVE') {
      throw new DomainError('Activate your account before requesting a withdrawal', 403);
    }

    const taxAmount = Math.round(amount * 0.18);
    const netPayableAmount = Math.max(0, amount - taxAmount);

    const [created] = await WithdrawalRequestModel.create(
      [
        {
          profileId: pid,
          amount,
          taxAmount,
          netPayableAmount,
          payoutMethod: params.payoutMethod || 'UPI',
          payoutDetails: params.payoutDetails.trim(),
          status: 'PENDING',
        },
      ],
      { session }
    );

    await debitProfileInSession({
      profileId: pid,
      amount,
      type: 'WITHDRAWAL',
      referenceId: created._id.toString(),
      idempotencyKey: `wdr:debit:${created._id.toString()}`,
      note: `Withdrawal request via ${params.payoutMethod || 'UPI'} (${params.payoutDetails.trim()}) • 18% Tax: ₹${taxAmount}, Net Payout: ₹${netPayableAmount}`,
      session,
    });

    return created.toObject();
  });
}

export async function reviewWithdrawalRequest(params: {
  adminProfileId: string;
  withdrawalId: string;
  decision: 'APPROVED' | 'REJECTED';
  note?: string;
}) {
  return runInTransaction(async (session) => {
    const admin = await ReferralProfileModel.findById(toObjectId(params.adminProfileId)).session(
      session
    );
    if (!admin || !isSuperAdminRole(admin.role)) {
      throw new DomainError('Forbidden: Super Admin access required', 403);
    }

    const withdrawal = await WithdrawalRequestModel.findOneAndUpdate(
      { _id: toObjectId(params.withdrawalId), status: 'PENDING' },
      {
        $set: {
          status: params.decision,
          reviewedBy: admin._id,
          reviewedAt: new Date(),
          reviewNote: params.note?.trim() || '',
        },
      },
      { session, new: true }
    );

    if (!withdrawal) {
      throw new DomainError('Pending withdrawal request not found', 404);
    }

    if (params.decision === 'REJECTED') {
      await creditProfileInSession({
        profileId: withdrawal.profileId,
        amount: withdrawal.amount,
        type: 'WITHDRAWAL_REFUND',
        relatedProfileId: admin._id,
        referenceId: withdrawal._id.toString(),
        idempotencyKey: `wdr:refund:${withdrawal._id.toString()}`,
        note: `Withdrawal rejected — refunded ₹${withdrawal.amount}`,
        session,
      });
    }

    return withdrawal.toObject();
  });
}

export async function adminCreditWallet(params: {
  adminProfileId: string;
  targetProfileId: string;
  amount: number;
  note?: string;
}) {
  const amount = Math.floor(Number(params.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new DomainError('Credit amount must be positive', 400);
  }

  return runInTransaction(async (session) => {
    const admin = await ReferralProfileModel.findById(toObjectId(params.adminProfileId)).session(
      session
    );
    if (!admin || !isSuperAdminRole(admin.role)) {
      throw new DomainError('Forbidden: Super Admin access required', 403);
    }

    return creditProfileInSession({
      profileId: params.targetProfileId,
      amount,
      type: 'ADMIN_BOOTSTRAP',
      relatedProfileId: admin._id,
      idempotencyKey: `admincredit:${randomUUID()}`,
      note: params.note?.trim() || 'Super Admin wallet credit',
      session,
    });
  });
}

export async function updateMemberNominee(
  profileId: string,
  input: { name: string; relation: string; phone: string }
) {
  await connectMongo();
  const cleanName = input.name.trim();
  const cleanRelation = input.relation.trim();
  const cleanPhone = input.phone.trim();

  if (cleanName.length < 2) {
    throw new DomainError('Enter a valid nominee name', 400);
  }
  if (cleanRelation.length < 2) {
    throw new DomainError('Select or enter nominee relationship', 400);
  }
  const tenDigits = extractTenDigitIndianMobile(cleanPhone);
  if (!tenDigits) {
    throw new DomainError('Enter a valid 10-digit nominee mobile number', 400);
  }

  const nominee = {
    name: cleanName,
    relation: cleanRelation,
    phone: `+91${tenDigits}`,
  };

  const updated = await ReferralProfileModel.findByIdAndUpdate(
    toObjectId(profileId),
    { $set: { nominee } },
    { new: true }
  ).lean();

  if (!updated) {
    throw new DomainError('Profile not found', 404);
  }

  return updated.nominee;
}

export async function getUserDashboardData(profileId: string) {
  await connectMongo();
  const pid = toObjectId(profileId);
  const profile = await ReferralProfileModel.findById(pid).lean();
  if (!profile) throw new DomainError('Profile not found', 404);

  const sponsor = profile.sponsorId
    ? await ReferralProfileModel.findById(profile.sponsorId)
        .select('fullName referralCode phone status')
        .lean()
    : null;

  const [transactions, codes, bonusPlans, listings, withdrawals, directReferrals, directQualAgg] =
    await Promise.all([
      WalletTransactionModel.find({ profileId: pid }).sort({ createdAt: -1 }).limit(50).lean(),
      ActivationCodeModel.find({ generatedBy: pid }).sort({ createdAt: -1 }).limit(30).lean(),
      MonthlyBonusPlanModel.find({ profileId: pid }).sort({ levelReached: 1 }).lean(),
      BusinessListingModel.find({ profileId: pid }).sort({ createdAt: -1 }).lean(),
      WithdrawalRequestModel.find({ profileId: pid }).sort({ createdAt: -1 }).limit(20).lean(),
      ReferralProfileModel.find({ sponsorId: pid })
        .select('fullName phone referralCode status createdAt activatedAt maxQualifiedLevel')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      ReferralProfileModel.aggregate<{ _id: number; count: number }>([
        { $match: { sponsorId: pid, status: 'ACTIVE', maxQualifiedLevel: { $gte: 1 } } },
        { $group: { _id: '$maxQualifiedLevel', count: { $sum: 1 } } },
      ]),
    ]);

  const usedByIds = Array.from(
    new Set(codes.map((c) => c.usedBy?.toString()).filter((id): id is string => Boolean(id)))
  );
  const usedByProfiles = usedByIds.length
    ? await ReferralProfileModel.find({ _id: { $in: usedByIds } })
        .select('fullName referralCode permanentId')
        .lean()
    : [];
  const usedByMap = new Map(usedByProfiles.map((p) => [p._id.toString(), p]));

  const countLegsAtLeast = (minQualifiedLevel: number) =>
    directQualAgg
      .filter((row) => (row._id ?? 0) >= minQualifiedLevel)
      .reduce((sum, row) => sum + row.count, 0);

  const levelProgress = ([1, 2, 3, 4, 5] as const).map((level) => {
    const rule = MILESTONE_RULES[level];
    const rawCount = profile.levelCounts[`l${level}` as keyof typeof profile.levelCounts] ?? 0;
    const activeCount =
      level === 1
        ? rawCount
        : Math.round((Math.min(25, countLegsAtLeast(level - 1)) / 25) * rule.targetActive);
    const plan = bonusPlans.find((p) => p.levelReached === level) || null;
    return {
      level,
      targetActive: rule.targetActive,
      monthlyAmount: rule.monthlyAmount,
      totalMonths: rule.totalMonths,
      activeCount,
      instantPayout: INSTANT_PAYOUT_BY_LEVEL[level],
      plan: plan
        ? {
            id: plan._id.toString(),
            monthsPaid: plan.monthsPaid,
            monthsTotal: plan.monthsTotal,
            monthlyAmount: plan.monthlyAmount,
            status: plan.status,
            nextPayoutDate: plan.nextPayoutDate,
            unlockedAt: plan.unlockedAt,
            supersededAt: plan.supersededAt ?? null,
            supersededByLevel: plan.supersededByLevel ?? null,
          }
        : null,
    };
  });

    const lokiPro = calculateLokiProEntitlement(profile);

  return {
    user: {
      id: profile._id.toString(),
      lokiUserId: profile.lokiUserId,
      lokiProviderId: profile.lokiProviderId ?? null,
      name: profile.fullName,
      phone: profile.phone,
      email: profile.email,
      role: profile.role,
      permanentId: profile.permanentId,
      memberId: profile.permanentId,
      referralCode: profile.referralCode,
      accountStatus: profile.status,
      walletBalance: profile.walletBalance,
      depth: (profile.ancestors || []).length,
      levelCounts: profile.levelCounts,
      nominee: profile.nominee ?? null,
      createdAt: profile.createdAt ?? null,
      activatedAt: profile.activatedAt ?? null,
      lokiPro: {
        isProActive: lokiPro.isProActive,
        activatedAt: lokiPro.activatedAt,
        proExpiresAt: lokiPro.proExpiresAt,
        remainingDays: lokiPro.remainingDays,
        durationDays: lokiPro.durationDays,
      },
    },
    sponsor: sponsor
      ? {
          id: sponsor._id.toString(),
          name: sponsor.fullName,
          permanentId: sponsor.permanentId,
          referralCode: sponsor.referralCode,
          status: sponsor.status,
        }
      : null,
    transactions: transactions.map((t) => ({
      id: t._id.toString(),
      txType: t.type,
      direction: t.direction,
      amount: t.amount,
      balanceBefore: t.balanceBefore,
      balanceAfter: t.balanceAfter,
      levelDepth: t.levelDepth,
      note: t.note,
      createdAt: t.createdAt,
    })),
    activationCodes: codes.map((c) => {
      const redeemer = c.usedBy ? usedByMap.get(c.usedBy.toString()) : null;
      return {
        id: c._id.toString(),
        code: c.code,
        amount: c.amount,
        status: c.status,
        usedBy: c.usedBy ? c.usedBy.toString() : null,
        usedByName: redeemer?.fullName ?? null,
        usedByReferralCode: redeemer?.referralCode ?? null,
        usedByPermanentId: redeemer?.permanentId ?? null,
        usedAt: c.usedAt ?? null,
        createdAt: c.createdAt,
      };
    }),
    bonusPlans,
    levelProgress,
    listings: listings.map((l) => ({
      id: l._id.toString(),
      businessName: l.businessName,
      businessType: l.businessType,
      categoryName: l.categoryName,
      subCategoryName: l.subCategoryName,
      mandal: l.mandal,
      address: l.address,
      phone: l.phone,
      status: l.status,
      isActive: l.isActive,
      isVisible: l.isVisible,
      lokiBusinessId: l.lokiBusinessId,
    })),
    withdrawals: withdrawals.map((w) => ({
      id: w._id.toString(),
      amount: w.amount,
      taxAmount: w.taxAmount ?? Math.round(w.amount * 0.18),
      netPayableAmount: w.netPayableAmount ?? w.amount - Math.round(w.amount * 0.18),
      payoutMethod: w.payoutMethod,
      payoutDetails: w.payoutDetails,
      status: w.status,
      reviewNote: w.reviewNote,
      createdAt: w.createdAt,
    })),
    directReferrals: directReferrals.map((d) => ({
      id: d._id.toString(),
      name: d.fullName,
      phone: d.phone,
      referralCode: d.referralCode,
      status: d.status,
      createdAt: d.createdAt,
    })),
  };
}

/**
 * Returns the viewer's scoped referral tree:
 * - Upline stream: ONLY the viewer's direct added referrer (`sponsorId`), NEVER higher uplines.
 * - Downline tree: Root defaults to viewer (`session.id`), or drills down to any descendant (`focusId`).
 *   Rejects non-downline `focusId` (uplines/cross-line) with 403 Forbidden.
 */
export async function getScopedNetworkTree(viewerProfileId: string, focusProfileId?: string) {
  await connectMongo();
  if (!Types.ObjectId.isValid(viewerProfileId)) {
    throw new DomainError('Invalid viewer profile ID', 400);
  }
  const viewerId = new Types.ObjectId(viewerProfileId);
  const viewer = await ReferralProfileModel.findById(viewerId)
    .select('fullName referralCode status sponsorId ancestors')
    .lean();
  if (!viewer) {
    throw new DomainError('Profile not found', 404);
  }

  // Strictly only the direct added referrer — never expose higher uplines
  const directSponsorDoc = viewer.sponsorId
    ? await ReferralProfileModel.findById(viewer.sponsorId)
        .select('fullName referralCode status')
        .lean()
    : null;

  const directSponsor = directSponsorDoc
    ? {
        id: directSponsorDoc._id.toString(),
        name: directSponsorDoc.fullName,
        referralCode: directSponsorDoc.referralCode,
        accountStatus: directSponsorDoc.status,
      }
    : null;

  // Determine focused tree node (viewer or a verified descendant of viewer)
  let focusNode = viewer;
  if (focusProfileId && focusProfileId !== viewer._id.toString()) {
    if (!Types.ObjectId.isValid(focusProfileId)) {
      throw new DomainError('Invalid focus profile ID', 400);
    }
    const target = await ReferralProfileModel.findById(new Types.ObjectId(focusProfileId))
      .select('fullName referralCode status sponsorId ancestors')
      .lean();
    if (!target) {
      throw new DomainError('Referral member not found', 404);
    }
    const isDescendant = (target.ancestors || []).some((aid) => aid.equals(viewerId));
    if (!isDescendant) {
      throw new DomainError('Forbidden: you can only view your own downline tree', 403);
    }
    focusNode = target;
  }

  // Build breadcrumb strictly from viewer (root) down to focusNode (excluding ancestors above viewer)
  const focusAncestors = focusNode.ancestors || [];
  const viewerIdx = focusAncestors.findIndex((aid) => aid.equals(viewerId));
  const downlineTrailIds =
    focusNode._id.equals(viewerId)
      ? [viewerId]
      : [
          ...(viewerIdx >= 0 ? focusAncestors.slice(viewerIdx) : [viewerId]),
          focusNode._id,
        ];

  const trailDocs = await ReferralProfileModel.find({ _id: { $in: downlineTrailIds } })
    .select('fullName referralCode status')
    .lean();
  const trailMap = new Map(trailDocs.map((d) => [d._id.toString(), d]));
  const breadcrumb = downlineTrailIds
    .map((oid) => trailMap.get(oid.toString()))
    .filter((d): d is NonNullable<typeof d> => Boolean(d))
    .map((d, idx) => ({
      id: d._id.toString(),
      name: idx === 0 ? 'You' : d.fullName,
      fullName: d.fullName,
      referralCode: d.referralCode,
      accountStatus: d.status,
    }));

  const [directChildren, totalDownlinesCount] = await Promise.all([
    ReferralProfileModel.find({ sponsorId: focusNode._id })
      .select('fullName phone referralCode status createdAt')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean(),
    ReferralProfileModel.countDocuments({ ancestors: viewerId }),
  ]);

  const childIds = directChildren.map((c) => c._id);
  const childCountsAgg = childIds.length
    ? await ReferralProfileModel.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { sponsorId: { $in: childIds } } },
        { $group: { _id: '$sponsorId', count: { $sum: 1 } } },
      ])
    : [];
  const childCountMap = new Map(childCountsAgg.map((row) => [row._id.toString(), row.count]));

  const children = directChildren.map((c) => ({
    id: c._id.toString(),
    name: c.fullName,
    phone: c.phone,
    referralCode: c.referralCode,
    accountStatus: c.status,
    directCount: childCountMap.get(c._id.toString()) ?? 0,
  }));

  return {
    directSponsor,
    uplines: directSponsor ? [directSponsor] : [],
    root: {
      id: viewer._id.toString(),
      name: viewer.fullName,
      referralCode: viewer.referralCode,
      accountStatus: viewer.status,
    },
    focus: {
      id: focusNode._id.toString(),
      name: focusNode._id.equals(viewerId) ? 'You' : focusNode.fullName,
      fullName: focusNode.fullName,
      referralCode: focusNode.referralCode,
      accountStatus: focusNode.status,
      isRoot: focusNode._id.equals(viewerId),
    },
    breadcrumb,
    children,
    totalDownlinesCount,
  };
}
