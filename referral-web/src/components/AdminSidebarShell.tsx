'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import {
  ArrowsClockwise,
  Bank,
  ChartLineUp,
  CheckCircle,
  Key,
  SignOut,
  SquaresFour,
  Storefront,
  TreeStructure,
  Trophy,
  UserCircle,
  Wallet,
  WarningCircle,
} from '@phosphor-icons/react';
import { useAdminContext } from '@/components/AdminContext';
import { DashboardSkeleton } from '@/components/Skeleton';

interface NavDef {
  href: string;
  label: string;
  Icon: typeof SquaresFour;
  badgeCount?: number;
}

export function AdminSidebarShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data, loading, banner, setBanner, reload, logout } = useAdminContext();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const pendingWithdrawals = data?.stats.pendingWithdrawals ?? 0;

  const navItems: NavDef[] = [
    { href: '/admin', label: 'Overview', Icon: SquaresFour },
    { href: '/admin/finance', label: 'Finance & P&L', Icon: ChartLineUp },
    { href: '/admin/codes', label: 'Activation codes', Icon: Key },
    { href: '/admin/partners', label: 'Partners and trees', Icon: TreeStructure },
    { href: '/admin/wallet', label: 'Wallet and ledger', Icon: Wallet },
    {
      href: '/admin/withdrawals',
      label: 'Withdrawals',
      Icon: Bank,
      badgeCount: pendingWithdrawals,
    },
    { href: '/admin/milestones', label: 'Milestones and cron', Icon: Trophy },
    { href: '/admin/listings', label: 'Loki app listings', Icon: Storefront },
  ];

  const renderSidebarLinks = (onSelect?: () => void) => (
    <div className="admin-nav-list">
      {navItems.map((item) => {
        const active = pathname === item.href;
        const IconComp = item.Icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onSelect}
            className={`admin-nav-item title-4 ${active ? 'admin-nav-item-active' : ''}`}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
              <IconComp
                size={18}
                weight="regular"
                color={active ? '#d95d32' : 'currentColor'}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </span>
            {item.badgeCount && item.badgeCount > 0 ? (
              <span className="badge badge-inactive mono caption-5">{item.badgeCount}</span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="admin-shell">
      {/* Desktop Sidebar */}
      <aside className="admin-sidebar" aria-label="Super Admin navigation">
        <div className="grid" style={{ gap: 'var(--sp-300)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Link href="/admin" className="nav-brand" style={{ padding: 0 }}>
              <span className="brand-mark" aria-hidden="true">
                A
              </span>
              <div>
                <div className="title-4">Loki Admin</div>
                <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                  Super Admin Workspace
                </div>
              </div>
            </Link>
          </div>

          <div className="divider-line" />

          {renderSidebarLinks()}
        </div>

        <div className="grid" style={{ gap: 'var(--sp-75)' }}>
          <div className="divider-line" style={{ marginBottom: 'var(--sp-50)' }} />
          <Link href="/dashboard" className="admin-nav-item title-4">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
              <UserCircle size={18} weight="regular" aria-hidden="true" />
              <span>Partner dashboard</span>
            </span>
          </Link>
          <button
            type="button"
            className="admin-nav-item title-4"
            style={{ background: 'transparent', width: '100%', cursor: 'pointer', textAlign: 'left' }}
            onClick={logout}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
              <SignOut size={18} weight="regular" aria-hidden="true" />
              <span>Sign out</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Header + Full Height Drawer */}
      <div className="admin-mobile-header">
        <Link href="/admin" className="nav-brand" style={{ padding: 0 }}>
          <span className="brand-mark" aria-hidden="true">
            A
          </span>
          <span className="title-4">Loki Admin</span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-75)' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm button-xsm"
            aria-label="Refresh admin data"
            onClick={() => reload()}
          >
            <ArrowsClockwise size={16} weight="regular" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`nav-toggle ${mobileOpen ? 'hamburger-open' : ''}`}
            style={{ display: 'inline-flex' }}
            aria-label={mobileOpen ? 'Close admin menu' : 'Open admin menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            <span className="hamburger-lines" aria-hidden="true">
              <span className="hamburger-line hamburger-line-top" />
              <span className="hamburger-line hamburger-line-mid" />
              <span className="hamburger-line hamburger-line-bot" />
            </span>
          </button>
        </div>
      </div>

      <div
        className={`mobile-menu-panel ${mobileOpen ? 'mobile-menu-panel-open' : ''}`}
        aria-hidden={!mobileOpen}
        style={{ paddingTop: 'var(--sp-800)' }}
      >
        <div className="grid" style={{ gap: 'var(--sp-100)', overflowY: 'auto' }}>
          {navItems.map((item, idx) => {
            const active = pathname === item.href;
            const IconComp = item.Icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`mobile-menu-item admin-nav-item title-2 ${
                  active ? 'admin-nav-item-active' : ''
                }`}
                style={{
                  transitionDelay: mobileOpen ? `${Math.min(idx * 60, 400)}ms` : '0ms',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
                  <IconComp size={20} weight="regular" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.badgeCount && item.badgeCount > 0 ? (
                  <span className="badge badge-inactive mono caption-4">{item.badgeCount}</span>
                ) : null}
              </Link>
            );
          })}
        </div>

        <div className="mobile-menu-item grid" style={{ gap: 'var(--sp-100)' }}>
          <Link
            href="/dashboard"
            className="btn btn-secondary button-md"
            onClick={() => setMobileOpen(false)}
          >
            Partner dashboard
          </Link>
          <button
            type="button"
            className="btn btn-danger button-md"
            onClick={() => {
              setMobileOpen(false);
              logout();
            }}
          >
            <SignOut size={18} weight="regular" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>

      {/* Main Content Workspace */}
      <main id="main-content" className="admin-main">
        {banner && (
          <div
            className={`alert ${banner.type === 'success' ? 'alert-success' : 'alert-error'} body-6`}
            role={banner.type === 'success' ? 'status' : 'alert'}
            style={{ justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
              {banner.type === 'success' ? (
                <CheckCircle size={18} weight="regular" aria-hidden="true" />
              ) : (
                <WarningCircle size={18} weight="regular" aria-hidden="true" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm button-xsm"
              onClick={() => setBanner(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        {loading || !data ? (
          <DashboardSkeleton />
        ) : (
          <div key={pathname} className="page-fade-in grid" style={{ gap: 'var(--sp-300)' }}>
            {children}
          </div>
        )}
      </main>
    </div>
  );
}
