'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle,
  Clock,
  Copy,
  Crown,
  EnvelopeSimple,
  Handshake,
  IdentificationCard,
  Key,
  Phone,
  ShareNetwork,
  SignOut,
  SquaresFour,
  Storefront,
  UserCircle,
  UsersThree,
  Wallet,
  WarningCircle,
} from '@phosphor-icons/react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { copyToClipboard } from '@/lib/clipboard';
import { DashboardSkeleton } from '@/components/Skeleton';

interface ProfileDetails {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: string;
  permanentId?: string;
  memberId?: string;
  referralCode: string;
  accountStatus: 'INACTIVE' | 'ACTIVE' | 'SUSPENDED';
  walletBalance: number;
  levelCounts: {
    l1: number;
    l2: number;
    l3: number;
    l4: number;
    l5: number;
  };
  createdAt?: string | null;
  activatedAt?: string | null;
  lokiPro?: {
    isProActive: boolean;
    activatedAt: string | null;
    proExpiresAt: string | null;
    remainingDays: number;
    durationDays: number;
  };
}

interface SponsorSummary {
  name: string;
  referralCode: string;
}

interface ListingSummary {
  id: string;
  businessName: string;
  categoryName: string;
  mandal: string;
  status: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileDetails | null>(null);
  const [sponsor, setSponsor] = useState<SponsorSummary | null>(null);
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/me');
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.success) {
        setBanner({ type: 'error', text: data.message || 'Could not open profile.' });
        return;
      }
      setProfile(data.profile);
      setSponsor(data.sponsor || null);
      setListings(data.listings || []);
    } catch {
      setBanner({ type: 'error', text: 'Connection problem. Pull down or refresh to try again.' });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  async function copyValue(value: string, label: string) {
    const ok = await copyToClipboard(value);
    setBanner(
      ok
        ? { type: 'success', text: `${label} copied` }
        : { type: 'error', text: 'Could not copy automatically. Please copy manually.' }
    );
  }

  async function shareInvite(link: string, idNo: string) {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Join me on mclubs',
          text: `Use my Mana Clubs ID ${idNo} to join:`,
          url: link,
        });
        return;
      } catch {
        // Fallback to copy if share dialog was cancelled
      }
    }
    copyValue(link, 'Invite link');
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

  if (!profile) {
    return (
      <div className="page-shell">
        <Navbar />
        <main
          id="main-content"
          className="container"
          style={{ paddingTop: 'var(--sp-900)', paddingBottom: 'var(--sp-700)' }}
        >
          <div className="card grid" style={{ gap: 'var(--sp-200)', maxWidth: 480 }}>
            <h1 className="heading-5">Please sign in</h1>
            <Link href="/login" className="btn btn-primary button-md">
              Sign in
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const isAdmin = profile.role === 'super_admin' || profile.role === 'admin';
  const permanentId = profile.permanentId || '';
  const inviteLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/register?ref=${profile.referralCode}`
      : `/register?ref=${profile.referralCode}`;

  const totalTeam =
    (profile.levelCounts?.l1 ?? 0) +
    (profile.levelCounts?.l2 ?? 0) +
    (profile.levelCounts?.l3 ?? 0) +
    (profile.levelCounts?.l4 ?? 0) +
    (profile.levelCounts?.l5 ?? 0);

  return (
    <div className="page-shell">
      <Navbar
        isAuthenticated
        isAdmin={isAdmin}
        walletBalance={profile.walletBalance}
        onLogout={handleLogout}
      />

      <main
        id="main-content"
        className="container"
        style={{
          maxWidth: 960,
          paddingTop: 'var(--sp-900)',
          paddingBottom: 'calc(96px + env(safe-area-inset-bottom))',
        }}
      >
        {banner && (
          <div
            className={`alert ${banner.type === 'success' ? 'alert-success' : 'alert-error'} body-6`}
            role={banner.type === 'success' ? 'status' : 'alert'}
            style={{ marginBottom: 'var(--sp-300)' }}
          >
            {banner.type === 'success' ? (
              <CheckCircle size={20} weight="duotone" style={{ flexShrink: 0 }} aria-hidden="true" />
            ) : (
              <WarningCircle size={20} weight="duotone" style={{ flexShrink: 0 }} aria-hidden="true" />
            )}
            <span>{banner.text}</span>
          </div>
        )}

        {/* Top User Hero Card */}
        <section
          className="card-hero grid"
          style={{ gap: 'var(--sp-200)', marginBottom: 'var(--sp-300)' }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 'var(--sp-200)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-200)', flexWrap: 'wrap' }}>
              <div className="icon-badge icon-badge-accent">
                <UserCircle size={28} weight="duotone" aria-hidden="true" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)', flexWrap: 'wrap' }}>
                  <h1 className="heading-4">{profile.name}</h1>
                  <span
                    className={`badge caption-3 ${
                      profile.accountStatus === 'ACTIVE'
                        ? 'badge-active'
                        : profile.accountStatus === 'SUSPENDED'
                        ? 'badge-blocked'
                        : 'badge-inactive'
                    }`}
                  >
                    {profile.accountStatus === 'ACTIVE' ? (
                      <CheckCircle size={14} weight="fill" aria-hidden="true" />
                    ) : (
                      <Clock size={14} weight="fill" aria-hidden="true" />
                    )}
                    {profile.accountStatus === 'ACTIVE' ? 'Active' : profile.accountStatus === 'SUSPENDED' ? 'Blocked' : 'Waiting'}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--sp-200)',
                    flexWrap: 'wrap',
                    marginTop: 'var(--sp-75)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <span className="mono caption-1" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Phone size={16} weight="duotone" color="#34d399" aria-hidden="true" />
                    {profile.phone}
                  </span>
                  <span className="caption-1" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <EnvelopeSimple size={16} weight="duotone" color="#9b9b9b" aria-hidden="true" />
                    {profile.email}
                  </span>
                </div>
              </div>
            </div>

            <Link href="/dashboard" className="btn btn-secondary btn-sm button-sm">
              <ArrowLeft size={16} weight="bold" aria-hidden="true" />
              Home
            </Link>
          </div>
        </section>

        {/* Two Distinct Visual Cards: Permanent ID vs Referral Code */}
        <section
          className="grid grid-2"
          style={{ gap: 'var(--sp-200)', marginBottom: 'var(--sp-300)' }}
        >
          <div className="card-hero grid" style={{ gap: 'var(--sp-200)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
              <div className="icon-badge icon-badge-accent">
                <IdentificationCard size={26} weight="duotone" aria-hidden="true" />
              </div>
              <div>
                <div className="caption-3" style={{ color: 'var(--text-muted)' }}>
                  Unique Permanent ID
                </div>
                <div className="mono heading-4" style={{ color: 'var(--accent)', marginTop: 2 }}>
                  {permanentId || 'Unavailable'}
                </div>
              </div>
            </div>
            <div className="caption-2" style={{ color: 'var(--text-secondary)' }}>
              For Wallet Transfers &amp; All Business Ops
            </div>
            <div>
              <button
                type="button"
                className="btn btn-secondary button-sm"
                disabled={!permanentId}
                onClick={() => copyValue(permanentId, 'Unique Permanent ID')}
              >
                <Copy size={18} weight="duotone" aria-hidden="true" />
                Copy Unique ID
              </button>
            </div>
          </div>

          <div className="card-compact grid" style={{ gap: 'var(--sp-200)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
              <div className="icon-badge icon-badge-warn">
                <ShareNetwork size={26} weight="duotone" aria-hidden="true" />
              </div>
              <div>
                <div className="caption-3" style={{ color: 'var(--text-muted)' }}>
                  Referral Code
                </div>
                <div className="mono heading-4" style={{ marginTop: 2 }}>
                  {profile.referralCode}
                </div>
              </div>
            </div>
            <div className="caption-2" style={{ color: 'var(--text-secondary)' }}>
              For Referrals Only (Share Invite Link)
            </div>
            <div style={{ display: 'flex', gap: 'var(--sp-100)', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary button-sm"
                onClick={() => copyValue(profile.referralCode, 'Referral Code')}
              >
                <Copy size={18} weight="duotone" aria-hidden="true" />
                Copy Code
              </button>
              <button
                type="button"
                className="btn btn-primary button-sm"
                onClick={() => shareInvite(inviteLink, profile.referralCode)}
              >
                <ShareNetwork size={18} weight="duotone" aria-hidden="true" />
                Share Link
              </button>
            </div>
          </div>
        </section>

        {/* 3 Clear Visual Tiles: Money, Pro, People */}
        <section
          className="grid grid-3"
          style={{ gap: 'var(--sp-200)', marginBottom: 'var(--sp-300)' }}
        >
          <div className="card-emerald grid" style={{ gap: 'var(--sp-100)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
              <div className="icon-badge icon-badge-success">
                <Wallet size={26} weight="duotone" aria-hidden="true" />
              </div>
              <span className="title-4" style={{ color: 'var(--text-secondary)' }}>
                My Money
              </span>
            </div>
            <div className="mono heading-3">₹{profile.walletBalance.toLocaleString('en-IN')}</div>
          </div>

          <div className="card-compact grid" style={{ gap: 'var(--sp-100)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
              <div className={`icon-badge ${profile.lokiPro?.isProActive ? 'icon-badge-accent' : 'icon-badge-warn'}`}>
                <Crown size={26} weight="duotone" aria-hidden="true" />
              </div>
              <span className="title-4" style={{ color: 'var(--text-secondary)' }}>
                Mana Clubs Pro
              </span>
            </div>
            <div className="heading-4">
              {profile.lokiPro?.isProActive
                ? `${profile.lokiPro.remainingDays} Days Left`
                : 'Not Active'}
            </div>
            {profile.lokiPro?.proExpiresAt && (
              <div className="caption-4" style={{ color: 'var(--text-muted)' }}>
                Till {new Date(profile.lokiPro.proExpiresAt).toLocaleDateString('en-IN')}
              </div>
            )}
          </div>

          <div className="card-compact grid" style={{ gap: 'var(--sp-100)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
              <div className="icon-badge icon-badge-warn">
                <UsersThree size={26} weight="duotone" aria-hidden="true" />
              </div>
              <span className="title-4" style={{ color: 'var(--text-secondary)' }}>
                My People
              </span>
            </div>
            <div className="mono heading-3">{totalTeam.toLocaleString('en-IN')}</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {([1, 2, 3, 4, 5] as const).map((lvl) => (
                <span key={lvl} className="badge badge-neutral mono caption-5">
                  L{lvl}: {profile.levelCounts?.[`l${lvl}` as keyof typeof profile.levelCounts] ?? 0}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Simple Essential Rows (Dates & Sponsor) */}
        <section
          className="card grid"
          style={{ gap: 'var(--sp-100)', marginBottom: 'var(--sp-300)' }}
        >
          <div className="visual-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
              <div className="icon-badge-sm icon-badge-neutral">
                <CalendarCheck size={20} weight="duotone" aria-hidden="true" />
              </div>
              <span className="title-4">Joined On</span>
            </div>
            <span className="body-4">
              {profile.createdAt
                ? new Date(profile.createdAt).toLocaleDateString('en-IN')
                : 'Completed'}
            </span>
          </div>

          <div className="visual-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
              <div className={`icon-badge-sm ${profile.activatedAt ? 'icon-badge-success' : 'icon-badge-warn'}`}>
                <CheckCircle size={20} weight="duotone" aria-hidden="true" />
              </div>
              <span className="title-4">Activated On</span>
            </div>
            <span className="body-4">
              {profile.activatedAt
                ? new Date(profile.activatedAt).toLocaleDateString('en-IN')
                : 'Enter ₹1,000 Code'}
            </span>
          </div>

          <div className="visual-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
              <div className="icon-badge-sm icon-badge-accent">
                <Handshake size={20} weight="duotone" aria-hidden="true" />
              </div>
              <span className="title-4">Invited By</span>
            </div>
            <span className="body-4">
              {sponsor ? `${sponsor.name} (${sponsor.referralCode})` : 'Mana Clubs Main'}
            </span>
          </div>
        </section>

        {/* My Shops / Services (Clean visual summary) */}
        {listings.length > 0 && (
          <section
            className="card grid"
            style={{ gap: 'var(--sp-200)', marginBottom: 'var(--sp-300)' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
              <Storefront size={22} weight="duotone" color="#00e5ff" aria-hidden="true" />
              <h2 className="heading-6">My Mana Clubs Shops ({listings.length})</h2>
            </div>

            <div className="grid grid-2" style={{ gap: 'var(--sp-100)' }}>
              {listings.map((lst) => (
                <div key={lst.id} className="visual-row">
                  <div>
                    <div className="title-4">{lst.businessName}</div>
                    <div className="caption-2" style={{ color: 'var(--text-secondary)' }}>
                      {lst.categoryName} • {lst.mandal}
                    </div>
                  </div>
                  <span
                    className={`badge caption-3 ${
                      lst.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'
                    }`}
                  >
                    {lst.status === 'ACTIVE' ? 'Live' : 'Waiting'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Mobile friendly sign out */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary button-md" onClick={handleLogout}>
            <SignOut size={18} weight="duotone" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </main>

      {/* Fixed Bottom Navigation */}
      <nav className="bottom-nav" aria-label="Partner navigation">
        <div className="bottom-nav-inner">
          <Link href="/dashboard?tab=overview" className="bottom-nav-item">
            <SquaresFour size={22} weight="duotone" aria-hidden="true" />
            <span className="bottom-nav-label">Dashboard</span>
          </Link>

          <Link href="/dashboard?tab=wallet" className="bottom-nav-item">
            <Wallet size={22} weight="duotone" aria-hidden="true" />
            <span className="bottom-nav-label">Money</span>
          </Link>

          <Link href="/dashboard?tab=codes" className="bottom-nav-item">
            <Key size={22} weight="duotone" aria-hidden="true" />
            <span className="bottom-nav-label">Codes</span>
          </Link>

          <Link href="/profile" className="bottom-nav-item bottom-nav-item-active" aria-current="page">
            <UserCircle size={22} weight="duotone" aria-hidden="true" />
            <span className="bottom-nav-label">Profile</span>
          </Link>

          <Link href="/dashboard?tab=network" className="bottom-nav-item">
            <UsersThree size={22} weight="duotone" aria-hidden="true" />
            <span className="bottom-nav-label">Team</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
