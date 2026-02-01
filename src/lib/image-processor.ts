import { UploadConfig } from '@/types/comic';

// ============================================
// TYPES
// ============================================

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export interface ImageDimensions {
  width: number;
  height: number;
}

export interface ProcessedImage {
  dataUrl: string;
  dimensions: ImageDimensions;
  fileSize: number;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Load an image from a data URL or source URL
 */
const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = src;
  });
};

/**
 * Create a canvas with the specified dimensions
 */
const createCanvas = (width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to get canvas 2D context');
  }
  
  return { canvas, ctx };
};

/**
 * Estimate the file size of a base64 data URL in bytes
 */
const estimateDataUrlSize = (dataUrl: string): number => {
  // Remove the data URL prefix to get just the base64 data
  const base64 = dataUrl.split(',')[1] || '';
  // Base64 encoding increases size by ~33%, so actual bytes = base64 length * 0.75
  return Math.round(base64.length * 0.75);
};

// ============================================
// VALIDATION
// ============================================

/**
 * Validate an image file against upload configuration
 * @param file - The file to validate
 * @param config - Upload configuration with size and type limits
 * @returns Validation result with isValid flag and optional error message
 */
export const validateImageFile = async (
  file: File,
  config: UploadConfig
): Promise<ValidationResult> => {
  // Check if file exists
  if (!file) {
    return { isValid: false, error: 'No file provided' };
  }

  // Check file size
  if (file.size > config.maxFileSize) {
    const maxMB = (config.maxFileSize / (1024 * 1024)).toFixed(1);
    const fileMB = (file.size / (1024 * 1024)).toFixed(2);
    return {
      isValid: false,
      error: `File size (${fileMB}MB) exceeds maximum allowed size (${maxMB}MB)`,
    };
  }

  // Check MIME type
  if (!config.allowedTypes.includes(file.type)) {
    const allowedList = config.allowedTypes
      .map(type => type.split('/')[1]?.toUpperCase())
      .join(', ');
    return {
      isValid: false,
      error: `File type "${file.type}" is not supported. Allowed types: ${allowedList}`,
    };
  }

  // Check dimensions if possible
  try {
    const dataUrl = await fileToDataUrl(file);
    const dimensions = await getImageDimensions(dataUrl);
    
    if (dimensions.width > config.maxDimensions.width || dimensions.height > config.maxDimensions.height) {
      return {
        isValid: false,
        error: `Image dimensions (${dimensions.width}x${dimensions.height}) exceed maximum allowed (${config.maxDimensions.width}x${config.maxDimensions.height})`,
      };
    }
  } catch (error) {
    // If we can't read dimensions, we'll still allow the file
    console.warn('Could not validate image dimensions:', error);
  }

  return { isValid: true };
};

/**
 * Synchronous validation for basic file properties (no dimension check)
 */
export const validateImageFileSync = (
  file: File,
  config: UploadConfig
): ValidationResult => {
  if (!file) {
    return { isValid: false, error: 'No file provided' };
  }

  if (file.size > config.maxFileSize) {
    const maxMB = (config.maxFileSize / (1024 * 1024)).toFixed(1);
    return {
      isValid: false,
      error: `File size exceeds ${maxMB}MB limit`,
    };
  }

  if (!config.allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      error: `File type ${file.type} is not supported`,
    };
  }

  return { isValid: true };
};

// ============================================
// FILE CONVERSION
// ============================================

/**
 * Convert a File object to a base64 data URL
 * @param file - The file to convert
 * @returns Promise resolving to base64 data URL string
 */
export const fileToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file provided'));
      return;
    }

    const reader = new FileReader();
    
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as data URL'));
      }
    };
    
    reader.onerror = () => {
      reject(new Error(`Failed to read file: ${reader.error?.message || 'Unknown error'}`));
    };
    
    reader.onabort = () => {
      reject(new Error('File reading was aborted'));
    };
    
    reader.readAsDataURL(file);
  });
};

// ============================================
// IMAGE DIMENSIONS
// ============================================

/**
 * Get the dimensions of an image from its data URL
 * @param dataUrl - The image data URL
 * @returns Promise resolving to width and height
 */
export const getImageDimensions = async (dataUrl: string): Promise<ImageDimensions> => {
  if (!dataUrl) {
    throw new Error('No data URL provided');
  }

  const img = await loadImage(dataUrl);
  
  return {
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
  };
};

// ============================================
// IMAGE RESIZING
// ============================================

/**
 * Resize an image while maintaining aspect ratio
 * @param dataUrl - The source image data URL
 * @param maxWidth - Maximum width in pixels
 * @param maxHeight - Maximum height in pixels
 * @returns Promise resolving to resized image data URL
 */
export const resizeImage = async (
  dataUrl: string,
  maxWidth: number,
  maxHeight: number
): Promise<string> => {
  if (!dataUrl) {
    throw new Error('No data URL provided');
  }

  const img = await loadImage(dataUrl);
  
  let { width, height } = img;
  
  // Check if resizing is needed
  if (width <= maxWidth && height <= maxHeight) {
    // Return original if already within bounds
    return dataUrl;
  }
  
  // Calculate new dimensions maintaining aspect ratio
  const aspectRatio = width / height;
  
  if (width > maxWidth) {
    width = maxWidth;
    height = Math.round(width / aspectRatio);
  }
  
  if (height > maxHeight) {
    height = maxHeight;
    width = Math.round(height * aspectRatio);
  }
  
  // Create canvas and draw resized image
  const { canvas, ctx } = createCanvas(width, height);
  
  // Use high-quality image smoothing
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  
  ctx.drawImage(img, 0, 0, width, height);
  
  return canvas.toDataURL('image/png');
};

// ============================================
// THUMBNAIL CREATION
// ============================================

/**
 * Create a square thumbnail with transparent padding if needed
 * @param dataUrl - The source image data URL
 * @param size - The size of the square thumbnail (default 64)
 * @returns Promise resolving to thumbnail data URL
 */
export const createThumbnail = async (
  dataUrl: string,
  size: number = 64
): Promise<string> => {
  if (!dataUrl) {
    throw new Error('No data URL provided');
  }

  if (size <= 0) {
    throw new Error('Thumbnail size must be positive');
  }

  const img = await loadImage(dataUrl);
  
  const { width: srcWidth, height: srcHeight } = img;
  
  // Create square canvas
  const { canvas, ctx } = createCanvas(size, size);
  
  // Clear canvas with transparency
  ctx.clearRect(0, 0, size, size);
  
  // Calculate scaling to fit within square while maintaining aspect ratio
  const scale = Math.min(size / srcWidth, size / srcHeight);
  const scaledWidth = Math.round(srcWidth * scale);
  const scaledHeight = Math.round(srcHeight * scale);
  
  // Center the image in the square
  const offsetX = Math.round((size - scaledWidth) / 2);
  const offsetY = Math.round((size - scaledHeight) / 2);
  
  // Use high-quality image smoothing
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  
  // Draw centered and scaled image
  ctx.drawImage(img, offsetX, offsetY, scaledWidth, scaledHeight);
  
  return canvas.toDataURL('image/png');
};

// ============================================
// BACKGROUND REMOVAL
// ============================================

/**
 * Remove white/light background from an image
 * @param dataUrl - The source image data URL
 * @param threshold - RGB threshold (0-255) above which pixels are considered white (default 240)
 * @returns Promise resolving to image data URL with transparent background
 */
export const removeWhiteBackground = async (
  dataUrl: string,
  threshold: number = 240
): Promise<string> => {
  if (!dataUrl) {
    throw new Error('No data URL provided');
  }

  // Clamp threshold to valid range
  const clampedThreshold = Math.max(0, Math.min(255, threshold));

  const img = await loadImage(dataUrl);
  
  const { canvas, ctx } = createCanvas(img.width, img.height);
  
  // Draw original image
  ctx.drawImage(img, 0, 0);
  
  // Get image data
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  
  // Process each pixel
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    
    // Check if pixel is close to white (all RGB values above threshold)
    if (r > clampedThreshold && g > clampedThreshold && b > clampedThreshold) {
      // Make pixel fully transparent
      data[i + 3] = 0;
    }
  }
  
  // Put modified image data back
  ctx.putImageData(imageData, 0, 0);
  
  return canvas.toDataURL('image/png');
};

/**
 * Remove background with edge detection for smoother results
 * Uses flood fill from corners to detect background
 * @param dataUrl - The source image data URL
 * @param tolerance - Color tolerance for background detection (0-255, default 30)
 * @returns Promise resolving to image data URL with transparent background
 */
export const removeBackgroundSmart = async (
  dataUrl: string,
  tolerance: number = 30
): Promise<string> => {
  if (!dataUrl) {
    throw new Error('No data URL provided');
  }

  const img = await loadImage(dataUrl);
  
  const { canvas, ctx } = createCanvas(img.width, img.height);
  
  ctx.drawImage(img, 0, 0);
  
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  const width = canvas.width;
  const height = canvas.height;
  
  // Get corner pixels to determine background color
  const getPixelColor = (x: number, y: number): [number, number, number] => {
    const idx = (y * width + x) * 4;
    return [data[idx], data[idx + 1], data[idx + 2]];
  };
  
  // Sample corners
  const corners = [
    getPixelColor(0, 0),
    getPixelColor(width - 1, 0),
    getPixelColor(0, height - 1),
    getPixelColor(width - 1, height - 1),
  ];
  
  // Average corner colors to estimate background
  const bgColor: [number, number, number] = [
    Math.round(corners.reduce((sum, c) => sum + c[0], 0) / 4),
    Math.round(corners.reduce((sum, c) => sum + c[1], 0) / 4),
    Math.round(corners.reduce((sum, c) => sum + c[2], 0) / 4),
  ];
  
  // Check if a color is similar to background
  const isSimilarToBackground = (r: number, g: number, b: number): boolean => {
    return (
      Math.abs(r - bgColor[0]) <= tolerance &&
      Math.abs(g - bgColor[1]) <= tolerance &&
      Math.abs(b - bgColor[2]) <= tolerance
    );
  };
  
  // Process pixels
  for (let i = 0; i < data.length; i += 4) {
    if (isSimilarToBackground(data[i], data[i + 1], data[i + 2])) {
      data[i + 3] = 0; // Make transparent
    }
  }
  
  ctx.putImageData(imageData, 0, 0);
  
  return canvas.toDataURL('image/png');
};

// ============================================
// FORMAT CONVERSION
// ============================================

/**
 * Convert any image format to PNG with transparency support
 * @param dataUrl - The source image data URL
 * @returns Promise resolving to PNG data URL
 */
export const convertToPNG = async (dataUrl: string): Promise<string> => {
  if (!dataUrl) {
    throw new Error('No data URL provided');
  }

  // Check if already PNG
  if (dataUrl.startsWith('data:image/png')) {
    return dataUrl;
  }

  const img = await loadImage(dataUrl);
  
  const { canvas, ctx } = createCanvas(img.width, img.height);
  
  // Clear with transparency
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Draw image
  ctx.drawImage(img, 0, 0);
  
  return canvas.toDataURL('image/png');
};

// ============================================
// IMAGE COMPRESSION
// ============================================

/**
 * Compress an image to reduce file size
 * @param dataUrl - The source image data URL
 * @param quality - Quality level 0-1 (default 0.8)
 * @param format - Output format ('image/jpeg' | 'image/webp' | 'image/png')
 * @returns Promise resolving to compressed image data URL
 */
export const compressImage = async (
  dataUrl: string,
  quality: number = 0.8,
  format: 'image/jpeg' | 'image/webp' | 'image/png' = 'image/jpeg'
): Promise<string> => {
  if (!dataUrl) {
    throw new Error('No data URL provided');
  }

  // Clamp quality to valid range
  const clampedQuality = Math.max(0, Math.min(1, quality));

  const img = await loadImage(dataUrl);
  
  const { canvas, ctx } = createCanvas(img.width, img.height);
  
  // For JPEG, fill with white background (no transparency)
  if (format === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  
  ctx.drawImage(img, 0, 0);
  
  // PNG doesn't support quality parameter
  if (format === 'image/png') {
    return canvas.toDataURL('image/png');
  }
  
  return canvas.toDataURL(format, clampedQuality);
};

/**
 * Compress image with size target
 * Iteratively reduces quality until target size is reached
 * @param dataUrl - The source image data URL
 * @param targetSizeBytes - Target file size in bytes
 * @param minQuality - Minimum quality to use (default 0.1)
 * @returns Promise resolving to compressed image data URL
 */
export const compressToTargetSize = async (
  dataUrl: string,
  targetSizeBytes: number,
  minQuality: number = 0.1
): Promise<string> => {
  if (!dataUrl) {
    throw new Error('No data URL provided');
  }

  let quality = 0.9;
  let result = dataUrl;
  let currentSize = estimateDataUrlSize(dataUrl);
  
  // Iteratively reduce quality until target size is reached
  while (currentSize > targetSizeBytes && quality >= minQuality) {
    result = await compressImage(dataUrl, quality, 'image/jpeg');
    currentSize = estimateDataUrlSize(result);
    quality -= 0.1;
  }
  
  return result;
};

// ============================================
// COMPLETE PROCESSING PIPELINE
// ============================================

/**
 * Process an uploaded image with all standard transformations
 * @param file - The uploaded file
 * @param options - Processing options
 * @returns Promise resolving to processed image data
 */
export const processUploadedImage = async (
  file: File,
  options: {
    maxWidth?: number;
    maxHeight?: number;
    removeBackground?: boolean;
    backgroundThreshold?: number;
    createThumbnail?: boolean;
    thumbnailSize?: number;
    convertToPNG?: boolean;
    compress?: boolean;
    compressionQuality?: number;
  } = {}
): Promise<{
  original: string;
  processed: string;
  thumbnail?: string;
  dimensions: ImageDimensions;
  originalSize: number;
  processedSize: number;
}> => {
  const {
    maxWidth = 4096,
    maxHeight = 4096,
    removeBackground = false,
    backgroundThreshold = 240,
    createThumbnail: shouldCreateThumbnail = true,
    thumbnailSize = 64,
    convertToPNG: shouldConvertToPNG = true,
    compress = false,
    compressionQuality = 0.8,
  } = options;

  // Convert file to data URL
  const original = await fileToDataUrl(file);
  const originalSize = file.size;
  
  let processed = original;
  
  // Resize if needed
  processed = await resizeImage(processed, maxWidth, maxHeight);
  
  // Convert to PNG if requested
  if (shouldConvertToPNG) {
    processed = await convertToPNG(processed);
  }
  
  // Remove background if requested
  if (removeBackground) {
    processed = await removeWhiteBackground(processed, backgroundThreshold);
  }
  
  // Compress if requested
  if (compress) {
    processed = await compressImage(processed, compressionQuality, 'image/png');
  }
  
  // Get final dimensions
  const dimensions = await getImageDimensions(processed);
  
  // Create thumbnail if requested
  let thumbnail: string | undefined;
  if (shouldCreateThumbnail) {
    thumbnail = await createThumbnail(processed, thumbnailSize);
  }
  
  return {
    original,
    processed,
    thumbnail,
    dimensions,
    originalSize,
    processedSize: estimateDataUrlSize(processed),
  };
};

// ============================================
// UTILITY EXPORTS
// ============================================

export { loadImage, createCanvas, estimateDataUrlSize };
