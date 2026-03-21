// src/lib/api.ts — Typed API client for DataVault backend
import { Dataset, Folder, TrashItem, User } from '@/types';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('dv_token');
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

// ── Auth ─────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  me: () => request<User>('/api/auth/me'),

  updateProfile: (data: {
    name?: string;
    role?: string;
    email?: string;
    currentPassword?: string;
    newPassword?: string;
  }) =>
    request<User>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  resetPassword: (email: string, newPassword: string) =>
    request<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, newPassword }),
    }),
};

// ── Datasets ──────────────────────────────────────────────────────────────
export const datasetApi = {
  // Get ALL datasets — folder is just metadata
  list: () => request<Dataset[]>('/api/datasets'),

  create: (data: Omit<Dataset, 'id' | 'userId' | 'uploadedAt' | 'updatedAt' | 'folder'>) =>
    request<Dataset>('/api/datasets', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<Pick<Dataset, 'chartType' | 'color' | 'top10' | 'folderId' | 'name'>>) =>
    request<Dataset>(`/api/datasets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    request<{ message: string }>(`/api/datasets/${id}`, { method: 'DELETE' }),

  // Trash
  listTrash: () => request<TrashItem[]>('/api/datasets/trash/list'),
  restore: (trashId: string) =>
    request<Dataset>(`/api/datasets/trash/${trashId}/restore`, { method: 'POST' }),
  permanentDelete: (trashId: string) =>
    request<{ message: string }>(`/api/datasets/trash/${trashId}`, { method: 'DELETE' }),
};

// ── Folders ───────────────────────────────────────────────────────────────
export const folderApi = {
  list: () => request<Folder[]>('/api/folders'),
  create: (name: string) =>
    request<Folder>('/api/folders', { method: 'POST', body: JSON.stringify({ name }) }),
  delete: (id: string) =>
    request<{ message: string }>(`/api/folders/${id}`, { method: 'DELETE' }),
};

// ── Stats ─────────────────────────────────────────────────────────────────
export const statsApi = {
  get: () =>
    request<{
      datasetCount: number;
      trashCount: number;
      folderCount: number;
      totalRows: number;
      avgReturn: number | null;
    }>('/api/stats'),
};
