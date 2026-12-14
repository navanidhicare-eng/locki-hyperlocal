import Link from 'next/link';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';

export default function NotFoundPage() {
  return (
    <div className="page-shell">
      <Navbar />
      <main
        id="main-content"
        className="container"
        style={{
          paddingTop: 'var(--sp-900)',
          paddingBottom: 'var(--sp-700)',
          maxWidth: 560,
        }}
      >
        <div className="card grid" style={{ gap: 'var(--sp-200)' }}>
          <span className="mono caption-3" style={{ color: 'var(--accent)' }}>
            404 PAGE NOT FOUND
          </span>
          <h1 className="heading-4">This page does not exist</h1>
          <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
            The link you followed may be outdated. Return to the partner overview or open your
            dashboard to manage listings and wallet transfers.
          </p>
          <div style={{ display: 'flex', gap: 'var(--sp-100)', flexWrap: 'wrap' }}>
            <Link href="/" className="btn btn-primary button-sm">
              <ArrowLeft size={16} weight="regular" aria-hidden="true" />
              Go to overview
            </Link>
            <Link href="/dashboard" className="btn btn-secondary button-sm">
              Open dashboard
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
