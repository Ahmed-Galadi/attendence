import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';

export class BrandService {
  async findAll() {
    return prisma.brand.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { users: true } } },
    });
  }

  async findById(id: string) {
    const brand = await prisma.brand.findUnique({
      where: { id },
      include: { _count: { select: { users: true } } },
    });
    if (!brand) throw new AppError(404, 'Group not found');
    return brand;
  }

  async create(data: { name: string; description?: string }) {
    const existing = await prisma.brand.findUnique({ where: { name: data.name } });
    if (existing) throw new AppError(409, 'Group name already exists');

    return prisma.$transaction(async (tx) => {
      const brand = await tx.brand.create({ data });
      await tx.chatRoom.createMany({
        data: [
          { name: 'Announcements', type: 'ANNOUNCEMENT', isDefault: true, brandId: brand.id },
          { name: 'General', type: 'GENERAL', isDefault: true, brandId: brand.id },
        ],
      });
      return brand;
    });
  }

  async update(id: string, data: { name?: string; description?: string | null; isActive?: boolean }) {
    const brand = await prisma.brand.findUnique({ where: { id } });
    if (!brand) throw new AppError(404, 'Group not found');
    return prisma.brand.update({ where: { id }, data });
  }
}

export const brandService = new BrandService();
