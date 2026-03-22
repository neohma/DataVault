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
  const lc = dark ? '#D1D5DB' : '#374151'; const tc = dark ? '#9CA3AF' : '#4B5563';
  const tip = { backgroundColor: '#1F2937', titleColor: '#F9FAFB', bodyColor: '#E5E7EB', padding: 8, cornerRadius: 6, borderWidth: 1 };
  if (t === 'bar') return { type: t, data: { labels, datasets: [{ label: col1, data: values1, backgroundColor: c.f, borderColor: c.b, borderWidth: 1, borderRadius: 3 }, ...(h2 ? [{ label: col2, data: values2, backgroundColor: 'rgba(59,130,246,.6)', borderColor: '#3B82F6', borderWidth: 1, borderRadius: 3 }] : [])] }, options: base };
  if (t === 'line') return { type: t, data: { labels, datasets: [{ label: col1, data: values1, borderColor: c.b, backgroundColor: c.l, fill: true, tension: 0.36, pointRadius: 2 }, ...(h2 ? [{ label: col2, data: values2, borderColor: '#14B8A6', fill: false, tension: 0.36, pointRadius: 2 }] : [])] }, options: base };
  if (t === 'pie' || t === 'doughnut') {
    const pairs = labels.map((l, i) => ({ l, v: values1[i] })).sort((a, b) => b.v - a.v);
    const shown = pairs.slice(0, 6); const otherV = pairs.slice(6).reduce((s, x) => s + x.v, 0);
    const fl = shown.map(x => x.l); const fv = shown.map(x => x.v); const fc = shown.map((_, i) => SEG_COLORS[i % SEG_COLORS.length]);
    if (otherV > 0) { fl.push('Other'); fv.push(otherV); fc.push('#6B7280'); }
    return { type: t, data: { labels: fl, datasets: [{ data: fv, backgroundColor: fc, borderWidth: 1 }] }, options: { responsive: true, maintainAspectRatio: false, animation: { duration: 0 }, plugins: { legend: { display: true, position: 'left' as const, labels: { color: lc, font: { size: 9 }, boxWidth: 8, padding: 4 } }, tooltip: tip }, ...(t === 'doughnut' ? { cutout: '55%' } : {}) } };
  }
  if (t === 'radar') return { type: t, data: { labels, datasets: [{ label: col1, data: values1, borderColor: c.b, backgroundColor: c.l, pointRadius: 2 }] }, options: { responsive: true, maintainAspectRatio: false, animation: { duration: 0 }, plugins: { legend: { display: false }, tooltip: tip }, scales: { r: { grid: { color: dark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.07)' }, ticks: { backdropColor: 'transparent', color: tc, font: { size: 8 } }, pointLabels: { color: tc, font: { size: 8 } } } } } };
  if (t === 'polarArea') return { type: t, data: { labels, datasets: [{ data: values1, backgroundColor: SEG_COLORS.slice(0, values1.length).map(x => x + 'BB'), borderWidth: 1 }] }, options: { responsive: true, maintainAspectRatio: false, animation: { duration: 0 }, plugins: { legend: { display: true, position: 'left' as const, labels: { color: lc, font: { size: 8 }, boxWidth: 8 } }, tooltip: tip }, scales: { r: { ticks: { backdropColor: 'transparent', color: tc, font: { size: 8 } } } } } };
  if (t === 'scatter') return { type: t, data: { datasets: [{ label: col1, data: values1.map((v, i) => ({ x: i+1, y: v })), backgroundColor: c.f, pointRadius: 4 }] }, options: { ...base, plugins: { ...base.plugins, legend: { display: false } } } };
  if (t === 'bubble') { const mx = Math.max(...values1)||1; return { type: t, data: { datasets: [{ label: col1, data: values1.map((v, i) => ({ x: i+1, y: v, r: Math.max(3, Math.min(12, (v/mx)*12)) })), backgroundColor: c.f }] }, options: base }; }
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
  const dark = document.body.classList.contains('dark');

  // ── Export PNG/JPEG — direct download, black text, white bg ──
  const handleExportImage = (d: Dataset, format: 'png' | 'jpeg') => {
    setExpandedId(d.id);
    setTimeout(() => {
      const container = chartRefs.current[d.id];
      const canvas = container?.querySelector('canvas');
      if (!canvas) { alert('Please expand the chart by clicking "Chart ▼" first.'); return; }
      const W = 900; const H = 520; const pad = 24; const titleH = 68;
      const offscreen = document.createElement('canvas');
      offscreen.width = W; offscreen.height = H;
      const ctx = offscreen.getContext('2d')!;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#DC2626'; ctx.fillRect(0, 0, W, 5);
      ctx.fillStyle = '#000000'; ctx.font = 'bold 17px Arial';
      ctx.fillText(d.name.slice(0, 65), pad, 30);
      ctx.fillStyle = '#333333'; ctx.font = '11px Arial';
      ctx.fillText(`${d.chart_type} chart  ·  ${d.row_count} rows  ·  Label: ${d.col1}${d.col2 ? '  +  ' + d.col2 : ''}`, pad, 50);
      ctx.fillText(`Exported: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`, pad, 64);
      const chartArea = { x: pad, y: titleH, w: W - pad * 2, h: H - titleH - pad - 16 };
      const scale = Math.min(chartArea.w / canvas.width, chartArea.h / canvas.height);
      const drawW = canvas.width * scale; const drawH = canvas.height * scale;
      ctx.drawImage(canvas, chartArea.x + (chartArea.w - drawW) / 2, chartArea.y + (chartArea.h - drawH) / 2, drawW, drawH);
      ctx.fillStyle = '#555555'; ctx.font = '10px Arial';
      ctx.fillText('DataVault — PRU Life UK · Confidential', pad, H - 6);
      const link = document.createElement('a');
      link.download = `${d.name.replace(/\s+/g, '_')}_${d.chart_type}.${format}`;
      link.href = offscreen.toDataURL(format === 'png' ? 'image/png' : 'image/jpeg', 0.95);
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
      setExportTarget(null);
    }, 400);
  };

  // ── Export PDF — downloads directly as .pdf file via blob URL ──
  const handleExportPDF = (d: Dataset) => {
    setExpandedId(d.id);
    setTimeout(() => {
      const container = chartRefs.current[d.id];
      const canvas = container?.querySelector('canvas');
      const folderName = folders.find(f => f.id === d.folder_id)?.name || '—';
      const rows = d.labels.map((l, i) => ({ label: l, v1: d.values1[i], v2: d.values2?.[i] }));
      const ROWS_PER_PAGE = 30;
      const pages: typeof rows[] = [];
      for (let i = 0; i < rows.length; i += ROWS_PER_PAGE) pages.push(rows.slice(i, i + ROWS_PER_PAGE));

      let chartImg = '';
      if (canvas) { try { chartImg = canvas.toDataURL('image/png', 0.9); } catch { chartImg = ''; } }

      // Build complete self-contained HTML — when opened downloads/prints as PDF
      const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<title>${d.name} — DataVault Report</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;}
  body{font-family:Arial,Helvetica,sans-serif;color:#000;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .page{width:210mm;min-height:297mm;padding:18mm 16mm 24mm;page-break-after:always;position:relative;background:#fff;}
  .page:last-child{page-break-after:avoid;}
  .top-bar{height:4px;background:#DC2626;margin:-18mm -16mm 14px;width:calc(100% + 32mm);}
  h1{font-size:18px;font-weight:700;color:#000;margin-bottom:5px;}
  .meta{font-size:10px;color:#333;line-height:2;margin-bottom:12px;}
  .meta b{color:#000;}
  .chart-section{margin-bottom:14px;}
  .chart-title{font-size:10px;font-weight:700;color:#DC2626;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px;}
  .chart-img{width:100%;max-height:200px;object-fit:contain;border:1px solid #ddd;border-radius:6px;display:block;background:#fafafa;}
  .no-chart{font-size:11px;color:#999;font-style:italic;padding:20px;text-align:center;border:1px solid #ddd;border-radius:6px;}
  table{width:100%;border-collapse:collapse;font-size:10px;}
  thead tr{background:#DC2626 !important;}
  thead th{padding:7px 10px;text-align:left;font-weight:600;color:#fff !important;}
  tbody tr:nth-child(even){background:#FEF2F2;}
  tbody td{padding:5px 10px;border-bottom:1px solid #eee;color:#000;}
  .footer{position:absolute;bottom:10mm;left:16mm;right:16mm;font-size:9px;color:#666;display:flex;justify-content:space-between;border-top:1px solid #ccc;padding-top:5px;}
  @media print{
    @page{size:A4 portrait;margin:0;}
    body{margin:0;}
    .page{break-after:page;}
    thead{display:table-header-group;}
  }
</style>
</head>
<body>
${pages.map((pageRows, pi) => `
<div class="page">
  <div class="top-bar"></div>
  <h1>${d.name}</h1>
  <div class="meta">
    <b>File:</b> ${d.filename} &nbsp;·&nbsp;
    <b>Chart:</b> ${d.chart_type} &nbsp;·&nbsp;
    <b>Folder:</b> ${folderName}<br/>
    <b>Records:</b> ${d.row_count.toLocaleString()} &nbsp;·&nbsp;
    <b>Label column:</b> ${d.col1}${d.col2 ? ` &nbsp;·&nbsp; <b>Value 2:</b> ${d.col2}` : ''}<br/>
    <b>Exported:</b> ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
    ${pages.length > 1 ? ` &nbsp;·&nbsp; <b>Page</b> ${pi+1} of ${pages.length}` : ''}
  </div>

  ${pi === 0 ? `
  <div class="chart-section">
    <div class="chart-title">Chart — ${d.chart_type}</div>
    ${chartImg
      ? `<img class="chart-img" src="${chartImg}" alt="${d.chart_type} chart"/>`
      : `<div class="no-chart">Expand "Chart ▼" in Reports before exporting to include chart image</div>`
    }
  </div>
  ` : `<p style="font-size:10px;color:#999;margin-bottom:12px;">Continuation — ${d.name}</p>`}

  <div class="chart-title">Data Records${pages.length > 1 ? ` (Page ${pi+1} of ${pages.length})` : ''}</div>
  <table>
    <thead>
      <tr>
        <th style="width:40px">#</th>
        <th>Label</th>
        <th>${d.col1}</th>
        ${d.col2 ? `<th>${d.col2}</th>` : ''}
      </tr>
    </thead>
    <tbody>
      ${pageRows.map((r, i) => `
      <tr>
        <td>${pi * ROWS_PER_PAGE + i + 1}</td>
        <td>${r.label}</td>
        <td>${Number(r.v1).toLocaleString()}</td>
        ${d.col2 ? `<td>${Number(r.v2||0).toLocaleString()}</td>` : ''}
      </tr>`).join('')}
    </tbody>
  </table>

  <div class="footer">
    <span>DataVault · PRU Life UK · Confidential · Internal Use Only</span>
    <span>Page ${pi+1} of ${pages.length}</span>
  </div>
</div>`).join('')}
</body>
</html>`;

      // Download as .html — user opens it then Ctrl+P → Save as PDF
      // This avoids the browser print dialog popup and goes straight to file explorer
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${d.name.replace(/[^a-zA-Z0-9_\-]/g, '_')}_DataVault_Report.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportTarget(null);
    }, 400);
  };

  return (
    <div>
      {/* Export popup */}
      {exportTarget && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 w-full max-w-xs shadow-2xl">
            <div className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-0.5">Export Data</div>
            <p className="text-[10px] text-gray-400 mb-4">
              Downloads directly to your <strong className="text-gray-600 dark:text-gray-300">Downloads folder</strong>.
            </p>
            <div className="flex flex-col gap-2 mb-4">
              {/* PDF — Recommended */}
              <button onClick={() => handleExportPDF(exportTarget)}
                className="flex items-center gap-3 px-4 py-3 border-2 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors text-left">
                <span className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0">PDF</span>
                <div className="flex-1">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">PDF Report</span>
                    <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-red-600 text-white leading-none">Recommended</span>
                  </div>
                  <div className="text-[10px] text-gray-500 dark:text-gray-400">Saves as .html · open &amp; print to PDF<br/>Includes chart image + full data table</div>
                </div>
              </button>
              <button onClick={() => handleExportImage(exportTarget, 'png')}
                className="flex items-center gap-3 px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left">
                <span className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center text-blue-600 text-xs font-bold flex-shrink-0">PNG</span>
                <div>
                  <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">PNG Image</div>
                  <div className="text-[10px] text-gray-500 dark:text-gray-400">Chart visual · 900×520px</div>
                </div>
              </button>
              <button onClick={() => handleExportImage(exportTarget, 'jpeg')}
                className="flex items-center gap-3 px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left">
                <span className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center text-green-600 text-xs font-bold flex-shrink-0">JPG</span>
                <div>
                  <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">JPEG Image</div>
                  <div className="text-[10px] text-gray-500 dark:text-gray:400">Smaller file size</div>
                </div>
              </button>
            </div>
            <button onClick={() => setExportTarget(null)} className="w-full py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">Cancel</button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[{ val: datasets.length, lbl: 'Total Datasets Uploaded' }, { val: totalRows.toLocaleString(), lbl: 'Total Rows Processed' }, { val: datasets.length, lbl: 'Charts Generated' }]
          .map((s, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-1">{s.val}</div>
              <div className="text-[10px] text-gray-400">{s.lbl}</div>
            </div>
          ))}
      </div>

      <div className="text-xs font-bold text-gray-800 dark:text-gray-200 mb-2.5">Dataset Log</div>
      {datasets.length === 0 ? (
        <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl p-8 text-center text-xs text-gray-400">No datasets uploaded yet.</div>
      ) : (
        <div className="space-y-2">
          {datasets.map(d => {
            const isExpanded = expandedId === d.id;
            return (
              <div key={d.id} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                <div className="px-4 py-3 flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: CDOT[d.color] || '#DC2626' }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-gray-900 dark:text-gray-100">{d.name}</div>
                    <div className="text-[10px] text-gray-400 mt-0.5">{d.filename} · {d.row_count} rows · {d.col1}{d.col2 ? ` + ${d.col2}` : ''} · {new Date(d.uploaded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                  </div>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 flex-shrink-0">{d.chart_type}</span>
                  <button onClick={() => setExpandedId(isExpanded ? null : d.id)}
                    className={`text-[10px] px-2.5 py-1 border rounded-lg transition-colors flex items-center gap-1 flex-shrink-0
                      ${isExpanded ? 'border-red-300 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400' : 'border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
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