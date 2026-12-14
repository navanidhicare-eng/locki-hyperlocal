import Link from 'next/link';

export function Footer() {
  return (
    <footer
      style={{
        marginTop: 'auto',
        paddingTop: 'var(--sp-500)',
        paddingBottom: 'var(--sp-500)',
      }}
    >
      <div className="container">
        <div className="divider-line" style={{ marginBottom: 'var(--sp-300)' }} />
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 'var(--sp-200)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-100)' }}>
            <span className="brand-mark" aria-hidden="true">
              L
            </span>
            <div>
              <div className="body-4">Loki Partner Network</div>
              <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
                Shared database portal for the Loki Customer App
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 'var(--sp-200)', flexWrap: 'wrap' }}>
            <Link href="/register" className="caption-1" style={{ color: 'var(--text-secondary)' }}>
              Register
            </Link>
            <Link href="/login" className="caption-1" style={{ color: 'var(--text-secondary)' }}>
              Sign in
            </Link>
            <Link href="/privacy" className="caption-1" style={{ color: 'var(--text-secondary)' }}>
              Privacy policy
            </Link>
            <Link href="/terms" className="caption-1" style={{ color: 'var(--text-secondary)' }}>
              Terms of service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
