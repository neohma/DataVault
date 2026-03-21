'use client';
// src/app/auth/page.tsx — Sign In + Forgot Password
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { authApi } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

type Screen = 'signin' | 'forgot-email' | 'forgot-code' | 'forgot-done';

export default function AuthPage() {
  const router = useRouter();
  const { setUser, setToken } = useAppStore();

  const [screen, setScreen] = useState<Screen>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(false);
  const [storageOk, setStorageOk] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Forgot password state
  const [fpEmail, setFpEmail] = useState('');
  const [fpCode, setFpCode] = useState('');
  const [fpNewPass, setFpNewPass] = useState('');
  const [fpConfirm, setFpConfirm] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [fpError, setFpError] = useState('');
  const [fpCodeHint, setFpCodeHint] = useState('');

  const passRef = useRef<HTMLInputElement>(null);

  // Check localStorage and pre-fill remembered email
  useEffect(() => {
    try {
      localStorage.setItem('_dv_test', '1');
      localStorage.removeItem('_dv_test');
      setStorageOk(true);
      const saved = localStorage.getItem('dv_remembered_email');
      if (saved) {
        setEmail(saved);
        setRemember(true);
        setTimeout(() => passRef.current?.focus(), 100);
      }
    } catch { /* storage unavailable */ }

    // Redirect if already logged in
    const token = typeof window !== 'undefined' ? localStorage.getItem('dv_token') : null;
    if (token) router.replace('/dashboard');
  }, [router]);

  async function handleSignIn() {
    setError('');
    if (!email || !password) { setError('Please enter email and password'); return; }
    setLoading(true);
    try {
      const data = await authApi.login(email, password);
      setToken(data.token);
      setUser(data.user);
      if (storageOk && remember) {
        localStorage.setItem('dv_remembered_email', email);
      } else if (storageOk) {
        localStorage.removeItem('dv_remembered_email');
      }
      router.replace('/dashboard');
    } catch (e: unknown) {
      setError((e as Error).message ?? 'Sign in failed');
    } finally {
      setLoading(false);
    }
  }

  function sendCode() {
    setFpError('');
    if (!fpEmail) { setFpError('Enter your email address'); return; }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setResetCode(code);
    setFpCodeHint(`Demo: your reset code is ${code} (in production this is emailed to ${fpEmail})`);
    setScreen('forgot-code');
  }

  async function confirmReset() {
    setFpError('');
    if (fpCode !== resetCode) { setFpError('Incorrect code. Try again.'); return; }
    if (fpNewPass.length < 6) { setFpError('Password must be at least 6 characters.'); return; }
    if (fpNewPass !== fpConfirm) { setFpError('Passwords do not match.'); return; }
    try {
      await authApi.resetPassword(fpEmail, fpNewPass);
      setScreen('forgot-done');
    } catch (e: unknown) {
      setFpError((e as Error).message ?? 'Reset failed');
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
      <div className="card w-full max-w-sm shadow-xl" style={{ padding: '32px 28px' }}>

        {/* Logo */}
        <div className="flex items-center gap-2 mb-7">
          <div className="w-8 h-8 flex-shrink-0">
            <Image src="/logo.png" alt="DataVault" width={32} height={32} className="object-contain" />
          </div>
          <div>
            <div className="text-sm font-bold" style={{ color: 'var(--t1)', lineHeight: 1.2 }}>DataVault</div>
            <div className="text-xs" style={{ color: 'var(--t3)' }}>PRU Life UK</div>
          </div>
        </div>

        {/* ── SIGN IN ── */}
        {screen === 'signin' && (
          <>
            <div className="text-lg font-bold mb-1" style={{ color: 'var(--t1)' }}>Welcome back</div>
            <div className="text-xs mb-5" style={{ color: 'var(--t3)' }}>Sign in to your DataVault account</div>

            <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: 'var(--t2)' }}>Email address</label>
            <input
              className="input-base mb-3"
              type="email"
              placeholder="you@prulifeuk.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: 'var(--t2)' }}>Password</label>
            <div className="pass-wrap mb-1">
              <input
                ref={passRef}
                className={`input-base${error ? ' error' : ''}`}
                type={showPass ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSignIn()}
              />
              <button className="pass-eye" type="button" onClick={() => setShowPass(!showPass)} tabIndex={-1}>
                {showPass ? (
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/>
                    <line x1="1" y1="1" x2="23" y2="23"/>
                  </svg>
                ) : (
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                  </svg>
                )}
              </button>
            </div>
            {error && <div className="text-xs mb-2" style={{ color: 'var(--red)' }}>{error}</div>}

            <div className="flex items-center justify-between mb-4">
              {storageOk && (
                <label className="flex items-center gap-1.5 text-xs cursor-pointer" style={{ color: 'var(--t3)' }}>
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                  Remember me
                </label>
              )}
              <button
                className="text-xs font-semibold ml-auto"
                style={{ color: 'var(--red)', background: 'none', border: 'none', cursor: 'pointer' }}
                onClick={() => { setScreen('forgot-email'); setFpEmail(''); setFpError(''); }}
              >
                I seem to have forgotten my password
              </button>
            </div>

            <button className="btn-primary w-full" onClick={handleSignIn} disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </>
        )}

        {/* ── FORGOT — ENTER EMAIL ── */}
        {screen === 'forgot-email' && (
          <>
            <div className="text-lg font-bold mb-1" style={{ color: 'var(--t1)' }}>Reset password</div>
            <div className="text-xs mb-5" style={{ color: 'var(--t3)' }}>Enter your email to receive a reset code</div>
            <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: 'var(--t2)' }}>Email address</label>
            <input
              className="input-base mb-3"
              type="email"
              placeholder="you@prulifeuk.com"
              value={fpEmail}
              onChange={(e) => setFpEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendCode()}
            />
            {fpError && <div className="text-xs mb-2" style={{ color: 'var(--red)' }}>{fpError}</div>}
            <button className="btn-primary w-full mb-3" onClick={sendCode}>Send reset code</button>
            <button className="btn-secondary w-full" onClick={() => setScreen('signin')}>← Back to sign in</button>
          </>
        )}

        {/* ── FORGOT — ENTER CODE + NEW PASSWORD ── */}
        {screen === 'forgot-code' && (
          <>
            <div className="text-lg font-bold mb-1" style={{ color: 'var(--t1)' }}>Enter reset code</div>
            {fpCodeHint && (
              <div className="text-xs mb-4 p-2.5 rounded-lg" style={{ background: 'rgba(220,38,38,.08)', border: '1px solid rgba(220,38,38,.2)', color: 'var(--red)' }}>
                {fpCodeHint}
              </div>
            )}
            <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: 'var(--t2)' }}>Reset code</label>
            <input className="input-base mb-3 text-center text-xl font-bold tracking-widest" type="text" maxLength={6} value={fpCode} onChange={(e) => setFpCode(e.target.value)} placeholder="000000" />
            <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: 'var(--t2)' }}>New password</label>
            <input className="input-base mb-3" type="password" placeholder="Min. 6 characters" value={fpNewPass} onChange={(e) => setFpNewPass(e.target.value)} />
            <label className="block text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: 'var(--t2)' }}>Confirm new password</label>
            <input className="input-base mb-3" type="password" placeholder="Repeat" value={fpConfirm} onChange={(e) => setFpConfirm(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && confirmReset()} />
            {fpError && <div className="text-xs mb-2" style={{ color: 'var(--red)' }}>{fpError}</div>}
            <button className="btn-primary w-full mb-3" onClick={confirmReset}>Reset password</button>
            <button className="btn-secondary w-full" onClick={() => setScreen('signin')}>← Back to sign in</button>
          </>
        )}

        {/* ── FORGOT — SUCCESS ── */}
        {screen === 'forgot-done' && (
          <div className="text-center py-4">
            <div className="text-4xl mb-3">✅</div>
            <div className="text-base font-bold mb-2" style={{ color: 'var(--t1)' }}>Password reset!</div>
            <div className="text-xs mb-5" style={{ color: 'var(--t3)' }}>You can now sign in with your new password.</div>
            <button className="btn-primary w-full" onClick={() => setScreen('signin')}>Back to sign in</button>
          </div>
        )}

      </div>
    </div>
  );
}
