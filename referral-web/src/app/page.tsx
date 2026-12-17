import Link from 'next/link';
import { ArrowRight, Sparkle } from '@phosphor-icons/react/dist/ssr';
import { BrandLogo } from '@/components/BrandLogo';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { getSessionFromRequest, isSuperAdminRole } from '@/lib/auth';
import { ReferralProfileModel } from '@/lib/models/ReferralProfile';
import { connectMongo } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';

export default async function LandingPage() {
  const session = await getSessionFromRequest();
  let isAuthenticated = false;
  let isAdmin = false;
  let walletBalance: number | undefined;

  if (session) {
    isAuthenticated = true;
    isAdmin = isSuperAdminRole(session.role);
    try {
      await connectMongo();
      const profile = await ReferralProfileModel.findById(session.id)
        .select('walletBalance role')
        .lean();
      if (profile) {
        walletBalance = profile.walletBalance ?? 0;
        isAdmin = isSuperAdminRole(profile.role) || isAdmin;
      }
    } catch {
      // Keep authenticated navbar even if DB read temporarily fails
    }
  }

  return (
    <div className="page-shell">
      <Navbar
        isAuthenticated={isAuthenticated}
        isAdmin={isAdmin}
        walletBalance={walletBalance}
      />

      <main
        id="main-content"
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: 'var(--sp-900)',
          paddingBottom: 'var(--sp-700)',
        }}
      >
        <div className="container" style={{ maxWidth: 640 }}>
          <section
            aria-label="Welcome"
            className="card"
            style={{
              textAlign: 'center',
              padding: 'var(--sp-500) var(--sp-300)',
              borderRadius: 'var(--rad-24)',
              borderColor: 'rgba(0, 229, 255, 0.38)',
              background:
                'radial-gradient(circle at 80% 10%, rgba(0, 229, 255, 0.16), transparent 55%), radial-gradient(circle at 20% 90%, rgba(255, 42, 133, 0.12), transparent 50%), var(--bg-surface)',
              boxShadow: '0 24px 64px rgba(0, 0, 0, 0.55)',
              display: 'grid',
              justifyItems: 'center',
              gap: 'var(--sp-300)',
            }}
          >
            <BrandLogo size="lg" />

            <div
              className="badge badge-neutral caption-3"
              style={{
                borderColor: 'rgba(0, 229, 255, 0.4)',
                backgroundColor: 'rgba(0, 229, 255, 0.1)',
                color: '#7ef3ff',
                padding: '6px 12px',
              }}
            >
              <Sparkle size={14} weight="duotone" aria-hidden="true" />
              <span>MDC (My Dreams Club) • Fulfill Your Dreams</span>
            </div>

            <h1 className="heading-2 hero-heading-gradient" style={{ maxWidth: 500 }}>
              Welcome to MDC
            </h1>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexWrap: 'wrap',
                gap: 'var(--sp-150)',
                width: '100%',
              }}
            >
              {isAuthenticated ? (
                <Link href="/dashboard" className="btn btn-primary button-md">
                  Open Dashboard
                  <ArrowRight size={18} weight="bold" aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link href="/register" className="btn btn-primary button-md">
                    Get Started
                    <ArrowRight size={18} weight="bold" aria-hidden="true" />
                  </Link>
                  <Link href="/login" className="btn btn-secondary button-md">
                    Sign in
                  </Link>
                </>
              )}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
