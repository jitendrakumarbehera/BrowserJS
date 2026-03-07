import { Injectable } from 'velojs/common';

@Injectable()
export class AppService {
    getHello(): string {
        return 'Hello from the Browser-VeloJS Example!';
    }
}
