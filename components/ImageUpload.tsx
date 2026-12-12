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
    <div className="space-y-3">
      {preview && (
        <div className="relative w-40 h-40 rounded-lg overflow-hidden border border-[#333333]">
          <img src={preview} alt="Preview" className="w-full h-full object-cover" />
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={handleFileChange}
        className="hidden"
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="px-4 py-2 bg-[#2a2a2a] border border-[#333333] rounded-md text-[#f5f5f5] hover:bg-[#333333] disabled:opacity-50 transition"
      >
        {uploading ? 'Uploading...' : preview ? 'Change Image' : 'Upload Image'}
      </button>

      {error && <p className="text-sm text-[#f87171]">{error}</p>}
      <p className="text-xs text-[#888]">PNG, JPG, WEBP, GIF. Max 5MB.</p>
    </div>
  );
}
