'use client';

import Link from 'next/link';
import {
  ArrowRight,
  ArrowsClockwise,
  Bank,
  CheckCircle,
  Key,
  Play,
  Storefront,
  TreeStructure,
  Trophy,
  Users,
} from '@phosphor-icons/react';
import { useAdminContext } from '@/components/AdminContext';
import {
  INSTANT_PAYOUT_BY_LEVEL,
  MILESTONE_LEVELS,
  MILESTONE_RULES,
} from '@/lib/constants';

export default function AdminOverviewPage() {
  const { data, busy, setBusy, setBanner, reload } = useAdminContext();
  if (!data) return null;

  async function runMonthlyJob() {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch('/api/cron/monthly-bonus', { method: 'POST' });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: 'error', text: json.message || 'Milestone run failed.' });
      } else {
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

  const activationRate =
    data.stats.totalUsers > 0
      ? Math.round((data.stats.activeUsers / data.stats.totalUsers) * 100)
      : 0;

  return (
    <>
      <header
        className="card-compact"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--sp-200)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-50)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)', flexWrap: 'wrap' }}>
            <h1 className="heading-4">Super Admin Overview</h1>
            <span className="badge badge-active caption-4">
              <CheckCircle size={14} weight="regular" aria-hidden="true" />
              MongoDB Atlas synced
            </span>
          </div>
          <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
            Monitor partner activations, Mana Clubs visibility, wallet flow, and milestone payouts.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 'var(--sp-100)', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary button-sm"
            disabled={busy}
            onClick={() => reload()}
          >
            <ArrowsClockwise size={16} weight="regular" aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-primary button-sm"
            disabled={busy}
            onClick={runMonthlyJob}
          >
            <Play size={16} weight="regular" aria-hidden="true" />
            Run monthly milestone job
          </button>
        </div>
      </header>

      {/* Interactive Feature KPI Cards */}
      <section className="grid grid-4" aria-label="Platform metrics">
        <Link href="/admin/partners" className="stat-card-link">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="caption-3" style={{ color: 'var(--text-muted)' }}>
              Active / total partners
            </span>
            <Users size={18} weight="regular" color="#34d399" aria-hidden="true" />
          </div>
          <div className="mono heading-4">
            {data.stats.activeUsers} / {data.stats.totalUsers}
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${activationRate}%` }} />
          </div>
          <div className="caption-4" style={{ color: 'var(--text-secondary)' }}>
            {activationRate}% active • {data.stats.inactiveUsers} waiting activation
          </div>
        </Link>

        <Link href="/admin/listings" className="stat-card-link">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="caption-3" style={{ color: 'var(--text-muted)' }}>
              Loki app listings
            </span>
            <Storefront size={18} weight="regular" color="#00e5ff" aria-hidden="true" />
          </div>
          <div className="mono heading-4">
            {data.stats.activeListings} / {data.stats.totalListings}
          </div>
          <div className="caption-4" style={{ color: 'var(--text-secondary)' }}>
            Visible on mobile customer catalog
          </div>
        </Link>

        <Link href="/admin/codes" className="stat-card-link">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="caption-3" style={{ color: 'var(--text-muted)' }}>
              Unused bootstrap codes
            </span>
            <Key size={18} weight="regular" color="#fbbf24" aria-hidden="true" />
          </div>
          <div className="mono heading-4">{data.stats.unusedBootstrapCodes}</div>
          <div className="caption-4" style={{ color: 'var(--text-secondary)' }}>
            ₹1,000 single use activation pins
          </div>
        </Link>

        <Link href="/admin/withdrawals" className="stat-card-link">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="caption-3" style={{ color: 'var(--text-muted)' }}>
              Pending withdrawals
            </span>
            <Bank size={18} weight="regular" color="#f87171" aria-hidden="true" />
          </div>
          <div className="mono heading-4">{data.stats.pendingWithdrawals}</div>
          <div className="caption-4" style={{ color: 'var(--text-secondary)' }}>
            {data.stats.activeMilestonePlans} active 12 month plans
          </div>
        </Link>
      </section>

      {/* Feature Shortcuts */}
      <section className="grid grid-3">
        <Link href="/admin/codes" className="stat-card-link">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="title-3">Issue activation codes</span>
            <ArrowRight size={18} weight="regular" aria-hidden="true" />
          </div>
          <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
            Generate initial ₹1,000 bootstrap codes and inspect usage across partners.
          </p>
        </Link>

        <Link href="/admin/partners" className="stat-card-link">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="title-3">Inspect partner trees</span>
            <TreeStructure size={18} weight="regular" aria-hidden="true" />
          </div>
          <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
            Search partners by phone or code and audit five level downlines and ledgers.
          </p>
        </Link>

        <Link href="/admin/milestones" className="stat-card-link">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="title-3">12 month bonus plans</span>
            <Trophy size={18} weight="regular" aria-hidden="true" />
          </div>
          <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
            Track unlocked milestone schedules and trigger monthly bonus runs on demand.
          </p>
        </Link>
      </section>

      {/* Recent Activity Snapshot */}
      <section className="grid grid-2">
        <div className="card grid" style={{ gap: 'var(--sp-200)', alignContent: 'start' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="heading-6">Recent partners</h2>
            <Link href="/admin/partners" className="caption-1" style={{ color: 'var(--accent)' }}>
              View all
            </Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th className="caption-3">Name</th>
                  <th className="caption-3">Code</th>
                  <th className="caption-3">Status</th>
                  <th className="caption-3">Wallet</th>
                </tr>
              </thead>
              <tbody>
                {data.users.slice(0, 6).map((u) => (
                  <tr key={u.id}>
                    <td className="body-4">{u.name}</td>
                    <td className="mono caption-2">{u.referralCode}</td>
                    <td>
                      <span
                        className={`badge caption-5 ${
                          u.accountStatus === 'ACTIVE' ? 'badge-active' : 'badge-inactive'
                        }`}
                      >
                        {u.accountStatus}
                      </span>
                    </td>
                    <td className="mono body-4">₹{u.walletBalance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card grid" style={{ gap: 'var(--sp-200)', alignContent: 'start' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="heading-6">Recent wallet ledger</h2>
            <Link href="/admin/wallet" className="caption-1" style={{ color: 'var(--accent)' }}>
              View ledger
            </Link>
          </div>
          {data.recentTransactions.length === 0 ? (
            <div className="card-inner">
              <div className="title-4">No wallet transactions recorded yet</div>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th className="caption-3">Partner</th>
                    <th className="caption-3">Type</th>
                    <th className="caption-3">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentTransactions.slice(0, 6).map((tx) => (
                    <tr key={tx.id}>
                      <td className="body-4">{tx.userName}</td>
                      <td className="mono caption-4">{tx.txType}</td>
                      <td
                        className="mono body-4"
                        style={{
                          color: tx.direction === 'CREDIT' ? 'var(--success)' : 'var(--danger)',
                        }}
                      >
                        {tx.direction === 'CREDIT' ? '+' : '-'}₹{tx.amount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Active Compensation Schedule Reference */}
      <section className="card grid" style={{ gap: 'var(--sp-200)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--sp-100)' }}>
          <h2 className="heading-6">Five level payout and milestone rules</h2>
          <span className="caption-4" style={{ color: 'var(--text-muted)' }}>
            ₹1,000 activation fee • Atomic ledger
          </span>
        </div>
        <div className="grid grid-5-levels" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--sp-100)' }}>
          {MILESTONE_LEVELS.map((lvl) => {
            const rule = MILESTONE_RULES[lvl];
            return (
              <div key={lvl} className="card-inner grid" style={{ gap: 'var(--sp-50)' }}>
                <div className="mono caption-3" style={{ color: 'var(--accent)' }}>
                  LEVEL {lvl}
                </div>
                <div className="mono title-3">₹{INSTANT_PAYOUT_BY_LEVEL[lvl]} instant</div>
                <div className="caption-2" style={{ color: 'var(--text-secondary)' }}>
                  {rule.targetActive.toLocaleString('en-IN')} active → ₹
                  {rule.monthlyAmount.toLocaleString('en-IN')}/mo × 12
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
