import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../database/prisma.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCategoryDto) {
    const existing = await this.prisma.db.orm.public.Category
      .where({ name: dto.name })
      .first();

    if (existing) {
      throw new ConflictException('Category already exists');
    }

    return this.prisma.db.orm.public.Category.create({
      name: dto.name,
    });
  }

  async findAll() {
    return this.prisma.db.orm.public.Category.all();
  }

  async findOne(id: number) {
    const category = await this.prisma.db.orm.public.Category
      .where({ id })
      .first();

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return category;
  }

  async update(id: number, dto: UpdateCategoryDto) {
    await this.findOne(id);

    if (dto.name) {
      const existing = await this.prisma.db.orm.public.Category
        .where({ name: dto.name })
        .first();

      if (existing && existing.id !== id) {
        throw new ConflictException('Category name already exists');
      }
    }

    return this.prisma.db.orm.public.Category
      .where({ id })
      .update({ ...dto });
  }

  async remove(id: number) {
    await this.findOne(id);

    await this.prisma.db.orm.public.Category
      .where({ id })
      .delete();

    return { message: 'Category deleted successfully' };
  }
}