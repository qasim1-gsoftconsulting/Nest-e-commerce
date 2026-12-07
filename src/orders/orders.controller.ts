import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Req,
  UseGuards,
   Param,
  ParseIntPipe,
} from '@nestjs/common';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import { OrdersService } from './orders.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';

import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CUSTOMER')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('checkout')
  checkout(
    @Req() req: any,
    @Body() dto: CreateOrderDto,
  ) {
    return this.ordersService.checkout(req.user.sub, dto);
  }
    @Get()
  getMyOrders(@Req() req: any) {
    return this.ordersService.getMyOrders(req.user.sub);
  }
   @Get(':id')
  getOrderById(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.ordersService.getOrderById(req.user.sub, id);
  }
  @Patch(':id/cancel')
cancelOrder(
  @Req() req: any,
  @Param('id', ParseIntPipe) id: number,
) {
  return this.ordersService.cancelOrder(req.user.sub, id);
}
@Get('admin/all')
@Roles('ADMIN')
getAllOrders() {
  return this.ordersService.getAllOrders();
}
@Patch('admin/:id/status')
@Roles('ADMIN')
updateOrderStatus(
  @Param('id', ParseIntPipe) id: number,
  @Body() dto: UpdateOrderStatusDto,
) {
  return this.ordersService.updateOrderStatus(id, dto.status);
}
}