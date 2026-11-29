'use client';

import { useEffect, useState } from 'react';
import RoleGate from '@/components/RoleGate';
import { getSupabase } from '@/lib/supabase';

type Pending = { id: string; business_name: string; created_at: string };
type Notice = { ok: boolean; text: string };

export default function ApprovalsPage() {
  return (
    <RoleGate role="admin">
      <Approvals />
    </RoleGate>
  );
}

function Approvals() {
  const [rows, setRows] = useState<Pending[]>([]);
  const [loading, setLoading] = useState(true);
  const [terms, setTerms] = useState('v1');
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data, error } = await supabase
      .from('distributors')
      .select('id, business_name, created_at')
      .eq('approval_status', 'pending')
      .order('created_at', { ascending: true });
    if (error) setNotice({ ok: false, text: error.message });
    else setRows((data as Pending[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function approve(id: string) {
    const supabase = getSupabase();
    if (!supabase) return;
    setBusyId(id);
    const { error } = await supabase.rpc('approve_distributor', { p_distributor_id: id, p_commission_terms_version: terms });
    setNotice(error ? { ok: false, text: error.message } : { ok: true, text: 'Distributor disetujui.' });
    setBusyId(null);
    load();
  }

  async function reject(id: string) {
    const supabase = getSupabase();
    if (!supabase) return;
    setBusyId(id);
    const { error } = await supabase.rpc('reject_distributor', { p_distributor_id: id, p_reason: reasons[id] ?? '' });
    setNotice(error ? { ok: false, text: error.message } : { ok: true, text: 'Distributor ditolak.' });
    setBusyId(null);
    load();
  }

  return (
    <section className="stack-lg">
      <header className="page-head">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="page-title">Persetujuan distributor</h1>
          <p className="muted">
            {loading ? 'Memuat...' : `${rows.length} distributor menunggu persetujuan`}
          </p>
        </div>
      </header>

      <div className="ad-card">
        <label className="field" style={{ maxWidth: 320 }}>
          <span className="field-label">Versi ketentuan komisi</span>
          <input className="input" value={terms} onChange={(e) => setTerms(e.target.value)} />
        </label>
      </div>

      {notice ? <div className={`alert ${notice.ok ? 'alert-ok' : 'alert-err'}`}>{notice.text}</div> : null}

      {!loading && rows.length === 0 ? (
        <div className="empty">
          <h3>Tidak ada yang menunggu</h3>
          <p className="muted">Pendaftaran distributor baru akan muncul di sini.</p>
        </div>
      ) : null}

      <div className="grid-products">
        {rows.map((d) => (
          <article key={d.id} className="ad-approval">
            <div className="ad-approval-head">
              <div>
                <h3>{d.business_name}</h3>
                <p className="muted">Mendaftar {new Date(d.created_at).toLocaleDateString('id-ID')}</p>
              </div>
              <span className="pill pill-warn">Menunggu</span>
            </div>
            <button className="btn btn-primary" onClick={() => approve(d.id)} disabled={busyId === d.id}>
              Setujui
            </button>
            <div className="row-gap">
              <input
                className="input"
                placeholder="Alasan penolakan"
                value={reasons[d.id] ?? ''}
                onChange={(e) => setReasons({ ...reasons, [d.id]: e.target.value })}
                style={{ flex: '1 1 160px' }}
              />
              <button className="btn btn-ghost" onClick={() => reject(d.id)} disabled={busyId === d.id}>
                Tolak
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
