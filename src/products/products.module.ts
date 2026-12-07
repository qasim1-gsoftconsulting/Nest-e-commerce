// import { Module } from '@nestjs/common';
// import { ProductsController } from './products.controller.js';
// import { ProductsService } from './products.service.js';
// import { DatabaseModule } from '../database/database.module.js';
// import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
// import { RolesGuard } from '../common/guards/roles.guard.js';
// import { AuthModule } from '../auth/auth.module.js';

// @Module({
//   imports: [DatabaseModule,AuthModule],
//   controllers: [ProductsController],
//   providers: [ProductsService],
//   exports: [ProductsService],
// })
// export class ProductsModule {}


import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';
import { DatabaseModule } from '../database/database.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}