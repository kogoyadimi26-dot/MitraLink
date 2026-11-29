'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { getSupabase } from '@/lib/supabase';
import { rupiah } from '@/lib/ui';
import './storefront.css';

type Item = {
  id: string;
  name: string;
  unit: string;
  price: number;
  categoryId: string;
  categoryName: string;
  distributor: string;
  demo: boolean;
};
type Town = 'J' | 'W';
type Sort = 'default' | 'low' | 'high';

const TOWNS: { code: Town; name: string }[] = [
  { code: 'J', name: 'Jayapura' },
  { code: 'W', name: 'Wamena' },
];

const CATEGORY_COLOURS: Record<string, string> = {
  sembako: '#2c6b4f',
  minuman: '#3d5a80',
  kebersihan: '#7a4e7e',
  'alat-tulis': '#9b5d3e',
  snack: '#8a5a2b',
  construction: '#6b5a3e',
  health: '#3d6a7a',
  clothing: '#6a4f8a',
  agri: '#5a7a2c',
};

// Sample products shown only when the catalogue is not available (not signed in, or Supabase not set up).
const DEMO: Item[] = [
  { id: 'd1', name: 'Beras premium 5 kg', unit: 'karung', price: 78000, categoryId: 'sembako', categoryName: 'Sembako', distributor: 'CV Sumber Pangan Jaya', demo: true },
  { id: 'd2', name: 'Minyak goreng 2 L', unit: 'dus', price: 152000, categoryId: 'sembako', categoryName: 'Sembako', distributor: 'CV Sumber Pangan Jaya', demo: true },
  { id: 'd3', name: 'Gula pasir 1 kg', unit: 'dus', price: 186000, categoryId: 'sembako', categoryName: 'Sembako', distributor: 'UD Mandiri Papua', demo: true },
  { id: 'd4', name: 'Air mineral 600 ml', unit: 'dus', price: 62000, categoryId: 'minuman', categoryName: 'Minuman', distributor: 'UD Mandiri Papua', demo: true },
  { id: 'd5', name: 'Teh celup (isi 25)', unit: 'pak', price: 14500, categoryId: 'minuman', categoryName: 'Minuman', distributor: 'CV Sumber Pangan Jaya', demo: true },
  { id: 'd6', name: 'Kopi sachet (isi 10)', unit: 'pak', price: 12000, categoryId: 'minuman', categoryName: 'Minuman', distributor: 'UD Mandiri Papua', demo: true },
  { id: 'd7', name: 'Sabun cuci piring 800 ml', unit: 'botol', price: 16500, categoryId: 'kebersihan', categoryName: 'Kebersihan', distributor: 'CV Sumber Pangan Jaya', demo: true },
  { id: 'd8', name: 'Deterjen bubuk 1 kg', unit: 'bungkus', price: 21000, categoryId: 'kebersihan', categoryName: 'Kebersihan', distributor: 'UD Mandiri Papua', demo: true },
  { id: 'd9', name: 'Buku tulis 38 lembar', unit: 'pak', price: 35000, categoryId: 'alat-tulis', categoryName: 'Alat tulis', distributor: 'Toko Pelita Ilmu', demo: true },
  { id: 'd10', name: 'Pensil 2B (isi 12)', unit: 'kotak', price: 18000, categoryId: 'alat-tulis', categoryName: 'Alat tulis', distributor: 'Toko Pelita Ilmu', demo: true },
  { id: 'd11', name: 'Biskuit kelapa 300 g', unit: 'dus', price: 96000, categoryId: 'snack', categoryName: 'Snack', distributor: 'UD Mandiri Papua', demo: true },
  { id: 'd12', name: 'Mie instan goreng (isi 40)', unit: 'dus', price: 118000, categoryId: 'snack', categoryName: 'Snack', distributor: 'CV Sumber Pangan Jaya', demo: true },
  { id: 'd13', name: 'Semen Portland 50 kg', unit: 'sak', price: 68000, categoryId: 'construction', categoryName: 'Bahan bangunan', distributor: 'CV Karya Bangun Papua', demo: true },
  { id: 'd14', name: 'Besi beton ulir 10 mm (12 m)', unit: 'batang', price: 98000, categoryId: 'construction', categoryName: 'Bahan bangunan', distributor: 'CV Karya Bangun Papua', demo: true },
  { id: 'd15', name: 'Batu bata press', unit: 'buah', price: 1200, categoryId: 'construction', categoryName: 'Bahan bangunan', distributor: 'UD Mandiri Papua', demo: true },
  { id: 'd16', name: 'Pasir cor (per karung)', unit: 'karung', price: 35000, categoryId: 'construction', categoryName: 'Bahan bangunan', distributor: 'UD Mandiri Papua', demo: true },
  { id: 'd17', name: 'Seng gelombang 0,30 mm (1,8 m)', unit: 'lembar', price: 52000, categoryId: 'construction', categoryName: 'Bahan bangunan', distributor: 'CV Karya Bangun Papua', demo: true },
  { id: 'd18', name: 'Pipa PVC 1/2 inci (4 m)', unit: 'batang', price: 38000, categoryId: 'construction', categoryName: 'Bahan bangunan', distributor: 'CV Karya Bangun Papua', demo: true },
  { id: 'd19', name: 'Cat tembok interior 5 kg', unit: 'kaleng', price: 142000, categoryId: 'construction', categoryName: 'Bahan bangunan', distributor: 'Toko Pelita Ilmu', demo: true },
  { id: 'd20', name: 'Paku 5 cm (1 kg)', unit: 'kg', price: 24000, categoryId: 'construction', categoryName: 'Bahan bangunan', distributor: 'UD Mandiri Papua', demo: true },
  { id: 'd21', name: 'Vitamin C 500 mg (isi 10)', unit: 'strip', price: 9000, categoryId: 'health', categoryName: 'Kesehatan', distributor: 'Toko Pelita Ilmu', demo: true },
  { id: 'd22', name: 'Masker medis (isi 50)', unit: 'dus', price: 45000, categoryId: 'health', categoryName: 'Kesehatan', distributor: 'UD Mandiri Papua', demo: true },
  { id: 'd23', name: 'Kaos oblong katun', unit: 'lusin', price: 135000, categoryId: 'clothing', categoryName: 'Pakaian', distributor: 'Toko Pelita Ilmu', demo: true },
  { id: 'd24', name: 'Sepatu boots karet', unit: 'pasang', price: 85000, categoryId: 'clothing', categoryName: 'Pakaian', distributor: 'UD Mandiri Papua', demo: true },
  { id: 'd25', name: 'Bibit jagung hibrida 1 kg', unit: 'kg', price: 110000, categoryId: 'agri', categoryName: 'Pertanian', distributor: 'CV Sumber Pangan Jaya', demo: true },
  { id: 'd26', name: 'Pupuk NPK 50 kg', unit: 'karung', price: 265000, categoryId: 'agri', categoryName: 'Pertanian', distributor: 'CV Sumber Pangan Jaya', demo: true },
];

type HeroSlide = {
  eyebrow: string;
  title: string;
  text: string;
  cta: string;
  href: string;
  tone: 'green' | 'amber' | 'slate';
  action?: () => void;
};

/** Hero messages built from the products on screen, so they describe what is actually for sale. */
function buildHeroSlides(items: Item[], townName: string, live: boolean, onCheapest: () => void): HeroSlide[] {
  const tag = live ? '' : ' (contoh)';
  if (items.length === 0) {
    return [
      {
        eyebrow: `Kota ${townName}`,
        title: 'Belum ada produk tersedia',
        text: 'Distributor di kota ini belum menampilkan produk. Coba lagi nanti.',
        cta: 'Lihat produk',
        href: '#produk',
        tone: 'green',
      },
    ];
  }
  const distributors = new Set(items.map((i) => i.distributor)).size;
  const cheapest = items.reduce((a, b) => (b.price < a.price ? b : a));
  const counts = new Map<string, { name: string; n: number }>();
  for (const i of items) {
    const c = counts.get(i.categoryId);
    counts.set(i.categoryId, { name: i.categoryName, n: (c?.n ?? 0) + 1 });
  }
  const top = Array.from(counts.values()).reduce((a, b) => (b.n > a.n ? b : a));
  return [
    {
      eyebrow: `Kota ${townName}${tag}`,
      title: `${items.length} produk siap dipesan`,
      text: `Dari ${distributors} distributor. Bayar langsung ke distributor, tanpa biaya untuk pembeli.`,
      cta: 'Lihat produk',
      href: '#produk',
      tone: 'green',
    },
    {
      eyebrow: `Harga terendah${tag}`,
      title: `${cheapest.name} mulai ${rupiah(cheapest.price)}`,
      text: `Per ${cheapest.unit} dari ${cheapest.distributor}.`,
      cta: 'Lihat harga terendah',
      href: '#produk',
      tone: 'amber',
      action: onCheapest,
    },
    {
      eyebrow: `Kategori terbanyak${tag}`,
      title: `${top.name}: ${top.n} produk`,
      text: 'Pilih kategori dari menu Kategori untuk melihat semuanya.',
      cta: 'Pilih kategori',
      href: '#produk',
      tone: 'slate',
    },
  ];
}

export default function Home() {
  const [items, setItems] = useState<Item[]>(DEMO);
  const [live, setLive] = useState(false);
  const [town, setTown] = useState<Town>('J');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<Sort>('default');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [bump, setBump] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const townName = TOWNS.find((t) => t.code === town)?.name ?? '';
  const heroSlides = useMemo(
    () =>
      buildHeroSlides(items, townName, live, () => {
        setSort('low');
        setCategory('all');
      }),
    [items, townName, live],
  );

  // Load the real catalogue for signed-in users. Other visitors keep the sample products.
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let cancelled = false;
    (async () => {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) return;
      const { data, error } = await supabase.rpc('browse_catalogue', { p_town_code: town, p_category_id: null });
      if (cancelled || error || !data) return;
      type Row = {
        product_id: string;
        product_name: string;
        unit: string;
        price: number;
        category_id: string;
        category_name: string;
        distributor_name: string;
        available: boolean;
      };
      setItems(
        (data as Row[])
          .filter((r) => r.available)
          .map((r) => ({
            id: r.product_id,
            name: r.product_name,
            unit: r.unit,
            price: r.price,
            categoryId: r.category_id,
            categoryName: r.category_name,
            distributor: r.distributor_name,
            demo: false,
          })),
      );
      setLive(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [town]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const i of items) map.set(i.categoryId, i.categoryName);
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [items]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = items.filter(
      (i) =>
        (category === 'all' || i.categoryId === category) &&
        (q === '' || i.name.toLowerCase().includes(q) || i.distributor.toLowerCase().includes(q)),
    );
    if (sort === 'low') list = [...list].sort((a, b) => a.price - b.price);
    if (sort === 'high') list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [items, query, category, sort]);

  const cartCount = Object.values(cart).reduce((sum, n) => sum + n, 0);
  const cartLines = items.filter((i) => (cart[i.id] ?? 0) > 0).map((i) => ({ item: i, qty: cart[i.id] ?? 0 }));
  const cartTotal = cartLines.reduce((sum, l) => sum + l.item.price * l.qty, 0);

  function addToCart(item: Item) {
    setCart((c) => ({ ...c, [item.id]: (c[item.id] ?? 0) + 1 }));
    setToast(`${item.name} ditambahkan ke keranjang`);
    setBump(true);
    setTimeout(() => setBump(false), 350);
  }

  function changeQty(id: string, delta: number) {
    setCart((c) => {
      const next = Math.max(0, (c[id] ?? 0) + delta);
      const copy = { ...c };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  }

  return (
    <div className="sf-root">
      <header className="sf-top">
        <div className="sf-top-inner">
          <Link href="/" className="sf-logo">
            Mitra<span>Link</span>
          </Link>
          <form className="sf-search" role="search" onSubmit={(e) => e.preventDefault()}>
            <select
              aria-label="Kategori"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">Semua kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="search"
              placeholder="Cari produk atau distributor"
              aria-label="Cari produk atau distributor"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit" aria-label="Cari">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </button>
          </form>
          <nav className="sf-acct" aria-label="Akun">
            <Link href="/masuk">Masuk</Link>
            <Link href="/distributor">Distributor</Link>
            <Link href="/admin">Admin</Link>
            <button className="sf-cart" onClick={() => setCartOpen(true)} aria-label={`Keranjang, ${cartCount} item`}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 8H6" />
                <circle cx="9" cy="20" r="1.4" />
                <circle cx="17" cy="20" r="1.4" />
              </svg>
              <span className={`sf-cart-count ${bump ? 'bump' : ''}`}>{cartCount}</span>
            </button>
          </nav>
        </div>
      </header>

      <div className="sf-sub">
        <div className="sf-sub-inner">
          <button className={category === 'all' ? 'on' : ''} onClick={() => setCategory('all')}>
            Semua produk
          </button>
          <div className="sf-menu">
            <button
              className={`sf-menu-btn ${category !== 'all' ? 'on' : ''}`}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => setMenuOpen((o) => !o)}
            >
              Kategori {menuOpen ? '▴' : '▾'}
            </button>
            {menuOpen ? (
              <div className="sf-menu-panel" role="menu">
                <button
                  role="menuitem"
                  className={category === 'all' ? 'on' : ''}
                  onClick={() => {
                    setCategory('all');
                    setMenuOpen(false);
                  }}
                >
                  Semua kategori
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    role="menuitem"
                    className={category === c.id ? 'on' : ''}
                    onClick={() => {
                      setCategory(c.id);
                      setMenuOpen(false);
                    }}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <span className="sf-sep" aria-hidden />
          {TOWNS.map((t) => (
            <button key={t.code} className={town === t.code ? 'on' : ''} onClick={() => setTown(t.code)}>
              Kota {t.name}
            </button>
          ))}
        </div>
      </div>

      <Hero slides={heroSlides} />

      <section className="sf-section" id="produk">
        <div className="sf-section-head">
          <h2>{category === 'all' ? 'Produk pilihan' : categories.find((c) => c.id === category)?.name}</h2>
          <span className="sf-meta">{shown.length} produk</span>
        </div>

        <div className="sf-tools">
          <label className="sf-dropdown">
            <span>Kategori</span>
            <select aria-label="Pilih kategori produk" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">Semua kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="sf-tools-right">
            {live ? <span className="sf-meta">Katalog kota {TOWNS.find((t) => t.code === town)?.name}</span> : null}
            <select aria-label="Urutkan" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="default">Urutkan: Rekomendasi</option>
              <option value="low">Harga terendah</option>
              <option value="high">Harga tertinggi</option>
            </select>
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="sf-empty">
            <strong>Tidak ada produk yang cocok</strong>
            <span className="sf-meta">Coba kata kunci lain atau pilih kategori yang berbeda.</span>
          </div>
        ) : (
          <div className="sf-grid">
            {shown.map((item) => {
              const qty = cart[item.id] ?? 0;
              return (
                <article key={item.id} className="sf-card">
                  <div className="sf-thumb" style={{ background: CATEGORY_COLOURS[item.categoryId] ?? '#2c6b4f' }} aria-hidden>
                    {item.name.charAt(0)}
                  </div>
                  <div className="sf-card-body">
                    <p className="sf-dist">{item.distributor}</p>
                    <h3>{item.name}</h3>
                    <p className="sf-unit">per {item.unit}</p>
                    <div className="sf-price-row">
                      <span className="sf-price">{rupiah(item.price)}</span>
                      {item.demo ? <span className="sf-tag">contoh</span> : null}
                    </div>
                    <button
                      className={`sf-add ${qty > 0 ? 'in' : ''}`}
                      onClick={() => addToCart(item)}
                      aria-label={`Tambah ${item.name} ke keranjang`}
                    >
                      {qty > 0 ? `Di keranjang (${qty}) · tambah` : 'Tambah ke keranjang'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <footer className="sf-footer">
        <strong>MitraLink</strong>
        <p className="sf-meta">Pembeli tidak membayar biaya aplikasi. Pembayaran dilakukan langsung ke distributor.</p>
        <div className="sf-footer-links">
          <Link href="/masuk">Masuk</Link>
          <Link href="/distributor/products">Produk distributor</Link>
          <Link href="/admin">Admin</Link>
        </div>
      </footer>

      {cartOpen ? (
        <CartDrawer
          lines={cartLines}
          total={cartTotal}
          onClose={() => setCartOpen(false)}
          onChange={changeQty}
        />
      ) : null}

      {toast ? (
        <div className="sf-toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

function Hero({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  useEffect(() => {
    if (paused || count < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), 5000);
    return () => clearInterval(t);
  }, [paused, count]);

  const fallback: HeroSlide = { eyebrow: 'MitraLink', title: 'Selamat datang', text: '', cta: 'Lihat produk', href: '#produk', tone: 'green' };
  const current = slides[index % count] ?? slides[0] ?? fallback;
  return (
    <section
      className={`sf-hero sf-tone-${current.tone}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Sorotan produk"
    >
      <div className="sf-hero-copy" key={`${index}-${current.title}`}>
        <p className="sf-eyebrow">{current.eyebrow}</p>
        <h1>{current.title}</h1>
        <p>{current.text}</p>
        <a href={current.href} onClick={current.action} className="sf-btn-cta">
          {current.cta}
        </a>
      </div>
      {count > 1 ? (
        <>
          <button className="sf-arrow left" aria-label="Sebelumnya" onClick={() => setIndex((i) => (i - 1 + count) % count)}>
            ‹
          </button>
          <button className="sf-arrow right" aria-label="Berikutnya" onClick={() => setIndex((i) => (i + 1) % count)}>
            ›
          </button>
          <div className="sf-dots">
            {slides.map((_, i) => (
              <button key={i} className={i === index % count ? 'on' : ''} aria-label={`Slide ${i + 1}`} onClick={() => setIndex(i)} />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}

function CartDrawer({
  lines,
  total,
  onClose,
  onChange,
}: {
  lines: { item: Item; qty: number }[];
  total: number;
  onClose: () => void;
  onChange: (id: string, delta: number) => void;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <>
      <div className="sf-scrim" onClick={onClose} aria-hidden />
      <aside className="sf-drawer" role="dialog" aria-modal="true" aria-label="Keranjang">
        <div className="sf-drawer-head">
          <h2>Keranjang</h2>
          <button className="sf-link" onClick={onClose} aria-label="Tutup" style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer' }}>
            ×
          </button>
        </div>
        <div className="sf-drawer-body">
          {lines.length === 0 ? (
            <p className="sf-meta" style={{ padding: '24px 0' }}>
              Keranjang masih kosong. Tambahkan produk dari daftar.
            </p>
          ) : (
            lines.map((l) => (
              <div key={l.item.id} className="sf-line">
                <div>
                  <strong>{l.item.name}</strong>
                  <div className="muted">
                    {l.item.distributor} · {rupiah(l.item.price)} per {l.item.unit}
                  </div>
                </div>
                <div className="sf-qty">
                  <button onClick={() => onChange(l.item.id, -1)} aria-label="Kurangi">
                    −
                  </button>
                  <span>{l.qty}</span>
                  <button onClick={() => onChange(l.item.id, 1)} aria-label="Tambah">
                    +
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="sf-drawer-foot">
          <div className="sf-total">
            <span>Total</span>
            <span>{rupiah(total)}</span>
          </div>
          <p className="sf-meta">Pesanan dibuat lewat akun pembeli di aplikasi MitraLink. Pembayaran langsung ke distributor.</p>
          <Link href="/masuk" className="sf-btn-cta">
            Masuk untuk memesan
          </Link>
        </div>
      </aside>
    </>
  );
}
