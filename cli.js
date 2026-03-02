class CLI {
    constructor() {
        this.commands = {
            'help': this.cmdHelp.bind(this),
            'clear': this.cmdClear.bind(this),
            'ls': this.cmdLs.bind(this),
            'cd': this.cmdCd.bind(this),
            'cat': this.cmdCat.bind(this),
            'echo': this.cmdEcho.bind(this),
            'ng': this.cmdNg.bind(this)
        };
    }

    async executeCommand(commandStr) {
        const parts = commandStr.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
        if (parts.length === 0) return;

        const args = parts.map(p => p.startsWith('"') && p.endsWith('"') ? p.slice(1, -1) : p);
        const cmd = args.shift();

        if (this.commands[cmd]) {
            try {
                await this.commands[cmd](args);
            } catch (err) {
                window.terminal.print(`Error executing ${cmd}: ${err.message}`, 'error');
            }
        } else {
            window.terminal.print(`${cmd}: command not found`, 'error');
        }
    }

    resolvePath(path) {
        if (!path) return window.terminal.currentDir;
        if (path.startsWith('/')) return path;

        // Handle .. and .
        let currentParts = window.terminal.currentDir.split('/').filter(Boolean);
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

    // Basic Commands
    async cmdHelp(args) {
        window.terminal.print('Available commands:');
        window.terminal.print('  help     - Show this help message');
        window.terminal.print('  clear    - Clear the terminal screen');
        window.terminal.print('  ls       - List directory contents');
        window.terminal.print('  cd <dir> - Change current directory');
        window.terminal.print('  cat <file>- Print file contents');
        window.terminal.print('  echo <txt>- Print text to terminal');
        window.terminal.print('  ng       - Angular CLI Emulator');
    }

    async cmdClear(args) {
        window.terminal.clear();
    }

    async cmdLs(args) {
        const dir = this.resolvePath(args[0]);
        const allFiles = await window.vfs.listFiles();

        // Filter files that are in this directory
        const prefix = dir === '/' ? '/' : dir + '/';
        const filesInDir = new Set();

        for (let file of allFiles) {
            if (file.startsWith(prefix) && file !== dir) {
                const relative = file.slice(prefix.length);
                const nextSlash = relative.indexOf('/');
                if (nextSlash === -1) {
                    filesInDir.add(relative); // file
                } else {
                    filesInDir.add(relative.slice(0, nextSlash) + '/'); // directory
                }
            }
        }

        if (filesInDir.size === 0) {
            return;
        }

        // Print columns
        window.terminal.print(Array.from(filesInDir).sort().join('  '));
    }

    async cmdCd(args) {
        const target = args[0] || '/';
        const newDir = this.resolvePath(target);

        if (newDir === '/') {
            window.terminal.currentDir = '/';
            window.terminal.updatePrompt();
            return;
        }

        // Check if directory exists (i.e. if any file starts with newDir + '/')
        const allFiles = await window.vfs.listFiles();
        const prefix = newDir + '/';
        const exists = allFiles.some(f => f.startsWith(prefix));

        if (exists) {
            window.terminal.currentDir = newDir;
            window.terminal.updatePrompt();
        } else {
            window.terminal.print(`cd: ${target}: No such file or directory`, 'error');
        }
    }

    async cmdCat(args) {
        if (args.length === 0) {
            window.terminal.print('cat: missing file operand', 'error');
            return;
        }
        const file = this.resolvePath(args[0]);
        if (await window.vfs.exists(file)) {
            const content = await window.vfs.readFile(file);
            // Print exact content line by line to keep formatting
            const lines = content.split('\n');
            for (let line of lines) {
                window.terminal.print(line);
            }
        } else {
            window.terminal.print(`cat: ${args[0]}: No such file or directory`, 'error');
        }
    }

    async cmdEcho(args) {
        // Simple echo; handle 'echo text > file' basic notation
        let redirectIdx = args.indexOf('>');
        if (redirectIdx !== -1) {
            const text = args.slice(0, redirectIdx).join(' ');
            const file = this.resolvePath(args[redirectIdx + 1]);
            await window.vfs.writeFile(file, text);
        } else {
            window.terminal.print(args.join(' '));
        }
    }

    // NG Commands
    async cmdNg(args) {
        if (args.length === 0) {
            window.terminal.print('Available Commands:');
            window.terminal.print('  new <name>       - Creates a new application');
            window.terminal.print('  generate <type>  - Generates a file (alias: g)');
            window.terminal.print('  serve            - Serves the application');
            return;
        }

        const action = args[0];
        if (action === 'new') {
            await this.ngNew(args[1]);
        } else if (action === 'generate' || action === 'g') {
            await this.ngGenerate(args[1], args[2]);
        } else if (action === 'serve') {
            await this.ngServe();
        } else {
            window.terminal.print(`ng: unknown command '${action}'`, 'error');
        }
    }

    async ngNew(projectName) {
        if (!projectName) {
            window.terminal.print('The `ng new` command requires a name argument to be specified.', 'error');
            return;
        }

        window.terminal.print(`CREATE ${projectName}/index.html (250 bytes)`, 'success');
        window.terminal.print(`CREATE ${projectName}/core.js (1500 bytes)`, 'success');
        window.terminal.print(`CREATE ${projectName}/src/main.js (120 bytes)`, 'success');
        window.terminal.print(`CREATE ${projectName}/src/app/app.component.js (200 bytes)`, 'success');

        const basePath = this.resolvePath(projectName);

        // Generate Index
        await window.vfs.writeFile(`${basePath}/index.html`,
            `<!DOCTYPE html>
<html>
<head>
    <title>${projectName}</title>
</head>
<body>
    <app-root></app-root>
    <script src="core.js"></script>
    <script src="src/app/app.component.js"></script>
    <script src="src/main.js"></script>
</body>
</html>`);

        // Generate Core Library
        await window.vfs.writeFile(`${basePath}/core.js`,
            `class Component {
    static register(config, Cls) {
        customElements.define(config.selector, class extends HTMLElement {
            constructor() {
                super();
                this.instance = new Cls();
            }
            connectedCallback() {
                this.render();
            }
            render() {
                let html = config.template;
                // Simple interpolation {{ variable }}
                const matches = html.match(/{{([^}]+)}}/g) || [];
                for (let match of matches) {
                    const prop = match.replace(/[{}]/g, '').trim();
                    if (this.instance[prop] !== undefined) {
                        html = html.replace(match, this.instance[prop]);
                    }
                }
                this.innerHTML = html;
            }
        });
    }
}
window.Component = Component;`);

        // Generate Main
        await window.vfs.writeFile(`${basePath}/src/main.js`,
            `console.log("App Bootstrap Complete");`);

        // Generate App Component
        await window.vfs.writeFile(`${basePath}/src/app/app.component.js`,
            `class AppComponent {
    constructor() {
        this.title = '${projectName}';
    }
}

Component.register({
    selector: 'app-root',
    template: '<h1>Welcome to {{ title }}!</h1><p>Start editing to see changes.</p>'
}, AppComponent);`);

        // Change directory into the new project
        window.terminal.currentDir = basePath;
        window.terminal.updatePrompt();
        window.terminal.print(`✔ Packages installed successfully.`, 'success');
        window.terminal.print(`Successfully initialized git.`, 'info');
    }

    async ngGenerate(type, name) {
        if (type !== 'component' && type !== 'c') {
            window.terminal.print(`Invalid blueprint '${type}'. Supported blueprints: component`, 'error');
            return;
        }
        if (!name) {
            window.terminal.print(`The \`ng generate component\` command requires a name.`, 'error');
            return;
        }

        const kebabName = name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
        const className = name.charAt(0).toUpperCase() + name.slice(1) + 'Component';

        // Find if we are in a project by looking for src/app
        const basePath = window.terminal.currentDir === '/' ? '' : window.terminal.currentDir;
        const targetDir = `${basePath}/src/app/${kebabName}`;

        window.terminal.print(`CREATE ${targetDir}/${kebabName}.component.js (250 bytes)`, 'success');
        window.terminal.print(`CREATE ${targetDir}/${kebabName}.component.html (50 bytes)`, 'success');

        await window.vfs.writeFile(`${targetDir}/${kebabName}.component.js`,
            `class ${className} {
    constructor() {
        this.message = '${kebabName} works!';
    }
}

// Fetch template
fetch('${targetDir}/${kebabName}.component.html')
  .then(res => res.text())
  .then(template => {
      Component.register({
          selector: 'app-${kebabName}',
          template: template
      }, ${className});
  });`);

        await window.vfs.writeFile(`${targetDir}/${kebabName}.component.html`,
            `<p>{{ message }}</p>`);

        window.terminal.print(`UPDATE ${basePath}/index.html (Include script)`, 'info');
        // Simple mock of updating index.html
        if (await window.vfs.exists(`${basePath}/index.html`)) {
            let indexHtml = await window.vfs.readFile(`${basePath}/index.html`);
            const scriptTag = `<script src="src/app/${kebabName}/${kebabName}.component.js"></script>`;
            indexHtml = indexHtml.replace('</body>', `    ${scriptTag}\n</body>`);
            await window.vfs.writeFile(`${basePath}/index.html`, indexHtml);
        }
    }

    async ngServe() {
        // Need to figure out the current project root.
        // For simplicity, we assume we are serving the current dir.
        const basePath = window.terminal.currentDir === '/' ? '' : window.terminal.currentDir;
        const indexFile = `${basePath}/index.html`;

        if (!(await window.vfs.exists(indexFile))) {
            window.terminal.print(`Error: No index.html found in ${window.terminal.currentDir}. Are you inside an Angular project?`, 'error');
            return;
        }

        window.terminal.print('** Angular Live Development Server is listening on localhost:4200, open your browser on http://localhost:4200/ **', 'success');

        const iframe = document.getElementById('app-preview');
        // Point the iframe to the service worker intercepted path
        iframe.src = `/preview${indexFile}`;
        document.querySelector('.address-bar .url').textContent = `localhost:4200/`;
    }
}

// Attach CLI to window
window.cli = new CLI();
