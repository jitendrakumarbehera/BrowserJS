/// <reference lib="webworker" />
declare const self: ServiceWorkerGlobalScope;

import { vfsInstance } from './vfs';

const API_PREFIX = '/api';

self.addEventListener('install', (event: ExtendableEvent) => {
    self.skipWaiting();
});

self.addEventListener('activate', (event: ExtendableEvent) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event: FetchEvent) => {
    const url = new URL(event.request.url);

    if (url.pathname.startsWith(API_PREFIX)) {
        event.respondWith(handleApiRequest(event.request, url.pathname));
    }
});

function sendToMainThread(reqCtx: any): Promise<any> {
    return new Promise(async (resolve, reject) => {
        const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
        if (!clients || clients.length === 0) {
            return reject(new Error('No main thread window available to handle API request.'));
        }

        const client = clients[0];
        const channel = new MessageChannel();
        const requestId = Math.random().toString(36).substring(7);

        channel.port1.onmessage = (event) => {
            if (event.data && event.data.id === requestId) {
                if (event.data.type === 'BROWSERJS_API_RESPONSE') {
                    resolve(event.data.payload);
                } else if (event.data.type === 'BROWSERJS_API_ERROR') {
                    reject(new Error(event.data.error));
                }
            }
        };

        client.postMessage({
            type: 'BROWSERJS_API_REQUEST',
            id: requestId,
            reqCtx
        }, [channel.port2]);
    });
}

async function handleApiRequest(request: Request, pathname: string): Promise<Response> {
    try {
        let body;
        if (request.method !== 'GET' && request.method !== 'HEAD') {
            try { body = await request.json(); } catch (e) { }
        }
        const urlObj = new URL(request.url);
        const query = Object.fromEntries(urlObj.searchParams.entries());

        const reqCtx = {
            method: request.method,
            path: pathname,
            body,
            query
        };


        const responseData = await sendToMainThread(reqCtx);

        return new Response(JSON.stringify(responseData.data || responseData), {
            status: responseData.status || 200,
            headers: {
                'Content-Type': 'application/json'
            }
        });
    } catch (err: any) {
        return new Response(JSON.stringify({ error: err.message, statusCode: 500 }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
