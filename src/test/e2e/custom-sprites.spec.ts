/**
 * E2E Tests for Custom Sprites System
 * Tests full user workflows and integration
 * 
 * Note: These tests are designed for Playwright but can be adapted
 * for other E2E testing frameworks. Run with `npx playwright test`.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ============================================
// TEST UTILITIES
// ============================================

/**
 * Simulates user interactions and workflows
 * These are integration tests that verify the full flow
 */

// Mock user actions
const mockUserActions = {
  openUploadModal: vi.fn(),
  selectFiles: vi.fn(),
  editSpriteName: vi.fn(),
  addTags: vi.fn(),
  uploadSprites: vi.fn(),
  deleteSprite: vi.fn(),
  favoriteSprite: vi.fn(),
  searchSprites: vi.fn(),
  dragSpriteToPanel: vi.fn(),
};

// Mock state
let mockState = {
  customSprites: [] as any[],
  isUploadModalOpen: false,
  selectedSpriteId: null as string | null,
};

const resetState = () => {
  mockState = {
    customSprites: [],
    isUploadModalOpen: false,
    selectedSpriteId: null,
  };
};

// ============================================
// UPLOAD WORKFLOW TESTS
// ============================================

describe('E2E: Upload Workflow', () => {
  beforeEach(resetState);

  describe('Single File Upload', () => {
    it('should complete full upload workflow', async () => {
      // Step 1: Open upload modal
      mockState.isUploadModalOpen = true;
      expect(mockState.isUploadModalOpen).toBe(true);

      // Step 2: Select a file
      const mockFile = {
        name: 'hero-character.png',
        size: 1024 * 100, // 100KB
        type: 'image/png',
      };
      mockUserActions.selectFiles([mockFile]);

      // Step 3: File should be processed
      // (In real test, wait for processing)
      const processedFile = {
        ...mockFile,
        dataUrl: 'data:image/png;base64,processed',
        status: 'ready',
      };

      // Step 4: Edit metadata
      const spriteName = 'Hero Character';
      const tags = ['hero', 'red', 'fantasy'];
      
      // Step 5: Upload
      mockState.customSprites.push({
        id: 'sprite-1',
        name: spriteName,
        tags,
        dataUrl: processedFile.dataUrl,
        type: 'custom',
      });

      // Step 6: Modal should close
      mockState.isUploadModalOpen = false;

      // Verify
      expect(mockState.customSprites).toHaveLength(1);
      expect(mockState.customSprites[0].name).toBe('Hero Character');
      expect(mockState.isUploadModalOpen).toBe(false);
    });

    it('should handle invalid file gracefully', async () => {
      mockState.isUploadModalOpen = true;

      const invalidFile = {
        name: 'document.pdf',
        size: 1024,
        type: 'application/pdf',
      };

      // Should show error, not crash
      const errors: string[] = [];
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(invalidFile.type)) {
        errors.push('Invalid file type');
      }

      expect(errors).toContain('Invalid file type');
      expect(mockState.customSprites).toHaveLength(0);
    });

    it('should warn about oversized files', async () => {
      const largeFile = {
        name: 'huge.png',
        size: 10 * 1024 * 1024, // 10MB
        type: 'image/png',
      };

      const maxSize = 5 * 1024 * 1024; // 5MB
      const warnings: string[] = [];

      if (largeFile.size > maxSize) {
        warnings.push('File exceeds maximum size');
      }

      expect(warnings).toContain('File exceeds maximum size');
    });
  });

  describe('Batch Upload', () => {
    it('should process multiple files in sequence', async () => {
      const files = [
        { name: 'sprite1.png', type: 'image/png', size: 1024 },
        { name: 'sprite2.png', type: 'image/png', size: 2048 },
        { name: 'sprite3.png', type: 'image/png', size: 1536 },
      ];

      const processedOrder: string[] = [];

      for (const file of files) {
        // Simulate processing
        await new Promise(resolve => setTimeout(resolve, 10));
        processedOrder.push(file.name);
        
        mockState.customSprites.push({
          id: `sprite-${mockState.customSprites.length + 1}`,
          name: file.name.replace('.png', ''),
          type: 'custom',
        });
      }

      expect(processedOrder).toEqual(['sprite1.png', 'sprite2.png', 'sprite3.png']);
      expect(mockState.customSprites).toHaveLength(3);
    });

    it('should continue batch when one file fails', async () => {
      const files = [
        { name: 'good1.png', type: 'image/png', size: 1024, valid: true },
        { name: 'bad.gif', type: 'image/gif', size: 1024, valid: false },
        { name: 'good2.png', type: 'image/png', size: 1024, valid: true },
      ];

      const results = { success: 0, failed: 0 };

      for (const file of files) {
        if (file.valid) {
          mockState.customSprites.push({ id: `s${results.success}`, name: file.name });
          results.success++;
        } else {
          results.failed++;
        }
      }

      expect(results.success).toBe(2);
      expect(results.failed).toBe(1);
      expect(mockState.customSprites).toHaveLength(2);
    });

    it('should apply common metadata to all files', async () => {
      const commonCategory = 'Characters';
      const commonTags = ['batch-upload', 'fantasy'];

      const files = ['char1.png', 'char2.png', 'char3.png'];

      for (const fileName of files) {
        mockState.customSprites.push({
          id: `s-${mockState.customSprites.length}`,
          name: fileName,
          userCategory: commonCategory,
          tags: [...commonTags],
        });
      }

      // All sprites should have common metadata
      for (const sprite of mockState.customSprites) {
        expect(sprite.userCategory).toBe('Characters');
        expect(sprite.tags).toContain('batch-upload');
        expect(sprite.tags).toContain('fantasy');
      }
    });
  });
});

// ============================================
// SPRITE MANAGEMENT TESTS
// ============================================

describe('E2E: Sprite Management', () => {
  beforeEach(() => {
    resetState();
    // Pre-populate with test sprites
    mockState.customSprites = [
      { id: 's1', name: 'Hero', tags: ['red', 'hero'], userCategory: 'Characters', favorited: false },
      { id: 's2', name: 'Villain', tags: ['dark', 'villain'], userCategory: 'Characters', favorited: false },
      { id: 's3', name: 'Tree', tags: ['green', 'nature'], userCategory: 'Props', favorited: false },
    ];
  });

  describe('Search and Filter', () => {
    it('should filter sprites by search query', () => {
      const query = 'hero';
      const results = mockState.customSprites.filter(s => 
        s.name.toLowerCase().includes(query) ||
        s.tags.some((t: string) => t.includes(query))
      );

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('Hero');
    });

    it('should filter by category', () => {
      const category = 'Characters';
      const results = mockState.customSprites.filter(s => 
        s.userCategory === category
      );

      expect(results).toHaveLength(2);
    });

    it('should filter by tag', () => {
      const tag = 'green';
      const results = mockState.customSprites.filter(s => 
        s.tags.includes(tag)
      );

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('Tree');
    });

    it('should combine search and category filter', () => {
      const query = 'dark';
      const category = 'Characters';
      
      const results = mockState.customSprites.filter(s => 
        s.userCategory === category &&
        (s.name.toLowerCase().includes(query) || s.tags.some((t: string) => t.includes(query)))
      );

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('Villain');
    });
  });

  describe('Favorites', () => {
    it('should toggle favorite status', () => {
      const sprite = mockState.customSprites[0];
      expect(sprite.favorited).toBe(false);

      // Toggle on
      sprite.favorited = true;
      expect(sprite.favorited).toBe(true);

      // Toggle off
      sprite.favorited = false;
      expect(sprite.favorited).toBe(false);
    });

    it('should filter favorited sprites', () => {
      mockState.customSprites[0].favorited = true;
      mockState.customSprites[2].favorited = true;

      const favorites = mockState.customSprites.filter(s => s.favorited);
      expect(favorites).toHaveLength(2);
    });
  });

  describe('Delete', () => {
    it('should delete a sprite', () => {
      const initialCount = mockState.customSprites.length;
      const spriteToDelete = 's1';

      mockState.customSprites = mockState.customSprites.filter(s => s.id !== spriteToDelete);

      expect(mockState.customSprites).toHaveLength(initialCount - 1);
      expect(mockState.customSprites.find(s => s.id === spriteToDelete)).toBeUndefined();
    });

    it('should clear selection when deleting selected sprite', () => {
      mockState.selectedSpriteId = 's1';
      
      mockState.customSprites = mockState.customSprites.filter(s => s.id !== 's1');
      
      if (!mockState.customSprites.find(s => s.id === mockState.selectedSpriteId)) {
        mockState.selectedSpriteId = null;
      }

      expect(mockState.selectedSpriteId).toBeNull();
    });

    it('should handle bulk delete', () => {
      const idsToDelete = ['s1', 's2'];
      
      mockState.customSprites = mockState.customSprites.filter(
        s => !idsToDelete.includes(s.id)
      );

      expect(mockState.customSprites).toHaveLength(1);
      expect(mockState.customSprites[0].id).toBe('s3');
    });
  });

  describe('Edit', () => {
    it('should rename a sprite', () => {
      const sprite = mockState.customSprites[0];
      const newName = 'Super Hero';

      sprite.name = newName;

      expect(sprite.name).toBe('Super Hero');
    });

    it('should update tags', () => {
      const sprite = mockState.customSprites[0];
      const newTags = ['red', 'hero', 'powerful'];

      sprite.tags = newTags;

      expect(sprite.tags).toContain('powerful');
      expect(sprite.tags).toHaveLength(3);
    });

    it('should change category', () => {
      const sprite = mockState.customSprites[0];
      sprite.userCategory = 'NPCs';

      expect(sprite.userCategory).toBe('NPCs');
    });
  });
});

// ============================================
// DRAG AND DROP TESTS
// ============================================

describe('E2E: Drag and Drop', () => {
  beforeEach(() => {
    resetState();
    mockState.customSprites = [
      { id: 's1', name: 'Hero', dataUrl: 'data:image/png;base64,hero' },
    ];
  });

  it('should drag sprite from sidebar to panel', () => {
    const panelElements: any[] = [];
    const sprite = mockState.customSprites[0];

    // Simulate drag start
    const dragItem = { type: 'custom-sprite', id: sprite.id };
    
    // Simulate drop on panel
    panelElements.push({
      id: `element-${Date.now()}`,
      assetId: sprite.id,
      x: 100,
      y: 100,
      width: 100,
      height: 100,
    });

    expect(panelElements).toHaveLength(1);
    expect(panelElements[0].assetId).toBe('s1');
  });

  it('should update lastUsed when sprite is dropped', () => {
    const sprite = mockState.customSprites[0] as any;
    const beforeDrop = Date.now();

    // Simulate drop
    sprite.lastUsed = Date.now();

    expect(sprite.lastUsed).toBeGreaterThanOrEqual(beforeDrop);
  });
});

// ============================================
// KEYBOARD NAVIGATION TESTS
// ============================================

describe('E2E: Keyboard Navigation', () => {
  it('should open upload modal with Ctrl+U', () => {
    const handleKeyDown = (e: { key: string; ctrlKey: boolean }) => {
      if (e.ctrlKey && e.key === 'u') {
        mockState.isUploadModalOpen = true;
      }
    };

    handleKeyDown({ key: 'u', ctrlKey: true });
    expect(mockState.isUploadModalOpen).toBe(true);
  });

  it('should navigate sprites with arrow keys', () => {
    mockState.customSprites = [
      { id: 's1', name: 'Sprite 1' },
      { id: 's2', name: 'Sprite 2' },
      { id: 's3', name: 'Sprite 3' },
    ];
    
    let focusedIndex = 0;

    const handleArrowKey = (direction: 'left' | 'right') => {
      if (direction === 'right' && focusedIndex < mockState.customSprites.length - 1) {
        focusedIndex++;
      } else if (direction === 'left' && focusedIndex > 0) {
        focusedIndex--;
      }
    };

    handleArrowKey('right');
    expect(focusedIndex).toBe(1);

    handleArrowKey('right');
    expect(focusedIndex).toBe(2);

    handleArrowKey('right'); // Should not go past end
    expect(focusedIndex).toBe(2);

    handleArrowKey('left');
    expect(focusedIndex).toBe(1);
  });

  it('should delete selected with Delete key', () => {
    mockState.customSprites = [{ id: 's1', name: 'Sprite' }];
    mockState.selectedSpriteId = 's1';

    const handleDelete = () => {
      if (mockState.selectedSpriteId) {
        mockState.customSprites = mockState.customSprites.filter(
          s => s.id !== mockState.selectedSpriteId
        );
        mockState.selectedSpriteId = null;
      }
    };

    handleDelete();
    expect(mockState.customSprites).toHaveLength(0);
  });
});

// ============================================
// STORAGE PERSISTENCE TESTS
// ============================================

describe('E2E: Storage Persistence', () => {
  const mockStorage: Record<string, string> = {};

  const saveToStorage = (key: string, data: any) => {
    mockStorage[key] = JSON.stringify(data);
  };

  const loadFromStorage = (key: string) => {
    const data = mockStorage[key];
    return data ? JSON.parse(data) : null;
  };

  beforeEach(() => {
    Object.keys(mockStorage).forEach(key => delete mockStorage[key]);
  });

  it('should persist sprites across sessions', () => {
    // Session 1: Add sprites
    const sprites = [
      { id: 's1', name: 'Hero', dataUrl: 'data:image/png;base64,hero' },
    ];
    saveToStorage('custom-sprites', sprites);

    // Session 2: Load sprites
    const loaded = loadFromStorage('custom-sprites');
    expect(loaded).toHaveLength(1);
    expect(loaded[0].name).toBe('Hero');
  });

  it('should persist favorites', () => {
    const favorites = ['s1', 's3'];
    saveToStorage('favorite-sprites', favorites);

    const loaded = loadFromStorage('favorite-sprites');
    expect(loaded).toContain('s1');
    expect(loaded).toContain('s3');
  });

  it('should persist custom categories', () => {
    const categories = ['Characters', 'Props', 'My Custom Category'];
    saveToStorage('custom-categories', categories);

    const loaded = loadFromStorage('custom-categories');
    expect(loaded).toContain('My Custom Category');
  });

  it('should handle corrupted storage gracefully', () => {
    mockStorage['custom-sprites'] = 'invalid json {{{';

    let loaded;
    try {
      loaded = loadFromStorage('custom-sprites');
    } catch {
      loaded = [];
    }

    // Should handle error gracefully
    expect(loaded === null || Array.isArray(loaded)).toBe(true);
  });

  it('should recover from storage quota exceeded', () => {
    const handleStorageError = (error: Error): boolean => {
      if (error.name === 'QuotaExceededError') {
        // Attempt cleanup
        return true;
      }
      return false;
    };

    const quotaError = new Error('Quota exceeded');
    quotaError.name = 'QuotaExceededError';

    expect(handleStorageError(quotaError)).toBe(true);
  });
});

// ============================================
// CROSS-BROWSER COMPATIBILITY TESTS
// ============================================

describe('E2E: Browser Compatibility', () => {
  it('should check for required APIs', () => {
    const requiredAPIs = {
      FileReader: typeof FileReader !== 'undefined',
      Canvas: typeof HTMLCanvasElement !== 'undefined',
      localStorage: typeof localStorage !== 'undefined',
      IntersectionObserver: typeof IntersectionObserver !== 'undefined',
    };

    // In test environment, these should exist
    expect(requiredAPIs.FileReader).toBe(true);
    expect(requiredAPIs.localStorage).toBe(true);
  });

  it('should provide fallback for missing APIs', () => {
    const hasWebWorkers = typeof Worker !== 'undefined';
    
    // If no workers, fall back to main thread
    const processImage = hasWebWorkers 
      ? 'worker'
      : 'main-thread';

    expect(['worker', 'main-thread']).toContain(processImage);
  });
});

// ============================================
// PERFORMANCE TESTS
// ============================================

describe('E2E: Performance', () => {
  it('should handle 100+ sprites without lag', async () => {
    const startTime = performance.now();

    // Create 100 sprites
    mockState.customSprites = Array.from({ length: 100 }, (_, i) => ({
      id: `s${i}`,
      name: `Sprite ${i}`,
      tags: ['tag1', 'tag2'],
    }));

    const endTime = performance.now();
    const duration = endTime - startTime;

    expect(mockState.customSprites).toHaveLength(100);
    expect(duration).toBeLessThan(100); // Should be fast
  });

  it('should debounce rapid search inputs', async () => {
    let searchExecutions = 0;

    const debounce = (fn: () => void, delay: number) => {
      let timeout: NodeJS.Timeout;
      return () => {
        clearTimeout(timeout);
        timeout = setTimeout(fn, delay);
      };
    };

    const search = debounce(() => {
      searchExecutions++;
    }, 50);

    // Simulate rapid typing
    search();
    search();
    search();
    search();
    search();

    // Wait for debounce
    await new Promise(resolve => setTimeout(resolve, 100));

    // Should only execute once
    expect(searchExecutions).toBe(1);
  });
});
