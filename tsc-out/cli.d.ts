import { Terminal } from './terminal';
export declare class CLI {
    commands: Record<string, (args: string[]) => Promise<void>>;
    constructor();
    get terminal(): Terminal;
    executeCommand(commandStr: string): Promise<void>;
    resolvePath(path?: string): string;
    cmdHelp(args: string[]): Promise<void>;
    cmdClear(args: string[]): Promise<void>;
    cmdLs(args: string[]): Promise<void>;
    cmdCd(args: string[]): Promise<void>;
    cmdCat(args: string[]): Promise<void>;
    cmdEcho(args: string[]): Promise<void>;
    cmdBrowserJs(args: string[]): Promise<void>;
    browserjsNew(projectName: string): Promise<void>;
    browserjsStart(): Promise<void>;
}
