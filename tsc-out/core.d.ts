import 'reflect-metadata';
export declare const Injectable: () => ClassDecorator;
export declare const Controller: (prefix?: string) => ClassDecorator;
export interface ModuleMetadata {
    controllers?: any[];
    providers?: any[];
    imports?: any[];
}
export declare const Module: (metadata: ModuleMetadata) => ClassDecorator;
export declare const Get: (path?: string) => MethodDecorator;
export declare const Post: (path?: string) => MethodDecorator;
export declare const Put: (path?: string) => MethodDecorator;
export declare const Delete: (path?: string) => MethodDecorator;
export declare const Patch: (path?: string) => MethodDecorator;
export declare const Body: () => ParameterDecorator;
export declare const Param: (paramName: string) => ParameterDecorator;
export declare const Query: (queryName: string) => ParameterDecorator;
export interface RouteDefinition {
    method: string;
    path: string;
    handler: Function;
    instance: any;
    methodName: string;
}
export declare class BrowserJsFactory {
    static create(moduleClass: any): Promise<ApplicationContainer>;
}
export declare class ApplicationContainer {
    private rootModule;
    private instances;
    routes: RouteDefinition[];
    constructor(rootModule: any);
    initialize(): Promise<void>;
    private resolveModule;
    private resolveProvider;
    private resolveController;
    handleRequest(reqCtx: {
        method: string;
        path: string;
        body?: any;
        query?: any;
    }): Promise<{
        status: number;
        data: any;
    }>;
}
