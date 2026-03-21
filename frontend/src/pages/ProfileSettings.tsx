import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import type { User } from '../types';
import { AxiosError } from 'axios';

interface Props { onCancel: () => void; }

function PassField({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="mb-3">
      <label className="text-xs font-semibold text-gray-500 mb-1 block">{label}</label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={value}
          autoComplete="new-password"
          spellCheck={false}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3 py-2.5 pr-10 rounded-lg border border-gray-300 dark:border-gray-600 text-sm text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:border-red-500 transition-colors"
        />
        <button
          type="button"
          tabIndex={-1}
          onMouseDown={e => { e.preventDefault(); setShow(s => !s); }}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {show
              ? <><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></>
              : <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>
            }
          </svg>
        </button>
      </div>
    </div>
  );
}

// Password rules: minimum 8 chars, must have both letters AND numbers
function checkPassword(pass: string) {
  return {
    minLength: pass.length >= 8,
    hasLetter: /[a-zA-Z]/.test(pass),
    hasNumber: /[0-9]/.test(pass),
    get valid() { return this.minLength && this.hasLetter && this.hasNumber; }
  };
}

function Requirement({ met, text }: { met: boolean; text: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${met ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}>
        {met && (
          <svg className="w-2 h-2 text-white" viewBox="0 0 8 8" fill="none">
            <path d="M1.5 4l1.5 1.5 3.5-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </div>
      <span className={`text-[10px] transition-colors ${met ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`}>{text}</span>
    </div>
  );
}

export default function ProfileSettings({ onCancel }: Props) {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [role, setRole] = useState(user?.role || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newPass2, setNewPass2] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) { setName(user.name); setRole(user.role || ''); setEmail(user.email); }
  }, [user]);

  const pwCheck = checkPassword(newPass);
  const isChangingPassword = !!(currentPass || newPass || newPass2);

  const handleSave = async () => {
    setError(''); setSuccess(''); setLoading(true);

    if (!name.trim()) { setError('Full name is required.'); setLoading(false); return; }
    if (!role.trim()) { setError('Role / Title is required.'); setLoading(false); return; }
    if (!email.trim()) { setError('Email is required.'); setLoading(false); return; }

    if (isChangingPassword) {
      if (!currentPass) { setError('Please enter your current password.'); setLoading(false); return; }
      if (!newPass) { setError('Please enter a new password.'); setLoading(false); return; }
      if (!pwCheck.minLength) {
        setError('Password must be at least 8 characters.'); setLoading(false); return;
      }
      if (!pwCheck.hasLetter) {
        setError('Password must contain at least one letter.'); setLoading(false); return;
      }
      if (!pwCheck.hasNumber) {
        setError('Password must contain at least one number.'); setLoading(false); return;
      }
      if (newPass !== newPass2) {
        setError('New passwords do not match.'); setLoading(false); return;
      }
    }

    try {
      const payload: Record<string, string> = { name, role, email };
      if (isChangingPassword && newPass) {
        payload.currentPassword = currentPass;
        payload.newPassword = newPass;
      }
      const res = await api.put<User>('/auth/profile', payload);
      updateUser(res.data);
      setSuccess('Profile updated successfully.');
      setCurrentPass(''); setNewPass(''); setNewPass2('');
    } catch (e) {
      const err = e as AxiosError<{ error: string }>;
      setError(err.response?.data?.error || 'Failed to update profile.');
    } finally { setLoading(false); }
  };

  const inputCls = "w-full px-3 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 text-sm text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:border-red-500 transition-colors";
  const initial = (user?.name || 'S').charAt(0).toUpperCase();

  return (
    <div className="flex justify-center">
      <div className="w-full max-w-3xl">
        <div className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-4">Profile Settings</div>

        <div className="grid grid-cols-2 gap-4">
          {/* LEFT */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4 p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl">
              <div className="w-14 h-14 bg-red-600 rounded-xl flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">{initial}</div>
              <div>
                <div className="text-base font-bold text-gray-900 dark:text-gray-100">{user?.name}</div>
                <div className="text-xs text-gray-400 mt-0.5">{user?.role || 'Staff'}</div>
                <div className="text-[10px] text-gray-400 mt-0.5">{user?.email}</div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 flex-1">
              <div className="text-xs font-bold text-gray-800 dark:text-gray-200 mb-4">Account Information</div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Full Name <span className="text-red-500">*</span></label>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" className={inputCls + ' mb-3'} />
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Role / Title <span className="text-red-500">*</span></label>
              <input value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Data Analyst" className={inputCls + ' mb-3'} />
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Email Address <span className="text-red-500">*</span></label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" className={inputCls} />
            </div>
          </div>

          {/* RIGHT */}
          <div className="flex flex-col gap-4">
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
              <div className="text-xs font-bold text-gray-800 dark:text-gray-200 mb-1">Change Password</div>
              <p className="text-[10px] text-gray-400 mb-4">
                Minimum <strong>8 characters</strong> with a <strong>mix of letters and numbers</strong>. Leave blank to keep current.
              </p>

              <PassField label="Current password" value={currentPass} onChange={setCurrentPass} placeholder="Enter current password" />
              <PassField label="New password" value={newPass} onChange={setNewPass} placeholder="e.g. mypass123" />

              {/* Live requirements — only show when user has started typing */}
              {newPass.length > 0 && (
                <div className="mb-3 -mt-1 p-2.5 bg-gray-50 dark:bg-gray-700/50 rounded-lg space-y-1.5">
                  <Requirement met={pwCheck.minLength} text={`At least 8 characters (${newPass.length} entered)`} />
                  <Requirement met={pwCheck.hasLetter} text="Contains at least one letter (a-z, A-Z)" />
                  <Requirement met={pwCheck.hasNumber} text="Contains at least one number (0-9)" />
                </div>
              )}

              <PassField label="Confirm new password" value={newPass2} onChange={setNewPass2} placeholder="Repeat new password" />
              {newPass2.length > 0 && newPass !== newPass2 && (
                <p className="text-[10px] text-red-500 -mt-2 mb-1">Passwords do not match</p>
              )}
              {newPass2.length > 0 && newPass === newPass2 && newPass.length > 0 && (
                <p className="text-[10px] text-green-600 -mt-2 mb-1">✓ Passwords match</p>
              )}
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-xl p-4">
              <div className="text-xs font-bold text-blue-800 dark:text-blue-300 mb-2">Security Tips</div>
              <ul className="text-[11px] text-blue-700 dark:text-blue-400 space-y-1">
                <li>• Minimum 8 characters required</li>
                <li>• Must mix letters + numbers (e.g. <span className="font-mono">mypass123</span>)</li>
                <li>• Do not share your password with others</li>
                <li>• Fields marked <span className="text-red-500 font-bold">*</span> are required</li>
              </ul>
            </div>
          </div>
        </div>

        {error && <p className="text-red-500 text-xs mt-3 p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">{error}</p>}
        {success && <p className="text-green-600 text-xs mt-3 p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">✓ {success}</p>}

        <div className="flex gap-2 mt-4">
          <button onClick={handleSave} disabled={loading}
            className="px-6 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors">
            {loading ? 'Saving…' : 'Save changes'}
          </button>
          <button onClick={onCancel}
            className="px-5 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}