'use client';
// src/app/(app)/layout.tsx — Protected app shell
import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { authApi, datasetApi, folderApi } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import Sidebar from '@/components/Sidebar';
import ErrorBoundary from '@/components/ErrorBoundary';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { setUser, setToken, setDatasets, setFolders, dark } = useAppStore();

  useEffect(() => {
    const token = localStorage.getItem('dv_token');
    if (!token) { router.replace('/auth'); return; }
    setToken(token);

    authApi.me()
      .then((user) => {
        setUser(user);
        return Promise.all([datasetApi.list(), folderApi.list()]);
      })
      .then(([ds, folders]) => {
        setDatasets(ds);
        setFolders(folders);
      })
      .catch(() => {
        router.replace('/auth');
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg)' }}>
      <Sidebar currentPath={pathname} />
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        <ErrorBoundary>
          {children}
        </ErrorBoundary>
      </main>
    </div>
  );
}
