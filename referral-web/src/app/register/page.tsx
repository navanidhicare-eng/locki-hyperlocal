'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useEffect, useState } from 'react';
import { ArrowRight, CheckCircle, Clock, WarningCircle } from '@phosphor-icons/react';
import { BrandLogo } from '@/components/BrandLogo';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { extractTenDigitIndianMobile, isValidEmail } from '@/lib/lineage';

interface SponsorPreview {
  id: string;
  name: string;
  referralCode: string;
  accountStatus: string;
}

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const refFromUrl = (searchParams.get('ref') || '').trim().toUpperCase();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sponsorCode, setSponsorCode] = useState(refFromUrl);
  const [sponsorInfo, setSponsorInfo] = useState<SponsorPreview | null>(null);
  const [sponsorError, setSponsorError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isSponsorLocked = Boolean(refFromUrl && sponsorInfo);

  async function lookupSponsor(code: string) {
    const clean = code.trim().toUpperCase();
    if (!clean) {
      setSponsorInfo(null);
      setSponsorError('');
      return;
    }
    try {
      const res = await fetch(`/api/auth/sponsor?code=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (res.ok && data.sponsor) {
        setSponsorInfo(data.sponsor);
        setSponsorError('');
      } else {
        setSponsorInfo(null);
        setSponsorError(data.message || 'Sponsor referral code was not found.');
      }
    } catch {
      setSponsorError('Unable to verify sponsor code right now.');
    }
  }

  useEffect(() => {
    if (refFromUrl) {
      setSponsorCode(refFromUrl);
      lookupSponsor(refFromUrl);
    }
  }, [refFromUrl]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Enter your full name to register.');
      return;
    }
    if (!extractTenDigitIndianMobile(phone)) {
      setError('Enter a valid 10 digit Indian mobile number.');
      return;
    }
    if (!sponsorCode.trim()) {
      setError('Sponsor referral code is required.');
      return;
    }
    if (!email.trim() || !isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must contain at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          password,
          sponsorCode: sponsorCode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || 'Registration failed. Review your details and retry.');
        return;
      }
      router.push('/dashboard');
    } catch {
      setError('Network error during registration. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card grid" style={{ gap: 'var(--sp-300)' }}>
      <div>
        <div style={{ marginBottom: 'var(--sp-200)' }}>
          <BrandLogo size="lg" />
        </div>
        <div style={{ marginBottom: 'var(--sp-100)' }}>
          <span className="badge badge-inactive caption-3">
            <Clock size={14} weight="regular" aria-hidden="true" />
            Starts INACTIVE until ₹1,000 activation
          </span>
        </div>
        <h1 className="heading-4" style={{ marginBottom: 'var(--sp-75)' }}>
          Join Mana Clubs as a Member
        </h1>
        <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
          Become a member today and fulfill your dreams — receive your permanent Member ID, activate
          your wallet, and start growing your rewards.
        </p>
      </div>

      {sponsorInfo && (
        <div className="alert alert-success body-6" role="status">
          <CheckCircle size={18} weight="regular" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <span>
            Verified sponsor: <strong>{sponsorInfo.name}</strong> (
            <span className="mono">{sponsorInfo.referralCode}</span>) • {sponsorInfo.accountStatus}
            {isSponsorLocked ? ' • Locked by referral link' : ''}
          </span>
        </div>
      )}

      {sponsorError && (
        <div className="alert alert-warn body-6" role="alert">
          <WarningCircle size={18} weight="regular" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <span>{sponsorError}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-error body-6" role="alert">
          <WarningCircle size={18} weight="regular" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid" style={{ gap: 'var(--sp-200)' }} noValidate>
        <div>
          <label htmlFor="reg-sponsor" className="field-label title-4">
            Sponsor referral code {isSponsorLocked ? '(locked)' : '*'}
          </label>
          <div style={{ display: 'flex', gap: 'var(--sp-75)', flexWrap: 'wrap' }}>
            <input
              id="reg-sponsor"
              className="input mono"
              style={{ flex: 1, minWidth: 200 }}
              placeholder="Enter sponsor referral code"
              required
              value={sponsorCode}
              readOnly={isSponsorLocked}
              onChange={(e) => setSponsorCode(e.target.value.toUpperCase())}
            />
            {!isSponsorLocked && (
              <button
                type="button"
                className="btn btn-secondary btn-sm button-sm"
                onClick={() => lookupSponsor(sponsorCode)}
              >
                Verify
              </button>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="reg-name" className="field-label title-4">
            Full name
          </label>
          <input
            id="reg-name"
            className="input"
            placeholder="Your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="reg-phone" className="field-label title-4">
            Mobile number
          </label>
          <input
            id="reg-phone"
            className="input mono"
            placeholder="9876543210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="reg-email" className="field-label title-4">
            Email address
          </label>
          <input
            id="reg-email"
            type="email"
            className="input"
            placeholder="partner@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="reg-password" className="field-label title-4">
            Password (minimum 6 characters)
          </label>
          <input
            id="reg-password"
            type="password"
            className="input"
            placeholder="Create a secure password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary button-md" disabled={loading}>
          {loading ? 'Creating account...' : 'Create account and continue'}
          <ArrowRight size={18} weight="regular" aria-hidden="true" />
        </button>
      </form>

      <div className="divider-line" />

      <p className="caption-1" style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>
        Already registered?{' '}
        <Link href="/login" style={{ color: 'var(--accent)' }}>
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="page-shell">
      <Navbar />
      <main
        id="main-content"
        className="container"
        style={{ maxWidth: 500, paddingTop: 'var(--sp-900)', paddingBottom: 'var(--sp-700)' }}
      >
        <Suspense
          fallback={
            <div className="card grid" style={{ gap: 'var(--sp-200)' }}>
              <div className="skeleton-block" style={{ height: 28, width: '60%' }} />
              <div className="skeleton-block" style={{ height: 44, width: '100%' }} />
              <div className="skeleton-block" style={{ height: 44, width: '100%' }} />
            </div>
          }
        >
          <RegisterFormContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
