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

export default function Dashboard({ datasets, folders, onUpload, onUpdate, onDelete, onExportPDF }: Props) {
  const latest = datasets[0] ?? null;
  const totalRows = datasets.reduce((a, d) => a + d.row_count, 0);

  // Avg return: look for datasets whose value column name suggests % return or persistency
  const returnDs = datasets.filter(d => {
    const col = (d.col1 + ' ' + (d.col2 || '')).toLowerCase();
    return col.includes('return') || col.includes('%') || col.includes('persist') || col.includes('rate') || col.includes('yield');
  });

  // Also check if values look like percentages (0–100 range)
  const pctDs = datasets.filter(d =>
    d.values1.length > 0 &&
    d.values1.every(v => v >= 0 && v <= 100) &&
    d.values1.some(v => v % 1 !== 0)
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
      tip: 'Total number of data rows across all uploaded datasets.',
    },
    {
      label: 'Avg. Return (%)',
      value: avgReturn ? `${avgReturn}%` : '—',
      sub: avgReturn
        ? `Avg across ${allValues.length} records`
        : 'Upload data with return/rate/% columns',
      accent: 'bg-red-400',
      tip: 'Calculated from datasets whose value column contains "return", "rate", "yield", "%" or "persist", or where values are in 0–100% range.',
    },
    {
      label: 'Active Datasets',
      value: String(datasets.length),
      sub: datasets.length
        ? `Across ${folders.length} folder${folders.length !== 1 ? 's' : ''}`
        : 'No uploads yet',
      accent: 'bg-red-300',
      tip: 'Number of active (non-deleted) datasets.',
    },
  ];

  return (
    <div>
      {/* KPI Cards */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {kards.map((k, i) => (
          <div
            key={i}
            className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 relative overflow-hidden group"
            title={k.tip}
          >
            <div className={`absolute top-0 left-0 right-0 h-0.5 ${k.accent}`} />
            <div className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
              {k.label}
              <span className="text-gray-300 dark:text-gray-600 cursor-help" title={k.tip}>
                <svg className="w-3 h-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
                  <circle cx="8" cy="8" r="6"/>
                  <line x1="8" y1="7" x2="8" y2="11"/>
                  <circle cx="8" cy="5.5" r="0.5" fill="currentColor"/>
                </svg>
              </span>
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">{k.value}</div>
            <div className="text-[10px] text-gray-400 mt-1">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Latest Chart */}
      {!latest ? (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-12 text-center">
          <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">No data uploaded yet</div>
          <div className="text-xs text-gray-400 mb-5">
            Upload a file — your latest chart will appear here automatically.
          </div>
          <button
            onClick={onUpload}
            className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            Upload your first file
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-0.5">Latest Upload</div>
              <div className="text-sm font-bold text-gray-900 dark:text-gray-100">{latest.name}</div>
              <div className="text-xs text-gray-400 mt-0.5">
                {latest.chart_type} · {latest.row_count} rows · {latest.col1}
                {latest.col2 ? ` + ${latest.col2}` : ''}
              </div>
            </div>
          </div>
          <ChartCard
            dataset={latest}
            folders={folders}
            onDelete={onDelete}
            onUpdate={onUpdate}
            onExportPDF={onExportPDF}
            compact
          />
        </div>
      )}
    </div>
  );
}