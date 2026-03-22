import { useState, useRef, useEffect } from 'react';
import type { Folder } from '../types';

interface FolderDropdownProps {
  folders: Folder[];
  value: number | '' | undefined;
  onChange: (v: number | undefined) => void;
  placeholder?: string;
  size?: 'sm' | 'xs';
}

export default function FolderDropdown({ folders, value, onChange, placeholder = 'No folder', size = 'sm' }: FolderDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = folders.find(f => f.id === value);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const btnCls = size === 'xs'
    ? 'flex items-center gap-1 text-[9px] py-0.5 px-1.5 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:border-red-300 dark:hover:border-red-600 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer min-w-[80px] justify-between'
    : 'w-full flex items-center justify-between px-3 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-700 text-xs text-gray-800 dark:text-gray-200 hover:border-red-400 dark:hover:border-red-600 focus:outline-none focus:border-red-500 transition-colors cursor-pointer';

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(o => !o)} className={btnCls}>
        <span className="flex items-center gap-1.5 min-w-0 truncate">
          <svg className="w-3 h-3 text-gray-400 flex-shrink-0" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 3.5a1 1 0 011-1h3l1.5 1.5H12a1 1 0 011 1v6a1 1 0 01-1 1H2a1 1 0 01-1-1V3.5z"/>
          </svg>
          <span className="truncate">{selected ? selected.name : placeholder}</span>
        </span>
        <svg className={`w-3 h-3 text-gray-400 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 4l3 3 3-3"/>
        </svg>
      </button>

      {open && (
        <div className="absolute z-50 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden"
          style={{ minWidth: '160px', ...(size === 'xs' ? { right: 0 } : { left: 0, right: 0 }) }}>
          {/* No folder option */}
          <button onClick={() => { onChange(undefined); setOpen(false); }}
            className={`w-full flex items-center gap-2 px-3 py-2.5 text-xs transition-colors text-left
              ${!value ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 font-semibold' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}>
            <svg className="w-3.5 h-3.5 opacity-40 flex-shrink-0" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 3.5a1 1 0 011-1h3l1.5 1.5H12a1 1 0 011 1v6a1 1 0 01-1 1H2a1 1 0 01-1-1V3.5z"/>
            </svg>
            <span className="flex-1">No folder</span>
            {!value && <svg className="w-3 h-3 text-red-500 flex-shrink-0" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 6l2.5 2.5 5.5-5"/></svg>}
          </button>

          {folders.length > 0 && <div className="border-t border-gray-100 dark:border-gray-700" />}
          <div className="max-h-44 overflow-y-auto">
            {folders.map(f => (
              <button key={f.id} onClick={() => { onChange(f.id); setOpen(false); }}
                className={`w-full flex items-center gap-2 px-3 py-2.5 text-xs transition-colors text-left
                  ${value === f.id ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 font-semibold' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'}`}>
                <svg className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 3.5a1 1 0 011-1h3l1.5 1.5H12a1 1 0 011 1v6a1 1 0 01-1 1H2a1 1 0 01-1-1V3.5z"/>
                </svg>
                <span className="flex-1 truncate">{f.name}</span>
                {value === f.id && <svg className="w-3 h-3 text-red-500 flex-shrink-0" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 6l2.5 2.5 5.5-5"/></svg>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}