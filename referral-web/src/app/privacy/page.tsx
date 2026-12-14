import Link from 'next/link';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';

export default function PrivacyPage() {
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
          <h1 className="heading-3">Privacy policy</h1>
          <p className="body-3" style={{ color: 'var(--text-secondary)' }}>
            Loki Partner Network collects your name, mobile number, optional email, sponsor lineage,
            and business listing details solely to authenticate your account, process wallet
            transactions, and display active businesses inside the Loki mobile application.
          </p>
          <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
            Wallet balances and immutable transaction records are stored in the shared Loki MongoDB
            database. Passwords are stored using bcrypt hashes and authentication tokens are issued
            over HTTP only cookies.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
