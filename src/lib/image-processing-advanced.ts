/**
 * Advanced Image Processing Utilities
 * Includes color extraction, duplicate detection, smart cropping, and effects
 */

// ============================================
// TYPES
// ============================================

export interface ColorInfo {
  hex: string;
  rgb: { r: number; g: number; b: number };
  name: string;
  percentage: number;
}

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  similarity: number;
  matchingId?: string;
  matchingName?: string;
}

export interface CropSuggestion {
  x: number;
  y: number;
  width: number;
  height: number;
  confidence: number;
}

export interface ImageEffects {
  hue: number;           // -180 to 180
  saturation: number;    // -100 to 100
  brightness: number;    // -100 to 100
  contrast: number;      // -100 to 100
  dropShadow: {
    enabled: boolean;
    offsetX: number;
    offsetY: number;
    blur: number;
    color: string;
  };
  outline: {
    enabled: boolean;
    width: number;
    color: string;
  };
  flipHorizontal: boolean;
  flipVertical: boolean;
}

export const DEFAULT_EFFECTS: ImageEffects = {
  hue: 0,
  saturation: 0,
  brightness: 0,
  contrast: 0,
  dropShadow: {
    enabled: false,
    offsetX: 4,
    offsetY: 4,
    blur: 8,
    color: 'rgba(0,0,0,0.5)',
  },
  outline: {
    enabled: false,
    width: 2,
    color: '#000000',
  },
  flipHorizontal: false,
  flipVertical: false,
};

// ============================================
// COLOR EXTRACTION
// ============================================

/**
 * Extract dominant colors from an image
 */
export const extractDominantColors = async (
  dataUrl: string,
  numColors: number = 5
): Promise<ColorInfo[]> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        // Scale down for faster processing
        const maxSize = 50;
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        // Color quantization using simple binning
        const colorMap = new Map<string, number>();
        
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          
          // Skip transparent pixels
          if (a < 128) continue;
          
          // Quantize to reduce colors (round to nearest 16)
          const qr = Math.round(r / 32) * 32;
          const qg = Math.round(g / 32) * 32;
          const qb = Math.round(b / 32) * 32;
          
          const key = `${qr},${qg},${qb}`;
          colorMap.set(key, (colorMap.get(key) || 0) + 1);
        }
        
        // Sort by frequency
        const sortedColors = Array.from(colorMap.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, numColors);
        
        const totalPixels = data.length / 4;
        
        const colors: ColorInfo[] = sortedColors.map(([key, count]) => {
          const [r, g, b] = key.split(',').map(Number);
          return {
            hex: rgbToHex(r, g, b),
            rgb: { r, g, b },
            name: getColorName(r, g, b),
            percentage: Math.round((count / totalPixels) * 100),
          };
        });
        
        resolve(colors);
      } catch (error) {
        reject(error);
      }
    };
    
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = dataUrl;
  });
};

/**
 * Generate auto-tags from image colors
 */
export const generateColorTags = (colors: ColorInfo[]): string[] => {
  const tags: string[] = [];
  
  for (const color of colors) {
    if (color.percentage >= 10) {
      tags.push(color.name.toLowerCase());
    }
  }
  
  // Add general color tone tags
  const avgBrightness = colors.reduce((sum, c) => {
    return sum + (c.rgb.r + c.rgb.g + c.rgb.b) / 3;
  }, 0) / colors.length;
  
  if (avgBrightness > 200) tags.push('bright');
  else if (avgBrightness < 80) tags.push('dark');
  
  return [...new Set(tags)]; // Remove duplicates
};

// ============================================
// DUPLICATE DETECTION
// ============================================

/**
 * Generate perceptual hash for an image (pHash-like)
 */
export const generateImageHash = async (dataUrl: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        // Resize to 8x8 grayscale
        canvas.width = 8;
        canvas.height = 8;
        ctx.drawImage(img, 0, 0, 8, 8);
        
        const imageData = ctx.getImageData(0, 0, 8, 8);
        const data = imageData.data;
        
        // Convert to grayscale values
        const grayValues: number[] = [];
        for (let i = 0; i < data.length; i += 4) {
          const gray = Math.round(data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114);
          grayValues.push(gray);
        }
        
        // Calculate average
        const avg = grayValues.reduce((a, b) => a + b, 0) / grayValues.length;
        
        // Generate hash (each bit is 1 if pixel is above average)
        let hash = '';
        for (const value of grayValues) {
          hash += value > avg ? '1' : '0';
        }
        
        // Convert binary to hex for shorter representation
        const hexHash = parseInt(hash, 2).toString(16).padStart(16, '0');
        
        resolve(hexHash);
      } catch (error) {
        reject(error);
      }
    };
    
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = dataUrl;
  });
};

/**
 * Calculate similarity between two image hashes (0-1)
 */
export const calculateHashSimilarity = (hash1: string, hash2: string): number => {
  if (hash1.length !== hash2.length) return 0;
  
  // Convert hex to binary
  const bin1 = parseInt(hash1, 16).toString(2).padStart(64, '0');
  const bin2 = parseInt(hash2, 16).toString(2).padStart(64, '0');
  
  // Count matching bits (Hamming distance)
  let matches = 0;
  for (let i = 0; i < bin1.length; i++) {
    if (bin1[i] === bin2[i]) matches++;
  }
  
  return matches / bin1.length;
};

/**
 * Check for duplicates in existing sprites
 */
export const checkForDuplicates = async (
  newDataUrl: string,
  existingSprites: Array<{ id: string; name: string; dataUrl?: string; image?: string }>,
  threshold: number = 0.9
): Promise<DuplicateCheckResult> => {
  try {
    const newHash = await generateImageHash(newDataUrl);
    
    let bestMatch = { similarity: 0, id: '', name: '' };
    
    for (const sprite of existingSprites) {
      const spriteUrl = sprite.dataUrl || sprite.image;
      if (!spriteUrl) continue;
      
      try {
        const existingHash = await generateImageHash(spriteUrl);
        const similarity = calculateHashSimilarity(newHash, existingHash);
        
        if (similarity > bestMatch.similarity) {
          bestMatch = { similarity, id: sprite.id, name: sprite.name };
        }
      } catch {
        // Skip sprites that can't be hashed
        continue;
      }
    }
    
    return {
      isDuplicate: bestMatch.similarity >= threshold,
      similarity: bestMatch.similarity,
      matchingId: bestMatch.similarity >= threshold ? bestMatch.id : undefined,
      matchingName: bestMatch.similarity >= threshold ? bestMatch.name : undefined,
    };
  } catch (error) {
    console.error('Duplicate check failed:', error);
    return { isDuplicate: false, similarity: 0 };
  }
};

// ============================================
// SMART CROPPING
// ============================================

/**
 * Detect content bounds and suggest crop
 */
export const suggestSmartCrop = async (dataUrl: string): Promise<CropSuggestion> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        // Find bounding box of non-transparent pixels
        let minX = canvas.width;
        let minY = canvas.height;
        let maxX = 0;
        let maxY = 0;
        let contentPixels = 0;
        
        for (let y = 0; y < canvas.height; y++) {
          for (let x = 0; x < canvas.width; x++) {
            const idx = (y * canvas.width + x) * 4;
            const alpha = data[idx + 3];
            
            if (alpha > 20) { // Consider semi-transparent as content
              contentPixels++;
              minX = Math.min(minX, x);
              minY = Math.min(minY, y);
              maxX = Math.max(maxX, x);
              maxY = Math.max(maxY, y);
            }
          }
        }
        
        // Add padding (5% of dimensions)
        const padding = Math.max(
          Math.round((maxX - minX) * 0.05),
          Math.round((maxY - minY) * 0.05),
          5
        );
        
        minX = Math.max(0, minX - padding);
        minY = Math.max(0, minY - padding);
        maxX = Math.min(canvas.width - 1, maxX + padding);
        maxY = Math.min(canvas.height - 1, maxY + padding);
        
        // Calculate confidence based on how much can be cropped
        const originalArea = canvas.width * canvas.height;
        const cropArea = (maxX - minX + 1) * (maxY - minY + 1);
        const savings = 1 - (cropArea / originalArea);
        const confidence = savings > 0.1 ? Math.min(savings * 2, 1) : 0;
        
        resolve({
          x: minX,
          y: minY,
          width: maxX - minX + 1,
          height: maxY - minY + 1,
          confidence,
        });
      } catch (error) {
        reject(error);
      }
    };
    
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = dataUrl;
  });
};

/**
 * Apply crop to image
 */
export const applyCrop = async (
  dataUrl: string,
  crop: CropSuggestion
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        canvas.width = crop.width;
        canvas.height = crop.height;
        
        ctx.drawImage(
          img,
          crop.x, crop.y, crop.width, crop.height,
          0, 0, crop.width, crop.height
        );
        
        resolve(canvas.toDataURL('image/png'));
      } catch (error) {
        reject(error);
      }
    };
    
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = dataUrl;
  });
};

// ============================================
// IMAGE EFFECTS
// ============================================

/**
 * Apply all effects to an image
 */
export const applyImageEffects = async (
  dataUrl: string,
  effects: ImageEffects
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        // Account for shadow in canvas size
        let extraWidth = 0;
        let extraHeight = 0;
        let offsetX = 0;
        let offsetY = 0;
        
        if (effects.dropShadow.enabled) {
          const shadowExtent = effects.dropShadow.blur * 2 + Math.abs(effects.dropShadow.offsetX) + Math.abs(effects.dropShadow.offsetY);
          extraWidth = shadowExtent * 2;
          extraHeight = shadowExtent * 2;
          offsetX = shadowExtent;
          offsetY = shadowExtent;
        }
        
        if (effects.outline.enabled) {
          extraWidth += effects.outline.width * 2;
          extraHeight += effects.outline.width * 2;
          offsetX += effects.outline.width;
          offsetY += effects.outline.width;
        }
        
        canvas.width = img.width + extraWidth;
        canvas.height = img.height + extraHeight;
        
        // Build CSS filter string
        const filters: string[] = [];
        
        if (effects.brightness !== 0) {
          filters.push(`brightness(${100 + effects.brightness}%)`);
        }
        if (effects.contrast !== 0) {
          filters.push(`contrast(${100 + effects.contrast}%)`);
        }
        if (effects.saturation !== 0) {
          filters.push(`saturate(${100 + effects.saturation}%)`);
        }
        if (effects.hue !== 0) {
          filters.push(`hue-rotate(${effects.hue}deg)`);
        }
        if (effects.dropShadow.enabled) {
          filters.push(`drop-shadow(${effects.dropShadow.offsetX}px ${effects.dropShadow.offsetY}px ${effects.dropShadow.blur}px ${effects.dropShadow.color})`);
        }
        
        ctx.filter = filters.length > 0 ? filters.join(' ') : 'none';
        
        // Apply flips
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.scale(
          effects.flipHorizontal ? -1 : 1,
          effects.flipVertical ? -1 : 1
        );
        
        // Draw outline if enabled (draw image multiple times offset)
        if (effects.outline.enabled) {
          ctx.filter = 'none'; // Draw outline without filters
          const outlineOffsets = [
            [-1, -1], [0, -1], [1, -1],
            [-1, 0], [1, 0],
            [-1, 1], [0, 1], [1, 1],
          ];
          
          for (const [ox, oy] of outlineOffsets) {
            ctx.drawImage(
              img,
              -img.width / 2 + ox * effects.outline.width,
              -img.height / 2 + oy * effects.outline.width
            );
          }
          
          // Apply color to outline
          ctx.globalCompositeOperation = 'source-in';
          ctx.fillStyle = effects.outline.color;
          ctx.fillRect(-canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
          
          // Draw original image on top
          ctx.globalCompositeOperation = 'source-over';
          ctx.filter = filters.length > 0 ? filters.join(' ') : 'none';
        }
        
        // Draw main image
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
        ctx.restore();
        
        resolve(canvas.toDataURL('image/png'));
      } catch (error) {
        reject(error);
      }
    };
    
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = dataUrl;
  });
};

/**
 * Apply single effect for preview
 */
export const applyHueShift = async (dataUrl: string, hue: number): Promise<string> => {
  return applyImageEffects(dataUrl, { ...DEFAULT_EFFECTS, hue });
};

export const applySaturation = async (dataUrl: string, saturation: number): Promise<string> => {
  return applyImageEffects(dataUrl, { ...DEFAULT_EFFECTS, saturation });
};

export const applyFlip = async (dataUrl: string, horizontal: boolean, vertical: boolean): Promise<string> => {
  return applyImageEffects(dataUrl, { ...DEFAULT_EFFECTS, flipHorizontal: horizontal, flipVertical: vertical });
};

// ============================================
// HELPER FUNCTIONS
// ============================================

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
}

function getColorName(r: number, g: number, b: number): string {
  // Simple color naming based on HSL
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2 / 255;
  
  if (max === min) {
    if (l > 0.9) return 'White';
    if (l < 0.1) return 'Black';
    return 'Gray';
  }
  
  const d = max - min;
  const s = l > 0.5 ? d / (510 - max - min) : d / (max + min);
  
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  
  h *= 360;
  
  // Low saturation = gray tones
  if (s < 0.15) {
    if (l > 0.8) return 'White';
    if (l < 0.2) return 'Black';
    return 'Gray';
  }
  
  // Color based on hue
  if (h < 15 || h >= 345) return 'Red';
  if (h < 45) return 'Orange';
  if (h < 75) return 'Yellow';
  if (h < 150) return 'Green';
  if (h < 195) return 'Cyan';
  if (h < 255) return 'Blue';
  if (h < 285) return 'Purple';
  if (h < 345) return 'Pink';
  
  return 'Unknown';
}

// ============================================
// BATCH PROCESSING
// ============================================

export interface BatchProcessingItem {
  id: string;
  file: File;
  status: 'pending' | 'processing' | 'complete' | 'error';
  progress: number;
  result?: {
    dataUrl: string;
    colors: ColorInfo[];
    tags: string[];
    duplicateCheck: DuplicateCheckResult;
    cropSuggestion?: CropSuggestion;
  };
  error?: string;
}

export interface BatchProcessingOptions {
  extractColors: boolean;
  generateTags: boolean;
  checkDuplicates: boolean;
  suggestCrop: boolean;
  autoRemoveBackground: boolean;
  existingSprites: Array<{ id: string; name: string; dataUrl?: string; image?: string }>;
}

/**
 * Process multiple files in batch
 */
export const processBatch = async (
  files: File[],
  options: BatchProcessingOptions,
  onProgress: (items: BatchProcessingItem[]) => void
): Promise<BatchProcessingItem[]> => {
  const items: BatchProcessingItem[] = files.map((file, index) => ({
    id: `batch-${Date.now()}-${index}`,
    file,
    status: 'pending',
    progress: 0,
  }));
  
  onProgress([...items]);
  
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    item.status = 'processing';
    item.progress = 10;
    onProgress([...items]);
    
    try {
      // Read file
      const dataUrl = await fileToDataUrl(item.file);
      item.progress = 30;
      onProgress([...items]);
      
      // Extract colors
      let colors: ColorInfo[] = [];
      let tags: string[] = [];
      if (options.extractColors) {
        colors = await extractDominantColors(dataUrl, 5);
        if (options.generateTags) {
          tags = generateColorTags(colors);
        }
      }
      item.progress = 50;
      onProgress([...items]);
      
      // Check duplicates
      let duplicateCheck: DuplicateCheckResult = { isDuplicate: false, similarity: 0 };
      if (options.checkDuplicates && options.existingSprites.length > 0) {
        duplicateCheck = await checkForDuplicates(dataUrl, options.existingSprites);
      }
      item.progress = 70;
      onProgress([...items]);
      
      // Suggest crop
      let cropSuggestion: CropSuggestion | undefined;
      if (options.suggestCrop) {
        cropSuggestion = await suggestSmartCrop(dataUrl);
      }
      item.progress = 90;
      onProgress([...items]);
      
      item.result = {
        dataUrl,
        colors,
        tags,
        duplicateCheck,
        cropSuggestion,
      };
      item.status = 'complete';
      item.progress = 100;
    } catch (error) {
      item.status = 'error';
      item.error = error instanceof Error ? error.message : 'Processing failed';
    }
    
    onProgress([...items]);
  }
  
  return items;
};

// Helper to convert file to data URL
const fileToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

// ============================================
// WEB WORKER SUPPORT (stub for future)
// ============================================

export const supportsWorkers = typeof Worker !== 'undefined';

export const createImageProcessingWorker = (): Worker | null => {
  if (!supportsWorkers) return null;
  
  // In a real implementation, this would create a worker from a separate file
  // For now, we'll process in the main thread
  return null;
};
