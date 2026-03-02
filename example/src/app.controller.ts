import { Controller, Get, Post, Body, Param } from '@browserjs/common';
import { AppService } from './app.service';

@Controller('hello')
export class AppController {
    constructor(private readonly appService: AppService) { }

    @Get()
    getHello(): string {
        return this.appService.getHello();
    }

    @Post(':name')
    postHello(@Param('name') name: string, @Body() body: any): any {
        return {
            message: `Hello ${name}!`,
            receivedData: body
        };
    }
}
