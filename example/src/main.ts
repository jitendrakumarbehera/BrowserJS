import { VeloJsFactory } from 'velojs/core';
import { setupMainThreadMessaging } from 'velojs/browser';
import { AppModule } from './app.module';

async function bootstrap() {
    const app = await VeloJsFactory.create(AppModule);
    // Bind the core to the SW Messaging
    setupMainThreadMessaging(app);
    console.log('KernelJS Application successfully started!');
}
bootstrap();
