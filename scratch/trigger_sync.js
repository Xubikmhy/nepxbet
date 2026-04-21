const { runFullSync } = require('../src/lib/services/omni-sync');
const { db } = require('../src/lib/db');

async function main() {
  console.log('--- Starting Omni-Sync ---');
  try {
    const results = await runFullSync();
    console.log('Sync Results:', JSON.stringify(results, null, 2));
  } catch (error) {
    console.error('Sync failed:', error);
  } finally {
    await db.$disconnect();
  }
}

main();
