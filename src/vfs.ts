const DB_NAME = 'ng_browser_vfs';
const STORE_NAME = 'files';

export class VFS {
    public db: IDBDatabase | null = null;
    public ready: Promise<void>;

    constructor() {
        this.ready = new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, 1);
            request.onupgradeneeded = (e: IDBVersionChangeEvent) => {
                const target = e.target as IDBOpenDBRequest;
                target.result.createObjectStore(STORE_NAME);
            };
            request.onsuccess = (e: Event) => {
                const target = e.target as IDBOpenDBRequest;
                this.db = target.result;
                resolve();
            };
            request.onerror = () => reject(request.error);
        });
    }

    async writeFile(path: string, content: string): Promise<void> {
        if (!path.startsWith('/')) path = '/' + path;

        await this.ready;
        return new Promise((resolve, reject) => {
            if (!this.db) return reject('DB not initialized');
            const tx = this.db.transaction(STORE_NAME, 'readwrite');
            const store = tx.objectStore(STORE_NAME);
            store.put(content, path);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    }

    async readFile(path: string): Promise<string | undefined> {
        if (!path.startsWith('/')) path = '/' + path;

        await this.ready;
        return new Promise((resolve, reject) => {
            if (!this.db) return reject('DB not initialized');
            const tx = this.db.transaction(STORE_NAME, 'readonly');
            const store = tx.objectStore(STORE_NAME);
            const request = store.get(path);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async exists(path: string): Promise<boolean> {
        const content = await this.readFile(path);
        return content !== undefined;
    }

    async clear(): Promise<void> {
        await this.ready;
        return new Promise((resolve, reject) => {
            if (!this.db) return reject('DB not initialized');
            const tx = this.db.transaction(STORE_NAME, 'readwrite');
            const store = tx.objectStore(STORE_NAME);
            store.clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    }

    async listFiles(): Promise<string[]> {
        await this.ready;
        return new Promise((resolve, reject) => {
            if (!this.db) return reject('DB not initialized');
            const tx = this.db.transaction(STORE_NAME, 'readonly');
            const store = tx.objectStore(STORE_NAME);
            const request = store.getAllKeys();
            request.onsuccess = () => resolve(request.result as string[]);
            request.onerror = () => reject(request.error);
        });
    }
}

export const vfsInstance = new VFS();

// Fallback logic for access in contexts that might still try global lookup.
if (typeof window !== 'undefined') {
    (window as any).vfs = vfsInstance;
}
if (typeof self !== 'undefined') {
    (self as any).vfs = vfsInstance;
}
