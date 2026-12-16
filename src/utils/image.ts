export interface PreparedMealPhoto {
  analysisDataUrl: string;
  thumbnailDataUrl: string;
  mimeType: string;
}

const MAX_RAW_FILE_BYTES = 25 * 1024 * 1024;
const MAX_ANALYSIS_EDGE = 1024;
const MAX_THUMBNAIL_EDGE = 240;
const MAX_ANALYSIS_DATAURL_CHARS = 950_000;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:')) {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unsupported or corrupted image format. Please use JPEG, PNG, or WebP.'));
    img.src = src;
  });
}

function renderResizedJpeg(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxEdge: number,
  quality: number
): string {
  const scale = Math.min(1, maxEdge / Math.max(srcWidth, srcHeight, 1));
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas unavailable for image optimization.');
  }
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function prepareMealPhoto(file: File): Promise<PreparedMealPhoto> {
  const looksLikeImage =
    file.type.startsWith('image/') ||
    /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(file.name);
  if (!looksLikeImage) {
    throw new Error('Please choose a valid image file (JPEG, PNG, or WebP).');
  }

  if (file.size <= 0) {
    throw new Error('The selected photo file is empty.');
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Selected photo is too large (over 25 MB). Please choose a smaller photo.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);

  try {
    const img = await loadImageElement(rawDataUrl);
    const width = img.naturalWidth || img.width || 1024;
    const height = img.naturalHeight || img.height || 1024;

    let analysisDataUrl = renderResizedJpeg(img, width, height, MAX_ANALYSIS_EDGE, 0.82);
    if (analysisDataUrl.length > MAX_ANALYSIS_DATAURL_CHARS) {
      analysisDataUrl = renderResizedJpeg(img, width, height, 800, 0.72);
    }
    if (analysisDataUrl.length > MAX_ANALYSIS_DATAURL_CHARS) {
      analysisDataUrl = renderResizedJpeg(img, width, height, 640, 0.62);
    }

    const thumbnailDataUrl = renderResizedJpeg(img, width, height, MAX_THUMBNAIL_EDGE, 0.65);

    return {
      analysisDataUrl,
      thumbnailDataUrl,
      mimeType: 'image/jpeg'
    };
  } catch (err) {
    // Allow tiny native images directly if browser canvas refuses decode, otherwise surface clean error
    if (rawDataUrl.length <= MAX_ANALYSIS_DATAURL_CHARS && file.type.startsWith('image/')) {
      return {
        analysisDataUrl: rawDataUrl,
        thumbnailDataUrl: '',
        mimeType: file.type || 'image/jpeg'
      };
    }
    throw err instanceof Error
      ? err
      : new Error('Unable to process this image. Please try another JPEG or PNG photo.');
  }
}
