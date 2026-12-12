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
        setError('Gagal memuat menu');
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
      alert('Gagal memperbarui status');
    }
  };

  const handleImageUpload = async (id: string, url: string) => {
    try {
      await updateMenuItem(id, { image_url: url });
      setItems(items.map(item => (item.id === id ? { ...item, image_url: url } : item)));
    } catch (err) {
      alert('Gagal menyimpan gambar');
    }
  };

  if (loading) return <div className="text-center p-8">Memuat menu...</div>;
  if (error) return <div className="text-center p-8 text-red-400">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map(item => (
          <div key={item.id} className="bg-[#1a1a1a] rounded-lg border border-[#333333] p-4 flex gap-4">
            <div className="w-24 h-24 flex-shrink-0">
              <ImageUpload
                restaurantId={restaurantId}
                currentUrl={item.image_url}
                onUpload={url => handleImageUpload(item.id, url)}
              />
            </div>
            <div className="flex-1">
              <div className="flex justify-between items-start">
                <h3 className="font-bold text-lg text-[#f5f5f5]">{item.name}</h3>
                <span className="text-[#d4af37] font-semibold">{formatPrice(item.price)}</span>
              </div>
              <p className="text-sm text-[#888] mb-3 line-clamp-2">{item.description}</p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleAvailability(item.id, item.available)}
                  className={`px-3 py-1 rounded text-xs font-bold transition ${
                    item.available ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'
                  }`}
                >
                  {item.available ? 'Tersedia' : 'Habis'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
