import { useEffect, useState } from 'react';
import { useNetworkStatus } from './useNetworkStatus';
import { supabase } from '../lib/supabase'; // <-- Switched to relative path
import { 
  animalsCollection, 
  usersCollection, 
  operationalListsCollection,
  orgSettingsCollection
} from '../lib/db'; // <-- Switched to relative path

export function useOfflinePreloader() {
  const [isReady, setIsReady] = useState(false);
  const { isOnline } = useNetworkStatus();

  useEffect(() => {
    let isMounted = true;

    async function executeGlobalSync() {
      if (!isOnline) {
        if (isMounted) setIsReady(true);
        return;
      }

      try {
        console.log('📡 [Sync] Hydrating local SQLite-on-IndexedDB vault...');
        
        const [listsRes, usersRes, animalsRes, orgRes] = await Promise.all([
          supabase.from('operational_lists').select('*').eq('is_deleted', false),
          supabase.from('users').select('*'),
          supabase.from('animals').select('*').eq('is_deleted', false),
          supabase.from('organisations').select('*').single()
        ]);

        const syncTable = async (collection: any, data: any[] | null) => {
          if (!data || data.length === 0) return;
          await Promise.all(data.map(item => collection.upsert(item).catch(() => {})));
        };

        await Promise.all([
          syncTable(operationalListsCollection, listsRes.data),
          syncTable(usersCollection, usersRes.data),
          syncTable(animalsCollection, animalsRes.data),
          syncTable(orgSettingsCollection, orgRes.data ? [orgRes.data] : [])
        ]);

        console.log('✅ [Sync] Vault Hydration complete.');
      } catch (error) {
        console.error('🛑 [Sync] Hydration failed:', error);
      } finally {
        if (isMounted) setIsReady(true);
      }
    }

    executeGlobalSync();
    return () => { isMounted = false; };
  }, [isOnline]);

  return { isReady };
}
