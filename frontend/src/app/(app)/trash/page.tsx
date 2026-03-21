'use client';
// src/app/(app)/trash/page.tsx
import { useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { datasetApi } from '@/lib/api';
import Topbar from '@/components/Topbar';
import Button from '@/components/ui/Button';

export default function TrashPage() {
  const { trashItems, setTrashItems, removeTrashItem, addDataset } = useAppStore();

  useEffect(() => {
    datasetApi.listTrash().then(setTrashItems).catch(console.error);
  }, [setTrashItems]);

  async function restore(id: string) {
    const ds = await datasetApi.restore(id);
    addDataset(ds);
    removeTrashItem(id);
  }

  async function permDelete(id: string) {
    await datasetApi.permanentDelete(id);
    removeTrashItem(id);
  }

  async function emptyTrash() {
    await Promise.all(trashItems.map((t) => datasetApi.permanentDelete(t.id)));
    setTrashItems([]);
  }

  return (
    <>
      <Topbar
        title="Trash Bin"
        subtitle="Deleted datasets — restored within 30 days"
        right={trashItems.length > 0 ? (
          <Button variant="danger" size="md" onClick={emptyTrash}>Empty trash</Button>
        ) : undefined}
      />

      <div className="flex-1 overflow-y-auto p-5">
        {trashItems.length === 0 ? (
          <div className="card text-center py-10 text-xs" style={{ color: 'var(--t3)' }}>Trash is empty.</div>
        ) : (
          <div className="flex flex-col gap-2">
            {trashItems.map((t) => {
              const daysLeft = Math.max(0, 30 - Math.floor((Date.now() - new Date(t.deletedAt).getTime()) / (24 * 60 * 60 * 1000)));
              return (
                <div key={t.id} className="card flex items-center gap-3" style={{ padding: '12px 14px' }}>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold" style={{ color: 'var(--t2)' }}>{t.name}</div>
                    <div className="text-[10px]" style={{ color: 'var(--t3)' }}>
                      {t.rowCount} rows · {t.filename} · Deleted {new Date(t.deletedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold flex-shrink-0" style={{ color: daysLeft <= 5 ? '#DC2626' : 'var(--t3)' }}>{daysLeft}d left</span>
                  <Button variant="secondary" size="sm" onClick={() => restore(t.id)}>Restore</Button>
                  <Button variant="danger" size="sm" onClick={() => permDelete(t.id)}>Delete</Button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
