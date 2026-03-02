import 'reflect-metadata';

// --- Decorators ---
export const MessagePattern = (pattern: string): MethodDecorator => {
    return (target, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
        Reflect.defineMetadata('message_pattern', pattern, target, propertyKey);
        const patterns = Reflect.getMetadata('message_patterns', target.constructor) || [];
        patterns.push({ pattern, method: propertyKey });
        Reflect.defineMetadata('message_patterns', patterns, target.constructor);
    };
};

export const EventPattern = (pattern: string): MethodDecorator => {
    return (target, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
        Reflect.defineMetadata('event_pattern', pattern, target, propertyKey);
        const patterns = Reflect.getMetadata('event_patterns', target.constructor) || [];
        patterns.push({ pattern, method: propertyKey });
        Reflect.defineMetadata('event_patterns', patterns, target.constructor);
    };
};

// --- Client Proxy for V-Microservices ---
export class ClientProxy {
    private channel: BroadcastChannel;

    constructor(channelName: string = 'browserjs_microservices') {
        this.channel = new BroadcastChannel(channelName);
    }

    send(pattern: string, data: any): Promise<any> {
        return new Promise((resolve) => {
            const messageId = Math.random().toString(36).substring(7);

            const listener = (event: MessageEvent) => {
                if (event.data?.id === messageId && event.data?.type === 'REPLY') {
                    this.channel.removeEventListener('message', listener);
                    resolve(event.data.payload);
                }
            };

            this.channel.addEventListener('message', listener);
            this.channel.postMessage({ type: 'REQUEST', id: messageId, pattern, data });
        });
    }

    emit(pattern: string, data: any) {
        this.channel.postMessage({ type: 'EVENT', pattern, data });
    }
}

// Global listener registrar
export function registerMicroserviceListeners(instance: any, channelName: string = 'browserjs_microservices') {
    const messagePatterns = Reflect.getMetadata('message_patterns', instance.constructor) || [];
    const eventPatterns = Reflect.getMetadata('event_patterns', instance.constructor) || [];

    if (messagePatterns.length === 0 && eventPatterns.length === 0) return;

    const channel = new BroadcastChannel(channelName);

    channel.addEventListener('message', async (event: MessageEvent) => {
        const { type, id, pattern, data } = event.data || {};

        if (type === 'REQUEST') {
            const handlerDef = messagePatterns.find((p: any) => p.pattern === pattern);
            if (handlerDef) {
                const result = await instance[handlerDef.method](data);
                channel.postMessage({ type: 'REPLY', id, payload: result });
            }
        } else if (type === 'EVENT') {
            const handlerDef = eventPatterns.find((p: any) => p.pattern === pattern);
            if (handlerDef) {
                instance[handlerDef.method](data);
            }
        }
    });
}
