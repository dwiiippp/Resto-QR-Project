export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  available: boolean;
  image_url: string;
  imageUrl?: string;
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
  },
  {
    id: 'm2',
    name: 'Mie Goreng',
    description: 'Mie goreng dengan sayuran dan telur',
    price: 30000,
    category: 'Makanan',
    available: true,
    image_url: '',
  },
  {
    id: 'm3',
    name: 'Ayam Bakar',
    description: 'Ayam bakar bumbu kecap dengan nasi',
    price: 45000,
    category: 'Makanan',
    available: true,
    image_url: '',
  },
  {
    id: 'm4',
    name: 'Sate Ayam',
    description: '10 tusuk sate ayam dengan bumbu kacang',
    price: 40000,
    category: 'Makanan',
    available: true,
    image_url: '',
  },
  {
    id: 'm5',
    name: 'Es Teh Manis',
    description: 'Teh manis dingin',
    price: 8000,
    category: 'Minuman',
    available: true,
    image_url: '',
  },
  {
    id: 'm6',
    name: 'Es Jeruk',
    description: 'Jeruk segar dengan es',
    price: 12000,
    category: 'Minuman',
    available: true,
    image_url: '',
  },
  {
    id: 'm7',
    name: 'Air Mineral',
    description: 'Air mineral 600ml',
    price: 6000,
    category: 'Minuman',
    available: true,
    image_url: '',
  },
  {
    id: 'm8',
    name: 'Pisang Goreng',
    description: 'Pisang goreng dengan topping keju',
    price: 20000,
    category: 'Camilan',
    available: true,
    image_url: '',
  },
];

export function getMenuByCategory(): Record<string, MenuItem[]> {
  return MENU_DATA.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, MenuItem[]>);
}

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
  (item as MenuItem).imageUrl = imageUrl;
  return true;
}
