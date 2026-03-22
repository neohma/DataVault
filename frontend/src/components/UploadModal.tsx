import { useState, useRef, useCallback } from 'react';
import type { ParsedSheet, ChartType, ColorKey, Folder } from '../types';
import { parseFile, getTypeBadge } from '../utils/fileParser';
import { CHART_TYPES, COLOR_OPTIONS, COLOR_HEX } from '../utils/chartHelpers';

const NAME_KW = ['name', 'agent', 'investor', 'branch', 'employee', 'client', 'person', 'member'];

interface UploadModalProps {
  folders: Folder[];
  onClose: () => void;
  onGenerate: (payload: object) => Promise<void>;
  onNewFolder: (name: string) => Promise<Folder>;
}

// ── Custom folder picker — replaces native <select> ──
function FolderPicker({
  folders, value, onChange, onNewFolder,
}: {
  folders: Folder[];
  value: number | '';
  onChange: (v: number | '') => void;
  onNewFolder: (name: string) => Promise<Folder>;
}) {
  const [open, setOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const selected = folders.find(f => f.id === value);

  // Close dropdown when clicking outside
  useCallback(() => {
    function handler(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    const f = await onNewFolder(newName.trim());
    onChange(f.id);
    setNewName('');
    setNewOpen(false);
    setOpen(false);
    setCreating(false);
  };

  return (
    <div ref={pickerRef} className="relative">
      {/* New folder modal */}
      {newOpen && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
            <div className="px-6 pt-6 pb-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-red-600" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 6a2 2 0 012-2h4l2 2h6a2 2 0 012 2v7a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"/>
                    <line x1="10" y1="10" x2="10" y2="14"/><line x1="8" y1="12" x2="12" y2="12"/>
                  </svg>
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-900 dark:text-gray-100">New Folder</div>
                  <div className="text-[11px] text-gray-400">Organize your charts into folders</div>
                </div>
              </div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 block">Folder Name</label>
              <input
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreate()}
                placeholder="e.g. Q1 2025, Investment Reports…"
                autoFocus
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all mb-4"
              />
              <div className="flex gap-2">
                <button onClick={handleCreate} disabled={creating || !newName.trim()}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-sm font-semibold rounded-xl transition-colors">
                  {creating ? 'Creating…' : 'Create Folder'}
                </button>
                <button onClick={() => { setNewOpen(false); setNewName(''); }}
                  className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm font-medium rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Trigger button */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-3 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-700 text-xs text-gray-800 dark:text-gray-200 hover:border-red-400 dark:hover:border-red-600 focus:outline-none focus:border-red-500 transition-colors"
      >
        <span className="flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 4a1 1 0 011-1h4l2 2h6a1 1 0 011 1v7a1 1 0 01-1 1H2a1 1 0 01-1-1V4z"/>
          </svg>
          {selected ? selected.name : <span className="text-gray-400">— No folder —</span>}
        </span>
        <svg className={`w-3.5 h-3.5 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 6l4 4 4-4"/>
        </svg>
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute top-full mt-1 left-0 right-0 z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden">
          {/* No folder option */}
          <button
            onClick={() => { onChange(''); setOpen(false); }}
            className={`w-full flex items-center gap-2 px-3 py-2.5 text-xs transition-colors text-left
              ${value === '' ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 font-semibold' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
          >
            <svg className="w-3.5 h-3.5 flex-shrink-0 opacity-50" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 4a1 1 0 011-1h4l2 2h6a1 1 0 011 1v7a1 1 0 01-1 1H2a1 1 0 01-1-1V4z"/>
            </svg>
            — No folder —
            {value === '' && <svg className="w-3 h-3 ml-auto text-red-500" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 6l2.5 2.5 5.5-5"/></svg>}
          </button>

          {/* Folder list */}
          {folders.length > 0 && <div className="border-t border-gray-100 dark:border-gray-700" />}
          <div className="max-h-40 overflow-y-auto">
            {folders.map(f => (
              <button
                key={f.id}
                onClick={() => { onChange(f.id); setOpen(false); }}
                className={`w-full flex items-center gap-2 px-3 py-2.5 text-xs transition-colors text-left
                  ${value === f.id ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 font-semibold' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
              >
                <svg className="w-3.5 h-3.5 flex-shrink-0 text-gray-400" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 4a1 1 0 011-1h4l2 2h6a1 1 0 011 1v7a1 1 0 01-1 1H2a1 1 0 01-1-1V4z"/>
                </svg>
                {f.name}
                {value === f.id && <svg className="w-3 h-3 ml-auto text-red-500" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 6l2.5 2.5 5.5-5"/></svg>}
              </button>
            ))}
          </div>

          {/* Create new folder option */}
          <div className="border-t border-gray-100 dark:border-gray-700">
            <button
              onClick={() => { setOpen(false); setNewOpen(true); }}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-left font-medium"
            >
              <div className="w-3.5 h-3.5 flex-shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="6" y1="2" x2="6" y2="10"/><line x1="2" y1="6" x2="10" y2="6"/>
                </svg>
              </div>
              Create new folder…
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function UploadModal({ folders, onClose, onGenerate, onNewFolder }: UploadModalProps) {
  const [step, setStep] = useState<'drop' | 'cfg'>('drop');
  const [dragging, setDragging] = useState(false);
  const [sheet, setSheet] = useState<ParsedSheet | null>(null);
  const [showVal2, setShowVal2] = useState(false);

  const [labelIdx, _setLabelIdxState] = useState(0);
  const [val1Idx,  _setVal1IdxState]  = useState(0);
  const [val2Idx,  _setVal2IdxState]  = useState<number | ''>('');
  const labelIdxRef = useRef(0);
  const val1IdxRef  = useRef(0);
  const val2IdxRef  = useRef<number | ''>('');
  const sheetRef    = useRef<ParsedSheet | null>(null);

  const setLabelIdx = (v: number) => { labelIdxRef.current = v; _setLabelIdxState(v); };
  const setVal1Idx  = (v: number) => { val1IdxRef.current = v;  _setVal1IdxState(v); };
  const setVal2Idx  = (v: number | '') => { val2IdxRef.current = v; _setVal2IdxState(v); };

  const [chartType, setChartType] = useState<ChartType>('bar');
  const [color, setColor] = useState<ColorKey>('red');
  const [dsName, setDsName] = useState('');
  const [folderId, setFolderId] = useState<number | ''>('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    setError('');
    try {
      const parsed = await parseFile(file);
      setSheet(parsed);
      sheetRef.current = parsed;
      setDsName(parsed.title || file.name.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' '));

      const li = parsed.headers.findIndex((h, i) =>
        NAME_KW.some(k => h.toLowerCase().includes(k)) && (parsed.types[i] === 'txt' || parsed.types[i] === 'cat')
      );
      const fallbackL = parsed.types.findIndex(t => t === 'txt' || t === 'date' || t === 'cat');
      const numericIdxs = parsed.types.map((t, i) => ({ t, i }))
        .filter(x => x.t === 'num' || x.t === 'pct').map(x => x.i);

      setLabelIdx(li >= 0 ? li : (fallbackL >= 0 ? fallbackL : 0));
      setVal1Idx(numericIdxs.length > 0 ? numericIdxs[0] : 0);
      setVal2Idx('');
      setShowVal2(false);
      setFolderId(folders[0]?.id ?? '');
      setStep('cfg');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to parse file');
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0]; if (f) processFile(f);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folders]);

  const handleGenerate = async () => {
    const currentSheet = sheetRef.current;
    if (!currentSheet) return;
    const curLabel = labelIdxRef.current;
    const curV1    = val1IdxRef.current;
    const curV2    = val2IdxRef.current;
    setError(''); setLoading(true);
    try {
      const labels: string[] = [], v1: number[] = [], v2: number[] = [];
      for (const row of currentSheet.dRows) {
        const rawLabel = row[curLabel];
        if (rawLabel === null || rawLabel === undefined || String(rawLabel).trim() === '') continue;
        const numV1 = parseFloat(String(row[curV1] ?? '').replace(/[₱,$,\s]/g, ''));
        if (isNaN(numV1)) continue;
        labels.push(String(rawLabel).trim()); v1.push(numV1);
        if (curV2 !== '') {
          const numV2 = parseFloat(String(row[curV2] ?? '').replace(/[₱,$,\s]/g, ''));
          v2.push(isNaN(numV2) ? 0 : numV2);
        }
      }
      if (labels.length === 0) { setError('No valid rows found. Make sure your Value column contains numbers.'); setLoading(false); return; }
      const allSamples = currentSheet.headers.map((_, ci) =>
        currentSheet.dRows.map(r => String(r[ci] ?? '').trim()).filter(Boolean).slice(0, 2)
      );
      await onGenerate({
        folder_id:   folderId || null,
        name:        dsName.trim() || currentSheet.filename,
        filename:    currentSheet.filename,
        file_title:  currentSheet.title || '',
        row_count:   labels.length,
        col1:        currentSheet.headers[curV1],
        col2:        curV2 !== '' ? currentSheet.headers[curV2] : '',
        chart_type:  chartType, color, labels, values1: v1,
        values2:     curV2 !== '' ? v2 : [],
        all_headers: currentSheet.headers,
        all_types:   currentSheet.types,
        all_samples: allSamples,
      });
      onClose();
    } catch {
      setError('Failed to save dataset. Please try again.');
    } finally { setLoading(false); }
  };

  const getValidRowCount = () => {
    if (!sheet) return 0;
    let count = 0;
    for (const row of sheet.dRows) {
      const lv = row[labelIdx];
      if (!lv && lv !== 0) continue;
      const n = parseFloat(String(row[val1Idx] ?? '').replace(/[₱,$,\s]/g, ''));
      if (!isNaN(n)) count++;
    }
    return count;
  };

  const validRowCount = step === 'cfg' && sheet ? getValidRowCount() : 0;
  const selectCls = "w-full text-xs px-3 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:border-red-500 transition-colors";

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {step === 'drop' ? 'Upload Dataset' : (sheet?.title || sheet?.filename || 'Configure Chart')}
          </span>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors text-lg leading-none">×</button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {step === 'drop' ? (
            <>
              <div
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all mb-3
                  ${dragging ? 'border-red-500 bg-red-50 dark:bg-red-900/20' : 'border-gray-300 dark:border-gray-600 hover:border-red-400 hover:bg-red-50 dark:hover:bg-red-900/10'}`}
              >
                <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden"
                  onChange={e => e.target.files?.[0] && processFile(e.target.files[0])} />
                <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <svg className="w-5 h-5 text-red-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                  </svg>
                </div>
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1">Drop your file here or click to browse</p>
                <p className="text-xs text-gray-400"><span className="font-bold text-red-500">.xlsx</span> &nbsp;<span className="font-bold text-red-500">.xls</span> &nbsp;<span className="font-bold text-red-500">.csv</span></p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-lg p-3 text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                <span className="font-semibold text-gray-700 dark:text-gray-300">Your file format is handled automatically:</span><br/>
                Row 1: Title like "July 2025 Investment Records" → skipped<br/>
                Row 2: Column headers · Row 3+: Data rows · ₱ symbols stripped
              </div>
            </>
          ) : sheet && (
            <>
              {sheet.hasTitle && (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg px-3 py-2 text-[11px] text-green-700 dark:text-green-400 mb-3">
                  <span className="font-bold">✓ Title row skipped:</span> "{sheet.title}" — {sheet.dRows.length} rows loaded.
                </div>
              )}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg px-3 py-2 text-[11px] text-blue-700 dark:text-blue-400 mb-3">
                🔍 <strong>{sheet.types.filter(t => t === 'num' || t === 'pct').length} numeric</strong> columns · <strong>{sheet.types.filter(t => t === 'cat').length} category</strong> columns detected
              </div>

              {/* Columns table */}
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Columns detected</p>
              <div className="overflow-x-auto mb-4 rounded-lg border border-gray-200 dark:border-gray-700">
                <table className="w-full text-[10px] border-collapse">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-700/80">
                      <th className="text-left px-3 py-2 font-semibold text-gray-600 dark:text-gray-300">Column</th>
                      <th className="text-left px-3 py-2 font-semibold text-gray-600 dark:text-gray-300">Type</th>
                      <th className="text-left px-3 py-2 font-semibold text-gray-600 dark:text-gray-300">Sample</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sheet.headers.map((h, i) => {
                      const badge = getTypeBadge(sheet.types[i]);
                      const isLabel = i === labelIdx;
                      const isVal1  = i === val1Idx;
                      const isVal2  = showVal2 && val2Idx !== '' && i === Number(val2Idx);
                      return (
                        <tr key={i} className={`border-t border-gray-100 dark:border-gray-700/50
                          ${isLabel ? 'bg-amber-50 dark:bg-amber-900/20' : ''}
                          ${isVal1  ? 'bg-blue-50  dark:bg-blue-900/20'  : ''}
                          ${isVal2  ? 'bg-teal-50  dark:bg-teal-900/20'  : ''}`}>
                          <td className="px-3 py-1.5 font-medium text-gray-800 dark:text-gray-200">
                            {h}
                            {isLabel && <span className="ml-1 text-[8px] font-bold text-amber-700 bg-amber-200 dark:bg-amber-800/60 dark:text-amber-300 px-1 py-0.5 rounded">LABEL</span>}
                            {isVal1  && <span className="ml-1 text-[8px] font-bold text-blue-700 bg-blue-200 dark:bg-blue-800/60 dark:text-blue-300 px-1 py-0.5 rounded">VAL 1</span>}
                            {isVal2  && <span className="ml-1 text-[8px] font-bold text-teal-700 bg-teal-200 dark:bg-teal-800/60 dark:text-teal-300 px-1 py-0.5 rounded">VAL 2</span>}
                          </td>
                          <td className="px-3 py-1.5">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${badge.cls}`}>{badge.label}</span>
                          </td>
                          <td className="px-3 py-1.5 text-gray-500 dark:text-gray-400 truncate max-w-[120px]">
                            {String(sheet.dRows.slice(0, 2).map(r => r[i]).filter(Boolean).join(', ')).slice(0, 30)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Column selectors */}
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 block">Label column (X-axis)</label>
                  <select value={labelIdx} onChange={e => setLabelIdx(Number(e.target.value))} className={selectCls}>
                    {sheet.headers.map((h, i) => <option key={i} value={i}>{h} [{sheet.types[i]}]</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 block">Value column 1 *</label>
                  <select value={val1Idx} onChange={e => setVal1Idx(Number(e.target.value))} className={selectCls}>
                    {sheet.headers.map((h, i) => <option key={i} value={i}>{h} [{sheet.types[i]}]</option>)}
                  </select>
                </div>
              </div>

              {/* Value 2 — hidden behind + button */}
              {!showVal2 ? (
                <button
                  onClick={() => {
                    setShowVal2(true);
                    const n2 = sheet.types.findIndex((t, i) => (t === 'num' || t === 'pct') && i !== val1Idx);
                    setVal2Idx(n2 >= 0 ? n2 : 0);
                  }}
                  className="flex items-center gap-1.5 text-[11px] font-medium text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors mb-4 group"
                >
                  <div className="w-5 h-5 rounded-full border border-gray-300 dark:border-gray-600 group-hover:border-red-500 group-hover:bg-red-50 dark:group-hover:bg-red-900/20 flex items-center justify-center transition-colors">
                    <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <line x1="6" y1="2" x2="6" y2="10"/><line x1="2" y1="6" x2="10" y2="6"/>
                    </svg>
                  </div>
                  Add second value column (optional)
                </button>
              ) : (
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Value column 2 (optional)</label>
                    <button onClick={() => { setShowVal2(false); setVal2Idx(''); }}
                      className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-red-500 transition-colors">
                      <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <line x1="2" y1="2" x2="10" y2="10"/><line x1="10" y1="2" x2="2" y2="10"/>
                      </svg>
                      Remove
                    </button>
                  </div>
                  <select value={val2Idx} onChange={e => setVal2Idx(e.target.value === '' ? '' : Number(e.target.value))} className={selectCls}>
                    <option value="">— None —</option>
                    {sheet.headers.map((h, i) => <option key={i} value={i}>{h} [{sheet.types[i]}]</option>)}
                  </select>
                </div>
              )}

              {/* Live preview */}
              <div className={`rounded-lg px-3 py-2.5 text-[11px] mb-4 border ${validRowCount === 0 ? 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-700 text-red-600 dark:text-red-400' : 'bg-gray-50 dark:bg-gray-700/40 border-gray-200 dark:border-gray-600'}`}>
                <div className="font-semibold mb-1 text-gray-700 dark:text-gray-200">Chart will use:</div>
                <div className="space-y-0.5 text-gray-600 dark:text-gray-400">
                  <div>🏷 <span className="font-medium text-gray-800 dark:text-gray-200">Label:</span> {sheet.headers[labelIdx]}</div>
                  <div>📊 <span className="font-medium text-gray-800 dark:text-gray-200">Value 1:</span> {sheet.headers[val1Idx]}</div>
                  {showVal2 && val2Idx !== '' && <div>📈 <span className="font-medium text-gray-800 dark:text-gray-200">Value 2:</span> {sheet.headers[Number(val2Idx)]}</div>}
                  <div className={`font-semibold mt-1 ${validRowCount === 0 ? 'text-red-500' : 'text-green-600 dark:text-green-400'}`}>
                    {validRowCount === 0 ? '⚠ No valid rows — pick a numeric Value column' : `✓ ${validRowCount} rows ready to chart`}
                  </div>
                </div>
              </div>

              {/* Chart type */}
              <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 block">Chart type</label>
              <div className="grid grid-cols-4 gap-1.5 mb-3">
                {CHART_TYPES.map(ct => (
                  <button key={ct.t} onClick={() => setChartType(ct.t)}
                    className={`border rounded-lg py-2 text-center cursor-pointer transition-all
                      ${chartType === ct.t ? 'border-red-500 bg-red-50 dark:bg-red-900/20' : 'border-gray-200 dark:border-gray-600 hover:border-red-300 bg-white dark:bg-gray-700'}`}>
                    <div className="text-base mb-0.5">{ct.i}</div>
                    <div className="text-[9px] font-semibold text-gray-600 dark:text-gray-300">{ct.n}</div>
                  </button>
                ))}
              </div>

              {/* Name + Folder */}
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 block">Dataset name</label>
                  <input value={dsName} onChange={e => setDsName(e.target.value)} placeholder="e.g. April 2025"
                    className="w-full text-xs px-3 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:border-red-500 transition-colors" />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 block">Save to folder</label>
                  <FolderPicker
                    folders={folders}
                    value={folderId}
                    onChange={setFolderId}
                    onNewFolder={onNewFolder}
                  />
                </div>
              </div>

              {/* Color */}
              <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 block">Color</label>
              <div className="flex gap-2 mb-4">
                {COLOR_OPTIONS.map(c => (
                  <button key={c} onClick={() => setColor(c)}
                    className={`w-6 h-6 rounded-full border-2 transition-all ${color === c ? 'border-gray-800 dark:border-white scale-110 shadow-md' : 'border-transparent hover:scale-110'}`}
                    style={{ background: COLOR_HEX[c] }} title={c} />
                ))}
              </div>

              {error && <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg px-3 py-2 text-[11px] text-red-600 dark:text-red-400 mb-3">⚠ {error}</div>}
              <div className="flex gap-2">
                <button onClick={handleGenerate} disabled={loading || validRowCount === 0}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors">
                  {loading ? 'Generating…' : `Generate chart (${validRowCount} rows)`}
                </button>
                <button onClick={() => { setStep('drop'); setSheet(null); sheetRef.current = null; setError(''); setShowVal2(false); }}
                  className="px-4 py-2.5 border border-gray-300 dark:border-gray-500 text-gray-600 dark:text-gray-300 text-sm rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  Reset
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}