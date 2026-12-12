import { supabase } from './supabase';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  available: boolean;
  image_url: string;
  imageUrl?: string;
  restaurant_id?: string;
}

export const MENU_DATA: MenuItem[] = [
  {
    id: 'm1',
    name: 'Nasi Goreng Spesial',
    description: 'Nasi goreng dengan telur, ayam, dan kerupuk',
    price: 35000,
    category: 'Makanan',
    available: true,
    image_url: '',
    imageUrl: '',
  },
  {
    id: 'm2',
    name: 'Mie Goreng',
    description: 'Mie goreng dengan sayuran dan telur',
    price: 30000,
    category: 'Makanan',
    available: true,
    image_url: '',
    imageUrl: '',
  },
  {
    id: 'm3',
    name: 'Ayam Bakar',
    description: 'Ayam bakar bumbu kecap dengan nasi',
    price: 45000,
    category: 'Makanan',
    available: true,
    image_url: '',
    imageUrl: '',
  },
  {
    id: 'm4',
    name: 'Sate Ayam',
    description: '10 tusuk sate ayam dengan bumbu kacang',
    price: 40000,
    category: 'Makanan',
    available: true,
    image_url: '',
    imageUrl: '',
  },
  {
    id: 'm5',
    name: 'Es Teh Manis',
    description: 'Teh manis dingin',
    price: 10000,
    category: 'Minuman',
    available: true,
    image_url: '',
    imageUrl: '',
  },
];

export function getMenuItemById(id: string): MenuItem | undefined {
  const item = MENU_DATA.find(item => item.id === id);
  if (item) {
    return { ...item, imageUrl: item.image_url };
  }
  return item;
}

export function updateMenuItemImage(id: string, imageUrl: string): boolean {
  const item = MENU_DATA.find(item => item.id === id);
  if (!item) return false;
  item.image_url = imageUrl;
  item.imageUrl = imageUrl;
  return true;
}

export function getMenuByCategory(category: string): MenuItem[] {
  return MENU_DATA.filter(item => item.category === category);
}

export async function fetchMenuItems(restaurantId: string): Promise<MenuItem[]> {
  const { data, error } = await supabase
    .from('menu_items')
    .select('*')
    .eq('restaurant_id', restaurantId);

  if (error || !data || data.length === 0) {
    return MENU_DATA;
  }

  return data.map((item: any) => ({
    ...item,
    image_url: item.image_url || '',
    imageUrl: item.image_url || '',
  }));
}

export async function updateMenuItem(id: string, updates: Partial<MenuItem>): Promise<void> {
  const { error } = await supabase
    .from('menu_items')
    .update(updates)
    .eq('id', id);

  if (error) {
    // Fallback for memory store
    const item = MENU_DATA.find(i => i.id === id);
    if (item) {
      Object.assign(item, updates);
    }
  }
}
