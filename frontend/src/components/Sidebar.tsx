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

export default function Sidebar({
  page, setPage, datasets, folders, trashCount, onUpload, onJumpTo
}: SidebarProps) {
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

  const navBtn = (id: Page, label: string, icon: React.ReactNode) => (
    <button
      onClick={() => setPage(id)}
      title={collapsed ? label : undefined}
      className={`flex items-center gap-2.5 w-full text-left rounded-md text-xs font-semibold transition-all
        ${page === id
          ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'
          : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-100'
        }
        ${collapsed ? 'justify-center px-0 py-2' : 'px-2.5 py-1.5'}`}
    >
      <span className="w-4 h-4 flex-shrink-0 opacity-80">{icon}</span>
      {!collapsed && <span>{label}</span>}
    </button>
  );

  const initial = (user?.name ?? 'S').charAt(0).toUpperCase();

  return (
    <aside
      className={`flex flex-col flex-shrink-0 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700
        transition-all duration-300 z-20 shadow-sm relative overflow-visible
        ${collapsed ? 'w-[4.5rem]' : 'w-64'}`}
      style={{ height: '100vh' }}
    >
      {/* Logo — no background box, just the image */}
      <div className={`flex items-center border-b border-gray-200 dark:border-gray-700 flex-shrink-0 h-12
        ${collapsed ? 'justify-center px-2' : 'px-4 gap-2.5'}`}>
        {/* Logo image — no background wrapper */}
        <img
          src="/logo.png"
          alt="DataVault"
          className="h-7 w-auto flex-shrink-0 object-contain"
          onError={e => {
            (e.target as HTMLImageElement).style.display = 'none';
            const span = document.createElement('span');
            span.className = 'w-7 h-7 bg-red-600 rounded-md flex items-center justify-center text-white text-xs font-bold flex-shrink-0';
            span.textContent = 'D';
            (e.target as HTMLImageElement).parentElement?.prepend(span);
          }}
        />
        {!collapsed && (
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-gray-900 dark:text-gray-100">DataVault</div>
            <div className="text-[9px] text-gray-400">PRU Life UK</div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(c => !c)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="w-6 h-6 flex items-center justify-center rounded border border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 flex-shrink-0 transition-colors ml-auto"
        >
          <svg viewBox="0 0 18 18" className="w-3.5 h-3.5 text-gray-400" fill="none">
            <rect x="1" y="1" width="16" height="16" rx="3" stroke="currentColor" strokeWidth="1.5"/>
            <line x1="6" y1="1" x2="6" y2="17" stroke="currentColor" strokeWidth="1.5"/>
            {collapsed
              ? <path d="M10 6l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              : <path d="M13 6l-3 3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            }
          </svg>
        </button>
      </div>

      {/* Nav */}
      <nav className="pt-2.5 pb-1 flex-shrink-0 px-2">
        {!collapsed && <div className="text-[9px] font-bold text-gray-400 uppercase tracking-widest px-2 mb-1">Menu</div>}
        {navBtn('dashboard', 'Dashboard', <svg viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="6" height="6" rx="1"/><rect x="9" y="1" width="6" height="6" rx="1"/><rect x="1" y="9" width="6" height="6" rx="1"/><rect x="9" y="9" width="6" height="6" rx="1"/></svg>)}
        {navBtn('mycharts', 'My Charts', <svg viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="9" width="3" height="6" rx="1"/><rect x="6" y="5" width="3" height="10" rx="1"/><rect x="11" y="1" width="3" height="14" rx="1"/></svg>)}
        {navBtn('reports', 'Reports', <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><path d="M3 2h7l3 3v9a1 1 0 01-1 1H3a1 1 0 01-1-1V3a1 1 0 011-1z"/><path d="M10 2v3h3"/><line x1="4" y1="7" x2="10" y2="7"/><line x1="4" y1="10" x2="10" y2="10"/></svg>)}
      </nav>

      {/* Datasets */}
      <div className="flex flex-col flex-1 overflow-hidden border-t border-gray-200 dark:border-gray-700 mt-1.5">
        <div className={`flex items-center justify-between py-2 flex-shrink-0 ${collapsed ? 'justify-center px-2' : 'px-3.5'}`}>
          {!collapsed && <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300 uppercase tracking-widest">Datasets ({datasets.length})</span>}
          <button onClick={onUpload} title="Upload dataset" className="w-6 h-6 bg-red-600 hover:bg-red-700 rounded-md text-white flex items-center justify-center text-base leading-none font-light flex-shrink-0 transition-colors">+</button>
        </div>
        {!collapsed && (
          <div className="flex-1 overflow-y-auto px-2 pb-1">
            {datasets.length === 0
              ? <p className="text-[11px] text-gray-400 text-center py-3 leading-relaxed">No datasets yet.<br/>Click + to upload.</p>
              : datasets.map(d => (
                <div key={d.id} onClick={() => onJumpTo(d.id, d.folder_id)}
                  className="flex items-center gap-1.5 px-2 py-1.5 rounded-md cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 mb-0.5">
                  <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: CDOT[d.color] || '#DC2626' }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-medium text-gray-900 dark:text-gray-100 truncate">{d.name}</div>
                    <div className="text-[9px] text-gray-400">{d.row_count} rows · {d.chart_type}</div>
                  </div>
                </div>
              ))
            }
          </div>
        )}
      </div>

      {/* Others */}
      <div className="border-t border-gray-200 dark:border-gray-700 flex-shrink-0 px-2">
        {!collapsed && <div className="px-1.5 pt-2 pb-0.5 text-[9px] font-bold text-gray-400 uppercase tracking-widest">Others</div>}
        <button onClick={() => setPage('trash')} title={collapsed ? 'Trash bin' : undefined}
          className={`flex items-center gap-2 w-full text-[11px] text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors mt-1
            ${collapsed ? 'justify-center py-2 px-0' : 'px-2 py-1.5'}`}>
          <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 4h12M6 4V2h4v2M5 4v9a1 1 0 001 1h4a1 1 0 001-1V4"/>
          </svg>
          {!collapsed && <span>Trash bin {trashCount > 0 && <span className="ml-1 bg-red-100 text-red-600 text-[9px] font-bold px-1.5 py-0.5 rounded-full">{trashCount}</span>}</span>}
        </button>

        <button onClick={toggle} title={collapsed ? (dark ? 'Light mode' : 'Dark mode') : undefined}
          className={`flex items-center gap-2 w-full text-[11px] font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors mb-1
            ${collapsed ? 'justify-center py-2 px-0' : 'px-2 py-2'}`}>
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

      {/* Profile */}
      <div ref={profileRef} className="relative border-t border-gray-200 dark:border-gray-700 flex-shrink-0">
        {profileOpen && (
          <div className="absolute bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl shadow-xl overflow-hidden z-50"
            style={collapsed
              ? { left: '4.8rem', bottom: '0.5rem', width: '170px' }
              : { left: '8px', right: '8px', bottom: '100%', marginBottom: '6px' }
            }>
            <div className="px-3.5 py-2 border-b border-gray-100 dark:border-gray-700">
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
          className={`flex items-center gap-2 w-full py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${collapsed ? 'justify-center px-0' : 'px-3.5'}`}>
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