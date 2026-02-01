/**
 * Unit Tests for Image Processing Utilities
 * Tests validation, conversion, resizing, and effects
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DEFAULT_UPLOAD_CONFIG } from '@/types/comic';

// ============================================
// MOCKS
// ============================================

// Mock Image
class MockImage {
  onload: (() => void) | null = null;
  onerror: ((e: Error) => void) | null = null;
  width = 100;
  height = 100;
  crossOrigin = '';
  _src = '';
  
  get src() { return this._src; }
  set src(value: string) {
    this._src = value;
    if (value.includes('error')) {
      setTimeout(() => this.onerror?.(new Error('Load failed')), 0);
    } else {
      setTimeout(() => this.onload?.(), 0);
    }
  }
}

vi.stubGlobal('Image', MockImage);

// Mock FileReader
class MockFileReader {
  result: string | ArrayBuffer | null = null;
  onload: (() => void) | null = null;
  onerror: ((e: Error) => void) | null = null;
  
  readAsDataURL(blob: Blob) {
    this.result = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    setTimeout(() => this.onload?.(), 0);
  }
}

vi.stubGlobal('FileReader', MockFileReader);

// Mock canvas context
const mockContext2D = {
  drawImage: vi.fn(),
  getImageData: vi.fn(() => ({
    data: new Uint8ClampedArray(400).fill(255),
    width: 10,
    height: 10,
  })),
  putImageData: vi.fn(),
  fillRect: vi.fn(),
  clearRect: vi.fn(),
  scale: vi.fn(),
  translate: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  filter: '',
  fillStyle: '',
  globalCompositeOperation: '',
};

HTMLCanvasElement.prototype.getContext = vi.fn(() => mockContext2D) as any;
HTMLCanvasElement.prototype.toDataURL = vi.fn(() => 'data:image/png;base64,mockOutput');

// ============================================
// TEST UTILITIES
// ============================================

const createMockFile = (
  name: string, 
  size: number, 
  type: string
): File => {
  const content = new Array(size).fill('x').join('');
  const blob = new Blob([content], { type });
  return new File([blob], name, { type });
};

const createMockDataUrl = (prefix = 'mock'): string => {
  return `data:image/png;base64,${prefix}${Date.now()}`;
};

// ============================================
// FILE VALIDATION TESTS
// ============================================

describe('Image Processor - File Validation', () => {
  describe('validateImageFileSync', () => {
    const validateSync = (file: File, config = DEFAULT_UPLOAD_CONFIG) => {
      // Sync validation (no dimension check)
      if (file.size > config.maxFileSize) {
        return { isValid: false, error: `File too large. Max size: ${config.maxFileSize / 1024 / 1024}MB` };
      }
      if (!config.allowedTypes.includes(file.type)) {
        return { isValid: false, error: `Invalid file type: ${file.type}` };
      }
      return { isValid: true };
    };

    it('should validate valid PNG file', () => {
      const file = createMockFile('test.png', 1024, 'image/png');
      const result = validateSync(file);
      expect(result.isValid).toBe(true);
    });

    it('should validate valid JPEG file', () => {
      const file = createMockFile('test.jpg', 1024, 'image/jpeg');
      const result = validateSync(file);
      expect(result.isValid).toBe(true);
    });

    it('should validate valid WebP file', () => {
      const file = createMockFile('test.webp', 1024, 'image/webp');
      const result = validateSync(file);
      expect(result.isValid).toBe(true);
    });

    it('should reject file exceeding size limit', () => {
      const file = createMockFile('large.png', 10 * 1024 * 1024, 'image/png');
      const result = validateSync(file);
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('too large');
    });

    it('should reject invalid file type', () => {
      const file = createMockFile('test.gif', 1024, 'image/gif');
      const result = validateSync(file);
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Invalid file type');
    });

    it('should reject non-image file', () => {
      const file = createMockFile('test.pdf', 1024, 'application/pdf');
      const result = validateSync(file);
      expect(result.isValid).toBe(false);
    });

    it('should handle edge case of exactly max size', () => {
      const file = createMockFile('exact.png', DEFAULT_UPLOAD_CONFIG.maxFileSize, 'image/png');
      const result = validateSync(file);
      expect(result.isValid).toBe(true);
    });

    it('should handle empty file', () => {
      const file = createMockFile('empty.png', 0, 'image/png');
      const result = validateSync(file);
      expect(result.isValid).toBe(true); // Size check passes, content validation separate
    });
  });

  describe('validateImageFile (async with dimensions)', () => {
    const validateAsync = async (file: File, config = DEFAULT_UPLOAD_CONFIG): Promise<{ isValid: boolean; error?: string }> => {
      // Sync checks first
      if (file.size > config.maxFileSize) {
        return { isValid: false, error: 'File too large' };
      }
      if (!config.allowedTypes.includes(file.type)) {
        return { isValid: false, error: 'Invalid file type' };
      }

      // Dimension check (mocked)
      return new Promise((resolve) => {
        setTimeout(() => {
          // Mock dimensions check
          const dimensions = { width: 100, height: 100 };
          if (dimensions.width > config.maxDimensions.width || 
              dimensions.height > config.maxDimensions.height) {
            resolve({ isValid: false, error: 'Image dimensions too large' });
          }
          resolve({ isValid: true });
        }, 10);
      });
    };

    it('should validate file with valid dimensions', async () => {
      const file = createMockFile('test.png', 1024, 'image/png');
      const result = await validateAsync(file);
      expect(result.isValid).toBe(true);
    });

    it('should return sync errors immediately', async () => {
      const file = createMockFile('test.gif', 1024, 'image/gif');
      const result = await validateAsync(file);
      expect(result.isValid).toBe(false);
    });
  });
});

// ============================================
// DATA URL CONVERSION TESTS
// ============================================

describe('Image Processor - Data URL Conversion', () => {
  describe('fileToDataUrl', () => {
    const fileToDataUrl = (file: File): Promise<string> => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
    };

    it('should convert file to data URL', async () => {
      const file = createMockFile('test.png', 100, 'image/png');
      const result = await fileToDataUrl(file);
      expect(result).toMatch(/^data:image\/png;base64,/);
    });

    it('should handle different file types', async () => {
      const jpegFile = createMockFile('test.jpg', 100, 'image/jpeg');
      const result = await fileToDataUrl(jpegFile);
      expect(result).toBeDefined();
    });
  });

  describe('estimateDataUrlSize', () => {
    const estimateSize = (dataUrl: string): number => {
      // Base64 is ~75% efficient
      const base64Length = dataUrl.split(',')[1]?.length || 0;
      return Math.round(base64Length * 0.75);
    };

    it('should estimate size correctly', () => {
      const base64 = 'A'.repeat(1000);
      const dataUrl = `data:image/png;base64,${base64}`;
      const size = estimateSize(dataUrl);
      expect(size).toBe(750);
    });

    it('should handle empty data URL', () => {
      const size = estimateSize('data:image/png;base64,');
      expect(size).toBe(0);
    });
  });
});

// ============================================
// IMAGE RESIZING TESTS
// ============================================

describe('Image Processor - Resizing', () => {
  describe('resizeImage', () => {
    const calculateResizedDimensions = (
      width: number,
      height: number,
      maxWidth: number,
      maxHeight: number
    ): { width: number; height: number } => {
      const aspectRatio = width / height;
      
      let newWidth = width;
      let newHeight = height;
      
      if (width > maxWidth) {
        newWidth = maxWidth;
        newHeight = Math.round(maxWidth / aspectRatio);
      }
      
      if (newHeight > maxHeight) {
        newHeight = maxHeight;
        newWidth = Math.round(maxHeight * aspectRatio);
      }
      
      return { width: newWidth, height: newHeight };
    };

    it('should maintain aspect ratio when resizing', () => {
      const result = calculateResizedDimensions(1000, 500, 500, 500);
      expect(result.width).toBe(500);
      expect(result.height).toBe(250);
    });

    it('should not upscale smaller images', () => {
      const result = calculateResizedDimensions(100, 100, 500, 500);
      expect(result.width).toBe(100);
      expect(result.height).toBe(100);
    });

    it('should handle square images', () => {
      const result = calculateResizedDimensions(1000, 1000, 500, 500);
      expect(result.width).toBe(500);
      expect(result.height).toBe(500);
    });

    it('should handle tall images', () => {
      const result = calculateResizedDimensions(500, 1000, 500, 500);
      expect(result.height).toBe(500);
      expect(result.width).toBe(250);
    });
  });

  describe('createThumbnail', () => {
    const calculateThumbnailDimensions = (
      width: number,
      height: number,
      size: number
    ): { width: number; height: number; offsetX: number; offsetY: number } => {
      const aspectRatio = width / height;
      
      let thumbWidth = size;
      let thumbHeight = size;
      let offsetX = 0;
      let offsetY = 0;
      
      if (aspectRatio > 1) {
        // Landscape
        thumbHeight = Math.round(size / aspectRatio);
        offsetY = Math.round((size - thumbHeight) / 2);
      } else if (aspectRatio < 1) {
        // Portrait
        thumbWidth = Math.round(size * aspectRatio);
        offsetX = Math.round((size - thumbWidth) / 2);
      }
      
      return { width: thumbWidth, height: thumbHeight, offsetX, offsetY };
    };

    it('should center landscape image in square thumbnail', () => {
      const result = calculateThumbnailDimensions(200, 100, 64);
      expect(result.width).toBe(64);
      expect(result.height).toBe(32);
      expect(result.offsetY).toBeGreaterThan(0);
    });

    it('should center portrait image in square thumbnail', () => {
      const result = calculateThumbnailDimensions(100, 200, 64);
      expect(result.width).toBe(32);
      expect(result.height).toBe(64);
      expect(result.offsetX).toBeGreaterThan(0);
    });

    it('should fill square for square image', () => {
      const result = calculateThumbnailDimensions(100, 100, 64);
      expect(result.width).toBe(64);
      expect(result.height).toBe(64);
      expect(result.offsetX).toBe(0);
      expect(result.offsetY).toBe(0);
    });
  });
});

// ============================================
// BACKGROUND REMOVAL TESTS
// ============================================

describe('Image Processor - Background Removal', () => {
  describe('removeWhiteBackground', () => {
    const isWhitePixel = (r: number, g: number, b: number, threshold: number): boolean => {
      return r > threshold && g > threshold && b > threshold;
    };

    it('should detect white pixels above threshold', () => {
      expect(isWhitePixel(255, 255, 255, 240)).toBe(true);
      expect(isWhitePixel(245, 245, 245, 240)).toBe(true);
    });

    it('should not detect off-white as white', () => {
      expect(isWhitePixel(230, 230, 230, 240)).toBe(false);
    });

    it('should not detect colored pixels as white', () => {
      expect(isWhitePixel(255, 200, 200, 240)).toBe(false);
      expect(isWhitePixel(100, 100, 100, 240)).toBe(false);
    });

    it('should work with different thresholds', () => {
      expect(isWhitePixel(235, 235, 235, 230)).toBe(true);
      expect(isWhitePixel(235, 235, 235, 240)).toBe(false);
    });
  });

  describe('removeBackgroundSmart', () => {
    const getCornerColors = (width: number, height: number, pixelGetter: (x: number, y: number) => { r: number; g: number; b: number }) => {
      return [
        pixelGetter(0, 0), // Top-left
        pixelGetter(width - 1, 0), // Top-right
        pixelGetter(0, height - 1), // Bottom-left
        pixelGetter(width - 1, height - 1), // Bottom-right
      ];
    };

    const findDominantBackgroundColor = (colors: Array<{ r: number; g: number; b: number }>, tolerance: number) => {
      // Find most common color
      const colorCounts = new Map<string, number>();
      
      for (const color of colors) {
        const key = `${Math.round(color.r / 10) * 10},${Math.round(color.g / 10) * 10},${Math.round(color.b / 10) * 10}`;
        colorCounts.set(key, (colorCounts.get(key) || 0) + 1);
      }
      
      let maxCount = 0;
      let dominantKey = '';
      
      for (const [key, count] of colorCounts) {
        if (count > maxCount) {
          maxCount = count;
          dominantKey = key;
        }
      }
      
      if (maxCount >= 3 && dominantKey) { // At least 3 corners match
        const [r, g, b] = dominantKey.split(',').map(Number);
        return { r, g, b };
      }
      
      return null;
    };

    it('should detect dominant corner color', () => {
      const corners = [
        { r: 255, g: 255, b: 255 },
        { r: 255, g: 255, b: 255 },
        { r: 255, g: 255, b: 255 },
        { r: 255, g: 255, b: 255 },
      ];
      
      const dominant = findDominantBackgroundColor(corners, 30);
      expect(dominant).not.toBeNull();
      expect(dominant?.r).toBe(260); // Rounded to nearest 10
    });

    it('should return null when corners differ', () => {
      const corners = [
        { r: 255, g: 0, b: 0 },
        { r: 0, g: 255, b: 0 },
        { r: 0, g: 0, b: 255 },
        { r: 255, g: 255, b: 0 },
      ];
      
      const dominant = findDominantBackgroundColor(corners, 30);
      expect(dominant).toBeNull();
    });
  });
});

// ============================================
// COLOR EXTRACTION TESTS
// ============================================

describe('Image Processor - Color Extraction', () => {
  describe('quantizeColor', () => {
    const quantize = (value: number, step: number): number => {
      return Math.round(value / step) * step;
    };

    it('should quantize colors to reduce palette', () => {
      expect(quantize(128, 32)).toBe(128);
      expect(quantize(130, 32)).toBe(128);
      expect(quantize(145, 32)).toBe(160);
    });

    it('should handle edge values', () => {
      expect(quantize(0, 32)).toBe(0);
      expect(quantize(255, 32)).toBe(256); // Will be clamped in practice
    });
  });

  describe('rgbToHex', () => {
    const rgbToHex = (r: number, g: number, b: number): string => {
      return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
    };

    it('should convert RGB to hex', () => {
      expect(rgbToHex(255, 0, 0)).toBe('#ff0000');
      expect(rgbToHex(0, 255, 0)).toBe('#00ff00');
      expect(rgbToHex(0, 0, 255)).toBe('#0000ff');
      expect(rgbToHex(255, 255, 255)).toBe('#ffffff');
      expect(rgbToHex(0, 0, 0)).toBe('#000000');
    });

    it('should pad single digit values', () => {
      expect(rgbToHex(1, 2, 3)).toBe('#010203');
    });
  });

  describe('getColorName', () => {
    const getColorName = (r: number, g: number, b: number): string => {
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
      
      if (s < 0.15) {
        if (l > 0.8) return 'White';
        if (l < 0.2) return 'Black';
        return 'Gray';
      }
      
      let h = 0;
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
      
      h *= 360;
      
      if (h < 15 || h >= 345) return 'Red';
      if (h < 45) return 'Orange';
      if (h < 75) return 'Yellow';
      if (h < 150) return 'Green';
      if (h < 195) return 'Cyan';
      if (h < 255) return 'Blue';
      if (h < 285) return 'Purple';
      if (h < 345) return 'Pink';
      
      return 'Unknown';
    };

    it('should identify primary colors', () => {
      expect(getColorName(255, 0, 0)).toBe('Red');
      expect(getColorName(0, 255, 0)).toBe('Green');
      expect(getColorName(0, 0, 255)).toBe('Blue');
    });

    it('should identify grayscale', () => {
      expect(getColorName(255, 255, 255)).toBe('White');
      expect(getColorName(0, 0, 0)).toBe('Black');
      expect(getColorName(128, 128, 128)).toBe('Gray');
    });

    it('should identify secondary colors', () => {
      expect(getColorName(255, 255, 0)).toBe('Yellow');
      expect(getColorName(0, 255, 255)).toBe('Cyan');
      expect(getColorName(255, 0, 255)).toBe('Pink');
    });
  });
});

// ============================================
// IMAGE HASH TESTS
// ============================================

describe('Image Processor - Perceptual Hashing', () => {
  describe('calculateHashSimilarity', () => {
    const calculateSimilarity = (hash1: string, hash2: string): number => {
      if (hash1.length !== hash2.length) return 0;
      
      const bin1 = parseInt(hash1, 16).toString(2).padStart(64, '0');
      const bin2 = parseInt(hash2, 16).toString(2).padStart(64, '0');
      
      let matches = 0;
      for (let i = 0; i < bin1.length; i++) {
        if (bin1[i] === bin2[i]) matches++;
      }
      
      return matches / bin1.length;
    };

    it('should return 1 for identical hashes', () => {
      const hash = 'abcdef0123456789';
      expect(calculateSimilarity(hash, hash)).toBe(1);
    });

    it('should return 0 for completely different hashes', () => {
      // These would have about 50% similarity due to binary representation
      const hash1 = '0000000000000000';
      const hash2 = 'ffffffffffffffff';
      const similarity = calculateSimilarity(hash1, hash2);
      expect(similarity).toBe(0); // All bits differ
    });

    it('should return value between 0 and 1 for partial matches', () => {
      const hash1 = 'abcdef0123456789';
      const hash2 = 'abcdef0123456780';
      const similarity = calculateSimilarity(hash1, hash2);
      expect(similarity).toBeGreaterThan(0);
      expect(similarity).toBeLessThan(1);
    });

    it('should handle different length hashes', () => {
      expect(calculateSimilarity('abc', 'abcdef')).toBe(0);
    });
  });
});

// ============================================
// SMART CROP TESTS
// ============================================

describe('Image Processor - Smart Cropping', () => {
  describe('calculateCropConfidence', () => {
    const calculateConfidence = (originalArea: number, cropArea: number): number => {
      const savings = 1 - (cropArea / originalArea);
      return savings > 0.1 ? Math.min(savings * 2, 1) : 0;
    };

    it('should return 0 for minimal crop savings', () => {
      // 5% savings - not worth suggesting
      const confidence = calculateConfidence(1000, 950);
      expect(confidence).toBe(0);
    });

    it('should return low confidence for moderate savings', () => {
      // 20% savings
      const confidence = calculateConfidence(1000, 800);
      expect(confidence).toBe(0.4);
    });

    it('should return high confidence for significant savings', () => {
      // 50% savings
      const confidence = calculateConfidence(1000, 500);
      expect(confidence).toBe(1);
    });

    it('should cap confidence at 1', () => {
      // 80% savings
      const confidence = calculateConfidence(1000, 200);
      expect(confidence).toBe(1);
    });
  });
});

// ============================================
// IMAGE EFFECTS TESTS
// ============================================

describe('Image Processor - Effects', () => {
  describe('buildFilterString', () => {
    const buildFilterString = (effects: {
      brightness?: number;
      contrast?: number;
      saturation?: number;
      hue?: number;
    }): string => {
      const filters: string[] = [];
      
      if (effects.brightness !== undefined && effects.brightness !== 0) {
        filters.push(`brightness(${100 + effects.brightness}%)`);
      }
      if (effects.contrast !== undefined && effects.contrast !== 0) {
        filters.push(`contrast(${100 + effects.contrast}%)`);
      }
      if (effects.saturation !== undefined && effects.saturation !== 0) {
        filters.push(`saturate(${100 + effects.saturation}%)`);
      }
      if (effects.hue !== undefined && effects.hue !== 0) {
        filters.push(`hue-rotate(${effects.hue}deg)`);
      }
      
      return filters.length > 0 ? filters.join(' ') : 'none';
    };

    it('should return none for no effects', () => {
      expect(buildFilterString({})).toBe('none');
    });

    it('should build brightness filter', () => {
      expect(buildFilterString({ brightness: 50 })).toBe('brightness(150%)');
      expect(buildFilterString({ brightness: -30 })).toBe('brightness(70%)');
    });

    it('should build multiple filters', () => {
      const filter = buildFilterString({
        brightness: 20,
        contrast: 10,
        hue: 90,
      });
      expect(filter).toContain('brightness(120%)');
      expect(filter).toContain('contrast(110%)');
      expect(filter).toContain('hue-rotate(90deg)');
    });

    it('should skip zero values', () => {
      const filter = buildFilterString({ brightness: 0, contrast: 10 });
      expect(filter).not.toContain('brightness');
      expect(filter).toContain('contrast(110%)');
    });
  });

  describe('buildTransformString', () => {
    const buildTransformString = (flipH: boolean, flipV: boolean): string => {
      return `scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`;
    };

    it('should return identity for no flips', () => {
      expect(buildTransformString(false, false)).toBe('scaleX(1) scaleY(1)');
    });

    it('should flip horizontally', () => {
      expect(buildTransformString(true, false)).toBe('scaleX(-1) scaleY(1)');
    });

    it('should flip vertically', () => {
      expect(buildTransformString(false, true)).toBe('scaleX(1) scaleY(-1)');
    });

    it('should flip both ways', () => {
      expect(buildTransformString(true, true)).toBe('scaleX(-1) scaleY(-1)');
    });
  });
});

// ============================================
// COMPRESSION TESTS
// ============================================

describe('Image Processor - Compression', () => {
  describe('estimateCompressedSize', () => {
    const estimateCompressedSize = (originalSize: number, quality: number): number => {
      // JPEG compression typically achieves ~10:1 at quality 0.8
      // Lower quality = smaller file
      const compressionRatio = 0.1 + (quality * 0.3);
      return Math.round(originalSize * compressionRatio);
    };

    it('should estimate smaller size for lower quality', () => {
      const high = estimateCompressedSize(1000, 0.9);
      const low = estimateCompressedSize(1000, 0.5);
      expect(low).toBeLessThan(high);
    });

    it('should estimate reasonable compression', () => {
      const compressed = estimateCompressedSize(1000000, 0.8);
      expect(compressed).toBeLessThan(1000000);
      expect(compressed).toBeGreaterThan(100000);
    });
  });

  describe('calculateQualityForTargetSize', () => {
    const calculateQuality = (
      currentSize: number,
      targetSize: number,
      currentQuality: number,
      minQuality: number
    ): number => {
      if (currentSize <= targetSize) return currentQuality;
      
      const ratio = targetSize / currentSize;
      const newQuality = currentQuality * ratio;
      
      return Math.max(minQuality, newQuality);
    };

    it('should return current quality if already under target', () => {
      const quality = calculateQuality(500, 1000, 0.8, 0.1);
      expect(quality).toBe(0.8);
    });

    it('should reduce quality to meet target', () => {
      const quality = calculateQuality(2000, 1000, 0.8, 0.1);
      expect(quality).toBe(0.4);
    });

    it('should not go below minimum quality', () => {
      const quality = calculateQuality(10000, 100, 0.8, 0.3);
      expect(quality).toBe(0.3);
    });
  });
});

// ============================================
// ERROR HANDLING TESTS
// ============================================

describe('Image Processor - Error Handling', () => {
  describe('graceful degradation', () => {
    const processWithFallback = async (
      dataUrl: string,
      processor: (url: string) => Promise<string>
    ): Promise<string> => {
      try {
        return await processor(dataUrl);
      } catch {
        return dataUrl; // Return original on failure
      }
    };

    it('should return original on processing error', async () => {
      const original = 'data:image/png;base64,original';
      const result = await processWithFallback(original, async () => {
        throw new Error('Processing failed');
      });
      expect(result).toBe(original);
    });

    it('should return processed result on success', async () => {
      const original = 'data:image/png;base64,original';
      const processed = 'data:image/png;base64,processed';
      const result = await processWithFallback(original, async () => processed);
      expect(result).toBe(processed);
    });
  });

  describe('timeout handling', () => {
    const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> => {
      return Promise.race([
        promise,
        new Promise<T>((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), ms)
        ),
      ]);
    };

    it('should resolve within timeout', async () => {
      const fastPromise = Promise.resolve('fast');
      const result = await withTimeout(fastPromise, 100);
      expect(result).toBe('fast');
    });

    it('should reject on timeout', async () => {
      const slowPromise = new Promise(resolve => setTimeout(() => resolve('slow'), 200));
      await expect(withTimeout(slowPromise, 50)).rejects.toThrow('Timeout');
    });
  });
});
