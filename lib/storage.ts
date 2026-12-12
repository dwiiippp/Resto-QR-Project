export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
export const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
export const IMAGE_BUCKET = 'restaurant-images';

export function validateImageFile(file: Pick<File, 'type' | 'size'>): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'File must be an image (png, jpeg, webp, gif)';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image is too large (max 5MB)';
  }
  return null;
}

export function buildImagePath(restaurantId: string, fileName: string): string {
  const ext = fileName.includes('.') ? fileName.split('.').pop() : 'png';
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${restaurantId}/${unique}.${ext}`;
}
