const { db } = require('../src/lib/db');
const { hashPassword } = require('../src/lib/auth');

async function main() {
  console.log('--- RE-SEEDING Database for Production Simulation ---');
  try {
    // Clear existing users to avoid conflicts
    await db.user.deleteMany();
    console.log('Cleared existing users.');

    const passwordHash = await hashPassword('password123');
    
    // Create Admin with 1,000,000 NPR
    const admin = await db.user.create({
      data: {
        id: 'admin-id-001',
        username: 'admin',
        email: 'admin@nepxbet.com',
        passwordHash,
        role: 'SUPERADMIN',
        balance: 1000000.00,
        isActive: true,
        updatedAt: new Date(),
      }
    });
    console.log('Admin created: admin (Balance: 1,000,000)');

    // Create Agent with 500,000 NPR
    const agent = await db.user.create({
      data: {
        id: 'agent-id-001',
        username: 'agent01',
        email: 'agent01@nepxbet.com',
        passwordHash,
        role: 'AGENT',
        balance: 500000.00,
        isActive: true,
        updatedAt: new Date(),
      }
    });
    console.log('Agent created: agent01 (Balance: 500,000)');

    // Create Player with 5,000 NPR
    const player = await db.user.create({
      data: {
        id: 'player-id-001',
        username: 'player01',
        email: 'player01@nepxbet.com',
        passwordHash,
        role: 'PLAYER',
        balance: 5000.00,
        agentId: agent.id,
        isActive: true,
        updatedAt: new Date(),
      }
    });
    console.log('Player created: player01 (Balance: 5,000)');

    // Add a welcome transaction for admin
    await db.transaction.create({
      data: {
        userId: admin.id,
        amount: 1000000.00,
        type: 'DEPOSIT',
        status: 'APPROVED',
        description: 'Initial system balance',
        resolvedAt: new Date()
      }
    });

  } catch (error) {
    console.error('Seed failed:', error);
  } finally {
    await db.$disconnect();
  }
}

main();
