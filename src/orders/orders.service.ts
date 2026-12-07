import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../database/prisma.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { OrderStatus } from './dto/update-order-status.dto.js';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async checkout(userId: number, dto: CreateOrderDto) {
    return this.prisma.db.transaction(async (tx) => {
      // 1. Find customer's cart
      const cart = await tx.orm.public.Cart
        .where({ userId })
        .first();

      if (!cart) {
        throw new NotFoundException('Cart not found');
      }

      // 2. Get cart items
      const cartItems = await tx.orm.public.CartItem
        .where({ cartId: cart.id })
        .all();

      if (cartItems.length === 0) {
        throw new BadRequestException('Your cart is empty');
      }

      // 3. Validate products and calculate total
      let total = 0;
      const orderItems = [];

      for (const item of cartItems) {
        const products = await tx.orm.public.Product
          .where({ id: item.productId })
          .forUpdate()
          .all();

        const product = products[0];

        if (!product) {
          throw new NotFoundException(
            `Product ${item.productId} not found`,
          );
        }

        if (!product.isActive) {
          throw new BadRequestException(
            `${product.name} is no longer available`,
          );
        }

        if (product.stock < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for ${product.name}`,
          );
        }

        const unitPrice = Number(product.price);
        const subtotal = unitPrice * item.quantity;

        total += subtotal;

        orderItems.push({
          productId: product.id,
          productName: product.name,
          unitPrice: String(unitPrice),
          quantity: item.quantity,
          subtotal: String(subtotal),
        });

        // 4. Reduce product stock
        await tx.orm.public.Product
          .where({ id: product.id })
          .update({
            stock: product.stock - item.quantity,
          });
      }

      // 5. Create order
      const order = await tx.orm.public.Order.create({
        userId,
        totalAmount: String(total),
        shippingAddress: dto.shippingAddress,
      });

      // 6. Create order items
      for (const item of orderItems) {
        await tx.orm.public.OrderItem.create({
          orderId: order.id,
          ...item,
        });
      }

      // 7. Clear cart
      await tx.orm.public.CartItem
        .where({ cartId: cart.id })
        .delete();

      // 8. Return order confirmation
      return {
        message: 'Order placed successfully',
        order,
        items: orderItems,
        total,
      };
    });
  }
  async getMyOrders(userId: number) {
  const orders = await this.prisma.db.orm.public.Order
    .where({ userId })
    .all();

  const result = [];

  for (const order of orders) {
    const items = await this.prisma.db.orm.public.OrderItem
      .where({ orderId: order.id })
      .all();

    result.push({
      ...order,
      items,
    });
  }

  return {
    orders: result,
  };
}
async getOrderById(userId: number, orderId: number) {
  const order = await this.prisma.db.orm.public.Order
    .where({ id: orderId, userId })
    .first();

  if (!order) {
    throw new NotFoundException('Order not found');
  }

  const items = await this.prisma.db.orm.public.OrderItem
    .where({ orderId: order.id })
    .all();

  return {
    order,
    items,
  };
}
async cancelOrder(userId: number, orderId: number) {
  return this.prisma.db.transaction(async (tx) => {
    // 1. Find customer's order
    const order = await tx.orm.public.Order
      .where({ id: orderId, userId })
      .first();

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // 2. Check order status
    if (order.status !== 'PENDING') {
      throw new BadRequestException(
        'Only pending orders can be cancelled',
      );
    }

    // 3. Get order items
    const items = await tx.orm.public.OrderItem
      .where({ orderId: order.id })
      .all();

    // 4. Restore product stock
    for (const item of items) {
      const products = await tx.orm.public.Product
        .where({ id: item.productId })
        .forUpdate()
        .all();

      const product = products[0];

      if (!product) {
        throw new NotFoundException(
          `Product ${item.productId} not found`,
        );
      }

      await tx.orm.public.Product
        .where({ id: product.id })
        .update({
          stock: product.stock + item.quantity,
        });
    }

    // 5. Update order status
    const updatedOrder = await tx.orm.public.Order
      .where({ id: order.id })
      .update({
        status: 'CANCELLED',
      });

    return {
      message: 'Order cancelled successfully',
      order: updatedOrder,
    };
  });
}
async getAllOrders() {
  const orders = await this.prisma.db.orm.public.Order.all();

  const result = [];

  for (const order of orders) {
    const items = await this.prisma.db.orm.public.OrderItem
      .where({ orderId: order.id })
      .all();

    result.push({
      ...order,
      items,
    });
  }

  return {
    totalOrders: result.length,
    orders: result,
  };
}
async updateOrderStatus(orderId: number, newStatus: OrderStatus) {
  const allowedTransitions: Partial<Record<OrderStatus, OrderStatus>> = {
    [OrderStatus.PENDING]: OrderStatus.CONFIRMED,
    [OrderStatus.CONFIRMED]: OrderStatus.SHIPPED,
    [OrderStatus.SHIPPED]: OrderStatus.DELIVERED,
  };

  return this.prisma.db.transaction(async (tx) => {
    // 1. Find order and lock it
    const orders = await tx.orm.public.Order
      .where({ id: orderId })
      .forUpdate()
      .all();

    const order = orders[0];

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // 2. Check allowed next status
    const expectedStatus = allowedTransitions[order.status as OrderStatus];

    if (!expectedStatus) {
      throw new BadRequestException(
        `Order cannot be updated from ${order.status}`,
      );
    }

    // 3. Ensure correct transition
    if (newStatus !== expectedStatus) {
      throw new BadRequestException(
        `Next allowed status is ${expectedStatus}`,
      );
    }

    // 4. Update status
    await tx.orm.public.Order
      .where({ id: orderId })
      .update({
        status: newStatus,
      });

    // 5. Fetch updated order
    const updatedOrder = await tx.orm.public.Order
      .where({ id: orderId })
      .first();

    return {
      message: 'Order status updated successfully',
      order: updatedOrder,
    };
  });
}

}