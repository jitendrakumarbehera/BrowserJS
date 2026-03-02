export declare class Terminal {
    outputElement: HTMLElement;
    inputElement: HTMLInputElement;
    promptElement: HTMLElement;
    history: string[];
    historyIndex: number;
    currentDir: string;
    constructor(outputElement: HTMLElement, inputElement: HTMLInputElement, promptElement: HTMLElement);
    updatePrompt(): void;
    print(text: string, type?: string): void;
    printHtml(html: string): void;
    clear(): void;
    scrollToBottom(): void;
    handleKeyDown(e: KeyboardEvent): Promise<void>;
}
