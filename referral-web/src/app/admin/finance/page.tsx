'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowsClockwise,
  Bank,
  ChartLineUp,
  CheckCircle,
  CurrencyInr,
  Scales,
  ShieldCheck,
  Trophy,
  WarningCircle,
} from '@phosphor-icons/react';

type PeriodKey = 'all' | 'month' | '30d' | '7d';

interface FinancePayload {
  success: boolean;
  period: PeriodKey;
  startDate: string | null;
  revenue: {
    totalActivatedCount: number;
    grossActivationRevenue: number;
    usedPartnerCount: number;
    usedPartnerRevenue: number;
    usedBootstrapCount: number;
    usedBootstrapRevenue: number;
    unusedPartnerCount: number;
    unusedPartnerAmount: number;
    unusedBootstrapCount: number;
    unusedBootstrapAmount: number;
  };
  expenses: {
    instantReferralCount: number;
    instantReferralAmount: number;
    monthlyBonusCount: number;
    monthlyBonusAmount: number;
    totalCommissionsPaid: number;
    avgCommissionPerActivation: number;
    instantByLevel: Array<{ level: number; count: number; amount: number }>;
  };
  profit: {
    netOperatingProfit: number;
    grossMarginPercent: number;
    codeSaleCreditsCount: number;
    codeSaleCreditsAmount: number;
    commissionOutDebitsCount: number;
    commissionOutDebitsAmount: number;
    bonusOutDebitsCount: number;
    bonusOutDebitsAmount: number;
    allTimeBootstrapCashCount: number;
    allTimeBootstrapCashIn: number;
    netBankCash: number;
    adminBootstrapCreditsCount: number;
    adminBootstrapCreditsAmount: number;
    codeGenDebitsCount: number;
    codeGenDebitsAmount: number;
    p2pTransferVolume: number;
    p2pTransferCount: number;
    p2pTransferNetZeroCheck: number;
  };
  liabilities: {
    partnerWalletLiability: number;
    adminWalletBalance: number;
    totalWalletBalances: number;
    pendingWithdrawalsCount: number;
    pendingWithdrawalsAmount: number;
    approvedWithdrawalsAllTimeCount: number;
    approvedWithdrawalsAllTimeAmount: number;
    activeMilestonePlans: number;
    completedMilestonePlans: number;
    supersededMilestonePlans: number;
    activeMilestoneRemainingLiability: number;
    totalImmediateObligations: number;
  };
  withdrawalsPeriod: {
    pendingCount: number;
    pendingAmount: number;
    approvedCount: number;
    approvedAmount: number;
    rejectedCount: number;
    rejectedAmount: number;
  };
  users: {
    totalAccounts: number;
    activeUsers: number;
    inactiveUsers: number;
  };
  audit: {
    allTimeCredits: number;
    allTimeDebits: number;
    ledgerNetBalance: number;
    totalWalletBalances: number;
    ledgerDrift: number;
    isBalanced: boolean;
  };
}

function inr(n: number) {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

export default function AdminFinancePage() {
  const [period, setPeriod] = useState<PeriodKey>('all');
  const [finance, setFinance] = useState<FinancePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFinance = useCallback(async (targetPeriod: PeriodKey) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/finance?period=${encodeURIComponent(targetPeriod)}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message || 'Failed to load finance report');
      } else {
        setFinance(json);
      }
    } catch {
      setError('Network error loading finance report');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFinance(period);
  }, [period, loadFinance]);

  const periodOptions: Array<{ key: PeriodKey; label: string }> = [
    { key: 'all', label: 'All Time' },
    { key: 'month', label: 'This Month' },
    { key: '30d', label: 'Last 30 Days' },
    { key: '7d', label: 'Last 7 Days' },
  ];

  return (
    <div className="grid" style={{ gap: 'var(--sp-300)' }}>
      {/* Header + Period Selector */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 'var(--sp-200)',
        }}
      >
        <div className="grid" style={{ gap: 'var(--sp-50)' }}>
          <h1 className="heading-5">Finance &amp; Profit / Loss</h1>
          <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
            Exact ledger-backed revenue, commission payouts, operating surplus, and liabilities.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {periodOptions.map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`btn btn-sm ${period === opt.key ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPeriod(opt.key)}
            >
              {opt.label}
            </button>
          ))}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => loadFinance(period)}
            disabled={loading}
          >
            <ArrowsClockwise size={15} weight="bold" aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <WarningCircle size={18} weight="regular" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading && !finance ? (
        <div className="card">
          <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
            Calculating exact ledger totals...
          </p>
        </div>
      ) : finance ? (
        <>
          {/* Audit Sanity Banner */}
          <div
            className={`alert ${finance.audit.isBalanced ? 'alert-success' : 'alert-error'}`}
            role="status"
          >
            {finance.audit.isBalanced ? (
              <ShieldCheck size={20} weight="duotone" aria-hidden="true" />
            ) : (
              <WarningCircle size={20} weight="duotone" aria-hidden="true" />
            )}
            <span>
              {finance.audit.isBalanced
                ? `All-Time Ledger Balanced (₹0 drift): Total Credits ${inr(
                    finance.audit.allTimeCredits
                  )} − Total Debits ${inr(finance.audit.allTimeDebits)} = Wallet Balances ${inr(
                    finance.audit.totalWalletBalances
                  )}.`
                : `Ledger Drift Detected (${inr(finance.audit.ledgerDrift)}): Ledger net ${inr(
                    finance.audit.ledgerNetBalance
                  )} vs Wallet sum ${inr(finance.audit.totalWalletBalances)}.`}
            </span>
          </div>

          {/* 3 Simple Top KPI Cards: Total Bank Cash − Partner Wallets = Net Profit */}
          <div className="grid grid-3" style={{ gap: 'var(--sp-200)' }}>
            <div className="card grid" style={{ gap: 'var(--sp-75)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bank size={18} weight="duotone" color="#00e5ff" aria-hidden="true" />
                <span className="caption-2" style={{ color: 'var(--text-secondary)' }}>
                  Total Bank Cash
                </span>
              </div>
              <div className="heading-4 mono" style={{ color: 'var(--accent)' }}>
                {inr(finance.profit.netBankCash)}
              </div>
              <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                Cash In {inr(finance.profit.allTimeBootstrapCashIn)} − Paid Out{' '}
                {inr(finance.liabilities.approvedWithdrawalsAllTimeAmount)}
              </div>
            </div>

            <div className="card grid" style={{ gap: 'var(--sp-75)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Trophy size={18} weight="duotone" color="#ffb800" aria-hidden="true" />
                <span className="caption-2" style={{ color: 'var(--text-secondary)' }}>
                  Partner Wallets Cash
                </span>
              </div>
              <div className="heading-4 mono" style={{ color: 'var(--warning)' }}>
                {inr(finance.liabilities.totalImmediateObligations)}
              </div>
              <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                Wallets {inr(finance.liabilities.partnerWalletLiability)} + Pending{' '}
                {inr(finance.liabilities.pendingWithdrawalsAmount)}
              </div>
            </div>

            <div className="card grid" style={{ gap: 'var(--sp-75)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ChartLineUp size={18} weight="duotone" color="#00ff9d" aria-hidden="true" />
                <span className="caption-2" style={{ color: 'var(--text-secondary)' }}>
                  Net Profit (Bank − Partner Wallets)
                </span>
              </div>
              <div
                className="heading-4 mono"
                style={{
                  color:
                    finance.profit.netBankCash - finance.liabilities.totalImmediateObligations >= 0
                      ? 'var(--success)'
                      : 'var(--danger)',
                }}
              >
                {inr(finance.profit.netBankCash - finance.liabilities.totalImmediateObligations)}
              </div>
              <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                {inr(finance.profit.netBankCash)} −{' '}
                {inr(finance.liabilities.totalImmediateObligations)}
              </div>
            </div>
          </div>

          {/* Clear-Cut P&L Breakdown + Liabilities */}
          <div className="grid grid-2" style={{ gap: 'var(--sp-200)' }}>
            {/* Statement of Revenue & Operating Profit */}
            <section className="card grid" style={{ gap: 'var(--sp-200)', alignContent: 'start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Scales size={20} weight="duotone" color="#00e5ff" aria-hidden="true" />
                <h2 className="heading-6">Clear-Cut Revenue &amp; Profit Statement</h2>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th className="caption-3">Line Item</th>
                      <th className="caption-3">Count</th>
                      <th className="caption-3" style={{ textAlign: 'right' }}>
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <div className="body-6">Partner-Paid Codes Activated</div>
                        <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                          Redeemed codes funded from partner wallets
                        </div>
                      </td>
                      <td className="mono body-6">{finance.revenue.usedPartnerCount}</td>
                      <td className="mono body-4" style={{ textAlign: 'right', color: 'var(--success)' }}>
                        +{inr(finance.revenue.usedPartnerRevenue)}
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <div className="body-6">Admin Bootstrap Codes Activated</div>
                        <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                          Redeemed admin-issued codes (direct cash/seed)
                        </div>
                      </td>
                      <td className="mono body-6">{finance.revenue.usedBootstrapCount}</td>
                      <td className="mono body-4" style={{ textAlign: 'right', color: 'var(--success)' }}>
                        +{inr(finance.revenue.usedBootstrapRevenue)}
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <div className="body-6" style={{ fontWeight: 600 }}>
                          Gross Activated Revenue
                        </div>
                      </td>
                      <td className="mono body-6">{finance.revenue.totalActivatedCount}</td>
                      <td className="mono body-4" style={{ textAlign: 'right', fontWeight: 700 }}>
                        {inr(finance.revenue.grossActivationRevenue)}
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <div className="body-6">Less: 5-Level Instant Referral Payouts</div>
                        <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                          Credited immediately to uplines (max ₹310/activation)
                        </div>
                      </td>
                      <td className="mono body-6">{finance.expenses.instantReferralCount}</td>
                      <td className="mono body-4" style={{ textAlign: 'right', color: 'var(--danger)' }}>
                        −{inr(finance.expenses.instantReferralAmount)}
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <div className="body-6">Less: Monthly Milestone Bonuses Paid</div>
                        <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                          Credited by monthly bonus processor
                        </div>
                      </td>
                      <td className="mono body-6">{finance.expenses.monthlyBonusCount}</td>
                      <td className="mono body-4" style={{ textAlign: 'right', color: 'var(--danger)' }}>
                        −{inr(finance.expenses.monthlyBonusAmount)}
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <div className="body-6" style={{ fontWeight: 600 }}>
                          Net Operating Surplus
                        </div>
                        <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                          Before unredeemed e-pins &amp; future 12-mo commitments
                        </div>
                      </td>
                      <td className="mono caption-5">{finance.profit.grossMarginPercent}%</td>
                      <td
                        className="mono body-4"
                        style={{
                          textAlign: 'right',
                          fontWeight: 700,
                          color:
                            finance.profit.netOperatingProfit >= 0
                              ? 'var(--success)'
                              : 'var(--danger)',
                        }}
                      >
                        {inr(finance.profit.netOperatingProfit)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Company Treasury & Real Bank Cash Flow */}
              <div className="card-inner grid" style={{ gap: 'var(--sp-100)' }}>
                <div className="title-4">Company Account Treasury Flow (Period)</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span className="body-6" style={{ color: 'var(--text-secondary)' }}>
                    Code Sales Credited to Treasury ({finance.profit.codeSaleCreditsCount})
                  </span>
                  <span className="mono body-6" style={{ color: 'var(--success)' }}>
                    +{inr(finance.profit.codeSaleCreditsAmount)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span className="body-6" style={{ color: 'var(--text-secondary)' }}>
                    Instant Commissions Paid from Treasury ({finance.profit.commissionOutDebitsCount})
                  </span>
                  <span className="mono body-6" style={{ color: 'var(--danger)' }}>
                    −{inr(finance.profit.commissionOutDebitsAmount)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span className="body-6" style={{ color: 'var(--text-secondary)' }}>
                    Monthly Bonuses Paid from Treasury ({finance.profit.bonusOutDebitsCount})
                  </span>
                  <span className="mono body-6" style={{ color: 'var(--danger)' }}>
                    −{inr(finance.profit.bonusOutDebitsAmount)}
                  </span>
                </div>
              </div>

              {/* Non-Revenue / Deferred Items (Explicitly Separated so not misleading) */}
              <div className="card-inner grid" style={{ gap: 'var(--sp-100)' }}>
                <div className="title-4">Separate Non-Revenue &amp; Deferred Items</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span className="body-6" style={{ color: 'var(--text-secondary)' }}>
                    Unused Partner E-Pins ({finance.revenue.unusedPartnerCount}) — pre-paid, waiting
                    activation
                  </span>
                  <span className="mono body-6">{inr(finance.revenue.unusedPartnerAmount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span className="body-6" style={{ color: 'var(--text-secondary)' }}>
                    Unused Bootstrap Codes ({finance.revenue.unusedBootstrapCount}) — unissued
                    inventory
                  </span>
                  <span className="mono body-6">{inr(finance.revenue.unusedBootstrapAmount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span className="body-6" style={{ color: 'var(--text-secondary)' }}>
                    Admin Manual Wallet Credits ({finance.profit.adminBootstrapCreditsCount}) —
                    non-revenue seed
                  </span>
                  <span className="mono body-6" style={{ color: 'var(--warning)' }}>
                    {inr(finance.profit.adminBootstrapCreditsAmount)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span className="body-6" style={{ color: 'var(--text-secondary)' }}>
                    P2P Internal Transfers ({finance.profit.p2pTransferCount}) — net zero system
                    impact
                  </span>
                  <span className="mono body-6">{inr(finance.profit.p2pTransferVolume)}</span>
                </div>
              </div>
            </section>

            {/* Right Column: Instant Level Breakdown + All-Time Liabilities */}
            <div className="grid" style={{ gap: 'var(--sp-200)', alignContent: 'start' }}>
              <section className="card grid" style={{ gap: 'var(--sp-150)' }}>
                <h2 className="heading-6">5-Level Instant Payout Breakdown</h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th className="caption-3">Level</th>
                        <th className="caption-3">Payouts</th>
                        <th className="caption-3" style={{ textAlign: 'right' }}>
                          Total Paid
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {finance.expenses.instantByLevel.map((row) => (
                        <tr key={row.level}>
                          <td className="body-6">Level {row.level}</td>
                          <td className="mono body-6">{row.count}</td>
                          <td className="mono body-4" style={{ textAlign: 'right' }}>
                            {inr(row.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="card grid" style={{ gap: 'var(--sp-150)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CheckCircle size={20} weight="duotone" color="#60a5fa" aria-hidden="true" />
                  <h2 className="heading-6">All-Time Liabilities &amp; Cash Paid Out</h2>
                </div>
                <div className="card-inner grid" style={{ gap: 'var(--sp-100)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <span className="body-6" style={{ color: 'var(--text-secondary)' }}>
                      Company Account (Treasury) Balance
                    </span>
                    <span className="mono body-4" style={{ color: 'var(--success)' }}>
                      {inr(finance.liabilities.adminWalletBalance)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <span className="body-6" style={{ color: 'var(--text-secondary)' }}>
                      Partner Wallet Balances Held
                    </span>
                    <span className="mono body-4">
                      {inr(finance.liabilities.partnerWalletLiability)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <span className="body-6" style={{ color: 'var(--text-secondary)' }}>
                      Pending Withdrawals ({finance.liabilities.pendingWithdrawalsCount})
                    </span>
                    <span className="mono body-4" style={{ color: 'var(--warning)' }}>
                      {inr(finance.liabilities.pendingWithdrawalsAmount)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <span className="body-6" style={{ color: 'var(--text-secondary)' }}>
                      Approved Cash Withdrawals Paid Out ({finance.liabilities.approvedWithdrawalsAllTimeCount})
                    </span>
                    <span className="mono body-4" style={{ color: 'var(--danger)' }}>
                      {inr(finance.liabilities.approvedWithdrawalsAllTimeAmount)}
                    </span>
                  </div>
                  <div className="divider-line" />
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <div className="body-6">Future Committed Milestone Liability</div>
                      <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                        {finance.liabilities.activeMilestonePlans} active plans remaining installments
                        (excludes {finance.liabilities.supersededMilestonePlans} superseded)
                      </div>
                    </div>
                    <span className="mono body-4" style={{ color: 'var(--warning)' }}>
                      {inr(finance.liabilities.activeMilestoneRemainingLiability)}
                    </span>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
