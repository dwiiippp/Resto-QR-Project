import { describe, it, expect } from '@jest/globals';
import { MENU_DATA } from '../lib/menu';

describe('Menu Data', () => {
  it('must be defined as an array of items', () => {
    expect(Array.isArray(MENU_DATA)).toBe(true);
  });

  it('each item must have id, name, price, category', () => {
    MENU_DATA.forEach(item => {
      expect(item.id).toBeDefined();
      expect(item.name).toBeDefined();
      expect(typeof item.price).toBe('number');
      expect(item.category).toBeDefined();
    });
  });
});
