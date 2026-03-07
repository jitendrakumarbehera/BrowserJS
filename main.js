document.addEventListener('DOMContentLoaded', async () => {
    // 1. Initialize Terminal
    const terminalOutput = document.getElementById('terminal-output');
    const terminalInput = document.getElementById('terminal-input');
    const terminalPrompt = document.querySelector('.prompt');
    const terminal = new Terminal(terminalOutput, terminalInput, terminalPrompt);
    window.terminal = terminal;

    // 2. Register Service Worker
    if ('serviceWorker' in navigator) {
        try {
            const registration = await navigator.serviceWorker.register('sw.js', { scope: '/preview/' });
            // Wait until the SW becomes active
            if (registration.installing) {
                registration.installing.addEventListener('statechange', function () {
                    if (this.state === 'activated') {
                        terminal.print('Service Worker VeloJS activated.', 'success');
                    }
                });
            } else if (registration.active) {
                terminal.print('Service Worker VeloJS active.', 'success');
            }
        } catch (error) {
            terminal.print(`Service Worker Registration Failed: ${error}`, 'error');
        }
    } else {
        terminal.print('Service Workers are not supported in this browser.', 'error');
    }

    // 3. Initialize Resizer
    const resizer = document.getElementById('resizer');
    const terminalPanel = document.getElementById('terminal-panel');
    let isResizing = false;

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
        terminal.scrollToBottom();
    });

    // 4. Preview Reload Button
    document.getElementById('reload-btn').addEventListener('click', () => {
        const iframe = document.getElementById('app-preview');
        iframe.src = iframe.src; // Reload
    });
});
