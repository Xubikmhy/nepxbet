const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  await prisma.user.updateMany({ where: { role: 'SUPERADMIN' }, data: { balance: 1000000 } });
  console.log('Balance updated');
}
main().finally(() => prisma.$disconnect());
