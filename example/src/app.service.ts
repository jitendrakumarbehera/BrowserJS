import { Injectable } from 'kerneljs/common';

@Injectable()
export class AppService {
    getHello(): string {
        return 'Hello from the Browser-KernelJS Example!';
    }
}
