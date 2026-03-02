import "reflect-metadata";
import { Terminal } from './terminal';
import { CLI } from './cli';
import { setupMainThreadMessaging } from './messaging';
import { BrowserJsFactory } from './core';

document.addEventListener('DOMContentLoaded', async () => {
    // 1. Initialize Terminal (only if DOM elements exist)
    const terminalOutput = document.getElementById('terminal-output') as HTMLElement;
    const terminalInput = document.getElementById('terminal-input') as HTMLInputElement;
    const terminalPrompt = document.querySelector('.prompt') as HTMLElement;

    let terminal: Terminal | undefined;
    if (terminalOutput && terminalInput && terminalPrompt) {
        terminal = new Terminal(terminalOutput, terminalInput, terminalPrompt);
        (window as any).terminal = terminal;

        const cli = new CLI();
        (window as any).cli = cli;
    }

    // Add hook for dynamic modules
    (window as any)._setupMessaging = setupMainThreadMessaging;

    // Define a dummy root module for the time being so the container boots up
    class AppModule { }
    const app = await BrowserJsFactory.create(AppModule);
    setupMainThreadMessaging(app);

    // 2. Register Service Worker
    if ('serviceWorker' in navigator) {
        try {
            const registration = await navigator.serviceWorker.register('sw.js', { scope: '/' });
            if (registration.installing) {
                registration.installing.addEventListener('statechange', function (this: ServiceWorker) {
                    if (this.state === 'activated') {
                        terminal?.print('Service Worker Kernel activated on /api/.', 'success');
                    }
                });
            } else if (registration.active) {
                terminal?.print('Service Worker Kernel active on /api/.', 'success');
            }
        } catch (error) {
            terminal?.print(`Service Worker Registration Failed: ${error}`, 'error');
        }
    } else {
        terminal?.print('Service Workers are not supported in this browser.', 'error');
    }

    // 3. Initialize Resizer
    const resizer = document.getElementById('resizer');
    const terminalPanel = document.getElementById('terminal-panel');
    let isResizing = false;

    if (resizer && terminalPanel) {
        resizer.addEventListener('mousedown', (e) => {
            isResizing = true;
            document.body.style.cursor = 'row-resize';
        });

        document.addEventListener('mousemove', (e) => {
            if (!isResizing) return;
            const newHeight = window.innerHeight - e.clientY;
            if (newHeight > 50 && newHeight < window.innerHeight - 50) {
                terminalPanel.style.height = `${newHeight}px`;
            }
        });

        document.addEventListener('mouseup', () => {
            isResizing = false;
            document.body.style.cursor = 'default';
            terminal?.scrollToBottom();
        });
    }

    // 4. Preview Reload Button
    const reloadBtn = document.getElementById('reload-btn');
    if (reloadBtn) {
        reloadBtn.addEventListener('click', () => {
            const iframe = document.getElementById('app-preview') as HTMLIFrameElement;
            if (iframe) {
                iframe.src = iframe.src;
            }
        });
    }
});
