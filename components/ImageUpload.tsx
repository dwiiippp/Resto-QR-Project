'use client';

import { useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { validateImageFile, IMAGE_BUCKET, buildImagePath } from '@/lib/storage';

interface ImageUploadProps {
  restaurantId: string;
  folder?: string;
  onUpload: (url: string) => void;
  currentUrl?: string;
}

export function ImageUpload({ restaurantId, folder = 'menu', onUpload, currentUrl }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(currentUrl || '');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');

    const validation = validateImageFile(file);
    if (validation) {
      setError(validation);
      return;
    }

    setUploading(true);

    try {
      const path = buildImagePath(`${restaurantId}/${folder}`, file.name);
      const { error: uploadError } = await supabase.storage
        .from(IMAGE_BUCKET)
        .upload(path, file, { cacheControl: '3600', upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);
      const publicUrl = data.publicUrl;

      setPreview(publicUrl);
      onUpload(publicUrl);
    } catch (err) {
      setError('Upload failed');
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div
        onClick={() => inputRef.current?.click()}
        className="w-20 h-20 rounded border border-[#333333] overflow-hidden bg-[#2a2a2a] cursor-pointer hover:border-[#d4af37] transition group relative"
      >
        {preview ? (
          <>
            <img src={preview} alt="Preview" className="w-full h-full object-cover" />
            {uploading && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <div className="w-5 h-5 border-2 border-[#d4af37] border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#888] text-xs group-hover:text-[#d4af37] transition">
            {uploading ? '...' : '+ Add'}
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={handleFileChange}
        className="hidden"
      />

      {error && <p className="text-xs text-[#f87171]">{error}</p>}
    </div>
  );
}
