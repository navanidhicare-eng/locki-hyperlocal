import Link from 'next/link';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';

export default function TermsPage() {
  return (
    <div className="page-shell">
      <Navbar />
      <main
        id="main-content"
        className="container"
        style={{ paddingTop: 'var(--sp-900)', paddingBottom: 'var(--sp-700)', maxWidth: 760 }}
      >
        <div className="card grid" style={{ gap: 'var(--sp-200)' }}>
          <Link href="/" className="btn btn-secondary btn-sm button-sm" style={{ width: 'fit-content' }}>
            <ArrowLeft size={16} weight="regular" aria-hidden="true" />
            Back to overview
          </Link>
          <h1 className="heading-3">Terms of service</h1>
          <p className="body-3" style={{ color: 'var(--text-secondary)' }}>
            Account activation requires redeeming a valid single use ₹1,000 activation code.
            Business listings remain pending until activation completes, after which they are
            published automatically to the Loki mobile application.
          </p>
          <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
            Peer to peer wallet transfers are permitted between any valid, non suspended members
            using their referral code, with self transfers blocked and every transfer recorded in
            an atomic ledger. Milestone bonus schedules unlock once per user and level and disburse
            up to twelve monthly installments.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
