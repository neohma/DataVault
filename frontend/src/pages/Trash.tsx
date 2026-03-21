import { useState } from 'react';
import type { Dataset } from '../types';

interface Props {
  trash: Dataset[];
  onRestore: (id: number) => void;
  onPermDelete: (id: number) => void;
  onEmptyTrash: () => void;
}

export default function Trash({ trash, onRestore, onPermDelete, onEmptyTrash }: Props) {
  const now = Date.now();
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  const handlePermDelete = (id: number) => {
    setConfirmId(id);
  };

  const handleEmptyTrash = () => {
    setConfirmEmpty(true);
  };

  return (
    <div>
      {/* Confirm single delete popup */}
      {confirmId !== null && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 w-full max-w-sm shadow-2xl">
            <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg className="w-5 h-5 text-red-600" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 4h12M6 4V2h4v2M5 4v9a1 1 0 001 1h4a1 1 0 001-1V4"/>
              </svg>
            </div>
            <div className="text-sm font-bold text-gray-900 dark:text-gray-100 text-center mb-1">Permanently Delete?</div>
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center mb-5">
              This dataset will be permanently deleted and cannot be recovered.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => { onPermDelete(confirmId); setConfirmId(null); }}
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                Yes, delete
              </button>
              <button
                onClick={() => setConfirmId(null)}
                className="flex-1 py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm empty trash popup */}
      {confirmEmpty && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 w-full max-w-sm shadow-2xl">
            <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg className="w-5 h-5 text-red-600" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 4h12M6 4V2h4v2M5 4v9a1 1 0 001 1h4a1 1 0 001-1V4"/>
              </svg>
            </div>
            <div className="text-sm font-bold text-gray-900 dark:text-gray-100 text-center mb-1">Empty Trash?</div>
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center mb-5">
              All {trash.length} item{trash.length !== 1 ? 's' : ''} will be permanently deleted. This cannot be undone.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => { onEmptyTrash(); setConfirmEmpty(false); }}
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                Yes, empty trash
              </button>
              <button
                onClick={() => setConfirmEmpty(false)}
                className="flex-1 py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-1">
        <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">Trash Bin</div>
        {trash.length > 0 && (
          <button
            onClick={handleEmptyTrash}
            className="text-xs px-3 py-1.5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors font-semibold"
          >
            Empty trash
          </button>
        )}
      </div>
      <div className="text-xs text-gray-400 mb-4">Deleted datasets stay here for 30 days. You can restore them anytime before that.</div>

      {trash.length === 0 ? (
        <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl p-10 text-center text-xs text-gray-400">Trash is empty.</div>
      ) : (
        <div className="space-y-2">
          {trash.map(d => {
            const deletedAt = d.deleted_at ? new Date(d.deleted_at).getTime() : now;
            const daysLeft = Math.max(0, 30 - Math.floor((now - deletedAt) / (24*60*60*1000)));
            return (
              <div key={d.id} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-gray-600 dark:text-gray-300">{d.name}</div>
                  <div className="text-[10px] text-gray-400 mt-0.5">
                    {d.row_count} rows · {d.filename} · Deleted {d.deleted_at ? new Date(d.deleted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                  </div>
                </div>
                <span className="text-[10px] font-medium text-red-500 flex-shrink-0">{daysLeft}d left</span>
                <button
                  onClick={() => onRestore(d.id)}
                  className="text-[10px] px-2.5 py-1 border border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors flex-shrink-0"
                >
                  Restore
                </button>
                <button
                  onClick={() => handlePermDelete(d.id)}
                  className="text-[10px] px-2.5 py-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 text-red-600 dark:text-red-400 hover:bg-red-100 rounded-lg transition-colors flex-shrink-0"
                >
                  Delete
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}