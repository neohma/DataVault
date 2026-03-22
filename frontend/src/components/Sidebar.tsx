import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { Dataset, Folder } from '../types';
import { CDOT } from '../utils/chartHelpers';

type Page = 'dashboard' | 'mycharts' | 'reports' | 'trash' | 'profile';

interface SidebarProps {
  page: Page;
  setPage: (p: Page) => void;
  datasets: Dataset[];
  folders: Folder[];
  trashCount: number;
  onUpload: () => void;
  onJumpTo: (id: number, folderId: number | null) => void;
}

export default function Sidebar({ page, setPage, datasets, folders, trashCount, onUpload, onJumpTo }: SidebarProps) {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Shared icon button style — same height/padding whether collapsed or not
  const iconBtn = (
    id: Page,
    label: string,
    icon: React.ReactNode
  ) => (
    <button
      key={id}
      onClick={() => setPage(id)}
      title={label}
      className={`flex items-center w-full rounded-lg text-xs font-semibold transition-all h-9
        ${page === id
          ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'
          : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/60 hover:text-gray-900 dark:hover:text-gray-100'
        }
        ${collapsed ? 'justify-center px-0' : 'gap-2.5 px-3'}`}
    >
      <span className="w-4 h-4 flex-shrink-0">{icon}</span>
      {!collapsed && <span>{label}</span>}
    </button>
  );

  const initial = (user?.name ?? 'S').charAt(0).toUpperCase();

  return (
    <aside
      className={`flex flex-col flex-shrink-0 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700
        transition-all duration-300 z-20 shadow-sm relative overflow-visible
        ${collapsed ? 'w-[5.5rem]' : 'w-64'}`}
      style={{ height: '100vh' }}
    >
      {/* ── Logo row ── */}
      <div className="flex items-center h-14 px-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
        <img
          src="/logo.png" alt="DataVault"
          className="h-8 w-auto flex-shrink-0 object-contain"
          onError={e => {
            (e.target as HTMLImageElement).style.display = 'none';
            const span = document.createElement('span');
            span.className = 'w-8 h-8 bg-red-600 rounded-md flex items-center justify-center text-white text-xs font-bold flex-shrink-0';
            span.textContent = 'D';
            (e.target as HTMLImageElement).parentElement?.prepend(span);
          }}
        />
        {!collapsed && (
          <div className="min-w-0 ml-2.5 flex-1">
            <div className="text-xs font-bold text-gray-900 dark:text-gray-100 truncate">DataVault</div>
            <div className="text-[9px] text-gray-400">PRU Life UK</div>
          </div>
        )}
        {/* Collapse button — spaced from logo */}
        <button
          onClick={() => setCollapsed(c => !c)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="flex-shrink-0 w-7 h-7 ml-4 flex items-center justify-center rounded-lg
            border border-gray-200 dark:border-gray-700
            hover:bg-gray-100 dark:hover:bg-gray-700 hover:border-gray-300 dark:hover:border-gray-500
            text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-all"
        >
          <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <line x1="2" y1="4" x2="14" y2="4"/>
            <line x1="2" y1="8" x2={collapsed ? '14' : '9'} y2="8"/>
            <line x1="2" y1="12" x2="14" y2="12"/>
          </svg>
        </button>
      </div>

      {/* ── All navigation in ONE scrollable block — no flex-1 gaps ── */}
      <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden">

        {/* Menu section */}
        <div className="px-2 pt-3 pb-2">
          {!collapsed && <div className="text-[9px] font-bold text-gray-400 uppercase tracking-widest px-2 mb-1.5">Menu</div>}
          {iconBtn('dashboard', 'Dashboard',
            <svg viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="6" height="6" rx="1.5"/><rect x="9" y="1" width="6" height="6" rx="1.5"/><rect x="1" y="9" width="6" height="6" rx="1.5"/><rect x="9" y="9" width="6" height="6" rx="1.5"/></svg>
          )}
          {iconBtn('mycharts', 'My Charts',
            <svg viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="9" width="3" height="6" rx="1"/><rect x="6" y="5" width="3" height="10" rx="1"/><rect x="11" y="1" width="3" height="14" rx="1"/></svg>
          )}
          {iconBtn('reports', 'Reports',
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><path d="M3 2h7l3 3v9a1 1 0 01-1 1H3a1 1 0 01-1-1V3a1 1 0 011-1z"/><path d="M10 2v3h3"/><line x1="4" y1="7" x2="10" y2="7"/><line x1="4" y1="10" x2="10" y2="10"/></svg>
          )}
        </div>

        {/* Datasets section */}
        <div className="border-t border-gray-200 dark:border-gray-700 px-2 pt-2 pb-1">
          <div className={`flex items-center h-8 ${collapsed ? 'justify-center' : ''}`}>
            {!collapsed && (
              <span className="flex-1 text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest pl-1">
                Datasets ({datasets.length})
              </span>
            )}
            {/* Upload button — same h-9 feel as nav buttons */}
            <button
              onClick={onUpload}
              title="Upload new dataset"
              className={`flex items-center justify-center gap-1.5 h-9 rounded-lg border border-gray-200 dark:border-gray-600
                text-gray-600 dark:text-gray-400 hover:bg-red-50 hover:border-red-300 hover:text-red-600
                dark:hover:bg-red-900/20 dark:hover:border-red-700 dark:hover:text-red-400 transition-all
                ${collapsed ? 'w-10 px-0' : 'px-2.5 text-[10px] font-semibold'}`}
            >
              <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="7" y1="2" x2="7" y2="12"/><line x1="2" y1="7" x2="12" y2="7"/>
              </svg>
              {!collapsed && <span>Upload</span>}
            </button>
          </div>

          {/* Dataset list — only shown expanded */}
          {!collapsed && (
            <div className="mt-1 space-y-px">
              {datasets.length === 0
                ? <p className="text-[11px] text-gray-400 text-center py-3 leading-relaxed">No datasets yet.<br/>Click Upload to start.</p>
                : datasets.map(d => (
                  <div key={d.id} onClick={() => onJumpTo(d.id, d.folder_id)}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/60 transition-colors">
                    <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: CDOT[d.color] || '#DC2626' }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-medium text-gray-800 dark:text-gray-200 truncate">{d.name}</div>
                      <div className="text-[9px] text-gray-400">{d.row_count} rows · {d.chart_type}</div>
                    </div>
                  </div>
                ))
              }
            </div>
          )}
        </div>

        {/* Others section — no flex-1 spacer, sits right after datasets */}
        <div className="border-t border-gray-200 dark:border-gray-700 px-2 pt-2 pb-2">
          {!collapsed && <div className="text-[9px] font-bold text-gray-400 uppercase tracking-widest px-2 mb-1.5">Others</div>}

          {/* Trash */}
          <button onClick={() => setPage('trash')} title="Trash bin"
            className={`flex items-center w-full rounded-lg text-xs font-medium text-gray-600 dark:text-gray-400
              hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700/60 transition-colors h-9
              ${collapsed ? 'justify-center px-0' : 'gap-2.5 px-3'}`}>
            <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 4h12M6 4V2h4v2M5 4v9a1 1 0 001 1h4a1 1 0 001-1V4"/>
            </svg>
            {!collapsed && <span className="flex-1">Trash bin</span>}
            {!collapsed && trashCount > 0 && (
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400">{trashCount}</span>
            )}
          </button>

          {/* Dark mode toggle */}
          <button onClick={toggle} title={dark ? 'Switch to Natural' : 'Switch to Dark'}
            className={`flex items-center w-full rounded-lg text-xs font-medium text-gray-600 dark:text-gray-400
              hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700/60 transition-colors h-9
              ${collapsed ? 'justify-center px-0' : 'gap-2.5 px-3'}`}>
            <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 16 16" fill="currentColor">
              {dark
                ? <path d="M14 10.5a6 6 0 01-8.5-8.5A7 7 0 1014 10.5z"/>
                : <><circle cx="8" cy="8" r="3"/><line x1="8" y1="1" x2="8" y2="3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><line x1="8" y1="13" x2="8" y2="15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><line x1="1" y1="8" x2="3" y2="8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><line x1="13" y1="8" x2="15" y2="8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></>
              }
            </svg>
            {!collapsed && (
              <>
                <span className="flex-1">{dark ? 'Dark' : 'Natural'}</span>
                <div className={`w-7 h-4 rounded-full relative transition-colors ${dark ? 'bg-red-600' : 'bg-gray-300'}`}>
                  <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow transition-all ${dark ? 'left-3.5' : 'left-0.5'}`} />
                </div>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Profile — pinned to bottom ── */}
      <div ref={profileRef} className="relative border-t border-gray-200 dark:border-gray-700 flex-shrink-0">
        {profileOpen && (
          <div className="absolute bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden z-50"
            style={collapsed
              ? { left: '6rem', bottom: '0.5rem', width: '170px' }
              : { left: '8px', right: '8px', bottom: '100%', marginBottom: '6px' }
            }>
            <div className="px-3.5 py-2.5 border-b border-gray-100 dark:border-gray-700">
              <div className="text-xs font-bold text-gray-900 dark:text-gray-100 truncate">{user?.name}</div>
              <div className="text-[10px] text-gray-400">{user?.role || 'Staff'}</div>
            </div>
            <button onClick={() => { setProfileOpen(false); setPage('profile'); }}
              className="flex items-center gap-2.5 w-full px-3.5 py-2.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
              <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><circle cx="8" cy="5" r="3"/><path d="M2 13c0-3.3 2.7-6 6-6s6 2.7 6 6"/></svg>
              Profile Settings
            </button>
            <button onClick={() => { setProfileOpen(false); logout(); }}
              className="flex items-center gap-2.5 w-full px-3.5 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
              <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2H3a1 1 0 00-1 1v10a1 1 0 001 1h3M11 11l3-3-3-3M14 8H6"/></svg>
              Logout
            </button>
          </div>
        )}
        <button onClick={() => setProfileOpen(p => !p)}
          className={`flex items-center w-full py-3 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors ${collapsed ? 'justify-center px-0' : 'gap-2.5 px-3.5'}`}>
          <div className="w-7 h-7 bg-red-600 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0">{initial}</div>
          {!collapsed && (
            <>
              <div className="flex-1 min-w-0 text-left">
                <div className="text-xs font-bold text-gray-900 dark:text-gray-100 truncate">{user?.name}</div>
                <div className="text-[10px] text-gray-400">{user?.role || 'Staff'}</div>
              </div>
              <svg className={`w-3 h-3 text-gray-400 transition-transform ${profileOpen ? 'rotate-180' : ''}`} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6l4 4 4-4"/></svg>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}