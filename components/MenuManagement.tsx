'use client';

import { useState, useEffect } from 'react';
import { fetchMenuItems, updateMenuItem, MenuItem } from '@/lib/menu';
import { formatPrice } from '@/lib/cart';
import { ImageUpload } from './ImageUpload';

interface MenuManagementProps {
  restaurantId: string;
}

export function MenuManagement({ restaurantId }: MenuManagementProps) {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadMenu = async () => {
      try {
        const data = await fetchMenuItems(restaurantId);
        setItems(data);
      } catch (err) {
        setError('Unable to load menu');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadMenu();
  }, [restaurantId]);

  const toggleAvailability = async (id: string, current: boolean) => {
    try {
      await updateMenuItem(id, { available: !current });
      setItems(items.map(item => (item.id === id ? { ...item, available: !current } : item)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleImageUpload = async (id: string, url: string) => {
    try {
      await updateMenuItem(id, { image_url: url });
      setItems(items.map(item => (item.id === id ? { ...item, image_url: url } : item)));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="w-6 h-6 border-2 border-[#d4af37] border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-[#b0b0b0]">Loading menu...</p>
      </div>
    );
  }

  if (error) {
    return <div className="text-center py-12 text-red-400 text-sm">{error}</div>;
  }

  if (items.length === 0) {
    return <div className="text-center py-12 text-[#b0b0b0] text-sm">No menu items</div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {items.map(item => (
        <div key={item.id} className="bg-[#1a1a1a] rounded border border-[#333333] p-4 flex gap-4">
          <div className="w-20 h-20 flex-shrink-0">
            <ImageUpload
              restaurantId={restaurantId}
              currentUrl={item.image_url}
              onUpload={url => handleImageUpload(item.id, url)}
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start gap-2 mb-1">
              <h3 className="font-semibold text-sm text-[#f5f5f5] truncate">{item.name}</h3>
              <span className="text-[#d4af37] font-semibold text-sm whitespace-nowrap">
                {formatPrice(item.price)}
              </span>
            </div>
            <p className="text-xs text-[#888] mb-3 line-clamp-2">{item.description}</p>
            <button
              onClick={() => toggleAvailability(item.id, item.available)}
              className={`px-2 py-1 rounded text-xs font-semibold transition ${
                item.available
                  ? 'bg-green-500/10 text-green-400 border border-green-500/20 hover:bg-green-500/20'
                  : 'bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20'
              }`}
            >
              {item.available ? 'Available' : 'Unavailable'}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
