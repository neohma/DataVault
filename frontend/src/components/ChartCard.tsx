import { useState, useRef } from 'react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, RadialLinearScale, Filler, Tooltip, Legend,
} from 'chart.js';
import { Bar, Line, Pie, Doughnut, Radar, PolarArea, Scatter, Bubble } from 'react-chartjs-2';
import type { Dataset, ChartType, ColorKey } from '../types';
import { CMAP, SEG_COLORS, CHART_TYPES, COLOR_OPTIONS, COLOR_HEX, buildBaseOptions, getTop10 } from '../utils/chartHelpers';
import { useTheme } from '../context/ThemeContext';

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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildChartConfig(d: Dataset, dark: boolean): { type: ChartType; data: any; options: any } {
  let { labels, values1, values2, chart_type: t, color, col1, col2, top10 } = d;
  const c = CMAP[color] || CMAP.red;
  if (top10) { const r = getTop10(labels, values1, values2 ?? []); labels = r.labels; values1 = r.v1; values2 = r.v2; }
  const h2 = (values2?.length ?? 0) > 0;
  const baseOpts = buildBaseOptions(dark, h2);
  const tip = { backgroundColor: '#1F2937', borderColor: '#374151', titleColor: '#F9FAFB', bodyColor: '#E5E7EB', padding: 10, cornerRadius: 6, borderWidth: 1 };
  const lc = dark ? '#D1D5DB' : '#374151';
  const tc = dark ? '#9CA3AF' : '#4B5563';

  if (t === 'bar') {
    const ds1 = { label: col1, data: values1, backgroundColor: c.f, borderColor: c.b, borderWidth: 1, borderRadius: 3 };
    const ds2 = h2 ? { label: col2, data: values2, backgroundColor: 'rgba(59,130,246,.6)', borderColor: '#3B82F6', borderWidth: 1, borderRadius: 3 } : null;
    return { type: t, data: { labels, datasets: ds2 ? [ds1, ds2] : [ds1] }, options: baseOpts };
  }
  if (t === 'line') {
    const ds1 = { label: col1, data: values1, borderColor: c.b, backgroundColor: c.l, fill: true, tension: 0.36, pointRadius: 3, pointBackgroundColor: c.b };
    const ds2 = h2 ? { label: col2, data: values2, borderColor: '#14B8A6', backgroundColor: 'rgba(20,184,166,.08)', fill: false, tension: 0.36, pointRadius: 3 } : null;
    return { type: t, data: { labels, datasets: ds2 ? [ds1, ds2] : [ds1] }, options: baseOpts };
  }
  if (t === 'pie' || t === 'doughnut') {
    const pairs = [...labels.map((l, i) => ({ l, v: values1[i] }))].sort((a, b) => b.v - a.v);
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
    return { type: t, data: { labels, datasets: [{ label: col1, data: values1, borderColor: c.b, backgroundColor: c.l, pointBackgroundColor: c.b, pointRadius: 3 }] },
      options: { responsive: true, maintainAspectRatio: false, animation: { duration: 350 },
        plugins: { legend: { display: false }, tooltip: tip },
        scales: { r: { grid: { color: dark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.07)' }, ticks: { backdropColor: 'transparent', color: tc, font: { size: 9 } }, pointLabels: { color: tc, font: { size: 9 } } } } } };
  }
  if (t === 'polarArea') {
    return { type: t, data: { labels, datasets: [{ data: values1, backgroundColor: SEG_COLORS.slice(0, values1.length).map(x => x + 'BB'), borderColor: SEG_COLORS.slice(0, values1.length), borderWidth: 1 }] },
      options: { responsive: true, maintainAspectRatio: false, animation: { duration: 350 },
        plugins: { legend: { display: true, position: 'left' as const, labels: { color: lc, font: { size: 9 }, boxWidth: 8, padding: 5 } }, tooltip: tip },
        scales: { r: { ticks: { backdropColor: 'transparent', color: tc, font: { size: 9 } }, grid: { color: dark ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.08)' } } } } };
  }
  if (t === 'scatter') {
    return { type: t, data: { datasets: [{ label: col1, data: values1.map((v, i) => ({ x: i + 1, y: v })), backgroundColor: c.f, borderColor: c.b, pointRadius: 5 }] },
      options: { ...baseOpts, plugins: { ...baseOpts.plugins, legend: { display: true, labels: { color: lc, font: { size: 10 }, boxWidth: 10 } } } } };
  }
  if (t === 'bubble') {
    const mx = Math.max(...values1) || 1;
    return { type: t, data: { datasets: [{ label: col1, data: values1.map((v, i) => ({ x: i + 1, y: v, r: Math.max(4, Math.min(15, (v / mx) * 15)) })), backgroundColor: c.f, borderColor: c.b }] },
      options: { ...baseOpts, plugins: { ...baseOpts.plugins, legend: { display: true, labels: { color: lc, font: { size: 10 }, boxWidth: 10 } } } } };
  }
  return { type: 'bar', data: { labels, datasets: [{ label: col1, data: values1, backgroundColor: c.f, borderColor: c.b, borderWidth: 1, borderRadius: 3 }] }, options: baseOpts };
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

// Type badge helper matching fileParser
function typeBadge(t: string): { label: string; cls: string } {
  const map: Record<string, { label: string; cls: string }> = {
    num:  { label: 'Numeric',  cls: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'   },
    pct:  { label: 'Percent',  cls: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300' },
    txt:  { label: 'Text',     cls: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'   },
    date: { label: 'Date',     cls: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' },
    cat:  { label: 'Category', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
  };
  return map[t] || map.txt;
}

export default function ChartCard({ dataset: d, folders, onDelete, onUpdate, onExportPDF }: ChartCardProps) {
  const { dark } = useTheme();
  const chartRef = useRef<HTMLDivElement>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(d.name);
  const [editChartType, setEditChartType] = useState<ChartType>(d.chart_type);
  const [editColor, setEditColor] = useState<ColorKey>(d.color);
  const [editFolderId, setEditFolderId] = useState<number | ''>(d.folder_id ?? '');
  const [editTop10, setEditTop10] = useState(d.top10);

  const [exportOpen, setExportOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const openEdit = () => {
    setEditName(d.name);
    setEditChartType(d.chart_type);
    setEditColor(d.color);
    setEditFolderId(d.folder_id ?? '');
    setEditTop10(d.top10);
    setEditOpen(true);
  };

  const handleSaveEdit = () => {
    onUpdate(d.id, {
      name: editName.trim() || d.name,
      chart_type: editChartType,
      color: editColor,
      folder_id: editFolderId ? Number(editFolderId) : undefined,
      top10: editTop10,
    });
    setEditOpen(false);
  };

  // Export PNG/JPEG — chart visual ON TOP, then data table below
  const handleExportImage = (format: 'png' | 'jpeg') => {
    const chartCanvas = chartRef.current?.querySelector('canvas');
    if (!chartCanvas) { alert('Chart not ready, try again.'); return; }

    const scale = 2;
    const W = 900;
    const chartH = 320;
    const headerH = 80;
    const rowH = 28;
    const tableHeaderH = 30;
    const totalRows = d.labels.length;
    const tableH = tableHeaderH + totalRows * rowH + 20;
    const totalH = headerH + chartH + 24 + tableH + 32;

    const offscreen = document.createElement('canvas');
    offscreen.width = W * scale;
    offscreen.height = totalH * scale;
    const ctx = offscreen.getContext('2d')!;
    ctx.scale(scale, scale);

    // Background
    ctx.fillStyle = dark ? '#111827' : '#ffffff';
    ctx.fillRect(0, 0, W, totalH);

    // Red top bar
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(0, 0, W, 4);

    // Title block
    ctx.fillStyle = dark ? '#F9FAFB' : '#111827';
    ctx.font = 'bold 18px Arial';
    ctx.fillText(d.name.slice(0, 70), 24, 30);
    ctx.fillStyle = '#6B7280';
    ctx.font = '11px Arial';
    ctx.fillText(`${d.chart_type} chart  ·  ${d.row_count} rows  ·  Label: ${d.col1}${d.col2 ? '  +  Value 2: ' + d.col2 : ''}`, 24, 50);
    ctx.fillText(`File: ${d.filename}  ·  Exported: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`, 24, 66);

    // Draw the chart canvas scaled to fit
    const chartAspect = chartCanvas.width / chartCanvas.height;
    const chartDrawW = Math.min(W - 48, chartH * chartAspect);
    const chartDrawX = (W - chartDrawW) / 2;
    ctx.drawImage(chartCanvas, chartDrawX, headerH, chartDrawW, chartH);

    // Divider
    const tableY = headerH + chartH + 20;
    ctx.fillStyle = dark ? '#374151' : '#E5E7EB';
    ctx.fillRect(24, tableY - 4, W - 48, 1);

    // Table header
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(24, tableY, W - 48, tableHeaderH);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Arial';
    const col2exists = !!d.col2;
    const c1w = col2exists ? 300 : 500;
    ctx.fillText('#', 32, tableY + 20);
    ctx.fillText('Label', 60, tableY + 20);
    ctx.fillText(d.col1.slice(0, 28), 60 + c1w, tableY + 20);
    if (col2exists) ctx.fillText(d.col2.slice(0, 20), 60 + c1w + 160, tableY + 20);

    // Data rows
    d.labels.forEach((label, idx) => {
      const ry = tableY + tableHeaderH + idx * rowH;
      ctx.fillStyle = idx % 2 === 0 ? (dark ? '#1F2937' : '#ffffff') : (dark ? '#111827' : '#FEF2F2');
      ctx.fillRect(24, ry, W - 48, rowH);
      ctx.fillStyle = dark ? '#E5E7EB' : '#374151';
      ctx.font = '10px Arial';
      ctx.fillText(String(idx + 1), 32, ry + 19);
      // Clip label text
      ctx.save();
      ctx.beginPath(); ctx.rect(56, ry, c1w, rowH); ctx.clip();
      ctx.fillText(label, 60, ry + 19);
      ctx.restore();
      // Value 1
      ctx.save();
      ctx.beginPath(); ctx.rect(56 + c1w, ry, 160, rowH); ctx.clip();
      ctx.fillText(Number(d.values1[idx]).toLocaleString(), 60 + c1w, ry + 19);
      ctx.restore();
      // Value 2
      if (col2exists && d.values2?.[idx] !== undefined) {
        ctx.save();
        ctx.beginPath(); ctx.rect(56 + c1w + 160, ry, 160, rowH); ctx.clip();
        ctx.fillText(Number(d.values2[idx]).toLocaleString(), 60 + c1w + 164, ry + 19);
        ctx.restore();
      }
    });

    // Footer
    const footerY = tableY + tableHeaderH + totalRows * rowH + 12;
    ctx.fillStyle = dark ? '#374151' : '#E5E7EB';
    ctx.fillRect(24, footerY, W - 48, 1);
    ctx.fillStyle = '#9CA3AF';
    ctx.font = '10px Arial';
    ctx.fillText('DataVault — PRU Life UK · Confidential · Internal Use Only', 24, footerY + 16);

    const link = document.createElement('a');
    link.download = `${d.name.replace(/\s+/g, '_')}_${d.chart_type}.${format}`;
    link.href = offscreen.toDataURL(format === 'png' ? 'image/png' : 'image/jpeg', 0.95);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setExportOpen(false);
  };

  const config = buildChartConfig(d, dark);
  const previewConfig = buildChartConfig({ ...d, chart_type: editChartType, color: editColor, top10: editTop10 }, dark);

  // Build the columns table for the edit modal
  // Use stored all_headers/all_types/all_samples if available, otherwise show col1/col2/labels
  const hasFullCols = d.all_headers && d.all_headers.length > 0;
  const editColumns = hasFullCols
    ? d.all_headers!.map((h, i) => ({
        name: h,
        type: d.all_types?.[i] || 'txt',
        sample: (d.all_samples?.[i] || []).join(', '),
      }))
    : [
        { name: d.col1, type: 'num', sample: d.values1.slice(0, 2).join(', ') },
        ...(d.col2 ? [{ name: d.col2, type: 'num', sample: (d.values2 || []).slice(0, 2).join(', ') }] : []),
        { name: 'Labels', type: 'cat', sample: d.labels.slice(0, 2).join(', ') },
      ];

  // Count numeric/category for the info banner
  const numericCount = hasFullCols ? (d.all_types || []).filter(t => t === 'num' || t === 'pct').length : 0;
  const catCount = hasFullCols ? (d.all_types || []).filter(t => t === 'cat').length : 0;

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
            <p className="text-[10px] text-gray-400 mb-4">Includes chart visual + full data table. Downloads to your Downloads folder.</p>
            <div className="flex flex-col gap-2 mb-4">
              <button onClick={() => { onExportPDF(d); setExportOpen(false); }}
                className="flex items-center gap-3 px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <span className="w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center text-red-600 text-xs font-bold flex-shrink-0">PDF</span>
                <div><div className="text-xs font-semibold text-gray-800 dark:text-gray-200">PDF Document</div><div className="text-[10px] text-gray-400">Full data table · opens print dialog</div></div>
              </button>
              <button onClick={() => handleExportImage('png')}
                className="flex items-center gap-3 px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <span className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center text-blue-600 text-xs font-bold flex-shrink-0">PNG</span>
                <div><div className="text-xs font-semibold text-gray-800 dark:text-gray-200">PNG Image</div><div className="text-[10px] text-gray-400">Chart + data table as image</div></div>
              </button>
              <button onClick={() => handleExportImage('jpeg')}
                className="flex items-center gap-3 px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <span className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center text-green-600 text-xs font-bold flex-shrink-0">JPG</span>
                <div><div className="text-xs font-semibold text-gray-800 dark:text-gray-200">JPEG Image</div><div className="text-[10px] text-gray-400">Smaller file size</div></div>
              </button>
            </div>
            <button onClick={() => setExportOpen(false)} className="w-full py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">Cancel</button>
          </div>
        </div>
      )}

      {/* ── Edit Modal — full upload-style with ALL columns ── */}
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

              {/* Green title banner */}
              {d.file_title && (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-xl px-4 py-2.5 text-[11px] text-green-700 dark:text-green-400">
                  <span className="font-bold">✓ Title row skipped:</span> "{d.file_title}" — {d.row_count} rows loaded.
                </div>
              )}

              {/* Blue columns info banner */}
              {hasFullCols && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-xl px-4 py-2.5 text-[11px] text-blue-700 dark:text-blue-400">
                  🔍 <strong>{numericCount} numeric</strong> columns · <strong>{catCount} category</strong> columns detected
                </div>
              )}

              {/* Columns detected table — ALL columns from the file */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Columns Detected</p>
                <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
                  <table className="w-full text-[10px] border-collapse">
                    <thead>
                      <tr className="bg-gray-100 dark:bg-gray-700">
                        <th className="text-left px-3 py-2 font-semibold text-gray-600 dark:text-gray-300">Column</th>
                        <th className="text-left px-3 py-2 font-semibold text-gray-600 dark:text-gray-300">Type</th>
                        <th className="text-left px-3 py-2 font-semibold text-gray-600 dark:text-gray-300">Sample</th>
                      </tr>
                    </thead>
                    <tbody>
                      {editColumns.map((col, i) => {
                        const badge = typeBadge(col.type);
                        return (
                          <tr key={i} className="border-t border-gray-100 dark:border-gray-700/50">
                            <td className="px-3 py-1.5 font-medium text-gray-800 dark:text-gray-200">{col.name}</td>
                            <td className="px-3 py-1.5">
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${badge.cls}`}>{badge.label}</span>
                            </td>
                            <td className="px-3 py-1.5 text-gray-400 truncate max-w-[180px]">{String(col.sample).slice(0, 40)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="text-[10px] text-gray-400 mt-1.5 flex items-center gap-1">
                  <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><circle cx="8" cy="8" r="6"/><line x1="8" y1="7" x2="8" y2="11"/><circle cx="8" cy="5.5" r="0.5" fill="currentColor"/></svg>
                  To change label/value columns, re-upload the file via "+ Upload Data".
                </p>
              </div>

              {/* Label + Value dropdowns (read-only display) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1 block">Label Column (X-axis)</label>
                  <div className="w-full text-xs px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-xl bg-gray-100 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400">
                    {/* Labels are fixed — show the column used */}
                    {d.all_headers ? d.all_headers.find((h, i) =>
                      d.all_types?.[i] === 'cat' || d.all_types?.[i] === 'txt'
                    ) || 'Labels' : 'Labels'} <span className="text-[9px] opacity-60">(set on upload)</span>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1 block">Value Column 1 *</label>
                  <div className="w-full text-xs px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-xl bg-gray-100 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400">
                    {d.col1} <span className="text-[9px] opacity-60">(set on upload)</span>
                  </div>
                </div>
              </div>
              {d.col2 && (
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1 block">Value Column 2 (optional)</label>
                  <div className="w-full text-xs px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-xl bg-gray-100 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400">
                    {d.col2} <span className="text-[9px] opacity-60">(set on upload)</span>
                  </div>
                </div>
              )}

              {/* Live chart preview */}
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
                  <select value={editFolderId} onChange={e => setEditFolderId(e.target.value ? Number(e.target.value) : '')}
                    className="w-full text-xs px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:border-red-500">
                    <option value="">— No folder —</option>
                    {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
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

      {/* ── Card ── */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 relative flex flex-col">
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

        <div ref={chartRef} style={{ height: CARD_CHART_HEIGHT }} className="relative mb-3 flex-shrink-0">
          <RenderChart type={d.chart_type} data={config.data} options={config.options} />
        </div>

        <div className="flex items-center gap-1 flex-wrap mt-auto pt-2 border-t border-gray-100 dark:border-gray-700">
          {CHART_TYPES.slice(0, 5).map(tp => (
            <button key={tp.t} onClick={() => onUpdate(d.id, { chart_type: tp.t as ChartType })} title={tp.n}
              className={`text-[10px] px-2 py-0.5 rounded border transition-colors
                ${d.chart_type === tp.t
                  ? 'bg-red-50 border-red-400 text-red-700 dark:bg-red-900/30 dark:border-red-500 dark:text-red-400'
                  : 'border-gray-200 dark:border-gray-600 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
              {tp.n}
            </button>
          ))}
          <button onClick={() => onUpdate(d.id, { top10: !d.top10 })}
            className={`text-[10px] px-2 py-0.5 rounded border transition-colors
              ${d.top10 ? 'bg-red-50 border-red-400 text-red-700 dark:bg-red-900/20' : 'border-gray-200 dark:border-gray-600 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
            Top 10
          </button>
          <select value={d.folder_id ?? ''} onChange={e => onUpdate(d.id, { folder_id: e.target.value ? Number(e.target.value) : undefined })}
            className="ml-auto text-[9px] py-0.5 px-1.5 rounded border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-pointer">
            <option value="">No folder</option>
            {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
      </div>
    </>
  );
}