import { connectMongo } from '@/lib/mongodb';
import { ensureSuperAdminSeeded, generateBootstrapCodes } from '@/services/referralService';

async function main() {
  await connectMongo();
  const admin = await ensureSuperAdminSeeded();
  console.log('✅ Super Admin ready:', {
    id: admin._id.toString(),
    email: admin.email,
    phone: admin.phone,
    referralCode: admin.referralCode,
  });

  const codes = await generateBootstrapCodes(admin._id.toString(), 3);
  console.log('🎟️  Initial Bootstrap Activation Codes (₹1,000 value each):');
  for (const c of codes) {
    console.log(`   - ${c.code}`);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
