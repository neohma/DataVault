'use client';
// src/components/ChartCard.tsx
import { useRef, useEffect, useState } from 'react';
import { Chart, registerables } from 'chart.js';
import { Dataset, ChartType, COLOR_MAP } from '@/types';
import { datasetApi } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { useToast } from '@/components/ui/Toast';

Chart.register(...registerables);

const SEG_COLORS = [
  '#3B82F6','#22C55E','#F59E0B','#8B5CF6','#EC4899',
  '#14B8A6','#F97316','#06B6D4','#84CC16','#EF4444',
];
const CHART_TYPES: { type: ChartType; label: string }[] = [
  { type: 'bar', label: 'Bar' }, { type: 'line', label: 'Line' },
  { type: 'pie', label: 'Pie' }, { type: 'doughnut', label: 'Donut' },
  { type: 'radar', label: 'Radar' },
];

interface Props {
  dataset: Dataset;
  onDelete: (id: string) => void;
  folders: { id: string; name: string }[];
}

export default function ChartCard({ dataset, onDelete, folders }: Props) {
  const { updateDataset } = useAppStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();

  const dark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  const tc = dark ? '#9CA3AF' : '#4B5563';
  const gc = dark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)';
  const lc = dark ? '#D1D5DB' : '#374151';

  function getTop10(labels: string[], v1: number[], v2: number[]) {
    const arr = labels.map((l, i) => ({ l, v: v1[i], v2: v2[i] }));
    arr.sort((a, b) => b.v - a.v);
    const top = arr.slice(0, 10);
    return { labels: top.map((x) => x.l), v1: top.map((x) => x.v), v2: top.map((x) => x.v2) };
  }

  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; }

    let { labels, values1: v1, values2: v2 } = dataset;
    if (dataset.top10) {
      const t = getTop10(labels, v1, v2);
      labels = t.labels; v1 = t.v1; v2 = t.v2;
    }

    const c = COLOR_MAP[dataset.color] ?? COLOR_MAP.red;
    const h2 = v2?.length > 0;
    const TT = { backgroundColor: '#0F172A', borderColor: '#374151', titleColor: '#F9FAFB', bodyColor: '#D1D5DB', padding: 10, cornerRadius: 6, borderWidth: 1 };
    const bO = (leg = false) => ({
      responsive: true, maintainAspectRatio: false, animation: { duration: 350 },
      plugins: {
        legend: { display: leg, position: 'top' as const, labels: { color: lc, font: { size: 10, family: 'Inter' }, boxWidth: 10, padding: 8 } },
        tooltip: { ...TT, callbacks: { title: (i: { label: string }[]) => i[0]?.label ?? '', label: (ctx: { dataset?: { label?: string }; parsed?: { y?: number } | number }) => ` ${(ctx.dataset as { label?: string })?.label ?? ''}: ${Number(typeof ctx.parsed === 'object' && ctx.parsed !== null && 'y' in ctx.parsed ? ctx.parsed.y : ctx.parsed).toLocaleString()}` } },
      },
      scales: {
        x: { grid: { color: gc }, ticks: { color: tc, font: { size: 10, family: 'Inter' }, maxRotation: 40, autoSkip: true, maxTicksLimit: 12 } },
        y: { grid: { color: gc }, ticks: { color: tc, font: { size: 10, family: 'Inter' } } },
      },
    });

    const t = dataset.chartType;
    let data: Chart['data'], options: object, type: string = t;

    if (t === 'bar') {
      const d1 = { label: dataset.col1, data: v1, backgroundColor: c.fill, borderColor: c.border, borderWidth: 1, borderRadius: 3 };
      const d2 = h2 ? { label: dataset.col2, data: v2, backgroundColor: 'rgba(59,130,246,.6)', borderColor: '#3B82F6', borderWidth: 1, borderRadius: 3 } : null;
      data = { labels, datasets: d2 ? [d1, d2] : [d1] }; options = bO(h2);
    } else if (t === 'line') {
      const d1 = { label: dataset.col1, data: v1, borderColor: c.border, backgroundColor: c.light, fill: true, tension: 0.36, pointRadius: 3, pointBackgroundColor: c.border, pointHoverRadius: 5 };
      const d2 = h2 ? { label: dataset.col2, data: v2, borderColor: '#14B8A6', backgroundColor: 'rgba(20,184,166,.08)', fill: false, tension: 0.36, pointRadius: 3, pointBackgroundColor: '#14B8A6', pointHoverRadius: 5 } : null;
      data = { labels, datasets: d2 ? [d1, d2] : [d1] }; options = bO(h2);
    } else if (t === 'pie' || t === 'doughnut') {
      const pairs = labels.map((l, i) => ({ l, v: v1[i] })).sort((a, b) => b.v - a.v);
      const shown = pairs.length > 7 ? pairs.slice(0, 6) : pairs;
      const otherV = pairs.slice(6).reduce((s, x) => s + x.v, 0);
      const fl = shown.map((x) => x.l); const fv = shown.map((x) => x.v);
      const cols = shown.map((_, i) => SEG_COLORS[i % SEG_COLORS.length]);
      if (otherV > 0) { fl.push('Other'); fv.push(otherV); cols.push('#6B7280'); }
      data = { labels: fl, datasets: [{ data: fv, backgroundColor: cols, borderColor: 'rgba(0,0,0,.2)', borderWidth: 1 }] };
      options = {
        responsive: true, maintainAspectRatio: false, animation: { duration: 350 },
        ...(t === 'doughnut' ? { cutout: '58%' } : {}),
        plugins: {
          legend: { display: true, position: 'left' as const, labels: { color: lc, font: { size: 10, family: 'Inter' }, boxWidth: 10, padding: 6, generateLabels: (chart: Chart) => {
            const ds = chart.data.datasets[0] as { data: number[] };
            const sum = ds.data.reduce((a: number, b: number) => a + b, 0);
            return (chart.data.labels as string[]).map((label, i) => ({
              text: `${label.length > 14 ? label.slice(0, 14) + '…' : label}   ${sum > 0 ? ((ds.data[i] / sum) * 100).toFixed(2) + '%' : ''}`,
              fillStyle: (chart.data.datasets[0] as { backgroundColor: string[] }).backgroundColor[i],
              strokeStyle: 'transparent', lineWidth: 0, index: i,
            }));
          } } },
          tooltip: { ...TT, callbacks: { title: () => '', label: (c: { label: string; parsed: number; dataset: { data: number[] } }) => ` ${c.label}: ${Number(c.parsed).toLocaleString()} (${c.dataset.data.reduce((a: number, b: number) => a + b, 0) > 0 ? ((c.parsed / c.dataset.data.reduce((a: number, b: number) => a + b, 0)) * 100).toFixed(2) + '%' : '—'})` } },
        },
      };
    } else if (t === 'radar') {
      data = { labels, datasets: [{ label: dataset.col1, data: v1, borderColor: c.border, backgroundColor: c.light, pointBackgroundColor: c.border, pointRadius: 3 }] };
      options = { responsive: true, maintainAspectRatio: false, animation: { duration: 350 }, plugins: { legend: { display: false }, tooltip: TT }, scales: { r: { grid: { color: gc }, ticks: { backdropColor: 'transparent', color: tc, font: { size: 9 } }, pointLabels: { color: lc, font: { size: 9 } } } } };
    } else {
      data = { labels, datasets: [{ label: dataset.col1, data: v1, backgroundColor: c.fill, borderColor: c.border, borderWidth: 1, borderRadius: 3 }] };
      options = bO(); type = 'bar';
    }

    chartRef.current = new Chart(canvasRef.current, { type: type as ChartType, data, options } as Parameters<typeof Chart>[1]);

    // Center text for doughnut
    if (t === 'doughnut' && chartRef.current) {
      const total = v1.reduce((a, b) => a + b, 0);
      const disp = total >= 1e6 ? (total / 1e6).toFixed(1) + 'M' : total >= 1e3 ? (total / 1e3).toFixed(1) + 'K' : total.toLocaleString();
      chartRef.current.options.plugins = {
        ...chartRef.current.options.plugins,
      };
      // Plugin handled inline
      const plugin = {
        id: 'centerText',
        afterDraw(chart: Chart) {
          const { ctx, chartArea: { left, top, right, bottom } } = chart;
          const cx = (left + right) / 2, cy = (top + bottom) / 2;
          ctx.save();
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = dark ? '#F1F5F9' : '#111827'; ctx.font = '700 16px Inter';
          ctx.fillText(disp, cx, cy - 8);
          ctx.fillStyle = dark ? '#94A3B8' : '#6B7280'; ctx.font = '400 9px Inter';
          ctx.fillText('Total', cx, cy + 8);
          ctx.restore();
        },
      };
      chartRef.current.options.plugins = { ...chartRef.current.options.plugins };
      (chartRef.current as unknown as { _plugins: unknown[] })._plugins?.push(plugin);
    }

    return () => { chartRef.current?.destroy(); chartRef.current = null; };
  }, [dataset, dark]);

  async function switchType(type: ChartType) {
    setSaving(true);
    try {
      await datasetApi.update(dataset.id, { chartType: type });
      updateDataset(dataset.id, { chartType: type });
      toast(`Chart type changed to ${type}.`);
    } finally { setSaving(false); }
  }

  async function toggleTop10() {
    const next = !dataset.top10;
    await datasetApi.update(dataset.id, { top10: next });
    updateDataset(dataset.id, { top10: next });
    toast(next ? 'Showing top 10 highest.' : 'Showing all data.');
  }

  async function changeFolder(fid: string) {
    await datasetApi.update(dataset.id, { folderId: fid || null });
    updateDataset(dataset.id, { folderId: fid || null });
  }

  const folder = folders.find((f) => f.id === dataset.folderId);
  const isPie = dataset.chartType === 'pie' || dataset.chartType === 'doughnut';

  return (
    <div className="card relative" style={{ padding: '14px' }}>
      {/* Delete btn */}
      <button
        onClick={() => setConfirmOpen(true)}
        className="absolute top-3 right-3 text-sm leading-none opacity-40 hover:opacity-100 transition-opacity"
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#DC2626' }}
        title="Move to trash"
      >🗑</button>

      {/* File source */}
      <div className="flex items-center gap-1.5 mb-1">
        <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="#DC2626" strokeWidth="1.5" strokeLinecap="round">
          <path d="M9 2H4a1 1 0 00-1 1v10a1 1 0 001 1h8a1 1 0 001-1V6L9 2z"/><path d="M9 2v4h4"/>
        </svg>
        <span className="text-[10px] font-semibold" style={{ color: '#DC2626' }}>{dataset.filename}</span>
      </div>

      {/* Name + badges */}
      <div className="text-xs font-semibold mb-2 pr-6" style={{ color: 'var(--t1)' }}>{dataset.name}</div>
      <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(220,38,38,.12)', color: '#DC2626' }}>{dataset.chartType}</span>
        <span className="text-[9px]" style={{ color: 'var(--t3)' }}>{dataset.rowCount} rows</span>
        <span className="text-[9px]" style={{ color: 'var(--t3)' }}>·</span>
        <span className="text-[9px]" style={{ color: 'var(--t3)' }}>{dataset.uploadedAt ? new Date(dataset.uploadedAt).toLocaleDateString() : ''}</span>
        {folder && <span className="text-[9px] px-1.5 py-0.5 rounded-full ml-auto" style={{ background: 'var(--bg3)', color: 'var(--t3)' }}>{folder.name}</span>}
      </div>
      <div className="text-[10px] mb-3" style={{ color: 'var(--t3)' }}>
        Label: <span style={{ color: 'var(--t2)', fontWeight: 500 }}>{dataset.labels.slice(0, 3).join(', ')}{dataset.labels.length > 3 ? '…' : ''}</span>
        {' · '}Value: <span style={{ color: 'var(--t2)', fontWeight: 500 }}>{dataset.col1}</span>
        {dataset.col2 && <> + <span style={{ color: 'var(--t2)', fontWeight: 500 }}>{dataset.col2}</span></>}
      </div>

      {/* Chart */}
      <div style={{ position: 'relative', height: isPie ? '240px' : '192px' }}>
        <canvas ref={canvasRef} />
      </div>

      {/* Actions */}
      <div className="flex gap-1 flex-wrap mt-2.5 items-center">
        {CHART_TYPES.map(({ type, label }) => (
          <button
            key={type}
            onClick={() => switchType(type)}
            disabled={saving}
            className="text-[10px] px-2 py-1 rounded-md border font-medium transition-all"
            style={{
              borderColor: dataset.chartType === type ? '#DC2626' : 'var(--bdr2)',
              background: dataset.chartType === type ? 'rgba(220,38,38,.1)' : 'transparent',
              color: dataset.chartType === type ? '#DC2626' : 'var(--t3)',
              cursor: 'pointer', fontFamily: 'inherit',
            }}
          >{label}</button>
        ))}
        <button
          onClick={toggleTop10}
          className="text-[10px] px-2 py-1 rounded-md border font-medium transition-all"
          style={{
            borderColor: dataset.top10 ? '#DC2626' : 'var(--bdr2)',
            background: dataset.top10 ? 'rgba(220,38,38,.1)' : 'transparent',
            color: dataset.top10 ? '#DC2626' : 'var(--t3)',
            cursor: 'pointer', fontFamily: 'inherit',
          }}
        >Top 10</button>
        <select
          className="text-[9px] py-1 px-1.5 rounded-md border ml-auto"
          style={{ borderColor: 'var(--bdr2)', background: 'var(--bg)', color: 'var(--t3)', cursor: 'pointer', fontFamily: 'inherit' }}
          value={dataset.folderId ?? ''}
          onChange={(e) => changeFolder(e.target.value)}
          title="Move to folder"
        >
          <option value="">No folder</option>
          {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
      </div>
    </div>
      <ConfirmModal
        open={confirmOpen}
        title="Move to trash?"
        message={`Move "${dataset.name}" to trash?`}
        confirmLabel="Move to trash"
        onConfirm={async () => {
          setDeleting(true);
          try {
            await onDelete(dataset.id);
            toast(`"${dataset.name}" moved to trash.`, 'success');
          } catch {
            toast('Failed to delete. Try again.', 'error');
          } finally {
            setDeleting(false);
            setConfirmOpen(false);
          }
        }}
        onCancel={() => setConfirmOpen(false)}
        loading={deleting}
      />
    </div>
  );
}
