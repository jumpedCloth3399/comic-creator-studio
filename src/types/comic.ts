// Asset imports
import heroImg from '@/assets/characters/hero.png';
import villainImg from '@/assets/characters/villain.png';
import sidekickImg from '@/assets/characters/sidekick.png';
import cityBg from '@/assets/backgrounds/city.png';
import forestBg from '@/assets/backgrounds/forest.png';
import spaceBg from '@/assets/backgrounds/space.png';
import livingRoomBg from '@/assets/backgrounds/living-room.png';
import dungeonBg from '@/assets/backgrounds/dungeon.png';

// ============================================
// TYPE DEFINITIONS
// ============================================

/**
 * Distinguishes between built-in assets and user-uploaded custom sprites
 */
export type AssetType = 'builtin' | 'custom';

/**
 * Asset categories - includes 'custom' for user uploads
 */
export type AssetCategory = 'characters' | 'backgrounds' | 'props' | 'bubbles' | 'effects' | 'custom';

/**
 * Available animation types for assets
 */
export type AnimationType = 'none' | 'float' | 'bounce' | 'shake' | 'pulse' | 'spin' | 'wiggle' | 'walk' | 'jump' | 'pop-in';

/**
 * Base Asset interface - extended to support both built-in and custom assets
 */
export interface Asset {
  id: string;
  name: string;
  category: AssetCategory;
  image?: string;
  emoji?: string;
  defaultAnimation?: AnimationType;
  // New fields for custom sprite support
  type?: AssetType;                // 'builtin' or 'custom' - defaults to 'builtin' for backwards compatibility
  tags?: string[];                 // Searchable tags for the asset
  userCategory?: string;           // User-defined category for custom sprites
  uploadedAt?: number;             // Unix timestamp when asset was uploaded
  fileSize?: number;               // File size in bytes
}

/**
 * Target category for custom asset uploads (not including 'custom' which is a legacy category)
 */
export type CustomAssetCategory = 'characters' | 'backgrounds' | 'props' | 'bubbles' | 'effects';

/**
 * Scene type for background assets
 */
export type BackgroundSceneType = 'indoor' | 'outdoor' | 'abstract' | 'other';

/**
 * Time of day for background assets
 */
export type BackgroundTimeOfDay = 'day' | 'night' | 'dawn' | 'dusk' | 'any';

/**
 * Speech bubble tail position
 */
export type BubbleTailPosition = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right' | 'left' | 'right' | 'none';

/**
 * Speech bubble style
 */
export type BubbleStyle = 'speech' | 'thought' | 'shout' | 'whisper' | 'narration';

/**
 * Effect layer position
 */
export type EffectLayer = 'foreground' | 'background' | 'overlay';

/**
 * Category-specific metadata for backgrounds
 */
export interface BackgroundMetadata {
  sceneType: BackgroundSceneType;
  timeOfDay: BackgroundTimeOfDay;
  moodTags?: string[];
  isTileable?: boolean;
}

/**
 * Category-specific metadata for props
 */
export interface PropMetadata {
  isInteractive?: boolean;
  scaleFactor?: number;
  canRotate?: boolean;
  defaultSize?: 'small' | 'medium' | 'large';
}

/**
 * Category-specific metadata for speech bubbles
 */
export interface BubbleMetadata {
  tailPosition: BubbleTailPosition;
  bubbleStyle: BubbleStyle;
  textPadding?: { top: number; right: number; bottom: number; left: number };
  suggestedFontSize?: number;
}

/**
 * Category-specific metadata for effects
 */
export interface EffectMetadata {
  isAnimated?: boolean;
  duration?: number;
  loops?: boolean;
  layer: EffectLayer;
  intensity?: number;
}

/**
 * Union type for all category-specific metadata
 */
export type CategoryMetadata = BackgroundMetadata | PropMetadata | BubbleMetadata | EffectMetadata | Record<string, never>;

/**
 * Custom asset interface - extends Asset with required fields for user uploads
 * Supports all asset categories with category-specific metadata
 */
export interface CustomSprite extends Asset {
  type: 'custom';                  // Fixed to 'custom'
  dataUrl: string;                 // Base64 encoded image data
  originalFilename: string;        // Original filename from upload
  lastUsed?: number;               // Unix timestamp when last used
  targetCategory: CustomAssetCategory; // The actual category this asset belongs to
  categoryMetadata?: CategoryMetadata; // Category-specific metadata
  thumbnailUrl?: string;           // Optimized thumbnail for display
  description?: string;            // User description
}

/**
 * Type alias for backward compatibility
 */
export type CustomAsset = CustomSprite;

/**
 * Type guard to check if an asset is a custom sprite/asset
 */
export const isCustomSprite = (asset: Asset): asset is CustomSprite => {
  return asset.type === 'custom';
};

/**
 * Type guard aliases
 */
export const isCustomAsset = isCustomSprite;

/**
 * Helper to get custom assets by their target category
 */
export const filterCustomAssetsByCategory = (
  assets: CustomSprite[],
  category: CustomAssetCategory
): CustomSprite[] => {
  return assets.filter(asset => asset.targetCategory === category);
};

/**
 * Category-specific upload guidelines
 */
export const CATEGORY_UPLOAD_GUIDELINES: Record<CustomAssetCategory, {
  title: string;
  description: string;
  recommendedSize: string;
  acceptedFormats: string;
  tips: string[];
}> = {
  characters: {
    title: 'Character Sprite',
    description: 'Upload character images for your comic panels',
    recommendedSize: '512×512 or larger',
    acceptedFormats: 'PNG (transparent), JPG, WebP',
    tips: [
      'Use transparent backgrounds for best results',
      'Center the character in the image',
      'Square aspect ratios work best',
    ],
  },
  backgrounds: {
    title: 'Background Image',
    description: 'Upload scene backgrounds for your panels',
    recommendedSize: '1920×1080 or larger',
    acceptedFormats: 'PNG, JPG, WebP',
    tips: [
      'Wide aspect ratios (16:9) work best',
      'Higher resolution = better quality',
      'Consider the mood and lighting',
    ],
  },
  props: {
    title: 'Prop / Object',
    description: 'Upload objects, items, or decorative elements',
    recommendedSize: '256×256 or larger',
    acceptedFormats: 'PNG (transparent recommended)',
    tips: [
      'Use transparent backgrounds',
      'Props should be clearly visible',
      'Consider multiple angles if needed',
    ],
  },
  bubbles: {
    title: 'Speech Bubble',
    description: 'Upload custom speech bubble designs',
    recommendedSize: '512×512',
    acceptedFormats: 'PNG with transparency',
    tips: [
      'Must have transparent background',
      'Leave space inside for text',
      'Consider tail placement',
    ],
  },
  effects: {
    title: 'Visual Effect',
    description: 'Upload effect overlays, particles, or decorations',
    recommendedSize: '512×512 or larger',
    acceptedFormats: 'PNG (transparent), GIF (animated)',
    tips: [
      'Use transparency for overlay effects',
      'GIFs can be animated',
      'Consider layering with other elements',
    ],
  },
};

/**
 * Placed element on a comic panel
 */
export interface PlacedElement {
  id: string;
  assetId: string;
  asset: Asset;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  animation: AnimationType;
  text?: string;
  color?: string;
}

/**
 * Preset aspect ratios for panel sizing
 */
export type PanelPresetRatio = 
  | 'square'      // 1:1 - default
  | 'widescreen'  // 16:9 - cinematic panels
  | 'portrait'    // 3:4 - vertical panels
  | 'cinema'      // 21:9 - ultra-widescreen panels
  | 'mobile'      // 9:16 - phone-like panels
  | 'custom';     // user-defined ratio

/**
 * Background scaling modes for panels
 */
export type BackgroundScaleMode = 'cover' | 'contain' | 'stretch' | 'tile' | 'center';

/**
 * Background position presets
 */
export type BackgroundPosition = 'center' | 'top' | 'bottom' | 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'custom';

/**
 * Background settings for a panel
 */
export interface PanelBackgroundSettings {
  imageId?: string;
  scaleMode: BackgroundScaleMode;
  position: BackgroundPosition;
  customX?: number;  // Percentage offset for custom position (0-100)
  customY?: number;  // Percentage offset for custom position (0-100)
  opacity?: number;  // Background opacity (0-100)
  blur?: number;     // Background blur in pixels (0-20)
}

/**
 * Default background settings
 */
export const DEFAULT_BACKGROUND_SETTINGS: PanelBackgroundSettings = {
  imageId: undefined,
  scaleMode: 'cover',
  position: 'center',
  customX: 50,
  customY: 50,
  opacity: 100,
  blur: 0,
};

/**
 * Panel size constraints
 */
export interface PanelSizeConstraints {
  minWidth: number;   // Minimum width percentage (default: 25)
  maxWidth: number;   // Maximum width percentage (default: 100)
  minHeight: number;  // Minimum height percentage (default: 25)
  maxHeight: number;  // Maximum height percentage (default: 100)
}

/**
 * Comic panel containing multiple elements with flexible dimensions
 */
export interface ComicPanel {
  id: string;
  elements: PlacedElement[];
  backgroundId?: string;
  
  // Panel dimensions (percentages of container, 25-100 range)
  width: number;
  height: number;
  
  // Aspect ratio settings
  aspectRatioLocked: boolean;
  presetRatio: PanelPresetRatio;
  customAspectRatio?: number; // Width/Height ratio for custom presets
  
  // Position in the layout (for free-form positioning, 0-100 range)
  positionX: number;
  positionY: number;
  
  // Size constraints
  constraints: PanelSizeConstraints;
  
  // Background display options (legacy - kept for backward compatibility)
  backgroundScaleMode: BackgroundScaleMode;
  
  // New comprehensive background settings
  backgroundSettings?: PanelBackgroundSettings;
}

/**
 * Default panel size constraints
 */
export const DEFAULT_PANEL_CONSTRAINTS: PanelSizeConstraints = {
  minWidth: 25,
  maxWidth: 100,
  minHeight: 25,
  maxHeight: 100,
};

/**
 * Preset ratio configurations with their width/height multipliers
 */
export const PRESET_RATIO_CONFIG: Record<Exclude<PanelPresetRatio, 'custom'>, { 
  label: string; 
  ratio: number; 
  description: string;
  icon: string;
}> = {
  square: { 
    label: 'Square', 
    ratio: 1, 
    description: '1:1 ratio',
    icon: '⬜'
  },
  widescreen: { 
    label: 'Widescreen', 
    ratio: 16 / 9, 
    description: '16:9 ratio',
    icon: '📺'
  },
  portrait: { 
    label: 'Portrait', 
    ratio: 3 / 4, 
    description: '3:4 ratio',
    icon: '📱'
  },
  cinema: { 
    label: 'Cinema', 
    ratio: 21 / 9, 
    description: '21:9 ratio',
    icon: '🎬'
  },
  mobile: { 
    label: 'Mobile', 
    ratio: 9 / 16, 
    description: '9:16 ratio',
    icon: '📲'
  },
};

/**
 * Default values for a new panel
 */
export const DEFAULT_PANEL_VALUES: Omit<ComicPanel, 'id' | 'elements'> = {
  backgroundId: undefined,
  width: 100,
  height: 100,
  aspectRatioLocked: false,
  presetRatio: 'square',
  customAspectRatio: undefined,
  positionX: 0,
  positionY: 0,
  constraints: DEFAULT_PANEL_CONSTRAINTS,
  backgroundScaleMode: 'cover',
  backgroundSettings: DEFAULT_BACKGROUND_SETTINGS,
};

/**
 * Generate a unique panel ID
 */
export const generatePanelId = (): string => {
  return `panel-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Create a new panel with default values
 */
export const createPanel = (overrides?: Partial<Omit<ComicPanel, 'id'>>): ComicPanel => {
  return {
    id: generatePanelId(),
    elements: [],
    ...DEFAULT_PANEL_VALUES,
    ...overrides,
    constraints: {
      ...DEFAULT_PANEL_CONSTRAINTS,
      ...overrides?.constraints,
    },
  };
};

/**
 * Calculate dimensions based on preset ratio
 * @param preset - The preset ratio type
 * @param baseWidth - The base width to calculate from
 * @param containerAspect - The container's aspect ratio (width/height)
 * @returns { width, height } as percentages
 */
export const calculatePresetDimensions = (
  preset: PanelPresetRatio,
  baseWidth: number = 100,
  customRatio?: number
): { width: number; height: number } => {
  if (preset === 'custom' && customRatio) {
    // For custom ratio, keep width and calculate height
    const height = Math.min(100, Math.max(25, baseWidth / customRatio));
    return { width: baseWidth, height };
  }

  if (preset === 'custom') {
    return { width: baseWidth, height: baseWidth };
  }

  const ratio = PRESET_RATIO_CONFIG[preset].ratio;
  
  // Calculate height based on ratio, clamped to valid range
  let height = baseWidth / ratio;
  
  // Clamp to valid percentage range
  height = Math.min(100, Math.max(25, height));
  
  return { width: baseWidth, height };
};

/**
 * Validate panel dimensions against constraints
 */
export const validatePanelDimensions = (
  width: number,
  height: number,
  constraints: PanelSizeConstraints = DEFAULT_PANEL_CONSTRAINTS
): { width: number; height: number; isValid: boolean } => {
  const clampedWidth = Math.min(
    constraints.maxWidth,
    Math.max(constraints.minWidth, width)
  );
  const clampedHeight = Math.min(
    constraints.maxHeight,
    Math.max(constraints.minHeight, height)
  );
  
  return {
    width: clampedWidth,
    height: clampedHeight,
    isValid: width === clampedWidth && height === clampedHeight,
  };
};

/**
 * Calculate new dimensions while maintaining aspect ratio
 * @param currentWidth - Current width percentage
 * @param currentHeight - Current height percentage
 * @param newValue - The new value being set
 * @param dimension - Which dimension is being changed ('width' or 'height')
 * @param constraints - Size constraints
 */
export const maintainAspectRatio = (
  currentWidth: number,
  currentHeight: number,
  newValue: number,
  dimension: 'width' | 'height',
  constraints: PanelSizeConstraints = DEFAULT_PANEL_CONSTRAINTS
): { width: number; height: number } => {
  const aspectRatio = currentWidth / currentHeight;
  
  let newWidth: number;
  let newHeight: number;
  
  if (dimension === 'width') {
    newWidth = newValue;
    newHeight = newValue / aspectRatio;
  } else {
    newHeight = newValue;
    newWidth = newValue * aspectRatio;
  }
  
  // Clamp to constraints
  const validated = validatePanelDimensions(newWidth, newHeight, constraints);
  
  return { width: validated.width, height: validated.height };
};

/**
 * Snap value to grid (5% increments)
 */
export const snapToGrid = (value: number, gridSize: number = 5): number => {
  return Math.round(value / gridSize) * gridSize;
};

/**
 * Check if two panels overlap
 */
export const doPanelsOverlap = (panel1: ComicPanel, panel2: ComicPanel): boolean => {
  const p1Right = panel1.positionX + panel1.width;
  const p1Bottom = panel1.positionY + panel1.height;
  const p2Right = panel2.positionX + panel2.width;
  const p2Bottom = panel2.positionY + panel2.height;
  
  return !(
    p1Right <= panel2.positionX ||
    panel1.positionX >= p2Right ||
    p1Bottom <= panel2.positionY ||
    panel1.positionY >= p2Bottom
  );
};

/**
 * Migrate legacy panel to new format
 * Used for backwards compatibility with existing comics
 */
export const migrateLegacyPanel = (legacyPanel: { 
  id: string; 
  elements: PlacedElement[]; 
  backgroundId?: string; 
}): ComicPanel => {
  return {
    ...legacyPanel,
    width: 100,
    height: 100,
    aspectRatioLocked: false,
    presetRatio: 'square',
    customAspectRatio: undefined,
    positionX: 0,
    positionY: 0,
    constraints: DEFAULT_PANEL_CONSTRAINTS,
    backgroundScaleMode: 'cover',
  };
};

/**
 * View modes for the comic workspace
 */
export type ViewMode = 'edit' | 'preview' | 'presentation' | 'storyboard';

/**
 * Focus modes for panel display
 * - 'multi': Show all panels simultaneously (default)
 * - 'single': Focus on one panel at a time for detailed editing
 */
export type FocusMode = 'multi' | 'single';

/**
 * Navigation direction for panel focus mode
 */
export type PanelNavigationDirection = 'prev' | 'next';

// ============================================
// MULTI-PAGE COMIC SYSTEM
// ============================================

/**
 * Current comic data format version for migration tracking
 */
export const COMIC_FORMAT_VERSION = 2;

/**
 * Page layout types - predefined layouts for comic pages
 */
export type PageLayoutType = 
  | 'single'        // Full-bleed single panel (splash page)
  | 'horizontal-2'  // Two equal-width panels side by side
  | 'vertical-2'    // Two equal-height panels stacked
  | 'grid-3'        // Three equal panels in a row (default)
  | 'grid-4'        // Four panels in 2x2 arrangement
  | 'grid-6'        // Six panels in 2x3 arrangement
  | 'custom';       // User-defined column/row count

/**
 * Page layout configuration
 */
export interface PageLayout {
  type: PageLayoutType;
  columns?: number;  // For custom layouts
  rows?: number;     // For custom layouts
}

/**
 * Page transition effects for presentation mode
 */
export type PageTransition = 
  | 'none'      // Instant cut
  | 'fade'      // Fade transition
  | 'slide'     // Slide left/right
  | 'swipe';    // Page turn simulation

/**
 * Page completion/status indicator
 */
export type PageStatus = 'draft' | 'in-progress' | 'complete' | 'needs-review';

/**
 * Comic page containing multiple panels and page-level settings
 */
export interface ComicPage {
  id: string;
  pageNumber: number;
  title: string;
  panels: ComicPanel[];
  
  // Layout configuration
  layout: PageLayout;
  
  // Page appearance
  backgroundColor: string;
  backgroundImageId?: string;
  
  // Page metadata
  notes: string;
  status: PageStatus;
  createdAt: number;
  modifiedAt: number;
  
  // Page transition for presentation
  transition: PageTransition;
  transitionDuration: number; // milliseconds
}

/**
 * Comic metadata for the entire comic book
 */
export interface ComicMetadata {
  title: string;
  author: string;
  description: string;
  createdAt: number;
  modifiedAt: number;
  tags: string[];
  coverImageId?: string;
}

/**
 * Complete comic structure with multiple pages
 */
export interface Comic {
  id: string;
  version: number; // Format version for migration
  metadata: ComicMetadata;
  pages: ComicPage[];
  
  // Global settings
  defaultPageLayout: PageLayout;
  defaultTransition: PageTransition;
}

/**
 * Layout template configuration for creating new pages
 */
export interface LayoutTemplate {
  type: PageLayoutType;
  label: string;
  description: string;
  icon: string;
  columns: number;
  rows: number;
  panelCount: number;
}

/**
 * Predefined layout templates
 */
export const PAGE_LAYOUT_TEMPLATES: Record<Exclude<PageLayoutType, 'custom'>, LayoutTemplate> = {
  'single': {
    type: 'single',
    label: 'Single Panel',
    description: 'Full-bleed splash page',
    icon: '⬜',
    columns: 1,
    rows: 1,
    panelCount: 1,
  },
  'horizontal-2': {
    type: 'horizontal-2',
    label: '2-Panel Horizontal',
    description: 'Two panels side by side',
    icon: '⬜⬜',
    columns: 2,
    rows: 1,
    panelCount: 2,
  },
  'vertical-2': {
    type: 'vertical-2',
    label: '2-Panel Vertical',
    description: 'Two panels stacked',
    icon: '⬜\n⬜',
    columns: 1,
    rows: 2,
    panelCount: 2,
  },
  'grid-3': {
    type: 'grid-3',
    label: '3-Panel Row',
    description: 'Three panels in a row',
    icon: '⬜⬜⬜',
    columns: 3,
    rows: 1,
    panelCount: 3,
  },
  'grid-4': {
    type: 'grid-4',
    label: '4-Panel Grid',
    description: 'Four panels in 2×2 grid',
    icon: '⬜⬜\n⬜⬜',
    columns: 2,
    rows: 2,
    panelCount: 4,
  },
  'grid-6': {
    type: 'grid-6',
    label: '6-Panel Grid',
    description: 'Six panels in 2×3 grid',
    icon: '⬜⬜⬜\n⬜⬜⬜',
    columns: 3,
    rows: 2,
    panelCount: 6,
  },
};

/**
 * Default page layout
 */
export const DEFAULT_PAGE_LAYOUT: PageLayout = {
  type: 'grid-3',
  columns: 3,
  rows: 1,
};

/**
 * Default values for a new page
 */
export const DEFAULT_PAGE_VALUES: Omit<ComicPage, 'id' | 'pageNumber' | 'panels'> = {
  title: '',
  layout: DEFAULT_PAGE_LAYOUT,
  backgroundColor: '#ffffff',
  backgroundImageId: undefined,
  notes: '',
  status: 'draft',
  createdAt: Date.now(),
  modifiedAt: Date.now(),
  transition: 'fade',
  transitionDuration: 300,
};

/**
 * Default comic metadata
 */
export const DEFAULT_COMIC_METADATA: ComicMetadata = {
  title: 'Untitled Comic',
  author: '',
  description: '',
  createdAt: Date.now(),
  modifiedAt: Date.now(),
  tags: [],
  coverImageId: undefined,
};

/**
 * Generate a unique page ID
 */
export const generatePageId = (): string => {
  return `page-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Generate a unique comic ID
 */
export const generateComicId = (): string => {
  return `comic-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Create panels based on layout configuration
 */
export const createPanelsForLayout = (layout: PageLayout): ComicPanel[] => {
  const template = layout.type !== 'custom' 
    ? PAGE_LAYOUT_TEMPLATES[layout.type]
    : null;
  
  const columns = template?.columns ?? layout.columns ?? 1;
  const rows = template?.rows ?? layout.rows ?? 1;
  const panelCount = columns * rows;
  
  const panels: ComicPanel[] = [];
  const panelWidth = Math.floor(100 / columns);
  const panelHeight = Math.floor(100 / rows);
  
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      panels.push(createPanel({
        width: panelWidth,
        height: panelHeight,
        positionX: col * panelWidth,
        positionY: row * panelHeight,
      }));
    }
  }
  
  return panels;
};

/**
 * Create a new comic page with default values
 */
export const createPage = (
  pageNumber: number,
  layout: PageLayout = DEFAULT_PAGE_LAYOUT,
  overrides?: Partial<Omit<ComicPage, 'id' | 'pageNumber' | 'panels'>>
): ComicPage => {
  const now = Date.now();
  return {
    id: generatePageId(),
    pageNumber,
    title: `Page ${pageNumber}`,
    panels: createPanelsForLayout(layout),
    layout,
    backgroundColor: '#ffffff',
    backgroundImageId: undefined,
    notes: '',
    status: 'draft',
    createdAt: now,
    modifiedAt: now,
    transition: 'fade',
    transitionDuration: 300,
    ...overrides,
  };
};

/**
 * Create a new comic with default structure
 */
export const createComic = (
  title: string = 'Untitled Comic',
  initialPageCount: number = 1
): Comic => {
  const now = Date.now();
  const pages: ComicPage[] = [];
  
  for (let i = 0; i < initialPageCount; i++) {
    pages.push(createPage(i + 1));
  }
  
  return {
    id: generateComicId(),
    version: COMIC_FORMAT_VERSION,
    metadata: {
      ...DEFAULT_COMIC_METADATA,
      title,
      createdAt: now,
      modifiedAt: now,
    },
    pages,
    defaultPageLayout: DEFAULT_PAGE_LAYOUT,
    defaultTransition: 'fade',
  };
};

/**
 * Legacy comic data structure (version 1)
 * Used for migration from single-page format
 */
export interface LegacyComicData {
  panels: ComicPanel[] | Array<{ id: string; elements: PlacedElement[]; backgroundId?: string }>;
}

/**
 * Check if comic data is legacy format (version 1)
 */
export const isLegacyFormat = (data: unknown): data is LegacyComicData => {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  return Array.isArray(obj.panels) && !('version' in obj);
};

/**
 * Migrate legacy single-page comic to multi-page format
 */
export const migrateLegacyComic = (legacyData: LegacyComicData): Comic => {
  const now = Date.now();
  
  // Migrate panels to new format if needed
  const migratedPanels = legacyData.panels.map(panel => {
    if ('width' in panel && 'height' in panel) {
      return panel as ComicPanel;
    }
    return migrateLegacyPanel(panel as { id: string; elements: PlacedElement[]; backgroundId?: string });
  });
  
  // Create a single page with all existing panels
  const page: ComicPage = {
    id: generatePageId(),
    pageNumber: 1,
    title: 'Page 1',
    panels: migratedPanels,
    layout: { type: 'custom', columns: Math.min(3, migratedPanels.length), rows: Math.ceil(migratedPanels.length / 3) },
    backgroundColor: '#ffffff',
    backgroundImageId: undefined,
    notes: 'Migrated from legacy format',
    status: 'draft',
    createdAt: now,
    modifiedAt: now,
    transition: 'fade',
    transitionDuration: 300,
  };
  
  return {
    id: generateComicId(),
    version: COMIC_FORMAT_VERSION,
    metadata: {
      ...DEFAULT_COMIC_METADATA,
      title: 'Migrated Comic',
      createdAt: now,
      modifiedAt: now,
    },
    pages: [page],
    defaultPageLayout: DEFAULT_PAGE_LAYOUT,
    defaultTransition: 'fade',
  };
};

/**
 * Duplicate a page with new IDs
 */
export const duplicatePage = (page: ComicPage, newPageNumber: number): ComicPage => {
  const now = Date.now();
  return {
    ...page,
    id: generatePageId(),
    pageNumber: newPageNumber,
    title: `${page.title} (Copy)`,
    panels: page.panels.map(panel => ({
      ...panel,
      id: generatePanelId(),
      elements: panel.elements.map(element => ({
        ...element,
        id: `element-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      })),
    })),
    createdAt: now,
    modifiedAt: now,
  };
};

/**
 * Reorder pages and update page numbers
 */
export const reorderPages = (pages: ComicPage[], fromIndex: number, toIndex: number): ComicPage[] => {
  const result = [...pages];
  const [removed] = result.splice(fromIndex, 1);
  result.splice(toIndex, 0, removed);
  
  // Update page numbers
  return result.map((page, index) => ({
    ...page,
    pageNumber: index + 1,
  }));
};

/**
 * Get page by ID
 */
export const getPageById = (pages: ComicPage[], pageId: string): ComicPage | undefined => {
  return pages.find(page => page.id === pageId);
};

/**
 * Get page index by ID
 */
export const getPageIndexById = (pages: ComicPage[], pageId: string): number => {
  return pages.findIndex(page => page.id === pageId);
};

/**
 * Page navigation direction
 */
export type PageNavigationDirection = 'prev' | 'next' | 'first' | 'last';

// ============================================
// UPLOAD & IMAGE PROCESSING CONFIGURATION
// ============================================

/**
 * Configuration for sprite uploads
 */
export interface UploadConfig {
  maxFileSize: number;             // Maximum file size in bytes
  allowedTypes: string[];          // Allowed MIME types
  maxDimensions: {                 // Maximum image dimensions
    width: number;
    height: number;
  };
  thumbnailSize: {                 // Size for thumbnail generation
    width: number;
    height: number;
  };
}

/**
 * Options for image processing during upload
 */
export interface ImageProcessingOptions {
  resizeTo?: {                     // Target dimensions for resizing
    width: number;
    height: number;
  };
  removeBackground?: boolean;      // Attempt to remove background
  convertToPNG?: boolean;          // Convert to PNG format
  quality?: number;                // Quality for lossy formats (0-1)
}

/**
 * Default upload configuration
 */
export const DEFAULT_UPLOAD_CONFIG: UploadConfig = {
  maxFileSize: 5 * 1024 * 1024,    // 5MB
  allowedTypes: ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'],
  maxDimensions: {
    width: 4096,
    height: 4096,
  },
  thumbnailSize: {
    width: 64,
    height: 64,
  },
};

/**
 * Default image processing options
 */
export const DEFAULT_PROCESSING_OPTIONS: ImageProcessingOptions = {
  convertToPNG: true,
  quality: 0.8,
};

// ============================================
// BUILT-IN ASSET DATA
// ============================================

export const CHARACTERS: Asset[] = [
  { id: 'hero', name: 'Hero', category: 'characters', image: heroImg, defaultAnimation: 'float', type: 'builtin', tags: ['hero', 'main', 'protagonist'] },
  { id: 'villain', name: 'Villain', category: 'characters', image: villainImg, defaultAnimation: 'bounce', type: 'builtin', tags: ['villain', 'evil', 'antagonist'] },
  { id: 'sidekick', name: 'Sidekick', category: 'characters', image: sidekickImg, defaultAnimation: 'float', type: 'builtin', tags: ['sidekick', 'helper', 'friend'] },
];

export const BACKGROUNDS: Asset[] = [
  { id: 'city', name: 'City Street', category: 'backgrounds', image: cityBg, type: 'builtin', tags: ['urban', 'street', 'buildings'] },
  { id: 'forest', name: 'Forest', category: 'backgrounds', image: forestBg, type: 'builtin', tags: ['nature', 'trees', 'outdoor'] },
  { id: 'space', name: 'Space', category: 'backgrounds', image: spaceBg, type: 'builtin', tags: ['sci-fi', 'stars', 'galaxy'] },
  { id: 'living-room', name: 'Living Room', category: 'backgrounds', image: livingRoomBg, type: 'builtin', tags: ['indoor', 'home', 'cozy'] },
  { id: 'dungeon', name: 'Dungeon', category: 'backgrounds', image: dungeonBg, type: 'builtin', tags: ['dark', 'fantasy', 'underground'] },
];

export const PROPS: Asset[] = [
  { id: 'car', name: 'Car', category: 'props', emoji: '🚗', type: 'builtin', tags: ['vehicle', 'transport'] },
  { id: 'sword', name: 'Sword', category: 'props', emoji: '⚔️', type: 'builtin', tags: ['weapon', 'medieval', 'combat'] },
  { id: 'treasure', name: 'Treasure', category: 'props', emoji: '💎', type: 'builtin', tags: ['gem', 'valuable', 'loot'] },
  { id: 'computer', name: 'Computer', category: 'props', emoji: '💻', type: 'builtin', tags: ['tech', 'device', 'modern'] },
  { id: 'food', name: 'Food', category: 'props', emoji: '🍕', type: 'builtin', tags: ['pizza', 'eating', 'snack'] },
  { id: 'potion', name: 'Potion', category: 'props', emoji: '🧪', type: 'builtin', tags: ['magic', 'alchemy', 'fantasy'] },
];

export const SPEECH_BUBBLES: Asset[] = [
  { id: 'normal', name: 'Normal', category: 'bubbles', defaultAnimation: 'pop-in', type: 'builtin', tags: ['speech', 'dialogue', 'talk'] },
  { id: 'shout', name: 'Shout', category: 'bubbles', defaultAnimation: 'shake', type: 'builtin', tags: ['loud', 'yell', 'exclaim'] },
  { id: 'thought', name: 'Thought', category: 'bubbles', defaultAnimation: 'float', type: 'builtin', tags: ['thinking', 'idea', 'cloud'] },
  { id: 'whisper', name: 'Whisper', category: 'bubbles', defaultAnimation: 'none', type: 'builtin', tags: ['quiet', 'secret', 'soft'] },
];

export const EFFECTS: Asset[] = [
  { id: 'pow', name: 'POW!', category: 'effects', defaultAnimation: 'pulse', type: 'builtin', tags: ['action', 'hit', 'impact'] },
  { id: 'zap', name: 'ZAP!', category: 'effects', defaultAnimation: 'shake', type: 'builtin', tags: ['electric', 'shock', 'lightning'] },
  { id: 'heart', name: 'Heart', category: 'effects', emoji: '❤️', defaultAnimation: 'pulse', type: 'builtin', tags: ['love', 'emotion', 'romantic'] },
  { id: 'lightbulb', name: 'Idea', category: 'effects', emoji: '💡', defaultAnimation: 'pulse', type: 'builtin', tags: ['idea', 'thinking', 'eureka'] },
  { id: 'music', name: 'Music', category: 'effects', emoji: '🎵', defaultAnimation: 'float', type: 'builtin', tags: ['sound', 'singing', 'melody'] },
  { id: 'sparkles', name: 'Sparkles', category: 'effects', emoji: '✨', defaultAnimation: 'spin', type: 'builtin', tags: ['magic', 'shine', 'glitter'] },
  { id: 'boom', name: 'BOOM!', category: 'effects', defaultAnimation: 'shake', type: 'builtin', tags: ['explosion', 'loud', 'impact'] },
];

// ============================================
// ASSET UTILITIES
// ============================================

export const ALL_ASSETS = [...CHARACTERS, ...BACKGROUNDS, ...PROPS, ...SPEECH_BUBBLES, ...EFFECTS];

/**
 * Get an asset by ID (searches built-in assets only)
 */
export const getAssetById = (id: string): Asset | undefined => {
  return ALL_ASSETS.find(asset => asset.id === id);
};

/**
 * Get an asset by ID from a combined list of built-in and custom assets
 */
export const getAssetByIdFromAll = (id: string, customAssets: CustomSprite[] = []): Asset | undefined => {
  return ALL_ASSETS.find(asset => asset.id === id) || customAssets.find(asset => asset.id === id);
};

/**
 * Get a background by ID
 */
export const getBackgroundById = (id: string): Asset | undefined => {
  return BACKGROUNDS.find(bg => bg.id === id);
};

/**
 * Search assets by name or tags
 */
export const searchAssets = (query: string, assets: Asset[] = ALL_ASSETS): Asset[] => {
  const lowerQuery = query.toLowerCase().trim();
  if (!lowerQuery) return assets;
  
  return assets.filter(asset => 
    asset.name.toLowerCase().includes(lowerQuery) ||
    asset.tags?.some(tag => tag.toLowerCase().includes(lowerQuery))
  );
};

/**
 * Filter assets by category
 */
export const filterAssetsByCategory = (category: AssetCategory, assets: Asset[] = ALL_ASSETS): Asset[] => {
  return assets.filter(asset => asset.category === category);
};

/**
 * Generate a unique ID for custom sprites
 */
export const generateCustomSpriteId = (): string => {
  return `custom-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Create a custom sprite from upload data
 */
export const createCustomSprite = (
  name: string,
  dataUrl: string,
  originalFilename: string,
  options?: {
    category?: AssetCategory;
    userCategory?: string;
    tags?: string[];
    defaultAnimation?: AnimationType;
    fileSize?: number;
  }
): CustomSprite => {
  return {
    id: generateCustomSpriteId(),
    name,
    category: options?.category || 'custom',
    type: 'custom',
    dataUrl,
    originalFilename,
    image: dataUrl, // Use dataUrl as image source
    tags: options?.tags || [],
    userCategory: options?.userCategory,
    defaultAnimation: options?.defaultAnimation || 'none',
    uploadedAt: Date.now(),
    fileSize: options?.fileSize,
  };
};

// ============================================
// ANIMATION OPTIONS
// ============================================

export const ANIMATION_OPTIONS: { value: AnimationType; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'float', label: 'Float' },
  { value: 'bounce', label: 'Bounce' },
  { value: 'shake', label: 'Shake' },
  { value: 'pulse', label: 'Pulse' },
  { value: 'spin', label: 'Spin' },
  { value: 'wiggle', label: 'Wiggle' },
  { value: 'walk', label: 'Walk' },
  { value: 'jump', label: 'Jump' },
  { value: 'pop-in', label: 'Pop In' },
];

// ============================================
// CATEGORY METADATA
// ============================================

export const CATEGORY_INFO: Record<AssetCategory, { label: string; icon: string }> = {
  characters: { label: 'Characters', icon: 'Users' },
  backgrounds: { label: 'Backgrounds', icon: 'Image' },
  props: { label: 'Props', icon: 'Package' },
  bubbles: { label: 'Bubbles', icon: 'MessageCircle' },
  effects: { label: 'Effects', icon: 'Sparkles' },
  custom: { label: 'My Sprites', icon: 'Upload' },
};
