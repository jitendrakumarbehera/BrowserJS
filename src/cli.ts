import { vfsInstance } from './vfs';
import { Terminal } from './terminal';
import * as coreApi from './core';
import * as pipelineApi from './pipeline';
import * as microservicesApi from './microservices';
import * as scheduleApi from './schedule';

declare const ts: any;

export class CLI {
    public commands: Record<string, (args: string[]) => Promise<void>>;

    constructor() {
        this.commands = {
            'help': this.cmdHelp.bind(this),
            'clear': this.cmdClear.bind(this),
            'ls': this.cmdLs.bind(this),
            'cd': this.cmdCd.bind(this),
            'cat': this.cmdCat.bind(this),
            'echo': this.cmdEcho.bind(this),
            'browserjs': this.cmdBrowserJs.bind(this)
        };
    }

    get terminal(): Terminal {
        return (window as any).terminal;
    }

    async executeCommand(commandStr: string) {
        const parts = commandStr.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
        if (parts.length === 0) return;

        const args = parts.map(p => p.startsWith('"') && p.endsWith('"') ? p.slice(1, -1) : p);
        const cmd = args.shift();

        if (cmd && this.commands[cmd]) {
            try {
                await this.commands[cmd](args);
            } catch (err: any) {
                this.terminal.print(`Error executing ${cmd}: ${err.message}`, 'error');
            }
        } else {
            this.terminal.print(`${cmd}: command not found`, 'error');
        }
    }

    resolvePath(path?: string): string {
        if (!path) return this.terminal.currentDir;
        if (path.startsWith('/')) return path;

        let currentParts = this.terminal.currentDir.split('/').filter(Boolean);
        let pathParts = path.split('/').filter(Boolean);

        for (let part of pathParts) {
            if (part === '..') {
                currentParts.pop();
            } else if (part !== '.') {
                currentParts.push(part);
            }
        }

        return '/' + currentParts.join('/');
    }

    async cmdHelp(args: string[]) {
        this.terminal.print('Available commands:');
        this.terminal.print('  help     - Show this help message');
        this.terminal.print('  clear    - Clear the terminal screen');
        this.terminal.print('  ls       - List directory contents');
        this.terminal.print('  cd <dir> - Change current directory');
        this.terminal.print('  cat <file>- Print file contents');
        this.terminal.print('  echo <txt>- Print text to terminal');
        this.terminal.print('  browserjs- BrowserJS CLI Emulator');
    }

    async cmdClear(args: string[]) {
        this.terminal.clear();
    }

    async cmdLs(args: string[]) {
        const dir = this.resolvePath(args[0]);
        const allFiles = await vfsInstance.listFiles();

        const prefix = dir === '/' ? '/' : dir + '/';
        const filesInDir = new Set<string>();

        for (let file of allFiles) {
            if (file.startsWith(prefix) && file !== dir) {
                const relative = file.slice(prefix.length);
                const nextSlash = relative.indexOf('/');
                if (nextSlash === -1) {
                    filesInDir.add(relative);
                } else {
                    filesInDir.add(relative.slice(0, nextSlash) + '/');
                }
            }
        }

        if (filesInDir.size === 0) return;
        this.terminal.print(Array.from(filesInDir).sort().join('  '));
    }

    async cmdCd(args: string[]) {
        const target = args[0] || '/';
        const newDir = this.resolvePath(target);
        if (newDir === '/') {
            this.terminal.currentDir = '/';
            this.terminal.updatePrompt();
            return;
        }

        const allFiles = await vfsInstance.listFiles();
        const prefix = newDir + '/';
        const exists = allFiles.some(f => f.startsWith(prefix));

        if (exists) {
            this.terminal.currentDir = newDir;
            this.terminal.updatePrompt();
        } else {
            this.terminal.print(`cd: ${target}: No such file or directory`, 'error');
        }
    }

    async cmdCat(args: string[]) {
        if (args.length === 0) {
            this.terminal.print('cat: missing file operand', 'error');
            return;
        }
        const file = this.resolvePath(args[0]);
        if (await vfsInstance.exists(file)) {
            const content = await vfsInstance.readFile(file);
            const lines = (content || '').split('\n');
            for (let line of lines) {
                this.terminal.print(line);
            }
        } else {
            this.terminal.print(`cat: ${args[0]}: No such file or directory`, 'error');
        }
    }

    async cmdEcho(args: string[]) {
        let redirectIdx = args.indexOf('>');
        if (redirectIdx !== -1) {
            const text = args.slice(0, redirectIdx).join(' ');
            const file = this.resolvePath(args[redirectIdx + 1]);
            await vfsInstance.writeFile(file, text);
        } else {
            this.terminal.print(args.join(' '));
        }
    }

    async cmdBrowserJs(args: string[]) {
        if (args.length === 0) {
            this.terminal.print('Available Commands:');
            this.terminal.print('  new <name>       - Creates a new application');
            this.terminal.print('  start            - Starts the application');
            return;
        }
        const action = args[0];
        if (action === 'new') {
            await this.browserjsNew(args[1]);
        } else if (action === 'start') {
            await this.browserjsStart();
        } else {
            this.terminal.print(`browserjs: unknown command '${action}'`, 'error');
        }
    }

    async browserjsNew(projectName: string) {
        if (!projectName) {
            this.terminal.print('The `browserjs new` command requires a name argument.', 'error');
            return;
        }

        const basePath = this.resolvePath(projectName);

        const files = {
            'src/app.controller.ts': `import { Controller, Get } from '@browserjs/common';
import { AppService } from './app.service';

@Controller('hello')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}`,
            'src/app.service.ts': `import { Injectable } from '@browserjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello from Browser-BrowserJS!';
  }
}`,
            'src/app.module.ts': `import { Module } from '@browserjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}`,
            'src/main.ts': `import { BrowserJsFactory } from '@browserjs/core';
import { setupMainThreadMessaging } from '@browserjs/browser';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await BrowserJsFactory.create(AppModule);
  // Re-bind the core to the SW Messaging
  setupMainThreadMessaging(app);
  console.log('BrowserJS Application successfully started!');
}
bootstrap();`
        };

        for (const [relPath, content] of Object.entries(files)) {
            const fullPath = `${basePath}/${relPath}`;
            await vfsInstance.writeFile(fullPath, content);
            this.terminal.print(`CREATE ${fullPath} (${content.length} bytes)`, 'success');
        }

        this.terminal.currentDir = basePath;
        this.terminal.updatePrompt();
        this.terminal.print(`✔ Packages installed successfully.`, 'success');
        this.terminal.print(`Successfully initialized git.`, 'info');
    }

    async browserjsStart() {
        if (typeof ts === 'undefined') {
            this.terminal.print('TypeScript compiler (CDN) not loaded yet.', 'error');
            return;
        }

        this.terminal.print('Starting BrowserJS Application in browser...', 'info');

        const basePath = this.terminal.currentDir === '/' ? '' : this.terminal.currentDir;
        const allFiles = await vfsInstance.listFiles();
        const tsFiles = allFiles.filter(f => f.startsWith(`${basePath}/src/`) && f.endsWith('.ts'));

        if (tsFiles.length === 0) {
            this.terminal.print(`No src/ files found in ${this.terminal.currentDir}`, 'error');
            return;
        }

        // Expose framework packages to evaluation scope via window
        // The compiled TS will use standard commonjs require()
        const frameworkPackages: any = {
            '@browserjs/common': { ...coreApi, ...pipelineApi },
            '@browserjs/core': { BrowserJsFactory: coreApi.BrowserJsFactory },
            '@browserjs/microservices': microservicesApi,
            '@browserjs/schedule': scheduleApi,
            '@browserjs/browser': { setupMainThreadMessaging: (window as any)._setupMessaging || (() => console.log('Messaging hook not bound')) }
        };

        // Poor-man's browser module registry
        const modules: any = {};

        let fileOrder = ['src/app.service.ts', 'src/app.controller.ts', 'src/app.module.ts', 'src/main.ts'];
        // Sort tsFiles so we evaluate in roughly correct basic dependency order
        tsFiles.sort((a, b) => {
            const keyA = a.replace(basePath + '/', '');
            const keyB = b.replace(basePath + '/', '');
            const idxA = fileOrder.indexOf(keyA);
            const idxB = fileOrder.indexOf(keyB);
            return (idxA !== -1 ? idxA : 99) - (idxB !== -1 ? idxB : 99);
        });

        for (const file of tsFiles) {
            const key = file.replace(basePath + '/', '').replace('.ts', '');
            const content = await vfsInstance.readFile(file) || '';

            // Transpile using TS browser compiler
            const result = ts.transpileModule(content, {
                compilerOptions: {
                    module: ts.ModuleKind.CommonJS,
                    target: ts.ScriptTarget.ES2022,
                    experimentalDecorators: true,
                    emitDecoratorMetadata: true
                }
            });

            const jsCode = result.outputText;

            // Evaluate using new Function providing a custom require
            const customRequire = (moduleName: string) => {
                if (frameworkPackages[moduleName]) return frameworkPackages[moduleName];

                // Handle relative imports (e.g., './app.service')
                if (moduleName.startsWith('./')) {
                    // VERY basic resolution (assumes same dir)
                    const parts = key.split('/');
                    parts.pop(); // remove current file name
                    const resolvePath = parts.join('/') + '/' + moduleName.replace('./', '');
                    if (modules[resolvePath]) return modules[resolvePath];
                }
                throw new Error(`Cannot resolve module '${moduleName}' in browser env`);
            };

            const moduleObj = { exports: {} };
            try {
                const executionWrapper = new Function('require', 'exports', 'module', jsCode);
                executionWrapper(customRequire, moduleObj.exports, moduleObj);
                modules[key] = moduleObj.exports;
            } catch (error: any) {
                this.terminal.print(`Runtime Error evaluating ${file}:\n${error.message}`, 'error');
                return;
            }
        }
    }
}
