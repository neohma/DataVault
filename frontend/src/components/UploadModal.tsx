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

export default function UploadModal({ folders, onClose, onGenerate, onNewFolder }: UploadModalProps) {
  const [step, setStep] = useState<'drop' | 'cfg'>('drop');
  const [dragging, setDragging] = useState(false);
  const [sheet, setSheet] = useState<ParsedSheet | null>(null);
  const [labelIdx, setLabelIdx] = useState(0);
  const [val1Idx, setVal1Idx] = useState(0);
  const [val2Idx, setVal2Idx] = useState<number | ''>('');
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [color, setColor] = useState<ColorKey>('red');
  const [dsName, setDsName] = useState('');
  const [folderId, setFolderId] = useState<number | ''>('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    try {
      const parsed = await parseFile(file);
      setSheet(parsed);
      setDsName(parsed.title || file.name.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' '));

      const li = parsed.headers.findIndex((h, i) =>
        NAME_KW.some(k => h.toLowerCase().includes(k)) && (parsed.types[i] === 'txt' || parsed.types[i] === 'cat')
      );
      const fallbackL = parsed.types.findIndex(t => t === 'txt' || t === 'date' || t === 'cat');
      const n1 = parsed.types.findIndex(t => t === 'num' || t === 'pct');
      const n2 = parsed.types.findIndex((t, i) => (t === 'num' || t === 'pct') && i !== n1);

      setLabelIdx(li >= 0 ? li : fallbackL >= 0 ? fallbackL : 0);
      setVal1Idx(n1 >= 0 ? n1 : 0);
      setVal2Idx(n2 >= 0 ? n2 : '');
      setFolderId(folders[0]?.id ?? '');
      setStep('cfg');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to parse file');
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0]; if (f) processFile(f);
  }, [folders]);

  const handleGenerate = async () => {
    if (!sheet) return;
    setError(''); setLoading(true);
    try {
      const labels: string[] = [], v1: number[] = [], v2: number[] = [];
      sheet.dRows.forEach(row => {
        const lv = row[labelIdx];
        if (!lv && lv !== 0) return;
        const n = parseFloat(String(row[val1Idx]).replace(/[₱,$, ]/g, ''));
        if (isNaN(n)) return;
        labels.push(String(lv)); v1.push(n);
        if (val2Idx !== '') {
          const n2 = parseFloat(String(row[val2Idx]).replace(/[₱,$, ]/g, ''));
          v2.push(isNaN(n2) ? 0 : n2);
        }
      });
      if (!labels.length) { setError('No valid numeric data found.'); setLoading(false); return; }

      // Build sample values for each column (first 2 non-empty values)
      const allSamples = sheet.headers.map((_, ci) =>
        sheet.dRows
          .map(r => String(r[ci] ?? '').trim())
          .filter(Boolean)
          .slice(0, 2)
      );

      await onGenerate({
        folder_id: folderId || null,
        name: dsName || sheet.filename,
        filename: sheet.filename,
        file_title: sheet.title,
        row_count: labels.length,
        col1: sheet.headers[val1Idx],
        col2: val2Idx !== '' ? sheet.headers[val2Idx] : '',
        chart_type: chartType,
        color,
        labels,
        values1: v1,
        values2: val2Idx !== '' ? v2 : [],
        // Store ALL column info for the edit modal
        all_headers: sheet.headers,
        all_types: sheet.types,
        all_samples: allSamples,
      });
      onClose();
    } catch {
      setError('Failed to save dataset.');
    } finally { setLoading(false); }
  };

  const addFolder = async () => {
    const name = prompt('New folder name:')?.trim();
    if (!name) return;
    const f = await onNewFolder(name);
    setFolderId(f.id);
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl w-full max-w-lg max-h-[88vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {step === 'drop' ? 'Upload Dataset' : (sheet?.title || sheet?.filename || 'Configure Chart')}
          </span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 text-xl leading-none">×</button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {step === 'drop' ? (
            <>
              <div
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all mb-3
                  ${dragging ? 'border-red-500 bg-red-50 dark:bg-red-900/10' : 'border-gray-300 dark:border-gray-600 hover:border-red-400 hover:bg-red-50/50 dark:hover:bg-red-900/10'}`}
              >
                <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={e => e.target.files?.[0] && processFile(e.target.files[0])} />
                <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <svg className="w-5 h-5 text-red-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                </div>
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1">Drop your file here or click to browse</p>
                <p className="text-xs text-gray-400"><span className="font-bold text-red-500">.xlsx</span> &nbsp; <span className="font-bold text-red-500">.xls</span> &nbsp; <span className="font-bold text-red-500">.csv</span></p>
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

              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1.5">Columns detected</p>
              <div className="overflow-x-auto mb-3">
                <table className="w-full text-[10px] border-collapse">
                  <thead><tr className="bg-gray-100 dark:bg-gray-700">
                    <th className="text-left px-2 py-1.5 font-semibold text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-600">Column</th>
                    <th className="text-left px-2 py-1.5 font-semibold text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-600">Type</th>
                    <th className="text-left px-2 py-1.5 font-semibold text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-600">Sample</th>
                  </tr></thead>
                  <tbody>
                    {sheet.headers.map((h, i) => {
                      const badge = getTypeBadge(sheet.types[i]);
                      return (
                        <tr key={i} className="border-b border-gray-100 dark:border-gray-700/50">
                          <td className="px-2 py-1 font-medium text-gray-800 dark:text-gray-200">{h}</td>
                          <td className="px-2 py-1"><span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${badge.cls}`}>{badge.label}</span></td>
                          <td className="px-2 py-1 text-gray-400 truncate max-w-[100px]">{String(sheet.dRows.slice(0,2).map(r=>r[i]).filter(Boolean).join(', ')).slice(0,24)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Column selectors */}
              <div className="grid grid-cols-2 gap-3 mb-2">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">Label column (X-axis)</label>
                  <select value={labelIdx} onChange={e => setLabelIdx(+e.target.value)} className="w-full text-xs px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:border-red-500">
                    {sheet.headers.map((h, i) => <option key={i} value={i}>{h} [{sheet.types[i]}]</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">Value column 1 *</label>
                  <select value={val1Idx} onChange={e => setVal1Idx(+e.target.value)} className="w-full text-xs px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:border-red-500">
                    {sheet.headers.map((h, i) => <option key={i} value={i}>{h} [{sheet.types[i]}]</option>)}
                  </select>
                </div>
              </div>
              <div className="mb-3">
                <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">Value column 2 (optional)</label>
                <select value={val2Idx} onChange={e => setVal2Idx(e.target.value === '' ? '' : +e.target.value)} className="w-full text-xs px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:border-red-500">
                  <option value="">— None —</option>
                  {sheet.headers.map((h, i) => <option key={i} value={i}>{h} [{sheet.types[i]}]</option>)}
                </select>
              </div>

              {/* Chart type */}
              <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1.5 block">Chart type</label>
              <div className="grid grid-cols-4 gap-1.5 mb-3">
                {CHART_TYPES.map(ct => (
                  <button key={ct.t} onClick={() => setChartType(ct.t)}
                    className={`border rounded-lg py-2 text-center cursor-pointer transition-all
                      ${chartType === ct.t ? 'border-red-500 bg-red-50 dark:bg-red-900/20' : 'border-gray-200 dark:border-gray-600 hover:border-red-300 bg-gray-50 dark:bg-gray-700'}`}>
                    <div className="text-base mb-0.5">{ct.i}</div>
                    <div className="text-[9px] font-semibold text-gray-600 dark:text-gray-300">{ct.n}</div>
                  </button>
                ))}
              </div>

              {/* Name + Folder */}
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">Dataset name</label>
                  <input value={dsName} onChange={e => setDsName(e.target.value)} placeholder="e.g. April 2025" className="w-full text-xs px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:border-red-500" />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">Save to folder</label>
                  <div className="flex gap-1.5">
                    <select value={folderId} onChange={e => setFolderId(+e.target.value)} className="flex-1 text-xs px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:border-red-500">
                      {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                    </select>
                    <button onClick={addFolder} className="text-[10px] px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 whitespace-nowrap">+ New</button>
                  </div>
                </div>
              </div>

              {/* Color */}
              <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1.5 block">Color</label>
              <div className="flex gap-2 mb-4">
                {COLOR_OPTIONS.map(c => (
                  <button key={c} onClick={() => setColor(c)}
                    className={`w-5 h-5 rounded-full border-2 transition-all ${color === c ? 'border-gray-800 dark:border-white scale-110' : 'border-transparent'}`}
                    style={{ background: COLOR_HEX[c] }} />
                ))}
              </div>

              {error && <p className="text-red-500 text-xs mb-2">{error}</p>}
              <div className="flex gap-2">
                <button onClick={handleGenerate} disabled={loading} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors">
                  {loading ? 'Generating…' : 'Generate chart'}
                </button>
                <button onClick={() => { setStep('drop'); setSheet(null); setError(''); }} className="px-4 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">Reset</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}