import { describe, it, expect, beforeEach } from '@jest/globals';
import { getMenuItemById, updateMenuItemImage } from '../lib/menu';

describe('Image Upload Feature', () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = '';
  });

  it('menu item can store image_url', () => {
    const item = getMenuItemById('m1');
    expect(item).toBeDefined();
    expect((item as any).image_url).toBeDefined();
  });

  it('menu item image URL can be updated', () => {
    const imageUrl = 'https://example.com/image.jpg';
    updateMenuItemImage('m1', imageUrl);
    const item = getMenuItemById('m1');
    expect((item as any).image_url).toBe(imageUrl);
  });
});