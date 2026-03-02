import 'reflect-metadata';
export declare const MessagePattern: (pattern: string) => MethodDecorator;
export declare const EventPattern: (pattern: string) => MethodDecorator;
export declare class ClientProxy {
    private channel;
    constructor(channelName?: string);
    send(pattern: string, data: any): Promise<any>;
    emit(pattern: string, data: any): void;
}
export declare function registerMicroserviceListeners(instance: any, channelName?: string): void;
