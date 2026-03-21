import { useState, useRef } from 'react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, RadialLinearScale, Filler, Tooltip, Legend,
} from 'chart.js';
import { Bar, Line, Pie, Doughnut, Radar, PolarArea, Scatter, Bubble } from 'react-chartjs-2';
import type { Dataset, Folder, ChartType } from '../types';
import { CDOT, CMAP, SEG_COLORS, buildBaseOptions, getTop10 } from '../utils/chartHelpers';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, RadialLinearScale, Filler, Tooltip, Legend);

interface Props {
  datasets: Dataset[];
  folders: Folder[];
  onJumpTo: (id: number, folderId: number | null) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildConfig(d: Dataset, dark: boolean): { type: ChartType; data: any; options: any } {
  let { labels, values1, values2, chart_type: t, color, col1, col2, top10 } = d;
  const c = CMAP[color] || CMAP.red;
  if (top10) { const r = getTop10(labels, values1, values2 ?? []); labels = r.labels; values1 = r.v1; values2 = r.v2; }
  const h2 = (values2?.length ?? 0) > 0;
  const base = buildBaseOptions(dark, h2);
  const lc = dark ? '#D1D5DB' : '#374151';
  const tc = dark ? '#9CA3AF' : '#4B5563';
  const tip = { backgroundColor: '#1F2937', borderColor: '#374151', titleColor: '#F9FAFB', bodyColor: '#E5E7EB', padding: 8, cornerRadius: 6, borderWidth: 1 };

  if (t === 'bar') return { type: t, data: { labels, datasets: [{ label: col1, data: values1, backgroundColor: c.f, borderColor: c.b, borderWidth: 1, borderRadius: 3 }, ...(h2 ? [{ label: col2, data: values2, backgroundColor: 'rgba(59,130,246,.6)', borderColor: '#3B82F6', borderWidth: 1, borderRadius: 3 }] : [])] }, options: base };
  if (t === 'line') return { type: t, data: { labels, datasets: [{ label: col1, data: values1, borderColor: c.b, backgroundColor: c.l, fill: true, tension: 0.36, pointRadius: 2 }, ...(h2 ? [{ label: col2, data: values2, borderColor: '#14B8A6', fill: false, tension: 0.36, pointRadius: 2 }] : [])] }, options: base };
  if (t === 'pie' || t === 'doughnut') {
    const pairs = labels.map((l, i) => ({ l, v: values1[i] })).sort((a, b) => b.v - a.v);
    const shown = pairs.slice(0, 6); const otherV = pairs.slice(6).reduce((s, x) => s + x.v, 0);
    const fl = shown.map(x => x.l); const fv = shown.map(x => x.v); const fc = shown.map((_, i) => SEG_COLORS[i % SEG_COLORS.length]);
    if (otherV > 0) { fl.push('Other'); fv.push(otherV); fc.push('#6B7280'); }
    return { type: t, data: { labels: fl, datasets: [{ data: fv, backgroundColor: fc, borderColor: 'rgba(0,0,0,.2)', borderWidth: 1 }] },
      options: { responsive: true, maintainAspectRatio: false, animation: { duration: 0 }, plugins: { legend: { display: true, position: 'left' as const, labels: { color: lc, font: { size: 9 }, boxWidth: 8, padding: 4 } }, tooltip: tip }, ...(t === 'doughnut' ? { cutout: '55%' } : {}) } };
  }
  if (t === 'radar') return { type: t, data: { labels, datasets: [{ label: col1, data: values1, borderColor: c.b, backgroundColor: c.l, pointRadius: 2 }] },
    options: { responsive: true, maintainAspectRatio: false, animation: { duration: 0 }, plugins: { legend: { display: false }, tooltip: tip }, scales: { r: { grid: { color: dark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.07)' }, ticks: { backdropColor: 'transparent', color: tc, font: { size: 8 } }, pointLabels: { color: tc, font: { size: 8 } } } } } };
  if (t === 'polarArea') return { type: t, data: { labels, datasets: [{ data: values1, backgroundColor: SEG_COLORS.slice(0, values1.length).map(x => x + 'BB'), borderWidth: 1 }] },
    options: { responsive: true, maintainAspectRatio: false, animation: { duration: 0 }, plugins: { legend: { display: true, position: 'left' as const, labels: { color: lc, font: { size: 8 }, boxWidth: 8 } }, tooltip: tip }, scales: { r: { ticks: { backdropColor: 'transparent', color: tc, font: { size: 8 } } } } } };
  if (t === 'scatter') return { type: t, data: { datasets: [{ label: col1, data: values1.map((v, i) => ({ x: i+1, y: v })), backgroundColor: c.f, borderColor: c.b, pointRadius: 4 }] }, options: { ...base, plugins: { ...base.plugins, legend: { display: false } } } };
  if (t === 'bubble') { const mx = Math.max(...values1)||1; return { type: t, data: { datasets: [{ label: col1, data: values1.map((v, i) => ({ x: i+1, y: v, r: Math.max(3, Math.min(12, (v/mx)*12)) })), backgroundColor: c.f, borderColor: c.b }] }, options: base }; }
  return { type: 'bar' as ChartType, data: { labels, datasets: [{ label: col1, data: values1, backgroundColor: c.f, borderColor: c.b, borderWidth: 1, borderRadius: 3 }] }, options: base };
}

function MiniChart({ dataset: d, dark }: { dataset: Dataset; dark: boolean }) {
  const cfg = buildConfig(d, dark);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p = { data: cfg.data as any, options: { ...cfg.options, animation: { duration: 0 } } as any };
  switch (cfg.type) {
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

export default function Reports({ datasets, folders, onJumpTo }: Props) {
  const totalRows = datasets.reduce((a, d) => a + d.row_count, 0);
  const [exportTarget, setExportTarget] = useState<Dataset | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const chartRefs = useRef<Record<number, HTMLDivElement | null>>({});
  // Detect dark mode from body class
  const dark = document.body.classList.contains('dark');

  const handleExportPDF = (d: Dataset) => {
    const folderName = folders.find(f => f.id === d.folder_id)?.name || '—';
    const rows = d.labels.map((l, i) => ({ label: l, v1: d.values1[i], v2: d.values2?.[i] }));
    const printWin = window.open('', '_blank', 'width=900,height=700');
    if (!printWin) return;
    printWin.document.write(`<!DOCTYPE html><html><head>
      <title>${d.name} — DataVault</title>
      <style>*{box-sizing:border-box;margin:0;padding:0;}body{font-family:Arial,sans-serif;color:#111;background:#fff;padding:32px;}
      .header{border-bottom:3px solid #DC2626;padding-bottom:14px;margin-bottom:20px;}
      .header h1{font-size:20px;font-weight:700;margin-bottom:4px;}.meta{font-size:11px;color:#555;line-height:2.2;}.meta span{display:inline-block;margin-right:16px;}
      table{width:100%;border-collapse:collapse;font-size:12px;}thead tr{background:#DC2626;color:#fff;}thead th{padding:8px 12px;text-align:left;font-weight:600;}
      tbody tr:nth-child(even){background:#FEF2F2;}tbody td{padding:7px 12px;border-bottom:1px solid #E5E7EB;}
      .footer{margin-top:20px;padding-top:10px;border-top:1px solid #E5E7EB;font-size:10px;color:#9CA3AF;}
      @media print{body{padding:16px;}@page{margin:1.5cm;size:A4;}}</style></head><body>
      <div class="header"><h1>${d.name}</h1>
      <div class="meta"><span>📄 <b>File:</b> ${d.filename}</span><span>📊 <b>Chart:</b> ${d.chart_type}</span><span>🗂 <b>Folder:</b> ${folderName}</span><br/>
      <span>📋 <b>Rows:</b> ${d.row_count}</span><span>🏷 <b>Label:</b> ${d.col1}</span>${d.col2 ? `<span>📈 <b>Value 2:</b> ${d.col2}</span>` : ''}
      <span>📅 <b>Exported:</b> ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span></div></div>
      <table><thead><tr><th>#</th><th>Label</th><th>${d.col1}</th>${d.col2 ? `<th>${d.col2}</th>` : ''}</tr></thead>
      <tbody>${rows.map((r, i) => `<tr><td>${i+1}</td><td>${r.label}</td><td>${Number(r.v1).toLocaleString()}</td>${d.col2 ? `<td>${Number(r.v2||0).toLocaleString()}</td>` : ''}</tr>`).join('')}</tbody></table>
      <div class="footer">Generated by DataVault · PRU Life UK · ${new Date().toLocaleDateString()}</div>
      <script>window.onload=function(){window.print();}<\/script></body></html>`);
    printWin.document.close();
    setExportTarget(null);
  };

  const handleExportImage = (d: Dataset, format: 'png' | 'jpeg') => {
    const container = chartRefs.current[d.id];
    const canvas = container?.querySelector('canvas');
    if (!canvas) { alert('Chart not ready, try again.'); return; }
    const offscreen = document.createElement('canvas');
    const pad = 32; const titleH = 60;
    offscreen.width = canvas.width + pad * 2;
    offscreen.height = canvas.height + titleH + pad;
    const ctx = offscreen.getContext('2d')!;
    ctx.fillStyle = dark ? '#1F2937' : '#ffffff';
    ctx.fillRect(0, 0, offscreen.width, offscreen.height);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(0, 0, offscreen.width, 4);
    ctx.fillStyle = dark ? '#F9FAFB' : '#111827';
    ctx.font = 'bold 16px Arial';
    ctx.fillText(d.name, pad, 28);
    ctx.fillStyle = '#6B7280';
    ctx.font = '11px Arial';
    ctx.fillText(`${d.chart_type} · ${d.row_count} rows · ${d.col1}`, pad, 48);
    ctx.drawImage(canvas, pad, titleH);
    const link = document.createElement('a');
    link.download = `${d.name.replace(/\s+/g, '_')}_${d.chart_type}.${format}`;
    link.href = offscreen.toDataURL(format === 'png' ? 'image/png' : 'image/jpeg', 0.95);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setExportTarget(null);
  };

  return (
    <div>
      {/* Export popup */}
      {exportTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 w-full max-w-xs shadow-2xl">
            <div className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-0.5">Export Data</div>
            <p className="text-xs text-gray-400 mb-4">"{exportTarget.name}" — includes the chart visual</p>
            <div className="flex flex-col gap-2 mb-4">
              <button onClick={() => handleExportPDF(exportTarget)}
                className="flex items-center gap-3 px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <span className="w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center text-red-600 text-xs font-bold flex-shrink-0">PDF</span>
                <div><div className="text-xs font-semibold text-gray-800 dark:text-gray-200">PDF Document</div><div className="text-[10px] text-gray-400">Data table · opens print dialog</div></div>
              </button>
              <button onClick={() => handleExportImage(exportTarget, 'png')}
                className="flex items-center gap-3 px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <span className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center text-blue-600 text-xs font-bold flex-shrink-0">PNG</span>
                <div><div className="text-xs font-semibold text-gray-800 dark:text-gray-200">PNG Image</div><div className="text-[10px] text-gray-400">Chart + title as image</div></div>
              </button>
              <button onClick={() => handleExportImage(exportTarget, 'jpeg')}
                className="flex items-center gap-3 px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <span className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center text-green-600 text-xs font-bold flex-shrink-0">JPG</span>
                <div><div className="text-xs font-semibold text-gray-800 dark:text-gray-200">JPEG Image</div><div className="text-[10px] text-gray-400">Smaller file size</div></div>
              </button>
            </div>
            <button onClick={() => setExportTarget(null)} className="w-full py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">Cancel</button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          { val: datasets.length, lbl: 'Total Datasets Uploaded' },
          { val: totalRows.toLocaleString(), lbl: 'Total Rows Processed' },
          { val: datasets.length, lbl: 'Charts Generated' },
        ].map((s, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-1">{s.val}</div>
            <div className="text-[10px] text-gray-400">{s.lbl}</div>
          </div>
        ))}
      </div>

      {/* Dataset log with chart preview */}
      <div className="text-xs font-bold text-gray-800 dark:text-gray-200 mb-2.5">Dataset Log</div>
      {datasets.length === 0 ? (
        <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl p-8 text-center text-xs text-gray-400">No datasets uploaded yet.</div>
      ) : (
        <div className="space-y-2">
          {datasets.map(d => {
            const isExpanded = expandedId === d.id;
            return (
              <div key={d.id} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                {/* Row */}
                <div className="px-4 py-3 flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: CDOT[d.color] || '#DC2626' }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-gray-900 dark:text-gray-100">{d.name}</div>
                    <div className="text-[10px] text-gray-400 mt-0.5">
                      {d.filename} · {d.row_count} rows · {d.col1}{d.col2 ? ` + ${d.col2}` : ''} · {new Date(d.uploaded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                  </div>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 flex-shrink-0">{d.chart_type}</span>

                  {/* Toggle chart preview */}
                  <button onClick={() => setExpandedId(isExpanded ? null : d.id)}
                    className={`text-[10px] px-2.5 py-1 border rounded-lg transition-colors flex-shrink-0 flex items-center gap-1
                      ${isExpanded ? 'border-red-300 bg-red-50 dark:bg-red-900/20 text-red-600' : 'border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
                    <svg className={`w-2.5 h-2.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M2 4l3 3 3-3"/></svg>
                    Chart
                  </button>

                  <button onClick={() => setExportTarget(d)}
                    className="flex items-center gap-1 text-[10px] px-2.5 py-1 border border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors flex-shrink-0">
                    <svg className="w-2.5 h-2.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2v8M5 7l3 3 3-3"/><path d="M2 12v2h12v-2"/></svg>
                    Export
                  </button>
                  <button onClick={() => onJumpTo(d.id, d.folder_id)}
                    className="text-[10px] px-2.5 py-1 border border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 rounded-lg transition-colors flex-shrink-0 font-medium">
                    View →
                  </button>
                </div>

                {/* Expandable chart preview */}
                {isExpanded && (
                  <div className="border-t border-gray-100 dark:border-gray-700 px-4 pb-4 pt-3">
                    <div ref={el => { chartRefs.current[d.id] = el; }} style={{ height: 200 }} className="relative">
                      <MiniChart dataset={d} dark={dark} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}