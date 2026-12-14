'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Wallet } from '@phosphor-icons/react';
import { useAdminContext } from '@/components/AdminContext';

export default function AdminWalletPage() {
  const { data, busy, setBusy, setBanner, reload } = useAdminContext();
  const [targetUserId, setTargetUserId] = useState('');
  const [amount, setAmount] = useState('1000');
  const [note, setNote] = useState('Admin wallet funding');
  const [typeFilter, setTypeFilter] = useState('ALL');

  useEffect(() => {
    if (!targetUserId && data?.users?.length) {
      setTargetUserId(data.users[0].id);
    }
  }, [data, targetUserId]);

  if (!data) return null;

  async function handleCredit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch('/api/admin/wallet-credit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUserId,
          amount: Number(amount),
          note,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: 'error', text: json.message || 'Wallet credit failed.' });
      } else {
        setBanner({ type: 'success', text: json.message });
        await reload();
      }
    } finally {
      setBusy(false);
    }
  }

  const txRows = (data.recentTransactions || []).filter((tx) =>
    typeFilter === 'ALL' ? true : tx.txType === typeFilter
  );

  return (
    <>
      <header>
        <h1 className="heading-4">Wallet and Platform Ledger</h1>
        <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
          Issue atomic admin credits and audit immutable wallet transactions across every partner.
        </p>
      </header>

      <section className="card grid" style={{ gap: 'var(--sp-200)' }}>
        <h2 className="heading-6">Admin wallet credit</h2>
        <form onSubmit={handleCredit} className="grid grid-3" style={{ alignItems: 'end' }}>
          <div>
            <label htmlFor="adm-target" className="field-label title-4">
              Target partner
            </label>
            <select
              id="adm-target"
              className="select"
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
            >
              {data.users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.referralCode}) — ₹{u.walletBalance}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="adm-amt" className="field-label title-4">
              Amount (₹)
            </label>
            <input
              id="adm-amt"
              type="number"
              min={1}
              className="input mono"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="adm-note" className="field-label title-4">
              Ledger note
            </label>
            <input
              id="adm-note"
              className="input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div>
            <button type="submit" className="btn btn-primary button-sm" disabled={busy}>
              <Wallet size={16} weight="regular" aria-hidden="true" />
              Credit wallet
            </button>
          </div>
        </form>
      </section>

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
            <option value="ADMIN_BOOTSTRAP">ADMIN_BOOTSTRAP</option>
            <option value="CODE_GEN">CODE_GEN</option>
            <option value="INSTANT_REF">INSTANT_REF</option>
            <option value="MONTHLY_BONUS">MONTHLY_BONUS</option>
            <option value="TRANSFER_OUT">TRANSFER_OUT</option>
            <option value="TRANSFER_IN">TRANSFER_IN</option>
            <option value="WITHDRAWAL">WITHDRAWAL</option>
            <option value="WITHDRAWAL_REFUND">WITHDRAWAL_REFUND</option>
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
