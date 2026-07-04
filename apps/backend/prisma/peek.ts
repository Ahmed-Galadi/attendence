import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

const testPasswords: Record<string, string> = {
  'admin@platform.dev': 'Admin1234!',
  'manager@alpha.dev': 'Manager1234!',
  'manager@beta.dev': 'Manager1234!',
  'alice@alpha.dev': 'Employee1234!',
  'bob@alpha.dev': 'Employee1234!',
  'charlie@alpha.dev': 'Employee1234!',
  'diana@alpha.dev': 'Employee1234!',
  'carol@beta.dev': 'Employee1234!',
  'frank@beta.dev': 'Employee1234!',
  'grace@beta.dev': 'Employee1234!',
  'henry@beta.dev': 'Employee1234!',
};

const roleLabels: Record<Role, string> = {
  TIER1_GLOBAL_ADMIN: 'Global Admin',
  TIER2_BRAND_MANAGER: 'Group Admin',
  TIER3_EMPLOYEE: 'Employee',
};

async function main() {
  const users = await prisma.user.findMany({
    where: { email: { in: Object.keys(testPasswords) } },
    include: { brand: { select: { name: true } } },
    orderBy: [{ role: 'asc' }, { email: 'asc' }],
  });

  if (users.length === 0) {
    throw new Error('No seeded test users were found. Run "make seed" first.');
  }

  console.log('');
  console.log('Seeded test users');
  console.table(
    users.map((user) => ({
      Name: `${user.firstName} ${user.lastName}`,
      Email: user.email,
      Password: testPasswords[user.email],
      Role: roleLabels[user.role],
      Group: user.brand?.name ?? 'Platform',
      Job: user.jobTitle ?? '',
      Active: user.isActive ? 'Yes' : 'No',
    }))
  );
}

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Could not read seeded users: ${message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
