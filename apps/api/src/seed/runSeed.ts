import { connectDatabase, disconnectDatabase } from '../config/database';
import { seedDemoData } from './demoData';

async function main() {
  await connectDatabase();
  const summary = await seedDemoData();
  console.info('VYBE demo seed completed:', summary);
  await disconnectDatabase();
}

main().catch((err) => {
  console.error('VYBE demo seed failed:', err);
  process.exit(1);
});
