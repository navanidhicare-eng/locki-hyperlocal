'use client';

import { FormEvent, useState } from 'react';
import { Copy, Key } from '@phosphor-icons/react';
import { useAdminContext } from '@/components/AdminContext';
import { copyToClipboard } from '@/lib/clipboard';

type CodeFilter = 'ALL' | 'UNUSED' | 'USED';

export default function AdminCodesPage() {
  const { data, busy, setBusy, setBanner, reload } = useAdminContext();
  const [count, setCount] = useState(1);
  const [paymentNote, setPaymentNote] = useState('');
  const [statusFilter, setStatusFilter] = useState<CodeFilter>('ALL');

  if (!data) return null;

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch('/api/admin/bootstrap-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count, paymentNote }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: 'error', text: json.message || 'Failed to generate codes.' });
      } else {
        setBanner({ type: 'success', text: json.message });
        setPaymentNote('');
        await reload();
      }
    } finally {
      setBusy(false);
    }
  }

  const rows = (data.allCodes || []).filter((c) =>
    statusFilter === 'ALL' ? true : c.status === statusFilter
  );

  return (
    <>
      <header>
        <h1 className="heading-4">Activation Codes</h1>
        <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
          Generate ₹1,000 bootstrap pins and monitor single use redemptions across the platform.
        </p>
      </header>

      <section className="card grid" style={{ gap: 'var(--sp-200)' }}>
        <div>
          <h2 className="heading-6" style={{ marginBottom: 'var(--sp-50)' }}>
            Generate bootstrap codes
          </h2>
          <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
            Enter a Cash or UPI payment receipt note before issuing bootstrap codes (₹1,000 per
            code is credited to Company Account immediately).
          </p>
        </div>

        <form
          onSubmit={handleGenerate}
          style={{ display: 'flex', gap: 'var(--sp-100)', flexWrap: 'wrap', alignItems: 'center' }}
        >
          <input
            type="number"
            min={1}
            max={50}
            className="input mono"
            style={{ maxWidth: 100 }}
            aria-label="Number of bootstrap codes"
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
          />
          <input
            type="text"
            className="input"
            style={{ flex: '1 1 260px', minWidth: 220 }}
            placeholder="Cash / UPI Payment Reference (e.g. UPI #12345 from Ravi)"
            aria-label="Cash or UPI payment reference"
            minLength={4}
            required
            value={paymentNote}
            onChange={(e) => setPaymentNote(e.target.value)}
          />
          <button type="submit" className="btn btn-primary button-sm" disabled={busy}>
            <Key size={16} weight="regular" aria-hidden="true" />
            Generate bootstrap codes
          </button>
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
          <h2 className="heading-6">Code inventory ({rows.length})</h2>
          <div className="tabs">
            {(['ALL', 'UNUSED', 'USED'] as CodeFilter[]).map((key) => (
              <button
                key={key}
                type="button"
                className={`tab button-sm ${statusFilter === key ? 'tab-active' : ''}`}
                onClick={() => setStatusFilter(key)}
              >
                {key}
              </button>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="card-inner">
            <div className="title-4">No codes match this filter</div>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th className="caption-3">Code</th>
                  <th className="caption-3">Source</th>
                  <th className="caption-3">Issuer</th>
                  <th className="caption-3">Status</th>
                  <th className="caption-3">Redeemed by</th>
                  <th className="caption-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td className="mono body-4">{c.code}</td>
                    <td>
                      <div className="grid" style={{ gap: 2 }}>
                        <span className="badge badge-neutral caption-5" style={{ width: 'fit-content' }}>
                          {c.isBootstrap ? 'BOOTSTRAP' : 'WALLET'}
                        </span>
                        {c.paymentNote ? (
                          <span className="caption-5" style={{ color: 'var(--text-muted)' }}>
                            {c.paymentNote}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="caption-2">{c.generatedByName || 'Admin'}</td>
                    <td>
                      <span
                        className={`badge caption-3 ${
                          c.status === 'UNUSED' ? 'badge-active' : 'badge-neutral'
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="caption-2" style={{ color: 'var(--text-secondary)' }}>
                      {c.redeemedByName || '—'}
                    </td>
                    <td>
                      {c.status === 'UNUSED' ? (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm button-xsm"
                          onClick={async () => {
                            const ok = await copyToClipboard(c.code);
                            setBanner(
                              ok
                                ? { type: 'success', text: `Code ${c.code} copied.` }
                                : { type: 'error', text: 'Could not copy automatically. Please copy manually.' }
                            );
                          }}
                        >
                          <Copy size={14} weight="regular" aria-hidden="true" />
                          Copy
                        </button>
                      ) : (
                        <span className="caption-5" style={{ color: 'var(--text-muted)' }}>
                          {c.usedAt ? new Date(c.usedAt).toLocaleDateString('en-IN') : 'Used'}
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
