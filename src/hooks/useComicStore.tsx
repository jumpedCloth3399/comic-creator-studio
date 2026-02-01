import { useState, useCallback, useEffect, createContext, useContext, ReactNode, useMemo } from 'react';
import {
  ComicPanel,
  PlacedElement,
  ViewMode,
  FocusMode,
  PanelNavigationDirection,
  PanelPresetRatio,
  BackgroundScaleMode,
  PanelBackgroundSettings,
  PanelSizeConstraints,
  Asset,
  AnimationType,
  CustomSprite,
  CustomAssetCategory,
  UploadConfig,
  DEFAULT_UPLOAD_CONFIG,
  DEFAULT_PANEL_VALUES,
  DEFAULT_PANEL_CONSTRAINTS,
  DEFAULT_BACKGROUND_SETTINGS,
  generateCustomSpriteId,
  createPanel,
  calculatePresetDimensions,
  validatePanelDimensions,
  maintainAspectRatio,
  filterCustomAssetsByCategory,
  isCustomSprite,
  // Multi-page types
  Comic,
  ComicPage,
  PageLayout,
  PageLayoutType,
  PageTransition,
  PageStatus,
  PageNavigationDirection,
  ComicMetadata,
  COMIC_FORMAT_VERSION,
  DEFAULT_PAGE_LAYOUT,
  DEFAULT_PAGE_VALUES,
  DEFAULT_COMIC_METADATA,
  createComic,
  createPage,
  createPanelsForLayout,
  duplicatePage,
  reorderPages,
  getPageById,
  getPageIndexById,
  migrateLegacyComic,
  isLegacyFormat,
  LegacyComicData,
} from '@/types/comic';

// ============================================
// LOCALSTORAGE KEYS
// ============================================

const STORAGE_KEYS = {
  COMIC: 'comiccraft-comic',
  CUSTOM_SPRITES: 'comiccraft-custom-sprites',
  CUSTOM_CATEGORIES: 'comiccraft-custom-categories',
  FAVORITE_SPRITES: 'comiccraft-favorite-sprites',
  RECENTLY_USED: 'comiccraft-recently-used',
} as const;

// ============================================
// UPLOAD RESULT TYPE
// ============================================

export interface UploadResult {
  success: boolean;
  sprite?: CustomSprite;
  error?: string;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Load data from localStorage with error handling
 */
const loadFromStorage = <T>(key: string, defaultValue: T): T => {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : defaultValue;
  } catch (error) {
    console.error(`Failed to load ${key} from localStorage:`, error);
    return defaultValue;
  }
};

/**
 * Save data to localStorage with error handling
 */
const saveToStorage = <T>(key: string, value: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Failed to save ${key} to localStorage:`, error);
  }
};

/**
 * Convert File to base64 dataURL
 */
const fileToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

/**
 * Load image from dataURL
 */
const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = src;
  });
};

/**
 * Resize image to specified dimensions
 */
const resizeImage = async (
  dataUrl: string,
  maxWidth: number,
  maxHeight: number,
  quality: number = 0.9
): Promise<string> => {
  const img = await loadImage(dataUrl);
  
  let { width, height } = img;
  
  // Calculate aspect ratio
  if (width > maxWidth || height > maxHeight) {
    const ratio = Math.min(maxWidth / width, maxHeight / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }
  
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get canvas context');
  
  ctx.drawImage(img, 0, 0, width, height);
  
  return canvas.toDataURL('image/png', quality);
};

/**
 * Create thumbnail from image
 */
const createThumbnail = async (
  dataUrl: string,
  size: { width: number; height: number }
): Promise<string> => {
  return resizeImage(dataUrl, size.width, size.height, 0.8);
};

/**
 * Attempt to remove white/light background from image
 */
const removeWhiteBackground = async (dataUrl: string, tolerance: number = 30): Promise<string> => {
  const img = await loadImage(dataUrl);
  
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get canvas context');
  
  ctx.drawImage(img, 0, 0);
  
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  
  // Process each pixel
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    
    // Check if pixel is close to white
    if (r > 255 - tolerance && g > 255 - tolerance && b > 255 - tolerance) {
      // Make transparent
      data[i + 3] = 0;
    }
  }
  
  ctx.putImageData(imageData, 0, 0);
  
  return canvas.toDataURL('image/png');
};

/**
 * Validate file against upload config
 */
const validateFile = (
  file: File,
  config: UploadConfig
): { valid: boolean; error?: string } => {
  // Check file size
  if (file.size > config.maxFileSize) {
    const maxMB = (config.maxFileSize / (1024 * 1024)).toFixed(1);
    return { valid: false, error: `File size exceeds ${maxMB}MB limit` };
  }
  
  // Check file type
  if (!config.allowedTypes.includes(file.type)) {
    return { valid: false, error: `File type ${file.type} is not supported` };
  }
  
  return { valid: true };
};

// ============================================
// INITIAL STATE CREATORS
// ============================================

/**
 * Load comic from storage or create a new one
 * Handles migration from legacy single-page format
 */
const loadOrCreateComic = (): Comic => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.COMIC);
    if (stored) {
      const data = JSON.parse(stored);
      
      // Check for legacy format (panels array without version)
      if (isLegacyFormat(data)) {
        console.log('Migrating legacy comic format to multi-page...');
        return migrateLegacyComic(data as LegacyComicData);
      }
      
      // Check version and migrate if needed
      if (data.version && data.version < COMIC_FORMAT_VERSION) {
        console.log(`Migrating comic from version ${data.version} to ${COMIC_FORMAT_VERSION}`);
        // Future migration logic would go here
      }
      
      return data as Comic;
    }
  } catch (error) {
    console.error('Failed to load comic from storage:', error);
  }
  
  // Create default comic with one page containing 3 panels
  return createComic('My Comic', 1);
};

const loadInitialCustomSprites = (): CustomSprite[] => {
  return loadFromStorage<CustomSprite[]>(STORAGE_KEYS.CUSTOM_SPRITES, []);
};

const loadInitialCustomCategories = (): string[] => {
  return loadFromStorage<string[]>(STORAGE_KEYS.CUSTOM_CATEGORIES, ['My Sprites']);
};

const loadInitialFavorites = (): string[] => {
  return loadFromStorage<string[]>(STORAGE_KEYS.FAVORITE_SPRITES, []);
};

const loadInitialRecentlyUsed = (): string[] => {
  return loadFromStorage<string[]>(STORAGE_KEYS.RECENTLY_USED, []);
};

// ============================================
// STORE INTERFACE
// ============================================

interface ComicStoreState {
  // Multi-page comic state
  comic: Comic;
  currentPageId: string;
  currentPage: ComicPage | null;
  
  // Current page's panels (convenience accessor)
  panels: ComicPanel[];
  
  // View state
  viewMode: ViewMode;
  selectedElement: { panelId: string; elementId: string } | null;
  activePanelId: string | null;

  // Focus mode state
  focusMode: FocusMode;
  focusedPanelIndex: number;

  // Custom sprite state
  customSprites: CustomSprite[];
  customCategories: string[];
  favoriteSpriteIds: string[];
  recentlyUsedSpriteIds: string[];
  uploadConfig: UploadConfig;
  isUploadModalOpen: boolean;

  // Comic metadata actions
  updateComicMetadata: (updates: Partial<ComicMetadata>) => void;
  
  // Page management actions
  addPage: (layout?: PageLayout, insertAfterPageId?: string) => ComicPage;
  deletePage: (pageId: string) => void;
  duplicatePageAction: (pageId: string) => ComicPage | null;
  reorderPagesAction: (fromIndex: number, toIndex: number) => void;
  updatePage: (pageId: string, updates: Partial<Omit<ComicPage, 'id' | 'panels'>>) => void;
  setPageLayout: (pageId: string, layout: PageLayout) => void;
  setPageStatus: (pageId: string, status: PageStatus) => void;
  
  // Page navigation actions
  goToPage: (pageId: string) => void;
  goToPageByNumber: (pageNumber: number) => void;
  navigatePage: (direction: PageNavigationDirection) => void;
  
  // Page getters
  getPageById: (pageId: string) => ComicPage | undefined;
  getPageByNumber: (pageNumber: number) => ComicPage | undefined;
  getTotalPages: () => number;
  getCurrentPageNumber: () => number;

  // Panel actions (now page-aware)
  setViewMode: (mode: ViewMode) => void;
  setSelectedElement: (element: { panelId: string; elementId: string } | null) => void;
  setActivePanelId: (id: string | null) => void;
  addElementToPanel: (panelId: string, asset: Asset, x: number, y: number) => string;
  updateElement: (panelId: string, elementId: string, updates: Partial<PlacedElement>) => void;
  deleteElement: (panelId: string, elementId: string) => void;
  clearPanel: (panelId: string) => void;
  duplicateElement: (panelId: string, elementId: string) => void;
  bringForward: (panelId: string, elementId: string) => void;
  sendBackward: (panelId: string, elementId: string) => void;
  setElementAnimation: (panelId: string, elementId: string, animation: AnimationType) => void;
  setElementText: (panelId: string, elementId: string, text: string) => void;
  getSelectedElement: () => PlacedElement | null;
  addPanel: (overrides?: Partial<Omit<ComicPanel, 'id' | 'elements'>>) => void;
  removePanel: (panelId: string) => void;

  // Panel resizing actions
  resizePanel: (panelId: string, width: number, height: number, maintainRatio?: boolean) => void;
  setPanelAspectRatioLocked: (panelId: string, locked: boolean) => void;
  applyPresetRatio: (panelId: string, preset: PanelPresetRatio, customRatio?: number) => void;
  resetPanelSize: (panelId: string) => void;
  repositionPanel: (panelId: string, positionX: number, positionY: number) => void;
  setPanelBackgroundScaleMode: (panelId: string, mode: BackgroundScaleMode) => void;
  autoArrangePanels: () => void;
  getPanelById: (panelId: string) => ComicPanel | undefined;

  // Focus mode actions
  setFocusMode: (mode: FocusMode) => void;
  enterFocusMode: (panelId: string) => void;
  exitFocusMode: () => void;
  navigateToPanel: (direction: PanelNavigationDirection) => void;
  setFocusedPanelIndex: (index: number) => void;
  getFocusedPanel: () => ComicPanel | null;

  // Custom sprite actions
  uploadCustomSprite: (
    file: File,
    name: string,
    category?: string,
    tags?: string[],
    options?: { removeBackground?: boolean }
  ) => Promise<UploadResult>;
  updateCustomSprite: (spriteId: string, updates: Partial<Omit<CustomSprite, 'id' | 'type'>>) => void;
  deleteCustomSprite: (spriteId: string) => void;
  addCustomCategory: (categoryName: string) => void;
  renameCustomCategory: (oldName: string, newName: string) => void;
  deleteCustomCategory: (categoryName: string) => void;
  toggleFavoriteSprite: (spriteId: string) => void;
  markSpriteAsUsed: (spriteId: string) => void;
  openUploadModal: () => void;
  closeUploadModal: () => void;

  // Custom sprite getters
  getCustomSpritesByCategory: (userCategory: string) => CustomSprite[];
  getFavoriteSprites: () => CustomSprite[];
  getRecentlyUsedSprites: () => CustomSprite[];
  isFavorite: (spriteId: string) => boolean;
}

// ============================================
// CONTEXT
// ============================================

const ComicStoreContext = createContext<ComicStoreState | null>(null);

// ============================================
// PROVIDER COMPONENT
// ============================================

export const ComicStoreProvider = ({ children }: { children: ReactNode }) => {
  // ============================================
  // MULTI-PAGE COMIC STATE
  // ============================================
  const [comic, setComic] = useState<Comic>(loadOrCreateComic);
  const [currentPageId, setCurrentPageId] = useState<string>(() => {
    const initialComic = loadOrCreateComic();
    return initialComic.pages[0]?.id || '';
  });
  
  // ============================================
  // VIEW STATE
  // ============================================
  const [viewMode, setViewMode] = useState<ViewMode>('edit');
  const [selectedElement, setSelectedElement] = useState<{ panelId: string; elementId: string } | null>(null);
  const [activePanelId, setActivePanelId] = useState<string | null>(null);

  // ============================================
  // FOCUS MODE STATE
  // ============================================
  const [focusMode, setFocusModeState] = useState<FocusMode>('multi');
  const [focusedPanelIndex, setFocusedPanelIndex] = useState<number>(0);

  // ============================================
  // CUSTOM SPRITE STATE
  // ============================================
  const [customSprites, setCustomSprites] = useState<CustomSprite[]>(loadInitialCustomSprites);
  const [customCategories, setCustomCategories] = useState<string[]>(loadInitialCustomCategories);
  const [favoriteSpriteIds, setFavoriteSpriteIds] = useState<string[]>(loadInitialFavorites);
  const [recentlyUsedSpriteIds, setRecentlyUsedSpriteIds] = useState<string[]>(loadInitialRecentlyUsed);
  const [uploadConfig] = useState<UploadConfig>(DEFAULT_UPLOAD_CONFIG);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  // ============================================
  // DERIVED STATE
  // ============================================
  
  // Current page (memoized for performance)
  const currentPage = useMemo(() => {
    return comic.pages.find(page => page.id === currentPageId) || null;
  }, [comic.pages, currentPageId]);
  
  // Current page's panels (convenience accessor for backward compatibility)
  const panels = useMemo(() => {
    return currentPage?.panels || [];
  }, [currentPage]);

  // ============================================
  // PERSIST COMIC TO LOCALSTORAGE
  // ============================================
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.COMIC, comic);
  }, [comic]);

  // ============================================
  // PERSIST CUSTOM SPRITES TO LOCALSTORAGE
  // ============================================
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.CUSTOM_SPRITES, customSprites);
  }, [customSprites]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.CUSTOM_CATEGORIES, customCategories);
  }, [customCategories]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.FAVORITE_SPRITES, favoriteSpriteIds);
  }, [favoriteSpriteIds]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.RECENTLY_USED, recentlyUsedSpriteIds);
  }, [recentlyUsedSpriteIds]);

  // ============================================
  // CUSTOM SPRITE ACTIONS
  // ============================================

  /**
   * Upload a custom sprite from a file
   */
  const uploadCustomSprite = useCallback(async (
    file: File,
    name: string,
    userCategory?: string,
    tags?: string[],
    targetCategory?: CustomAssetCategory,
    categoryMetadata?: Record<string, unknown>,
    description?: string,
    processedDataUrl?: string,
    thumbnailUrl?: string
  ): Promise<UploadResult> => {
    try {
      // Validate file
      const validation = validateFile(file, uploadConfig);
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }

      // Use pre-processed image if provided, otherwise process now
      let dataUrl = processedDataUrl;
      if (!dataUrl) {
        dataUrl = await fileToDataUrl(file);

        // Load image to check dimensions
        const img = await loadImage(dataUrl);
        if (img.width > uploadConfig.maxDimensions.width || img.height > uploadConfig.maxDimensions.height) {
          dataUrl = await resizeImage(
            dataUrl,
            uploadConfig.maxDimensions.width,
            uploadConfig.maxDimensions.height
          );
        }
      }

      // Use provided thumbnail or create one
      const finalThumbnailUrl = thumbnailUrl || await createThumbnail(dataUrl, uploadConfig.thumbnailSize.width);

      // Determine the target category (default to 'characters' for backward compatibility)
      const finalTargetCategory: CustomAssetCategory = targetCategory || 'characters';

      // Create the custom sprite/asset
      const sprite: CustomSprite = {
        id: generateCustomSpriteId(),
        name: name || file.name.replace(/\.[^/.]+$/, ''),
        category: 'custom', // Legacy category field
        type: 'custom',
        dataUrl,
        image: dataUrl,
        originalFilename: file.name,
        tags: tags || [],
        userCategory: userCategory || `My ${finalTargetCategory.charAt(0).toUpperCase() + finalTargetCategory.slice(1)}`,
        defaultAnimation: 'none',
        uploadedAt: Date.now(),
        fileSize: file.size,
        // New fields for multi-category support
        targetCategory: finalTargetCategory,
        categoryMetadata: categoryMetadata as CustomSprite['categoryMetadata'],
        thumbnailUrl: finalThumbnailUrl,
        description: description || '',
      };

      // Add to state
      setCustomSprites(prev => [...prev, sprite]);

      return { success: true, sprite };
    } catch (error) {
      console.error('Upload failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed',
      };
    }
  }, [uploadConfig]);

  /**
   * Update an existing custom sprite
   */
  const updateCustomSprite = useCallback((
    spriteId: string,
    updates: Partial<Omit<CustomSprite, 'id' | 'type'>>
  ): void => {
    setCustomSprites(prev =>
      prev.map(sprite =>
        sprite.id === spriteId ? { ...sprite, ...updates } : sprite
      )
    );
  }, []);

  /**
   * Delete a custom sprite
   */
  const deleteCustomSprite = useCallback((spriteId: string): void => {
    setCustomSprites(prev => prev.filter(sprite => sprite.id !== spriteId));
    // Also remove from favorites and recently used
    setFavoriteSpriteIds(prev => prev.filter(id => id !== spriteId));
    setRecentlyUsedSpriteIds(prev => prev.filter(id => id !== spriteId));
  }, []);

  /**
   * Add a new custom category
   */
  const addCustomCategory = useCallback((categoryName: string): void => {
    const trimmed = categoryName.trim();
    if (trimmed && !customCategories.includes(trimmed)) {
      setCustomCategories(prev => [...prev, trimmed]);
    }
  }, [customCategories]);

  /**
   * Rename an existing custom category
   */
  const renameCustomCategory = useCallback((oldName: string, newName: string): void => {
    const trimmedNew = newName.trim();
    if (!trimmedNew || customCategories.includes(trimmedNew)) return;

    // Update category name
    setCustomCategories(prev =>
      prev.map(cat => (cat === oldName ? trimmedNew : cat))
    );

    // Update all sprites in this category
    setCustomSprites(prev =>
      prev.map(sprite =>
        sprite.userCategory === oldName
          ? { ...sprite, userCategory: trimmedNew }
          : sprite
      )
    );
  }, [customCategories]);

  /**
   * Delete a custom category (moves sprites to "My Sprites")
   */
  const deleteCustomCategory = useCallback((categoryName: string): void => {
    if (categoryName === 'My Sprites') return; // Can't delete default

    // Move sprites to default category
    setCustomSprites(prev =>
      prev.map(sprite =>
        sprite.userCategory === categoryName
          ? { ...sprite, userCategory: 'My Sprites' }
          : sprite
      )
    );

    // Remove category
    setCustomCategories(prev => prev.filter(cat => cat !== categoryName));
  }, []);

  /**
   * Toggle favorite status for a sprite
   */
  const toggleFavoriteSprite = useCallback((spriteId: string): void => {
    setFavoriteSpriteIds(prev =>
      prev.includes(spriteId)
        ? prev.filter(id => id !== spriteId)
        : [...prev, spriteId]
    );
  }, []);

  /**
   * Mark a sprite as recently used
   */
  const markSpriteAsUsed = useCallback((spriteId: string): void => {
    setRecentlyUsedSpriteIds(prev => {
      // Remove if already exists
      const filtered = prev.filter(id => id !== spriteId);
      // Add to front, limit to 10
      return [spriteId, ...filtered].slice(0, 10);
    });

    // Update lastUsed timestamp for custom sprites
    setCustomSprites(prev =>
      prev.map(sprite =>
        sprite.id === spriteId ? { ...sprite, lastUsed: Date.now() } : sprite
      )
    );
  }, []);

  /**
   * Open the upload modal
   */
  const openUploadModal = useCallback((): void => {
    console.log('openUploadModal called'); // Debug log
    setIsUploadModalOpen(true);
  }, []);

  /**
   * Close the upload modal
   */
  const closeUploadModal = useCallback((): void => {
    console.log('closeUploadModal called'); // Debug log
    setIsUploadModalOpen(false);
  }, []);

  // ============================================
  // FOCUS MODE ACTIONS
  // ============================================

  /**
   * Set focus mode directly
   */
  const setFocusMode = useCallback((mode: FocusMode): void => {
    setFocusModeState(mode);
    if (mode === 'multi') {
      // When exiting focus mode, keep the current panel in view if possible
    }
  }, []);

  /**
   * Enter focus mode on a specific panel
   */
  const enterFocusMode = useCallback((panelId: string): void => {
    const panelIndex = panels.findIndex(p => p.id === panelId);
    if (panelIndex !== -1) {
      setFocusedPanelIndex(panelIndex);
      setFocusModeState('single');
      setActivePanelId(panelId);
    }
  }, [panels]);

  /**
   * Exit focus mode and return to multi-panel view
   */
  const exitFocusMode = useCallback((): void => {
    setFocusModeState('multi');
  }, []);

  /**
   * Navigate between panels in focus mode
   */
  const navigateToPanel = useCallback((direction: PanelNavigationDirection): void => {
    if (focusMode !== 'single' || panels.length === 0) return;

    setFocusedPanelIndex(prev => {
      let newIndex: number;
      if (direction === 'prev') {
        newIndex = prev <= 0 ? panels.length - 1 : prev - 1;
      } else {
        newIndex = prev >= panels.length - 1 ? 0 : prev + 1;
      }
      
      // Also update the active panel ID
      const newPanelId = panels[newIndex]?.id;
      if (newPanelId) {
        setActivePanelId(newPanelId);
      }
      
      return newIndex;
    });
  }, [focusMode, panels]);

  /**
   * Get the currently focused panel
   */
  const getFocusedPanel = useCallback((): ComicPanel | null => {
    if (focusMode !== 'single' || panels.length === 0) return null;
    return panels[focusedPanelIndex] || null;
  }, [focusMode, panels, focusedPanelIndex]);

  // Handle edge case: if focused panel is deleted, navigate to next
  useEffect(() => {
    if (focusMode === 'single' && panels.length > 0) {
      if (focusedPanelIndex >= panels.length) {
        setFocusedPanelIndex(Math.max(0, panels.length - 1));
      }
    } else if (focusMode === 'single' && panels.length === 0) {
      // No panels left, exit focus mode
      setFocusModeState('multi');
    }
  }, [focusMode, panels.length, focusedPanelIndex]);

  /**
   * Get custom sprites filtered by user category
   */
  const getCustomSpritesByCategory = useCallback((userCategory: string): CustomSprite[] => {
    return customSprites.filter(sprite => sprite.userCategory === userCategory);
  }, [customSprites]);

  /**
   * Get favorite sprites (both built-in and custom)
   */
  const getFavoriteSprites = useCallback((): CustomSprite[] => {
    return customSprites.filter(sprite => favoriteSpriteIds.includes(sprite.id));
  }, [customSprites, favoriteSpriteIds]);

  /**
   * Get recently used sprites
   */
  const getRecentlyUsedSprites = useCallback((): CustomSprite[] => {
    return recentlyUsedSpriteIds
      .map(id => customSprites.find(sprite => sprite.id === id))
      .filter((sprite): sprite is CustomSprite => sprite !== undefined);
  }, [customSprites, recentlyUsedSpriteIds]);

  /**
   * Check if a sprite is favorited
   */
  const isFavorite = useCallback((spriteId: string): boolean => {
    return favoriteSpriteIds.includes(spriteId);
  }, [favoriteSpriteIds]);

  /**
   * Get custom assets by their target category
   * This allows filtering custom assets to show in their respective tabs
   */
  const getCustomAssetsByTargetCategory = useCallback((category: CustomAssetCategory): CustomSprite[] => {
    return filterCustomAssetsByCategory(customSprites, category);
  }, [customSprites]);

  /**
   * Get all custom assets for a specific category, supporting legacy 'characters' as default
   */
  const getCustomAssetsForCategory = useCallback((category: CustomAssetCategory): CustomSprite[] => {
    return customSprites.filter(sprite => {
      // If targetCategory is set, use it
      if (sprite.targetCategory) {
        return sprite.targetCategory === category;
      }
      // Legacy sprites without targetCategory default to 'characters'
      return category === 'characters';
    });
  }, [customSprites]);

  // ============================================
  // COMIC METADATA ACTIONS
  // ============================================

  /**
   * Update comic metadata
   */
  const updateComicMetadata = useCallback((updates: Partial<ComicMetadata>) => {
    setComic(prev => ({
      ...prev,
      metadata: {
        ...prev.metadata,
        ...updates,
        modifiedAt: Date.now(),
      },
    }));
  }, []);

  // ============================================
  // PAGE MANAGEMENT ACTIONS
  // ============================================

  /**
   * Add a new page to the comic
   */
  const addPage = useCallback((
    layout: PageLayout = DEFAULT_PAGE_LAYOUT,
    insertAfterPageId?: string
  ): ComicPage => {
    const newPage = createPage(comic.pages.length + 1, layout);
    
    setComic(prev => {
      let newPages: ComicPage[];
      
      if (insertAfterPageId) {
        const insertIndex = prev.pages.findIndex(p => p.id === insertAfterPageId);
        if (insertIndex !== -1) {
          newPages = [
            ...prev.pages.slice(0, insertIndex + 1),
            newPage,
            ...prev.pages.slice(insertIndex + 1),
          ];
        } else {
          newPages = [...prev.pages, newPage];
        }
      } else {
        newPages = [...prev.pages, newPage];
      }
      
      // Renumber pages
      newPages = newPages.map((page, index) => ({
        ...page,
        pageNumber: index + 1,
      }));
      
      return {
        ...prev,
        pages: newPages,
        metadata: {
          ...prev.metadata,
          modifiedAt: Date.now(),
        },
      };
    });
    
    // Navigate to the new page
    setCurrentPageId(newPage.id);
    
    return newPage;
  }, [comic.pages.length]);

  /**
   * Delete a page from the comic
   */
  const deletePage = useCallback((pageId: string) => {
    setComic(prev => {
      if (prev.pages.length <= 1) {
        // Can't delete the last page
        return prev;
      }
      
      const pageIndex = prev.pages.findIndex(p => p.id === pageId);
      if (pageIndex === -1) return prev;
      
      const newPages = prev.pages
        .filter(p => p.id !== pageId)
        .map((page, index) => ({
          ...page,
          pageNumber: index + 1,
        }));
      
      return {
        ...prev,
        pages: newPages,
        metadata: {
          ...prev.metadata,
          modifiedAt: Date.now(),
        },
      };
    });
    
    // If the deleted page was the current page, navigate to adjacent page
    if (currentPageId === pageId) {
      const pageIndex = comic.pages.findIndex(p => p.id === pageId);
      const newCurrentPage = comic.pages[pageIndex - 1] || comic.pages[pageIndex + 1];
      if (newCurrentPage) {
        setCurrentPageId(newCurrentPage.id);
      }
    }
  }, [currentPageId, comic.pages]);

  /**
   * Duplicate a page
   */
  const duplicatePageAction = useCallback((pageId: string): ComicPage | null => {
    const page = comic.pages.find(p => p.id === pageId);
    if (!page) return null;
    
    const newPage = duplicatePage(page, comic.pages.length + 1);
    
    setComic(prev => {
      const pageIndex = prev.pages.findIndex(p => p.id === pageId);
      const newPages = [
        ...prev.pages.slice(0, pageIndex + 1),
        newPage,
        ...prev.pages.slice(pageIndex + 1),
      ].map((page, index) => ({
        ...page,
        pageNumber: index + 1,
      }));
      
      return {
        ...prev,
        pages: newPages,
        metadata: {
          ...prev.metadata,
          modifiedAt: Date.now(),
        },
      };
    });
    
    return newPage;
  }, [comic.pages]);

  /**
   * Reorder pages
   */
  const reorderPagesAction = useCallback((fromIndex: number, toIndex: number) => {
    setComic(prev => ({
      ...prev,
      pages: reorderPages(prev.pages, fromIndex, toIndex),
      metadata: {
        ...prev.metadata,
        modifiedAt: Date.now(),
      },
    }));
  }, []);

  /**
   * Update page properties
   */
  const updatePage = useCallback((
    pageId: string,
    updates: Partial<Omit<ComicPage, 'id' | 'panels'>>
  ) => {
    setComic(prev => ({
      ...prev,
      pages: prev.pages.map(page =>
        page.id === pageId
          ? { ...page, ...updates, modifiedAt: Date.now() }
          : page
      ),
      metadata: {
        ...prev.metadata,
        modifiedAt: Date.now(),
      },
    }));
  }, []);

  /**
   * Set page layout (and optionally regenerate panels)
   */
  const setPageLayout = useCallback((pageId: string, layout: PageLayout) => {
    setComic(prev => ({
      ...prev,
      pages: prev.pages.map(page =>
        page.id === pageId
          ? { 
              ...page, 
              layout,
              // Optionally: regenerate panels for new layout
              // panels: createPanelsForLayout(layout),
              modifiedAt: Date.now(),
            }
          : page
      ),
      metadata: {
        ...prev.metadata,
        modifiedAt: Date.now(),
      },
    }));
  }, []);

  /**
   * Set page status
   */
  const setPageStatus = useCallback((pageId: string, status: PageStatus) => {
    updatePage(pageId, { status });
  }, [updatePage]);

  // ============================================
  // PAGE NAVIGATION ACTIONS
  // ============================================

  /**
   * Navigate to a specific page by ID
   */
  const goToPage = useCallback((pageId: string) => {
    if (comic.pages.some(p => p.id === pageId)) {
      setCurrentPageId(pageId);
      setSelectedElement(null);
      setActivePanelId(null);
    }
  }, [comic.pages]);

  /**
   * Navigate to a page by number
   */
  const goToPageByNumber = useCallback((pageNumber: number) => {
    const page = comic.pages.find(p => p.pageNumber === pageNumber);
    if (page) {
      goToPage(page.id);
    }
  }, [comic.pages, goToPage]);

  /**
   * Navigate to previous/next page
   */
  const navigatePage = useCallback((direction: PageNavigationDirection) => {
    const currentIndex = comic.pages.findIndex(p => p.id === currentPageId);
    if (currentIndex === -1) return;
    
    let newIndex: number;
    switch (direction) {
      case 'prev':
        newIndex = Math.max(0, currentIndex - 1);
        break;
      case 'next':
        newIndex = Math.min(comic.pages.length - 1, currentIndex + 1);
        break;
      case 'first':
        newIndex = 0;
        break;
      case 'last':
        newIndex = comic.pages.length - 1;
        break;
      default:
        return;
    }
    
    const newPage = comic.pages[newIndex];
    if (newPage && newPage.id !== currentPageId) {
      goToPage(newPage.id);
    }
  }, [comic.pages, currentPageId, goToPage]);

  // ============================================
  // PAGE GETTERS
  // ============================================

  const getPageByIdFn = useCallback((pageId: string): ComicPage | undefined => {
    return comic.pages.find(p => p.id === pageId);
  }, [comic.pages]);

  const getPageByNumber = useCallback((pageNumber: number): ComicPage | undefined => {
    return comic.pages.find(p => p.pageNumber === pageNumber);
  }, [comic.pages]);

  const getTotalPages = useCallback((): number => {
    return comic.pages.length;
  }, [comic.pages.length]);

  const getCurrentPageNumber = useCallback((): number => {
    return currentPage?.pageNumber || 1;
  }, [currentPage]);

  // ============================================
  // COMIC PANEL ACTIONS (NOW PAGE-AWARE)
  // ============================================

  /**
   * Helper to update panels on the current page
   */
  const updateCurrentPagePanels = useCallback((
    updater: (panels: ComicPanel[]) => ComicPanel[]
  ) => {
    setComic(prev => ({
      ...prev,
      pages: prev.pages.map(page =>
        page.id === currentPageId
          ? { 
              ...page, 
              panels: updater(page.panels),
              modifiedAt: Date.now(),
            }
          : page
      ),
      metadata: {
        ...prev.metadata,
        modifiedAt: Date.now(),
      },
    }));
  }, [currentPageId]);

  const addElementToPanel = useCallback((panelId: string, asset: Asset, x: number, y: number) => {
    // Check if this asset is a background (built-in OR custom with targetCategory = 'backgrounds')
    const isBackground = asset.category === 'backgrounds' || 
      (isCustomSprite(asset) && (asset as CustomSprite).targetCategory === 'backgrounds');

    // If it's a background, set as panel background instead of adding as element
    if (isBackground) {
      updateCurrentPagePanels(prev => prev.map(panel => {
        if (panel.id === panelId) {
          // For custom backgrounds, store a special ID format that includes the dataUrl reference
          const bgId = isCustomSprite(asset) ? asset.id : asset.id;
          return { 
            ...panel, 
            backgroundId: bgId,
            // Reset background settings when applying new background
            backgroundSettings: {
              ...DEFAULT_BACKGROUND_SETTINGS,
              imageId: bgId,
            },
          };
        }
        return panel;
      }));
      markSpriteAsUsed(asset.id);
      return null; // No element created for backgrounds
    }

    // Determine actual category for sizing (check targetCategory for custom assets)
    const effectiveCategory = isCustomSprite(asset) 
      ? (asset as CustomSprite).targetCategory || 'characters'
      : asset.category;

    const newElement: PlacedElement = {
      id: `element-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      assetId: asset.id,
      asset,
      x,
      y,
      width: effectiveCategory === 'characters' ? 30 : effectiveCategory === 'props' ? 20 : effectiveCategory === 'bubbles' ? 25 : effectiveCategory === 'effects' ? 25 : 20,
      height: effectiveCategory === 'characters' ? 40 : effectiveCategory === 'props' ? 20 : effectiveCategory === 'bubbles' ? 20 : effectiveCategory === 'effects' ? 25 : 20,
      rotation: 0,
      zIndex: 10,
      animation: asset.defaultAnimation || 'none',
      text: effectiveCategory === 'bubbles' ? 'Type here...' : undefined,
    };

    updateCurrentPagePanels(prev => prev.map(panel => {
      if (panel.id === panelId) {
        return { ...panel, elements: [...panel.elements, newElement] };
      }
      return panel;
    }));

    // Mark sprite as used
    markSpriteAsUsed(asset.id);

    return newElement.id;
  }, [markSpriteAsUsed, updateCurrentPagePanels]);

  const updateElement = useCallback((panelId: string, elementId: string, updates: Partial<PlacedElement>) => {
    updateCurrentPagePanels(prev => prev.map(panel => {
      if (panel.id === panelId) {
        return {
          ...panel,
          elements: panel.elements.map(el =>
            el.id === elementId ? { ...el, ...updates } : el
          ),
        };
      }
      return panel;
    }));
  }, [updateCurrentPagePanels]);

  const deleteElement = useCallback((panelId: string, elementId: string) => {
    updateCurrentPagePanels(prev => prev.map(panel => {
      if (panel.id === panelId) {
        return {
          ...panel,
          elements: panel.elements.filter(el => el.id !== elementId),
        };
      }
      return panel;
    }));
    setSelectedElement(null);
  }, [updateCurrentPagePanels]);

  const clearPanel = useCallback((panelId: string) => {
    updateCurrentPagePanels(prev => prev.map(panel => {
      if (panel.id === panelId) {
        return { ...panel, elements: [], backgroundId: undefined };
      }
      return panel;
    }));
    setSelectedElement(null);
  }, [updateCurrentPagePanels]);

  const duplicateElement = useCallback((panelId: string, elementId: string) => {
    updateCurrentPagePanels(prev => prev.map(panel => {
      if (panel.id === panelId) {
        const element = panel.elements.find(el => el.id === elementId);
        if (element) {
          const duplicated: PlacedElement = {
            ...element,
            id: `element-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            x: element.x + 5,
            y: element.y + 5,
          };
          return { ...panel, elements: [...panel.elements, duplicated] };
        }
      }
      return panel;
    }));
  }, [updateCurrentPagePanels]);

  const bringForward = useCallback((panelId: string, elementId: string) => {
    updateCurrentPagePanels(prev => prev.map(panel => {
      if (panel.id === panelId) {
        const maxZ = Math.max(...panel.elements.map(el => el.zIndex));
        return {
          ...panel,
          elements: panel.elements.map(el =>
            el.id === elementId ? { ...el, zIndex: maxZ + 1 } : el
          ),
        };
      }
      return panel;
    }));
  }, [updateCurrentPagePanels]);

  const sendBackward = useCallback((panelId: string, elementId: string) => {
    updateCurrentPagePanels(prev => prev.map(panel => {
      if (panel.id === panelId) {
        const minZ = Math.min(...panel.elements.map(el => el.zIndex));
        return {
          ...panel,
          elements: panel.elements.map(el =>
            el.id === elementId ? { ...el, zIndex: Math.max(1, minZ - 1) } : el
          ),
        };
      }
      return panel;
    }));
  }, [updateCurrentPagePanels]);

  const setElementAnimation = useCallback((panelId: string, elementId: string, animation: AnimationType) => {
    updateElement(panelId, elementId, { animation });
  }, [updateElement]);

  const setElementText = useCallback((panelId: string, elementId: string, text: string) => {
    updateElement(panelId, elementId, { text });
  }, [updateElement]);

  const getSelectedElement = useCallback((): PlacedElement | null => {
    if (!selectedElement) return null;
    const panel = panels.find(p => p.id === selectedElement.panelId);
    return panel?.elements.find(el => el.id === selectedElement.elementId) || null;
  }, [panels, selectedElement]);

  const addPanel = useCallback((overrides?: Partial<Omit<ComicPanel, 'id' | 'elements'>>) => {
    const newPanel = createPanel(overrides);
    updateCurrentPagePanels(prev => [...prev, newPanel]);
  }, [updateCurrentPagePanels]);

  const removePanel = useCallback((panelId: string) => {
    updateCurrentPagePanels(prev => prev.filter(p => p.id !== panelId));
    if (activePanelId === panelId) {
      setActivePanelId(null);
    }
  }, [activePanelId, updateCurrentPagePanels]);

  // ============================================
  // PANEL RESIZING ACTIONS
  // ============================================

  /**
   * Get a panel by ID
   */
  const getPanelById = useCallback((panelId: string): ComicPanel | undefined => {
    return panels.find(p => p.id === panelId);
  }, [panels]);

  /**
   * Resize a panel with optional aspect ratio maintenance
   */
  const resizePanel = useCallback((
    panelId: string,
    width: number,
    height: number,
    maintainRatio: boolean = false
  ) => {
    updateCurrentPagePanels(prev => prev.map(panel => {
      if (panel.id !== panelId) return panel;

      let newWidth = width;
      let newHeight = height;

      // If aspect ratio is locked or maintainRatio is true, calculate proportional dimensions
      if (panel.aspectRatioLocked || maintainRatio) {
        const currentAspect = panel.width / panel.height;
        // Determine which dimension changed more
        const widthDelta = Math.abs(width - panel.width);
        const heightDelta = Math.abs(height - panel.height);

        if (widthDelta >= heightDelta) {
          // Width changed more, adjust height
          newHeight = width / currentAspect;
        } else {
          // Height changed more, adjust width
          newWidth = height * currentAspect;
        }
      }

      // Validate against constraints
      const validated = validatePanelDimensions(newWidth, newHeight, panel.constraints);

      return {
        ...panel,
        width: validated.width,
        height: validated.height,
        presetRatio: 'custom' as PanelPresetRatio, // Resizing manually sets to custom
      };
    }));
  }, [updateCurrentPagePanels]);

  /**
   * Toggle aspect ratio lock for a panel
   */
  const setPanelAspectRatioLocked = useCallback((panelId: string, locked: boolean) => {
    updateCurrentPagePanels(prev => prev.map(panel => 
      panel.id === panelId 
        ? { ...panel, aspectRatioLocked: locked }
        : panel
    ));
  }, [updateCurrentPagePanels]);

  /**
   * Apply a preset aspect ratio to a panel
   */
  const applyPresetRatio = useCallback((
    panelId: string,
    preset: PanelPresetRatio,
    customRatio?: number
  ) => {
    updateCurrentPagePanels(prev => prev.map(panel => {
      if (panel.id !== panelId) return panel;

      // Calculate new dimensions based on preset
      const { width, height } = calculatePresetDimensions(
        preset,
        panel.width,
        customRatio
      );

      // Validate against constraints
      const validated = validatePanelDimensions(width, height, panel.constraints);

      return {
        ...panel,
        width: validated.width,
        height: validated.height,
        presetRatio: preset,
        customAspectRatio: preset === 'custom' ? customRatio : undefined,
        aspectRatioLocked: preset !== 'custom', // Lock ratio for presets
      };
    }));
  }, [updateCurrentPagePanels]);

  /**
   * Reset a panel to default square size
   */
  const resetPanelSize = useCallback((panelId: string) => {
    updateCurrentPagePanels(prev => prev.map(panel => 
      panel.id === panelId
        ? {
            ...panel,
            width: DEFAULT_PANEL_VALUES.width,
            height: DEFAULT_PANEL_VALUES.height,
            aspectRatioLocked: DEFAULT_PANEL_VALUES.aspectRatioLocked,
            presetRatio: DEFAULT_PANEL_VALUES.presetRatio,
            customAspectRatio: undefined,
            positionX: DEFAULT_PANEL_VALUES.positionX,
            positionY: DEFAULT_PANEL_VALUES.positionY,
          }
        : panel
    ));
  }, [updateCurrentPagePanels]);

  /**
   * Reposition a panel in the layout
   */
  const repositionPanel = useCallback((panelId: string, positionX: number, positionY: number) => {
    updateCurrentPagePanels(prev => prev.map(panel => 
      panel.id === panelId
        ? {
            ...panel,
            positionX: Math.max(0, Math.min(100 - panel.width, positionX)),
            positionY: Math.max(0, Math.min(100 - panel.height, positionY)),
          }
        : panel
    ));
  }, [updateCurrentPagePanels]);

  /**
   * Set the background scale mode for a panel (legacy support)
   */
  const setPanelBackgroundScaleMode = useCallback((panelId: string, mode: BackgroundScaleMode) => {
    updateCurrentPagePanels(prev => prev.map(panel => 
      panel.id === panelId
        ? { 
            ...panel, 
            backgroundScaleMode: mode,
            backgroundSettings: {
              ...DEFAULT_BACKGROUND_SETTINGS,
              ...panel.backgroundSettings,
              scaleMode: mode,
            }
          }
        : panel
    ));
  }, [updateCurrentPagePanels]);

  /**
   * Update comprehensive background settings for a panel
   */
  const updatePanelBackgroundSettings = useCallback((
    panelId: string, 
    settings: Partial<PanelBackgroundSettings>
  ) => {
    updateCurrentPagePanels(prev => prev.map(panel => {
      if (panel.id !== panelId) return panel;
      
      const currentSettings = panel.backgroundSettings || DEFAULT_BACKGROUND_SETTINGS;
      const newSettings = { ...currentSettings, ...settings };
      
      return {
        ...panel,
        backgroundSettings: newSettings,
        // Keep legacy field in sync
        backgroundScaleMode: newSettings.scaleMode,
      };
    }));
  }, [updateCurrentPagePanels]);

  /**
   * Reset background settings to defaults
   */
  const resetPanelBackgroundSettings = useCallback((panelId: string) => {
    updateCurrentPagePanels(prev => prev.map(panel => 
      panel.id === panelId
        ? { 
            ...panel, 
            backgroundSettings: { 
              ...DEFAULT_BACKGROUND_SETTINGS,
              imageId: panel.backgroundId, // Keep the current background image
            },
            backgroundScaleMode: 'cover',
          }
        : panel
    ));
  }, [updateCurrentPagePanels]);

  /**
   * Auto-arrange all panels to prevent overlap
   * Uses a simple row-based layout algorithm
   */
  const autoArrangePanels = useCallback(() => {
    updateCurrentPagePanels(prev => {
      const arranged: ComicPanel[] = [];
      let currentRow = 0;
      let currentX = 0;
      let rowHeight = 0;
      const gap = 2; // 2% gap between panels

      prev.forEach((panel, index) => {
        // Check if panel fits in current row
        if (currentX + panel.width > 100) {
          // Move to next row
          currentRow += rowHeight + gap;
          currentX = 0;
          rowHeight = 0;
        }

        // Position the panel
        arranged.push({
          ...panel,
          positionX: currentX,
          positionY: currentRow,
        });

        // Update tracking variables
        currentX += panel.width + gap;
        rowHeight = Math.max(rowHeight, panel.height);
      });

      return arranged;
    });
  }, [updateCurrentPagePanels]);

  // ============================================
  // CONTEXT VALUE
  // ============================================

  const value: ComicStoreState = {
    // Multi-page comic state
    comic,
    currentPageId,
    currentPage,
    
    // Current page's panels (convenience accessor)
    panels,
    
    // View state
    viewMode,
    selectedElement,
    activePanelId,

    // Focus mode state
    focusMode,
    focusedPanelIndex,

    // Custom sprite state
    customSprites,
    customCategories,
    favoriteSpriteIds,
    recentlyUsedSpriteIds,
    uploadConfig,
    isUploadModalOpen,

    // Comic metadata actions
    updateComicMetadata,
    
    // Page management actions
    addPage,
    deletePage,
    duplicatePageAction,
    reorderPagesAction,
    updatePage,
    setPageLayout,
    setPageStatus,
    
    // Page navigation actions
    goToPage,
    goToPageByNumber,
    navigatePage,
    
    // Page getters
    getPageById: getPageByIdFn,
    getPageByNumber,
    getTotalPages,
    getCurrentPageNumber,

    // Panel actions
    setViewMode,
    setSelectedElement,
    setActivePanelId,
    addElementToPanel,
    updateElement,
    deleteElement,
    clearPanel,
    duplicateElement,
    bringForward,
    sendBackward,
    setElementAnimation,
    setElementText,
    getSelectedElement,
    addPanel,
    removePanel,

    // Panel resizing actions
    resizePanel,
    setPanelAspectRatioLocked,
    applyPresetRatio,
    resetPanelSize,
    repositionPanel,
    setPanelBackgroundScaleMode,
    updatePanelBackgroundSettings,
    resetPanelBackgroundSettings,
    autoArrangePanels,
    getPanelById,

    // Focus mode actions
    setFocusMode,
    enterFocusMode,
    exitFocusMode,
    navigateToPanel,
    setFocusedPanelIndex,
    getFocusedPanel,

    // Custom sprite actions
    uploadCustomSprite,
    updateCustomSprite,
    deleteCustomSprite,
    addCustomCategory,
    renameCustomCategory,
    deleteCustomCategory,
    toggleFavoriteSprite,
    markSpriteAsUsed,
    openUploadModal,
    closeUploadModal,

    // Custom sprite getters
    getCustomSpritesByCategory,
    getCustomAssetsByTargetCategory,
    getCustomAssetsForCategory,
    getFavoriteSprites,
    getRecentlyUsedSprites,
    isFavorite,
  };

  return (
    <ComicStoreContext.Provider value={value}>
      {children}
    </ComicStoreContext.Provider>
  );
};

// ============================================
// HOOK TO USE THE STORE
// ============================================

export const useComicStore = (): ComicStoreState => {
  const context = useContext(ComicStoreContext);
  if (!context) {
    throw new Error('useComicStore must be used within a ComicStoreProvider');
  }
  return context;
};
