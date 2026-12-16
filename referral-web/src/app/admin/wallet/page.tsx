'use client';

import { useState } from 'react';
import { useAdminContext } from '@/components/AdminContext';

export default function AdminWalletPage() {
  const { data } = useAdminContext();
  const [typeFilter, setTypeFilter] = useState('ALL');

  if (!data) return null;

  const txRows = (data.recentTransactions || []).filter((tx) =>
    typeFilter === 'ALL' ? true : tx.txType === typeFilter
  );

  return (
    <>
      <header>
        <h1 className="heading-4">Platform Ledger</h1>
        <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
          Audit immutable wallet transactions across every partner and the Company Account.
        </p>
      </header>

      <section className="card grid" style={{ gap: 'var(--sp-200)' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 'var(--sp-100)',
          }}
        >
          <h2 className="heading-6">Immutable ledger ({txRows.length})</h2>
          <select
            className="select"
            style={{ maxWidth: 220 }}
            aria-label="Filter transactions by type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="ALL">All transaction types</option>
            <option value="CODE_SALE">CODE_SALE</option>
            <option value="CODE_GEN">CODE_GEN</option>
            <option value="INSTANT_REF">INSTANT_REF</option>
            <option value="COMMISSION_OUT">COMMISSION_OUT</option>
            <option value="MONTHLY_BONUS">MONTHLY_BONUS</option>
            <option value="BONUS_OUT">BONUS_OUT</option>
            <option value="TRANSFER_OUT">TRANSFER_OUT</option>
            <option value="TRANSFER_IN">TRANSFER_IN</option>
            <option value="WITHDRAWAL">WITHDRAWAL</option>
            <option value="WITHDRAWAL_REFUND">WITHDRAWAL_REFUND</option>
            <option value="ADMIN_BOOTSTRAP">ADMIN_BOOTSTRAP</option>
          </select>
        </div>

        {txRows.length === 0 ? (
          <div className="card-inner">
            <div className="title-4">No transactions match this filter</div>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th className="caption-3">Date</th>
                  <th className="caption-3">Partner</th>
                  <th className="caption-3">Type</th>
                  <th className="caption-3">Amount</th>
                  <th className="caption-3">Balance</th>
                  <th className="caption-3">Note</th>
                </tr>
              </thead>
              <tbody>
                {txRows.map((tx) => (
                  <tr key={tx.id}>
                    <td className="caption-2">{new Date(tx.createdAt).toLocaleString('en-IN')}</td>
                    <td className="body-4">
                      {tx.userName}{' '}
                      <span className="mono caption-5" style={{ color: 'var(--text-muted)' }}>
                        {tx.userCode}
                      </span>
                    </td>
                    <td className="mono caption-4">
                      {tx.txType}
                      {tx.levelDepth ? ` (L${tx.levelDepth})` : ''}
                    </td>
                    <td
                      className="mono body-4"
                      style={{
                        color: tx.direction === 'CREDIT' ? 'var(--success)' : 'var(--danger)',
                      }}
                    >
                      {tx.direction === 'CREDIT' ? '+' : '-'}₹{tx.amount}
                    </td>
                    <td className="mono caption-2" style={{ color: 'var(--text-secondary)' }}>
                      ₹{tx.balanceBefore} → ₹{tx.balanceAfter}
                    </td>
                    <td className="body-6">{tx.note}</td>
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
