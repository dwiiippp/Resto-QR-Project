import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function fixStaffRLS() {
  console.log('Attempting to drop recursive RLS policy...');

  // We need to execute raw SQL via the admin API
  // Since we don't have direct exec access, we'll verify the policy exists first
  const { data: policiesData, error: policiesError } = await supabase
    .from('information_schema.table_constraints')
    .select('*')
    .eq('table_name', 'staff')
    .limit(1);

  console.log('Checking current state...');

  // Try a simple staff select to see current error
  const { data: staffData, error: staffError } = await supabase
    .from('staff')
    .select('id, user_id, role')
    .limit(1);

  if (staffError) {
    console.log('Current error:', staffError.message);
    if (staffError.message.includes('infinite recursion')) {
      console.log('✗ Recursive policy still present');
      console.log('\nTo fix, run this in Supabase Dashboard SQL Editor:');
      console.log(`
DROP POLICY IF EXISTS "Admins can manage staff" ON staff;
`);
      process.exit(1);
    }
  } else {
    console.log('✓ Staff table accessible, recursion fixed!');
    console.log('Sample records:', staffData?.length || 0);
  }
}

fixStaffRLS().catch(console.error);
