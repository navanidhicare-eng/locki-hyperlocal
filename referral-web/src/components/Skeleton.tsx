export function DashboardSkeleton() {
  return (
    <div className="container" style={{ paddingTop: 'var(--sp-900)', paddingBottom: 'var(--sp-700)' }}>
      <div className="grid grid-4" style={{ marginBottom: 'var(--sp-300)' }}>
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="card-compact grid" style={{ gap: 'var(--sp-100)' }}>
            <div className="skeleton-block" style={{ height: 16, width: '50%' }} />
            <div className="skeleton-block" style={{ height: 32, width: '75%' }} />
            <div className="skeleton-block" style={{ height: 14, width: '60%' }} />
          </div>
        ))}
      </div>
      <div className="card grid" style={{ gap: 'var(--sp-200)' }}>
        <div className="skeleton-block" style={{ height: 24, width: '35%' }} />
        <div className="skeleton-block" style={{ height: 64, width: '100%' }} />
        <div className="skeleton-block" style={{ height: 64, width: '100%' }} />
        <div className="skeleton-block" style={{ height: 64, width: '100%' }} />
      </div>
    </div>
  );
}
