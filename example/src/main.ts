import { KernelJsFactory } from 'kerneljs/core';
import { setupMainThreadMessaging } from 'kerneljs/browser';
import { AppModule } from './app.module';

async function bootstrap() {
    const app = await KernelJsFactory.create(AppModule);
    // Bind the core to the SW Messaging
    setupMainThreadMessaging(app);
    console.log('KernelJS Application successfully started!');
}
bootstrap();
