/**
 * Comic Migration System
 * 
 * Handles version detection, sequential migrations, and data transformation
 * for backward compatibility with older comic formats.
 */

import {
  Comic,
  ComicPage,
  ComicPanel,
  PlacedElement,
  COMIC_FORMAT_VERSION,
  createComic,
  createPage,
  createPanel,
  DEFAULT_PAGE_LAYOUT,
  DEFAULT_PANEL_VALUES,
  CustomSprite,
} from '@/types/comic';

// ============================================
// VERSION HISTORY
// ============================================

export const VERSION_HISTORY = {
  1: 'Initial single-page format (panels array at root)',
  2: 'Multi-page format with Comic wrapper',
} as const;

export const CURRENT_VERSION = COMIC_FORMAT_VERSION;

// ============================================
// TYPE DEFINITIONS
// ============================================

/**
 * Legacy format V1: Single-page comic with panels at root level
 */
export interface LegacyComicV1 {
  panels?: ComicPanel[];
  // May have other properties from old implementations
  [key: string]: unknown;
}

/**
 * Migration result with status information
 */
export interface MigrationResult {
  success: boolean;
  comic: Comic | null;
  fromVersion: number;
  toVersion: number;
  warnings: string[];
  errors: string[];
  migrationSteps: string[];
}

/**
 * Backup entry for comic data
 */
export interface ComicBackup {
  id: string;
  timestamp: number;
  version: number;
  data: string; // Serialized comic data
  reason: string;
  size: number; // bytes
}

/**
 * Migration options
 */
export interface MigrationOptions {
  createBackup?: boolean;
  preserveCustomSprites?: boolean;
  defaultPageTitle?: string;
  forceVersion?: number;
}

// ============================================
// VERSION DETECTION
// ============================================

/**
 * Detect the version of comic data
 */
export function detectComicVersion(data: unknown): number {
  if (!data || typeof data !== 'object') {
    return 0; // Invalid data
  }

  const obj = data as Record<string, unknown>;

  // Version 2: Has version field and pages array
  if (obj.version && typeof obj.version === 'number') {
    return obj.version;
  }

  // Version 1: Has panels array at root level (legacy format)
  if (Array.isArray(obj.panels) && !obj.version) {
    return 1;
  }

  // Check for other V1 indicators
  if (obj.panels || (Array.isArray(obj) && obj[0]?.elements)) {
    return 1;
  }

  return 0; // Unknown format
}

/**
 * Check if data needs migration
 */
export function needsMigration(data: unknown): boolean {
  const version = detectComicVersion(data);
  return version > 0 && version < CURRENT_VERSION;
}

/**
 * Validate comic data structure
 */
export function validateComicData(comic: Comic): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!comic.id) {
    errors.push('Missing comic ID');
  }

  if (!comic.version || typeof comic.version !== 'number') {
    errors.push('Missing or invalid version');
  }

  if (!comic.metadata) {
    errors.push('Missing metadata');
  }

  if (!Array.isArray(comic.pages)) {
    errors.push('Pages must be an array');
  } else if (comic.pages.length === 0) {
    errors.push('Comic must have at least one page');
  } else {
    comic.pages.forEach((page, index) => {
      if (!page.id) {
        errors.push(`Page ${index + 1}: Missing ID`);
      }
      if (!Array.isArray(page.panels)) {
        errors.push(`Page ${index + 1}: Panels must be an array`);
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// ============================================
// MIGRATION FUNCTIONS
// ============================================

/**
 * Migrate panel to ensure all new properties exist
 */
function migratePanel(panel: Partial<ComicPanel>, index: number): ComicPanel {
  return {
    id: panel.id || `panel-${Date.now()}-${index}`,
    elements: Array.isArray(panel.elements) ? panel.elements.map(migrateElement) : [],
    backgroundId: panel.backgroundId,
    // New properties with defaults
    width: panel.width ?? DEFAULT_PANEL_VALUES.width,
    height: panel.height ?? DEFAULT_PANEL_VALUES.height,
    aspectRatioLocked: panel.aspectRatioLocked ?? DEFAULT_PANEL_VALUES.aspectRatioLocked,
    presetRatio: panel.presetRatio ?? DEFAULT_PANEL_VALUES.presetRatio,
    customAspectRatio: panel.customAspectRatio,
    positionX: panel.positionX ?? DEFAULT_PANEL_VALUES.positionX,
    positionY: panel.positionY ?? DEFAULT_PANEL_VALUES.positionY,
    constraints: panel.constraints ?? DEFAULT_PANEL_VALUES.constraints,
    backgroundScaleMode: panel.backgroundScaleMode ?? DEFAULT_PANEL_VALUES.backgroundScaleMode,
  };
}

/**
 * Migrate element to ensure all properties exist
 */
function migrateElement(element: Partial<PlacedElement>): PlacedElement {
  return {
    id: element.id || `element-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    asset: element.asset!,
    x: element.x ?? 50,
    y: element.y ?? 50,
    width: element.width ?? 20,
    height: element.height ?? 20,
    rotation: element.rotation ?? 0,
    zIndex: element.zIndex ?? 0,
    animation: element.animation ?? 'none',
    text: element.text,
  };
}

/**
 * Migrate from V1 (single-page) to V2 (multi-page)
 */
function migrateV1toV2(data: LegacyComicV1): { comic: Comic; warnings: string[] } {
  const warnings: string[] = [];
  
  // Extract panels from various possible locations
  let panels: ComicPanel[] = [];
  
  if (Array.isArray(data.panels)) {
    panels = data.panels.map((p, i) => migratePanel(p, i));
  } else if (Array.isArray(data)) {
    // Handle case where data is just an array of panels
    panels = (data as Partial<ComicPanel>[]).map((p, i) => migratePanel(p, i));
  }

  // If no panels found, create default
  if (panels.length === 0) {
    warnings.push('No panels found in legacy data, creating default panel');
    panels = [createPanel(0)];
  }

  // Create the new comic structure
  const now = Date.now();
  const comic: Comic = {
    id: `comic-${now}`,
    version: CURRENT_VERSION,
    metadata: {
      title: (data.title as string) || 'Untitled Comic',
      author: (data.author as string) || '',
      description: (data.description as string) || '',
      createdAt: (data.createdAt as number) || now,
      modifiedAt: now,
      tags: Array.isArray(data.tags) ? data.tags : [],
    },
    pages: [
      {
        id: `page-${now}`,
        pageNumber: 1,
        title: 'Page 1',
        panels: panels,
        layout: DEFAULT_PAGE_LAYOUT,
        backgroundColor: '#ffffff',
        notes: '',
        status: 'draft',
        createdAt: (data.createdAt as number) || now,
        modifiedAt: now,
        transition: 'none',
        transitionDuration: 300,
      },
    ],
    defaultPageLayout: DEFAULT_PAGE_LAYOUT,
    defaultTransition: 'none',
  };

  return { comic, warnings };
}

/**
 * Main migration function - handles sequential migrations
 */
export function migrateComic(
  data: unknown,
  options: MigrationOptions = {}
): MigrationResult {
  const result: MigrationResult = {
    success: false,
    comic: null,
    fromVersion: 0,
    toVersion: CURRENT_VERSION,
    warnings: [],
    errors: [],
    migrationSteps: [],
  };

  try {
    // Detect source version
    const sourceVersion = options.forceVersion ?? detectComicVersion(data);
    result.fromVersion = sourceVersion;

    if (sourceVersion === 0) {
      result.errors.push('Unable to detect comic format version');
      return result;
    }

    if (sourceVersion === CURRENT_VERSION) {
      // Already current version, just validate
      result.comic = data as Comic;
      result.success = true;
      result.migrationSteps.push(`Data already at version ${CURRENT_VERSION}`);
      return result;
    }

    // Apply sequential migrations
    let currentData: unknown = data;
    let currentVersion = sourceVersion;

    while (currentVersion < CURRENT_VERSION) {
      result.migrationSteps.push(`Migrating from V${currentVersion} to V${currentVersion + 1}`);

      if (currentVersion === 1) {
        const migrationResult = migrateV1toV2(currentData as LegacyComicV1);
        currentData = migrationResult.comic;
        result.warnings.push(...migrationResult.warnings);
        currentVersion = 2;
      } else {
        // Unknown version gap
        result.errors.push(`No migration path from V${currentVersion} to V${currentVersion + 1}`);
        return result;
      }
    }

    // Validate final result
    const validation = validateComicData(currentData as Comic);
    if (!validation.valid) {
      result.errors.push(...validation.errors);
      return result;
    }

    result.comic = currentData as Comic;
    result.success = true;
    result.migrationSteps.push(`Migration complete to V${CURRENT_VERSION}`);

  } catch (error) {
    result.errors.push(`Migration failed: ${error instanceof Error ? error.message : String(error)}`);
  }

  return result;
}

// ============================================
// BACKUP SYSTEM
// ============================================

const BACKUP_STORAGE_KEY = 'comiccraft-backups';
const MAX_BACKUPS = 10;

/**
 * Generate unique backup ID
 */
function generateBackupId(): string {
  return `backup-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Get all backups from storage
 */
export function getBackups(): ComicBackup[] {
  try {
    const stored = localStorage.getItem(BACKUP_STORAGE_KEY);
    if (!stored) return [];
    const backups = JSON.parse(stored) as ComicBackup[];
    return backups.sort((a, b) => b.timestamp - a.timestamp);
  } catch {
    return [];
  }
}

/**
 * Create a backup of comic data
 */
export function createBackup(data: unknown, reason: string): ComicBackup {
  const serialized = JSON.stringify(data);
  const backup: ComicBackup = {
    id: generateBackupId(),
    timestamp: Date.now(),
    version: detectComicVersion(data),
    data: serialized,
    reason,
    size: new Blob([serialized]).size,
  };

  // Save to storage
  const backups = getBackups();
  backups.unshift(backup);

  // Limit to max backups
  const trimmed = backups.slice(0, MAX_BACKUPS);
  
  try {
    localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(trimmed));
  } catch (error) {
    console.error('Failed to save backup:', error);
  }

  return backup;
}

/**
 * Restore a backup by ID
 */
export function restoreBackup(backupId: string): { success: boolean; data: unknown; error?: string } {
  try {
    const backups = getBackups();
    const backup = backups.find(b => b.id === backupId);

    if (!backup) {
      return { success: false, data: null, error: 'Backup not found' };
    }

    const data = JSON.parse(backup.data);
    return { success: true, data };
  } catch (error) {
    return { 
      success: false, 
      data: null, 
      error: `Failed to restore backup: ${error instanceof Error ? error.message : String(error)}` 
    };
  }
}

/**
 * Delete a backup by ID
 */
export function deleteBackup(backupId: string): boolean {
  try {
    const backups = getBackups();
    const filtered = backups.filter(b => b.id !== backupId);
    localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(filtered));
    return true;
  } catch {
    return false;
  }
}

/**
 * Clear all backups
 */
export function clearAllBackups(): boolean {
  try {
    localStorage.removeItem(BACKUP_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get total backup storage size
 */
export function getBackupStorageSize(): number {
  const backups = getBackups();
  return backups.reduce((sum, b) => sum + b.size, 0);
}

// ============================================
// AUTO-MIGRATION ON LOAD
// ============================================

/**
 * Load and migrate comic data from storage
 */
export function loadAndMigrateComic(storageKey: string): {
  comic: Comic | null;
  migrated: boolean;
  result: MigrationResult | null;
} {
  try {
    const stored = localStorage.getItem(storageKey);
    if (!stored) {
      return { comic: null, migrated: false, result: null };
    }

    const data = JSON.parse(stored);
    const version = detectComicVersion(data);

    if (version === CURRENT_VERSION) {
      // Already current version
      return { comic: data as Comic, migrated: false, result: null };
    }

    // Needs migration
    // Create backup before migration
    createBackup(data, `Auto-backup before migration from V${version}`);

    // Perform migration
    const result = migrateComic(data);

    if (result.success && result.comic) {
      // Save migrated data
      localStorage.setItem(storageKey, JSON.stringify(result.comic));
      return { comic: result.comic, migrated: true, result };
    }

    // Migration failed, return original as best effort
    console.error('Migration failed:', result.errors);
    return { comic: data as Comic, migrated: false, result };

  } catch (error) {
    console.error('Failed to load comic:', error);
    return { comic: null, migrated: false, result: null };
  }
}

// ============================================
// EXPORT UTILITIES
// ============================================

/**
 * Export comic data as JSON file
 */
export function exportComicAsJSON(comic: Comic): void {
  const dataStr = JSON.stringify(comic, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `${comic.metadata.title || 'comic'}-v${comic.version}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Import comic from JSON file
 */
export async function importComicFromJSON(file: File): Promise<MigrationResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        const result = migrateComic(data, { createBackup: true });
        resolve(result);
      } catch (error) {
        resolve({
          success: false,
          comic: null,
          fromVersion: 0,
          toVersion: CURRENT_VERSION,
          warnings: [],
          errors: [`Failed to parse file: ${error instanceof Error ? error.message : String(error)}`],
          migrationSteps: [],
        });
      }
    };

    reader.onerror = () => {
      resolve({
        success: false,
        comic: null,
        fromVersion: 0,
        toVersion: CURRENT_VERSION,
        warnings: [],
        errors: ['Failed to read file'],
        migrationSteps: [],
      });
    };

    reader.readAsText(file);
  });
}

// ============================================
// CUSTOM SPRITE MIGRATION
// ============================================

/**
 * Migrate custom sprites to ensure compatibility
 */
export function migrateCustomSprites(sprites: unknown[]): CustomSprite[] {
  if (!Array.isArray(sprites)) return [];

  return sprites.map((sprite, index) => {
    const s = sprite as Partial<CustomSprite>;
    return {
      id: s.id || `custom-${Date.now()}-${index}`,
      name: s.name || `Custom Sprite ${index + 1}`,
      category: 'custom',
      src: s.src || s.dataUrl || '',
      type: 'custom',
      dataUrl: s.dataUrl || s.src || '',
      originalFilename: s.originalFilename || 'unknown.png',
      thumbnailDataUrl: s.thumbnailDataUrl,
      tags: Array.isArray(s.tags) ? s.tags : [],
      userCategory: s.userCategory,
      uploadedAt: s.uploadedAt || Date.now(),
      fileSize: s.fileSize,
      lastUsed: s.lastUsed,
    } as CustomSprite;
  });
}
