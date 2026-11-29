'use client';

import { useEffect, useState } from 'react';
import RoleGate from '@/components/RoleGate';
import { getSupabase } from '@/lib/supabase';
import { jakartaDate } from '@/lib/ui';

type KpiRow = { metric: string; value: number | null; target: number | null; unit: string };

const LABELS: Record<string, string> = {
  distributors_approved: 'Distributor disetujui',
  buyers_ordering: 'Pembeli yang memesan',
  orders_per_week: 'Pesanan per minggu',
  orders_confirmed: 'Pesanan dikonfirmasi',
  on_time_confirmation_pct: 'Konfirmasi tepat waktu (%)',
  dispute_rate_pct: 'Tingkat sengketa (%)',
  invoices_paid_on_time_pct: 'Faktur dibayar tepat waktu (%)',
};

export default function KpiPage() {
  return (
    <RoleGate role="admin">
      <Kpi />
    </RoleGate>
  );
}

function Kpi() {
  const [from, setFrom] = useState(jakartaDate(-6));
  const [to, setTo] = useState(jakartaDate(0));
  const [rows, setRows] = useState<KpiRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    const supabase = getSupabase();
    if (!supabase) return;
    setLoading(true);
    const { data, error: rpcError } = await supabase.rpc('kpi_report', { p_from: from, p_to: to });
    if (rpcError) {
      setError(rpcError.message);
      setRows(null);
    } else {
      setError(null);
      setRows((data as KpiRow[]) ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    // Loads once for the default period; the button reloads for the chosen one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="stack-lg">
      <header className="page-head">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="page-title">Laporan KPI</h1>
          <p className="muted">Angka utama dibanding target untuk periode yang dipilih.</p>
        </div>
      </header>

      <div className="ad-card">
        <div className="ad-toolbar">
          <label className="field">
            <span className="field-label">Dari</span>
            <input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">Sampai</span>
            <input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <button className="btn btn-primary" onClick={load} disabled={loading}>
            {loading ? 'Memuat...' : 'Tampilkan'}
          </button>
        </div>
      </div>

      {error ? <div className="alert alert-err">{error}</div> : null}

      {rows ? (
        <div className="ad-kpi-grid">
          {rows.map((r) => {
            const hasBar = r.value !== null && r.target !== null && r.target > 0;
            const pct = hasBar ? Math.min(100, ((r.value ?? 0) / (r.target ?? 1)) * 100) : 0;
            return (
              <div key={r.metric} className="ad-kpi">
                <span className="ad-kpi-label">{LABELS[r.metric] ?? r.metric}</span>
                <span className="ad-kpi-value">
                  {r.value ?? '—'}
                  {r.unit && r.unit !== '%' && r.value !== null ? <small className="muted"> {r.unit}</small> : null}
                </span>
                {hasBar ? (
                  <>
                    <div className="ad-bar" role="meter" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
                      <span style={{ width: `${pct}%` }} />
                    </div>
                    <span className="muted">Target {r.target}{r.unit === '%' ? '%' : ''}</span>
                  </>
                ) : (
                  <span className="muted">Target {r.target ?? '—'}</span>
                )}
              </div>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
