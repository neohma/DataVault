'use client';
// src/app/(app)/profile/page.tsx
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import Topbar from '@/components/Topbar';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

export default function ProfilePage() {
  const router = useRouter();
  const { user, setUser } = useAppStore();

  const [name, setName] = useState(user?.name ?? '');
  const [role, setRole] = useState(user?.role ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newPass2, setNewPass2] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  async function save() {
    setError(''); setSuccess('');
    if (!name.trim()) { setError('Name cannot be empty.'); return; }
    if (newPass || oldPass || newPass2) {
      if (newPass.length < 6) { setError('New password must be at least 6 characters.'); return; }
      if (newPass !== newPass2) { setError('New passwords do not match.'); return; }
    }
    setSaving(true);
    try {
      const updated = await authApi.updateProfile({
        name, role, email,
        ...(newPass ? { currentPassword: oldPass, newPassword: newPass } : {}),
      });
      setUser(updated);
      setOldPass(''); setNewPass(''); setNewPass2('');
      setSuccess('Profile updated successfully.');
      toast('Profile updated successfully.', 'success');
    } catch (e: unknown) {
      setError((e as Error).message ?? 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  const initial = (user?.name ?? 'S').charAt(0).toUpperCase();

  return (
    <>
      <Topbar title="Profile Settings" subtitle="Update your account information" />

      <div className="flex-1 overflow-y-auto p-5">
        <div style={{ maxWidth: '480px' }}>
          {/* Avatar row */}
          <div className="card flex items-center gap-4 mb-4" style={{ padding: '16px 18px' }}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl font-bold text-white flex-shrink-0" style={{ background: '#DC2626' }}>{initial}</div>
            <div>
              <div className="text-base font-bold" style={{ color: 'var(--t1)' }}>{user?.name}</div>
              <div className="text-xs" style={{ color: 'var(--t3)' }}>{user?.role}</div>
            </div>
          </div>

          {error && <div className="text-xs mb-3 p-2.5 rounded-lg" style={{ background: 'rgba(220,38,38,.08)', color: '#DC2626', border: '1px solid rgba(220,38,38,.2)' }}>{error}</div>}
          {success && <div className="text-xs mb-3 p-2.5 rounded-lg" style={{ background: 'rgba(16,185,129,.08)', color: '#6EE7B7', border: '1px solid rgba(16,185,129,.2)' }}>{success}</div>}

          {/* Account info */}
          <div className="card mb-4">
            <div className="text-xs font-bold mb-4" style={{ color: 'var(--t1)' }}>Account Information</div>
            <label className="block text-[10px] font-bold uppercase tracking-wide mb-1" style={{ color: 'var(--t2)' }}>Full Name</label>
            <input className="input-base mb-3" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            <label className="block text-[10px] font-bold uppercase tracking-wide mb-1" style={{ color: 'var(--t2)' }}>Role / Title</label>
            <input className="input-base mb-3" type="text" value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Data Analyst" />
            <label className="block text-[10px] font-bold uppercase tracking-wide mb-1" style={{ color: 'var(--t2)' }}>Email</label>
            <input className="input-base" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" />
          </div>

          {/* Change password */}
          <div className="card mb-5">
            <div className="text-xs font-bold mb-4" style={{ color: 'var(--t1)' }}>Change Password</div>
            <label className="block text-[10px] font-bold uppercase tracking-wide mb-1" style={{ color: 'var(--t2)' }}>Current password</label>
            <div className="pass-wrap mb-3">
              <input className="input-base" type={showOld ? 'text' : 'password'} value={oldPass} onChange={(e) => setOldPass(e.target.value)} placeholder="••••••••" />
              <button className="pass-eye" type="button" onClick={() => setShowOld(!showOld)} tabIndex={-1}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  {showOld ? <><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></> : <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>}
                </svg>
              </button>
            </div>
            <label className="block text-[10px] font-bold uppercase tracking-wide mb-1" style={{ color: 'var(--t2)' }}>New password</label>
            <div className="pass-wrap mb-3">
              <input className="input-base" type={showNew ? 'text' : 'password'} value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="Min. 6 characters" />
              <button className="pass-eye" type="button" onClick={() => setShowNew(!showNew)} tabIndex={-1}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  {showNew ? <><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></> : <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>}
                </svg>
              </button>
            </div>
            <label className="block text-[10px] font-bold uppercase tracking-wide mb-1" style={{ color: 'var(--t2)' }}>Confirm new password</label>
            <input className="input-base" type="password" value={newPass2} onChange={(e) => setNewPass2(e.target.value)} placeholder="Repeat new password" />
          </div>

          <div className="flex gap-2">
            <Button variant="primary" size="md" onClick={save} loading={saving}>Save changes</Button>
            <Button variant="secondary" size="md" onClick={() => router.push('/dashboard')}>Cancel</Button>
          </div>
        </div>
      </div>
    </>
  );
}
