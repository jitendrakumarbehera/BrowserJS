const DB_NAME = 'ng_browser_vfs';
const STORE_NAME = 'files';

class VFS {
    constructor() {
        this.db = null;
        this.ready = new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, 1);
            request.onupgradeneeded = (e) => {
                e.target.result.createObjectStore(STORE_NAME);
            };
            request.onsuccess = (e) => {
                this.db = e.target.result;
                resolve();
            };
            request.onerror = () => reject(request.error);
        });
    }

    async writeFile(path, content) {
        // Ensure path starts with /
        if (!path.startsWith('/')) path = '/' + path;
        
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(STORE_NAME, 'readwrite');
            const store = tx.objectStore(STORE_NAME);
            store.put(content, path);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    }

    async readFile(path) {
         if (!path.startsWith('/')) path = '/' + path;
         
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(STORE_NAME, 'readonly');
            const store = tx.objectStore(STORE_NAME);
            const request = store.get(path);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
    
    async exists(path) {
        const content = await this.readFile(path);
        return content !== undefined;
    }

    async clear() {
        await this.ready;
        return new Promise((resolve, reject) => {
             const tx = this.db.transaction(STORE_NAME, 'readwrite');
             const store = tx.objectStore(STORE_NAME);
             store.clear();
             tx.oncomplete = () => resolve();
             tx.onerror = () => reject(tx.error);
        });
    }
    
    async listFiles() {
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(STORE_NAME, 'readonly');
            const store = tx.objectStore(STORE_NAME);
            const request = store.getAllKeys();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
}

const vfsInstance = new VFS();

if (typeof window !== 'undefined') {
    window.vfs = vfsInstance;
}
if (typeof self !== 'undefined') {
    self.vfs = vfsInstance;
}
