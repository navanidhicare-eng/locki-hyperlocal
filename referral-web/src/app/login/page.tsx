'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { ArrowRight, WarningCircle } from '@phosphor-icons/react';
import { extractTenDigitIndianMobile, isValidEmail } from '@/lib/lineage';
import { BrandLogo } from '@/components/BrandLogo';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const clean = identifier.trim();
    if (!clean || !password) {
      setError('Enter both your email or mobile number and password.');
      return;
    }
    if (clean.includes('@') ? !isValidEmail(clean) : !extractTenDigitIndianMobile(clean)) {
      setError('Enter a valid email address or 10 digit mobile number.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || 'Sign in failed. Check your credentials and try again.');
        return;
      }
      if (data.user?.role === 'super_admin' || data.user?.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/dashboard');
      }
    } catch {
      setError('Network error while signing in. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-shell">
      <Navbar />

      <main
        id="main-content"
        className="container"
        style={{ maxWidth: 480, paddingTop: 'var(--sp-900)', paddingBottom: 'var(--sp-700)' }}
      >
        <div className="card grid" style={{ gap: 'var(--sp-300)' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <BrandLogo size="lg" />
          </div>
          <div>
            <h1 className="heading-4" style={{ marginBottom: 'var(--sp-75)' }}>
              Sign in to mclubs
            </h1>
            <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
              Access your Mana Clubs wallet balance, referral tree, and activation codes.
            </p>
          </div>

          {error && (
            <div className="alert alert-error body-6" role="alert">
              <WarningCircle size={18} weight="regular" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid" style={{ gap: 'var(--sp-200)' }} noValidate>
            <div>
              <label htmlFor="login-identifier" className="field-label title-4">
                Email address or mobile number
              </label>
              <input
                id="login-identifier"
                className="input"
                placeholder="partner@example.com or 9876543210"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="login-password" className="field-label title-4">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                className="input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary button-md" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in to account'}
              <ArrowRight size={18} weight="regular" aria-hidden="true" />
            </button>
          </form>

          <div className="divider-line" />

          <p className="caption-1" style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>
            New partner?{' '}
            <Link href="/register" style={{ color: 'var(--accent)' }}>
              Register with a referral link
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
