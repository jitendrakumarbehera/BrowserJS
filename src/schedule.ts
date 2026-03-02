import 'reflect-metadata';

export const Cron = (cronTimeStr: string): MethodDecorator => {
    return (target, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
        Reflect.defineMetadata('cron', cronTimeStr, target, propertyKey);
        const crons = Reflect.getMetadata('crons', target.constructor) || [];
        crons.push({ timeStr: cronTimeStr, method: propertyKey });
        Reflect.defineMetadata('crons', crons, target.constructor);
    };
};

export function registerCronJobs(instance: any) {
    const crons = Reflect.getMetadata('crons', instance.constructor) || [];

    for (const cronDef of crons) {
        // Very basic simple interval emulation instead of real CRON parsing to keep it clean for browser
        let ms = 5000; // default 5s

        // E.g "* * * * * *" -> we just default for this basic emulator
        if (cronDef.timeStr === '* * * * * *') ms = 1000;
        else if (cronDef.timeStr.includes('5')) ms = 5000;

        // Since it's an emulator, we just setInterval
        setInterval(async () => {
            try {
                await instance[cronDef.method]();
            } catch (err) {
                console.error(`Cron Job Error [${cronDef.method as string}]:`, err);
            }
        }, ms);
    }
}
