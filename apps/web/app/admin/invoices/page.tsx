'use client';

import { useEffect, useMemo, useState } from 'react';
import RoleGate from '@/components/RoleGate';
import { getSupabase } from '@/lib/supabase';
import { jakartaDate, rupiah } from '@/lib/ui';

type Invoice = {
  id: string;
  number: string;
  distributor_id: string;
  total_commission: number;
  due_date: string;
  status: string;
  bank_reference: string | null;
};
type Notice = { ok: boolean; text: string };

export default function InvoicesPage() {
  return (
    <RoleGate role="admin">
      <AdminInvoices />
    </RoleGate>
  );
}

function AdminInvoices() {
  const [rows, setRows] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [overdue, setOverdue] = useState<number>(0);
  const [start, setStart] = useState(jakartaDate(-7));
  const [end, setEnd] = useState(jakartaDate(-1));
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<Notice | null>(null);

  async function load() {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data, error } = await supabase
      .from('invoices')
      .select('id, number, distributor_id, total_commission, due_date, status, bank_reference')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) setNotice({ ok: false, text: error.message });
    else setRows((data as Invoice[]) ?? []);

    const { data: od } = await supabase.rpc('overdue_invoices', { p_as_of: null });
    setOverdue(Array.isArray(od) ? od.length : 0);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const unpaid = useMemo(() => rows.filter((r) => r.status === 'unpaid'), [rows]);
  const unpaidTotal = useMemo(() => unpaid.reduce((sum, r) => sum + r.total_commission, 0), [unpaid]);

  async function generate() {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data, error } = await supabase.rpc('generate_weekly_invoices', { p_period_start: start, p_period_end: end });
    setNotice(error ? { ok: false, text: error.message } : { ok: true, text: `Faktur dibuat: ${data ?? 0}` });
    load();
  }

  async function markPaid(id: string) {
    const supabase = getSupabase();
    if (!supabase) return;
    const { error } = await supabase.rpc('mark_invoice_paid', { p_invoice_id: id, p_bank_reference: refs[id] ?? '' });
    setNotice(error ? { ok: false, text: error.message } : { ok: true, text: 'Faktur ditandai dibayar.' });
    load();
  }

  return (
    <section className="stack-lg">
      <header className="page-head">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="page-title">Faktur komisi</h1>
          <p className="muted">Komisi yang ditagih ke distributor, per periode.</p>
        </div>
      </header>

      <div className="ad-summary">
        <div className="stat">
          <span className="stat-value">{unpaid.length}</span>
          <span className="stat-label">Belum dibayar</span>
        </div>
        <div className="stat">
          <span className="stat-value">{rupiah(unpaidTotal)}</span>
          <span className="stat-label">Total belum dibayar</span>
        </div>
        <div className={`stat ${overdue > 0 ? 'stat-warn' : ''}`}>
          <span className="stat-value">{overdue}</span>
          <span className="stat-label">Lewat jatuh tempo</span>
        </div>
      </div>

      <div className="ad-card">
        <div className="ad-card-title">Buat faktur untuk pesanan yang dikonfirmasi</div>
        <div className="ad-toolbar">
          <label className="field">
            <span className="field-label">Dari</span>
            <input type="date" className="input" value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">Sampai</span>
            <input type="date" className="input" value={end} onChange={(e) => setEnd(e.target.value)} />
          </label>
          <button className="btn btn-primary" onClick={generate}>
            Buat faktur
          </button>
        </div>
      </div>

      {notice ? <div className={`alert ${notice.ok ? 'alert-ok' : 'alert-err'}`}>{notice.text}</div> : null}

      {!loading && rows.length === 0 ? (
        <div className="empty">
          <h3>Belum ada faktur</h3>
          <p className="muted">Pilih periode di atas lalu buat faktur mingguan.</p>
        </div>
      ) : (
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>Nomor</th>
                <th className="ad-num">Komisi</th>
                <th>Jatuh tempo</th>
                <th>Status</th>
                <th>Tindakan</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((i) => (
                <tr key={i.id}>
                  <td className="ad-code">{i.number}</td>
                  <td className="ad-num">{rupiah(i.total_commission)}</td>
                  <td>{i.due_date}</td>
                  <td>
                    {i.status === 'paid' ? (
                      <span className="pill pill-ok">Dibayar{i.bank_reference ? ` · ${i.bank_reference}` : ''}</span>
                    ) : (
                      <span className="pill pill-warn">Belum dibayar</span>
                    )}
                  </td>
                  <td>
                    {i.status === 'unpaid' ? (
                      <div className="ad-actions">
                        <input
                          className="input"
                          placeholder="Referensi mutasi"
                          value={refs[i.id] ?? ''}
                          onChange={(e) => setRefs({ ...refs, [i.id]: e.target.value })}
                        />
                        <button className="btn btn-ghost btn-sm" onClick={() => markPaid(i.id)}>
                          Tandai dibayar
                        </button>
                      </div>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
