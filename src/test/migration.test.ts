/**
 * Migration System Tests
 * 
 * Comprehensive tests for comic data migration, version detection,
 * backup/restore functionality, and data validation.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  detectComicVersion,
  needsMigration,
  validateComicData,
  migrateComic,
  createBackup,
  getBackups,
  restoreBackup,
  deleteBackup,
  clearAllBackups,
  CURRENT_VERSION,
  MigrationResult,
} from '@/lib/migration';
import {
  Comic,
  ComicPanel,
  PlacedElement,
  createComic,
  createPage,
  createPanel,
} from '@/types/comic';

// ============================================
// TEST DATA GENERATORS
// ============================================

/**
 * Generate a valid V1 (legacy) comic structure
 */
function createLegacyV1Comic(panelCount: number = 3): { panels: ComicPanel[] } {
  const panels: ComicPanel[] = [];
  for (let i = 0; i < panelCount; i++) {
    panels.push({
      id: `panel-${i}`,
      elements: [],
      backgroundId: undefined,
      // V1 doesn't have these properties
    } as ComicPanel);
  }
  return { panels };
}

/**
 * Generate a valid V2 comic structure
 */
function createV2Comic(): Comic {
  return createComic('Test Comic');
}

/**
 * Generate a panel with elements
 */
function createPanelWithElements(elementCount: number): ComicPanel {
  const elements: PlacedElement[] = [];
  for (let i = 0; i < elementCount; i++) {
    elements.push({
      id: `element-${i}`,
      asset: {
        id: `asset-${i}`,
        name: `Asset ${i}`,
        category: 'characters',
        src: '/test.png',
      },
      x: 50,
      y: 50,
      width: 20,
      height: 20,
      rotation: 0,
      zIndex: i,
      animation: 'none',
    });
  }
  return {
    ...createPanel(0),
    elements,
  };
}

// ============================================
// MOCK LOCAL STORAGE
// ============================================

const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => { store[key] = value; },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { store = {}; },
  };
})();

Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// ============================================
// VERSION DETECTION TESTS
// ============================================

describe('Version Detection', () => {
  it('should detect V1 format (panels at root)', () => {
    const v1Data = createLegacyV1Comic(3);
    expect(detectComicVersion(v1Data)).toBe(1);
  });

  it('should detect V2 format (with version field)', () => {
    const v2Data = createV2Comic();
    expect(detectComicVersion(v2Data)).toBe(2);
  });

  it('should return 0 for invalid data', () => {
    expect(detectComicVersion(null)).toBe(0);
    expect(detectComicVersion(undefined)).toBe(0);
    expect(detectComicVersion({})).toBe(0);
    expect(detectComicVersion('string')).toBe(0);
    expect(detectComicVersion(123)).toBe(0);
  });

  it('should detect V1 from array of panels', () => {
    const arrayData = [
      { id: 'panel-1', elements: [] },
      { id: 'panel-2', elements: [] },
    ];
    expect(detectComicVersion(arrayData)).toBe(1);
  });

  it('should correctly identify if migration is needed', () => {
    const v1Data = createLegacyV1Comic(3);
    const v2Data = createV2Comic();

    expect(needsMigration(v1Data)).toBe(true);
    expect(needsMigration(v2Data)).toBe(false);
  });
});

// ============================================
// DATA VALIDATION TESTS
// ============================================

describe('Data Validation', () => {
  it('should validate a correct V2 comic', () => {
    const comic = createV2Comic();
    const result = validateComicData(comic);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should detect missing comic ID', () => {
    const comic = createV2Comic();
    (comic as any).id = undefined;
    const result = validateComicData(comic);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Missing comic ID');
  });

  it('should detect missing version', () => {
    const comic = createV2Comic();
    (comic as any).version = undefined;
    const result = validateComicData(comic);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Missing or invalid version');
  });

  it('should detect missing metadata', () => {
    const comic = createV2Comic();
    (comic as any).metadata = undefined;
    const result = validateComicData(comic);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Missing metadata');
  });

  it('should detect empty pages array', () => {
    const comic = createV2Comic();
    comic.pages = [];
    const result = validateComicData(comic);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Comic must have at least one page');
  });

  it('should detect invalid pages array', () => {
    const comic = createV2Comic();
    (comic as any).pages = 'not an array';
    const result = validateComicData(comic);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Pages must be an array');
  });

  it('should detect missing page ID', () => {
    const comic = createV2Comic();
    (comic.pages[0] as any).id = undefined;
    const result = validateComicData(comic);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('Missing ID'))).toBe(true);
  });
});

// ============================================
// MIGRATION TESTS
// ============================================

describe('Migration V1 to V2', () => {
  it('should migrate V1 comic to V2 format', () => {
    const v1Data = createLegacyV1Comic(3);
    const result = migrateComic(v1Data);

    expect(result.success).toBe(true);
    expect(result.fromVersion).toBe(1);
    expect(result.toVersion).toBe(CURRENT_VERSION);
    expect(result.comic).not.toBeNull();
    expect(result.comic?.version).toBe(CURRENT_VERSION);
    expect(result.comic?.pages).toHaveLength(1);
    expect(result.comic?.pages[0].panels).toHaveLength(3);
  });

  it('should preserve panel elements during migration', () => {
    const v1Data = {
      panels: [createPanelWithElements(5)],
    };
    const result = migrateComic(v1Data);

    expect(result.success).toBe(true);
    expect(result.comic?.pages[0].panels[0].elements).toHaveLength(5);
  });

  it('should add default panel properties during migration', () => {
    const v1Data = createLegacyV1Comic(1);
    const result = migrateComic(v1Data);

    expect(result.success).toBe(true);
    const panel = result.comic?.pages[0].panels[0];
    expect(panel?.width).toBeDefined();
    expect(panel?.height).toBeDefined();
    expect(panel?.aspectRatioLocked).toBeDefined();
  });

  it('should handle empty V1 comic', () => {
    const v1Data = { panels: [] };
    const result = migrateComic(v1Data);

    expect(result.success).toBe(true);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.comic?.pages[0].panels).toHaveLength(1); // Default panel created
  });

  it('should preserve title and metadata if present', () => {
    const v1Data = {
      title: 'My Legacy Comic',
      author: 'Test Author',
      panels: [createPanel(0)],
    };
    const result = migrateComic(v1Data);

    expect(result.success).toBe(true);
    expect(result.comic?.metadata.title).toBe('My Legacy Comic');
    expect(result.comic?.metadata.author).toBe('Test Author');
  });

  it('should not migrate already current version', () => {
    const v2Data = createV2Comic();
    const result = migrateComic(v2Data);

    expect(result.success).toBe(true);
    expect(result.migrationSteps).toContain(`Data already at version ${CURRENT_VERSION}`);
  });

  it('should handle corrupted data gracefully', () => {
    const result = migrateComic(null);
    expect(result.success).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

// ============================================
// BACKUP SYSTEM TESTS
// ============================================

describe('Backup System', () => {
  beforeEach(() => {
    localStorageMock.clear();
  });

  it('should create a backup', () => {
    const comic = createV2Comic();
    const backup = createBackup(comic, 'Test backup');

    expect(backup.id).toBeDefined();
    expect(backup.timestamp).toBeDefined();
    expect(backup.version).toBe(CURRENT_VERSION);
    expect(backup.reason).toBe('Test backup');
    expect(backup.size).toBeGreaterThan(0);
  });

  it('should retrieve backups in reverse chronological order', () => {
    createBackup({ panels: [] }, 'Backup 1');
    createBackup({ panels: [] }, 'Backup 2');
    createBackup({ panels: [] }, 'Backup 3');

    const backups = getBackups();
    expect(backups).toHaveLength(3);
    expect(backups[0].reason).toBe('Backup 3');
    expect(backups[2].reason).toBe('Backup 1');
  });

  it('should restore a backup', () => {
    const comic = createV2Comic();
    comic.metadata.title = 'Backup Test Comic';
    const backup = createBackup(comic, 'Test restore');

    const result = restoreBackup(backup.id);
    expect(result.success).toBe(true);
    expect((result.data as Comic).metadata.title).toBe('Backup Test Comic');
  });

  it('should handle restore of non-existent backup', () => {
    const result = restoreBackup('non-existent-id');
    expect(result.success).toBe(false);
    expect(result.error).toBe('Backup not found');
  });

  it('should delete a backup', () => {
    const backup = createBackup({ panels: [] }, 'To be deleted');
    expect(getBackups()).toHaveLength(1);

    const deleted = deleteBackup(backup.id);
    expect(deleted).toBe(true);
    expect(getBackups()).toHaveLength(0);
  });

  it('should clear all backups', () => {
    createBackup({ panels: [] }, 'Backup 1');
    createBackup({ panels: [] }, 'Backup 2');
    createBackup({ panels: [] }, 'Backup 3');
    expect(getBackups()).toHaveLength(3);

    const cleared = clearAllBackups();
    expect(cleared).toBe(true);
    expect(getBackups()).toHaveLength(0);
  });

  it('should limit backups to max count', () => {
    // Create more than MAX_BACKUPS (10)
    for (let i = 0; i < 15; i++) {
      createBackup({ panels: [] }, `Backup ${i}`);
    }

    const backups = getBackups();
    expect(backups.length).toBeLessThanOrEqual(10);
  });
});

// ============================================
// EDGE CASE TESTS
// ============================================

describe('Edge Cases', () => {
  it('should handle comic with maximum panels', () => {
    const panels: ComicPanel[] = [];
    for (let i = 0; i < 100; i++) {
      panels.push(createPanel(i));
    }
    const v1Data = { panels };
    const result = migrateComic(v1Data);

    expect(result.success).toBe(true);
    expect(result.comic?.pages[0].panels).toHaveLength(100);
  });

  it('should handle panel with maximum elements', () => {
    const panel = createPanelWithElements(100);
    const v1Data = { panels: [panel] };
    const result = migrateComic(v1Data);

    expect(result.success).toBe(true);
    expect(result.comic?.pages[0].panels[0].elements).toHaveLength(100);
  });

  it('should handle elements with missing properties', () => {
    const v1Data = {
      panels: [{
        id: 'panel-1',
        elements: [{
          id: 'elem-1',
          asset: { id: 'asset-1', name: 'Test', category: 'characters', src: '/test.png' },
          // Missing x, y, width, height, etc.
        }],
      }],
    };
    const result = migrateComic(v1Data);

    expect(result.success).toBe(true);
    const element = result.comic?.pages[0].panels[0].elements[0];
    expect(element?.x).toBeDefined();
    expect(element?.y).toBeDefined();
    expect(element?.width).toBeDefined();
    expect(element?.height).toBeDefined();
  });

  it('should handle unicode characters in metadata', () => {
    const v1Data = {
      title: '漫画テスト 🎨',
      author: 'Tëst Àuthør',
      panels: [createPanel(0)],
    };
    const result = migrateComic(v1Data);

    expect(result.success).toBe(true);
    expect(result.comic?.metadata.title).toBe('漫画テスト 🎨');
    expect(result.comic?.metadata.author).toBe('Tëst Àuthør');
  });

  it('should handle very long string values', () => {
    const longString = 'A'.repeat(10000);
    const v1Data = {
      title: longString,
      panels: [createPanel(0)],
    };
    const result = migrateComic(v1Data);

    expect(result.success).toBe(true);
    expect(result.comic?.metadata.title).toBe(longString);
  });
});

// ============================================
// PERFORMANCE TESTS
// ============================================

describe('Performance', () => {
  it('should migrate large comic within acceptable time', () => {
    // Create a large V1 comic with 50 panels, each with 10 elements
    const panels: ComicPanel[] = [];
    for (let i = 0; i < 50; i++) {
      panels.push(createPanelWithElements(10));
    }
    const v1Data = { panels };

    const startTime = performance.now();
    const result = migrateComic(v1Data);
    const endTime = performance.now();

    expect(result.success).toBe(true);
    expect(endTime - startTime).toBeLessThan(1000); // Should complete within 1 second
  });

  it('should handle backup operations efficiently', () => {
    const comic = createV2Comic();
    // Add significant data
    for (let i = 0; i < 10; i++) {
      comic.pages.push(createPage(i + 1, { type: 'grid-4' }));
    }

    const startTime = performance.now();
    createBackup(comic, 'Performance test');
    const endTime = performance.now();

    expect(endTime - startTime).toBeLessThan(100); // Should complete within 100ms
  });
});
