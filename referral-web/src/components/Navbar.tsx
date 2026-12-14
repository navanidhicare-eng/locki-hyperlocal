'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { SignOut, Wallet } from '@phosphor-icons/react';

interface NavActionProps {
  isAuthenticated?: boolean;
  isAdmin?: boolean;
  walletBalance?: number;
  onWalletClick?: () => void;
  onLogout?: () => void;
}

export function Navbar({
  isAuthenticated = false,
  isAdmin = false,
  walletBalance,
  onWalletClick,
  onLogout,
}: NavActionProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogoutClick() {
    if (onLogout) {
      onLogout();
      return;
    }
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const navItems = isAuthenticated
    ? [
        { href: '/', label: 'Overview' },
        { href: '/dashboard', label: 'Dashboard' },
        { href: '/profile', label: 'Profile' },
        ...(isAdmin ? [{ href: '/admin', label: 'Super Admin' }] : []),
      ]
    : [
        { href: '/', label: 'Overview' },
        { href: '/#payouts', label: 'Payouts' },
        { href: '/#faq', label: 'Questions' },
      ];

  return (
    <>
      <header className="nav-wrap">
        <nav className="nav-bar" aria-label="Primary navigation">
          <Link href="/" className="nav-brand">
            <span className="brand-mark" aria-hidden="true">
              L
            </span>
            <span className="title-4">Loki Partner</span>
          </Link>

          <div className="nav-links-desktop">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nav-link title-4 ${active ? 'nav-link-active' : ''}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-75)' }}>
            {isAuthenticated && walletBalance !== undefined && (
              onWalletClick ? (
                <button
                  type="button"
                  className="wallet-pill"
                  onClick={onWalletClick}
                  aria-label={`Wallet balance ₹${walletBalance.toLocaleString('en-IN')}`}
                >
                  <Wallet size={20} weight="duotone" color="#34d399" aria-hidden="true" />
                  <span className="mono button-sm">₹{walletBalance.toLocaleString('en-IN')}</span>
                </button>
              ) : (
                <Link
                  href="/dashboard?tab=wallet"
                  className="wallet-pill"
                  aria-label={`Wallet balance ₹${walletBalance.toLocaleString('en-IN')}`}
                >
                  <Wallet size={20} weight="duotone" color="#34d399" aria-hidden="true" />
                  <span className="mono button-sm">₹{walletBalance.toLocaleString('en-IN')}</span>
                </Link>
              )
            )}

            <div className="nav-actions-desktop">
              {isAuthenticated ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm button-sm"
                  onClick={handleLogoutClick}
                >
                  <SignOut size={16} weight="regular" aria-hidden="true" />
                  Sign out
                </button>
              ) : (
                <>
                  <Link href="/login" className="btn btn-secondary btn-sm button-sm">
                    Sign in
                  </Link>
                  <Link href="/register" className="btn btn-primary btn-sm button-sm">
                    Activate listing
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              className={`nav-toggle ${menuOpen ? 'hamburger-open' : ''}`}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <span className="hamburger-lines" aria-hidden="true">
                <span className="hamburger-line hamburger-line-top" />
                <span className="hamburger-line hamburger-line-mid" />
                <span className="hamburger-line hamburger-line-bot" />
              </span>
            </button>
          </div>
        </nav>
      </header>

      <div
        className={`mobile-menu-panel ${menuOpen ? 'mobile-menu-panel-open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <div className="grid" style={{ gap: 'var(--sp-200)' }}>
          {navItems.map((item, idx) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="mobile-menu-item heading-4"
              style={{
                transitionDelay: menuOpen ? `${Math.min(idx * 60, 400)}ms` : '0ms',
                color: pathname === item.href ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div
          className="mobile-menu-item grid"
          style={{
            gap: 'var(--sp-100)',
            transitionDelay: menuOpen ? `${Math.min(navItems.length * 60, 400)}ms` : '0ms',
          }}
        >
          {isAuthenticated ? (
            <button
              type="button"
              className="btn btn-secondary button-md"
              onClick={() => {
                setMenuOpen(false);
                void handleLogoutClick();
              }}
            >
              <SignOut size={18} weight="regular" aria-hidden="true" />
              Sign out
            </button>
          ) : (
            <>
              <Link
                href="/register"
                className="btn btn-primary button-md"
                onClick={() => setMenuOpen(false)}
              >
                Activate listing
              </Link>
              <Link
                href="/login"
                className="btn btn-secondary button-md"
                onClick={() => setMenuOpen(false)}
              >
                Sign in
              </Link>
            </>
          )}
        </div>
      </div>
    </>
  );
}
