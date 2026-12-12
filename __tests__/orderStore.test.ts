import { describe, it, expect, beforeEach } from '@jest/globals';
import { OrderStore, PaymentMethod } from '../lib/orderStore';

describe('OrderStore', () => {
  let store: OrderStore;

  beforeEach(() => {
    store = new OrderStore();
  });

  it('starts with no orders', () => {
    expect(store.getOrders()).toHaveLength(0);
  });

  it('creates an order with items, table id, and payment method', () => {
    const order = store.createOrder({
      tableId: '1',
      items: [{ menuItemId: 'm1', quantity: 2 }],
      paymentMethod: 'online' as PaymentMethod,
    });

    expect(order.id).toBeDefined();
    expect(order.tableId).toBe('1');
    expect(order.items).toHaveLength(1);
    expect(order.items[0].quantity).toBe(2);
    expect(order.paymentMethod).toBe('online');
    expect(order.status).toBe('pending');
    expect(order.total).toBe(70000);
  });

  it('retrieves an order by id', () => {
    const created = store.createOrder({
      tableId: '2',
      items: [{ menuItemId: 'm5', quantity: 1 }],
      paymentMethod: 'cashier' as PaymentMethod,
    });

    const found = store.getOrderById(created.id);
    expect(found).toBeDefined();
    expect(found?.tableId).toBe('2');
  });

  it('updates order status', () => {
    const created = store.createOrder({
      tableId: '3',
      items: [{ menuItemId: 'm2', quantity: 1 }],
      paymentMethod: 'cashier' as PaymentMethod,
    });

    store.updateStatus(created.id, 'preparing');
    expect(store.getOrderById(created.id)?.status).toBe('preparing');
  });

  it('marks payment as paid', () => {
    const created = store.createOrder({
      tableId: '4',
      items: [{ menuItemId: 'm3', quantity: 1 }],
      paymentMethod: 'online' as PaymentMethod,
    });

    store.markPaid(created.id);
    expect(store.getOrderById(created.id)?.paid).toBe(true);
  });

  it('throws when creating order with empty items', () => {
    expect(() =>
      store.createOrder({
        tableId: '5',
        items: [],
        paymentMethod: 'cashier' as PaymentMethod,
      })
    ).toThrow();
  });
});
