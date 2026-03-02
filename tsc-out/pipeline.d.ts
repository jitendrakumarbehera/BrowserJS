import 'reflect-metadata';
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
export declare const UseGuards: (...guards: any[]) => MethodDecorator & ClassDecorator;
export declare const UsePipes: (...pipes: any[]) => MethodDecorator & ClassDecorator;
export declare const UseInterceptors: (...interceptors: any[]) => MethodDecorator & ClassDecorator;
export declare const UseFilters: (...filters: any[]) => MethodDecorator & ClassDecorator;
