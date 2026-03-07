import { ApplicationContainer } from './core';

export function setupMainThreadMessaging(app: ApplicationContainer) {
    if (navigator.serviceWorker) {
        navigator.serviceWorker.addEventListener('message', async (event) => {
            if (event.data && event.data.type === 'BROWSERJS_API_REQUEST') {
                const { id, reqCtx } = event.data;
                const port = event.ports[0];

                try {
                    const response = await app.handleRequest(reqCtx);
                    port.postMessage({ type: 'BROWSERJS_API_RESPONSE', id, payload: response });
                } catch (err: any) {
                    port.postMessage({ type: 'BROWSERJS_API_ERROR', id, error: err.message || 'Internal Server Error' });
                }
            }
        });
    }
}
