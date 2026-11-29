'use client';

import { useEffect, useState } from 'react';
import RoleGate from '@/components/RoleGate';
import { getSupabase } from '@/lib/supabase';

type AuditRow = { id: number; created_at: string; actor_role: string; action: string; entity: string; entity_id: string };

export default function AuditPage() {
  return (
    <RoleGate role="admin">
      <Audit />
    </RoleGate>
  );
}

function Audit() {
  const [entity, setEntity] = useState('');
  const [entityId, setEntityId] = useState('');
  const [action, setAction] = useState('');
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function search() {
    const supabase = getSupabase();
    if (!supabase) return;
    setLoading(true);
    const { data, error: rpcError } = await supabase.rpc('admin_search_audit', {
      p_entity: entity || null,
      p_entity_id: entityId || null,
      p_action: action || null,
      p_from: null,
      p_to: null,
      p_limit: 100,
    });
    if (rpcError) {
      setError(rpcError.message);
      setRows([]);
    } else {
      setError(null);
      setRows((data as AuditRow[]) ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    search();
    // Shows the latest entries on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="stack-lg">
      <header className="page-head">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="page-title">Catatan audit</h1>
          <p className="muted">{loading ? 'Memuat...' : `${rows.length} catatan ditampilkan (terbaru dahulu)`}</p>
        </div>
      </header>

      <form
        className="ad-card"
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
      >
        <div className="ad-toolbar">
          <label className="field">
            <span className="field-label">Jenis</span>
            <input className="input" placeholder="order, invoice, distributor..." value={entity} onChange={(e) => setEntity(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ID data</span>
            <input className="input" placeholder="ID" value={entityId} onChange={(e) => setEntityId(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">Tindakan</span>
            <input className="input" placeholder="Tindakan" value={action} onChange={(e) => setAction(e.target.value)} />
          </label>
          <button className="btn btn-primary" type="submit">
            Cari
          </button>
        </div>
      </form>

      {error ? <div className="alert alert-err">{error}</div> : null}

      {!loading && rows.length === 0 && !error ? (
        <div className="empty">
          <h3>Tidak ada catatan</h3>
          <p className="muted">Coba ubah filter pencarian.</p>
        </div>
      ) : (
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Oleh</th>
                <th>Tindakan</th>
                <th>Jenis</th>
                <th>ID</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{new Date(r.created_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}</td>
                  <td>
                    <span className="pill pill-info">{r.actor_role}</span>
                  </td>
                  <td>{r.action}</td>
                  <td>{r.entity}</td>
                  <td className="ad-code">{r.entity_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
