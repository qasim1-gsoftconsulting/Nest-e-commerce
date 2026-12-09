import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

import { ExpressAdapter } from '@nestjs/platform-express';

import express, {Request,Response} from 'express';

// async function bootstrap() {
//   const app = await NestFactory.create(AppModule);
// const config = new DocumentBuilder()
//   .setTitle('E-Commerce API')
//   .setDescription('E-Commerce Backend API Documentation')
//   .setVersion('1.0')
//   .addBearerAuth()
//   .build();

// const documentFactory = () =>
//   SwaggerModule.createDocument(app, config);

// SwaggerModule.setup('api', app, documentFactory);
//   const configService = app.get(ConfigService);

//    // Global validation
//   app.useGlobalPipes(
//     new ValidationPipe({
//       whitelist: true,
//       forbidNonWhitelisted: true,
//       transform: true,
//     }),
//   );
  
//   const port = configService.get<number>('PORT') || 3000;

//   await app.listen(port);
// }
// await bootstrap();






const server = express();
let cached: express.Express;

async function bootstrap() {
  if (!cached) {
    const app = await NestFactory.create(
      AppModule,
      new ExpressAdapter(server),
    );

    app.enableCors();
     app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

 const config = new DocumentBuilder()
      .setTitle('E-Commerce API')
      .setDescription('E-Commerce Backend API Documentation')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

       const documentFactory = () =>
      SwaggerModule.createDocument(app, config);

    SwaggerModule.setup('api', app, documentFactory);


    await app.init();
    cached = server;
  }

  return cached;
}

export default async (req:Request, res:Response) => {
  const app = await bootstrap();
  app(req, res);
}