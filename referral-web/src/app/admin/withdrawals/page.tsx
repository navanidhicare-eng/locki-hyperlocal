'use client';

import { useState } from 'react';
import { Check, X } from '@phosphor-icons/react';
import { useAdminContext } from '@/components/AdminContext';

type WdrFilter = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED';

export default function AdminWithdrawalsPage() {
  const { data, busy, setBusy, setBanner, reload } = useAdminContext();
  const [filter, setFilter] = useState<WdrFilter>('ALL');
  const [notes, setNotes] = useState<Record<string, string>>({});

  if (!data) return null;

  async function decide(id: string, decision: 'APPROVED' | 'REJECTED') {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/withdrawals/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, note: notes[id] || '' }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: 'error', text: json.message || 'Withdrawal update failed.' });
      } else {
        setBanner({ type: 'success', text: json.message });
        await reload();
      }
    } finally {
      setBusy(false);
    }
  }

  const rows = (data.withdrawals || []).filter((w) =>
    filter === 'ALL' ? true : w.status === filter
  );

  return (
    <>
      <header>
        <h1 className="heading-4">Withdrawal Queue</h1>
        <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
          Approve partner payouts or reject requests with automatic atomic wallet refunds.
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
          <h2 className="heading-6">Requests ({rows.length})</h2>
          <div className="tabs">
            {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as WdrFilter[]).map((key) => (
              <button
                key={key}
                type="button"
                className={`tab button-sm ${filter === key ? 'tab-active' : ''}`}
                onClick={() => setFilter(key)}
              >
                {key}
              </button>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="card-inner">
            <div className="title-4">No withdrawal requests match this status</div>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th className="caption-3">Partner</th>
                  <th className="caption-3">Amount</th>
                  <th className="caption-3">Destination</th>
                  <th className="caption-3">Status</th>
                  <th className="caption-3">Review note</th>
                  <th className="caption-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((w) => (
                  <tr key={w.id}>
                    <td className="body-4">
                      {w.userName}{' '}
                      <span className="mono caption-5" style={{ color: 'var(--text-muted)' }}>
                        {w.userCode}
                      </span>
                    </td>
                    <td className="mono body-4">₹{w.amount}</td>
                    <td className="caption-2">
                      {w.payoutMethod}: {w.payoutDetails}
                    </td>
                    <td>
                      <span
                        className={`badge caption-3 ${
                          w.status === 'APPROVED'
                            ? 'badge-active'
                            : w.status === 'REJECTED'
                            ? 'badge-blocked'
                            : 'badge-inactive'
                        }`}
                      >
                        {w.status}
                      </span>
                    </td>
                    <td>
                      {w.status === 'PENDING' ? (
                        <input
                          className="input"
                          style={{ minWidth: 160, minHeight: 36 }}
                          placeholder="Optional note"
                          value={notes[w.id] || ''}
                          onChange={(e) =>
                            setNotes((prev) => ({ ...prev, [w.id]: e.target.value }))
                          }
                        />
                      ) : (
                        <span className="caption-2" style={{ color: 'var(--text-secondary)' }}>
                          {w.reviewNote || '—'}
                        </span>
                      )}
                    </td>
                    <td>
                      {w.status === 'PENDING' ? (
                        <div style={{ display: 'flex', gap: 'var(--sp-75)' }}>
                          <button
                            type="button"
                            className="btn btn-success btn-sm button-xsm"
                            disabled={busy}
                            onClick={() => decide(w.id, 'APPROVED')}
                          >
                            <Check size={14} weight="regular" aria-hidden="true" />
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm button-xsm"
                            disabled={busy}
                            onClick={() => decide(w.id, 'REJECTED')}
                          >
                            <X size={14} weight="regular" aria-hidden="true" />
                            Reject and refund
                          </button>
                        </div>
                      ) : (
                        <span className="caption-5" style={{ color: 'var(--text-muted)' }}>
                          Reviewed
                        </span>
                      )}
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
