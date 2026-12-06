import { PrismaClient, Role, Plan } from '@prisma/client';
import bcrypt from 'bcryptjs';
const prisma = new PrismaClient();
async function main() {
  const adminPhone = '+998900000001';
  const existing = await prisma.user.findUnique({ where: { phone: adminPhone } });
  if (!existing) {
    await prisma.user.create({
      data: { name: 'Platform Admin', phone: adminPhone, email: 'admin@smartdaftar.local', passwordHash: await bcrypt.hash('Admin123!', 12), role: Role.ADMIN }
    });
  }
  console.log('Seed complete. Demo admin: +998900000001 / Admin123!');
}
main().finally(() => prisma.$disconnect());
