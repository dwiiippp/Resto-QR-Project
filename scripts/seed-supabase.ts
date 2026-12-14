import { getServiceClient } from '../lib/supabase';
import QRCode from 'qrcode';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://qr-pos-restaurant.vercel.app';

const MENU = [
  { name: 'Nasi Goreng Spesial', description: 'Fried rice with egg, chicken, and prawn crackers', price: 4500000, category: 'Main Course' },
  { name: 'Mie Goreng Jawa', description: 'Javanese style fried noodles with vegetables', price: 4000000, category: 'Main Course' },
  { name: 'Ayam Bakar Madu', description: 'Grilled chicken with honey glaze and sambal', price: 5500000, category: 'Main Course' },
  { name: 'Sate Ayam', description: 'Chicken satay with peanut sauce, 10 sticks', price: 3500000, category: 'Main Course' },
  { name: 'Gado-Gado', description: 'Mixed vegetables with peanut dressing', price: 3000000, category: 'Appetizer' },
  { name: 'Lumpia Semarang', description: 'Crispy spring rolls with sweet sauce', price: 2500000, category: 'Appetizer' },
  { name: 'Es Teh Manis', description: 'Sweet iced tea', price: 800000, category: 'Beverage' },
  { name: 'Es Jeruk', description: 'Fresh orange juice with ice', price: 1200000, category: 'Beverage' },
  { name: 'Kopi Tubruk', description: 'Traditional Indonesian black coffee', price: 1500000, category: 'Beverage' },
  { name: 'Pisang Goreng', description: 'Fried banana with chocolate and cheese', price: 2000000, category: 'Dessert' },
];

async function seed() {
  const supabase = getServiceClient();

  // Idempotent: reuse the existing restaurant if present.
  const { data: existing, error: existingError } = await supabase
    .from('restaurants')
    .select('*')
    .limit(1)
    .maybeSingle();

  if (existingError) throw existingError;

  let rest = existing;
  if (rest) {
    console.log(`Reusing restaurant: ${rest.id}`);
  } else {
    const { data, error } = await supabase
      .from('restaurants')
      .insert({ name: 'Demo Restaurant', description: 'Restaurant POS Demo' })
      .select()
      .single();
    if (error) throw error;
    rest = data;
    console.log(`Restaurant created: ${rest.id}`);
  }

  // Menu items: replace all rows for this restaurant (skip if orders exist).
  console.log('Seeding menu items...');
  const { data: existingOrders } = await supabase
    .from('orders')
    .select('id')
    .eq('restaurant_id', rest.id)
    .limit(1);

  if (!existingOrders || existingOrders.length === 0) {
    const { error: delMenuError } = await supabase
      .from('menu_items')
      .delete()
      .eq('restaurant_id', rest.id);
    if (delMenuError) throw delMenuError;
  }

  const menuRows = MENU.map((m) => ({ ...m, restaurant_id: rest.id, available: true }));
  const { error: menuError } = await supabase.from('menu_items').insert(menuRows);
  if (menuError && menuError.code !== '23505') throw menuError;
  console.log(`${menuRows.length} menu items seeded.`);

  // Tables: skip deletion if orders exist.
  console.log('Generating tables...');
  if (!existingOrders || existingOrders.length === 0) {
    const { error: delTableError } = await supabase
      .from('tables')
      .delete()
      .eq('restaurant_id', rest.id);
    if (delTableError) throw delTableError;

    for (let i = 1; i <= 10; i++) {
      const { data: table, error: tableError } = await supabase
        .from('tables')
        .insert({ restaurant_id: rest.id, table_number: i, qr_code_data_url: '' })
        .select()
        .single();

      if (tableError) {
        console.error(`Table ${i} error:`, tableError);
        continue;
      }

      const tableUrl = `${APP_URL}/table/${table.id}`;
      const dataUrl = await QRCode.toDataURL(tableUrl);

      const { error: qrError } = await supabase
        .from('tables')
        .update({ qr_code_data_url: dataUrl })
        .eq('id', table.id);

      if (qrError) console.error(`Table ${i} QR update error:`, qrError);
      else console.log(`Table ${i} seeded (${tableUrl})`);
    }
  } else {
    console.log('Skipping table recreation (orders exist)');
  }

  // Admin user (email/password login for the dashboard).
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@restaurant.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'test123';
  const cashierEmail = process.env.CASHIER_EMAIL || 'cashier@restaurant.com';
  const cashierPassword = process.env.CASHIER_PASSWORD || 'cashier123';

  const { data: usersPage, error: listError } = await supabase.auth.admin.listUsers();
  if (listError) {
    console.warn('Could not list auth users:', listError.message);
  } else {
    // Admin user
    let adminUserId = usersPage.users.find((u) => u.email === adminEmail)?.id;
    if (!adminUserId) {
      const { data: adminUser, error: createError } = await supabase.auth.admin.createUser({
        email: adminEmail,
        password: adminPassword,
        email_confirm: true,
      });
      if (createError) console.error('Admin user error:', createError.message);
      else {
        console.log(`Admin user created: ${adminEmail} / ${adminPassword}`);
        adminUserId = adminUser.user.id;
      }
    } else {
      console.log(`Admin user already exists: ${adminEmail}`);
    }

    // Create staff record for admin (upsert by user_id, restaurant_id)
    if (adminUserId) {
      const { error: staffError } = await supabase
        .from('staff')
        .upsert({
          user_id: adminUserId,
          restaurant_id: rest.id,
          role: 'admin',
          name: 'Restaurant Admin',
          email: adminEmail,
        }, { onConflict: 'user_id,restaurant_id' })
        .select()
        .single();
      if (staffError) console.error('Admin staff record error:', staffError.message);
      else console.log('Admin staff record ensured');
    }

    // Cashier user
    let cashierUserId = usersPage.users.find((u) => u.email === cashierEmail)?.id;
    if (!cashierUserId) {
      const { data: cashierUser, error: createError } = await supabase.auth.admin.createUser({
        email: cashierEmail,
        password: cashierPassword,
        email_confirm: true,
      });
      if (createError) console.error('Cashier user error:', createError.message);
      else {
        console.log(`Cashier user created: ${cashierEmail} / ${cashierPassword}`);
        cashierUserId = cashierUser.user.id;
      }
    } else {
      console.log(`Cashier user already exists: ${cashierEmail}`);
    }

    // Create staff record for cashier (upsert by user_id, restaurant_id)
    if (cashierUserId) {
      const { error: staffError } = await supabase
        .from('staff')
        .upsert({
          user_id: cashierUserId,
          restaurant_id: rest.id,
          role: 'cashier',
          name: 'Restaurant Cashier',
          email: cashierEmail,
        }, { onConflict: 'user_id,restaurant_id' })
        .select()
        .single();
      if (staffError) console.error('Cashier staff record error:', staffError.message);
      else console.log('Cashier staff record ensured');
    }
  }

  console.log('Seeding complete.');
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
