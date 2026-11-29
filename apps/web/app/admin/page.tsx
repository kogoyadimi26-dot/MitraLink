import Link from 'next/link';

const TILES = [
  { href: '/admin/kpi', letter: 'K', title: 'Laporan KPI', text: 'Angka utama dibanding target, per periode.' },
  { href: '/admin/approvals', letter: 'P', title: 'Persetujuan distributor', text: 'Setujui atau tolak distributor yang mendaftar.' },
  { href: '/admin/orders', letter: 'O', title: 'Pesanan', text: 'Pantau status pesanan dan batalkan bila perlu.' },
  { href: '/admin/invoices', letter: 'F', title: 'Faktur komisi', text: 'Buat faktur mingguan dan tandai yang sudah dibayar.' },
  { href: '/admin/audit', letter: 'A', title: 'Catatan audit', text: 'Riwayat tindakan, bisa disaring per jenis dan ID.' },
];

export default function AdminHome() {
  return (
    <section className="stack-lg">
      <header className="page-head">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="page-title">Ringkasan</h1>
          <p className="muted">Pilih bagian yang ingin kamu kelola.</p>
        </div>
      </header>
      <div className="ad-tiles">
        {TILES.map((t) => (
          <Link key={t.href} href={t.href} className="ad-tile">
            <span className="ad-tile-icon" aria-hidden>{t.letter}</span>
            <h3>{t.title}</h3>
            <p>{t.text}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
