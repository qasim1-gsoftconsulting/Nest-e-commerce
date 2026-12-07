import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { and, or, orderByField } from '@prisma/orm-postgres/orm-client';
import { ProductQueryDto } from './dto/product-query.dto.js';
@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  // CREATE
 
async create(dto: CreateProductDto) {
  const sku = dto.sku.trim().toUpperCase();

  const existingProduct = await this.prisma.db.orm.public.Product
    .where({ sku })
    .first();

  if (existingProduct) {
    throw new ConflictException('Product SKU already exists');
  }

  return this.prisma.db.orm.public.Product.create({
    sku,
    name: dto.name,
    description: dto.description,
    price: String(dto.price),
    stock: dto.stock,
    categoryId: dto.categoryId,
    imageUrl: dto.imageUrl ?? null,
  });
}




  // READ ALL
 
async findAll(query: ProductQueryDto) {
  const {
    search,
    categoryId,
    minPrice,
    maxPrice,
    sortBy = 'createdAt',
    order = 'desc',
    page = 1,
    limit = 10,
  } = query;

  const offset = (page - 1) * limit;

  const products = await this.prisma.db.orm.public.Product
    .where((p) =>
      and(
        ...(search
          ? [
              or(
                p.name.ilike(`%${search}%`),
                p.description.ilike(`%${search}%`),
                p.sku.ilike(`%${search}%`),
              ),
            ]
          : []),

        ...(categoryId !== undefined
          ? [p.categoryId.eq(categoryId)]
          : []),

        ...(minPrice !== undefined
          ? [p.price.gte(String(minPrice))]
          : []),

        ...(maxPrice !== undefined
          ? [p.price.lte(String(maxPrice))]
          : []),
      ),
    )
    .orderBy(
      orderByField(
        this.prisma.db.orm.public.Product,
        sortBy,
        order,
        ['name', 'price', 'stock', 'createdAt'],
      ),
    )
    .offset(offset)
    .limit(limit + 1)
    .all();

  const hasNextPage = products.length > limit;
  const data = products.slice(0, limit);

  return {
    data,
    pagination: {
      page,
      limit,
      hasNextPage,
    },
  };
}








  
  // READ ONE
  async findOne(id: number) {
    const product = await this.prisma.db.orm.public.Product
      .where({ id })
      .first();

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return product;
  }

  // UPDATE
  // UPDATE

async update(id: number, dto: UpdateProductDto) {
  // Check whether product exists
  const existing = await this.prisma.db.orm.public.Product
    .where({ id })
    .first();

  if (!existing) {
    throw new NotFoundException('Product not found');
  }

  // Normalize and check SKU if provided
  let sku: string | undefined;

  if (dto.sku !== undefined) {
    sku = dto.sku.trim().toUpperCase();

    if (!sku) {
      throw new BadRequestException('SKU cannot be empty');
    }

    const duplicateSku = await this.prisma.db.orm.public.Product
      .where({ sku })
      .first();

    if (duplicateSku && duplicateSku.id !== id) {
      throw new ConflictException('Product SKU already exists');
    }
  }

  return this.prisma.db.orm.public.Product
    .where({ id })
    .update({
      ...(sku !== undefined && { sku }),
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.price !== undefined && { price: String(dto.price) }),
      ...(dto.stock !== undefined && { stock: dto.stock }),
      ...(dto.categoryId !== undefined && { categoryId: dto.categoryId }),
      ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl }),
    });
}


  // DELETE
  async remove(id: number) {
    const product = await this.prisma.db.orm.public.Product
      .where({ id })
      .delete();

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return {
      message: 'Product deleted successfully',
    };
  }
}