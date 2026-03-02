import 'reflect-metadata';

// === Interfaces ===

export interface ExecutionContext {
    getClass<T = any>(): T;
    getHandler(): Function;
    getRequest<T = any>(): T;
}

export interface CanActivate {
    canActivate(context: ExecutionContext): boolean | Promise<boolean>;
}

export interface PipeTransform<T = any, R = any> {
    transform(value: T, metadata: any): R | Promise<R>;
}

export interface CallHandler<T = any> {
    handle(): Promise<T>;
}

export interface BrowserJsInterceptor<T = any, R = any> {
    intercept(context: ExecutionContext, next: CallHandler<T>): Promise<R>;
}

export interface ExceptionFilter<T = any> {
    catch(exception: T, context: ExecutionContext): void | Promise<void>;
}

// === Decorators ===

export const UseGuards = (...guards: any[]): MethodDecorator & ClassDecorator => {
    return (target: any, key?: string | symbol, descriptor?: PropertyDescriptor) => {
        if (descriptor) {
            Reflect.defineMetadata('guards', guards, descriptor.value!);
            return descriptor;
        }
        Reflect.defineMetadata('guards', guards, target);
        return target;
    };
};

export const UsePipes = (...pipes: any[]): MethodDecorator & ClassDecorator => {
    return (target: any, key?: string | symbol, descriptor?: PropertyDescriptor) => {
        if (descriptor) {
            Reflect.defineMetadata('pipes', pipes, descriptor.value!);
            return descriptor;
        }
        Reflect.defineMetadata('pipes', pipes, target);
        return target;
    };
};

export const UseInterceptors = (...interceptors: any[]): MethodDecorator & ClassDecorator => {
    return (target: any, key?: string | symbol, descriptor?: PropertyDescriptor) => {
        if (descriptor) {
            Reflect.defineMetadata('interceptors', interceptors, descriptor.value!);
            return descriptor;
        }
        Reflect.defineMetadata('interceptors', interceptors, target);
        return target;
    };
};

export const UseFilters = (...filters: any[]): MethodDecorator & ClassDecorator => {
    return (target: any, key?: string | symbol, descriptor?: PropertyDescriptor) => {
        if (descriptor) {
            Reflect.defineMetadata('filters', filters, descriptor.value!);
            return descriptor;
        }
        Reflect.defineMetadata('filters', filters, target);
        return target;
    };
};
