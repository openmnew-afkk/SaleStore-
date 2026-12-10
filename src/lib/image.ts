export interface CompressedImage {
  base64: string;
  mimeType: 'image/webp' | 'image/jpeg';
  previewUrl: string;
  sizeKb: number;
}

const MAX_WIDTH = 1280;
const MAX_HEIGHT = 1280;
const QUALITY = 0.82;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Не удалось прочитать изображение'));
    img.src = src;
  });
}

export async function compressImageToBase64(
  file: File
): Promise<CompressedImage> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    if (width > MAX_WIDTH || height > MAX_HEIGHT) {
      const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas не поддерживается в браузере');
    }

    ctx.drawImage(img, 0, 0, width, height);

    let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';
    let dataUrl = canvas.toDataURL('image/webp', QUALITY);

    if (!dataUrl.startsWith('data:image/webp')) {
      mimeType = 'image/jpeg';
      dataUrl = canvas.toDataURL('image/jpeg', QUALITY);
    }

    const base64 = dataUrl.split(',')[1] || '';
    const sizeKb = Math.round((base64.length * 3) / 4 / 1024);

    return {
      base64,
      mimeType,
      previewUrl: dataUrl,
      sizeKb,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
