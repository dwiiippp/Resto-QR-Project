import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function testLoginFlow() {
  console.log('=== Testing Login Flow ===\n');

  // Test 1: Admin login
  console.log('1. Testing admin login...');
  const { data: adminAuth, error: adminAuthError } = await supabase.auth.signInWithPassword({
    email: 'admin@restaurant.com',
    password: 'test123',
  });

  if (adminAuthError) {
    console.log('✗ Admin login failed:', adminAuthError.message);
    return false;
  }

  console.log('✓ Admin login succeeded');
  console.log('  User ID:', adminAuth.session?.user.id);

  // Test 2: Query staff role for admin
  console.log('\n2. Querying staff role for admin...');
  const { data: adminStaff, error: adminStaffError } = await supabase
    .from('staff')
    .select('role')
    .eq('user_id', adminAuth.session!.user.id)
    .single();

  if (adminStaffError) {
    console.log('✗ Staff query failed:', adminStaffError.message);
    return false;
  }

  console.log('✓ Staff query succeeded');
  console.log('  Role:', adminStaff.role);

  if (adminStaff.role !== 'admin') {
    console.log('✗ Expected admin role, got:', adminStaff.role);
    return false;
  }
  console.log('✓ Admin role confirmed');

  // Test 3: Logout and test cashier
  await supabase.auth.signOut();
  console.log('\n3. Testing cashier login...');

  const { data: cashierAuth, error: cashierAuthError } = await supabase.auth.signInWithPassword({
    email: 'cashier@restaurant.com',
    password: 'cashier123',
  });

  if (cashierAuthError) {
    console.log('✗ Cashier login failed:', cashierAuthError.message);
    return false;
  }

  console.log('✓ Cashier login succeeded');
  console.log('  User ID:', cashierAuth.session?.user.id);

  // Test 4: Query staff role for cashier
  console.log('\n4. Querying staff role for cashier...');
  const { data: cashierStaff, error: cashierStaffError } = await supabase
    .from('staff')
    .select('role')
    .eq('user_id', cashierAuth.session!.user.id)
    .single();

  if (cashierStaffError) {
    console.log('✗ Staff query failed:', cashierStaffError.message);
    return false;
  }

  console.log('✓ Staff query succeeded');
  console.log('  Role:', cashierStaff.role);

  if (cashierStaff.role !== 'cashier') {
    console.log('✗ Expected cashier role, got:', cashierStaff.role);
    return false;
  }
  console.log('✓ Cashier role confirmed');

  console.log('\n=== All Tests Passed ===');
  console.log('\nExpected redirects:');
  console.log('  Admin   → /admin');
  console.log('  Cashier → /cashier');

  return true;
}

testLoginFlow()
  .then(success => process.exit(success ? 0 : 1))
  .catch(err => {
    console.error('Test error:', err);
    process.exit(1);
  });
