import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireAdminSession } from '@/lib/apiResponse';
import { connectMongo } from '@/lib/mongodb';
import { ActivationCodeModel } from '@/lib/models/ActivationCode';
import { BusinessListingModel } from '@/lib/models/BusinessListing';
import { MonthlyBonusPlanModel } from '@/lib/models/MonthlyBonusPlan';
import { ReferralProfileModel } from '@/lib/models/ReferralProfile';
import { WalletTransactionModel } from '@/lib/models/WalletTransaction';
import { WithdrawalRequestModel } from '@/lib/models/WithdrawalRequest';

export async function GET(req: NextRequest) {
  try {
    await requireAdminSession(req);
    await connectMongo();

    const [
      totalUsers,
      activeUsers,
      inactiveUsers,
      profiles,
      bootstrapCodes,
      allCodes,
      withdrawals,
      activeMilestones,
      recentTransactions,
      listings,
    ] = await Promise.all([
      ReferralProfileModel.countDocuments({}),
      ReferralProfileModel.countDocuments({ status: 'ACTIVE' }),
      ReferralProfileModel.countDocuments({ status: 'INACTIVE' }),
      ReferralProfileModel.find({})
        .select('fullName phone email role permanentId referralCode sponsorId ancestors status walletBalance levelCounts activatedAt createdAt')
        .sort({ createdAt: -1 })
        .limit(200)
        .lean(),
      ActivationCodeModel.find({ isBootstrap: true }).sort({ createdAt: -1 }).limit(100).lean(),
      ActivationCodeModel.find({}).sort({ createdAt: -1 }).limit(150).lean(),
      WithdrawalRequestModel.find({}).sort({ createdAt: -1 }).limit(100).lean(),
      MonthlyBonusPlanModel.find({}).sort({ unlockedAt: -1 }).limit(100).lean(),
      WalletTransactionModel.find({}).sort({ createdAt: -1 }).limit(100).lean(),
      BusinessListingModel.find({}).sort({ createdAt: -1 }).limit(150).lean(),
    ]);

    const profileMap = new Map(profiles.map((p) => [p._id.toString(), p]));

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        totalListings: listings.length,
        activeListings: listings.filter((l) => l.status === 'ACTIVE').length,
        unusedBootstrapCodes: bootstrapCodes.filter((c) => c.status === 'UNUSED').length,
        pendingWithdrawals: withdrawals.filter((w) => w.status === 'PENDING').length,
        activeMilestonePlans: activeMilestones.filter((m) => m.status === 'ACTIVE').length,
      },
      users: profiles.map((p) => ({
        id: p._id.toString(),
        name: p.fullName,
        phone: p.phone,
        email: p.email,
        role: p.role,
        permanentId: p.permanentId,
        referralCode: p.referralCode,
        depth: (p.ancestors || []).length,
        accountStatus: p.status,
        walletBalance: p.walletBalance,
        levelCounts: p.levelCounts,
        createdAt: p.createdAt,
      })),
      bootstrapCodes: bootstrapCodes.map((c) => ({
        id: c._id.toString(),
        code: c.code,
        status: c.status,
        amount: c.amount,
        redeemedByUserId: c.usedBy ? c.usedBy.toString() : null,
        redeemedByName: c.usedBy ? profileMap.get(c.usedBy.toString())?.fullName || null : null,
        usedAt: c.usedAt,
        createdAt: c.createdAt,
      })),
      allCodes: allCodes.map((c) => ({
        id: c._id.toString(),
        code: c.code,
        status: c.status,
        isBootstrap: c.isBootstrap,
        paymentNote: c.paymentNote || '',
        amount: c.amount,
        generatedByName: profileMap.get(c.generatedBy.toString())?.fullName || 'Partner',
        redeemedByName: c.usedBy ? profileMap.get(c.usedBy.toString())?.fullName || null : null,
        usedAt: c.usedAt,
        createdAt: c.createdAt,
      })),
      withdrawals: withdrawals.map((w) => {
        const owner = profileMap.get(w.profileId.toString());
        return {
          id: w._id.toString(),
          userId: w.profileId.toString(),
          userName: owner?.fullName || 'Partner',
          userCode: owner?.referralCode || '',
          amount: w.amount,
          payoutMethod: w.payoutMethod,
          payoutDetails: w.payoutDetails,
          status: w.status,
          reviewNote: w.reviewNote || '',
          createdAt: w.createdAt,
        };
      }),
      activeMilestones: activeMilestones.map((m) => {
        const owner = profileMap.get(m.profileId.toString());
        return {
          id: m._id.toString(),
          profileId: m.profileId.toString(),
          userName: owner?.fullName || 'Partner',
          userCode: owner?.referralCode || '',
          levelReached: m.levelReached,
          monthlyAmount: m.monthlyAmount,
          monthsTotal: m.monthsTotal,
          monthsPaid: m.monthsPaid,
          status: m.status,
          nextPayoutDate: m.nextPayoutDate,
          unlockedAt: m.unlockedAt,
          supersededAt: m.supersededAt ?? null,
          supersededByLevel: m.supersededByLevel ?? null,
        };
      }),
      recentTransactions: recentTransactions.map((t) => {
        const owner = profileMap.get(t.profileId.toString());
        return {
          id: t._id.toString(),
          profileId: t.profileId.toString(),
          userName: owner?.fullName || 'Partner',
          userCode: owner?.referralCode || '',
          txType: t.type,
          direction: t.direction,
          amount: t.amount,
          balanceBefore: t.balanceBefore,
          balanceAfter: t.balanceAfter,
          levelDepth: t.levelDepth,
          note: t.note,
          createdAt: t.createdAt,
        };
      }),
      listings: listings.map((l) => {
        const owner = profileMap.get(l.profileId.toString());
        return {
          id: l._id.toString(),
          ownerName: owner?.fullName || 'Partner',
          ownerCode: owner?.referralCode || '',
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
          createdAt: l.createdAt,
        };
      }),
    });
  } catch (err) {
    return jsonError(err);
  }
}
