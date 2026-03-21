// prisma/seed.ts — Seeds a default Staff account
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.user.findUnique({
    where: { email: 'staff@prulifeuk.com' },
  });

  if (!existing) {
    const hashed = await bcrypt.hash('staff123', 10);
    await prisma.user.create({
      data: {
        name: 'Staff',
        email: 'staff@prulifeuk.com',
        password: hashed,
        role: 'Data Analyst',
      },
    });
    console.log('✓ Default user seeded: staff@prulifeuk.com / staff123');
  } else {
    console.log('✓ Default user already exists');
  }

  // Seed a default folder
  const user = await prisma.user.findUnique({
    where: { email: 'staff@prulifeuk.com' },
  });
  if (user) {
    const folderExists = await prisma.folder.findFirst({
      where: { userId: user.id, name: 'All Charts' },
    });
    if (!folderExists) {
      await prisma.folder.create({
        data: { name: 'All Charts', userId: user.id },
      });
      console.log('✓ Default folder created');
    }
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
