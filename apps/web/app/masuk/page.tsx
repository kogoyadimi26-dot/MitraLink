'use client';

import { useEffect, useState } from 'react';
import { normalizeIndonesianPhone } from '@mitralink/shared';
import { getSupabase } from '@/lib/supabase';
import RegisterDistributor from '@/components/RegisterDistributor';
import './auth.css';

type Notice = { ok: boolean; text: string };

/**
 * Sign-in with a one-time code sent by SMS. The SMS provider must be set up in the Supabase
 * project first (decision D-001). The session is kept in this browser.
 */
export default function MasukPage() {
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phoneInput, setPhoneInput] = useState('');
  const [phone, setPhone] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [signedInAs, setSignedInAs] = useState<string | null>(null);
  // null = not checked yet; false = signed in but no profile (needs registration); true = has a profile.
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(true);

  async function checkProfile(userId: string | null) {
    const supabase = getSupabase();
    if (!supabase || !userId) {
      setHasProfile(null);
      return;
    }
    const { data } = await supabase.from('profiles').select('id').eq('id', userId).maybeSingle();
    setHasProfile(!!data);
  }

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setChecking(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      const uid = data.session?.user.id ?? null;
      setSignedInAs(uid);
      checkProfile(uid);
      setChecking(false);
    });
    // checkProfile reads the database only; it is run once when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function requestCode() {
    const supabase = getSupabase();
    if (!supabase) {
      setNotice({ ok: false, text: 'Konfigurasi Supabase belum diisi (lihat .env.example).' });
      return;
    }
    const normalized = normalizeIndonesianPhone(phoneInput);
    if (!normalized) {
      setNotice({ ok: false, text: 'Nomor HP tidak valid. Contoh: 0812 3456 7890.' });
      return;
    }
    setBusy(true);
    setNotice(null);
    const { error } = await supabase.auth.signInWithOtp({ phone: normalized });
    setBusy(false);
    if (error) {
      setNotice({ ok: false, text: error.message });
      return;
    }
    setPhone(normalized);
    setStep('code');
    setNotice({ ok: true, text: 'Kode sudah dikirim lewat SMS.' });
  }

  async function checkCode() {
    const supabase = getSupabase();
    if (!supabase || !phone) return;
    setBusy(true);
    setNotice(null);
    const { data, error } = await supabase.auth.verifyOtp({ phone, token: code.trim(), type: 'sms' });
    setBusy(false);
    if (error) {
      setNotice({ ok: false, text: 'Kode salah atau sudah kedaluwarsa. Coba lagi.' });
      return;
    }
    const uid = data.session?.user.id ?? null;
    setSignedInAs(uid);
    setNotice({ ok: true, text: 'Anda sudah masuk.' });
    checkProfile(uid);
  }

  async function signOut() {
    const supabase = getSupabase();
    if (supabase) await supabase.auth.signOut();
    setSignedInAs(null);
    setHasProfile(null);
    setStep('phone');
    setCode('');
    setNotice({ ok: true, text: 'Anda sudah keluar.' });
  }

  const steps = (
    <div className="au-steps" aria-label="Langkah masuk">
      <span className={`au-step ${step === 'phone' ? 'on' : 'done'}`}>
        <span className="au-dot">1</span>Nomor HP
      </span>
      <span className="au-line" aria-hidden />
      <span className={`au-step ${step === 'code' ? 'on' : ''}`}>
        <span className="au-dot">2</span>Kode SMS
      </span>
    </div>
  );

  const noticeBox = notice ? <div className={`alert ${notice.ok ? 'alert-ok' : 'alert-err'}`}>{notice.text}</div> : null;

  if (checking) {
    return (
      <div className="au-wrap">
        <div className="au-card">
          <p className="muted" style={{ textAlign: 'center' }}>Memuat...</p>
        </div>
      </div>
    );
  }

  if (signedInAs && hasProfile === false) {
    return (
      <div className="au-wrap" style={{ gap: 16 }}>
        <div className="au-card" style={{ maxWidth: 560 }}>
          <div className="au-head">
            <div className="au-logo" aria-hidden>M</div>
            <h1>Daftar sebagai distributor</h1>
            <p>Akun kamu belum terdaftar. Lengkapi data di bawah. Akun akan ditinjau admin sebelum aktif.</p>
          </div>
        </div>
        <div className="au-register">
          <RegisterDistributor onRegistered={() => checkProfile(signedInAs)} />
        </div>
        <button className="btn btn-ghost" onClick={signOut}>
          Keluar
        </button>
      </div>
    );
  }

  if (signedInAs) {
    return (
      <div className="au-wrap">
        <div className="au-card">
          <div className="au-head">
            <div className="au-logo" aria-hidden>M</div>
            <h1>Anda sudah masuk</h1>
            <p>Pilih bagian yang ingin dibuka.</p>
          </div>
          <div className="au-signed">
            <div className="au-links-grid">
              <a href="/distributor">Distributor</a>
              <a href="/admin">Admin</a>
            </div>
            {noticeBox}
            <button className="btn btn-ghost" onClick={signOut} style={{ width: '100%' }}>
              Keluar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="au-wrap">
      <div className="au-card">
        <div className="au-head">
          <div className="au-logo" aria-hidden>M</div>
          <h1>Masuk ke MitraLink</h1>
          <p>Masuk dengan nomor HP. Kami kirim kode lewat SMS.</p>
        </div>

        {steps}

        {step === 'phone' ? (
          <form
            className="au-actions"
            onSubmit={(e) => {
              e.preventDefault();
              requestCode();
            }}
          >
            <label className="field">
              <span className="field-label">Nomor HP</span>
              <div className="au-phone">
                <span className="au-prefix">+62</span>
                <input
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder="812 3456 7890"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  aria-label="Nomor HP"
                />
              </div>
              <span className="hint">Contoh: 0812 3456 7890</span>
            </label>
            <button type="submit" className="btn btn-primary" disabled={busy || phoneInput.trim() === ''}>
              {busy ? 'Mengirim...' : 'Kirim kode SMS'}
            </button>
          </form>
        ) : (
          <form
            className="au-actions"
            onSubmit={(e) => {
              e.preventDefault();
              checkCode();
            }}
          >
            <label className="field">
              <span className="field-label">Kode dari SMS</span>
              <input
                className="input au-code"
                inputMode="numeric"
                maxLength={6}
                placeholder="------"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                aria-label="Kode dari SMS"
              />
              <span className="hint">Dikirim ke {phone}</span>
            </label>
            <button type="submit" className="btn btn-primary" disabled={busy || code.length < 4}>
              {busy ? 'Memeriksa...' : 'Masuk'}
            </button>
            <div className="au-links">
              <button type="button" className="au-link" onClick={() => setStep('phone')}>
                Ganti nomor
              </button>
              <button type="button" className="au-link" onClick={requestCode} disabled={busy}>
                Kirim ulang kode
              </button>
            </div>
          </form>
        )}

        {noticeBox}
      </div>
    </div>
  );
}
