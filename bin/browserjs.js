#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const command = args[0];

if (!command) {
    console.log('Available Commands:');
    console.log('  new <name>       - Creates a new application');
    console.log('  start            - Serves the application');
    process.exit(1);
}

if (command === 'new') {
    const projectName = args[1];
    if (!projectName) {
        console.error('Error: Please provide a project name. Example: browserjs new my-app');
        process.exit(1);
    }

    const targetDir = path.join(process.cwd(), projectName);
    if (fs.existsSync(targetDir)) {
        console.error('Error: Directory ' + projectName + ' already exists.');
        process.exit(1);
    }

    fs.mkdirSync(targetDir, { recursive: true });
    fs.mkdirSync(path.join(targetDir, 'src'), { recursive: true });

    // package.json for the new app
    const frameworkPath = "file:" + path.resolve(__dirname, '..').replace(/\\/g, '/');
    const pkgJson = {
        name: projectName,
        version: "1.0.0",
        scripts: {
            start: "npm run build && npx serve dist",
            build: "webpack --mode development"
        },
        dependencies: {
            "browserjs": frameworkPath,
            "reflect-metadata": "^0.2.2"
        },
        devDependencies: {
            "copy-webpack-plugin": "^12.0.2",
            "serve": "^14.2.0",
            "ts-loader": "^9.5.1",
            "typescript": "^5.4.5",
            "webpack": "^5.91.0",
            "webpack-cli": "^5.1.4"
        }
    };
    fs.writeFileSync(path.join(targetDir, 'package.json'), JSON.stringify(pkgJson, null, 2));

    // tsconfig.json
    const tsconfig = {
        "compilerOptions": {
            "target": "es2022",
            "module": "es2022",
            "moduleResolution": "node",
            "experimentalDecorators": true,
            "emitDecoratorMetadata": true,
            "strict": false,
            "esModuleInterop": true,
            "skipLibCheck": true,
            "forceConsistentCasingInFileNames": true,
            "baseUrl": "./src",
            "outDir": "./dist",
            "paths": {
                "@browserjs/*": ["./browserjs-proxy.ts"]
            }
        },
        "include": ["src/**/*"]
    };
    fs.writeFileSync(path.join(targetDir, 'tsconfig.json'), JSON.stringify(tsconfig, null, 2));

    // webpack.config.js
    const webpackConfig = "const path = require('path');\n" +
        "const CopyPlugin = require('copy-webpack-plugin');\n\n" +
        "module.exports = {\n" +
        "    entry: {\n" +
        "        bundle: './src/main.ts'\n" +
        "    },\n" +
        "    output: {\n" +
        "        filename: '[name].js',\n" +
        "        path: path.resolve(__dirname, 'dist'),\n" +
        "        clean: true\n" +
        "    },\n" +
        "    resolve: {\n" +
        "        extensions: ['.ts', '.js'],\n" +
        "        alias: {\n" +
        "            '@browserjs/common': path.resolve(__dirname, 'src/browserjs-proxy.ts'),\n" +
        "            '@browserjs/core': path.resolve(__dirname, 'src/browserjs-proxy.ts'),\n" +
        "            '@browserjs/browser': path.resolve(__dirname, 'src/browserjs-proxy.ts')\n" +
        "        }\n" +
        "    },\n" +
        "    module: {\n" +
        "        rules: [\n" +
        "            {\n" +
        "                test: /\\.ts$/,\n" +
        "                use: 'ts-loader',\n" +
        "                exclude: /node_modules/\n" +
        "            }\n" +
        "        ]\n" +
        "    },\n" +
        "    plugins: [\n" +
        "        new CopyPlugin({\n" +
        "            patterns: [\n" +
        "                { from: 'index.html', to: 'index.html' },\n" +
        "                { from: 'node_modules/browserjs/dist/framework.js', to: 'framework.js' },\n" +
        "                { from: 'node_modules/browserjs/dist/sw.js', to: 'sw.js' }\n" +
        "            ]\n" +
        "        })\n" +
        "    ]\n" +
        "};";
    fs.writeFileSync(path.join(targetDir, 'webpack.config.js'), webpackConfig);

    // src/browserjs-proxy.ts
    const browserjsProxy = "// Proxy to the global window.BrowserJs loaded via framework.js\n" +
        "export const { Controller, Get, Post, Body, Param, Injectable, Module, BrowserJsFactory } = (window as any).BrowserJs;\n" +
        "export const setupMainThreadMessaging = (window as any).BrowserJs.setupMainThreadMessaging;\n";
    fs.writeFileSync(path.join(targetDir, 'src', 'browserjs-proxy.ts'), browserjsProxy);

    // index.html
    const indexHtml = "<!DOCTYPE html>\n" +
        "<html lang=\"en\">\n" +
        "<head>\n" +
        "    <meta charset=\"UTF-8\">\n" +
        "    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n" +
        "    <title>" + projectName + "</title>\n" +
        "    <style>\n" +
        "        body { font-family: sans-serif; padding: 2rem; max-width: 600px; margin: 0 auto; background: #1e1e1e; color: #fff; }\n" +
        "        button { padding: 10px 20px; font-size: 16px; margin-top: 20px; cursor: pointer; background: #e0234e; color: white; border: none; border-radius: 4px; }\n" +
        "        pre { background: #000; padding: 15px; border-radius: 4px; overflow-x: auto; }\n" +
        "    </style>\n" +
        "</head>\n" +
        "<body>\n" +
        "    <h1>BrowserJs App: " + projectName + "</h1>\n" +
        "    <p>Loading application...</p>\n" +
        "    <button onclick=\"testApi()\">Fetch /api/hello</button>\n" +
        "    <pre id=\"output\"></pre>\n\n" +
        "    <!-- Load BrowserJs global framework -->\n" +
        "    <script src=\"./framework.js\"></script>\n\n" +
        "    <!-- Load compiled app bundle -->\n" +
        "    <script src=\"./bundle.js\"></script>\n" +
        "    <script>\n" +
        "        async function init() {\n" +
        "            if ('serviceWorker' in navigator) {\n" +
        "                try {\n" +
        "                    await navigator.serviceWorker.register('./sw.js', { scope: '/' });\n" +
        "                } catch (e) {\n" +
        "                    console.error('SW Registration failed', e);\n" +
        "                }\n" +
        "            }\n" +
        "        }\n" +
        "        init();\n\n" +
        "        async function testApi() {\n" +
        "            const out = document.getElementById('output');\n" +
        "            out.innerText = 'Fetching /api/hello...';\n" +
        "            try {\n" +
        "                // Notice how this is a standard fetch API request interceptable by SW!\n" +
        "                const res = await fetch('/api/hello');\n" +
        "                const data = await res.json();\n" +
        "                out.innerText = JSON.stringify(data, null, 2);\n" +
        "            } catch (e) {\n" +
        "                out.innerText = 'Error: ' + e.message;\n" +
        "            }\n" +
        "        }\n" +
        "    </script>\n" +
        "</body>\n" +
        "</html>";
    fs.writeFileSync(path.join(targetDir, 'index.html'), indexHtml);

    // src/main.ts
    const mainTs = "import { BrowserJsFactory } from '@browserjs/core';\n" +
        "import { setupMainThreadMessaging } from '@browserjs/browser';\n" +
        "import { AppModule } from './app.module';\n\n" +
        "async function bootstrap() {\n" +
        "    const app = await BrowserJsFactory.create(AppModule);\n" +
        "    setupMainThreadMessaging(app);\n" +
        "    console.log('BrowserJS Application successfully started!');\n" +
        "    const output = document.getElementById('output');\n" +
        "    if (output) {\n" +
        "        output.innerText = 'App Booted! Ready for requests. Run fetch(\"/api/hello\") in console, or click the button above.';\n" +
        "    }\n" +
        "}\n" +
        "bootstrap();\n";
    fs.writeFileSync(path.join(targetDir, 'src', 'main.ts'), mainTs);

    // src/app.module.ts
    const appModuleTs = "import { Module } from '@browserjs/common';\n" +
        "import { AppController } from './app.controller';\n" +
        "import { AppService } from './app.service';\n\n" +
        "@Module({\n" +
        "    imports: [],\n" +
        "    controllers: [AppController],\n" +
        "    providers: [AppService],\n" +
        "})\n" +
        "export class AppModule { }\n";
    fs.writeFileSync(path.join(targetDir, 'src', 'app.module.ts'), appModuleTs);

    // src/app.controller.ts
    const appControllerTs = "import { Controller, Get, Post, Body, Param } from '@browserjs/common';\n" +
        "import { AppService } from './app.service';\n\n" +
        "@Controller('hello')\n" +
        "export class AppController {\n" +
        "    constructor(private readonly appService: AppService) { }\n\n" +
        "    @Get()\n" +
        "    getHello(): string {\n" +
        "        return this.appService.getHello();\n" +
        "    }\n\n" +
        "    @Post(':name')\n" +
        "    postHello(@Param('name') name: string, @Body() body: any): any {\n" +
        "        return {\n" +
        "            message: 'Hello ' + name + '!',\n" +
        "            receivedData: body\n" +
        "        };\n" +
        "    }\n" +
        "}\n";
    fs.writeFileSync(path.join(targetDir, 'src', 'app.controller.ts'), appControllerTs);

    // src/app.service.ts
    const appServiceTs = "import { Injectable } from '@browserjs/common';\n\n" +
        "@Injectable()\n" +
        "export class AppService {\n" +
        "    getHello(): string {\n" +
        "        return 'Hello from " + projectName + "!';\n" +
        "    }\n" +
        "}\n";
    fs.writeFileSync(path.join(targetDir, 'src', 'app.service.ts'), appServiceTs);

    console.log('Successfully created project ' + projectName);
    console.log('Installing dependencies...');

    try {
        require('child_process').execSync('npm.cmd install', { cwd: targetDir, stdio: 'inherit' });
    } catch (err) {
        console.error('Failed to run npm install. You can run it manually.');
    }

    console.log('\\nDone! Get started with:');
    console.log('  cd ' + projectName);
    console.log('  npm start');
    console.log('\\nOnce the server starts on http://localhost:3000');
    console.log('1. Open your browser to that URL.');
    console.log('2. Click the "Fetch /api/hello" button on the screen.');
    console.log('3. Or open browser console and type: fetch("/api/hello").then(r=>r.json()).then(console.log)');

} else if (command === 'start') {
    console.log('Serving the application...');
    require('child_process').execSync('npx.cmd serve dist', { stdio: 'inherit' });
} else {
    console.error('Unknown command: ' + command);
    process.exit(1);
}
