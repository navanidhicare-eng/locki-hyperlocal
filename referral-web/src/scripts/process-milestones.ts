import { processDueMilestoneInstallments } from '@/services/milestoneWorker';

async function main() {
  const summary = await processDueMilestoneInstallments(new Date());
  console.log(
    `✅ Milestone Processor complete: ${summary.processedPlans} installment(s) credited, total ₹${summary.totalCreditedAmount}`
  );
  if (summary.details.length > 0) {
    console.table(summary.details);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error('Milestone worker error:', err);
  process.exit(1);
});
