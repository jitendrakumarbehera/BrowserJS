export class Terminal {
    public outputElement: HTMLElement;
    public inputElement: HTMLInputElement;
    public promptElement: HTMLElement;
    public history: string[] = [];
    public historyIndex: number = -1;
    public currentDir: string = '/';

    constructor(outputElement: HTMLElement, inputElement: HTMLInputElement, promptElement: HTMLElement) {
        this.outputElement = outputElement;
        this.inputElement = inputElement;
        this.promptElement = promptElement;

        this.inputElement.addEventListener('keydown', this.handleKeyDown.bind(this));

        // Focus input on click anywhere in terminal
        const panel = document.getElementById('terminal-panel');
        if (panel) {
            panel.addEventListener('click', () => {
                this.inputElement.focus();
            });
        }

        this.updatePrompt();
    }

    updatePrompt() {
        this.promptElement.textContent = `user@browser:${this.currentDir}$`;
    }

    print(text: string, type: string = '') {
        const line = document.createElement('div');
        line.className = `log ${type}`;
        line.textContent = text;
        this.outputElement.appendChild(line);
        this.scrollToBottom();
    }

    printHtml(html: string) {
        const line = document.createElement('div');
        line.className = 'log';
        line.innerHTML = html;
        this.outputElement.appendChild(line);
        this.scrollToBottom();
    }

    clear() {
        this.outputElement.innerHTML = '';
    }

    scrollToBottom() {
        this.outputElement.scrollTop = this.outputElement.scrollHeight;
    }

    async handleKeyDown(e: KeyboardEvent) {
        if (e.key === 'Enter') {
            const command = this.inputElement.value.trim();
            this.inputElement.value = '';
            if (command) {
                this.history.push(command);
                this.historyIndex = this.history.length;
                this.print(`${this.promptElement.textContent} ${command}`);

                const cli = (window as any).cli;
                if (cli) {
                    await cli.executeCommand(command);
                } else {
                    this.print("CLI not initialized", "error");
                }
            } else {
                this.print(this.promptElement.textContent || '');
            }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (this.historyIndex > 0) {
                this.historyIndex--;
                this.inputElement.value = this.history[this.historyIndex];
            }
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (this.historyIndex < this.history.length - 1) {
                this.historyIndex++;
                this.inputElement.value = this.history[this.historyIndex];
            } else {
                this.historyIndex = this.history.length;
                this.inputElement.value = '';
            }
        }
    }
}
