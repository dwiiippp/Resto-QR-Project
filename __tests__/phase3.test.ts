import { describe, it, expect } from '@jest/globals';
import { validateImageFile, MAX_IMAGE_BYTES } from '../lib/storage';
import { applyOrderChange, filterOrdersByRestaurant } from '../lib/realtime';
import type { Order } from '../lib/orderStore';

const fakeFile = (type: string, size: number) => ({ type, size } as File);

const orderRow = (id: string, restaurantId: string, status = 'pending') => ({
  id,
  restaurant_id: restaurantId,
  table_id: 't1',
  payment_method: 'cashier',
  status,
  paid: false,
  total: 1000,
  created_at: new Date().toISOString(),
});

const mkOrder = (id: string, status: Order['status'] = 'pending'): Order => ({
  id,
  restaurantId: 'r1',
  tableId: 't1',
  items: [],
  paymentMethod: 'cashier',
  status,
  paid: false,
  total: 1000,
  createdAt: new Date(),
});

describe('storage validation', () => {
  it('accepts png under limit', () => {
    expect(validateImageFile(fakeFile('image/png', 1024))).toBeNull();
  });
  it('rejects non-image', () => {
    expect(validateImageFile(fakeFile('application/pdf', 1024))).toMatch(/image/i);
  });
  it('rejects over 5MB', () => {
    expect(validateImageFile(fakeFile('image/png', MAX_IMAGE_BYTES + 1))).toMatch(/5|MB|large|size/i);
  });
});

describe('realtime order changes', () => {
  it('inserts new order for same restaurant', () => {
    const out = applyOrderChange([], orderRow('o1', 'r1'), 'r1');
    expect(out).toHaveLength(1);
    expect(out[0].id).toBe('o1');
    expect(out[0].restaurantId).toBe('r1');
  });
  it('updates existing order', () => {
    const out = applyOrderChange([mkOrder('o1')], orderRow('o1', 'r1', 'ready'), 'r1', 'UPDATE');
    expect(out).toHaveLength(1);
    expect(out[0].status).toBe('ready');
  });
  it('removes deleted order', () => {
    const out = applyOrderChange([mkOrder('o1')], orderRow('o1', 'r1'), 'r1', 'DELETE');
    expect(out).toHaveLength(0);
  });
  it('ignores other restaurant orders (tenant isolation)', () => {
    const out = applyOrderChange([], orderRow('o9', 'r2'), 'r1');
    expect(out).toHaveLength(0);
  });
});

describe('tenant filter', () => {
  it('filters by restaurant_id', () => {
    const rows = [
      { id: 'a', restaurant_id: 'r1' },
      { id: 'b', restaurant_id: 'r2' },
    ];
    expect(filterOrdersByRestaurant(rows as any, 'r1')).toHaveLength(1);
  });
});
