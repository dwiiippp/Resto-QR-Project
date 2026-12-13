import { getServiceClient } from '../lib/supabase';

async function fixRLS() {
  const supabase = getServiceClient();

  // Drop the recursive policy
  const { error: dropError } = await supabase.rpc('exec', {
    sql: `DROP POLICY IF EXISTS "Admins can manage staff" ON staff;`,
  });

  if (dropError) {
    console.log('Drop policy error (may be expected):', dropError.message);
  } else {
    console.log('Dropped recursive policy');
  }

  // Create a simpler policy: admins can read all staff in their restaurant
  const { error: createError } = await supabase.rpc('exec', {
    sql: `
CREATE POLICY "Admins can read staff"
  ON staff FOR SELECT
  USING (
    restaurant_id = (
      SELECT restaurant_id FROM staff 
      WHERE user_id = auth.uid() AND role = 'admin'
      LIMIT 1
    )
  );
`,
  });

  if (createError) {
    console.error('Create policy error:', createError.message);
  } else {
    console.log('Created admin read policy');
  }
}

fixRLS().catch(console.error);
