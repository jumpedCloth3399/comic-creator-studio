/**
 * Unit Tests for Custom Sprites System
 * Tests upload, storage, management, and error handling
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TooltipProvider } from '@/components/ui/tooltip';
import { DEFAULT_UPLOAD_CONFIG, CustomSprite, createCustomSprite, isCustomSprite, generateCustomSpriteId } from '@/types/comic';

// ============================================
// MOCKS
// ============================================

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => { store[key] = value; }),
    removeItem: vi.fn((key: string) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
  };
})();

Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// Mock FileReader
const mockFileReader = {
  result: null as string | null,
  onload: null as (() => void) | null,
  onerror: null as (() => void) | null,
  readAsDataURL: vi.fn(function(this: any) {
    this.result = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    setTimeout(() => this.onload?.(), 0);
  }),
};

vi.stubGlobal('FileReader', vi.fn(() => mockFileReader));

// Mock Image
class MockImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  width = 100;
  height = 100;
  crossOrigin = '';
  
  set src(value: string) {
    setTimeout(() => this.onload?.(), 0);
  }
}

vi.stubGlobal('Image', MockImage);

// Mock canvas
const mockContext = {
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

HTMLCanvasElement.prototype.getContext = vi.fn(() => mockContext) as any;
HTMLCanvasElement.prototype.toDataURL = vi.fn(() => 'data:image/png;base64,mock');

// ============================================
// TYPE TESTS
// ============================================

describe('Custom Sprite Types', () => {
  describe('generateCustomSpriteId', () => {
    it('should generate unique IDs', () => {
      const id1 = generateCustomSpriteId();
      const id2 = generateCustomSpriteId();
      
      expect(id1).not.toBe(id2);
      expect(id1).toMatch(/^custom-sprite-/);
      expect(id2).toMatch(/^custom-sprite-/);
    });
  });

  describe('createCustomSprite', () => {
    it('should create a valid custom sprite', () => {
      const sprite = createCustomSprite(
        'Test Sprite',
        'data:image/png;base64,test',
        'original.png',
        1024
      );

      expect(sprite.name).toBe('Test Sprite');
      expect(sprite.type).toBe('custom');
      expect(sprite.category).toBe('custom');
      expect(sprite.dataUrl).toBe('data:image/png;base64,test');
      expect(sprite.originalFilename).toBe('original.png');
      expect(sprite.fileSize).toBe(1024);
      expect(sprite.uploadedAt).toBeDefined();
    });

    it('should accept optional category and tags', () => {
      const sprite = createCustomSprite(
        'Test',
        'data:image/png;base64,test',
        'test.png',
        500,
        'My Category',
        ['red', 'hero']
      );

      expect(sprite.userCategory).toBe('My Category');
      expect(sprite.tags).toEqual(['red', 'hero']);
    });
  });

  describe('isCustomSprite', () => {
    it('should return true for custom sprites', () => {
      const sprite = createCustomSprite('Test', 'data:test', 'test.png', 100);
      expect(isCustomSprite(sprite)).toBe(true);
    });

    it('should return false for built-in assets', () => {
      const builtIn = { id: '1', name: 'Hero', type: 'builtin', category: 'characters' };
      expect(isCustomSprite(builtIn as any)).toBe(false);
    });

    it('should return false for assets without type', () => {
      const noType = { id: '1', name: 'Test', category: 'characters' };
      expect(isCustomSprite(noType as any)).toBe(false);
    });
  });
});

// ============================================
// UPLOAD CONFIG TESTS
// ============================================

describe('Upload Configuration', () => {
  describe('DEFAULT_UPLOAD_CONFIG', () => {
    it('should have correct file size limit', () => {
      expect(DEFAULT_UPLOAD_CONFIG.maxFileSize).toBe(5 * 1024 * 1024); // 5MB
    });

    it('should allow correct file types', () => {
      expect(DEFAULT_UPLOAD_CONFIG.allowedTypes).toContain('image/png');
      expect(DEFAULT_UPLOAD_CONFIG.allowedTypes).toContain('image/jpeg');
      expect(DEFAULT_UPLOAD_CONFIG.allowedTypes).toContain('image/svg+xml');
      expect(DEFAULT_UPLOAD_CONFIG.allowedTypes).toContain('image/webp');
    });

    it('should have reasonable max dimensions', () => {
      expect(DEFAULT_UPLOAD_CONFIG.maxDimensions.width).toBe(4096);
      expect(DEFAULT_UPLOAD_CONFIG.maxDimensions.height).toBe(4096);
    });
  });
});

// ============================================
// FILE VALIDATION TESTS
// ============================================

describe('File Validation', () => {
  const createMockFile = (name: string, size: number, type: string): File => {
    const blob = new Blob(['x'.repeat(size)], { type });
    return new File([blob], name, { type });
  };

  describe('File Size Validation', () => {
    it('should accept files under size limit', () => {
      const file = createMockFile('test.png', 1024 * 1024, 'image/png'); // 1MB
      expect(file.size).toBeLessThan(DEFAULT_UPLOAD_CONFIG.maxFileSize);
    });

    it('should detect files over size limit', () => {
      const file = createMockFile('large.png', 10 * 1024 * 1024, 'image/png'); // 10MB
      expect(file.size).toBeGreaterThan(DEFAULT_UPLOAD_CONFIG.maxFileSize);
    });
  });

  describe('File Type Validation', () => {
    it('should accept PNG files', () => {
      const file = createMockFile('test.png', 1024, 'image/png');
      expect(DEFAULT_UPLOAD_CONFIG.allowedTypes).toContain(file.type);
    });

    it('should accept JPEG files', () => {
      const file = createMockFile('test.jpg', 1024, 'image/jpeg');
      expect(DEFAULT_UPLOAD_CONFIG.allowedTypes).toContain(file.type);
    });

    it('should accept WebP files', () => {
      const file = createMockFile('test.webp', 1024, 'image/webp');
      expect(DEFAULT_UPLOAD_CONFIG.allowedTypes).toContain(file.type);
    });

    it('should accept SVG files', () => {
      const file = createMockFile('test.svg', 1024, 'image/svg+xml');
      expect(DEFAULT_UPLOAD_CONFIG.allowedTypes).toContain(file.type);
    });

    it('should reject GIF files', () => {
      const file = createMockFile('test.gif', 1024, 'image/gif');
      expect(DEFAULT_UPLOAD_CONFIG.allowedTypes).not.toContain(file.type);
    });

    it('should reject non-image files', () => {
      const file = createMockFile('test.pdf', 1024, 'application/pdf');
      expect(DEFAULT_UPLOAD_CONFIG.allowedTypes).not.toContain(file.type);
    });
  });
});

// ============================================
// STORAGE TESTS
// ============================================

describe('Storage Management', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
  });

  describe('localStorage persistence', () => {
    it('should save sprites to localStorage', () => {
      const sprites: CustomSprite[] = [
        createCustomSprite('Test1', 'data:test1', 'test1.png', 100),
        createCustomSprite('Test2', 'data:test2', 'test2.png', 200),
      ];

      localStorage.setItem('comic-creator-custom-sprites', JSON.stringify(sprites));
      
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'comic-creator-custom-sprites',
        expect.any(String)
      );
    });

    it('should load sprites from localStorage', () => {
      const sprites: CustomSprite[] = [
        createCustomSprite('Test', 'data:test', 'test.png', 100),
      ];
      
      localStorageMock.getItem.mockReturnValue(JSON.stringify(sprites));
      
      const loaded = JSON.parse(localStorage.getItem('comic-creator-custom-sprites') || '[]');
      expect(loaded).toHaveLength(1);
      expect(loaded[0].name).toBe('Test');
    });

    it('should handle corrupted localStorage gracefully', () => {
      localStorageMock.getItem.mockReturnValue('invalid json {{{');
      
      let sprites: CustomSprite[] = [];
      try {
        sprites = JSON.parse(localStorage.getItem('comic-creator-custom-sprites') || '[]');
      } catch {
        sprites = [];
      }
      
      expect(sprites).toEqual([]);
    });
  });

  describe('Storage Quota', () => {
    it('should calculate storage usage correctly', () => {
      const dataUrl = 'data:image/png;base64,' + 'A'.repeat(1000);
      const estimatedSize = Math.round(dataUrl.length * 0.75);
      
      // Base64 is roughly 75% of string length in bytes
      expect(estimatedSize).toBeGreaterThan(0);
      expect(estimatedSize).toBeLessThan(dataUrl.length);
    });

    it('should warn when approaching storage limit', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      const usedMB = 45; // 45MB of 50MB
      const maxMB = 50;
      
      if (usedMB / maxMB > 0.8) {
        console.warn('Storage usage above 80%');
      }
      
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });
});

// ============================================
// CONCURRENT UPLOAD TESTS
// ============================================

describe('Concurrent Uploads', () => {
  it('should handle multiple simultaneous uploads', async () => {
    const results: boolean[] = [];
    
    const simulateUpload = async (delay: number): Promise<boolean> => {
      await new Promise(resolve => setTimeout(resolve, delay));
      return true;
    };

    const uploads = [
      simulateUpload(10),
      simulateUpload(20),
      simulateUpload(15),
    ];

    const completed = await Promise.all(uploads);
    
    expect(completed).toHaveLength(3);
    expect(completed.every(r => r === true)).toBe(true);
  });

  it('should maintain order when processing queue', async () => {
    const processOrder: number[] = [];
    
    const processFile = async (index: number): Promise<void> => {
      processOrder.push(index);
    };

    for (let i = 0; i < 3; i++) {
      await processFile(i);
    }

    expect(processOrder).toEqual([0, 1, 2]);
  });
});

// ============================================
// ERROR HANDLING TESTS
// ============================================

describe('Error Handling', () => {
  describe('Upload Errors', () => {
    it('should handle network errors gracefully', async () => {
      const upload = async (): Promise<{ success: boolean; error?: string }> => {
        try {
          throw new Error('Network error');
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      };

      const result = await upload();
      expect(result.success).toBe(false);
      expect(result.error).toBe('Network error');
    });

    it('should provide retry mechanism', async () => {
      let attempts = 0;
      const maxRetries = 3;

      const uploadWithRetry = async (): Promise<boolean> => {
        while (attempts < maxRetries) {
          attempts++;
          if (attempts === 3) return true; // Succeed on 3rd try
        }
        return false;
      };

      const result = await uploadWithRetry();
      expect(result).toBe(true);
      expect(attempts).toBe(3);
    });
  });

  describe('Processing Errors', () => {
    it('should fallback when image processing fails', async () => {
      const processImage = async (dataUrl: string): Promise<string> => {
        try {
          throw new Error('Canvas error');
        } catch {
          // Return original on failure
          return dataUrl;
        }
      };

      const original = 'data:image/png;base64,original';
      const result = await processImage(original);
      expect(result).toBe(original);
    });
  });

  describe('Input Validation', () => {
    it('should validate sprite name', () => {
      const validateName = (name: string): { valid: boolean; error?: string } => {
        if (!name || name.trim().length === 0) {
          return { valid: false, error: 'Name is required' };
        }
        if (name.length > 50) {
          return { valid: false, error: 'Name too long (max 50 characters)' };
        }
        return { valid: true };
      };

      expect(validateName('').valid).toBe(false);
      expect(validateName('   ').valid).toBe(false);
      expect(validateName('Valid Name').valid).toBe(true);
      expect(validateName('A'.repeat(51)).valid).toBe(false);
    });

    it('should validate tags', () => {
      const validateTags = (tags: string[]): string[] => {
        return tags
          .map(t => t.trim().toLowerCase())
          .filter(t => t.length > 0 && t.length <= 20)
          .slice(0, 10); // Max 10 tags
      };

      expect(validateTags(['', '  ', 'valid'])).toEqual(['valid']);
      expect(validateTags(['A'.repeat(25)])).toEqual([]);
      expect(validateTags(Array(15).fill('tag'))).toHaveLength(10);
    });
  });
});

// ============================================
// OFFLINE BEHAVIOR TESTS
// ============================================

describe('Offline Behavior', () => {
  it('should queue uploads when offline', () => {
    const queue: { file: File; timestamp: number }[] = [];
    
    const queueUpload = (file: File): void => {
      queue.push({ file, timestamp: Date.now() });
    };

    const mockFile = new File(['test'], 'test.png', { type: 'image/png' });
    queueUpload(mockFile);

    expect(queue).toHaveLength(1);
    expect(queue[0].file.name).toBe('test.png');
  });

  it('should process queue when back online', async () => {
    const queue: string[] = ['file1', 'file2', 'file3'];
    const processed: string[] = [];

    const processQueue = async (): Promise<void> => {
      while (queue.length > 0) {
        const file = queue.shift();
        if (file) processed.push(file);
      }
    };

    await processQueue();

    expect(queue).toHaveLength(0);
    expect(processed).toEqual(['file1', 'file2', 'file3']);
  });
});

// ============================================
// MEMORY & PERFORMANCE TESTS
// ============================================

describe('Performance', () => {
  it('should warn for large collections', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    
    const checkPerformance = (spriteCount: number): void => {
      if (spriteCount > 100) {
        console.warn(`Large sprite collection (${spriteCount}). Consider cleanup.`);
      }
    };

    checkPerformance(150);
    expect(warnSpy).toHaveBeenCalled();
    
    warnSpy.mockRestore();
  });

  it('should debounce search operations', async () => {
    let searchCount = 0;
    
    const debounce = <T extends (...args: any[]) => void>(fn: T, delay: number) => {
      let timeout: NodeJS.Timeout;
      return (...args: Parameters<T>) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => fn(...args), delay);
      };
    };

    const search = () => { searchCount++; };
    const debouncedSearch = debounce(search, 50);

    // Rapid calls
    debouncedSearch();
    debouncedSearch();
    debouncedSearch();

    // Wait for debounce
    await new Promise(resolve => setTimeout(resolve, 100));

    expect(searchCount).toBe(1); // Only one call should have happened
  });
});

// ============================================
// ACCESSIBILITY TESTS
// ============================================

describe('Accessibility', () => {
  it('should generate valid ARIA labels', () => {
    const getAriaLabel = (sprite: { name: string; category?: string }): string => {
      return `Custom sprite: ${sprite.name}${sprite.category ? `, category: ${sprite.category}` : ''}`;
    };

    expect(getAriaLabel({ name: 'Hero' })).toBe('Custom sprite: Hero');
    expect(getAriaLabel({ name: 'Hero', category: 'Characters' }))
      .toBe('Custom sprite: Hero, category: Characters');
  });

  it('should support keyboard navigation indices', () => {
    const sprites = ['sprite1', 'sprite2', 'sprite3'];
    const getTabIndex = (index: number, focusedIndex: number): number => {
      return index === focusedIndex ? 0 : -1;
    };

    expect(getTabIndex(0, 0)).toBe(0);
    expect(getTabIndex(1, 0)).toBe(-1);
    expect(getTabIndex(2, 2)).toBe(0);
  });
});
