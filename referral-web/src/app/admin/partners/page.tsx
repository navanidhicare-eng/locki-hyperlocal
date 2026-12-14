'use client';

import { useRef, useState } from 'react';
import { MagnifyingGlass, TreeStructure } from '@phosphor-icons/react';
import { useAdminContext } from '@/components/AdminContext';
import { AdminTreeCanvas, CanvasTreeNode, CanvasTx } from '@/components/AdminTreeCanvas';

interface InspectedTree {
  user: CanvasTreeNode;
  focus: CanvasTreeNode;
  children: CanvasTreeNode[];
  totalDownlinesCount: number;
  transactions: CanvasTx[];
}

type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export default function AdminPartnersPage() {
  const { data } = useAdminContext();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [inspected, setInspected] = useState<InspectedTree | null>(null);
  const [selectedFocus, setSelectedFocus] = useState<CanvasTreeNode | null>(null);
  const [selectedTxs, setSelectedTxs] = useState<CanvasTx[]>([]);
  const [inspectLoading, setInspectLoading] = useState(false);
  const inspectorRef = useRef<HTMLElement | null>(null);

  if (!data) return null;

  async function inspectUserTree(rootUserId: string) {
    setInspectLoading(true);
    try {
      const res = await fetch(`/api/admin/user-tree?userId=${encodeURIComponent(rootUserId)}`);
      const json = await res.json();
      if (res.ok && json.success) {
        const rootNode: CanvasTreeNode = {
          ...json.user,
          directCount: (json.children || []).length,
        };
        setInspected({
          user: rootNode,
          focus: rootNode,
          children: json.children || [],
          totalDownlinesCount: json.totalDownlinesCount ?? 0,
          transactions: json.transactions || [],
        });
        setSelectedFocus(rootNode);
        setSelectedTxs(json.transactions || []);
        setTimeout(() => {
          inspectorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 50);
      }
    } finally {
      setInspectLoading(false);
    }
  }

  async function handleCanvasNodeSelect(node: CanvasTreeNode, loadedTxs?: CanvasTx[]) {
    setSelectedFocus(node);
    if (loadedTxs) {
      setSelectedTxs(loadedTxs);
      return;
    }
    if (!inspected) return;
    const res = await fetch(
      `/api/admin/user-tree?userId=${encodeURIComponent(inspected.user.id)}&focusId=${encodeURIComponent(node.id)}`
    );
    const json = await res.json();
    if (res.ok && json.success) {
      setSelectedTxs(json.transactions || []);
    }
  }

  const q = search.trim().toLowerCase();
  const filteredUsers = data.users.filter((u) => {
    if (statusFilter !== 'ALL' && u.accountStatus !== statusFilter) return false;
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.permanentId || '').toLowerCase().includes(q) ||
      u.referralCode.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <header>
        <h1 className="heading-4">Partners and Lineage Trees</h1>
        <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
          Search partners by name, phone, email, or referral code and inspect five level subtrees.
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
          <div style={{ position: 'relative', flex: 1, minWidth: 220, maxWidth: 400 }}>
            <input
              className="input"
              placeholder="Search name, phone, email, or code"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 38 }}
              aria-label="Search partners"
            />
            <MagnifyingGlass
              size={18}
              weight="regular"
              color="#8a8a8a"
              aria-hidden="true"
              style={{ position: 'absolute', left: 12, top: 13 }}
            />
          </div>

          <div className="tabs">
            {(['ALL', 'ACTIVE', 'INACTIVE', 'SUSPENDED'] as StatusFilter[]).map((key) => (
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

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th className="caption-3">Name</th>
                <th className="caption-3">Phone</th>
                <th className="caption-3">Email</th>
                <th className="caption-3">Permanent ID</th>
                <th className="caption-3">Referral Code</th>
                <th className="caption-3">Depth</th>
                <th className="caption-3">Status</th>
                <th className="caption-3">Wallet</th>
                <th className="caption-3">Tree</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td className="body-4">{u.name}</td>
                  <td className="mono caption-2">{u.phone}</td>
                  <td className="caption-2" style={{ color: 'var(--text-secondary)' }}>
                    {u.email || '—'}
                  </td>
                  <td className="mono caption-1" style={{ color: 'var(--accent)' }}>
                    {u.permanentId || '—'}
                  </td>
                  <td className="mono caption-1">{u.referralCode}</td>
                  <td className="mono caption-2">D{u.depth}</td>
                  <td>
                    <span
                      className={`badge caption-3 ${
                        u.accountStatus === 'ACTIVE'
                          ? 'badge-active'
                          : u.accountStatus === 'SUSPENDED'
                          ? 'badge-blocked'
                          : 'badge-inactive'
                      }`}
                    >
                      {u.accountStatus}
                    </span>
                  </td>
                  <td className="mono body-4">₹{u.walletBalance}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm button-xsm"
                      onClick={() => inspectUserTree(u.id)}
                    >
                      <TreeStructure size={14} weight="regular" aria-hidden="true" />
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {inspectLoading && (
        <section className="card grid" style={{ gap: 'var(--sp-100)' }}>
          <div className="skeleton-block" style={{ height: 24, width: '40%' }} />
          <div className="skeleton-block" style={{ height: 80, width: '100%' }} />
        </section>
      )}

      {!inspectLoading && inspected && (
        <section ref={inspectorRef} className="card grid" style={{ gap: 'var(--sp-200)' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 'var(--sp-100)',
            }}
          >
            <div>
              <h2 className="heading-6">
                Tree inspection: {inspected.user.name} ({inspected.user.referralCode})
              </h2>
              <p className="mono caption-4" style={{ color: 'var(--text-secondary)' }}>
                Total downline: {inspected.totalDownlinesCount} • Selected:{' '}
                {(selectedFocus || inspected.focus).name} (₹
                {(selectedFocus || inspected.focus).walletBalance.toLocaleString('en-IN')})
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm button-xsm"
              onClick={() => setInspected(null)}
            >
              Close
            </button>
          </div>

          <AdminTreeCanvas
            rootNode={inspected.user}
            initialChildren={inspected.children}
            onSelectNode={handleCanvasNodeSelect}
          />

          {/* Selected Node Ledger */}
          <div className="card-inner grid" style={{ gap: 'var(--sp-100)' }}>
            <div className="title-4">
              Ledger: {(selectedFocus || inspected.focus).name} ({selectedTxs.length})
            </div>
            {selectedTxs.length === 0 ? (
              <p className="caption-2" style={{ color: 'var(--text-muted)' }}>
                No wallet transactions for this partner yet.
              </p>
            ) : (
              <div className="tx-list" style={{ maxHeight: 260, overflowY: 'auto' }}>
                {selectedTxs.map((t) => {
                  const isCredit = t.direction === 'CREDIT';
                  return (
                    <div key={t.id} className="tx-row">
                      <div className="tx-meta">
                        <div className="mono caption-4">{t.txType}</div>
                        <div className="tx-sub caption-5">{t.note}</div>
                      </div>
                      <div
                        className="mono caption-1"
                        style={{ color: isCredit ? 'var(--success)' : 'var(--danger)' }}
                      >
                        {isCredit ? '+' : '-'}₹{t.amount.toLocaleString('en-IN')}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
}
