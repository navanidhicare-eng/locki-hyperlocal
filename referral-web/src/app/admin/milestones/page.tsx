'use client';

import { useState } from 'react';
import { Play } from '@phosphor-icons/react';
import { useAdminContext } from '@/components/AdminContext';

export default function AdminMilestonesPage() {
  const { data, busy, setBusy, setBanner, reload } = useAdminContext();
  const [lastSummary, setLastSummary] = useState<{
    processedPlans: number;
    totalCreditedAmount: number;
  } | null>(null);

  if (!data) return null;

  async function runMonthlyBonus() {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch('/api/cron/monthly-bonus', { method: 'POST' });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: 'error', text: json.message || 'Milestone run failed.' });
      } else {
        setLastSummary({
          processedPlans: json.processedPlans,
          totalCreditedAmount: json.totalCreditedAmount,
        });
        setBanner({
          type: 'success',
          text: `Processed ${json.processedPlans} installment(s) totaling ₹${json.totalCreditedAmount}.`,
        });
        await reload();
      }
    } finally {
      setBusy(false);
    }
  }

  const plans = data.activeMilestones || [];

  return (
    <>
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--sp-200)',
        }}
      >
        <div>
          <h1 className="heading-4">Milestones and Monthly Cron</h1>
          <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
            Track unlocked twelve month bonus plans and execute due monthly installment payouts.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary button-sm"
          disabled={busy}
          onClick={runMonthlyBonus}
        >
          <Play size={16} weight="regular" aria-hidden="true" />
          Run monthly bonus job
        </button>
      </header>

      {lastSummary && (
        <section className="card-inner">
          <div className="title-4">Latest execution summary</div>
          <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
            Credited {lastSummary.processedPlans} due plan(s) for a total of ₹
            {lastSummary.totalCreditedAmount.toLocaleString('en-IN')}.
          </p>
        </section>
      )}

      <section className="card grid" style={{ gap: 'var(--sp-200)' }}>
        <h2 className="heading-6">Unlocked bonus schedules ({plans.length})</h2>
        {plans.length === 0 ? (
          <div className="card-inner grid" style={{ gap: 'var(--sp-75)' }}>
            <div className="title-4">No milestone bonus plans unlocked yet</div>
            <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
              Plans unlock automatically when any partner reaches 25, 625, 15,625, 3,90,625, or
              97,65,625 active members at a level.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th className="caption-3">Partner</th>
                  <th className="caption-3">Level</th>
                  <th className="caption-3">Monthly bonus</th>
                  <th className="caption-3">Installments</th>
                  <th className="caption-3">Next payout</th>
                  <th className="caption-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((p) => (
                  <tr key={p.id}>
                    <td className="body-4">
                      {p.userName}{' '}
                      <span className="mono caption-5" style={{ color: 'var(--text-muted)' }}>
                        {p.userCode}
                      </span>
                    </td>
                    <td className="mono body-4">L{p.levelReached}</td>
                    <td className="mono body-4">₹{p.monthlyAmount.toLocaleString('en-IN')}</td>
                    <td className="mono caption-2">
                      {p.monthsPaid} / {p.monthsTotal}
                    </td>
                    <td className="caption-2">
                      {p.status === 'SUPERSEDED'
                        ? `Stopped (Upgraded to L${p.supersededByLevel ?? ''})`
                        : p.nextPayoutDate
                          ? new Date(p.nextPayoutDate).toLocaleDateString('en-IN')
                          : 'Completed'}
                    </td>
                    <td>
                      <span
                        className={`badge caption-3 ${
                          p.status === 'ACTIVE' ? 'badge-active' : 'badge-neutral'
                        }`}
                      >
                        {p.status === 'SUPERSEDED'
                          ? `Superseded (L${p.supersededByLevel ?? ''})`
                          : p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
