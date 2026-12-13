import { supabase } from './supabase';

export type UserRole = 'admin' | 'cashier' | null;

export interface StaffMember {
  id: string;
  user_id: string;
  restaurant_id: string;
  role: 'admin' | 'cashier';
  name: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  return { user: data.user, session: data.session, error };
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function createAccount(email: string, password: string, name: string, role: 'admin' | 'cashier', restaurantId: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error || !data.user) {
    return { user: null, error };
  }

  // Create staff record
  const { error: staffError } = await supabase
    .from('staff')
    .insert({
      user_id: data.user.id,
      restaurant_id: restaurantId,
      role,
      name,
      email,
    });

  if (staffError) {
    return { user: null, error: staffError };
  }

  return { user: data.user, error: null };
}

export async function getUserRole(userId: string): Promise<UserRole> {
  const { data, error } = await supabase
    .from('staff')
    .select('role')
    .eq('user_id', userId)
    .single();

  if (error || !data) return null;
  return data.role as UserRole;
}

export async function getStaffProfile(userId: string): Promise<StaffMember | null> {
  const { data, error } = await supabase
    .from('staff')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error || !data) return null;
  return data as StaffMember;
}

export async function getStaffMembers(restaurantId: string): Promise<StaffMember[]> {
  const { data, error } = await supabase
    .from('staff')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data as StaffMember[];
}

export async function updateStaffMember(staffId: string, updates: Partial<Pick<StaffMember, 'name' | 'role'>>) {
  const { error } = await supabase
    .from('staff')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', staffId);

  return { error };
}

export async function deleteStaffMember(staffId: string) {
  const { error } = await supabase
    .from('staff')
    .delete()
    .eq('id', staffId);

  return { error };
}
