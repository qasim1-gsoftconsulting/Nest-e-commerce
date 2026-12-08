import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
  @Get('health')
healthCheck() {
  return {
    success: true,
    message: 'NestJS API is working on Vercel!',
    data: {
      name: 'E-commerce API',
      status: 'Running',
    },
  };
}
}
