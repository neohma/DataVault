import { useState, useEffect, useRef } from 'react';
import type { Dataset, Folder } from '../types';
import ChartCard from '../components/ChartCard';

interface Props {
  datasets: Dataset[];
  folders: Folder[];
  onUpload: () => void;
  onUpdate: (id: number, patch: Partial<Dataset>) => void;
  onDelete: (id: number) => void;
  onExportPDF: (d: Dataset) => void;
  onNewFolder: (name: string) => Promise<Folder>;
  onDeleteFolder: (id: number) => Promise<void>;
  onDeleteFolderWithData: (folderId: number, datasetIds: number[]) => Promise<void>;
  jumpToId?: number | null;
}

export default function MyCharts({
  datasets, folders, onUpload, onUpdate, onDelete, onExportPDF,
  onNewFolder, onDeleteFolder, onDeleteFolderWithData, jumpToId
}: Props) {
  const [selFolderId, setSelFolderId] = useState<number | null>(null);
  const [highlightId, setHighlightId] = useState<number | null>(null);
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // New folder modal
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderLoading, setNewFolderLoading] = useState(false);

  // Delete folder modal
  const [deleteFolderTarget, setDeleteFolderTarget] = useState<Folder | null>(null);
  const [deleteFolderLoading, setDeleteFolderLoading] = useState(false);

  useEffect(() => {
    if (!jumpToId) return;
    setSelFolderId(null);
    setHighlightId(jumpToId);
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    // Clear highlight after 2.5s — and NEVER re-trigger from dataset changes
    highlightTimer.current = setTimeout(() => setHighlightId(null), 2500);
    setTimeout(() => {
      document.getElementById(`chart-${jumpToId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
    return () => { if (highlightTimer.current) clearTimeout(highlightTimer.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jumpToId]); // ← ONLY jumpToId, not datasets — prevents re-highlight on chart type change

  const filtered = selFolderId === null ? datasets : datasets.filter(d => d.folder_id === selFolderId);
  const selFolder = folders.find(f => f.id === selFolderId);

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    setNewFolderLoading(true);
    const f = await onNewFolder(newFolderName.trim());
    setNewFolderLoading(false);
    setNewFolderOpen(false);
    setNewFolderName('');
    setSelFolderId(f.id);
  };

  const folderDatasets = deleteFolderTarget
    ? datasets.filter(d => d.folder_id === deleteFolderTarget.id)
    : [];

  const handleDeleteFolderOnly = async () => {
    if (!deleteFolderTarget) return;
    setDeleteFolderLoading(true);
    await onDeleteFolder(deleteFolderTarget.id);
    setDeleteFolderLoading(false);
    setDeleteFolderTarget(null);
    setSelFolderId(null);
  };

  const handleDeleteFolderWithData = async () => {
    if (!deleteFolderTarget) return;
    setDeleteFolderLoading(true);
    await onDeleteFolderWithData(deleteFolderTarget.id, folderDatasets.map(d => d.id));
    setDeleteFolderLoading(false);
    setDeleteFolderTarget(null);
    setSelFolderId(null);
  };

  return (
    <div>
      {/* ── New Folder Modal ── */}
      {newFolderOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="px-6 pt-6 pb-4">
              <div className="flex items-center gap-3 mb-1">
                <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-red-600" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 6a2 2 0 012-2h4l2 2h6a2 2 0 012 2v7a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"/>
                    <line x1="10" y1="10" x2="10" y2="14"/><line x1="8" y1="12" x2="12" y2="12"/>
                  </svg>
                </div>
                <div>
                  <div className="text-base font-bold text-gray-900 dark:text-gray-100">New Folder</div>
                  <div className="text-xs text-gray-400">Organize your charts into folders</div>
                </div>
              </div>
            </div>

            <div className="px-6 pb-6">
              <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2 block uppercase tracking-wider">Folder Name</label>
              <input
                value={newFolderName}
                onChange={e => setNewFolderName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreateFolder()}
                placeholder="e.g. Q1 2025, Investment Reports…"
                autoFocus
                className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 text-sm text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all mb-4"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleCreateFolder}
                  disabled={newFolderLoading || !newFolderName.trim()}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-sm font-semibold rounded-xl transition-colors"
                >
                  {newFolderLoading ? 'Creating…' : 'Create Folder'}
                </button>
                <button
                  onClick={() => { setNewFolderOpen(false); setNewFolderName(''); }}
                  className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm font-medium rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Folder Modal — with choice ── */}
      {deleteFolderTarget && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
            <div className="px-6 pt-6 pb-2">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-red-600" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 6a2 2 0 012-2h4l2 2h6a2 2 0 012 2v7a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"/>
                </svg>
              </div>
              <div className="text-base font-bold text-gray-900 dark:text-gray-100 text-center mb-1">
                Delete "{deleteFolderTarget.name}"?
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 text-center mb-1">
                This folder contains <span className="font-semibold text-gray-700 dark:text-gray-300">{folderDatasets.length} chart{folderDatasets.length !== 1 ? 's' : ''}</span>.
              </p>
              <p className="text-xs text-gray-400 text-center mb-5">Choose what to do with the charts inside:</p>
            </div>

            <div className="px-6 pb-6 space-y-2">
              {/* Option 1: Folder only */}
              <button
                onClick={handleDeleteFolderOnly}
                disabled={deleteFolderLoading}
                className="w-full flex items-start gap-3 px-4 py-3.5 border-2 border-gray-200 dark:border-gray-600 hover:border-amber-400 dark:hover:border-amber-500 rounded-xl transition-all text-left group"
              >
                <div className="w-8 h-8 bg-amber-100 dark:bg-amber-900/30 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                  <svg className="w-4 h-4 text-amber-600" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 4a1 1 0 011-1h4l2 2h6a1 1 0 011 1v7a1 1 0 01-1 1H2a1 1 0 01-1-1V4z"/>
                  </svg>
                </div>
                <div>
                  <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">Delete folder only</div>
                  <div className="text-[11px] text-gray-400 mt-0.5">Charts will be kept and moved to <span className="font-medium">All Charts</span></div>
                </div>
              </button>

              {/* Option 2: Folder + data */}
              <button
                onClick={handleDeleteFolderWithData}
                disabled={deleteFolderLoading}
                className="w-full flex items-start gap-3 px-4 py-3.5 border-2 border-gray-200 dark:border-gray-600 hover:border-red-400 dark:hover:border-red-500 rounded-xl transition-all text-left group"
              >
                <div className="w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                  <svg className="w-4 h-4 text-red-600" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 4h12M6 4V2h4v2M5 4v9a1 1 0 001 1h4a1 1 0 001-1V4"/>
                  </svg>
                </div>
                <div>
                  <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">Delete folder + all charts</div>
                  <div className="text-[11px] text-gray-400 mt-0.5">All {folderDatasets.length} chart{folderDatasets.length !== 1 ? 's' : ''} will be moved to <span className="font-medium">Trash Bin</span></div>
                </div>
              </button>

              <button
                onClick={() => setDeleteFolderTarget(null)}
                className="w-full py-2.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header info */}
      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
        <div className="text-[10px] text-gray-400">
          {datasets.length} Total &nbsp;·&nbsp;
          Viewing: <span className="font-semibold text-gray-600 dark:text-gray-300">
            {selFolderId === null ? 'All Charts' : (selFolder?.name || 'Folder')}
          </span>
          {selFolderId !== null && <span className="ml-1">({filtered.length} charts)</span>}
        </div>
      </div>

      {/* Folder tabs */}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <div className="flex gap-1.5 flex-wrap flex-1">
          <button
            onClick={() => setSelFolderId(null)}
            className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-all
              ${selFolderId === null
                ? 'bg-red-600 border-red-600 text-white'
                : 'border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
            All Charts
            <span className={`ml-1.5 text-[9px] font-bold px-1 py-0.5 rounded-full ${selFolderId === null ? 'bg-white/20' : 'bg-gray-100 dark:bg-gray-700 text-gray-500'}`}>
              {datasets.length}
            </span>
          </button>

          {folders.map(f => (
            <div key={f.id} className="relative group flex items-center">
              <button
                onClick={() => setSelFolderId(f.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-all pr-7
                  ${selFolderId === f.id
                    ? 'bg-red-600 border-red-600 text-white'
                    : 'border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
                {f.name}
                <span className={`ml-1.5 text-[9px] font-bold px-1 py-0.5 rounded-full ${selFolderId === f.id ? 'bg-white/20' : 'bg-gray-100 dark:bg-gray-700 text-gray-500'}`}>
                  {datasets.filter(d => d.folder_id === f.id).length}
                </span>
              </button>
              <button
                onClick={e => { e.stopPropagation(); setDeleteFolderTarget(f); }}
                title={`Delete folder "${f.name}"`}
                className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full flex items-center justify-center transition-all
                  ${selFolderId === f.id
                    ? 'text-white/70 hover:text-white hover:bg-white/20'
                    : 'text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30'}
                  opacity-0 group-hover:opacity-100`}
              >
                <svg className="w-2.5 h-2.5" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <line x1="2" y1="2" x2="8" y2="8"/><line x1="8" y1="2" x2="2" y2="8"/>
                </svg>
              </button>
            </div>
          ))}
        </div>
        <button
          onClick={() => setNewFolderOpen(true)}
          className="px-2.5 py-1 rounded-full text-[11px] border border-dashed border-gray-300 dark:border-gray-600 text-gray-400 hover:border-red-400 hover:text-red-500 transition-colors">
          + New Folder
        </button>
      </div>

      {/* Charts grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl">
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-3">
            No charts in "{selFolderId === null ? 'All Charts' : (selFolder?.name || 'this folder')}" yet.
          </div>
          <button onClick={onUpload} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors">+ Upload Data</button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map(d => (
            <div
              key={d.id}
              id={`chart-${d.id}`}
              className={`rounded-xl transition-all duration-500 ${highlightId === d.id ? 'ring-4 ring-red-500 ring-offset-2 dark:ring-offset-gray-900 shadow-lg shadow-red-500/20' : ''}`}
            >
              <ChartCard
                dataset={d} folders={folders} onDelete={onDelete}
                onUpdate={(id, patch) => {
                  // Clear highlight immediately when user interacts with any card
                  if (highlightId !== null) {
                    setHighlightId(null);
                    if (highlightTimer.current) clearTimeout(highlightTimer.current);
                  }
                  onUpdate(id, patch);
                }}
                onExportPDF={onExportPDF}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}