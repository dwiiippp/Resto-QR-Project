-- Fix RLS policies for staff table
-- Drop the recursive policy that causes infinite recursion
DROP POLICY IF EXISTS "Admins can manage staff" ON staff;

-- Users can read their own staff record
DROP POLICY IF EXISTS "Staff can view own record" ON staff;
CREATE POLICY "Staff can view own record"
  ON staff FOR SELECT
  USING (auth.uid() = user_id);

-- For admin operations (menu CRUD, staff management), rely on middleware
-- The role check is done in the application layer, not in the database policy
