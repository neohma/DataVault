// src/hooks/useDatasets.ts
// Convenience hook for dataset + folder operations with toast feedback
import { useCallback } from 'react';
import { datasetApi, folderApi } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import { useToast } from '@/components/ui/Toast';
import { Dataset, ChartType, ColorKey } from '@/types';

export function useDatasets() {
  const {
    datasets, folders,
    addDataset, updateDataset, removeDataset,
    addFolder, removeFolder,
  } = useAppStore();
  const toast = useToast();

  const deleteDataset = useCallback(async (id: string) => {
    await datasetApi.delete(id);
    removeDataset(id);
  }, [removeDataset]);

  const patchDataset = useCallback(async (
    id: string,
    patch: Partial<Pick<Dataset, 'chartType' | 'color' | 'top10' | 'folderId' | 'name'>>
  ) => {
    const updated = await datasetApi.update(id, patch);
    updateDataset(id, updated);
    return updated;
  }, [updateDataset]);

  const createFolder = useCallback(async (name: string) => {
    const f = await folderApi.create(name);
    addFolder(f);
    toast(`Folder "${name}" created.`, 'success');
    return f;
  }, [addFolder, toast]);

  const deleteFolder = useCallback(async (id: string) => {
    const folder = folders.find((f) => f.id === id);
    await folderApi.delete(id);
    removeFolder(id);
    if (folder) toast(`Folder "${folder.name}" deleted.`, 'info');
  }, [folders, removeFolder, toast]);

  return { datasets, folders, deleteDataset, patchDataset, createFolder, deleteFolder };
}
