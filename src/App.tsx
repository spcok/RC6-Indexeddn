import { useEffect, useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { queryClient } from './lib/queryClient';
import { useAuthStore } from './store/authStore';
import { router } from './router';
import ErrorBoundary from './components/ErrorBoundary';
import { useSupabaseRealtime } from './hooks/useSupabaseRealtime';
import { useOfflinePreloader } from './hooks/useOfflinePreloader';

function GlobalHooks() {
  useSupabaseRealtime();
  return null;
}

export default function App() {
  const initialize = useAuthStore(state => state.initialize);
  const currentUser = useAuthStore(state => state.currentUser);
  const [isAuthHydrated, setIsAuthHydrated] = useState(false);

  // ACTIVATE THE SYNC ENGINE
  const { isReady: isSyncReady } = useOfflinePreloader();

  useEffect(() => {
    initialize().finally(() => {
      setIsAuthHydrated(true);
    });
  }, [initialize]);

  // App loading state blocks until Auth & Local DB are ready
  if (!isAuthHydrated || !isSyncReady) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-gray-50">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        <p className="mt-4 text-sm font-medium text-gray-500">Establishing Vault Connection...</p>
      </div>
    );
  }

  const authContext = {
    isAuthenticated: !!currentUser,
    permissions: currentUser?.permissions,
  };

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <GlobalHooks />
        <RouterProvider router={router} context={{ auth: authContext }} />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
