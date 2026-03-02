import 'reflect-metadata';
import { registerMicroserviceListeners } from './microservices';
import { registerCronJobs } from './schedule';
// --- Decorators ---
export const Injectable = () => {
    return (target) => {
        Reflect.defineMetadata('injectable', true, target);
    };
};
export const Controller = (prefix = '') => {
    return (target) => {
        Reflect.defineMetadata('controller', true, target);
        Reflect.defineMetadata('prefix', prefix, target);
    };
};
export const Module = (metadata) => {
    return (target) => {
        Reflect.defineMetadata('module', true, target);
        Reflect.defineMetadata('controllers', metadata.controllers || [], target);
        Reflect.defineMetadata('providers', metadata.providers || [], target);
        Reflect.defineMetadata('imports', metadata.imports || [], target);
    };
};
// Route Modifiers
export const Get = (path = '') => createRouteDecorator('GET', path);
export const Post = (path = '') => createRouteDecorator('POST', path);
export const Put = (path = '') => createRouteDecorator('PUT', path);
export const Delete = (path = '') => createRouteDecorator('DELETE', path);
export const Patch = (path = '') => createRouteDecorator('PATCH', path);
function createRouteDecorator(method, path) {
    return (target, propertyKey, descriptor) => {
        Reflect.defineMetadata('route', { method, path }, target, propertyKey);
        const routes = Reflect.getMetadata('routes', target.constructor) || [];
        if (!routes.includes(propertyKey)) {
            routes.push(propertyKey);
        }
        Reflect.defineMetadata('routes', routes, target.constructor);
    };
}
// Params Modifiers (Body, Param, Query)
export const Body = () => createParamDecorator('body');
export const Param = (paramName) => createParamDecorator('param', paramName);
export const Query = (queryName) => createParamDecorator('query', queryName);
function createParamDecorator(type, name) {
    return (target, propertyKey, parameterIndex) => {
        const existingParameters = Reflect.getMetadata('route_params', target, propertyKey) || [];
        existingParameters.push({ type, name, index: parameterIndex });
        Reflect.defineMetadata('route_params', existingParameters, target, propertyKey);
    };
}
// --- Dependency Injection Container ---
export class BrowserJsFactory {
    static async create(moduleClass) {
        const app = new ApplicationContainer(moduleClass);
        await app.initialize();
        return app;
    }
}
export class ApplicationContainer {
    rootModule;
    instances = new Map();
    routes = [];
    constructor(rootModule) {
        this.rootModule = rootModule;
    }
    async initialize() {
        this.resolveModule(this.rootModule);
    }
    resolveModule(moduleClass) {
        const imports = Reflect.getMetadata('imports', moduleClass) || [];
        const providers = Reflect.getMetadata('providers', moduleClass) || [];
        const controllers = Reflect.getMetadata('controllers', moduleClass) || [];
        for (const imported of imports) {
            this.resolveModule(imported);
        }
        for (const provider of providers) {
            this.resolveProvider(provider);
        }
        for (const controller of controllers) {
            this.resolveController(controller);
        }
    }
    resolveProvider(providerClass) {
        if (this.instances.has(providerClass))
            return this.instances.get(providerClass);
        if (!providerClass)
            return null;
        // Get constructor dependencies
        const injectables = Reflect.getMetadata('design:paramtypes', providerClass) || [];
        const dependencies = injectables.map((dep) => this.resolveProvider(dep));
        const instance = new providerClass(...dependencies);
        this.instances.set(providerClass, instance);
        // Lifecycle Hooks
        registerMicroserviceListeners(instance);
        registerCronJobs(instance);
        return instance;
    }
    resolveController(controllerClass) {
        const instance = this.resolveProvider(controllerClass);
        if (!instance)
            return;
        const prefix = Reflect.getMetadata('prefix', controllerClass) || '';
        const routeKeys = Reflect.getMetadata('routes', controllerClass) || [];
        for (const propertyKey of routeKeys) {
            const routeInfo = Reflect.getMetadata('route', controllerClass.prototype, propertyKey);
            if (routeInfo) {
                let fullPath = `/api/${prefix}/${routeInfo.path}`.replace(/\/+/g, '/');
                if (fullPath.length > 1 && fullPath.endsWith('/')) {
                    fullPath = fullPath.slice(0, -1);
                }
                this.routes.push({
                    method: routeInfo.method,
                    path: fullPath,
                    handler: instance[propertyKey].bind(instance),
                    instance,
                    methodName: propertyKey
                });
            }
        }
    }
    // A full request resolver executing Guards, Pipes, Interceptors, and Filters.
    async handleRequest(reqCtx) {
        const route = this.routes.find(r => r.method === reqCtx.method && r.path === reqCtx.path);
        if (!route) {
            return { status: 404, data: { message: `Route ${reqCtx.method} ${reqCtx.path} not found`, error: 'Not Found', statusCode: 404 } };
        }
        const executionContext = {
            getClass: () => route.instance.constructor,
            getHandler: () => route.handler,
            getRequest: () => reqCtx
        };
        // 1. Gather pipeline metadata (Class and Method levels)
        const guards = [
            ...(Reflect.getMetadata('guards', route.instance.constructor) || []),
            ...(Reflect.getMetadata('guards', route.instance, route.methodName) || [])
        ];
        const interceptors = [
            ...(Reflect.getMetadata('interceptors', route.instance.constructor) || []),
            ...(Reflect.getMetadata('interceptors', route.instance, route.methodName) || [])
        ];
        const pipes = [
            ...(Reflect.getMetadata('pipes', route.instance.constructor) || []),
            ...(Reflect.getMetadata('pipes', route.instance, route.methodName) || [])
        ];
        const filters = [
            ...(Reflect.getMetadata('filters', route.instance.constructor) || []),
            ...(Reflect.getMetadata('filters', route.instance, route.methodName) || [])
        ];
        try {
            // 2. Execute Guards
            for (const guardClass of guards) {
                let guard;
                if (typeof guardClass === 'function') {
                    guard = this.resolveProvider(guardClass);
                }
                else {
                    guard = guardClass; // Already instantiated
                }
                const canActivate = await guard.canActivate(executionContext);
                if (!canActivate) {
                    return { status: 403, data: { message: 'Forbidden resource', error: 'Forbidden', statusCode: 403 } };
                }
            }
            // 3. Resolve Parameters & Execute Pipes
            const routeParamsMeta = Reflect.getMetadata('route_params', route.instance, route.methodName) || [];
            const args = [];
            for (const paramMeta of routeParamsMeta) {
                let value;
                if (paramMeta.type === 'body') {
                    value = reqCtx.body;
                }
                else if (paramMeta.type === 'query') {
                    value = reqCtx.query ? reqCtx.query[paramMeta.name] : undefined;
                }
                // Apply Pipes
                for (const pipeClass of pipes) {
                    let pipe;
                    if (typeof pipeClass === 'function') {
                        pipe = this.resolveProvider(pipeClass);
                    }
                    else {
                        pipe = pipeClass;
                    }
                    value = await pipe.transform(value, { type: paramMeta.type, metatype: paramMeta.name });
                }
                args[paramMeta.index] = value;
            }
            // 4. Create internal handler executing the final route method
            const handlerExecution = {
                handle: async () => {
                    return route.handler(...args);
                }
            };
            // 5. Build Interceptor Chain
            let currentHandler = handlerExecution;
            const reverseInterceptors = [...interceptors].reverse();
            for (const interceptorClass of reverseInterceptors) {
                let interceptor;
                if (typeof interceptorClass === 'function') {
                    interceptor = this.resolveProvider(interceptorClass);
                }
                else {
                    interceptor = interceptorClass;
                }
                const nextHandler = currentHandler;
                currentHandler = {
                    handle: async () => {
                        return interceptor.intercept(executionContext, nextHandler);
                    }
                };
            }
            // Execute Interceptor Chain (which executes handler)
            const result = await currentHandler.handle();
            return { status: 200, data: result };
        }
        catch (error) {
            // 6. Execute Exception Filters
            for (const filterClass of filters) {
                let filter;
                if (typeof filterClass === 'function') {
                    filter = this.resolveProvider(filterClass);
                }
                else {
                    filter = filterClass;
                }
                const filterResponse = await filter.catch(error, executionContext);
                if (filterResponse !== undefined) {
                    return { status: 500, data: filterResponse }; // Or custom status from filter
                }
            }
            return { status: 500, data: { message: 'Internal server error', statusCode: 500, details: error.message } };
        }
    }
}
