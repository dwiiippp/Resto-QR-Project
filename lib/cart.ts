export interface CartItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface CartState {
  items: CartItem[];
}

export const EMPTY_CART: CartState = { items: [] };

export function addToCart(cart: CartState, item: Omit<CartItem, 'quantity'>): CartState {
  const existing = cart.items.find(i => i.menuItemId === item.menuItemId);

  if (existing) {
    return {
      items: cart.items.map(i =>
        i.menuItemId === item.menuItemId ? { ...i, quantity: i.quantity + 1 } : i
      ),
    };
  }

  return {
    items: [...cart.items, { ...item, quantity: 1 }],
  };
}

export function removeFromCart(cart: CartState, menuItemId: string): CartState {
  return {
    items: cart.items
      .map(i =>
        i.menuItemId === menuItemId
          ? { ...i, quantity: i.quantity - 1 }
          : i
      )
      .filter(i => i.quantity > 0),
  };
}

export function calculateCartTotal(cart: CartState): number {
  return cart.items.reduce((total, item) => total + item.price * item.quantity, 0);
}

export function formatPrice(value: number): string {
  // Prices stored as cents in database (e.g., 4500000 = Rp 45,000)
  const rupiah = Math.round(value / 100);
  return `Rp ${rupiah.toLocaleString('id-ID')}`;
}

export function renderCart(cart: CartState): string {
  if (cart.items.length === 0) {
    return 'Keranjang kosong';
  }
  return cart.items
    .map(item => `${item.name} x${item.quantity} - ${formatPrice(item.price * item.quantity)}`)
    .join('\n');
}
