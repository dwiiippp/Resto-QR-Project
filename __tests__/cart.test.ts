import { describe, it, expect } from '@jest/globals';
import { renderCart, calculateCartTotal, addToCart, CartState } from '../lib/cart';

describe('Cart Logic', () => {
  it('renders cart with items', () => {
    const cart: CartState = {
      items: [
        { menuItemId: 'm1', name: 'Nasi Goreng Spesial', price: 35000, quantity: 2 },
        { menuItemId: 'm5', name: 'Es Teh Manis', price: 8000, quantity: 1 },
      ],
    };
    const output = renderCart(cart);
    expect(output).toContain('Nasi Goreng Spesial');
    expect(output).toContain('Es Teh Manis');
  });

  it('calculates cart total correctly', () => {
    const cart: CartState = {
      items: [
        { menuItemId: 'm1', name: 'Nasi Goreng Spesial', price: 35000, quantity: 2 },
        { menuItemId: 'm5', name: 'Es Teh Manis', price: 8000, quantity: 1 },
      ],
    };
    expect(calculateCartTotal(cart)).toBe(78000);
  });

  it('adds item to cart', () => {
    const cart: CartState = { items: [] };
    const updated = addToCart(cart, { menuItemId: 'm1', name: 'Nasi Goreng Spesial', price: 35000 });
    expect(updated.items).toHaveLength(1);
    expect(updated.items[0].quantity).toBe(1);
  });

  it('increments quantity when adding existing item', () => {
    const cart: CartState = {
      items: [{ menuItemId: 'm1', name: 'Nasi Goreng Spesial', price: 35000, quantity: 1 }],
    };
    const updated = addToCart(cart, { menuItemId: 'm1', name: 'Nasi Goreng Spesial', price: 35000 });
    expect(updated.items).toHaveLength(1);
    expect(updated.items[0].quantity).toBe(2);
  });
});
