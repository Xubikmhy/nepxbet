const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
  try {
    console.log('Testing DB connection...');
    const result = await prisma.$queryRaw`SELECT 1`;
    console.log('Connection successful:', result);

    const testUsername = 'testdb' + Math.floor(Math.random() * 10000);
    console.log(`Trying to create user: ${testUsername}`);
    
    // Check what fields are available in the generated client
    // By using the client directly we can see if it fails due to missing fields
    const user = await prisma.user.create({
      data: {
        id: crypto.randomUUID(), // Introspected schema has no default for ID sometimes if not specified
        username: testUsername,
        passwordHash: 'dummy-hash',
        updatedAt: new Date(), // Mandatory in introspected schema
        role: 'PLAYER',
        balance: 1000,
      }
    });
    
    console.log('User created successfully:', user);
    
    await prisma.user.delete({ where: { id: user.id } });
    console.log('Test user deleted.');

  } catch (err) {
    console.error('Test failed:', err);
  } finally {
    await prisma.$disconnect();
  }
}

test();
