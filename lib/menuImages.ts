// Shared image mapping for menu items by name
// Used by landing page and order page to show consistent food photography
export const MENU_IMAGE_MAP: Record<string, string> = {
  'Nasi Goreng Spesial': '/images/nasi-goreng.jpg',
  'Mie Goreng Jawa': '/images/mie-goreng.jpg',
  'Ayam Bakar Madu': '/images/ayam-bakar.jpg',
  'Sate Ayam': '/images/sate.jpg',
  'Gado-Gado': '/images/gado-gado.jpg',
  'Lumpia Semarang': '/images/lumpia.jpg',
  'Es Teh Manis': '/images/es-teh.jpg',
  'Es Jeruk': '/images/kopi.jpg',
  'Kopi Tubruk': '/images/kopi.jpg',
  'Pisang Goreng': '/images/pisang.jpg',
};

export function getMenuImage(name: string, imageUrl?: string | null): string {
  if (imageUrl) return imageUrl;
  return MENU_IMAGE_MAP[name] || '';
}
