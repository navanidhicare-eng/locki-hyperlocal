import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireAdminSession } from '@/lib/apiResponse';
import { connectMongo } from '@/lib/mongodb';
import { ActivationCodeModel } from '@/lib/models/ActivationCode';
import { MonthlyBonusPlanModel } from '@/lib/models/MonthlyBonusPlan';
import { ReferralProfileModel } from '@/lib/models/ReferralProfile';
import { WalletTransactionModel } from '@/lib/models/WalletTransaction';
import { WithdrawalRequestModel } from '@/lib/models/WithdrawalRequest';

type PeriodKey = 'all' | '7d' | '30d' | 'month';

function resolveStartDate(period: string | null): Date | null {
  const now = new Date();
  if (period === '7d') {
    return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  }
  if (period === '30d') {
    return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }
  if (period === 'month') {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  return null;
}

export async function GET(req: NextRequest) {
  try {
    await requireAdminSession(req);
    await connectMongo();

    const periodParam = (req.nextUrl.searchParams.get('period') || 'all') as PeriodKey;
    const startDate = resolveStartDate(periodParam);

    const usedCodeMatch = startDate
      ? { status: 'USED', usedAt: { $gte: startDate } }
      : { status: 'USED' };
    const createdCodeMatch = startDate ? { createdAt: { $gte: startDate } } : {};
    const txMatch = startDate ? { createdAt: { $gte: startDate } } : {};
    const withdrawalMatch = startDate ? { createdAt: { $gte: startDate } } : {};

    const [
      usedCodesAgg,
      allTimeBootstrapUsedAgg,
      allCodesAgg,
      txByTypeAgg,
      instantByLevelAgg,
      withdrawalsPeriodAgg,
      withdrawalsAllAgg,
      walletLiabilityAgg,
      milestoneLiabilityAgg,
      ledgerBalanceAgg,
      userCountsAgg,
    ] = await Promise.all([
      // 1. Activated (USED) codes grouped by isBootstrap
      ActivationCodeModel.aggregate([
        { $match: usedCodeMatch },
        {
          $group: {
            _id: '$isBootstrap',
            count: { $sum: 1 },
            amount: { $sum: '$amount' },
          },
        },
      ]),

      // 1b. All-time issued bootstrap codes (UNUSED + USED — Cash/UPI collected when issued)
      ActivationCodeModel.aggregate([
        { $match: { isBootstrap: true, status: { $in: ['UNUSED', 'USED'] } } },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            amount: { $sum: '$amount' },
          },
        },
      ]),

      // 2. All codes (USED vs UNUSED, partner vs bootstrap) in period
      ActivationCodeModel.aggregate([
        { $match: createdCodeMatch },
        {
          $group: {
            _id: { status: '$status', isBootstrap: '$isBootstrap' },
            count: { $sum: 1 },
            amount: { $sum: '$amount' },
          },
        },
      ]),

      // 3. Wallet transactions grouped by type + direction in period
      WalletTransactionModel.aggregate([
        { $match: txMatch },
        {
          $group: {
            _id: { type: '$type', direction: '$direction' },
            count: { $sum: 1 },
            amount: { $sum: '$amount' },
          },
        },
      ]),

      // 4. Instant referral payouts broken down by level (1..5) in period
      WalletTransactionModel.aggregate([
        { $match: { ...txMatch, type: 'INSTANT_REF', direction: 'CREDIT' } },
        {
          $group: {
            _id: '$levelDepth',
            count: { $sum: 1 },
            amount: { $sum: '$amount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // 5. Withdrawals in selected period
      WithdrawalRequestModel.aggregate([
        { $match: withdrawalMatch },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            amount: { $sum: '$amount' },
          },
        },
      ]),

      // 6. All-time withdrawals (for exact cash-out & pending liability)
      WithdrawalRequestModel.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            amount: { $sum: '$amount' },
          },
        },
      ]),

      // 7. Current outstanding wallet balances (split partner vs admin)
      ReferralProfileModel.aggregate([
        {
          $group: {
            _id: '$role',
            count: { $sum: 1 },
            totalBalance: { $sum: '$walletBalance' },
          },
        },
      ]),

      // 8. Future committed milestone bonus liability (ONLY ACTIVE plans)
      MonthlyBonusPlanModel.aggregate([
        {
          $group: {
            _id: '$status',
            planCount: { $sum: 1 },
            paidSoFar: { $sum: { $multiply: ['$monthsPaid', '$monthlyAmount'] } },
            remainingLiability: {
              $sum: {
                $multiply: [
                  { $max: [0, { $subtract: ['$monthsTotal', '$monthsPaid'] }] },
                  '$monthlyAmount',
                ],
              },
            },
          },
        },
      ]),

      // 9. Ledger integrity check (all-time credits - debits vs sum of walletBalance)
      WalletTransactionModel.aggregate([
        {
          $group: {
            _id: '$direction',
            amount: { $sum: '$amount' },
          },
        },
      ]),

      // 10. User activation counts
      ReferralProfileModel.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    // Parse USED codes (activated revenue)
    let usedPartnerCount = 0;
    let usedPartnerRevenue = 0;
    let usedBootstrapCount = 0;
    let usedBootstrapRevenue = 0;
    for (const row of usedCodesAgg) {
      if (row._id === true) {
        usedBootstrapCount = row.count;
        usedBootstrapRevenue = row.amount;
      } else {
        usedPartnerCount = row.count;
        usedPartnerRevenue = row.amount;
      }
    }
    const totalActivatedCount = usedPartnerCount + usedBootstrapCount;
    const grossActivationRevenue = usedPartnerRevenue + usedBootstrapRevenue;

    // Parse UNUSED codes (pre-paid partner e-pins vs unredeemed bootstrap codes)
    let unusedPartnerCount = 0;
    let unusedPartnerAmount = 0;
    let unusedBootstrapCount = 0;
    let unusedBootstrapAmount = 0;
    for (const row of allCodesAgg) {
      if (row._id?.status === 'UNUSED') {
        if (row._id?.isBootstrap) {
          unusedBootstrapCount = row.count;
          unusedBootstrapAmount = row.amount;
        } else {
          unusedPartnerCount = row.count;
          unusedPartnerAmount = row.amount;
        }
      }
    }

    // Parse wallet transactions by type
    const txMap = new Map<string, { count: number; amount: number }>();
    for (const row of txByTypeAgg) {
      txMap.set(`${row._id.type}:${row._id.direction}`, {
        count: row.count,
        amount: row.amount,
      });
    }
    const getTx = (type: string, direction: 'CREDIT' | 'DEBIT') =>
      txMap.get(`${type}:${direction}`) || { count: 0, amount: 0 };

    const instantCommissions = getTx('INSTANT_REF', 'CREDIT');
    const monthlyBonusesPaid = getTx('MONTHLY_BONUS', 'CREDIT');
    const codeSaleCredits = getTx('CODE_SALE', 'CREDIT');
    const commissionOutDebits = getTx('COMMISSION_OUT', 'DEBIT');
    const bonusOutDebits = getTx('BONUS_OUT', 'DEBIT');
    const codeGenDebits = getTx('CODE_GEN', 'DEBIT');
    const adminBootstrapCredits = getTx('ADMIN_BOOTSTRAP', 'CREDIT');
    const transferOut = getTx('TRANSFER_OUT', 'DEBIT');
    const transferIn = getTx('TRANSFER_IN', 'CREDIT');

    const allTimeBootstrapCashIn = allTimeBootstrapUsedAgg[0]?.amount || 0;
    const allTimeBootstrapCashCount = allTimeBootstrapUsedAgg[0]?.count || 0;

    const totalCommissionsPaid = instantCommissions.amount + monthlyBonusesPaid.amount;
    const netOperatingProfit = grossActivationRevenue - totalCommissionsPaid;
    const grossMarginPercent =
      grossActivationRevenue > 0
        ? Number(((netOperatingProfit / grossActivationRevenue) * 100).toFixed(2))
        : 0;
    const avgCommissionPerActivation =
      totalActivatedCount > 0 ? Math.round(instantCommissions.amount / totalActivatedCount) : 0;

    // Level-by-level instant payout breakdown (L1..L5)
    const instantByLevel = ([1, 2, 3, 4, 5] as const).map((lvl) => {
      const found = instantByLevelAgg.find((r) => r._id === lvl);
      return {
        level: lvl,
        count: found?.count || 0,
        amount: found?.amount || 0,
      };
    });

    // Withdrawals (period + all-time)
    const parseWithdrawals = (rows: Array<{ _id: string; count: number; amount: number }>) => {
      const map = new Map(rows.map((r) => [r._id, r]));
      return {
        pendingCount: map.get('PENDING')?.count || 0,
        pendingAmount: map.get('PENDING')?.amount || 0,
        approvedCount: map.get('APPROVED')?.count || 0,
        approvedAmount: map.get('APPROVED')?.amount || 0,
        rejectedCount: map.get('REJECTED')?.count || 0,
        rejectedAmount: map.get('REJECTED')?.amount || 0,
      };
    };
    const withdrawalsPeriod = parseWithdrawals(withdrawalsPeriodAgg);
    const withdrawalsAllTime = parseWithdrawals(withdrawalsAllAgg);

    // Wallet balances across all users
    let partnerWalletLiability = 0;
    let adminWalletBalance = 0;
    let totalAccounts = 0;
    for (const row of walletLiabilityAgg) {
      totalAccounts += row.count;
      if (row._id === 'super_admin' || row._id === 'SUPER_ADMIN') {
        adminWalletBalance += row.totalBalance;
      } else {
        partnerWalletLiability += row.totalBalance;
      }
    }
    const totalWalletBalances = partnerWalletLiability + adminWalletBalance;

    // Milestone bonus liability
    let activeMilestonePlans = 0;
    let activeMilestoneRemainingLiability = 0;
    let completedMilestonePlans = 0;
    let supersededMilestonePlans = 0;
    for (const row of milestoneLiabilityAgg) {
      if (row._id === 'ACTIVE') {
        activeMilestonePlans = row.planCount;
        activeMilestoneRemainingLiability = row.remainingLiability;
      } else if (row._id === 'COMPLETED') {
        completedMilestonePlans = row.planCount;
      } else if (row._id === 'SUPERSEDED') {
        supersededMilestonePlans = row.planCount;
      }
    }

    // Ledger integrity (all-time)
    let allTimeCredits = 0;
    let allTimeDebits = 0;
    for (const row of ledgerBalanceAgg) {
      if (row._id === 'CREDIT') allTimeCredits = row.amount;
      if (row._id === 'DEBIT') allTimeDebits = row.amount;
    }
    const ledgerNetBalance = allTimeCredits - allTimeDebits;
    const ledgerDrift = totalWalletBalances - ledgerNetBalance;

    // Active vs Inactive user counts
    let activeUsers = 0;
    let inactiveUsers = 0;
    for (const row of userCountsAgg) {
      if (row._id === 'ACTIVE') activeUsers = row.count;
      if (row._id === 'INACTIVE') inactiveUsers = row.count;
    }

    return NextResponse.json({
      success: true,
      period: periodParam,
      startDate: startDate ? startDate.toISOString() : null,
      revenue: {
        totalActivatedCount,
        grossActivationRevenue,
        usedPartnerCount,
        usedPartnerRevenue,
        usedBootstrapCount,
        usedBootstrapRevenue,
        unusedPartnerCount,
        unusedPartnerAmount,
        unusedBootstrapCount,
        unusedBootstrapAmount,
      },
      expenses: {
        instantReferralCount: instantCommissions.count,
        instantReferralAmount: instantCommissions.amount,
        monthlyBonusCount: monthlyBonusesPaid.count,
        monthlyBonusAmount: monthlyBonusesPaid.amount,
        totalCommissionsPaid,
        avgCommissionPerActivation,
        instantByLevel,
      },
      profit: {
        netOperatingProfit,
        grossMarginPercent,
        codeSaleCreditsCount: codeSaleCredits.count,
        codeSaleCreditsAmount: codeSaleCredits.amount,
        commissionOutDebitsCount: commissionOutDebits.count,
        commissionOutDebitsAmount: commissionOutDebits.amount,
        bonusOutDebitsCount: bonusOutDebits.count,
        bonusOutDebitsAmount: bonusOutDebits.amount,
        allTimeBootstrapCashCount,
        allTimeBootstrapCashIn,
        netBankCash: allTimeBootstrapCashIn - withdrawalsAllTime.approvedAmount,
        adminBootstrapCreditsCount: adminBootstrapCredits.count,
        adminBootstrapCreditsAmount: adminBootstrapCredits.amount,
        codeGenDebitsCount: codeGenDebits.count,
        codeGenDebitsAmount: codeGenDebits.amount,
        p2pTransferVolume: transferOut.amount,
        p2pTransferCount: transferOut.count,
        p2pTransferNetZeroCheck: transferIn.amount - transferOut.amount,
      },
      liabilities: {
        partnerWalletLiability,
        adminWalletBalance,
        totalWalletBalances,
        pendingWithdrawalsCount: withdrawalsAllTime.pendingCount,
        pendingWithdrawalsAmount: withdrawalsAllTime.pendingAmount,
        approvedWithdrawalsAllTimeCount: withdrawalsAllTime.approvedCount,
        approvedWithdrawalsAllTimeAmount: withdrawalsAllTime.approvedAmount,
        activeMilestonePlans,
        completedMilestonePlans,
        supersededMilestonePlans,
        activeMilestoneRemainingLiability,
        totalImmediateObligations: partnerWalletLiability + withdrawalsAllTime.pendingAmount,
      },
      withdrawalsPeriod,
      users: {
        totalAccounts,
        activeUsers,
        inactiveUsers,
      },
      audit: {
        allTimeCredits,
        allTimeDebits,
        ledgerNetBalance,
        totalWalletBalances,
        ledgerDrift,
        isBalanced: ledgerDrift === 0,
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}
