'use client';
// src/app/(app)/dashboard/page.tsx
import { useState, useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { datasetApi, statsApi } from '@/lib/api';
import ChartCard from '@/components/ChartCard';
import UploadModal from '@/components/UploadModal';
import Topbar from '@/components/Topbar';
import Button from '@/components/ui/Button';

interface Stats {
  datasetCount: number;
  totalRows: number;
  avgReturn: number | null;
  trashCount: number;
}

export default function DashboardPage() {
  const { datasets, folders, removeDataset } = useAppStore();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    statsApi.get().then(setStats).catch(() => {});
  }, [datasets]);

  const totalRecords = stats?.totalRows ?? datasets.reduce((s, d) => s + d.rowCount, 0);
  const avgReturn = stats?.avgReturn ?? (() => {
    const rd = datasets.filter(d =>
      d.col1.toLowerCase().includes('return') ||
      d.col1.toLowerCase().includes('%') ||
      d.col1.toLowerCase().includes('persist')
    );
    if (!rd.length) return null;
    const sum = rd.reduce((s, d) => s + d.values1.reduce((a, b) => a + b, 0), 0);
    const cnt = rd.reduce((s, d) => s + d.values1.length, 0);
    return cnt > 0 ? Math.round(sum / cnt * 10) / 10 : null;
  })();
  const activeCount = stats?.datasetCount ?? datasets.length;
  const latest = datasets[0] ?? null;

  async function handleDelete(id: string) {
    await datasetApi.delete(id);
    removeDataset(id);
  }

  const KPIS = [
    { label: 'Total Records', value: totalRecords > 0 ? totalRecords.toLocaleString() : '—', sub: activeCount > 0 ? activeCount + ' file' + (activeCount !== 1 ? 's' : '') : 'Upload data to populate', accent: '#DC2626' },
    { label: 'Avg. Return (%)', value: avgReturn !== null ? avgReturn + '%' : '—', sub: avgReturn !== null ? 'Average across records' : 'Upload return/persistency data', accent: '#F87171' },
    { label: 'Active Datasets', value: activeCount, sub: activeCount ? activeCount + ' active' : 'No uploads yet', accent: '#FCA5A5' },
  ];

  return (
    <>
      <Topbar
        title="Dashboard"
        subtitle="PRU Life UK · Investment Analytics 2025"
        right={<Button variant="primary" size="md" onClick={() => setUploadOpen(true)}>+ Upload Data</Button>}
      />
      <div className="flex-1 overflow-y-auto p-5">
        <div className="grid grid-cols-3 gap-3 mb-5">
          {KPIS.map(({ label, value, sub, accent }) => (
            <div key={label} className="card relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: accent }} />
              <div className="text-[9px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--t3)' }}>{label}</div>
              <div className="text-xl font-bold tracking-tight" style={{ color: 'var(--t1)' }}>{value}</div>
              <div className="text-[10px] mt-0.5" style={{ color: 'var(--t3)' }}>{sub}</div>
            </div>
          ))}
        </div>
        {latest ? (
          <div className="max-w-2xl">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-semibold" style={{ color: 'var(--t2)' }}>Latest upload</div>
              <a href="/charts" className="text-xs font-semibold" style={{ color: '#DC2626', textDecoration: 'none' }}>View all →</a>
            </div>
            <ChartCard dataset={latest} onDelete={handleDelete} folders={folders} />
          </div>
        ) : (
          <div className="card text-center py-10">
            <div className="text-sm font-semibold mb-1.5" style={{ color: 'var(--t1)' }}>No data uploaded yet</div>
            <div className="text-xs mb-4" style={{ color: 'var(--t3)' }}>Upload a file — your latest chart will appear here automatically.</div>
            <Button variant="primary" size="md" onClick={() => setUploadOpen(true)}>Upload your first file</Button>
          </div>
        )}
      </div>
      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </>
  );
}
