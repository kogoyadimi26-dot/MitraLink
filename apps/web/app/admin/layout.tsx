import Link from 'next/link';
import './admin.css';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="ad-shell">
      <header className="topbar">
        <div className="row-gap">
          <Link href="/admin" className="brand">
            <span className="brand-mark" aria-hidden>M</span>
            MitraLink
          </Link>
          <span className="ad-badge-admin">Admin</span>
        </div>
        <nav className="nav" aria-label="Menu admin">
          <Link href="/admin/kpi">Laporan</Link>
          <Link href="/admin/approvals">Persetujuan</Link>
          <Link href="/admin/orders">Pesanan</Link>
          <Link href="/admin/invoices">Faktur</Link>
          <Link href="/admin/audit">Audit</Link>
          <Link href="/">Beranda</Link>
        </nav>
      </header>
      {children}
    </div>
  );
}
