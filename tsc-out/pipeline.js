import 'reflect-metadata';
// === Decorators ===
export const UseGuards = (...guards) => {
    return (target, key, descriptor) => {
        if (descriptor) {
            Reflect.defineMetadata('guards', guards, descriptor.value);
            return descriptor;
        }
        Reflect.defineMetadata('guards', guards, target);
        return target;
    };
};
export const UsePipes = (...pipes) => {
    return (target, key, descriptor) => {
        if (descriptor) {
            Reflect.defineMetadata('pipes', pipes, descriptor.value);
            return descriptor;
        }
        Reflect.defineMetadata('pipes', pipes, target);
        return target;
    };
};
export const UseInterceptors = (...interceptors) => {
    return (target, key, descriptor) => {
        if (descriptor) {
            Reflect.defineMetadata('interceptors', interceptors, descriptor.value);
            return descriptor;
        }
        Reflect.defineMetadata('interceptors', interceptors, target);
        return target;
    };
};
export const UseFilters = (...filters) => {
    return (target, key, descriptor) => {
        if (descriptor) {
            Reflect.defineMetadata('filters', filters, descriptor.value);
            return descriptor;
        }
        Reflect.defineMetadata('filters', filters, target);
        return target;
    };
};
