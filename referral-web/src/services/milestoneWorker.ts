import { connectMongo, runInTransaction } from '@/lib/mongodb';
import { MonthlyBonusPlanModel } from '@/lib/models/MonthlyBonusPlan';
import {
  addDaysUtc,
  creditProfileInSession,
  debitProfileInSession,
  getCompanyTreasuryIdInSession,
} from '@/services/referralService';

export interface MilestoneProcessSummary {
  processedPlans: number;
  totalCreditedAmount: number;
  details: Array<{
    planId: string;
    profileId: string;
    levelReached: number;
    monthNumber: number;
    amount: number;
    completed: boolean;
  }>;
}

/**
 * Idempotent monthly bonus cron processor.
 * Finds all ACTIVE `monthly_bonus_plans` where `nextPayoutDate <= asOfDate` and `monthsPaid < 12`,
 * credits `monthlyAmount` (`MONTHLY_BONUS`), increments `monthsPaid`, advances `nextPayoutDate`
 * by 30 days, and marks `COMPLETED` at month 12.
 */
export async function processDueMilestoneInstallments(
  asOfDate = new Date()
): Promise<MilestoneProcessSummary> {
  await connectMongo();

  const duePlans = await MonthlyBonusPlanModel.find({
    status: 'ACTIVE',
    monthsPaid: { $lt: 12 },
    nextPayoutDate: { $lte: asOfDate },
  })
    .sort({ nextPayoutDate: 1, levelReached: -1 })
    .lean();

  const details: MilestoneProcessSummary['details'] = [];
  let totalCreditedAmount = 0;

  for (const candidate of duePlans) {
    let keepChecking = true;
    while (keepChecking) {
      keepChecking = false;

      const result = await runInTransaction(async (session) => {
        const current = await MonthlyBonusPlanModel.findOne({
          _id: candidate._id,
          status: 'ACTIVE',
          monthsPaid: { $lt: 12 },
          nextPayoutDate: { $lte: asOfDate },
        }).session(session);

        if (!current || !current.nextPayoutDate) {
          return null;
        }

        const higherPlan = await MonthlyBonusPlanModel.findOne({
          profileId: current.profileId,
          levelReached: { $gt: current.levelReached },
        })
          .sort({ levelReached: -1 })
          .session(session);

        if (higherPlan) {
          await MonthlyBonusPlanModel.findOneAndUpdate(
            {
              _id: current._id,
              status: 'ACTIVE',
            },
            {
              $set: {
                status: 'SUPERSEDED',
                nextPayoutDate: null,
                supersededAt: asOfDate,
                supersededByLevel: higherPlan.levelReached,
              },
            },
            { session }
          );
          return null;
        }

        const nextMonthNum = current.monthsPaid + 1;
        const completed = nextMonthNum >= current.monthsTotal;
        const scheduledDueDate = current.nextPayoutDate;
        const followingDueDate = completed ? null : addDaysUtc(scheduledDueDate, 30);

        const claimedPlan = await MonthlyBonusPlanModel.findOneAndUpdate(
          {
            _id: current._id,
            status: 'ACTIVE',
            monthsPaid: current.monthsPaid,
          },
          {
            $set: {
              monthsPaid: nextMonthNum,
              status: completed ? 'COMPLETED' : 'ACTIVE',
              nextPayoutDate: followingDueDate,
              lastPayoutAt: asOfDate,
            },
          },
          { session, new: true }
        );

        if (!claimedPlan) {
          return null;
        }

        await creditProfileInSession({
          profileId: claimedPlan.profileId,
          amount: claimedPlan.monthlyAmount,
          type: 'MONTHLY_BONUS',
          levelDepth: claimedPlan.levelReached,
          referenceId: claimedPlan._id.toString(),
          idempotencyKey: `milestone:${claimedPlan._id.toString()}:month:${nextMonthNum}`,
          note: `Level ${claimedPlan.levelReached} monthly bonus (${nextMonthNum}/${claimedPlan.monthsTotal})`,
          session,
        });

        const companyId = await getCompanyTreasuryIdInSession(session);
        if (companyId && companyId.toString() !== claimedPlan.profileId.toString()) {
          await debitProfileInSession({
            profileId: companyId,
            amount: claimedPlan.monthlyAmount,
            type: 'BONUS_OUT',
            relatedProfileId: claimedPlan.profileId,
            levelDepth: claimedPlan.levelReached,
            referenceId: claimedPlan._id.toString(),
            idempotencyKey: `bonusout:${claimedPlan._id.toString()}:month:${nextMonthNum}`,
            note: `Level ${claimedPlan.levelReached} monthly bonus payout (${nextMonthNum}/${claimedPlan.monthsTotal})`,
            allowNegative: true,
            session,
          });
        }

        return {
          planId: claimedPlan._id.toString(),
          profileId: claimedPlan.profileId.toString(),
          levelReached: claimedPlan.levelReached,
          monthNumber: nextMonthNum,
          amount: claimedPlan.monthlyAmount,
          completed,
          hasMoreDue: Boolean(followingDueDate && followingDueDate <= asOfDate),
        };
      });

      if (result) {
        details.push({
          planId: result.planId,
          profileId: result.profileId,
          levelReached: result.levelReached,
          monthNumber: result.monthNumber,
          amount: result.amount,
          completed: result.completed,
        });
        totalCreditedAmount += result.amount;
        keepChecking = result.hasMoreDue;
      }
    }
  }

  return {
    processedPlans: details.length,
    totalCreditedAmount,
    details,
  };
}
