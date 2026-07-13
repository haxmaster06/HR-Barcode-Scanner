const DB_NAME = 'hbm_careers_files_db';
const DB_VERSION = 1;
const STORE_NAME = 'file_drafts';

function getDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('IndexedDB is only available in the browser'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
  });
}

export async function saveFileDraft(key: string, file: File | null | undefined): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      if (!file) {
        const request = store.delete(key);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      } else {
        const request = store.put(file, key);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      }
    });
  } catch (error) {
    console.error('Failed to save file to IndexedDB:', error);
  }
}

export async function getFileDraft(key: string): Promise<File | null> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(key);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error('Failed to get file from IndexedDB:', error);
    return null;
  }
}

export async function deleteFileDraft(key: string): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(key);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error('Failed to delete file from IndexedDB:', error);
  }
}

export async function clearAllFileDrafts(prefix: string): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.openKeyCursor();
      const keysToDelete: string[] = [];

      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          const key = cursor.key as string;
          if (key.startsWith(prefix)) {
            keysToDelete.push(key);
          }
          cursor.continue();
        } else {
          // Delete all gathered keys
          if (keysToDelete.length === 0) {
            resolve();
            return;
          }
          let deletedCount = 0;
          keysToDelete.forEach(k => {
            const delReq = store.delete(k);
            delReq.onsuccess = () => {
              deletedCount++;
              if (deletedCount === keysToDelete.length) {
                resolve();
              }
            };
            delReq.onerror = () => reject(delReq.error);
          });
        }
      };
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error('Failed to clear file drafts from IndexedDB:', error);
  }
}
