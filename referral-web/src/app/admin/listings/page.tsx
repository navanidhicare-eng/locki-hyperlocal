'use client';

import { useState } from 'react';
import { CheckCircle, Clock } from '@phosphor-icons/react';
import { useAdminContext } from '@/components/AdminContext';

type ListingFilter = 'ALL' | 'ACTIVE' | 'PENDING_ACTIVATION';

export default function AdminListingsPage() {
  const { data } = useAdminContext();
  const [filter, setFilter] = useState<ListingFilter>('ALL');

  if (!data) return null;

  const rows = (data.listings || []).filter((l) =>
    filter === 'ALL' ? true : l.status === filter
  );

  return (
    <>
      <header>
        <h1 className="heading-4">Loki App Listings</h1>
        <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
          Monitor shops, skilled trades, autos, and taxis synced directly to the Loki mobile app.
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
          <h2 className="heading-6">Synced businesses ({rows.length})</h2>
          <div className="tabs">
            {(['ALL', 'ACTIVE', 'PENDING_ACTIVATION'] as ListingFilter[]).map((key) => (
              <button
                key={key}
                type="button"
                className={`tab button-sm ${filter === key ? 'tab-active' : ''}`}
                onClick={() => setFilter(key)}
              >
                {key === 'PENDING_ACTIVATION' ? 'PENDING' : key}
              </button>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="card-inner grid" style={{ gap: 'var(--sp-75)' }}>
            <div className="title-4">No partner business listings yet</div>
            <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
              When partners add a shop or service from their dashboard, it appears here with live
              Loki app visibility status.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th className="caption-3">Business</th>
                  <th className="caption-3">Owner</th>
                  <th className="caption-3">Category</th>
                  <th className="caption-3">Mandal</th>
                  <th className="caption-3">Phone</th>
                  <th className="caption-3">Loki visibility</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <div className="body-4">{l.businessName}</div>
                      <div className="mono caption-5" style={{ color: 'var(--text-muted)' }}>
                        {l.lokiBusinessId}
                      </div>
                    </td>
                    <td className="caption-2">
                      {l.ownerName}{' '}
                      <span className="mono caption-5" style={{ color: 'var(--text-muted)' }}>
                        {l.ownerCode}
                      </span>
                    </td>
                    <td className="caption-2">
                      {l.categoryName}
                      {l.subCategoryName ? ` • ${l.subCategoryName}` : ''}
                    </td>
                    <td className="caption-2">{l.mandal}</td>
                    <td className="mono caption-2">{l.phone}</td>
                    <td>
                      <span
                        className={`badge caption-3 ${
                          l.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'
                        }`}
                      >
                        {l.status === 'ACTIVE' ? (
                          <CheckCircle size={14} weight="regular" aria-hidden="true" />
                        ) : (
                          <Clock size={14} weight="regular" aria-hidden="true" />
                        )}
                        {l.status === 'ACTIVE' ? 'LIVE IN APP' : 'PENDING ₹1,000'}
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
