'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { MenuItem } from '@/lib/menu';
import { CartState, EMPTY_CART, addToCart, removeFromCart, calculateCartTotal, formatPrice } from '@/lib/cart';
import { OrderStore, PaymentMethod } from '@/lib/orderStore';
import { getMenuImage } from '@/lib/menuImages';
import { Minus, Plus, Trash2, ShoppingCart, CreditCard, DollarSign } from 'lucide-react';

export default function TablePage({ params }: { params: { id: string } }) {
  const tableId = params.id;
  const [orderStore, setOrderStore] = useState<OrderStore | null>(null);
  const [cart, setCart] = useState<CartState>(EMPTY_CART);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cashier');
  const [orderPlaced, setOrderPlaced] = useState<boolean>(false);
  const [restaurantId, setRestaurantId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tableNumber, setTableNumber] = useState<number | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: rest, error: restError } = await supabase
          .from('restaurants')
          .select('id')
          .single();
        if (restError) throw restError;

        setRestaurantId(rest.id);
        setOrderStore(new OrderStore(rest.id));

        const { data: tableData } = await supabase
          .from('tables')
          .select('table_number')
          .eq('id', tableId)
          .single();
        if (tableData) setTableNumber(tableData.table_number);

        const { data: menuData, error: menuError } = await supabase
          .from('menu_items')
          .select('*')
          .eq('restaurant_id', rest.id)
          .eq('available', true);
        if (menuError) throw menuError;

        const items = (menuData || []).map((item: any) => ({
          ...item,
          image_url: item.image_url || '',
          imageUrl: item.image_url || '',
        })) as MenuItem[];

        setMenuItems(items);
        const cats = [...new Set(items.map((m) => m.category))];
        setCategories(cats);
        if (cats.length > 0) setSelectedCategory(cats[0]);
      } catch (err) {
        console.error(err);
        setError('Unable to load menu');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [tableId]);

  const itemsInCategory = selectedCategory
    ? menuItems.filter((m) => m.category === selectedCategory)
    : menuItems;

  const handleAddToCart = (menuItemId: string) => {
    const item = menuItems.find((m) => m.id === menuItemId);
    if (item) {
      setCart(addToCart(cart, { menuItemId, name: item.name, price: item.price }));
    }
  };

  const handleRemoveFromCart = (menuItemId: string) => {
    setCart(removeFromCart(cart, menuItemId));
  };

  const handlePlaceOrder = async () => {
    if (cart.items.length === 0 || !orderStore) {
      alert('Add items to your order');
      return;
    }

    setOrderPlaced(true);
    try {
      const order = await orderStore.createOrder({
        tableId,
        items: cart.items.map((item) => ({ menuItemId: item.menuItemId, quantity: item.quantity })),
        paymentMethod,
      });

      setCart(EMPTY_CART);
      alert(`Order placed\nID: ${order.id}\nTotal: ${formatPrice(order.total)}`);
    } catch (error) {
      alert('Error placing order');
      console.error(error);
    } finally {
      setOrderPlaced(false);
    }
  };

  const total = calculateCartTotal(cart);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <div className="mb-4 w-8 h-8 border-2 border-[#d4af37] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-[#b0b0b0] text-sm">Loading menu...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-red-400 mb-4 text-sm">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-[#d4af37] text-[#0a0a0a] rounded font-semibold hover:bg-[#e6c547] transition text-sm"
          >
            Refresh
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-gradient-to-b from-[#1a1a1a] to-[#0a0a0a] border-b border-[#333333] px-6 py-6 shadow-lg">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-serif font-bold text-[#f5f5f5] flex items-center gap-3">
              <ShoppingCart className="w-8 h-8 text-[#d4af37]" />
              Table {tableNumber}
            </h1>
            <p className="text-sm text-[#b0b0b0] mt-1">Browse menu and place your order</p>
          </div>
          <a href="/" className="text-sm text-[#b0b0b0] hover:text-[#d4af37] transition">
            ← Back
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-4 gap-8 pb-8">
        {/* Menu */}
        <div className="lg:col-span-3">
          {/* Categories */}
          <div className="mb-10 flex gap-2 overflow-x-auto pb-3 border-b border-[#333333]">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-5 py-2 rounded-lg text-sm font-semibold transition whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#d4af37] text-[#0a0a0a]'
                    : 'bg-[#1a1a1a] text-[#b0b0b0] border border-[#333333] hover:border-[#d4af37]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Items */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {itemsInCategory.map((item) => {
              const itemImage = getMenuImage(item.name, item.image_url);
              const cartItem = cart.items.find(i => i.menuItemId === item.id);
              return (
                <div
                  key={item.id}
                  className="group bg-gradient-to-br from-[#1a1a1a] to-[#0a0a0a] rounded-xl border border-[#333333] overflow-hidden hover:border-[#d4af37]/50 transition duration-300 hover:shadow-xl hover:shadow-[#d4af37]/10"
                >
                  {/* Image */}
                  <div className="h-40 bg-gradient-to-br from-[#2a2a2a] to-[#0a0a0a] relative overflow-hidden">
                    {itemImage ? (
                      <img src={itemImage} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-5xl opacity-20">🍽</div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-5">
                    <h3 className="font-serif font-bold text-base mb-1 group-hover:text-[#d4af37] transition">
                      {item.name}
                    </h3>
                    <p className="text-xs text-[#b0b0b0] mb-4 line-clamp-2">{item.description}</p>

                    {/* Footer */}
                    <div className="flex justify-between items-center pt-4 border-t border-[#333333]">
                      <span className="font-bold text-base text-[#d4af37]">{formatPrice(item.price)}</span>
                      
                      {cartItem ? (
                        <div className="flex items-center gap-2 bg-[#2a2a2a] rounded-lg p-1 border border-[#333333]">
                          <button
                            onClick={() => handleRemoveFromCart(item.id)}
                            className="p-1 hover:bg-[#333333] rounded transition"
                          >
                            <Minus className="w-3 h-3 text-[#b0b0b0]" />
                          </button>
                          <span className="px-2 text-xs font-bold text-[#d4af37] min-w-fit">{cartItem.quantity}</span>
                          <button
                            onClick={() => handleAddToCart(item.id)}
                            className="p-1 hover:bg-[#333333] rounded transition"
                          >
                            <Plus className="w-3 h-3 text-[#d4af37]" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleAddToCart(item.id)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#d4af37] text-[#0a0a0a] hover:bg-[#e6c547] transition"
                        >
                          Add
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cart Sidebar */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 bg-gradient-to-b from-[#1a1a1a] to-[#0a0a0a] rounded-xl border border-[#333333] p-5 shadow-lg">
            <h2 className="text-xl font-serif font-bold mb-5 flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-[#d4af37]" />
              Order
            </h2>

            {/* Items */}
            <div className="max-h-72 overflow-y-auto mb-5 space-y-2 border-b border-[#333333] pb-5">
              {cart.items.length === 0 ? (
                <p className="text-xs text-[#b0b0b0] text-center py-6">Empty</p>
              ) : (
                cart.items.map((item) => (
                  <div key={item.menuItemId} className="flex justify-between items-center gap-2 pb-2 border-b border-[#2a2a2a] text-xs">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{item.name}</p>
                      <p className="text-[#888]">{item.quantity}× {formatPrice(item.price)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#d4af37] font-bold min-w-fit">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                      <button
                        onClick={() => handleRemoveFromCart(item.menuItemId)}
                        className="text-[#f87171] hover:text-red-400 transition"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Summary */}
            <div className="mb-5 pb-5 border-b border-[#333333]">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-[#b0b0b0]">Subtotal</span>
                <span className="font-semibold">{formatPrice(total)}</span>
              </div>
              <div className="flex justify-between text-xs text-[#888]">
                <span>Items</span>
                <span>{cart.items.reduce((acc, i) => acc + i.quantity, 0)}</span>
              </div>
            </div>

            {/* Payment */}
            <div className="mb-5">
              <label className="block text-xs font-bold text-[#d4af37] mb-3 uppercase tracking-wide">Payment Method</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cashier')}
                  className={`p-3 rounded-lg border text-left transition flex flex-col justify-between h-20 ${
                    paymentMethod === 'cashier'
                      ? 'bg-[#d4af37]/10 border-[#d4af37] text-[#d4af37]'
                      : 'bg-[#2a2a2a] border-[#333333] text-[#b0b0b0] hover:border-[#666]'
                  }`}
                >
                  <DollarSign className="w-5 h-5 mb-1" />
                  <div>
                    <p className="text-xs font-bold">Pay Cashier</p>
                    <p className="text-[10px] text-[#888]">At counter</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('online')}
                  className={`p-3 rounded-lg border text-left transition flex flex-col justify-between h-20 ${
                    paymentMethod === 'online'
                      ? 'bg-[#d4af37]/10 border-[#d4af37] text-[#d4af37]'
                      : 'bg-[#2a2a2a] border-[#333333] text-[#b0b0b0] hover:border-[#666]'
                  }`}
                >
                  <CreditCard className="w-5 h-5 mb-1" />
                  <div>
                    <p className="text-xs font-bold">Online Pay</p>
                    <p className="text-[10px] text-[#888]">QRIS / Card</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Button */}
            <button
              onClick={handlePlaceOrder}
              disabled={cart.items.length === 0 || orderPlaced}
              className={`w-full py-3 rounded-lg font-bold transition text-sm flex items-center justify-center gap-2 ${
                cart.items.length === 0 || orderPlaced
                  ? 'bg-[#333333] text-[#888] cursor-not-allowed'
                  : 'bg-gradient-to-r from-[#d4af37] to-[#e6c547] text-[#0a0a0a] hover:shadow-lg hover:shadow-[#d4af37]/30'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              {orderPlaced ? 'Placing...' : `Place Order — ${formatPrice(total)}`}
            </button>

            <p className="text-xs text-[#888] text-center mt-3">
              Your order will be sent to the kitchen instantly
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
