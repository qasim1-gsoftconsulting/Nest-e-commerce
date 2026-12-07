
import { Body, Controller, Post,Patch ,Query,DefaultValuePipe,ParseIntPipe} from '@nestjs/common';
import { Get, UseGuards, Req } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { UsersService } from './users.service.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { CreateAdminDto } from './dto/create-admin.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UpdateShippingAddressDto } from './dto/update-shipping-address.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Users')
@Controller('users')

export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('signup')
  signup(@Body() body: { name: string; email: string; password: string }) {
    return this.usersService.signup(
      body.name,
      body.email,
      body.password,
    );
  }
  @Post('login')
login(@Body() body: { email: string; password: string }) {
  return this.usersService.login(body.email, body.password);
}

@Get('profile')
@UseGuards(JwtAuthGuard)
getProfile(@Req() req: any) {
  return this.usersService.getProfile(req.user.sub);
}

/*@Get('admin-dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
getAdminDashboard() {
 return this.usersService.getAdminDashboard();
}*/
@Get('admin-dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@ApiBearerAuth()
@ApiOperation({ summary: 'Get admin dashboard statistics' })
@ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
@ApiQuery({ name: 'limit', required: false, type: Number, example: 5 })
getAdminDashboard(
  @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
  @Query('limit', new DefaultValuePipe(5), ParseIntPipe) limit: number,
) {
  return this.usersService.getAdminDashboard(page, limit);
}



@Post('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
createAdmin(@Body() dto: CreateAdminDto) {
  return this.usersService.createAdmin(
    dto.name,
    dto.email,
    dto.password,
  );
}
// PATCH name/email
@Patch('profile')
@UseGuards(JwtAuthGuard)
updateProfile(
  @Req() req: any,
  @Body() dto: UpdateProfileDto,
) {
  return this.usersService.updateProfile(req.user.sub, dto);
}

// PATCH permanent shipping address
@Patch('shipping-address')
@UseGuards(JwtAuthGuard)
updateShippingAddress(
  @Req() req: any,
  @Body() dto: UpdateShippingAddressDto,
) {
  return this.usersService.updateShippingAddress(
    req.user.sub,
    dto.shippingAddress,
  );
}


// Forgot Password
@Post('forgot-password')
@ApiOperation({ summary: 'Generate password reset token' })
forgotPassword(@Body() dto: ForgotPasswordDto) {
  return this.usersService.forgotPassword(dto);
}

// Reset Password
@Post('reset-password')
@ApiOperation({ summary: 'Reset password using reset token' })
resetPassword(@Body() dto: ResetPasswordDto) {
  return this.usersService.resetPassword(dto);
}

// Change Password
@Patch('change-password')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiOperation({ summary: 'Change password for logged-in user' })
changePassword(
  @Req() req: any,
  @Body() dto: ChangePasswordDto,
) {
  return this.usersService.changePassword(req.user.sub, dto);
}

}
