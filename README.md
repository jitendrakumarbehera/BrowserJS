# Browser-BrowserJS Framework

A sophisticated, entirely browser-based framework that mimics BrowserJS's architecture, Dependency Injection, and Request Lifecycle, running completely on the client side without any Node.js backend.

## Features

- **Virtual Node Environment**: Runs inside a browser using a Service Worker as a mock backend server intercepting `/api/*` fetch requests.
- **BrowserJS Decorators**: Full support for standard decorators (`@Controller`, `@Get`, `@Post`, `@Injectable`, `@Module`, `@Body`, `@Param`, etc.).
- **Dependency Injection Container**: A robust DI system capable of resolving services, controllers, and pipeline components.
- **Request Lifecycle Pipeline**: Supports familiar BrowserJS concepts:
  - **Guards** (`@UseGuards`) for authorization.
  - **Pipes** (`@UsePipes`) for data transformation and validation.
  - **Interceptors** (`@UseInterceptors`) for wrapping execution context.
  - **Exception Filters** (`@UseFilters`) for global error handling.
- **Virtual Microservices**: Cross-tab communication using BroadcastChannel API, mapped magically via `@MessagePattern` and `@EventPattern`.
- **Task Scheduling**: Emulated `@Cron` decorators running interval-based tasks asynchronously.
- **In-Browser TypeScript Transpilation**: Transpiles user code on the fly using `typescript` CDN.
- **Virtual File System (VFS)**: Persistent IndexedDB storage.
- **CLI Emulator**: A full visual terminal emulating standard bash and BrowserJS CLI commands (`browserjs new`, `browserjs start`).

## Getting Started

### 1. Global Installation
Install the BrowserJS module globally via npm:
```bash
npm install -g browserjs
```
*(Installing this module grants you the core Webpack bundles and TypeScript declarations to build browser-driven Node setups locally).*

### 2. Create a New Project
In the BrowserJS mock terminal (or your own implementation), scaffold a new workspace:
```bash
browserjs new my-app
cd my-app
```

### 3. Generate Components
Generate controllers, services, or modules effortlessly using the virtual CLI:
```bash
browserjs generate controller users
browserjs g service users
```

### 4. Start the Development Server
Boot up the virtual backend sandbox:
```bash
npm start
```
*(This triggers Webpack compilation of your TypeScript codebase, and mounts `@Controller` routing rules directly into the Service Worker cache via the compiled `bundle.js`).*

### 5. Test the Application
Once `npm start` is running (usually on `http://localhost:3000` via Vercel's `serve`), open that URL in your web browser.
You can observe the fully working application stack:
1. The DOM loads `bundle.js` and registers `sw.js` (the Service Worker).
2. The Service Worker intercepts all requests to `/api/*`.
3. To test your endpoints, click the **Fetch /api/hello** button in the generated UI.
4. Or, open your browser's Developer Tools Console and execute:
```javascript
fetch("/api/hello")
  .then(res => res.json())
  .then(console.log)
```
The Service Worker intercepts the `fetch` and processes the request through your BrowserJS `@Controller` methods completely offline!

### 6. Build for Production
When your app is complete, you can compile your BrowserJS codebase into standard assets:
```bash
npm run build
```
*(Translates your `src/` modules into the `dist/` logic).*

### 7. Deploy to Static Storage
Because BrowserJS does not require a Node.js backend to serve APIs, you can deploy your application to **any static file hosting service**.
Simply upload your compiled `dist/` folder (which includes your UI, the compiled `bundle.js`, and `sw.js` payload interceptor) to:
- **GitHub Pages**
- **Vercel**
- **Netlify**
- **AWS S3 Bucket**
- **Cloudflare Pages**

Your application will function perfectly as an edge-isolated backend entirely inside the user's browser, handling robust routing with zero backend container costs!

## Architecture

1. **Service Worker (`src/sw.ts`)**: Sits between the browser window and the network. When you make a `fetch('/api/users')`, the SW intercepts it and forwards it to the main thread via `MessageChannel`.
2. **BrowserJS Application Container (`src/core.ts`)**: The main thread receives the intercepted request, routes it mathematically via `@Get()` metadata, triggers Guards -> Interceptors -> Pipes, executes the controller handler, and sends the response back to the SW to resolve the original `fetch`.
3. **CLI & VFS (`src/cli.ts` & `src/vfs.ts`)**: Provides the developer experience. Source files are written to IndexedDB. Upon `browserjs start`, all TypeScript files are loaded, transpiled to JavaScript in memory, and evaluated into the DI Container.

## Development

Install dependencies and start the Webpack watcher:

```bash
npm install
npm run build
```

This compiles `src/` into `dist/bundle.js` and `dist/sw.js`.

## Example Project

We have included an `example/` folder showing how standard BrowserJS code translates into this environment. To run it, you can manually type this code into the VFS using the terminal (`echo "code" > src/app.module.ts`), or use the `browserjs new` command which scaffolds a sample directly.
