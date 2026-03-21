'use client';
// src/app/(app)/charts/page.tsx
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAppStore } from '@/store/useAppStore';
import { datasetApi, folderApi } from '@/lib/api';
import ChartCard from '@/components/ChartCard';
import UploadModal from '@/components/UploadModal';
import Topbar from '@/components/Topbar';
import Button from '@/components/ui/Button';

function ChartsInner() {
  const searchParams = useSearchParams();
  const { datasets, folders, removeDataset, addFolder, removeFolder, activeFolderId, setActiveFolderId } = useAppStore();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);

  // Auto-open upload if ?upload=1
  useEffect(() => {
    if (searchParams.get('upload') === '1') setUploadOpen(true);
  }, [searchParams]);

  // Folder filter — 'all' shows every dataset regardless of folder
  const filtered = activeFolderId === 'all'
    ? datasets
    : datasets.filter((d) => d.folderId === activeFolderId);

  async function handleDelete(id: string) {
    await datasetApi.delete(id);
    removeDataset(id);
  }

  async function createFolder() {
    if (!newFolderName.trim()) return;
    const f = await folderApi.create(newFolderName.trim());
    addFolder(f);
    setNewFolderName('');
    setShowNewFolder(false);
  }

  async function deleteFolder(id: string) {
    await folderApi.delete(id);
    removeFolder(id);
    if (activeFolderId === id) setActiveFolderId('all');
  }

  return (
    <>
      <Topbar
        title="My Charts"
        subtitle={`${datasets.length} Total · File: ${activeFolderId === 'all' ? 'All Charts' : (folders.find((f) => f.id === activeFolderId)?.name ?? '—')}`}
        right={<Button variant="primary" size="md" onClick={() => setUploadOpen(true)}>+ Upload Data</Button>}
      />

      <div className="flex-1 overflow-y-auto p-5">
        {/* Folder tabs */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <button
            onClick={() => setActiveFolderId('all')}
            className="px-3 py-1 rounded-full text-xs font-semibold border transition-all"
            style={{
              borderColor: activeFolderId === 'all' ? '#DC2626' : 'var(--bdr2)',
              background: activeFolderId === 'all' ? '#DC2626' : 'transparent',
              color: activeFolderId === 'all' ? '#fff' : 'var(--t3)',
              cursor: 'pointer', fontFamily: 'inherit',
            }}
          >All Charts</button>

          {folders.map((f) => (
            <div key={f.id} className="flex items-center gap-1">
              <button
                onClick={() => setActiveFolderId(f.id)}
                className="px-3 py-1 rounded-full text-xs font-semibold border transition-all"
                style={{
                  borderColor: activeFolderId === f.id ? '#DC2626' : 'var(--bdr2)',
                  background: activeFolderId === f.id ? '#DC2626' : 'transparent',
                  color: activeFolderId === f.id ? '#fff' : 'var(--t3)',
                  cursor: 'pointer', fontFamily: 'inherit',
                }}
              >{f.name}</button>
              <button
                onClick={() => deleteFolder(f.id)}
                className="text-[10px] opacity-40 hover:opacity-100"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--t3)' }}
                title="Delete folder"
              >×</button>
            </div>
          ))}

          {/* New folder */}
          {showNewFolder ? (
            <div className="flex items-center gap-1.5">
              <input
                className="input-base text-xs py-1 px-2"
                style={{ width: '140px', marginBottom: 0 }}
                placeholder="Folder name"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && createFolder()}
                autoFocus
              />
              <button onClick={createFolder} className="text-[10px] px-2 py-1 rounded-full" style={{ background: '#DC2626', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>Save</button>
              <button onClick={() => setShowNewFolder(false)} className="text-[10px]" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--t3)' }}>×</button>
            </div>
          ) : (
            <button
              onClick={() => setShowNewFolder(true)}
              className="px-3 py-1 rounded-full text-xs border border-dashed"
              style={{ borderColor: 'var(--bdr2)', color: 'var(--t3)', background: 'transparent', cursor: 'pointer', fontFamily: 'inherit' }}
            >+ New Folder</button>
          )}
        </div>

        {/* Charts grid — ALL charts shown, folder is just a tag */}
        {filtered.length === 0 ? (
          <div className="card text-center py-10">
            <div className="text-sm font-semibold mb-1.5" style={{ color: 'var(--t1)' }}>No charts yet</div>
            <div className="text-xs mb-4" style={{ color: 'var(--t3)' }}>
              {activeFolderId === 'all' ? 'Upload a file to get started.' : 'No charts in this folder yet.'}
            </div>
            <Button variant="primary" size="md" onClick={() => setUploadOpen(true)}>+ Upload Data</Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filtered.map((ds) => (
              <ChartCard key={ds.id} dataset={ds} onDelete={handleDelete} folders={folders} />
            ))}
          </div>
        )}
      </div>

      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </>
  );
}

export default function ChartsPage() {
  return (
    <Suspense fallback={<div className="flex-1 flex items-center justify-center" style={{ color: 'var(--t3)' }}>Loading…</div>}>
      <ChartsInner />
    </Suspense>
  );
}
