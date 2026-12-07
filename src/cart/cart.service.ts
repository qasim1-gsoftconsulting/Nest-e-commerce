import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../database/prisma.service.js';
import { AddToCartDto } from './dto/add-to-cart.dto.js';
import { UpdateCartItemDto } from './dto/update-cart-item.dto.js';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  // Find cart or create a new cart for user
  async getOrCreateCart(userId: number) {
    let cart = await this.prisma.db.orm.public.Cart
      .where({ userId })
      .first();

    if (!cart) {
      cart = await this.prisma.db.orm.public.Cart.create({
        userId,
      });
    }

    return cart;
  }

  // Add product to cart
  async addToCart(userId: number, dto: AddToCartDto) {
    const product = await this.prisma.db.orm.public.Product
      .where({ id: dto.productId })
      .first();

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (!product.isActive) {
      throw new BadRequestException('Product is not available');
    }

    if (dto.quantity > product.stock) {
      throw new BadRequestException('Requested quantity exceeds available stock');
    }

    const cart = await this.getOrCreateCart(userId);

    const existingItem = await this.prisma.db.orm.public.CartItem
      .where({
        cartId: cart.id,
        productId: dto.productId,
      })
      .first();

    if (existingItem) {
      const newQuantity = existingItem.quantity + dto.quantity;

      if (newQuantity > product.stock) {
        throw new BadRequestException('Requested quantity exceeds available stock');
      }

      return this.prisma.db.orm.public.CartItem
        .where({ id: existingItem.id })
        .update({ quantity: newQuantity });
    }

    return this.prisma.db.orm.public.CartItem.create({
      cartId: cart.id,
      productId: dto.productId,
      quantity: dto.quantity,
    });
  }

  // Get user's cart
  async getCart(userId: number) {
    const cart = await this.getOrCreateCart(userId);

    const items = await this.prisma.db.orm.public.CartItem
      .where({ cartId: cart.id })
      .all();

    const cartItems = await Promise.all(
      items.map(async (item) => {
        const product = await this.prisma.db.orm.public.Product
          .where({ id: item.productId })
          .first();

        return {
          ...item,
          product,
          subtotal: product
            ? Number(product.price) * item.quantity
            : 0,
        };
      }),
    );

    const total = cartItems.reduce(
      (sum, item) => sum + item.subtotal,
      0,
    );

    return {
      cartId: cart.id,
      items: cartItems,
      total,
    };
  }

  // Update cart item quantity
  async updateQuantity(
    userId: number,
    itemId: number,
    dto: UpdateCartItemDto,
  ) {
    const cart = await this.getOrCreateCart(userId);

    const item = await this.prisma.db.orm.public.CartItem
      .where({
        id: itemId,
        cartId: cart.id,
      })
      .first();

    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    const product = await this.prisma.db.orm.public.Product
      .where({ id: item.productId })
      .first();

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (!product.isActive) {
      throw new BadRequestException('Product is not available');
    }

    if (dto.quantity > product.stock) {
      throw new BadRequestException('Requested quantity exceeds available stock');
    }

    return this.prisma.db.orm.public.CartItem
      .where({ id: item.id })
      .update({ quantity: dto.quantity });
  }

  // Remove a single item from cart
  async removeItem(userId: number, itemId: number) {
    const cart = await this.getOrCreateCart(userId);

    const item = await this.prisma.db.orm.public.CartItem
      .where({
        id: itemId,
        cartId: cart.id,
      })
      .first();

    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    await this.prisma.db.orm.public.CartItem
      .where({ id: item.id })
      .delete();

    return { message: 'Item removed from cart successfully' };
  }

  // Clear entire cart
  async clearCart(userId: number) {
    const cart = await this.getOrCreateCart(userId);

    await this.prisma.db.orm.public.CartItem
      .where({ cartId: cart.id })
      .delete();

    return { message: 'Cart cleared successfully' };
  }
}