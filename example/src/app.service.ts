import { Injectable } from '@browserjs/common';

@Injectable()
export class AppService {
    getHello(): string {
        return 'Hello from the Browser-BrowserJS Example!';
    }
}
