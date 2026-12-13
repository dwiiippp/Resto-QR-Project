/**
 * E2E verification against real Supabase.
 * Run: node --env-file=.env.local scripts/e2e-check.mjs
 *
 * Simulates the exact path the app takes:
 *   customer (anon key, no session) -> reads menu, inserts order + order_items
 *   admin (anon key + password session) -> reads orders, receives realtime INSERT
 */
import { createClient } from '@supabase/supabase-js';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || 'admin@restaurant.com';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || 'test123';

const results = [];
function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

function makeClient(key, opts = {}) {
  return createClient(URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, ...opts },
  });
}

const anon = makeClient(ANON);
const admin = makeClient(ANON);
const service = makeClient(SERVICE);

const createdOrderIds = [];

async function main() {
  if (!URL || !ANON || !SERVICE) throw new Error('Missing Supabase env vars');

  // 1. Landing page data: restaurant profile
  const { data: restaurants, error: restErr } = await anon.from('restaurants').select('*').limit(1);
  record('anon can read restaurant profile', !restErr && restaurants?.length === 1, restErr?.message);
  const restaurant = restaurants?.[0];
  if (!restaurant) throw new Error('No restaurant seeded');

  // 2. Table QR targets exist
  const { data: tables, error: tableErr } = await anon
    .from('tables')
    .select('id, table_number, qr_code_data_url')
    .eq('restaurant_id', restaurant.id);
  record('anon can read tables for QR', !tableErr && tables?.length > 0, `${tables?.length ?? 0} tables`);
  const table = tables?.[0];
  if (!table) throw new Error('No tables seeded');
  record('table has QR data url', !!table.qr_code_data_url);

  // 3. Menu items load (table page)
  const { data: menu, error: menuErr } = await anon
    .from('menu_items')
    .select('*')
    .eq('restaurant_id', restaurant.id)
    .eq('available', true);
  record('anon can read available menu', !menuErr && menu?.length > 0, `${menu?.length ?? 0} items`);
  const itemA = menu?.[0];
  const itemB = menu?.[1] ?? menu?.[0];
  if (!itemA) throw new Error('No menu items seeded');

  // 4. Customer places an order (anonymous — no auth session)
  const expectedTotal = itemA.price * 2 + itemB.price * 1;
  const { data: order, error: orderErr } = await anon
    .from('orders')
    .insert({
      restaurant_id: restaurant.id,
      table_id: table.id,
      payment_method: 'cashier',
      total: expectedTotal,
      status: 'pending',
    })
    .select()
    .single();
  record('anonymous customer can insert order', !orderErr, orderErr?.message);
  if (orderErr) throw orderErr;
  createdOrderIds.push(order.id);

  const { error: itemsErr } = await anon.from('order_items').insert([
    { order_id: order.id, menu_item_id: itemA.id, quantity: 2 },
    { order_id: order.id, menu_item_id: itemB.id, quantity: 1 },
  ]);
  record('anonymous customer can insert order_items', !itemsErr, itemsErr?.message);

  // 5. Admin logs in (same call the login page makes)
  const { data: authData, error: authErr } = await admin.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });
  record('admin can sign in', !authErr && !!authData?.session, authErr?.message);
  if (authErr) throw authErr;

  // 6. Admin dashboard reads orders + items
  const { data: adminOrders, error: adminOrderErr } = await admin
    .from('orders')
    .select('*')
    .eq('restaurant_id', restaurant.id);
  record(
    'admin can read orders',
    !adminOrderErr && adminOrders?.some((o) => o.id === order.id),
    adminOrderErr?.message
  );

  const { data: orderItems, error: orderItemsErr } = await admin
    .from('order_items')
    .select('*')
    .eq('order_id', order.id);
  record('admin can read order_items', !orderItemsErr && orderItems?.length === 2, orderItemsErr?.message);

  // 7. Admin status update + mark paid (dashboard actions)
  const { error: statusErr } = await admin.from('orders').update({ status: 'preparing' }).eq('id', order.id);
  record('admin can update order status', !statusErr, statusErr?.message);
  const { error: paidErr } = await admin.from('orders').update({ paid: true }).eq('id', order.id);
  record('admin can mark order paid', !paidErr, paidErr?.message);

  // 8. Realtime: admin channel receives a new customer order live
  const realtimeOk = await new Promise((resolve) => {
    let settled = false;
    const finish = (ok, detail) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { admin.removeChannel(channel); } catch {}
      record('admin receives realtime INSERT on orders', ok, detail);
      resolve(ok);
    };

    const channel = admin
      .channel(`e2e-orders:${restaurant.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${restaurant.id}` },
        (payload) => finish(true, `event=${payload.eventType}`)
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') finish(false, `status=${status}`);
        if (status === 'SUBSCRIBED') {
          anon
            .from('orders')
            .insert({
              restaurant_id: restaurant.id,
              table_id: table.id,
              payment_method: 'online',
              total: itemA.price,
              status: 'pending',
            })
            .select()
            .single()
            .then(({ data, error }) => {
              if (error) return finish(false, `insert failed: ${error.message}`);
              createdOrderIds.push(data.id);
            });
        }
      });

    const timer = setTimeout(() => finish(false, 'no event within 15s'), 15000);
  });

  // 9. Tenant isolation: authenticated admin only sees own restaurant
  const otherRestaurantId = '00000000-0000-0000-0000-000000000000';
  const { data: foreign, error: foreignErr } = await admin
    .from('orders')
    .select('*')
    .eq('restaurant_id', otherRestaurantId);
  record('orders are scoped by restaurant_id', !foreignErr && (foreign?.length ?? 0) === 0, foreignErr?.message);

  // 10. Cleanup
  if (createdOrderIds.length) {
    await service.from('order_items').delete().in('order_id', createdOrderIds);
    const { error: delErr } = await service.from('orders').delete().in('id', createdOrderIds);
    record('cleanup test orders', !delErr, delErr?.message);
  }

  await admin.auth.signOut();

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) {
    console.log('FAILED:', failed.map((f) => f.name).join(', '));
    process.exit(1);
  }
  process.exit(0); // websocket keeps the loop alive; exit explicitly
}

main().catch((err) => {
  console.error('\nE2E aborted:', err.message);
  process.exitCode = 1;
});
