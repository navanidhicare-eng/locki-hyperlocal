'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { PwaInstallButton } from '@/components/PwaInstallButton';
import { formatUsd, inrToUsd, usdToInr } from '@/lib/currency';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CaretLeft,
  CaretRight,
  CheckCircle,
  Clock,
  Copy,
  Crown,
  Gift,
  Handshake,
  IdentificationCard,
  Key,
  LockKey,
  PaperPlaneTilt,
  ShareNetwork,
  SquaresFour,
  Storefront,
  Trophy,
  UserCircle,
  UsersThree,
  Wallet,
  WarningCircle,
} from '@phosphor-icons/react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { copyToClipboard } from '@/lib/clipboard';
import { DashboardSkeleton } from '@/components/Skeleton';

interface DashboardUser {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: string;
  permanentId?: string;
  memberId?: string;
  referralCode: string;
  accountStatus: 'INACTIVE' | 'ACTIVE' | 'SUSPENDED';
  walletBalance: number;
  depth: number;
  activatedAt?: string | null;
  lokiPro?: {
    isProActive: boolean;
    activatedAt: string | null;
    proExpiresAt: string | null;
    remainingDays: number;
    durationDays: number;
  };
}

interface LevelProgress {
  level: number;
  targetActive: number;
  monthlyAmount: number;
  totalMonths: number;
  activeCount: number;
  totalCount: number;
  instantPayout: number;
  plan: {
    id: string;
    monthsPaid: number;
    monthsTotal: number;
    monthlyAmount: number;
    status: string;
    nextPayoutDate: string | null;
    unlockedAt: string;
    supersededAt?: string | null;
    supersededByLevel?: number | null;
  } | null;
}

interface WalletTx {
  id: string;
  txType: string;
  direction: 'CREDIT' | 'DEBIT';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  levelDepth?: number | null;
  note: string;
  createdAt: string;
}

interface ActivationCodeRow {
  id: string;
  code: string;
  amount: number;
  status: string;
  redeemedByUserId?: string | null;
  usedByName?: string | null;
  usedByReferralCode?: string | null;
  usedByPermanentId?: string | null;
  usedAt?: string | null;
  createdAt: string;
}

interface BusinessListingRow {
  id: string;
  businessName: string;
  businessType: string;
  categoryName: string;
  subCategoryName: string;
  mandal: string;
  address: string;
  phone: string;
  status: 'PENDING_ACTIVATION' | 'ACTIVE';
  lokiBusinessId: string;
}

interface WithdrawalRow {
  id: string;
  amount: number;
  payoutMethod: string;
  payoutDetails: string;
  status: string;
  reviewNote?: string;
  createdAt: string;
}

interface TreeNodeSummary {
  id: string;
  name: string;
  referralCode: string;
  accountStatus: string;
}

interface TreeData {
  directSponsor: TreeNodeSummary | null;
  focus: TreeNodeSummary & { fullName: string; isRoot: boolean };
  breadcrumb: Array<TreeNodeSummary & { fullName: string }>;
  children: Array<TreeNodeSummary & { phone: string; directCount: number }>;
  totalDownlinesCount: number;
}

interface LineageCheck {
  found: boolean;
  allowed: boolean;
  relation: 'SELF' | 'UPLINE' | 'DOWNLINE' | 'CROSS_LINE' | null;
  reason: string;
  recipient: { id: string; name: string; permanentId?: string; referralCode: string; phone: string } | null;
}

type TabKey = 'overview' | 'wallet' | 'codes' | 'business' | 'network';

export default function DashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>('overview');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [user, setUser] = useState<DashboardUser | null>(null);
  const [sponsor, setSponsor] = useState<{ name: string; referralCode: string } | null>(null);
  const [levelProgress, setLevelProgress] = useState<LevelProgress[]>([]);
  const [transactions, setTransactions] = useState<WalletTx[]>([]);
  const [txPage, setTxPage] = useState(1);
  const [txPagination, setTxPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
    hasPrev: false,
    hasNext: false,
  });
  const [txLoading, setTxLoading] = useState(false);
  const [codes, setCodes] = useState<ActivationCodeRow[]>([]);
  const [listings, setListings] = useState<BusinessListingRow[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRow[]>([]);
  const [tree, setTree] = useState<TreeData | null>(null);

  const [redeemCodeInput, setRedeemCodeInput] = useState('');
  const [recipientInput, setRecipientInput] = useState('');
  const [lineageCheck, setLineageCheck] = useState<LineageCheck | null>(null);
  const [transferAmount, setTransferAmount] = useState('');
  const [transferNote, setTransferNote] = useState('');

  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState('UPI');
  const [withdrawDetails, setWithdrawDetails] = useState('');
  const [bankAccountNo, setBankAccountNo] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankBranch, setBankBranch] = useState('');

  const [dreamDate, setDreamDate] = useState('');
  const [dreamDateInput, setDreamDateInput] = useState('');
  const [editingDreamDate, setEditingDreamDate] = useState(false);
  const [codeFilter, setCodeFilter] = useState<'UNUSED' | 'USED' | 'ALL'>('UNUSED');

  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user?.id || typeof window === 'undefined') return;
    const saved = window.localStorage.getItem(`mclubs_dream_date_${user.id}`) || '';
    if (saved) {
      setDreamDate(saved);
      setDreamDateInput(saved);
    }
  }, [user?.id]);

  function saveDreamDate() {
    if (!dreamDateInput || !user?.id || typeof window === 'undefined') return;
    window.localStorage.setItem(`mclubs_dream_date_${user.id}`, dreamDateInput);
    setDreamDate(dreamDateInput);
    setEditingDreamDate(false);
  }

  const loadTransactionsPage = useCallback(async (pageNum = 1) => {
    setTxLoading(true);
    try {
      const res = await fetch(`/api/wallet/transactions?page=${pageNum}&limit=8`);
      const data = await res.json();
      if (res.ok && data.success) {
        setTransactions(data.transactions || []);
        if (data.pagination) {
          setTxPagination(data.pagination);
          setTxPage(data.pagination.page);
        }
      }
    } finally {
      setTxLoading(false);
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    try {
      const [dashRes, treeRes, txRes] = await Promise.all([
        fetch('/api/dashboard'),
        fetch('/api/network/tree'),
        fetch(`/api/wallet/transactions?page=${txPage}&limit=8`),
      ]);
      if (dashRes.status === 401) {
        router.push('/login');
        return;
      }
      const dashData = await dashRes.json();
      if (dashData.success) {
        setUser(dashData.user);
        setSponsor(dashData.sponsor);
        setLevelProgress(dashData.levelProgress || []);
        if (!txRes.ok) {
          setTransactions(dashData.transactions || []);
        }
        setCodes(dashData.activationCodes || []);
        setListings(dashData.listings || []);
        setWithdrawals(dashData.withdrawals || []);
      }
      if (txRes.ok) {
        const txData = await txRes.json();
        if (txData.success) {
          setTransactions(txData.transactions || []);
          if (txData.pagination) {
            setTxPagination(txData.pagination);
          }
        }
      }
      if (treeRes.ok) {
        const treeData = await treeRes.json();
        if (treeData.success && treeData.focus) {
          setTree({
            directSponsor: treeData.directSponsor || null,
            focus: treeData.focus,
            breadcrumb: treeData.breadcrumb || [],
            children: treeData.children || [],
            totalDownlinesCount: treeData.totalDownlinesCount ?? 0,
          });
        }
      }
    } catch {
      setBanner({ type: 'error', text: 'Failed to load dashboard data. Refresh the page to retry.' });
    } finally {
      setLoading(false);
    }
  }, [router, txPage]);

  async function loadTreeNode(focusId?: string) {
    try {
      const qs = focusId ? `?focusId=${encodeURIComponent(focusId)}` : '';
      const res = await fetch(`/api/network/tree${qs}`);
      const treeData = await res.json();
      if (res.ok && treeData.success && treeData.focus) {
        setTree({
          directSponsor: treeData.directSponsor || null,
          focus: treeData.focus,
          breadcrumb: treeData.breadcrumb || [],
          children: treeData.children || [],
          totalDownlinesCount: treeData.totalDownlinesCount ?? 0,
        });
      }
    } catch {
      setBanner({ type: 'error', text: 'Could not open team branch right now.' });
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const requested = new URLSearchParams(window.location.search).get('tab');
    if (
      requested === 'overview' ||
      requested === 'wallet' ||
      requested === 'codes' ||
      requested === 'business' ||
      requested === 'network'
    ) {
      setTab(requested);
    }
  }, []);

  function formatPercent(activeCount: number, targetActive: number): string {
    if (targetActive <= 0 || activeCount <= 0) return '0%';
    const pct = Math.min(100, (activeCount / targetActive) * 100);
    if (pct >= 100) return '100%';
    if (pct < 1) return `${pct.toFixed(1)}%`;
    return `${Math.round(pct)}%`;
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  async function handleRedeem(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    if (!redeemCodeInput.trim()) {
      setBanner({ type: 'error', text: `Enter your ${formatUsd(1000)} activation code before submitting.` });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/codes/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: redeemCodeInput }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setBanner({ type: 'error', text: data.message || 'Activation failed. Check the code and retry.' });
      } else {
        setBanner({ type: 'success', text: data.message });
        setRedeemCodeInput('');
        await loadDashboard();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateCode() {
    setBanner(null);
    setBusy(true);
    try {
      const res = await fetch('/api/codes/generate', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setBanner({ type: 'error', text: data.message || 'Could not generate activation code.' });
      } else {
        setBanner({ type: 'success', text: data.message });
        await loadDashboard();
      }
    } finally {
      setBusy(false);
    }
  }

  async function checkRecipientLineage(value: string) {
    const clean = value.trim();
    if (!clean) {
      setLineageCheck(null);
      return;
    }
    const res = await fetch(
      `/api/wallet/validate-recipient?identifier=${encodeURIComponent(clean)}`
    );
    const data = await res.json();
    if (res.ok && data.success) {
      setLineageCheck(data);
    }
  }

  async function handleTransfer(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    const inrAmount = usdToInr(Number(transferAmount));
    if (!recipientInput.trim() || inrAmount <= 0) {
      setBanner({ type: 'error', text: 'Enter a recipient identifier and a positive USD amount.' });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/wallet/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientIdentifier: recipientInput,
          amount: inrAmount,
          note: transferNote,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setBanner({ type: 'error', text: data.message || 'Transfer rejected.' });
      } else {
        setBanner({ type: 'success', text: data.message });
        setRecipientInput('');
        setTransferAmount('');
        setTransferNote('');
        setLineageCheck(null);
        await loadDashboard();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleWithdraw(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    const numericUsd = Number(withdrawAmount);
    const inrAmount = usdToInr(numericUsd);
    if (!Number.isFinite(numericUsd) || inrAmount < 10000) {
      setBanner({
        type: 'error',
        text: `Minimum withdrawal amount is ${formatUsd(10000)} (₹10,000).`,
      });
      return;
    }

    let formattedDetails = withdrawDetails.trim();
    if (withdrawMethod === 'BANK') {
      if (
        !bankAccountNo.trim() ||
        !bankIfsc.trim() ||
        !bankName.trim() ||
        !bankBranch.trim()
      ) {
        setBanner({
          type: 'error',
          text: 'Enter Bank Account Number, IFSC Code, Bank Name, and Branch.',
        });
        return;
      }
      formattedDetails = `A/C: ${bankAccountNo.trim()} | IFSC: ${bankIfsc
        .trim()
        .toUpperCase()} | Bank: ${bankName.trim()} | Branch: ${bankBranch.trim()}`;
    } else if (!formattedDetails) {
      setBanner({ type: 'error', text: 'Enter a valid UPI ID.' });
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/wallet/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: inrAmount,
          payoutMethod: withdrawMethod,
          payoutDetails: formattedDetails,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setBanner({ type: 'error', text: data.message || 'Withdrawal request failed.' });
      } else {
        setBanner({ type: 'success', text: data.message });
        setWithdrawAmount('');
        setWithdrawDetails('');
        setBankAccountNo('');
        setBankIfsc('');
        setBankName('');
        setBankBranch('');
        await loadDashboard();
      }
    } finally {
      setBusy(false);
    }
  }

  async function copyText(text: string, label: string) {
    const ok = await copyToClipboard(text);
    setBanner(
      ok
        ? { type: 'success', text: `${label} copied.` }
        : { type: 'error', text: 'Could not copy automatically. Please copy manually.' }
    );
  }

  async function shareInviteLink(link: string, memberCode: string) {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Join me on My Dreams Club',
          text: `Join My Dreams Club with my referral code ${memberCode}:`,
          url: link,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    copyText(link, 'Invite link');
  }

  function formatPassbookLabel(tx: WalletTx): string {
    switch (tx.txType) {
      case 'INSTANT_REF':
        return tx.levelDepth ? `Team Reward (Level ${tx.levelDepth})` : 'Team Reward';
      case 'MONTHLY_BONUS':
        return tx.levelDepth ? `Monthly Bonus (Level ${tx.levelDepth})` : 'Monthly Bonus';
      case 'CODE_GEN':
        return `Made ${formatUsd(1000)} Code`;
      case 'TRANSFER_IN':
        return 'Money Received';
      case 'TRANSFER_OUT':
        return 'Money Sent';
      case 'ADMIN_BOOTSTRAP':
        return 'Wallet Top Up';
      case 'WITHDRAWAL':
        return 'Bank or UPI Payout';
      case 'WITHDRAWAL_REFUND':
        return 'Payout Returned';
      default:
        return tx.txType;
    }
  }

  if (loading) {
    return (
      <div className="page-shell">
        <Navbar isAuthenticated />
        <DashboardSkeleton />
        <Footer />
      </div>
    );
  }

  if (!user) return null;

  const isAdmin = user.role === 'super_admin' || user.role === 'admin';
  const permanentId = user.permanentId || '';
  const referralLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/register?ref=${user.referralCode}`
      : `/register?ref=${user.referralCode}`;

  const activePlans = levelProgress.filter((l) => l.plan !== null);

  return (
    <div className="page-shell">
      <Navbar
        isAuthenticated
        isAdmin={isAdmin}
        walletBalance={user.walletBalance}
        onWalletClick={() => setTab('wallet')}
        onLogout={handleLogout}
      />

      <main
        id="main-content"
        className="container"
        style={{
          paddingTop: 'var(--sp-900)',
          paddingBottom: 'calc(96px + env(safe-area-inset-bottom))',
        }}
      >
        <PwaInstallButton />
        {banner && (
          <div
            className={`alert ${banner.type === 'success' ? 'alert-success' : 'alert-error'} body-6`}
            role={banner.type === 'success' ? 'status' : 'alert'}
            style={{ marginBottom: 'var(--sp-200)' }}
          >
            {banner.type === 'success' ? (
              <CheckCircle size={18} weight="regular" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            ) : (
              <WarningCircle size={18} weight="regular" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            )}
            <span>{banner.text}</span>
          </div>
        )}

        {/* Activation Banner for INACTIVE accounts */}
        {user.accountStatus === 'INACTIVE' && (
          <section
            aria-label="Account activation"
            className="card-compact grid"
            style={{
              gap: 'var(--sp-100)',
              marginBottom: 'var(--sp-200)',
              borderColor: 'rgba(251, 191, 36, 0.45)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
              <div className="icon-badge-sm icon-badge-warn">
                <Key size={20} weight="duotone" aria-hidden="true" />
              </div>
              <div className="title-4" style={{ color: 'var(--warning)' }}>
                Enter {formatUsd(1000)} Code to Activate
              </div>
            </div>
            <form
              onSubmit={handleRedeem}
              style={{ display: 'flex', gap: 'var(--sp-75)', flexWrap: 'wrap' }}
            >
              <input
                className="input mono"
                style={{ flex: 1, minWidth: 180 }}
                placeholder="ACTXXXXXXXX"
                aria-label="Activation code"
                value={redeemCodeInput}
                onChange={(e) => setRedeemCodeInput(e.target.value.toUpperCase())}
                required
              />
              <button type="submit" className="btn btn-primary button-sm" disabled={busy}>
                <CheckCircle size={18} weight="duotone" aria-hidden="true" />
                {busy ? 'Activating...' : 'Activate'}
              </button>
            </form>
          </section>
        )}

        {/* TAB 1: Milestones (Percentage Completed Bars with Clean Spacing) */}
        {tab === 'overview' && (
          <div className="grid" style={{ gap: 'var(--sp-300)' }}>
            <section aria-label="Your IDs" className="compact-strip">
              <div
                className="card-hero"
                style={{
                  padding: 'var(--sp-200)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 'var(--sp-200)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
                  <div className="icon-badge icon-badge-accent">
                    <IdentificationCard size={24} weight="duotone" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="caption-3" style={{ color: 'var(--text-muted)' }}>
                      Unique ID
                    </div>
                    <div className="mono title-2" style={{ color: 'var(--accent)', marginTop: 2 }}>
                      {permanentId || 'Unavailable'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm button-xsm"
                  disabled={!permanentId}
                  aria-label="Copy Unique Permanent ID"
                  onClick={() => copyText(permanentId, 'Unique Permanent ID')}
                >
                  <Copy size={16} weight="duotone" aria-hidden="true" />
                  Copy
                </button>
              </div>

              <div
                className="card-compact"
                style={{
                  padding: 'var(--sp-200)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 'var(--sp-200)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
                  <div className="icon-badge icon-badge-warn">
                    <ShareNetwork size={24} weight="duotone" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="caption-3" style={{ color: 'var(--text-muted)' }}>
                      Referral Code
                    </div>
                    <div className="mono title-2" style={{ marginTop: 2 }}>
                      {user.referralCode}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 'var(--sp-75)' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm button-xsm"
                    aria-label="Copy Referral Code"
                    onClick={() => copyText(user.referralCode, 'Referral Code')}
                  >
                    <Copy size={16} weight="duotone" aria-hidden="true" />
                    Copy
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm button-xsm"
                    aria-label="Share Invite Link"
                    onClick={() => shareInviteLink(referralLink, user.referralCode)}
                  >
                    <ShareNetwork size={16} weight="duotone" aria-hidden="true" />
                    Share
                  </button>
                </div>
              </div>
            </section>

            <section className="card grid" style={{ gap: 'var(--sp-200)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--sp-100)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
                  <Trophy size={22} weight="duotone" color="#00e5ff" aria-hidden="true" />
                  <h2 className="heading-6">Five Level Progress</h2>
                </div>
                <span className="caption-3" style={{ color: 'var(--text-muted)' }}>
                  % Completed
                </span>
              </div>
              <div className="grid" style={{ gap: 'var(--sp-100)' }}>
                {levelProgress.map((lvl) => {
                  const pct = Math.min(100, (lvl.activeCount / lvl.targetActive) * 100);
                  const pctText = formatPercent(lvl.activeCount, lvl.targetActive);
                  return (
                    <div
                      key={lvl.level}
                      className="card-inner grid"
                      style={{ gap: 'var(--sp-100)', padding: 'var(--sp-200)' }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 'var(--sp-75)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-75)', flexWrap: 'wrap' }}>
                          <span className="badge badge-neutral mono caption-3">L{lvl.level}</span>
                          <span className="body-4">
                            {formatUsd(lvl.monthlyAmount)}/mo
                          </span>
                          <span className="caption-4" style={{ color: 'var(--text-muted)' }}>
                            (+{formatUsd(lvl.instantPayout)})
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-75)' }}>
                          {lvl.plan ? (
                            <span
                              className={`badge caption-3 ${
                                lvl.plan.status === 'ACTIVE' ? 'badge-active' : 'badge-neutral'
                              }`}
                            >
                              <CheckCircle size={14} weight="fill" aria-hidden="true" />
                              {lvl.plan.status === 'SUPERSEDED'
                                ? `L${lvl.plan.supersededByLevel ?? ''} Active`
                                : `100% • ${lvl.plan.monthsPaid}/${lvl.plan.monthsTotal}m`}
                            </span>
                          ) : (
                            <span
                              className="mono title-4"
                              style={{ color: pct >= 100 ? 'var(--success)' : 'var(--accent)' }}
                            >
                              {pctText}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: pct >= 100 ? 'var(--success)' : 'var(--accent)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="card grid" style={{ gap: 'var(--sp-200)' }}>
              <h2 className="heading-6">
                {activePlans.length === 0 ? 'My Dream Goal' : 'My 12-Month Bonus'}
              </h2>
              {activePlans.length === 0 ? (
                <div
                  className="card-inner grid"
                  style={{
                    gap: 'var(--sp-75)',
                    borderColor: 'rgba(0, 229, 255, 0.28)',
                    background:
                      'radial-gradient(circle at right top, rgba(0, 229, 255, 0.1), transparent 60%), var(--bg-elevated)',
                  }}
                >
                  <div className="grid" style={{ gap: 10 }}>
                    {dreamDate && !editingDreamDate ? (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          flexWrap: 'wrap',
                          paddingBottom: 10,
                          borderBottom: '1px solid rgba(0, 229, 255, 0.16)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span className="badge badge-active mono caption-3">
                            Promise Date: {new Date(`${dreamDate}T00:00:00`).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          {(() => {
                            const diffDays = Math.ceil(
                              (new Date(`${dreamDate}T23:59:59`).getTime() - Date.now()) /
                                (1000 * 60 * 60 * 24)
                            );
                            return (
                              <span className="mono caption-5" style={{ color: 'var(--success)' }}>
                                {diffDays > 0 ? `${diffDays} days left` : 'Target day arrived!'}
                              </span>
                            );
                          })()}
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm button-xsm"
                          style={{ minHeight: 34, padding: '4px 10px' }}
                          onClick={() => setEditingDreamDate(true)}
                        >
                          Change Date
                        </button>
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          flexWrap: 'wrap',
                          paddingBottom: 10,
                          borderBottom: '1px solid rgba(0, 229, 255, 0.16)',
                        }}
                      >
                        <span className="caption-2" style={{ color: 'var(--text-secondary)' }}>
                          Set your Dream Promise Date:
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <input
                            type="date"
                            className="input mono"
                            style={{ width: 'auto', minHeight: 38, padding: '6px 10px' }}
                            aria-label="Dream Promise Date"
                            value={dreamDateInput}
                            onChange={(e) => setDreamDateInput(e.target.value)}
                          />
                          <button
                            type="button"
                            className="btn btn-primary btn-sm button-xsm"
                            style={{ minHeight: 38 }}
                            disabled={!dreamDateInput}
                            onClick={saveDreamDate}
                          >
                            Save Promise
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="title-4" style={{ color: 'var(--accent)' }}>
                      {dreamDate
                        ? `“I promise myself to fulfill my lifelong dreams by ${new Date(
                            `${dreamDate}T00:00:00`
                          ).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })} — my time starts now.”`
                        : '“Turn the dreams you\u2019ve held for years into reality — your time starts now.”'}
                    </div>
                  </div>
                  <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
                    Every big goal begins with one step. Grow your team to unlock twelve months of
                    recurring milestone rewards.
                  </p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th className="caption-3">Level</th>
                        <th className="caption-3">Monthly bonus</th>
                        <th className="caption-3">Paid</th>
                        <th className="caption-3">Next payout date</th>
                        <th className="caption-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activePlans.map((item) => (
                        <tr key={item.plan!.id}>
                          <td className="body-4">Level {item.level}</td>
                          <td className="mono body-4">
                            {formatUsd(item.plan!.monthlyAmount)}
                          </td>
                          <td className="mono body-6">
                            {item.plan!.monthsPaid} / {item.plan!.monthsTotal}
                          </td>
                          <td className="body-6">
                            {item.plan!.status === 'SUPERSEDED'
                              ? `Stopped (Upgraded to L${item.plan!.supersededByLevel ?? ''})`
                              : item.plan!.nextPayoutDate
                                ? new Date(item.plan!.nextPayoutDate).toLocaleDateString('en-IN')
                                : 'Completed'}
                          </td>
                          <td>
                            <span
                              className={`badge caption-3 ${
                                item.plan!.status === 'ACTIVE' ? 'badge-active' : 'badge-neutral'
                              }`}
                            >
                              {item.plan!.status === 'SUPERSEDED'
                                ? `Superseded (L${item.plan!.supersededByLevel ?? ''})`
                                : item.plan!.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Level Completion Earnings & 5-Level Grand Total */}
            <section className="card grid" style={{ gap: 'var(--sp-200)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
                <Trophy size={22} weight="duotone" color="#00ff9d" aria-hidden="true" />
                <h2 className="heading-6">Income on Level Completion</h2>
              </div>

              <div className="grid" style={{ gap: 'var(--sp-75)' }}>
                {levelProgress.map((lvl) => {
                  const instantTotal = lvl.targetActive * lvl.instantPayout;
                  const bonusTotal = lvl.monthlyAmount * lvl.totalMonths;
                  const levelTotal = instantTotal + bonusTotal;
                  return (
                    <div
                      key={lvl.level}
                      className="card-inner"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        padding: '12px 14px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="badge badge-neutral mono caption-3">L{lvl.level}</span>
                        <div className="grid" style={{ gap: 2 }}>
                          <span className="body-6">
                            Level {lvl.level} Complete
                          </span>
                          <span className="caption-5" style={{ color: 'var(--text-muted)' }}>
                            Instant {formatUsd(instantTotal)} + 12-mo {formatUsd(bonusTotal)}
                          </span>
                        </div>
                      </div>
                      <span className="mono body-4" style={{ color: 'var(--success)', fontWeight: 700 }}>
                        {formatUsd(levelTotal)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div
                className="card-inner"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: '14px 16px',
                  borderColor: 'rgba(0, 255, 157, 0.38)',
                  background: 'rgba(0, 255, 157, 0.08)',
                  flexWrap: 'wrap',
                }}
              >
                <div className="grid" style={{ gap: 2 }}>
                  <span className="title-4" style={{ color: 'var(--text-primary)' }}>
                    Total 5-Level Potential Income
                  </span>
                  <span className="caption-5" style={{ color: 'var(--text-secondary)' }}>
                    Combined instant + 12-month milestone earnings across L1–L5
                  </span>
                </div>
                <span className="mono heading-5" style={{ color: 'var(--success)' }}>
                  {formatUsd(
                    levelProgress.reduce(
                      (sum, lvl) =>
                        sum + lvl.targetActive * lvl.instantPayout + lvl.monthlyAmount * lvl.totalMonths,
                      0
                    )
                  )}
                </span>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: Wallet, Upline/Downline Transfer & Withdrawals */}
        {tab === 'wallet' && (
          <div className="grid" style={{ gap: 'var(--sp-300)' }}>
            <div className="grid grid-2" style={{ gap: 'var(--sp-200)' }}>
              <section className="card grid" style={{ gap: 'var(--sp-200)' }}>
                <div>
                  <h2 className="heading-6" style={{ marginBottom: 'var(--sp-50)' }}>
                    Peer to peer wallet transfer
                  </h2>
                  <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
                    Send wallet money using recipient&apos;s Permanent ID, mobile number, or email.
                  </p>
                </div>

                <form onSubmit={handleTransfer} className="grid" style={{ gap: 'var(--sp-200)' }} noValidate>
                  <div>
                    <label htmlFor="xfer-recipient" className="field-label title-4">
                      Recipient Permanent ID, mobile, or email
                    </label>
                    <div style={{ display: 'flex', gap: 'var(--sp-75)', flexWrap: 'wrap' }}>
                      <input
                        id="xfer-recipient"
                        className="input"
                        style={{ flex: 1, minWidth: 200 }}
                        placeholder="LKIRAVA42 or 9876543210"
                        value={recipientInput}
                        onChange={(e) => {
                          setRecipientInput(e.target.value);
                          setLineageCheck(null);
                        }}
                        required
                      />
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm button-sm"
                        onClick={() => checkRecipientLineage(recipientInput)}
                      >
                        Verify recipient
                      </button>
                    </div>
                  </div>

                  {lineageCheck && (
                    <div
                      className={`alert ${
                        lineageCheck.allowed ? 'alert-success' : 'alert-error'
                      } body-6`}
                      role="status"
                    >
                      {lineageCheck.allowed ? (
                        <CheckCircle size={18} weight="regular" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                      ) : (
                        <LockKey size={18} weight="regular" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                      )}
                      <div>
                        {lineageCheck.recipient ? (
                          <>
                            <div>
                              <strong>{lineageCheck.recipient.name}</strong> (
                              <span className="mono">{lineageCheck.recipient.permanentId || 'ID'}</span>) •{' '}
                              <span className="mono">{lineageCheck.relation}</span>
                            </div>
                            <div className="caption-2" style={{ marginTop: 'var(--sp-25)' }}>
                              {lineageCheck.reason}
                            </div>
                          </>
                        ) : (
                          <span>{lineageCheck.reason}</span>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="xfer-amount" className="field-label title-4">
                      Amount ($)
                    </label>
                    <input
                      id="xfer-amount"
                      type="number"
                      min={0.1}
                      step="0.01"
                      className="input mono"
                      placeholder="5.00"
                      value={transferAmount}
                      onChange={(e) => setTransferAmount(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="xfer-note" className="field-label title-4">
                      Note (optional)
                    </label>
                    <input
                      id="xfer-note"
                      className="input"
                      placeholder="Team settlement note"
                      value={transferNote}
                      onChange={(e) => setTransferNote(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary button-md"
                    disabled={busy || (lineageCheck !== null && !lineageCheck.allowed)}
                  >
                    <PaperPlaneTilt size={18} weight="regular" aria-hidden="true" />
                    {busy ? 'Transferring...' : 'Send wallet transfer'}
                  </button>
                </form>
              </section>

              <section className="card grid" style={{ gap: 'var(--sp-200)' }}>
                <div>
                  <h2 className="heading-6" style={{ marginBottom: 'var(--sp-50)' }}>
                    Request withdrawal
                  </h2>
                  <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
                    Minimum withdrawal is <strong>{formatUsd(10000)}</strong> (Fixed rate $1 = ₹85).{' '}
                    <strong>18% tax</strong> is deducted on every withdrawal, and approved payouts
                    are credited within <strong>5 to 7 working days</strong>.
                  </p>
                </div>

                <form onSubmit={handleWithdraw} className="grid" style={{ gap: 'var(--sp-200)' }} noValidate>
                  <div>
                    <label htmlFor="wdr-amount" className="field-label title-4">
                      Amount ($)
                    </label>
                    <input
                      id="wdr-amount"
                      type="number"
                      min={inrToUsd(10000)}
                      step="0.01"
                      className="input mono"
                      placeholder={String(inrToUsd(10000))}
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="wdr-method" className="field-label title-4">
                      Payout method
                    </label>
                    <select
                      id="wdr-method"
                      className="select"
                      value={withdrawMethod}
                      onChange={(e) => setWithdrawMethod(e.target.value)}
                    >
                      <option value="UPI">UPI</option>
                      <option value="BANK">Bank transfer</option>
                    </select>
                  </div>

                  {withdrawMethod === 'UPI' ? (
                    <div>
                      <label htmlFor="wdr-details" className="field-label title-4">
                        UPI ID *
                      </label>
                      <input
                        id="wdr-details"
                        className="input"
                        placeholder="partner@upi"
                        value={withdrawDetails}
                        onChange={(e) => setWithdrawDetails(e.target.value)}
                        required
                      />
                    </div>
                  ) : (
                    <div className="grid" style={{ gap: 'var(--sp-100)' }}>
                      <div>
                        <label htmlFor="wdr-ac" className="field-label title-4">
                          Bank Account Number *
                        </label>
                        <input
                          id="wdr-ac"
                          className="input mono"
                          placeholder="Enter account number"
                          value={bankAccountNo}
                          onChange={(e) => setBankAccountNo(e.target.value)}
                          required
                        />
                      </div>
                      <div className="grid grid-2" style={{ gap: 'var(--sp-100)' }}>
                        <div>
                          <label htmlFor="wdr-ifsc" className="field-label title-4">
                            IFSC Code *
                          </label>
                          <input
                            id="wdr-ifsc"
                            className="input mono"
                            placeholder="SBIN0001234"
                            value={bankIfsc}
                            onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                            required
                          />
                        </div>
                        <div>
                          <label htmlFor="wdr-bank-name" className="field-label title-4">
                            Bank Name *
                          </label>
                          <input
                            id="wdr-bank-name"
                            className="input"
                            placeholder="State Bank of India"
                            value={bankName}
                            onChange={(e) => setBankName(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="wdr-branch" className="field-label title-4">
                          Branch Name *
                        </label>
                        <input
                          id="wdr-branch"
                          className="input"
                          placeholder="Enter branch name"
                          value={bankBranch}
                          onChange={(e) => setBankBranch(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                  )}

                  {/* 18% Tax Breakdown Notice */}
                  <div
                    className="card-inner grid"
                    style={{
                      gap: 6,
                      padding: '12px 14px',
                      borderColor: 'rgba(255, 184, 0, 0.3)',
                      background: 'rgba(255, 184, 0, 0.06)',
                    }}
                  >
                    <div className="caption-3" style={{ color: 'var(--warning)' }}>
                      18% Tax Deduction Applies at Withdrawal
                    </div>
                    {Number(withdrawAmount) > 0 && (
                      <div className="grid" style={{ gap: 4 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span className="caption-5" style={{ color: 'var(--text-secondary)' }}>
                            Withdrawal Amount
                          </span>
                          <span className="mono caption-3">
                            ${Number(withdrawAmount).toFixed(2)}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span className="caption-5" style={{ color: 'var(--text-secondary)' }}>
                            18% Tax Cut
                          </span>
                          <span className="mono caption-3" style={{ color: 'var(--danger)' }}>
                            −${(Number(withdrawAmount) * 0.18).toFixed(2)}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span className="caption-3" style={{ color: 'var(--text-primary)' }}>
                            Net Amount You Receive
                          </span>
                          <span className="mono body-4" style={{ color: 'var(--success)' }}>
                            ${(Number(withdrawAmount) * 0.82).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-secondary button-md"
                    disabled={busy || user.accountStatus !== 'ACTIVE'}
                  >
                    Submit withdrawal request
                  </button>
                </form>

                {withdrawals.length > 0 && (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th className="caption-3">Amount</th>
                          <th className="caption-3">Destination</th>
                          <th className="caption-3">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {withdrawals.map((w) => (
                          <tr key={w.id}>
                            <td className="mono body-4">{formatUsd(w.amount)}</td>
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
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>

            <section className="card grid" style={{ gap: 'var(--sp-200)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--sp-100)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
                  <Gift size={20} weight="duotone" color="#34d399" aria-hidden="true" />
                  <h2 className="heading-6">Recent money history</h2>
                </div>
                {txPagination.total > 0 && (
                  <span className="badge badge-neutral mono caption-4">
                    {txPagination.total} total
                  </span>
                )}
              </div>

              {transactions.length === 0 ? (
                <div className="card-inner grid" style={{ gap: 'var(--sp-75)' }}>
                  <div className="title-4">No money entries yet</div>
                  <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
                    Bonuses and transfers appear here right away.
                  </p>
                </div>
              ) : (
                <>
                  <div className="tx-list" style={{ opacity: txLoading ? 0.6 : 1 }}>
                    {transactions.map((tx) => {
                      const isCredit = tx.direction === 'CREDIT';
                      return (
                        <div key={tx.id} className="tx-row">
                          <div className="tx-row-left">
                            <div
                              className={`tx-icon ${
                                isCredit ? 'icon-badge-success' : 'icon-badge-danger'
                              }`}
                            >
                              {isCredit ? (
                                <ArrowDownLeft size={16} weight="bold" aria-hidden="true" />
                              ) : (
                                <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
                              )}
                            </div>
                            <div className="tx-meta">
                              <div className="body-4" style={{ fontSize: 14, fontWeight: 600 }}>
                                {formatPassbookLabel(tx)}
                              </div>
                              <div className="tx-sub caption-5">
                                {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                })}{' '}
                                • {tx.note}
                              </div>
                            </div>
                          </div>
                          <div className="tx-row-right">
                            <div
                              className="mono"
                              style={{
                                fontSize: 15,
                                fontWeight: 700,
                                color: isCredit ? 'var(--success)' : 'var(--danger)',
                              }}
                            >
                              {isCredit ? '+' : '-'}{formatUsd(tx.amount)}
                            </div>
                            <div className="mono caption-5" style={{ color: 'var(--text-muted)' }}>
                              Bal {formatUsd(tx.balanceAfter)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {txPagination.totalPages > 1 && (
                    <div className="tx-pagination">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm button-xsm"
                        disabled={txLoading || !txPagination.hasPrev}
                        onClick={() => loadTransactionsPage(txPage - 1)}
                      >
                        <CaretLeft size={16} weight="bold" aria-hidden="true" />
                        Prev
                      </button>
                      <span className="mono caption-2" style={{ color: 'var(--text-secondary)' }}>
                        Page {txPagination.page} of {txPagination.totalPages}
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm button-xsm"
                        disabled={txLoading || !txPagination.hasNext}
                        onClick={() => loadTransactionsPage(txPage + 1)}
                      >
                        Next
                        <CaretRight size={16} weight="bold" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: Activation Codes */}
        {tab === 'codes' && (
          <div className="grid" style={{ gap: 'var(--sp-300)' }}>
            <section
              className="card"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 'var(--sp-200)',
              }}
            >
              <div>
                <h2 className="heading-6" style={{ marginBottom: 'var(--sp-50)' }}>
                  Generate single use {formatUsd(1000)} activation code
                </h2>
                <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
                  Requires at least {formatUsd(1000)} in your wallet balance. Deducts{' '}
                  {formatUsd(1000)} immediately on generation.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary button-md"
                disabled={busy || user.accountStatus === 'SUSPENDED' || user.walletBalance < 1000}
                onClick={handleGenerateCode}
              >
                <Key size={18} weight="regular" aria-hidden="true" />
                Generate {formatUsd(1000)} code
              </button>
            </section>

            <section className="card grid" style={{ gap: 'var(--sp-200)' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 'var(--sp-100)',
                  flexWrap: 'wrap',
                }}
              >
                <h2 className="heading-6">Generated codes</h2>
                {codes.length > 0 && (
                  <div className="tabs">
                    {(['UNUSED', 'USED', 'ALL'] as const).map((key) => {
                      const count =
                        key === 'ALL'
                          ? codes.length
                          : codes.filter((c) => c.status === key).length;
                      return (
                        <button
                          key={key}
                          type="button"
                          className={`tab button-sm ${codeFilter === key ? 'tab-active' : ''}`}
                          onClick={() => setCodeFilter(key)}
                        >
                          {key} ({count})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              {(() => {
                const filteredCodes =
                  codeFilter === 'ALL' ? codes : codes.filter((c) => c.status === codeFilter);
                if (codes.length === 0) {
                  return (
                    <div className="card-inner grid" style={{ gap: 'var(--sp-75)' }}>
                      <div className="title-4">No activation codes generated yet</div>
                      <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
                        Once your account is active with {formatUsd(1000)} or more, generate codes
                        here to onboard downline partners.
                      </p>
                    </div>
                  );
                }
                if (filteredCodes.length === 0) {
                  return (
                    <div className="card-inner grid" style={{ gap: 'var(--sp-75)' }}>
                      <div className="title-4">No {codeFilter.toLowerCase()} codes</div>
                      <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
                        Switch tabs above to view {codeFilter === 'UNUSED' ? 'used' : 'unused'} codes.
                      </p>
                    </div>
                  );
                }
                return (
                <>
                  {/* Mobile compact cards (no horizontal scroll/clipping) */}
                  <div className="mobile-only" style={{ gap: 'var(--sp-100)' }}>
                    {filteredCodes.map((c) => (
                      <div
                        key={c.id}
                        className="card-inner grid"
                        style={{ gap: 'var(--sp-100)', padding: '14px 16px' }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                            <span className="mono body-4" style={{ color: 'var(--text-primary)' }}>
                              {c.code}
                            </span>
                            <span className="mono caption-5" style={{ color: 'var(--text-secondary)' }}>
                              {formatUsd(c.amount)}
                            </span>
                          </div>
                          <span
                            className={`badge caption-3 ${
                              c.status === 'UNUSED' ? 'badge-active' : 'badge-neutral'
                            }`}
                          >
                            {c.status}
                          </span>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            flexWrap: 'wrap',
                          }}
                        >
                          {c.status === 'USED' && c.usedByName ? (
                            <div className="grid" style={{ gap: 2, minWidth: 0 }}>
                              <span className="body-6" style={{ color: 'var(--text-primary)' }}>
                                Used by {c.usedByName}
                              </span>
                              <span className="mono caption-5" style={{ color: 'var(--text-secondary)' }}>
                                {c.usedByReferralCode || c.usedByPermanentId || ''}
                                {c.usedAt
                                  ? ` • ${new Date(c.usedAt).toLocaleDateString('en-IN')}`
                                  : ''}
                              </span>
                            </div>
                          ) : (
                            <span className="caption-5" style={{ color: 'var(--text-muted)' }}>
                              {new Date(c.createdAt).toLocaleDateString('en-IN')}
                            </span>
                          )}

                          {c.status === 'UNUSED' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm button-xsm"
                              style={{ minHeight: 40 }}
                              onClick={() => copyText(c.code, 'Activation code')}
                            >
                              <Copy size={14} weight="regular" aria-hidden="true" />
                              Copy
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop full table */}
                  <div className="table-wrap desktop-only">
                    <table>
                    <thead>
                      <tr>
                        <th className="caption-3">Code</th>
                        <th className="caption-3">Value</th>
                        <th className="caption-3">Status</th>
                        <th className="caption-3">Used By</th>
                        <th className="caption-3">Created</th>
                        <th className="caption-3">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCodes.map((c) => (
                        <tr key={c.id}>
                          <td className="mono body-4">{c.code}</td>
                          <td className="mono body-6">{formatUsd(c.amount)}</td>
                          <td>
                            <span
                              className={`badge caption-3 ${
                                c.status === 'UNUSED' ? 'badge-active' : 'badge-neutral'
                              }`}
                            >
                              {c.status}
                            </span>
                          </td>
                          <td>
                            {c.status === 'USED' && c.usedByName ? (
                              <div className="grid" style={{ gap: 2 }}>
                                <span className="body-6" style={{ color: 'var(--text-primary)' }}>
                                  {c.usedByName}
                                </span>
                                <span className="mono caption-5" style={{ color: 'var(--text-secondary)' }}>
                                  {c.usedByReferralCode || c.usedByPermanentId || ''}
                                  {c.usedAt
                                    ? ` • ${new Date(c.usedAt).toLocaleDateString('en-IN')}`
                                    : ''}
                                </span>
                              </div>
                            ) : (
                              <span className="caption-5" style={{ color: 'var(--text-muted)' }}>
                                —
                              </span>
                            )}
                          </td>
                          <td className="caption-2">
                            {new Date(c.createdAt).toLocaleString('en-IN')}
                          </td>
                          <td>
                            {c.status === 'UNUSED' ? (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm button-xsm"
                                onClick={() => copyText(c.code, 'Activation code')}
                              >
                                <Copy size={14} weight="regular" aria-hidden="true" />
                                Copy
                              </button>
                            ) : (
                              <span className="caption-5" style={{ color: 'var(--text-muted)' }}>
                                Used
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </>
                );
              })()}
            </section>
          </div>
        )}

        {/* TAB 4: Loki Pro & Mobile App */}
        {tab === 'business' && (
          <div className="grid grid-2" style={{ gap: 'var(--sp-200)' }}>
            <section className="card grid" style={{ gap: 'var(--sp-200)', alignContent: 'start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
                <div className="icon-badge icon-badge-accent">
                  <Crown size={26} weight="duotone" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="heading-6">Loki Mobile App Pro</h2>
                  <p className="caption-2" style={{ color: 'var(--text-secondary)' }}>
                    Enter your ID No in the Loki App to add shops & services.
                  </p>
                </div>
              </div>

              <div className="visual-row">
                <div>
                  <div className="caption-3" style={{ color: 'var(--text-muted)' }}>
                    My Permanent ID
                  </div>
                  <div className="mono heading-5" style={{ color: 'var(--accent)' }}>
                    {permanentId}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm button-xsm"
                  onClick={() => copyText(permanentId, 'Permanent ID')}
                >
                  <Copy size={16} weight="duotone" aria-hidden="true" />
                  Copy ID
                </button>
              </div>

              <div className="visual-row">
                <div>
                  <div className="caption-3" style={{ color: 'var(--text-muted)' }}>
                    Loki Pro Time Left
                  </div>
                  <div className="mono heading-5">
                    {user.lokiPro?.isProActive
                      ? `${user.lokiPro.remainingDays} / ${user.lokiPro.durationDays} Days`
                      : 'Not Active'}
                  </div>
                  {user.lokiPro?.proExpiresAt && (
                    <div className="caption-4" style={{ color: 'var(--text-secondary)' }}>
                      Valid till {new Date(user.lokiPro.proExpiresAt).toLocaleDateString('en-IN')}
                    </div>
                  )}
                </div>
                <span
                  className={`badge caption-3 ${
                    user.lokiPro?.isProActive ? 'badge-active' : 'badge-inactive'
                  }`}
                >
                  {user.lokiPro?.isProActive ? 'Active' : 'Waiting'}
                </span>
              </div>
            </section>

            <section className="card grid" style={{ gap: 'var(--sp-200)', alignContent: 'start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
                <div className="icon-badge icon-badge-success">
                  <Storefront size={26} weight="duotone" aria-hidden="true" />
                </div>
                <h2 className="heading-6">My Loki Shops ({listings.length})</h2>
              </div>
              {listings.length === 0 ? (
                <div className="card-inner grid" style={{ gap: 'var(--sp-75)' }}>
                  <div className="title-4">Add your shop in the Loki App</div>
                  <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
                    Open the Loki Mobile App and enter Permanent ID{' '}
                    <span className="mono" style={{ color: 'var(--accent)' }}>
                      {permanentId}
                    </span>
                    .
                  </p>
                </div>
              ) : (
                <div className="grid" style={{ gap: 'var(--sp-100)' }}>
                  {listings.map((lst) => (
                    <div key={lst.id} className="visual-row">
                      <div>
                        <strong className="title-4">{lst.businessName}</strong>
                        <div className="caption-2" style={{ color: 'var(--text-secondary)' }}>
                          {lst.categoryName} • {lst.mandal}
                        </div>
                      </div>
                      <span
                        className={`badge caption-3 ${
                          lst.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'
                        }`}
                      >
                        {lst.status === 'ACTIVE' ? (
                          <CheckCircle size={14} weight="fill" aria-hidden="true" />
                        ) : (
                          <Clock size={14} weight="fill" aria-hidden="true" />
                        )}
                        {lst.status === 'ACTIVE' ? 'Live' : 'Waiting'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 5: Scoped Interactive Downline Tree */}
        {tab === 'network' && (
          <div className="grid" style={{ gap: 'var(--sp-300)' }}>
            {/* Direct Added Referrer Only (No higher upline chain shown) */}
            <section className="card grid" style={{ gap: 'var(--sp-200)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
                <div className="icon-badge-sm icon-badge-accent">
                  <Handshake size={20} weight="duotone" aria-hidden="true" />
                </div>
                <h2 className="heading-6">Invited By</h2>
              </div>

              {!tree || !tree.directSponsor ? (
                <div className="visual-row">
                  <span className="body-4">Main Partner Account</span>
                  <span className="badge badge-neutral caption-3">Root</span>
                </div>
              ) : (
                <div className="visual-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
                    <div className="icon-badge-sm icon-badge-warn">
                      <UserCircle size={22} weight="duotone" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="title-4">{tree.directSponsor.name}</div>
                      <div className="mono caption-2" style={{ color: 'var(--text-secondary)' }}>
                        {tree.directSponsor.referralCode}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`badge caption-3 ${
                      tree.directSponsor.accountStatus === 'ACTIVE' ? 'badge-active' : 'badge-inactive'
                    }`}
                  >
                    {tree.directSponsor.accountStatus === 'ACTIVE' ? 'Active' : 'Waiting'}
                  </span>
                </div>
              )}
            </section>

            {/* Interactive Downline Tree (Root = You -> Click referrals to drill down) */}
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
                  <div className="icon-badge-sm icon-badge-success">
                    <UsersThree size={20} weight="duotone" aria-hidden="true" />
                  </div>
                  <h2 className="heading-6">My Referral Tree</h2>
                </div>
                <span className="badge badge-neutral mono caption-3">
                  {tree?.totalDownlinesCount ?? 0} Total Downline
                </span>
              </div>

              {/* Breadcrumb navigation when drilled down */}
              {tree && tree.breadcrumb.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                  {tree.breadcrumb.map((node, idx) => {
                    const isCurrent = idx === tree.breadcrumb.length - 1;
                    return (
                      <div key={node.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        {idx > 0 && (
                          <CaretRight size={14} weight="bold" color="#8a8a8a" aria-hidden="true" />
                        )}
                        <button
                          type="button"
                          className={`btn btn-sm button-xsm ${
                            isCurrent ? 'btn-primary' : 'btn-secondary'
                          }`}
                          onClick={() => loadTreeNode(idx === 0 ? undefined : node.id)}
                        >
                          {node.name}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Current Tree Root / Focused Node */}
              {tree && (
                <div className="grid" style={{ gap: 'var(--sp-100)' }}>
                  <div className="card-hero" style={{ padding: 'var(--sp-200)' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 'var(--sp-100)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
                        <div className="icon-badge-sm icon-badge-accent">
                          <UserCircle size={22} weight="duotone" aria-hidden="true" />
                        </div>
                        <div>
                          <div className="title-3">{tree.focus.name}</div>
                          <div className="mono caption-4" style={{ color: 'var(--accent)' }}>
                            {tree.focus.referralCode}
                          </div>
                        </div>
                      </div>
                      <span className="badge badge-neutral mono caption-3">
                        {tree.children.length} Direct
                      </span>
                    </div>
                  </div>

                  {/* Direct Downline Children with visual branch connectors */}
                  {tree.children.length === 0 ? (
                    <div className="tree-branch-list">
                      <div className="tree-branch-item">
                        <div className="card-inner grid" style={{ gap: 'var(--sp-75)' }}>
                          <div className="title-4">No referrals under {tree.focus.name}</div>
                          <p className="caption-2" style={{ color: 'var(--text-secondary)' }}>
                            Share your Referral Code{' '}
                            <span className="mono" style={{ color: 'var(--text-primary)' }}>
                              {user.referralCode}
                            </span>{' '}
                            to grow this branch.
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="tree-branch-list">
                      {tree.children.map((child) => (
                        <div key={child.id} className="tree-branch-item">
                          <button
                            type="button"
                            className="visual-row tree-node-btn"
                            onClick={() => loadTreeNode(child.id)}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
                              <div
                                className={`icon-badge-sm ${
                                  child.accountStatus === 'ACTIVE'
                                    ? 'icon-badge-success'
                                    : 'icon-badge-warn'
                                }`}
                              >
                                <UserCircle size={22} weight="duotone" aria-hidden="true" />
                              </div>
                              <div>
                                <div className="title-4">{child.name}</div>
                                <div className="mono caption-4" style={{ color: 'var(--text-secondary)' }}>
                                  {child.referralCode} • {child.phone}
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-75)' }}>
                              <span
                                className={`badge caption-3 ${
                                  child.accountStatus === 'ACTIVE' ? 'badge-active' : 'badge-inactive'
                                }`}
                              >
                                {child.accountStatus === 'ACTIVE' ? 'Active' : 'Waiting'}
                              </span>
                              <span className="badge badge-neutral mono caption-3">
                                {child.directCount}
                                <CaretRight size={14} weight="bold" aria-hidden="true" />
                              </span>
                            </div>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Fixed Bottom Navigation (Zero Horizontal Scrolling) */}
      <nav className="bottom-nav" aria-label="Dashboard navigation">
        <div className="bottom-nav-inner">
          <button
            type="button"
            className={`bottom-nav-item ${tab === 'overview' ? 'bottom-nav-item-active' : ''}`}
            onClick={() => setTab('overview')}
          >
            <SquaresFour size={22} weight="duotone" aria-hidden="true" />
            <span className="bottom-nav-label">Dashboard</span>
          </button>

          <button
            type="button"
            className={`bottom-nav-item ${tab === 'wallet' ? 'bottom-nav-item-active' : ''}`}
            onClick={() => setTab('wallet')}
          >
            <Wallet size={22} weight="duotone" aria-hidden="true" />
            <span className="bottom-nav-label">Money</span>
          </button>

          <button
            type="button"
            className={`bottom-nav-item ${tab === 'codes' ? 'bottom-nav-item-active' : ''}`}
            onClick={() => setTab('codes')}
          >
            <Key size={22} weight="duotone" aria-hidden="true" />
            <span className="bottom-nav-label">Codes</span>
          </button>

          <Link href="/profile" className="bottom-nav-item">
            <UserCircle size={22} weight="duotone" aria-hidden="true" />
            <span className="bottom-nav-label">Profile</span>
          </Link>

          <button
            type="button"
            className={`bottom-nav-item ${tab === 'network' ? 'bottom-nav-item-active' : ''}`}
            onClick={() => setTab('network')}
          >
            <UsersThree size={22} weight="duotone" aria-hidden="true" />
            <span className="bottom-nav-label">Team</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
