importScripts('vfs.js');

const PREVIEW_PREFIX = '/preview';

// Install event: claim immediately
self.addEventListener('install', (event) => {
    self.skipWaiting();
});

// Activate event: take control
self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

// Fetch event: intercept requests
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    if (url.pathname.startsWith(PREVIEW_PREFIX)) {
        event.respondWith(handlePreviewRequest(url.pathname));
    }
});

function getMimeType(path) {
    if (path.endsWith('.html')) return 'text/html';
    if (path.endsWith('.js')) return 'application/javascript';
    if (path.endsWith('.css')) return 'text/css';
    if (path.endsWith('.json')) return 'application/json';
    return 'text/plain';
}

async function handlePreviewRequest(pathname) {
    // Strip the preview prefix
    let vfsPath = pathname.substring(PREVIEW_PREFIX.length);
    if (!vfsPath || vfsPath === '/') {
        vfsPath = '/index.html';
    }

    try {
        const fileContent = await self.vfs.readFile(vfsPath);

        if (fileContent !== undefined) {
            return new Response(fileContent, {
                status: 200,
                headers: {
                    'Content-Type': getMimeType(vfsPath)
                }
            });
        } else {
            return new Response(`File not found in Virtual File System: ${vfsPath}`, {
                status: 404,
                headers: { 'Content-Type': 'text/plain' }
            });
        }
    } catch (err) {
        return new Response(`Error reading from Virtual File System: ${err.message}`, {
            status: 500,
            headers: { 'Content-Type': 'text/plain' }
        });
    }
}
