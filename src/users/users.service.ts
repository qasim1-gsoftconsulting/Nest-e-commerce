import { randomBytes, createHash } from 'node:crypto';

import { Injectable, ConflictException,UnauthorizedException, NotFoundException,
  BadRequestException, } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService, 
              private readonly jwtService: JwtService,
            ) {}

  async signup(name: string, email: string, password: string) {
    const existingUser = await this.prisma.db.orm.public.User
      .where({ email })
      .first();

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await this.prisma.db.orm.public.User.create({
      name,
      email,
      passwordHash,
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  async login(email: string, password: string) {
  const user = await this.prisma.db.orm.public.User
    .where({ email })
    .first();

  if (!user) {
    throw new UnauthorizedException('Invalid email or password');
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.passwordHash,
  );

  if (!isPasswordValid) {
    throw new UnauthorizedException('Invalid email or password');
  }

  const accessToken = await this.jwtService.signAsync({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  return {
    accessToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}
async createAdmin(name: string, email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await this.prisma.db.orm.public.User
    .where({ email: normalizedEmail })
    .first();

  if (existingUser) {
    throw new ConflictException('Email already registered');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await this.prisma.db.orm.public.User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    role: 'ADMIN',
  });

  return {
    message: 'Admin created successfully',
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      createdAt: admin.createdAt,
    },
  };
}

async getAdminDashboard(page=1,limit=5) {
  const LOW_STOCK_LIMIT = 5;

  // 1. Dashboard counts and revenue
  const [
    customers,
    products,
    orders,
    pendingOrders,
    revenue,
    lowStockProducts,
  ] = await Promise.all([
    this.prisma.db.orm.public.User
      .where({ role: 'CUSTOMER' })
      .aggregate((a) => ({ total: a.count() })),

    this.prisma.db.orm.public.Product
      .aggregate((a) => ({ total: a.count() })),

    this.prisma.db.orm.public.Order
      .aggregate((a) => ({ total: a.count() })),

    this.prisma.db.orm.public.Order
      .where({ status: 'PENDING' })
      .aggregate((a) => ({ total: a.count() })),

    this.prisma.db.orm.public.Order
      .where((o) => o.status.neq('CANCELLED'))
      .aggregate((a) => ({ total: a.sum('totalAmount') })),

    this.prisma.db.orm.public.Product
      .where((p) => p.stock.lte(LOW_STOCK_LIMIT))
      .all(),
  ]);

  // 2. Recent 5 orders

// 2. Paginated recent orders
const totalRecentOrders = await this.prisma.db.orm.public.Order
  .aggregate((a) => ({
    total: a.count(),
  }));

  const recentOrders = await this.prisma.db.orm.public.Order
    .orderBy((o) => o.createdAt.desc())
    .offset((page - 1) * limit)
    .limit(limit)
    .all();

  const recentOrdersWithDetails = [];

  for (const order of recentOrders) {
    const items = await this.prisma.db.orm.public.OrderItem
      .where({ orderId: order.id })
      .all();





      


    /*recentOrdersWithDetails.push({
      ...order,
      items,
    });*/
    recentOrdersWithDetails.push({
  id: order.id,
  userId: order.userId,
  shippingAddress: order.shippingAddress,
  status: order.status,
  totalAmount: order.totalAmount,

  items: items.map((item) => ({
    productName: item.productName,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    subtotal: item.subtotal,
  })),
});
  }

  
  // 3. Top-selling products (exclude PENDING and CANCELLED)
const [confirmedOrders, shippedOrders, deliveredOrders] =
  await Promise.all([
    this.prisma.db.orm.public.Order
      .where({ status: 'CONFIRMED' })
      .all(),

    this.prisma.db.orm.public.Order
      .where({ status: 'SHIPPED' })
      .all(),

    this.prisma.db.orm.public.Order
      .where({ status: 'DELIVERED' })
      .all(),
  ]);

const eligibleOrders = [
  ...confirmedOrders,
  ...shippedOrders,
  ...deliveredOrders,
];

const salesMap = new Map<number, number>();

for (const order of eligibleOrders) {
  const items = await this.prisma.db.orm.public.OrderItem
    .where({ orderId: order.id })
    .all();

  for (const item of items) {
    const currentQuantity = salesMap.get(item.productId) ?? 0;

    salesMap.set(
      item.productId,
      currentQuantity + Number(item.quantity),
    );
  }
}

const topSellingProducts = [];

const sortedSales = [...salesMap.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 5);

for (const [productId, totalSold] of sortedSales) {
  const product = await this.prisma.db.orm.public.Product
    .where({ id: productId })
    .first();

 /* if (product) {
    topSellingProducts.push({
      product,
      totalSold,
    });
  }*/
 if (product) {
  topSellingProducts.push({
    product: {
      id: product.id,
      name: product.name,
      sku: product.sku,
      price: product.price,
      stock: product.stock,
      imageUrl: product.imageUrl,
    },
    totalSold,
  });
}
}

  return {
    summary: {
      totalCustomers: customers.total,
      totalProducts: products.total,
      totalOrders: orders.total,
      totalRevenue: revenue.total ?? 0,
      pendingOrders: pendingOrders.total,
      lowStockCount: lowStockProducts.length,
    },
    lowStockProducts,
    recentOrders:{
             data:recentOrdersWithDetails,
    
     pagination: {
    page,
    limit,
    totalItems: totalRecentOrders.total,
    totalPages: Math.ceil(
      Number(totalRecentOrders.total) / limit,
    ),
    hasNextPage:
      page * limit < Number(totalRecentOrders.total),
  },

    topSellingProducts,
  },
};
}

// 1. Get complete customer profile
async getProfile(userId: number) {
  const user = await this.prisma.db.orm.public.User
    .where({ id: userId })
    .first();

  if (!user) {
    throw new NotFoundException('User not found');
  }

  const {
    passwordHash,
    ...profile
  } = user;

  return {
    message: 'Profile fetched successfully',
    user: profile,
  };
}

// 2. Update name/email
async updateProfile(userId: number, dto: UpdateProfileDto) {
  if (dto.name === undefined && dto.email === undefined) {
    throw new BadRequestException(
      'Please provide name or email to update',
    );
  }

  const user = await this.prisma.db.orm.public.User
    .where({ id: userId })
    .first();

  if (!user) {
    throw new NotFoundException('User not found');
  }

  const updateData: {
    name?: string;
    email?: string;
  } = {};

  if (dto.name !== undefined) {
    updateData.name = dto.name.trim();
  }

  if (dto.email !== undefined) {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const existingUser = await this.prisma.db.orm.public.User
      .where({ email: normalizedEmail })
      .first();

    if (existingUser && existingUser.id !== userId) {
      throw new ConflictException('Email already registered');
    }

    updateData.email = normalizedEmail;
  }

  await this.prisma.db.orm.public.User
    .where({ id: userId })
    .update(updateData);

  return this.getProfile(userId);
}

// 3. Save/update permanent shipping address
async updateShippingAddress(
  userId: number,
  shippingAddress: string,
) {
  const user = await this.prisma.db.orm.public.User
    .where({ id: userId })
    .first();

  if (!user) {
    throw new NotFoundException('User not found');
  }

  await this.prisma.db.orm.public.User
    .where({ id: userId })
    .update({
      shippingAddress: shippingAddress.trim(),
    });

  return this.getProfile(userId);
}




// 1. Forgot Password
async forgotPassword(dto: ForgotPasswordDto) {
  const email = dto.email.trim();

  const user = await this.prisma.db.orm.public.User
    .where({ email })
    .first();

  if (!user) {
    throw new NotFoundException('User not found');
  }

  // Generate secure random token
  const resetToken = randomBytes(32).toString('hex');

  // Store only token hash in database
  const resetTokenHash = createHash('sha256')
    .update(resetToken)
    .digest('hex');

  // Token expires after 15 minutes
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await this.prisma.db.orm.public.User
    .where({ id: user.id })
    .update({
      resetPasswordTokenHash: resetTokenHash,
      resetPasswordExpiresAt: expiresAt,
    });

  return {
    message: 'Password reset token generated successfully',
    resetToken,
    expiresAt,
  };
}

// 2. Reset Password
async resetPassword(dto: ResetPasswordDto) {
  if (dto.newPassword !== dto.confirmPassword) {
    throw new BadRequestException(
      'New password and confirm password do not match',
    );
  }

  const tokenHash = createHash('sha256')
    .update(dto.token)
    .digest('hex');

  const user = await this.prisma.db.orm.public.User
    .where({ resetPasswordTokenHash: tokenHash })
    .first();

  if (!user || !user.resetPasswordExpiresAt) {
    throw new BadRequestException('Invalid or expired reset token');
  }

  if (user.resetPasswordExpiresAt.getTime() < Date.now()) {
    throw new BadRequestException('Invalid or expired reset token');
  }

  const passwordHash = await bcrypt.hash(dto.newPassword, 10);

  await this.prisma.db.orm.public.User
    .where({ id: user.id })
    .update({
      passwordHash,
      resetPasswordTokenHash: null,
      resetPasswordExpiresAt: null,
    });

  return {
    message: 'Password reset successfully',
  };
}

// 3. Change Password (Logged-in user)
async changePassword(
  userId: number,
  dto: ChangePasswordDto,
) {
  if (dto.newPassword !== dto.confirmPassword) {
    throw new BadRequestException(
      'New password and confirm password do not match',
    );
  }

  const user = await this.prisma.db.orm.public.User
    .where({ id: userId })
    .first();

  if (!user) {
    throw new NotFoundException('User not found');
  }

  const isPasswordValid = await bcrypt.compare(
    dto.currentPassword,
    user.passwordHash,
  );

  if (!isPasswordValid) {
    throw new UnauthorizedException('Current password is incorrect');
  }

  const isSamePassword = await bcrypt.compare(
    dto.newPassword,
    user.passwordHash,
  );

  if (isSamePassword) {
    throw new BadRequestException(
      'New password must be different from current password',
    );
  }

  const passwordHash = await bcrypt.hash(dto.newPassword, 10);

  await this.prisma.db.orm.public.User
    .where({ id: userId })
    .update({
      passwordHash,
      resetPasswordTokenHash: null,
      resetPasswordExpiresAt: null,
    });

  return {
    message: 'Password changed successfully',
  };
}


}
