import { useState } from 'react';
import type { Dataset, Folder } from '../types';
import ChartCard from '../components/ChartCard';

interface Props {
  datasets: Dataset[];
  folders: Folder[];
  onUpload: () => void;
  onUpdate: (id: number, patch: Partial<Dataset>) => void;
  onDelete: (id: number) => void;
  onExportPDF: (d: Dataset) => void;
}

function KpiCard({ label, value, sub, accent, info }: {
  label: string; value: string; sub: string; accent: string; info: string;
}) {
  const [showInfo, setShowInfo] = useState(false);
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 relative overflow-visible">
      <div className={`absolute top-0 left-0 right-0 h-0.5 rounded-t-xl ${accent}`} />
      <div className="flex items-center justify-between mb-1.5">
        <div className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">{label}</div>
        {/* Info button — uniform with system */}
        <div className="relative">
          <button
            onMouseEnter={() => setShowInfo(true)}
            onMouseLeave={() => setShowInfo(false)}
            onClick={() => setShowInfo(v => !v)}
            className="w-4 h-4 rounded-full flex items-center justify-center border border-gray-200 dark:border-gray-600 text-gray-400 hover:border-red-400 hover:text-red-500 transition-colors"
          >
            <svg className="w-2.5 h-2.5" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <circle cx="5" cy="5" r="4"/>
              <line x1="5" y1="4.5" x2="5" y2="7"/>
              <circle cx="5" cy="3.2" r="0.4" fill="currentColor" stroke="none"/>
            </svg>
          </button>
          {showInfo && (
            <div className="absolute right-0 top-full mt-1.5 z-50 w-52 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl px-3 py-2.5">
              <div className="absolute -top-1.5 right-2 w-3 h-3 bg-white dark:bg-gray-800 border-l border-t border-gray-200 dark:border-gray-700 rotate-45" />
              <p className="text-[10px] text-gray-600 dark:text-gray-300 leading-relaxed">{info}</p>
            </div>
          )}
        </div>
      </div>
      <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">{value}</div>
      <div className="text-[10px] text-gray-400 mt-1">{sub}</div>
    </div>
  );
}

export default function Dashboard({ datasets, folders, onUpload, onUpdate, onDelete, onExportPDF }: Props) {
  const latest = datasets[0] ?? null;
  const totalRows = datasets.reduce((a, d) => a + d.row_count, 0);

  const returnDs = datasets.filter(d => {
    const col = (d.col1 + ' ' + (d.col2 || '')).toLowerCase();
    return col.includes('return') || col.includes('%') || col.includes('persist') || col.includes('rate') || col.includes('yield') || col.includes('api');
  });
  const pctDs = datasets.filter(d =>
    d.values1.length > 0 && d.values1.every(v => v >= 0 && v <= 100) && d.values1.some(v => v % 1 !== 0)
  );
  const candidateDs = returnDs.length > 0 ? returnDs : pctDs;
  const allValues = candidateDs.flatMap(d => d.values1).filter(v => !isNaN(v));
  const avgReturn = allValues.length > 0
    ? (allValues.reduce((a, b) => a + b, 0) / allValues.length).toFixed(2)
    : null;

  const kards = [
    {
      label: 'Total Records',
      value: totalRows.toLocaleString(),
      sub: `${datasets.length} dataset${datasets.length !== 1 ? 's' : ''} uploaded`,
      accent: 'bg-red-600',
      info: 'Total number of data rows across all active uploaded datasets.',
    },
    {
      label: 'Avg. Return (%)',
      value: avgReturn ? `${avgReturn}%` : '—',
      sub: avgReturn ? `Avg across ${allValues.length} records` : 'Upload data with return/rate/API columns',
      accent: 'bg-red-400',
      info: 'Calculated from datasets whose value column contains "return", "rate", "yield", "API", or "%" — or where all values are in 0–100% range.',
    },
    {
      label: 'Active Datasets',
      value: String(datasets.length),
      sub: datasets.length ? `Across ${folders.length} folder${folders.length !== 1 ? 's' : ''}` : 'No uploads yet',
      accent: 'bg-red-300',
      info: 'Number of active (non-deleted) datasets currently in your account.',
    },
  ];

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 mb-4">
        {kards.map((k, i) => <KpiCard key={i} {...k} />)}
      </div>

      {!latest ? (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-12 text-center">
          <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">No data uploaded yet</div>
          <div className="text-xs text-gray-400 mb-5">Upload a file — your latest chart will appear here automatically.</div>
          <button onClick={onUpload} className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors">
            Upload your first file
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
          <div className="mb-3">
            <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-0.5">Latest Upload</div>
            <div className="text-sm font-bold text-gray-900 dark:text-gray-100">{latest.name}</div>
            <div className="text-xs text-gray-400 mt-0.5">{latest.chart_type} · {latest.row_count} rows · {latest.col1}{latest.col2 ? ` + ${latest.col2}` : ''}</div>
          </div>
          <ChartCard dataset={latest} folders={folders} onDelete={onDelete} onUpdate={onUpdate} onExportPDF={onExportPDF} compact />
        </div>
      )}
    </div>
  );
}