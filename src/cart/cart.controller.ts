import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';

import { CartService } from './cart.service.js';
import { AddToCartDto } from './dto/add-to-cart.dto.js';
import { UpdateCartItemDto } from './dto/update-cart-item.dto.js';

import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';

@Controller('cart')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CUSTOMER')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  // GET /cart
  @Get()
  getCart(@Req() req: any) {
    return this.cartService.getCart(req.user.sub);
  }

  // POST /cart/items
  @Post('items')
  addToCart(
    @Req() req: any,
    @Body() dto: AddToCartDto,
  ) {
    return this.cartService.addToCart(req.user.sub, dto);
  }

  // PATCH /cart/items/:id
  @Patch('items/:id')
  updateQuantity(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cartService.updateQuantity(req.user.sub, id, dto);
  }

  // DELETE /cart/items/:id
  @Delete('items/:id')
  removeItem(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.cartService.removeItem(req.user.sub, id);
  }

  // DELETE /cart
  @Delete()
  clearCart(@Req() req: any) {
    return this.cartService.clearCart(req.user.sub);
  }
}