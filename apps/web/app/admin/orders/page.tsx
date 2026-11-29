'use client';

import { useEffect, useState } from 'react';
import RoleGate from '@/components/RoleGate';
import { getSupabase } from '@/lib/supabase';
import { newClientId, rupiah } from '@/lib/ui';

type OrderRow = { id: string; code: string; state: string; subtotal: number; created_at: string };
type Notice = { ok: boolean; text: string };

const STATES = ['Placed', 'AwaitingPayment', 'Paid', 'Shipped', 'Confirmed', 'Disputed', 'Cancelled', 'Declined'];

const TONE: Record<string, string> = {
  Placed: 'pill-info',
  AwaitingPayment: 'pill-warn',
  Paid: 'pill-ok',
  Shipped: 'pill-info',
  Confirmed: 'pill-ok',
  Disputed: 'pill-danger',
  Cancelled: 'pill-danger',
  Declined: 'pill-danger',
};

export default function OrdersPage() {
  return (
    <RoleGate role="admin">
      <AdminOrders />
    </RoleGate>
  );
}

function AdminOrders() {
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [stateFilter, setStateFilter] = useState('');
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<Notice | null>(null);

  async function load() {
    const supabase = getSupabase();
    if (!supabase) return;
    let q = supabase.from('orders').select('id, code, state, subtotal, created_at').order('created_at', { ascending: false }).limit(100);
    if (stateFilter) q = q.eq('state', stateFilter);
    const { data, error } = await q;
    if (error) setNotice({ ok: false, text: error.message });
    else setRows((data as OrderRow[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stateFilter]);

  async function cancel(id: string) {
    const supabase = getSupabase();
    if (!supabase) return;
    const { error } = await supabase.rpc('transition_order', {
      p_order_id: id, p_to: 'Cancelled', p_client_id: newClientId(), p_reference: null, p_note: reasons[id] ?? '',
    });
    setNotice(error ? { ok: false, text: error.message } : { ok: true, text: 'Pesanan dibatalkan.' });
    load();
  }

  async function reversePayment(id: string) {
    const supabase = getSupabase();
    if (!supabase) return;
    const { error } = await supabase.rpc('admin_reverse_payment', { p_order_id: id, p_reason: reasons[id] ?? '' });
    setNotice(error ? { ok: false, text: error.message } : { ok: true, text: 'Pembayaran dibatalkan. Pesanan kembali menunggu pembayaran.' });
    load();
  }

  return (
    <section className="stack-lg">
      <header className="page-head">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="page-title">Pesanan</h1>
          <p className="muted">{loading ? 'Memuat...' : `${rows.length} pesanan ditampilkan`}</p>
        </div>
      </header>

      <div className="ad-chips" role="group" aria-label="Filter status">
        <button className={`ad-chip ${stateFilter === '' ? 'on' : ''}`} onClick={() => setStateFilter('')}>
          Semua
        </button>
        {STATES.map((s) => (
          <button key={s} className={`ad-chip ${stateFilter === s ? 'on' : ''}`} onClick={() => setStateFilter(s)}>
            {s}
          </button>
        ))}
      </div>

      {notice ? <div className={`alert ${notice.ok ? 'alert-ok' : 'alert-err'}`}>{notice.text}</div> : null}

      {!loading && rows.length === 0 ? (
        <div className="empty">
          <h3>Belum ada pesanan</h3>
          <p className="muted">Pesanan dengan status ini akan muncul di sini.</p>
        </div>
      ) : (
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Status</th>
                <th className="ad-num">Total</th>
                <th>Tindakan</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => {
                const actionable = o.state === 'AwaitingPayment' || o.state === 'Paid';
                return (
                  <tr key={o.id}>
                    <td className="ad-code">{o.code}</td>
                    <td>
                      <span className={`pill ${TONE[o.state] ?? ''}`}>{o.state}</span>
                    </td>
                    <td className="ad-num">{rupiah(o.subtotal)}</td>
                    <td>
                      {actionable ? (
                        <div className="ad-actions">
                          <input
                            className="input"
                            placeholder="Alasan"
                            value={reasons[o.id] ?? ''}
                            onChange={(e) => setReasons({ ...reasons, [o.id]: e.target.value })}
                          />
                          {o.state === 'AwaitingPayment' ? (
                            <button className="btn btn-ghost btn-sm" onClick={() => cancel(o.id)}>
                              Batalkan
                            </button>
                          ) : (
                            <button className="btn btn-ghost btn-sm" onClick={() => reversePayment(o.id)}>
                              Batalkan pembayaran
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
