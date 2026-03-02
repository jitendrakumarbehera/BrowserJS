import { BrowserJsFactory } from '@browserjs/core';
import { setupMainThreadMessaging } from '@browserjs/browser';
import { AppModule } from './app.module';

async function bootstrap() {
    const app = await BrowserJsFactory.create(AppModule);
    // Bind the core to the SW Messaging
    setupMainThreadMessaging(app);
    console.log('BrowserJS Application successfully started!');
}
bootstrap();
