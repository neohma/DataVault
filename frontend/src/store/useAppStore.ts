// src/store/useAppStore.ts
import { create } from 'zustand';
import { Dataset, Folder, TrashItem, User } from '@/types';

interface AppState {
  // Auth
  user: User | null;
  token: string | null;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  logout: () => void;

  // Theme
  dark: boolean;
  toggleDark: () => void;

  // Sidebar
  sidebarOpen: boolean;
  toggleSidebar: () => void;

  // Datasets — ALL datasets regardless of folder
  datasets: Dataset[];
  setDatasets: (ds: Dataset[]) => void;
  addDataset: (ds: Dataset) => void;
  updateDataset: (id: string, patch: Partial<Dataset>) => void;
  removeDataset: (id: string) => void;

  // Folders
  folders: Folder[];
  setFolders: (f: Folder[]) => void;
  addFolder: (f: Folder) => void;
  removeFolder: (id: string) => void;

  // Active folder filter (My Charts page)
  activeFolderId: string;
  setActiveFolderId: (id: string) => void;

  // Trash
  trashItems: TrashItem[];
  setTrashItems: (items: TrashItem[]) => void;
  removeTrashItem: (id: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Auth
  user: null,
  token: null,
  setUser: (user) => set({ user }),
  setToken: (token) => {
    set({ token });
    if (typeof window !== 'undefined') {
      if (token) localStorage.setItem('dv_token', token);
      else localStorage.removeItem('dv_token');
    }
  },
  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('dv_token');
      localStorage.removeItem('dv_remembered_email');
    }
    set({ user: null, token: null, datasets: [], folders: [], trashItems: [] });
  },

  // Theme
  dark: false,
  toggleDark: () => set((s) => {
    const next = !s.dark;
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', next);
    }
    return { dark: next };
  }),

  // Sidebar
  sidebarOpen: true,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

  // Datasets
  datasets: [],
  setDatasets: (datasets) => set({ datasets }),
  addDataset: (ds) => set((s) => ({ datasets: [ds, ...s.datasets] })),
  updateDataset: (id, patch) =>
    set((s) => ({
      datasets: s.datasets.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    })),
  removeDataset: (id) =>
    set((s) => ({ datasets: s.datasets.filter((d) => d.id !== id) })),

  // Folders
  folders: [],
  setFolders: (folders) => set({ folders }),
  addFolder: (f) => set((s) => ({ folders: [...s.folders, f] })),
  removeFolder: (id) =>
    set((s) => ({ folders: s.folders.filter((f) => f.id !== id) })),

  // Active folder
  activeFolderId: 'all',
  setActiveFolderId: (id) => set({ activeFolderId: id }),

  // Trash
  trashItems: [],
  setTrashItems: (trashItems) => set({ trashItems }),
  removeTrashItem: (id) =>
    set((s) => ({ trashItems: s.trashItems.filter((t) => t.id !== id) })),
}));
