import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import AppLayout from './pages/AppLayout';

export default function App() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-xs text-gray-400">Loading DataVault…</div>
      </div>
    );
  }

  return user ? <AppLayout /> : <AuthPage />;
}
