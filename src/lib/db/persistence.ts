import { 
  BrowserCollectionCoordinator, 
  createBrowserWASQLitePersistence, 
  openBrowserWASQLiteIDBDatabase 
} from '@tanstack/browser-db-sqlite-persistence';
import sqliteWasm from '@sqlite.org/sqlite-wasm';

const DB_NAME = 'koa_offline_db';

// 1. Singleton Guard for HMR (Vite/AI Studio stability)
declare global {
  var __koa_db_persistence: any;
  var __koa_db_coordinator: any;
}

async function initPersistentStorage() {
  // Reuse existing connection if Vite reloads the file
  if (globalThis.__koa_db_persistence) {
    return { 
      persistence: globalThis.__koa_db_persistence, 
      coordinator: globalThis.__koa_db_coordinator 
    };
  }

  // 2. Initialize Coordinator to manage cross-tab state
  const coordinator = new BrowserCollectionCoordinator({ dbName: DB_NAME });

  // 3. Open SQLite using the IndexedDB VFS (Architecture Compliant)
  // This avoids the 'sqlite3_open_v2' locking errors found in OPFS
  const database = await openBrowserWASQLiteIDBDatabase({ 
    databaseName: DB_NAME 
  });

  const persistence = createBrowserWASQLitePersistence({ 
    database, 
    coordinator, 
    getSqlite: () => sqliteWasm() 
  });

  // 4. Cache globally to prevent re-initialization crashes
  globalThis.__koa_db_persistence = persistence;
  globalThis.__koa_db_coordinator = coordinator;

  console.log('✅ [Database] SQLite-on-IndexedDB Vault Established.');
  return { persistence, coordinator };
}

// Top-level await ensures the rest of the app waits for the DB
const { persistence, coordinator } = await initPersistentStorage();

export const sqlitePersistence = persistence;
export { coordinator };
