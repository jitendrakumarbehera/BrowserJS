export declare class VFS {
    db: IDBDatabase | null;
    ready: Promise<void>;
    constructor();
    writeFile(path: string, content: string): Promise<void>;
    readFile(path: string): Promise<string | undefined>;
    exists(path: string): Promise<boolean>;
    clear(): Promise<void>;
    listFiles(): Promise<string[]>;
}
export declare const vfsInstance: VFS;
