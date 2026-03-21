import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import type { Dataset, Folder } from '../types';

export function useDatasets() {
  const [datasets, setDatasets]   = useState<Dataset[]>([]);
  const [trash, setTrash]         = useState<Dataset[]>([]);
  const [folders, setFolders]     = useState<Folder[]>([]);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dsRes, trRes, folRes] = await Promise.all([
        api.get<Dataset[]>('/datasets'),
        api.get<Dataset[]>('/datasets/trash'),
        api.get<Folder[]>('/folders'),
      ]);
      setDatasets(dsRes.data);
      setTrash(trRes.data);
      setFolders(folRes.data);
    } catch (e: unknown) {
      setError('Failed to load data');
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const createDataset = async (payload: Partial<Dataset>) => {
    const res = await api.post<Dataset>('/datasets', payload);
    setDatasets(prev => [res.data, ...prev]);
    return res.data;
  };

  const updateDataset = async (id: number, payload: Partial<Dataset>) => {
    const res = await api.patch<Dataset>(`/datasets/${id}`, payload);
    setDatasets(prev => prev.map(d => d.id === id ? res.data : d));
    return res.data;
  };

  const softDelete = async (id: number) => {
    await api.delete(`/datasets/${id}`);
    const item = datasets.find(d => d.id === id);
    if (item) {
      setDatasets(prev => prev.filter(d => d.id !== id));
      setTrash(prev => [{ ...item, is_deleted: true, deleted_at: new Date().toISOString() }, ...prev]);
    }
  };

  const restore = async (id: number) => {
    const res = await api.post<Dataset>(`/datasets/trash/${id}/restore`);
    setTrash(prev => prev.filter(d => d.id !== id));
    setDatasets(prev => [res.data, ...prev]);
  };

  const permDelete = async (id: number) => {
    await api.delete(`/datasets/trash/${id}`);
    setTrash(prev => prev.filter(d => d.id !== id));
  };

  const emptyTrash = async () => {
    await api.delete('/datasets/trash');
    setTrash([]);
  };

  const createFolder = async (name: string) => {
    const res = await api.post<Folder>('/folders', { name });
    setFolders(prev => [...prev, res.data]);
    return res.data;
  };

  const deleteFolder = async (id: number) => {
    await api.delete(`/folders/${id}`);
    setFolders(prev => prev.filter(f => f.id !== id));
  };

  return {
    datasets, trash, folders, loading, error,
    fetchAll, createDataset, updateDataset, softDelete,
    restore, permDelete, emptyTrash, createFolder, deleteFolder,
  };
}
