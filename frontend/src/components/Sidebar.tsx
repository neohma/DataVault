'use client';
// src/components/Sidebar.tsx
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/store/useAppStore';

const NAV = [
  {
    href: '/dashboard', label: 'Dashboard',
    icon: (
      <svg className="w-[14px] h-[14px] flex-shrink-0 opacity-70" viewBox="0 0 16 16" fill="currentColor">
        <rect x="1" y="1" width="6" height="6" rx="1"/><rect x="9" y="1" width="6" height="6" rx="1"/>
        <rect x="1" y="9" width="6" height="6" rx="1"/><rect x="9" y="9" width="6" height="6" rx="1"/>
      </svg>
    ),
  },
  {
    href: '/charts', label: 'My Charts',
    icon: (
      <svg className="w-[14px] h-[14px] flex-shrink-0 opacity-70" viewBox="0 0 16 16" fill="currentColor">
        <rect x="1" y="9" width="3" height="6" rx="1"/><rect x="6" y="5" width="3" height="10" rx="1"/>
        <rect x="11" y="1" width="3" height="14" rx="1"/>
      </svg>
    ),
  },
  {
    href: '/reports', label: 'Reports',
    icon: (
      <svg className="w-[14px] h-[14px] flex-shrink-0 opacity-70" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <path d="M3 2h7l3 3v9a1 1 0 01-1 1H3a1 1 0 01-1-1V3a1 1 0 011-1z"/>
        <path d="M10 2v3h3"/><line x1="4" y1="7" x2="10" y2="7"/><line x1="4" y1="10" x2="10" y2="10"/>
      </svg>
    ),
  },
];

interface SidebarProps { currentPath: string; }

export default function Sidebar({ currentPath }: SidebarProps) {
  const router = useRouter();
  const { user, datasets, dark, toggleDark, sidebarOpen, toggleSidebar, logout } = useAppStore();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close profile menu on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const initial = user?.name?.charAt(0).toUpperCase() ?? 'S';
  const trashCount = 0; // managed per-page

  const isActive = (href: string) => currentPath === href || currentPath.startsWith(href + '/');

  return (
    <aside
      className="flex flex-col flex-shrink-0 border-r overflow-hidden transition-all duration-300"
      style={{
        width: sidebarOpen ? '252px' : '52px',
        background: 'var(--bg)',
        borderColor: 'var(--bdr)',
        boxShadow: '2px 0 12px rgba(0,0,0,.06)',
      }}
    >
      {/* Logo + Toggle */}
      <div className="flex items-center gap-2.5 border-b flex-shrink-0 px-3.5 py-3" style={{ borderColor: 'var(--bdr)' }}>
        <div className="w-7 h-7 flex-shrink-0">
          <Image src="/logo.png" alt="DataVault" width={28} height={28} className="object-contain" />
        </div>
        {sidebarOpen && (
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold truncate" style={{ color: 'var(--t1)' }}>DataVault</div>
            <div className="text-[9px]" style={{ color: 'var(--t3)' }}>PRU Life UK</div>
          </div>
        )}
        <button
          onClick={toggleSidebar}
          className="w-7 h-7 flex items-center justify-center rounded-md border flex-shrink-0 transition-colors"
          style={{ borderColor: 'var(--bdr)', background: 'transparent', color: 'var(--t3)', marginLeft: sidebarOpen ? 'auto' : '0' }}
        >
          <svg viewBox="0 0 18 18" fill="none" className="w-4 h-4">
            <rect x="1" y="1" width="16" height="16" rx="3" stroke="currentColor" strokeWidth="1.5"/>
            <line x1="6" y1="1" x2="6" y2="17" stroke="currentColor" strokeWidth="1.5"/>
          </svg>
        </button>
      </div>

      {/* Nav */}
      <nav className="px-2 pt-2.5 flex-shrink-0">
        {sidebarOpen && (
          <div className="text-[9px] font-bold uppercase tracking-widest px-2 mb-1" style={{ color: 'var(--t3)' }}>Menu</div>
        )}
        {NAV.map(({ href, label, icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-2.5 px-2.5 py-[7px] rounded-md mb-0.5 text-xs font-semibold transition-all"
            style={{
              color: isActive(href) ? '#DC2626' : 'var(--t2)',
              background: isActive(href) ? 'rgba(220,38,38,.1)' : 'transparent',
              justifyContent: sidebarOpen ? 'flex-start' : 'center',
            }}
          >
            {icon}
            {sidebarOpen && <span>{label}</span>}
          </Link>
        ))}
      </nav>

      {/* Datasets section */}
      <div className="flex-1 flex flex-col overflow-hidden border-t mt-1.5" style={{ borderColor: 'var(--bdr)' }}>
        <div
          className="flex items-center flex-shrink-0 px-3.5 py-2.5"
          style={{ justifyContent: sidebarOpen ? 'space-between' : 'center' }}
        >
          {sidebarOpen && (
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--t1)' }}>
              Datasets <span style={{ color: 'var(--t3)', fontWeight: 400 }}>({datasets.length})</span>
            </span>
          )}
          <button
            onClick={() => router.push('/charts?upload=1')}
            className="w-6 h-6 rounded-md flex items-center justify-center text-white font-light text-base flex-shrink-0"
            style={{ background: '#DC2626', border: 'none', cursor: 'pointer', lineHeight: 1 }}
            title="Upload new dataset"
          >
            +
          </button>
        </div>
        {sidebarOpen && (
          <div className="flex-1 overflow-y-auto px-2 pb-2">
            {datasets.length === 0 ? (
              <div className="text-xs text-center py-4 px-2 leading-relaxed" style={{ color: 'var(--t3)' }}>
                No datasets yet.<br />Click + to upload a file.
              </div>
            ) : (
              datasets.slice(0, 20).map((ds) => (
                <Link
                  key={ds.id}
                  href={`/charts?highlight=${ds.id}`}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-md mb-0.5 group"
                  style={{ transition: 'background .12s' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg3)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: '#DC2626' }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-medium truncate" style={{ color: 'var(--t1)' }}>{ds.name}</div>
                    <div className="text-[9px]" style={{ color: 'var(--t3)' }}>{ds.rowCount} rows · {ds.chartType}</div>
                  </div>
                </Link>
              ))
            )}
          </div>
        )}
      </div>

      {/* Others section */}
      <div className="flex-shrink-0 border-t" style={{ borderColor: 'var(--bdr)' }}>
        {sidebarOpen && (
          <div className="px-3.5 py-1.5">
            <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--t3)' }}>Others</span>
          </div>
        )}

        {/* Trash */}
        <Link
          href="/trash"
          className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold transition-colors"
          style={{
            color: 'var(--t2)',
            justifyContent: sidebarOpen ? 'flex-start' : 'center',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg3)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 4h12M6 4V2h4v2M5 4v9a1 1 0 001 1h4a1 1 0 001-1V4"/>
          </svg>
          {sidebarOpen && <span>Trash bin</span>}
        </Link>

        {/* Dark / Natural Mode */}
        <button
          onClick={toggleDark}
          className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold w-full transition-colors"
          style={{
            color: 'var(--t2)',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            fontFamily: 'inherit',
            justifyContent: sidebarOpen ? 'flex-start' : 'center',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg3)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          {dark ? (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
            </svg>
          ) : (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="5"/>
              <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
              <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
            </svg>
          )}
          {sidebarOpen && <span>{dark ? 'Dark mode' : 'Natural mode'}</span>}
          {sidebarOpen && (
            <div
              className="ml-auto w-7 h-3.5 rounded-full relative flex-shrink-0"
              style={{ background: dark ? '#DC2626' : 'var(--bdr2)', transition: 'background .2s' }}
            >
              <div
                className="absolute top-0.5 w-2.5 h-2.5 rounded-full bg-white"
                style={{ left: dark ? '13px' : '2px', transition: 'left .2s' }}
              />
            </div>
          )}
        </button>
      </div>

      {/* Profile */}
      <div ref={profileRef} className="relative border-t flex-shrink-0" style={{ borderColor: 'var(--bdr)' }}>
        {/* Popup menu */}
        {profileOpen && (
          <div
            className="absolute left-2 right-2 rounded-xl border overflow-hidden z-50"
            style={{
              bottom: 'calc(100% + 6px)',
              background: 'var(--bg)',
              borderColor: 'var(--bdr2)',
              boxShadow: '0 8px 24px rgba(0,0,0,.12)',
            }}
          >
            <button
              className="flex items-center gap-2.5 w-full px-3.5 py-2.5 text-xs font-semibold transition-colors text-left"
              style={{ color: 'var(--t2)', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg3)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              onClick={() => { setProfileOpen(false); router.push('/profile'); }}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
                <circle cx="8" cy="5" r="3"/><path d="M2 13c0-3.3 2.7-6 6-6s6 2.7 6 6"/>
              </svg>
              Profile Settings
            </button>
            <button
              className="flex items-center gap-2.5 w-full px-3.5 py-2.5 text-xs font-semibold border-t transition-colors text-left"
              style={{ color: '#DC2626', background: 'transparent', border: 'none', borderTop: '1px solid var(--bdr)', cursor: 'pointer', fontFamily: 'inherit' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(220,38,38,.06)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              onClick={() => { logout(); router.replace('/auth'); }}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2H3a1 1 0 00-1 1v10a1 1 0 001 1h3M11 11l3-3-3-3M14 8H6"/>
              </svg>
              Logout
            </button>
          </div>
        )}

        {/* Profile button */}
        <button
          className="flex items-center gap-2 px-3 py-2.5 w-full transition-colors"
          style={{
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            fontFamily: 'inherit',
            justifyContent: sidebarOpen ? 'flex-start' : 'center',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg3)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          onClick={() => setProfileOpen(!profileOpen)}
        >
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
            style={{ background: '#DC2626' }}
          >
            {initial}
          </div>
          {sidebarOpen && (
            <>
              <div className="flex-1 min-w-0 text-left">
                <div className="text-xs font-bold truncate" style={{ color: 'var(--t1)' }}>{user?.name ?? 'Staff'}</div>
                <div className="text-[9px]" style={{ color: 'var(--t3)' }}>{user?.role ?? 'Staff'}</div>
              </div>
              <svg
                className="flex-shrink-0 transition-transform"
                style={{ transform: profileOpen ? 'rotate(180deg)' : 'none', color: 'var(--t3)' }}
                width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
              >
                <path d="M4 6l4 4 4-4"/>
              </svg>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
