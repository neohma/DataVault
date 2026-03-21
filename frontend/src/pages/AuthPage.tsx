import { useState } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import type { AuthResponse } from '../types';
import { AxiosError } from 'axios';

export default function AuthPage() {
  const { login } = useAuth();
  const [view, setView] = useState<'signin' | 'forgot'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [siError, setSiError] = useState('');
  const [siLoading, setSiLoading] = useState(false);
  const [fpEmail, setFpEmail] = useState('');
  const [fpError, setFpError] = useState('');
  const [fpStep, setFpStep] = useState<'email'|'code'|'done'>('email');
  const [fpCode, setFpCode] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newPass2, setNewPass2] = useState('');
  const [fpCodeErr, setFpCodeErr] = useState('');
  const [fpPassErr, setFpPassErr] = useState('');

  const inputCls = "w-full px-3 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 text-sm text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:border-red-500 transition-colors";

  const handleSignIn = async () => {
    setSiError(''); setSiLoading(true);
    try {
      const res = await api.post<AuthResponse>('/auth/signin', { email, password });
      login(res.data.token, res.data.user);
    } catch (e) {
      const err = e as AxiosError<{ error: string }>;
      setSiError(err.response?.data?.error || 'Sign in failed');
    } finally { setSiLoading(false); }
  };

  const handleSendCode = async () => {
    setFpError('');
    try {
      const res = await api.post<{ code: string }>('/auth/forgot-password', { email: fpEmail });
      setResetCode(res.data.code); setDemoCode(res.data.code); setFpStep('code');
    } catch (e) {
      const err = e as AxiosError<{ error: string }>;
      setFpError(err.response?.data?.error || 'Email not found');
    }
  };

  const handleConfirmReset = async () => {
    setFpCodeErr(''); setFpPassErr('');
    if (fpCode !== resetCode) { setFpCodeErr('Incorrect code.'); return; }
    if (newPass.length < 6) { setFpPassErr('Min 6 characters.'); return; }
    if (newPass !== newPass2) { setFpPassErr('Passwords do not match.'); return; }
    try {
      await api.post('/auth/reset-password', { email: fpEmail, newPassword: newPass });
      setFpStep('done');
    } catch { setFpPassErr('Reset failed. Try again.'); }
  };

  const Logo = () => (
    <div className="flex items-center gap-3 mb-7">
      <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center text-white text-sm font-bold flex-shrink-0">D</div>
      <div><div className="text-base font-bold text-gray-900 dark:text-gray-100">DataVault</div><div className="text-[10px] text-gray-400">PRU Life UK</div></div>
    </div>
  );

  if (view === 'forgot') return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-9 w-96 max-w-full shadow-lg">
        <Logo />
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">Reset password</h2>
        <p className="text-xs text-gray-400 mb-5">Enter your email and we'll send a reset code</p>
        {fpStep === 'email' && (<>
          <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5 block">Email address</label>
          <input value={fpEmail} onChange={e=>setFpEmail(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleSendCode()} placeholder="you@prulifeuk.com" className={inputCls+' mb-2'} />
          {fpError && <p className="text-red-500 text-xs mb-2">{fpError}</p>}
          <button onClick={handleSendCode} className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg mt-1">Send reset code</button>
        </>)}
        {fpStep === 'code' && (<>
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg px-3 py-2 text-xs text-red-600 dark:text-red-400 font-medium mb-4">Demo code: <strong>{demoCode}</strong></div>
          <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5 block">Reset code</label>
          <input value={fpCode} onChange={e=>setFpCode(e.target.value)} placeholder="6-digit code" maxLength={6} className={inputCls+' mb-2 text-center text-xl font-bold tracking-widest'} />
          {fpCodeErr && <p className="text-red-500 text-xs mb-2">{fpCodeErr}</p>}
          <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5 block">New password</label>
          <input type="password" value={newPass} onChange={e=>setNewPass(e.target.value)} placeholder="Min. 6 characters" className={inputCls+' mb-2'} />
          <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5 block">Confirm new password</label>
          <input type="password" value={newPass2} onChange={e=>setNewPass2(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleConfirmReset()} placeholder="Repeat" className={inputCls+' mb-2'} />
          {fpPassErr && <p className="text-red-500 text-xs mb-2">{fpPassErr}</p>}
          <button onClick={handleConfirmReset} className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg mt-1">Reset password</button>
        </>)}
        {fpStep === 'done' && (<div className="text-center py-4">
          <div className="text-4xl mb-3">✅</div>
          <div className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-1.5">Password reset!</div>
          <div className="text-xs text-gray-400 mb-5">You can now sign in with your new password.</div>
          <button onClick={()=>{setView('signin');setFpStep('email');}} className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg">Back to sign in</button>
        </div>)}
        {fpStep!=='done' && <p className="text-center text-xs text-gray-400 mt-4"><button onClick={()=>setView('signin')} className="text-red-600 font-semibold hover:underline">← Back to sign in</button></p>}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-9 w-96 max-w-full shadow-lg">
        <Logo />
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">Welcome back</h2>
        <p className="text-xs text-gray-400 mb-5">Sign in to your DataVault account</p>
        <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5 block">Email address</label>
        <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@prulifeuk.com" className={inputCls+' mb-3'} />
        <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5 block">Password</label>
        <div className="relative mb-2">
          <input type={showPass?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleSignIn()} placeholder="••••••••" className={inputCls+' pr-10'} />
          <button type="button" onClick={()=>setShowPass(p=>!p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {showPass?<><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/><line x1="1" y1="1" x2="23" y2="23"/></>:<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>}
            </svg>
          </button>
        </div>
        {siError && <p className="text-red-500 text-xs mb-2">{siError}</p>}
        <div className="flex justify-end mb-4"><button onClick={()=>setView('forgot')} className="text-xs text-red-600 font-semibold hover:underline">I seem to have forgotten my password</button></div>
        <button onClick={handleSignIn} disabled={siLoading} className="w-full py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors">
          {siLoading?'Signing in…':'Sign in'}
        </button>
      </div>
    </div>
  );
}
