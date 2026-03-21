'use client';
// src/components/UploadModal.tsx
import { useState, useRef, useCallback } from 'react';
import { CHART_TYPES, ChartType, ColorKey, COLOR_MAP } from '@/types';
import { parseExcelBuffer, getBestLabelIndex, getBestValueIndex, extractData } from '@/lib/parseSheet';
import { datasetApi, folderApi } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

const COLORS: ColorKey[] = ['red','rose','orange','amber','teal','blue','purple','green'];
const COL_HEX: Record<ColorKey, string> = {
  red:'#DC2626',rose:'#F87171',orange:'#F97316',amber:'#D97706',
  teal:'#14B8A6',blue:'#3B82F6',purple:'#8B5CF6',green:'#22C55E',
};

interface Props { open: boolean; onClose: () => void; }

export default function UploadModal({ open, onClose }: Props) {
  const { addDataset, addFolder, folders } = useAppStore();
  const fileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<'drop' | 'config'>('drop');
  const [dragging, setDragging] = useState(false);
  const [parsed, setParsed] = useState<ReturnType<typeof parseExcelBuffer> | null>(null);
  const [labelIdx, setLabelIdx] = useState(0);
  const [val1Idx, setVal1Idx] = useState(0);
  const [val2Idx, setVal2Idx] = useState(-1);
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [color, setColor] = useState<ColorKey>('red');
  const [dsName, setDsName] = useState('');
  const [folderId, setFolderId] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  function reset() {
    setStep('drop');
    setParsed(null);
    setLabelIdx(0); setVal1Idx(0); setVal2Idx(-1);
    setChartType('bar'); setColor('red');
    setDsName(''); setFolderId(''); setNewFolderName('');
    setShowNewFolder(false); setError('');
    if (fileRef.current) fileRef.current.value = '';
  }

  function handleClose() { reset(); onClose(); }

  const processFile = useCallback((file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['xlsx','xls','csv'].includes(ext)) { setError('Use .xlsx, .xls, or .csv'); return; }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const buf = e.target!.result as ArrayBuffer;
        const p = parseExcelBuffer(buf, file.name);
        setParsed(p);
        const li = getBestLabelIndex(p.headers, p.types);
        const v1 = getBestValueIndex(p.types, li);
        const v2 = getBestValueIndex(p.types, v1);
        setLabelIdx(li); setVal1Idx(v1 >= 0 ? v1 : 0); setVal2Idx(v2 >= 0 ? v2 : -1);
        setDsName(p.fileTitle || file.name.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' '));
        setStep('config');
      } catch (err) {
        setError((err as Error).message || 'Could not read file');
      }
    };
    reader.readAsArrayBuffer(file);
  }, []);

  async function createFolder() {
    if (!newFolderName.trim()) return;
    const f = await folderApi.create(newFolderName.trim());
    addFolder(f);
    setFolderId(f.id);
    setNewFolderName('');
    setShowNewFolder(false);
  }

  async function handleGenerate() {
    if (!parsed) return;
    setError('');
    const { labels, values1, values2 } = extractData(parsed.dataRows, labelIdx, val1Idx, val2Idx);
    if (!labels.length) { setError('No valid data found. Check your column selections.'); return; }
    setSaving(true);
    try {
      const ds = await datasetApi.create({
        name: dsName || parsed.filename,
        filename: parsed.filename,
        fileTitle: parsed.fileTitle,
        chartType, color,
        col1: parsed.headers[val1Idx],
        col2: val2Idx >= 0 ? parsed.headers[val2Idx] : '',
        rowCount: labels.length,
        labels, values1,
        values2: val2Idx >= 0 ? values2 : [],
        top10: false,
        folderId: folderId || null,
      });
      addDataset(ds);
      toast(`"${dsName || parsed!.filename}" added — ${labels.length} rows.`, 'success');
      handleClose();
    } catch (err) {
      const msg = (err as Error).message || 'Failed to save dataset';
      setError(msg);
      toast(msg, 'error');
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,.5)' }} onClick={handleClose}>
      <div
        className="rounded-xl border w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
        style={{ background: 'var(--bg)', borderColor: 'var(--bdr2)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b flex-shrink-0" style={{ borderColor: 'var(--bdr)' }}>
          <span className="text-sm font-semibold" style={{ color: 'var(--t1)' }}>
            {step === 'drop' ? 'Upload Dataset' : (parsed?.fileTitle || parsed?.filename || 'Configure Chart')}
          </span>
          <button onClick={handleClose} className="text-lg leading-none" style={{ color: 'var(--t3)', background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
        </div>

        <div className="overflow-y-auto p-5 flex-1">
          {error && <div className="text-xs mb-3 p-2.5 rounded-lg" style={{ background: 'rgba(220,38,38,.08)', color: '#DC2626', border: '1px solid rgba(220,38,38,.2)' }}>{error}</div>}

          {/* ── Step: Drop ── */}
          {step === 'drop' && (
            <>
              <div
                className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all mb-4"
                style={{ borderColor: dragging ? '#DC2626' : 'var(--bdr2)', background: dragging ? 'rgba(220,38,38,.04)' : 'var(--bg)' }}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) processFile(f); }}
                onClick={() => fileRef.current?.click()}
              >
                <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) processFile(f); }} />
                <div className="w-10 h-10 rounded-xl mx-auto mb-3 flex items-center justify-center" style={{ background: 'rgba(220,38,38,.1)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                </div>
                <div className="text-sm font-semibold mb-1" style={{ color: 'var(--t1)' }}>Drop file or click to browse</div>
                <div className="text-xs" style={{ color: 'var(--t3)' }}><b style={{ color: '#DC2626' }}>.xlsx</b> &nbsp; <b style={{ color: '#DC2626' }}>.xls</b> &nbsp; <b style={{ color: '#DC2626' }}>.csv</b></div>
              </div>
              <div className="text-xs p-3 rounded-lg leading-relaxed" style={{ background: 'var(--bg3)', color: 'var(--t3)' }}>
                <b style={{ color: 'var(--t2)' }}>Format handled automatically:</b><br />
                Row 1: Title (e.g. "July 2025 Investment Records") → skipped<br />
                Row 2: Column headers · Row 3+: Data · ₱ and commas stripped
              </div>
            </>
          )}

          {/* ── Step: Config ── */}
          {step === 'config' && parsed && (
            <>
              {/* Detection banners */}
              {parsed.hasTitleRow && (
                <div className="text-xs mb-3 p-2.5 rounded-lg" style={{ background: 'rgba(16,185,129,.08)', border: '1px solid rgba(16,185,129,.2)', color: '#6EE7B7' }}>
                  <b>✓ Title row skipped:</b> "{parsed.fileTitle}" — {parsed.dataRows.length} rows loaded
                </div>
              )}
              <div className="text-xs mb-4 p-2.5 rounded-lg" style={{ background: 'rgba(59,130,246,.06)', border: '1px solid rgba(59,130,246,.15)', color: '#93C5FD' }}>
                🔍 <b>{parsed.types.filter(t=>t==='num'||t==='pct').length} numeric</b> · <b>{parsed.types.filter(t=>t==='cat').length} category</b> columns detected
              </div>

              {/* Column selectors */}
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--t2)' }}>Label column (X-axis)</label>
                  <select className="input-base" value={labelIdx} onChange={(e) => setLabelIdx(+e.target.value)}>
                    {parsed.headers.map((h, i) => <option key={i} value={i}>{h} [{parsed.types[i]}]</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--t2)' }}>Value column 1 *</label>
                  <select className="input-base" value={val1Idx} onChange={(e) => setVal1Idx(+e.target.value)}>
                    {parsed.headers.map((h, i) => <option key={i} value={i}>{h} [{parsed.types[i]}]</option>)}
                  </select>
                </div>
              </div>
              <div className="mb-4">
                <label className="block text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--t2)' }}>Value column 2 (optional)</label>
                <select className="input-base" value={val2Idx} onChange={(e) => setVal2Idx(+e.target.value)}>
                  <option value={-1}>— None —</option>
                  {parsed.headers.map((h, i) => <option key={i} value={i}>{h} [{parsed.types[i]}]</option>)}
                </select>
              </div>

              {/* Chart type */}
              <label className="block text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--t2)' }}>Chart type</label>
              <div className="grid grid-cols-4 gap-1.5 mb-4">
                {CHART_TYPES.map(({ type, label, icon }) => (
                  <button
                    key={type}
                    onClick={() => setChartType(type)}
                    className="rounded-lg p-2 text-center text-[9px] font-bold border transition-all"
                    style={{ borderColor: chartType === type ? '#DC2626' : 'var(--bdr2)', background: chartType === type ? 'rgba(220,38,38,.08)' : 'var(--bg3)', color: 'var(--t2)', cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    <div className="text-base mb-0.5">{icon}</div>
                    {label}
                  </button>
                ))}
              </div>

              {/* Name + folder */}
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--t2)' }}>Dataset name</label>
                  <input className="input-base" type="text" value={dsName} onChange={(e) => setDsName(e.target.value)} placeholder="e.g. July 2025" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--t2)' }}>Folder</label>
                  <div className="flex gap-1.5">
                    <select className="input-base flex-1" value={folderId} onChange={(e) => setFolderId(e.target.value)}>
                      <option value="">No folder</option>
                      {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                    </select>
                    <button onClick={() => setShowNewFolder(!showNewFolder)} className="px-2 py-1 rounded-md text-[10px] border flex-shrink-0" style={{ borderColor: 'var(--bdr2)', color: 'var(--t2)', background: 'var(--bg3)', cursor: 'pointer', fontFamily: 'inherit' }}>+</button>
                  </div>
                  {showNewFolder && (
                    <div className="flex gap-1 mt-1.5">
                      <input className="input-base flex-1 text-xs" placeholder="Folder name" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && createFolder()} />
                      <button onClick={createFolder} className="px-2 py-1 rounded-md text-[10px] flex-shrink-0" style={{ background: '#DC2626', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>Save</button>
                    </div>
                  )}
                </div>
              </div>

              {/* Color */}
              <label className="block text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--t2)' }}>Color</label>
              <div className="flex gap-1.5 flex-wrap mb-5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className="w-5 h-5 rounded-full border-2 transition-all"
                    style={{ background: COL_HEX[c], borderColor: color === c ? 'var(--t1)' : 'transparent', cursor: 'pointer' }}
                  />
                ))}
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Button variant="primary" size="md" className="flex-1" onClick={handleGenerate} loading={saving}>Generate chart</Button>
                <Button variant="secondary" size="md" onClick={reset}>Reset</Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
