// import { Module } from '@nestjs/common';
// import { JwtModule } from '@nestjs/jwt';
// import { ConfigService } from '@nestjs/config';
// import { UsersService } from './users.service.js';
// import { UsersController } from './users.controller.js';
// import { DatabaseModule } from '../database/database.module.js';
// import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
// import { RolesGuard } from '../common/guards/roles.guard.js';
// import { AuthModule } from '../auth/auth.module.js';
// @Module({

//    imports: [
//             DatabaseModule,
//             JwtModule.registerAsync({
//       inject: [ConfigService],
//       useFactory: (config: ConfigService) => ({
//         secret: config.get<string>('JWT_SECRET'),
//         signOptions: { expiresIn: '1d' },
//       }),
//     }),
//           ],
//    controllers: [UsersController],
//    providers: [UsersService,],
//    exports: [UsersService],
// })
// export class UsersModule {}


import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { DatabaseModule } from '../database/database.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}