import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle,
  Key,
  Lightning,
  LockKey,
  ShieldCheck,
  Sparkle,
  Storefront,
  TreeStructure,
  Trophy,
  UserPlus,
  Wallet,
} from '@phosphor-icons/react/dist/ssr';
import { FaqAccordion } from '@/components/FaqAccordion';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { ScrollReveal } from '@/components/ScrollReveal';
import { TaglineReveal } from '@/components/TaglineReveal';
import { getSessionFromRequest, isSuperAdminRole } from '@/lib/auth';
import {
  INSTANT_PAYOUT_BY_LEVEL,
  MILESTONE_LEVELS,
  MILESTONE_RULES,
} from '@/lib/constants';
import { ReferralProfileModel } from '@/lib/models/ReferralProfile';
import { connectMongo } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';

const FAQS = [
  {
    q: 'Permanent ID vs Referral Code?',
    a: 'Use your Referral Code to invite partners, and your Permanent ID (e.g. LKIRAVA42) for wallet transfers and Loki Pro.',
  },
  {
    q: 'Who can generate a ₹1,000 code?',
    a: 'Any active partner with ₹1,000+ wallet balance, or Super Admin for initial bootstrap codes.',
  },
  {
    q: 'How do 12-month milestone bonuses work?',
    a: 'Reach 25x active partners at a level to unlock 12 monthly wallet credits. Higher levels automatically upgrade your active plan.',
  },
  {
    q: 'Who can receive wallet transfers?',
    a: 'Any active or inactive non-suspended partner via their Permanent ID, phone, or email.',
  },
];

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

      <main id="main-content" style={{ paddingTop: 'var(--sp-900)' }}>
        {/* 1. Crisp Above-the-Fold Hero */}
        <section
          aria-label="Hero"
          style={{
            paddingTop: 'var(--sp-400)',
            paddingBottom: 'var(--sp-600)',
            position: 'relative',
          }}
        >
          <div className="container">
            <div className="grid grid-2" style={{ alignItems: 'center', gap: 'var(--sp-500)' }}>
              <div>
                <div
                  className="badge badge-neutral caption-3"
                  style={{
                    marginBottom: 'var(--sp-200)',
                    borderColor: 'rgba(217, 93, 50, 0.45)',
                    backgroundColor: 'rgba(217, 93, 50, 0.12)',
                    color: '#ff9b78',
                    padding: '6px 12px',
                  }}
                >
                  <Sparkle size={14} weight="duotone" aria-hidden="true" />
                  <span>Loki Partner Network</span>
                </div>

                <h1
                  className="heading-1 hero-heading-gradient"
                  style={{ maxWidth: 620, marginBottom: 'var(--sp-200)' }}
                >
                  List once.
                  <br />
                  Earn across five levels.
                </h1>

                <p
                  className="body-2"
                  style={{
                    color: 'var(--text-secondary)',
                    maxWidth: 520,
                    marginBottom: 'var(--sp-300)',
                  }}
                >
                  Activate with a single ₹1,000 code for instant 5-level payouts and 12-month
                  recurring wallet bonuses.
                </p>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 'var(--sp-150)',
                    marginBottom: 'var(--sp-350)',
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

                {/* Minimal 3-Metric Strip (stays 3-up on mobile) */}
                <div className="compact-grid-3" style={{ gap: 8 }}>
                  <div
                    className="card-inner"
                    style={{
                      padding: '10px 12px',
                      background: 'rgba(255,255,255,0.03)',
                    }}
                  >
                    <div className="mono body-4" style={{ fontWeight: 700 }}>
                      ₹1,000
                    </div>
                    <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                      Activation
                    </div>
                  </div>
                  <div
                    className="card-inner"
                    style={{
                      padding: '10px 12px',
                      background: 'rgba(52, 211, 153, 0.05)',
                      borderColor: 'rgba(52, 211, 153, 0.2)',
                    }}
                  >
                    <div className="mono body-4" style={{ fontWeight: 700, color: 'var(--success)' }}>
                      ₹310
                    </div>
                    <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                      5-Lvl Instant
                    </div>
                  </div>
                  <div
                    className="card-inner"
                    style={{
                      padding: '10px 12px',
                      background: 'rgba(217, 93, 50, 0.06)',
                      borderColor: 'rgba(217, 93, 50, 0.22)',
                    }}
                  >
                    <div className="mono body-4" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                      ₹50k/mo
                    </div>
                    <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                      Top Bonus
                    </div>
                  </div>
                </div>
              </div>

              {/* Premium Glowing Portal Snapshot */}
              <div
                className="card"
                style={{
                  borderRadius: 'var(--rad-16)',
                  padding: 'var(--sp-200)',
                  borderColor: 'rgba(217, 93, 50, 0.4)',
                  background:
                    'radial-gradient(circle at 90% 10%, rgba(217, 93, 50, 0.22), transparent 52%), radial-gradient(circle at 10% 90%, rgba(52, 211, 153, 0.1), transparent 48%), var(--bg-card)',
                  boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 'var(--sp-150)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Lightning size={16} weight="duotone" color="#d95d32" aria-hidden="true" />
                    <span className="title-4">Partner Wallet Preview</span>
                  </div>
                  <span className="badge badge-active caption-3">
                    <CheckCircle size={13} weight="bold" aria-hidden="true" />
                    ACTIVE
                  </span>
                </div>

                <div className="grid" style={{ gap: 'var(--sp-100)' }}>
                  {/* 5-Level Flow */}
                  <div className="card-inner grid" style={{ gap: 8, padding: '12px' }}>
                    <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                      INSTANT UPLINE REWARDS
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {MILESTONE_LEVELS.map((lvl) => (
                        <div
                          key={lvl}
                          style={{
                            padding: '4px 8px',
                            borderRadius: 'var(--rad-8)',
                            backgroundColor: 'rgba(52, 211, 153, 0.1)',
                            border: '1px solid rgba(52, 211, 153, 0.28)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <span className="caption-5" style={{ color: 'var(--text-secondary)' }}>
                            L{lvl}
                          </span>
                          <span className="mono caption-3" style={{ color: 'var(--success)' }}>
                            +₹{INSTANT_PAYOUT_BY_LEVEL[lvl]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dual Identity (stays 2-up on mobile) */}
                  <div className="compact-grid-2" style={{ gap: 8 }}>
                    <div className="card-inner" style={{ padding: '10px 12px' }}>
                      <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                        UNIQUE ID
                      </div>
                      <div className="mono body-6" style={{ marginTop: 2, color: 'var(--accent)', fontWeight: 700 }}>
                        LKIRAVA42
                      </div>
                    </div>
                    <div className="card-inner" style={{ padding: '10px 12px' }}>
                      <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                        REFERRAL CODE
                      </div>
                      <div className="mono body-6" style={{ marginTop: 2, fontWeight: 700 }}>
                        RAVA8X2K
                      </div>
                    </div>
                  </div>

                  {/* Milestone Bar */}
                  <div className="card-inner" style={{ padding: '10px 12px' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                      }}
                    >
                      <span className="caption-3" style={{ color: 'var(--text-secondary)' }}>
                        Level 1 • ₹1,000/mo × 12
                      </span>
                      <span className="mono caption-3" style={{ color: 'var(--accent)' }}>
                        72%
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: '72%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Compact 2x2 Mobile / 4-col Desktop Highlights */}
        <ScrollReveal>
          <section
            aria-label="Platform highlights"
            style={{ paddingTop: 'var(--sp-200)', paddingBottom: 'var(--sp-300)' }}
          >
            <div className="container">
              <div className="highlights-grid">
                <article className="card grid" style={{ gap: 8, padding: '14px' }}>
                  <div className="icon-badge icon-badge-accent" style={{ width: 38, height: 38 }}>
                    <Storefront size={19} weight="duotone" aria-hidden="true" />
                  </div>
                  <h2 className="title-4">Live Catalog</h2>
                  <p className="caption-5" style={{ color: 'var(--text-secondary)' }}>
                    Auto-syncs to Loki app.
                  </p>
                </article>

                <article className="card grid" style={{ gap: 8, padding: '14px' }}>
                  <div className="icon-badge icon-badge-success" style={{ width: 38, height: 38 }}>
                    <Wallet size={19} weight="duotone" aria-hidden="true" />
                  </div>
                  <h2 className="title-4">L1–L5 Instant</h2>
                  <p className="caption-5" style={{ color: 'var(--text-secondary)' }}>
                    ₹200 to ₹10 live credits.
                  </p>
                </article>

                <article className="card grid" style={{ gap: 8, padding: '14px' }}>
                  <div className="icon-badge icon-badge-warning" style={{ width: 38, height: 38 }}>
                    <Trophy size={19} weight="duotone" aria-hidden="true" />
                  </div>
                  <h2 className="title-4">12-Mo Bonus</h2>
                  <p className="caption-5" style={{ color: 'var(--text-secondary)' }}>
                    Up to ₹50,000/mo tiers.
                  </p>
                </article>

                <article className="card grid" style={{ gap: 8, padding: '14px' }}>
                  <div className="icon-badge icon-badge-neutral" style={{ width: 38, height: 38 }}>
                    <LockKey size={19} weight="duotone" aria-hidden="true" />
                  </div>
                  <h2 className="title-4">P2P Wallet</h2>
                  <p className="caption-5" style={{ color: 'var(--text-secondary)' }}>
                    Send via Unique ID.
                  </p>
                </article>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* 3. Tagline Reveal */}
        <TaglineReveal
          lines={[
            'One ₹1,000 activation',
            'Twelve months of rewards',
          ]}
        />

        {/* 4. Compact 3-Step Flow */}
        <ScrollReveal>
          <section
            aria-label="How it works"
            style={{ paddingTop: 'var(--sp-400)', paddingBottom: 'var(--sp-400)' }}
          >
            <div className="container">
              <div style={{ marginBottom: 'var(--sp-250)' }}>
                <h2 className="heading-4">Three steps to start</h2>
              </div>

              <div className="grid grid-3" style={{ gap: 10 }}>
                <div
                  className="card"
                  style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px' }}
                >
                  <div className="icon-badge icon-badge-accent" style={{ width: 40, height: 40, flexShrink: 0 }}>
                    <UserPlus size={20} weight="duotone" aria-hidden="true" />
                  </div>
                  <div className="grid" style={{ gap: 2 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="mono caption-5" style={{ color: 'var(--accent)' }}>01</span>
                      <h3 className="title-4">Register</h3>
                    </div>
                    <p className="caption-5" style={{ color: 'var(--text-secondary)' }}>
                      Join with a sponsor link &amp; get your Unique ID.
                    </p>
                  </div>
                </div>

                <div
                  className="card"
                  style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px' }}
                >
                  <div className="icon-badge icon-badge-warning" style={{ width: 40, height: 40, flexShrink: 0 }}>
                    <Key size={20} weight="duotone" aria-hidden="true" />
                  </div>
                  <div className="grid" style={{ gap: 2 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="mono caption-5" style={{ color: 'var(--warning)' }}>02</span>
                      <h3 className="title-4">Activate</h3>
                    </div>
                    <p className="caption-5" style={{ color: 'var(--text-secondary)' }}>
                      Redeem a single-use ₹1,000 activation code.
                    </p>
                  </div>
                </div>

                <div
                  className="card"
                  style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px' }}
                >
                  <div className="icon-badge icon-badge-success" style={{ width: 40, height: 40, flexShrink: 0 }}>
                    <TreeStructure size={20} weight="duotone" aria-hidden="true" />
                  </div>
                  <div className="grid" style={{ gap: 2 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="mono caption-5" style={{ color: 'var(--success)' }}>03</span>
                      <h3 className="title-4">Earn &amp; Scale</h3>
                    </div>
                    <p className="caption-5" style={{ color: 'var(--text-secondary)' }}>
                      Invite partners &amp; unlock 12-month bonuses.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* 5. Compensation & Milestone Schedule */}
        <ScrollReveal>
          <section
            id="payouts"
            aria-label="Compensation structure"
            style={{ paddingTop: 'var(--sp-400)', paddingBottom: 'var(--sp-400)' }}
          >
            <div className="container">
              <div style={{ marginBottom: 'var(--sp-250)' }}>
                <h2 className="heading-4">Payout &amp; milestone structure</h2>
              </div>

              <div className="grid grid-2" style={{ gap: 'var(--sp-200)' }}>
                <div className="card">
                  <h3 className="title-2" style={{ marginBottom: 'var(--sp-150)' }}>
                    Instant activation payouts
                  </h3>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th className="caption-3">Level</th>
                          <th className="caption-3">Position</th>
                          <th className="caption-3">Credit</th>
                        </tr>
                      </thead>
                      <tbody>
                        {MILESTONE_LEVELS.map((lvl) => (
                          <tr key={lvl}>
                            <td className="body-6">L{lvl}</td>
                            <td className="caption-2" style={{ color: 'var(--text-secondary)' }}>
                              {lvl === 1 ? 'Direct sponsor' : `Level ${lvl} upline`}
                            </td>
                            <td className="mono body-4" style={{ color: 'var(--success)' }}>
                              +₹{INSTANT_PAYOUT_BY_LEVEL[lvl]}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card">
                  <h3 className="title-2" style={{ marginBottom: 'var(--sp-150)' }}>
                    12-month milestone bonuses
                  </h3>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th className="caption-3">Level</th>
                          <th className="caption-3">Monthly × 12</th>
                        </tr>
                      </thead>
                      <tbody>
                        {MILESTONE_LEVELS.map((lvl) => {
                          const rule = MILESTONE_RULES[lvl];
                          return (
                            <tr key={lvl}>
                              <td className="body-6">Level {lvl}</td>
                              <td className="mono body-4" style={{ color: 'var(--accent)' }}>
                                ₹{rule.monthlyAmount.toLocaleString('en-IN')}/mo
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* 6. Compact Single-Open FAQ + Sleek Final CTA */}
        <ScrollReveal>
          <section
            id="faq"
            aria-label="Frequently asked questions"
            style={{ paddingTop: 'var(--sp-400)', paddingBottom: 'var(--sp-600)' }}
          >
            <div className="container">
              <div style={{ marginBottom: 'var(--sp-200)' }}>
                <h2 className="heading-4">Quick answers</h2>
              </div>

              <FaqAccordion items={FAQS} />

              <div
                className="card"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 'var(--sp-200)',
                  borderColor: 'rgba(217, 93, 50, 0.35)',
                  background:
                    'radial-gradient(circle at left center, rgba(217, 93, 50, 0.14), transparent 55%), var(--bg-card)',
                }}
              >
                <div className="grid" style={{ gap: 6 }}>
                  <div
                    className="caption-2"
                    style={{
                      color: 'var(--success)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <ShieldCheck size={16} weight="duotone" aria-hidden="true" />
                    <span>Zero balance drift ledger</span>
                  </div>
                  <h2 className="heading-5">Ready to join the Loki partner tree?</h2>
                </div>

                <Link
                  href={isAuthenticated ? '/dashboard' : '/register'}
                  className="btn btn-primary button-md"
                >
                  {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
                  <ArrowRight size={18} weight="bold" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>
        </ScrollReveal>
      </main>

      <Footer />
    </div>
  );
}
