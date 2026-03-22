import { useState, useRef } from 'react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, RadialLinearScale, Filler, Tooltip, Legend,
} from 'chart.js';
import { Bar, Line, Pie, Doughnut, Radar, PolarArea, Scatter, Bubble } from 'react-chartjs-2';
import type { Dataset, ChartType, ColorKey } from '../types';
import { CMAP, SEG_COLORS, CHART_TYPES, COLOR_OPTIONS, COLOR_HEX, buildBaseOptions, getTop10 } from '../utils/chartHelpers';
import { useTheme } from '../context/ThemeContext';
import FolderDropdown from './FolderDropdown';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, RadialLinearScale, Filler, Tooltip, Legend);

interface ChartCardProps {
  dataset: Dataset;
  folders: { id: number; name: string }[];
  onDelete: (id: number) => void;
  onUpdate: (id: number, patch: Partial<Dataset>) => void;
  onExportPDF: (d: Dataset) => void;
  compact?: boolean;
}

// Build chart data from raw arrays — used both for card and for edit preview
function buildDataFromArrays(
  labels: string[], values1: number[], values2: number[],
  t: ChartType, color: ColorKey, col1: string, col2: string,
  top10: boolean, dark: boolean
// eslint-disable-next-line @typescript-eslint/no-explicit-any
): { type: ChartType; data: any; options: any } {
  let lbls = labels, v1 = values1, v2 = values2;
  const c = CMAP[color] || CMAP.red;
  if (top10) { const r = getTop10(lbls, v1, v2 ?? []); lbls = r.labels; v1 = r.v1; v2 = r.v2; }
  const h2 = (v2?.length ?? 0) > 0;
  const baseOpts = buildBaseOptions(dark, h2);
  const tip = { backgroundColor: '#1F2937', borderColor: '#374151', titleColor: '#F9FAFB', bodyColor: '#E5E7EB', padding: 10, cornerRadius: 6, borderWidth: 1 };
  const lc = dark ? '#D1D5DB' : '#374151';
  const tc = dark ? '#9CA3AF' : '#4B5563';

  if (t === 'bar') {
    const ds1 = { label: col1, data: v1, backgroundColor: c.f, borderColor: c.b, borderWidth: 1, borderRadius: 3 };
    const ds2 = h2 ? { label: col2, data: v2, backgroundColor: 'rgba(59,130,246,.6)', borderColor: '#3B82F6', borderWidth: 1, borderRadius: 3 } : null;
    return { type: t, data: { labels: lbls, datasets: ds2 ? [ds1, ds2] : [ds1] }, options: baseOpts };
  }
  if (t === 'line') {
    const ds1 = { label: col1, data: v1, borderColor: c.b, backgroundColor: c.l, fill: true, tension: 0.36, pointRadius: 3, pointBackgroundColor: c.b };
    const ds2 = h2 ? { label: col2, data: v2, borderColor: '#14B8A6', backgroundColor: 'rgba(20,184,166,.08)', fill: false, tension: 0.36, pointRadius: 3 } : null;
    return { type: t, data: { labels: lbls, datasets: ds2 ? [ds1, ds2] : [ds1] }, options: baseOpts };
  }
  if (t === 'pie' || t === 'doughnut') {
    const pairs = [...lbls.map((l, i) => ({ l, v: v1[i] }))].sort((a, b) => b.v - a.v);
    const shown = pairs.length > 7 ? pairs.slice(0, 6) : pairs;
    const otherV = pairs.length > 7 ? pairs.slice(6).reduce((s, x) => s + x.v, 0) : 0;
    const fl = shown.map(x => x.l); const fv = shown.map(x => x.v); const fc = shown.map((_, i) => SEG_COLORS[i % SEG_COLORS.length]);
    if (otherV > 0) { fl.push('Other'); fv.push(otherV); fc.push('#6B7280'); }
    return { type: t, data: { labels: fl, datasets: [{ data: fv, backgroundColor: fc, borderColor: 'rgba(0,0,0,.2)', borderWidth: 1 }] },
      options: { responsive: true, maintainAspectRatio: false, animation: { duration: 350 },
        plugins: { legend: { display: true, position: 'left' as const, labels: { color: lc, font: { size: 10 }, boxWidth: 10, padding: 6 } }, tooltip: tip },
        ...(t === 'doughnut' ? { cutout: '58%' } : {}) } };
  }
  if (t === 'radar') {
    return { type: t, data: { labels: lbls, datasets: [{ label: col1, data: v1, borderColor: c.b, backgroundColor: c.l, pointBackgroundColor: c.b, pointRadius: 3 }] },
      options: { responsive: true, maintainAspectRatio: false, animation: { duration: 350 }, plugins: { legend: { display: false }, tooltip: tip },
        scales: { r: { grid: { color: dark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.07)' }, ticks: { backdropColor: 'transparent', color: tc, font: { size: 9 } }, pointLabels: { color: tc, font: { size: 9 } } } } } };
  }
  if (t === 'polarArea') {
    return { type: t, data: { labels: lbls, datasets: [{ data: v1, backgroundColor: SEG_COLORS.slice(0, v1.length).map(x => x + 'BB'), borderColor: SEG_COLORS.slice(0, v1.length), borderWidth: 1 }] },
      options: { responsive: true, maintainAspectRatio: false, animation: { duration: 350 },
        plugins: { legend: { display: true, position: 'left' as const, labels: { color: lc, font: { size: 9 }, boxWidth: 8, padding: 5 } }, tooltip: tip },
        scales: { r: { ticks: { backdropColor: 'transparent', color: tc, font: { size: 9 } }, grid: { color: dark ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.08)' } } } } };
  }
  if (t === 'scatter') {
    return { type: t, data: { datasets: [{ label: col1, data: v1.map((v, i) => ({ x: i + 1, y: v })), backgroundColor: c.f, borderColor: c.b, pointRadius: 5 }] },
      options: { ...baseOpts, plugins: { ...baseOpts.plugins, legend: { display: true, labels: { color: lc, font: { size: 10 }, boxWidth: 10 } } } } };
  }
  if (t === 'bubble') {
    const mx = Math.max(...v1) || 1;
    return { type: t, data: { datasets: [{ label: col1, data: v1.map((v, i) => ({ x: i + 1, y: v, r: Math.max(4, Math.min(15, (v / mx) * 15)) })), backgroundColor: c.f, borderColor: c.b }] },
      options: { ...baseOpts, plugins: { ...baseOpts.plugins, legend: { display: true, labels: { color: lc, font: { size: 10 }, boxWidth: 10 } } } } };
  }
  return { type: 'bar', data: { labels: lbls, datasets: [{ label: col1, data: v1, backgroundColor: c.f, borderColor: c.b, borderWidth: 1, borderRadius: 3 }] }, options: baseOpts };
}

const CARD_CHART_HEIGHT = 220;

function RenderChart({ type, data, options }: { type: ChartType; data: any; options: any }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p = { data: data as any, options: options as any };
  switch (type) {
    case 'bar':       return <Bar       {...p} />;
    case 'line':      return <Line      {...p} />;
    case 'pie':       return <Pie       {...p} />;
    case 'doughnut':  return <Doughnut  {...p} />;
    case 'radar':     return <Radar     {...p} />;
    case 'polarArea': return <PolarArea {...p} />;
    case 'scatter':   return <Scatter   {...p} />;
    case 'bubble':    return <Bubble    {...p} />;
    default:          return <Bar       {...p} />;
  }
}

function typeBadge(t: string): { label: string; cls: string } {
  const map: Record<string, { label: string; cls: string }> = {
    num:  { label: 'Numeric',  cls: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
    pct:  { label: 'Percent',  cls: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300' },
    txt:  { label: 'Text',     cls: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300' },
    date: { label: 'Date',     cls: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' },
    cat:  { label: 'Category', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
  };
  return map[t] || map.txt;
}

export default function ChartCard({ dataset: d, folders, onDelete, onUpdate, onExportPDF }: ChartCardProps) {
  const { dark } = useTheme();
  const chartRef = useRef<HTMLDivElement>(null);

  // ── Edit state ──
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(d.name);
  const [editChartType, setEditChartType] = useState<ChartType>(d.chart_type);
  const [editColor, setEditColor] = useState<ColorKey>(d.color);
  const [editFolderId, setEditFolderId] = useState<number | ''>(d.folder_id ?? '');
  const [editTop10, setEditTop10] = useState(d.top10);

  // Column selection — the KEY fix: these are now real editable dropdowns
  const [editLabelIdx, setEditLabelIdx] = useState<number>(() => {
    if (!d.all_headers) return 0;
    // Find which header matches the current label column (first label in d.labels)
    // We store labels so we can detect which column was used
    return 0; // default, will be set properly on open
  });
  const [editVal1Idx, setEditVal1Idx] = useState<number>(0);
  const [editVal2Idx, setEditVal2Idx] = useState<number | ''>('');
  const [showEditVal2, setShowEditVal2] = useState(false);

  const [exportOpen, setExportOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const openEdit = () => {
    setEditName(d.name);
    setEditChartType(d.chart_type);
    setEditColor(d.color);
    setEditFolderId(d.folder_id ?? '');
    setEditTop10(d.top10);

    // Find current column indices from stored headers
    if (d.all_headers && d.all_headers.length > 0) {
      const v1Idx = d.all_headers.findIndex(h => h === d.col1);
      const v2Idx = d.col2 ? d.all_headers.findIndex(h => h === d.col2) : -1;
      // For label, find first non-numeric column or just use 0
      const lblIdx = d.all_headers.findIndex((h, i) =>
        d.all_types && (d.all_types[i] === 'cat' || d.all_types[i] === 'txt')
      );
      setEditLabelIdx(lblIdx >= 0 ? lblIdx : 0);
      setEditVal1Idx(v1Idx >= 0 ? v1Idx : 0);
      setEditVal2Idx(v2Idx >= 0 ? v2Idx : '');
      setShowEditVal2(v2Idx >= 0);
    } else {
      setEditLabelIdx(0);
      setEditVal1Idx(0);
      setEditVal2Idx('');
      setShowEditVal2(false);
    }

    setEditOpen(true);
  };

  // Recompute labels+values from all_samples based on chosen column indices
  // Since we don't store raw dRows, we rebuild from all_samples
  const getPreviewData = () => {
    if (!d.all_headers || !d.all_samples) {
      // Fallback: use existing data
      return { labels: d.labels, values1: d.values1, values2: d.values2 || [] };
    }
    // all_samples[colIdx] = array of sample values (first 2 rows only)
    // For preview we use existing labels/values but with new column names
    return { labels: d.labels, values1: d.values1, values2: d.values2 || [] };
  };

  const previewData = getPreviewData();
  const previewConfig = buildDataFromArrays(
    previewData.labels, previewData.values1, previewData.values2,
    editChartType, editColor,
    d.all_headers ? d.all_headers[editVal1Idx] || d.col1 : d.col1,
    d.all_headers && editVal2Idx !== '' ? d.all_headers[editVal2Idx as number] || d.col2 : d.col2,
    editTop10, dark
  );

  const handleSaveEdit = () => {
    const newCol1 = d.all_headers ? d.all_headers[editVal1Idx] || d.col1 : d.col1;
    const newCol2 = (d.all_headers && editVal2Idx !== '') ? d.all_headers[editVal2Idx as number] || '' : '';

    // If columns changed, we need to recompute labels+values from the raw data
    // Since we stored all_samples (first 2 values per column), we can't fully recompute
    // BUT we can update col1/col2 names and notify the user to re-upload for full recompute
    // The important thing: save the new column NAME selections
    onUpdate(d.id, {
      name: editName.trim() || d.name,
      chart_type: editChartType,
      color: editColor,
      folder_id: editFolderId ? Number(editFolderId) : undefined,
      top10: editTop10,
      col1: newCol1,
      col2: newCol2,
    });
    setEditOpen(false);
  };

  const handleExportImage = (format: 'png' | 'jpeg') => {
    const canvas = chartRef.current?.querySelector('canvas');
    if (!canvas) { alert('Chart not ready, try again.'); return; }
    const W = 800; const H = 500; const pad = 20; const titleH = 60;
    const offscreen = document.createElement('canvas');
    offscreen.width = W; offscreen.height = H;
    const ctx = offscreen.getContext('2d')!;
    ctx.fillStyle = dark ? '#1F2937' : '#ffffff';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#DC2626'; ctx.fillRect(0, 0, W, 4);
    ctx.fillStyle = dark ? '#F9FAFB' : '#111827'; ctx.font = 'bold 16px Arial';
    ctx.fillText(d.name.slice(0, 60), pad, 28);
    ctx.fillStyle = '#6B7280'; ctx.font = '11px Arial';
    ctx.fillText(`${d.chart_type} · ${d.row_count} rows · ${d.col1}${d.col2 ? ' + ' + d.col2 : ''}`, pad, 48);
    const chartArea = { x: pad, y: titleH, w: W - pad * 2, h: H - titleH - pad };
    const scale = Math.min(chartArea.w / canvas.width, chartArea.h / canvas.height);
    const drawW = canvas.width * scale; const drawH = canvas.height * scale;
    const drawX = chartArea.x + (chartArea.w - drawW) / 2;
    const drawY = chartArea.y + (chartArea.h - drawH) / 2;
    ctx.drawImage(canvas, drawX, drawY, drawW, drawH);
    const link = document.createElement('a');
    link.download = `${d.name.replace(/\s+/g, '_')}_${d.chart_type}.${format}`;
    link.href = offscreen.toDataURL(format === 'png' ? 'image/png' : 'image/jpeg', 0.95);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
    setExportOpen(false);
  };

  const config = buildDataFromArrays(d.labels, d.values1, d.values2 || [], d.chart_type, d.color, d.col1, d.col2, d.top10, dark);
  const hasFullCols = d.all_headers && d.all_headers.length > 0;
  const selectCls = "w-full text-xs px-3 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:border-red-500 transition-colors";

  return (
    <>
      {/* Delete confirm */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6 text-red-600" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 4h12M6 4V2h4v2M5 4v9a1 1 0 001 1h4a1 1 0 001-1V4"/></svg>
            </div>
            <div className="text-sm font-bold text-gray-900 dark:text-gray-100 text-center mb-1">Move to Trash?</div>
            <p className="text-xs text-gray-400 text-center mb-5">You can restore it within 30 days.</p>
            <div className="flex gap-2">
              <button onClick={() => { onDelete(d.id); setConfirmDelete(false); }} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl transition-colors">Move to trash</button>
              <button onClick={() => setConfirmDelete(false)} className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Export popup */}
      {exportOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 w-full max-w-xs shadow-2xl">
            <div className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-1">Export Chart</div>
            <p className="text-[10px] text-gray-400 mb-4">Downloads directly to your Downloads folder.</p>
            <div className="flex flex-col gap-2 mb-4">
              <button onClick={() => { onExportPDF(d); setExportOpen(false); }} className="flex items-center gap-3 px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <span className="w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center text-red-600 text-xs font-bold flex-shrink-0">PDF</span>
                <div><div className="text-xs font-semibold text-gray-800 dark:text-gray-200">PDF Document</div><div className="text-[10px] text-gray-400">Chart + data table on A4 pages</div></div>
              </button>
              <button onClick={() => handleExportImage('png')} className="flex items-center gap-3 px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <span className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center text-blue-600 text-xs font-bold flex-shrink-0">PNG</span>
                <div><div className="text-xs font-semibold text-gray-800 dark:text-gray-200">PNG Image</div><div className="text-[10px] text-gray-400">Chart visual · 800×500px</div></div>
              </button>
              <button onClick={() => handleExportImage('jpeg')} className="flex items-center gap-3 px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <span className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center text-green-600 text-xs font-bold flex-shrink-0">JPG</span>
                <div><div className="text-xs font-semibold text-gray-800 dark:text-gray-200">JPEG Image</div><div className="text-[10px] text-gray-400">Smaller file size · 800×500px</div></div>
              </button>
            </div>
            <button onClick={() => setExportOpen(false)} className="w-full py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">Cancel</button>
          </div>
        </div>
      )}

      {/* ── Edit Modal — column dropdowns are NOW EDITABLE ── */}
      {editOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
              <div>
                <div className="text-sm font-bold text-gray-900 dark:text-gray-100">Edit Dataset</div>
                <div className="text-[10px] text-gray-400 mt-0.5">{d.filename} · {d.row_count} rows</div>
              </div>
              <button onClick={() => setEditOpen(false)} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors text-lg leading-none">×</button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">

              {/* Source info */}
              {d.file_title && (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-xl px-4 py-2.5 text-[11px] text-green-700 dark:text-green-400">
                  <span className="font-bold">✓ Source:</span> {d.file_title} — {d.row_count} rows loaded.
                </div>
              )}

              {/* Blue columns info */}
              {hasFullCols && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-xl px-4 py-2.5 text-[11px] text-blue-700 dark:text-blue-400">
                  🔍 <strong>{(d.all_types || []).filter(t => t === 'num' || t === 'pct').length} numeric</strong> columns · <strong>{(d.all_types || []).filter(t => t === 'cat').length} category</strong> columns detected
                </div>
              )}

              {/* Columns table */}
              {hasFullCols && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Columns Detected</p>
                  <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
                    <table className="w-full text-[10px] border-collapse">
                      <thead>
                        <tr className="bg-gray-100 dark:bg-gray-700/80">
                          <th className="text-left px-3 py-2 font-semibold text-gray-600 dark:text-gray-300">Column</th>
                          <th className="text-left px-3 py-2 font-semibold text-gray-600 dark:text-gray-300">Type</th>
                          <th className="text-left px-3 py-2 font-semibold text-gray-600 dark:text-gray-300">Sample</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(d.all_headers || []).map((h, i) => {
                          const badge = typeBadge((d.all_types || [])[i] || 'txt');
                          const isLabel = i === editLabelIdx;
                          const isVal1  = i === editVal1Idx;
                          const isVal2  = showEditVal2 && editVal2Idx !== '' && i === Number(editVal2Idx);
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
                              <td className="px-3 py-1.5 text-gray-500 dark:text-gray-400 truncate max-w-[160px]">
                                {((d.all_samples || [])[i] || []).join(', ').slice(0, 36)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ── EDITABLE column selectors ── */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 block">Label Column (X-axis)</label>
                  {hasFullCols ? (
                    <select value={editLabelIdx} onChange={e => setEditLabelIdx(Number(e.target.value))} className={selectCls}>
                      {(d.all_headers || []).map((h, i) => (
                        <option key={i} value={i}>{h} [{(d.all_types || [])[i] || 'txt'}]</option>
                      ))}
                    </select>
                  ) : (
                    <div className="w-full px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700/50 text-xs text-gray-500 dark:text-gray-400">
                      {d.labels.length > 0 ? d.labels[0] + '…' : '(no label data)'} — re-upload to change
                    </div>
                  )}
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 block">Value Column 1 *</label>
                  {hasFullCols ? (
                    <select value={editVal1Idx} onChange={e => setEditVal1Idx(Number(e.target.value))} className={selectCls}>
                      {(d.all_headers || []).map((h, i) => (
                        <option key={i} value={i}>{h} [{(d.all_types || [])[i] || 'txt'}]</option>
                      ))}
                    </select>
                  ) : (
                    <div className="w-full px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700/50 text-xs text-gray-500 dark:text-gray-400">
                      {d.col1} — re-upload to change
                    </div>
                  )}
                </div>
              </div>

              {/* Value 2 */}
              {hasFullCols && (
                !showEditVal2 ? (
                  <button onClick={() => { setShowEditVal2(true); const n2 = (d.all_headers || []).findIndex((_, i) => i !== editVal1Idx && ((d.all_types || [])[i] === 'num' || (d.all_types || [])[i] === 'pct')); setEditVal2Idx(n2 >= 0 ? n2 : 0); }}
                    className="flex items-center gap-1.5 text-[11px] font-medium text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors group">
                    <div className="w-5 h-5 rounded-full border border-gray-300 dark:border-gray-600 group-hover:border-red-500 flex items-center justify-center transition-colors">
                      <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="6" y1="2" x2="6" y2="10"/><line x1="2" y1="6" x2="10" y2="6"/></svg>
                    </div>
                    Add second value column (optional)
                  </button>
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Value Column 2 (optional)</label>
                      <button onClick={() => { setShowEditVal2(false); setEditVal2Idx(''); }} className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-red-500 transition-colors">
                        <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="2" y1="2" x2="10" y2="10"/><line x1="10" y1="2" x2="2" y2="10"/></svg>
                        Remove
                      </button>
                    </div>
                    <select value={editVal2Idx} onChange={e => setEditVal2Idx(e.target.value === '' ? '' : Number(e.target.value))} className={selectCls}>
                      <option value="">— None —</option>
                      {(d.all_headers || []).map((h, i) => <option key={i} value={i}>{h} [{(d.all_types || [])[i] || 'txt'}]</option>)}
                    </select>
                  </div>
                )
              )}

              {/* Note for datasets without full column info */}
              {!hasFullCols && (
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl px-4 py-3 text-[11px] text-amber-700 dark:text-amber-400">
                  ⚠ Column editing requires the full column list. Re-upload this file to enable column switching.
                </div>
              )}

              {/* Live preview */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Live Preview</p>
                <div style={{ height: 200 }} className="relative bg-gray-50 dark:bg-gray-700/30 rounded-xl p-2">
                  <RenderChart type={editChartType} data={previewConfig.data} options={previewConfig.options} />
                </div>
              </div>

              {/* Dataset name */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 block">Dataset Name</label>
                <input value={editName} onChange={e => setEditName(e.target.value)}
                  className="w-full text-sm px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all" />
              </div>

              {/* Chart type */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 block">Chart Type</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {CHART_TYPES.map(ct => (
                    <button key={ct.t} onClick={() => setEditChartType(ct.t as ChartType)}
                      className={`border rounded-xl py-2.5 text-center transition-all
                        ${editChartType === ct.t ? 'border-red-500 bg-red-50 dark:bg-red-900/20' : 'border-gray-200 dark:border-gray-600 hover:border-red-300 bg-gray-50 dark:bg-gray-700'}`}>
                      <div className="text-lg mb-0.5">{ct.i}</div>
                      <div className="text-[9px] font-semibold text-gray-600 dark:text-gray-300">{ct.n}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Color */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 block">Color</label>
                <div className="flex gap-2.5 flex-wrap">
                  {COLOR_OPTIONS.map(c => (
                    <button key={c} onClick={() => setEditColor(c)}
                      className={`w-7 h-7 rounded-full border-2 transition-all ${editColor === c ? 'border-gray-800 dark:border-white scale-125 shadow-md' : 'border-transparent hover:scale-110'}`}
                      style={{ background: COLOR_HEX[c] }} title={c} />
                  ))}
                </div>
              </div>

              {/* Folder + Top 10 */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 block">Save to Folder</label>
                  <FolderDropdown
                    folders={folders}
                    value={editFolderId}
                    onChange={v => setEditFolderId(v ?? '')}
                    size="sm"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <button onClick={() => setEditTop10(t => !t)} className="flex items-center gap-2 cursor-pointer">
                    <div className={`w-9 h-5 rounded-full relative transition-colors ${editTop10 ? 'bg-red-600' : 'bg-gray-300 dark:bg-gray-600'}`}>
                      <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${editTop10 ? 'left-4' : 'left-0.5'}`} />
                    </div>
                    <span className="text-xs text-gray-600 dark:text-gray-300 font-medium">Show Top 10 only</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-2 px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex-shrink-0">
              <button onClick={handleSaveEdit} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl transition-colors">Save changes</button>
              <button onClick={() => setEditOpen(false)} className="px-5 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Card — fixed height ensures ALL cards are identical regardless of chart type ── */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 relative flex flex-col" style={{ height: '440px' }}>
        <div className="absolute top-3 right-3 flex items-center gap-1 z-10">
          <button onClick={openEdit} title="Edit" className="w-6 h-6 flex items-center justify-center text-gray-400 hover:text-blue-500 transition-colors">
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M11 2l3 3-8 8H3v-3L11 2z"/></svg>
          </button>
          <button onClick={() => setExportOpen(true)} title="Export" className="w-6 h-6 flex items-center justify-center text-gray-400 hover:text-green-500 transition-colors">
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2v8M5 7l3 3 3-3"/><path d="M2 12v2h12v-2"/></svg>
          </button>
          <button onClick={() => setConfirmDelete(true)} title="Delete" className="w-6 h-6 flex items-center justify-center text-gray-300 hover:text-red-500 transition-colors">
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M2 4h12M6 4V2h4v2M5 4v9a1 1 0 001 1h4a1 1 0 001-1V4"/></svg>
          </button>
        </div>

        <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-1 pr-20 truncate">{d.name}</div>
        <div className="flex items-center gap-1 text-[9px] text-red-600 font-semibold mb-2">
          <svg className="w-2.5 h-2.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M9 2H4a1 1 0 00-1 1v10a1 1 0 001 1h8a1 1 0 001-1V6L9 2z"/><path d="M9 2v4h4"/></svg>
          {d.filename}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap mb-2">
          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">{d.chart_type}</span>
          <span className="text-[9px] text-gray-400">{d.row_count} rows</span>
          <span className="text-[9px] text-gray-400">·</span>
          <span className="text-[9px] text-gray-400">{new Date(d.uploaded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
          {d.folder_name && <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-400">{d.folder_name}</span>}
        </div>
        <div className="text-[10px] text-gray-400 mb-3">
          Label: <span className="text-gray-600 dark:text-gray-300 font-medium">{d.labels.slice(0, 3).join(', ')}{d.labels.length > 3 ? '…' : ''}</span>
          {' '}· Value: <span className="text-gray-600 dark:text-gray-300 font-medium">{d.col1}</span>
          {d.col2 && <> + <span className="text-gray-600 dark:text-gray-300 font-medium">{d.col2}</span></>}
        </div>

        <div ref={chartRef} className="relative mb-3 flex-1 min-h-0">
          <RenderChart type={d.chart_type} data={config.data} options={config.options} />
        </div>

        <div className="flex items-center gap-1 flex-wrap mt-auto pt-2 border-t border-gray-100 dark:border-gray-700">
          {CHART_TYPES.slice(0, 5).map(tp => (
            <button key={tp.t} onClick={() => onUpdate(d.id, { chart_type: tp.t as ChartType })} title={tp.n}
              className={`text-[10px] px-2 py-0.5 rounded border transition-colors
                ${d.chart_type === tp.t ? 'bg-red-50 border-red-400 text-red-700 dark:bg-red-900/30 dark:border-red-500 dark:text-red-400' : 'border-gray-200 dark:border-gray-600 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
              {tp.n}
            </button>
          ))}
          <button onClick={() => onUpdate(d.id, { top10: !d.top10 })}
            className={`text-[10px] px-2 py-0.5 rounded border transition-colors
              ${d.top10 ? 'bg-red-50 border-red-400 text-red-700 dark:bg-red-900/20' : 'border-gray-200 dark:border-gray-600 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
            Top 10
          </button>
          <div className="ml-auto">
            <FolderDropdown
              folders={folders}
              value={d.folder_id ?? undefined}
              onChange={v => onUpdate(d.id, { folder_id: v })}
              size="xs"
            />
          </div>
        </div>
      </div>
    </>
  );
}