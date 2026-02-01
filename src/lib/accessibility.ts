/**
 * Accessibility Utilities
 * ARIA labels, keyboard navigation, screen reader support, and high contrast mode
 */

import { useCallback, useEffect, useRef, useState } from 'react';

// ============================================
// ARIA LABEL GENERATORS
// ============================================

export const ariaLabels = {
  /**
   * Generate ARIA label for a custom sprite
   */
  sprite: (name: string, options?: {
    category?: string;
    isFavorite?: boolean;
    isRecentlyUsed?: boolean;
    tags?: string[];
  }): string => {
    const parts = [`Custom sprite: ${name}`];
    
    if (options?.category) {
      parts.push(`Category: ${options.category}`);
    }
    if (options?.isFavorite) {
      parts.push('Favorited');
    }
    if (options?.isRecentlyUsed) {
      parts.push('Recently used');
    }
    if (options?.tags?.length) {
      parts.push(`Tags: ${options.tags.join(', ')}`);
    }
    
    return parts.join('. ');
  },

  /**
   * Generate ARIA label for upload dropzone
   */
  dropzone: (isDragging: boolean, fileCount: number): string => {
    if (isDragging) {
      return 'Drop files here to upload';
    }
    if (fileCount > 0) {
      return `Upload area. ${fileCount} file${fileCount !== 1 ? 's' : ''} selected. Click or drop more files to add.`;
    }
    return 'Upload area. Click to select files or drag and drop images here.';
  },

  /**
   * Generate ARIA label for upload progress
   */
  uploadProgress: (fileName: string, progress: number, status: string): string => {
    return `${fileName}: ${status}. ${progress}% complete.`;
  },

  /**
   * Generate ARIA label for storage indicator
   */
  storage: (usedMB: number, maxMB: number): string => {
    const percentage = Math.round((usedMB / maxMB) * 100);
    return `Storage usage: ${usedMB.toFixed(1)} megabytes of ${maxMB} megabytes used. ${percentage}% full.`;
  },

  /**
   * Generate ARIA label for category filter
   */
  categoryFilter: (selected: string, totalSprites: number): string => {
    return `Category filter. Currently showing ${selected}. ${totalSprites} sprites available.`;
  },

  /**
   * Generate ARIA label for search input
   */
  searchInput: (query: string, resultCount: number): string => {
    if (!query) {
      return 'Search sprites. Type to filter sprites by name or tags.';
    }
    return `Search results for "${query}": ${resultCount} sprite${resultCount !== 1 ? 's' : ''} found.`;
  },

  /**
   * Generate ARIA label for favorite button
   */
  favoriteButton: (spriteName: string, isFavorite: boolean): string => {
    return isFavorite 
      ? `Remove ${spriteName} from favorites`
      : `Add ${spriteName} to favorites`;
  },

  /**
   * Generate ARIA label for delete button
   */
  deleteButton: (spriteName: string): string => {
    return `Delete sprite: ${spriteName}. This action cannot be undone.`;
  },

  /**
   * Generate ARIA label for editing tools
   */
  slider: (name: string, value: number, min: number, max: number): string => {
    return `${name}: ${value}. Range: ${min} to ${max}. Use arrow keys to adjust.`;
  },
};

// ============================================
// KEYBOARD NAVIGATION
// ============================================

export interface KeyboardNavigationOptions {
  items: string[];
  currentIndex: number;
  columns?: number;
  loop?: boolean;
  onNavigate: (index: number) => void;
  onSelect?: (index: number) => void;
  onEscape?: () => void;
}

/**
 * Handle keyboard navigation for grids and lists
 */
export function handleGridKeyNavigation(
  event: React.KeyboardEvent,
  options: KeyboardNavigationOptions
): void {
  const { items, currentIndex, columns = 1, loop = true, onNavigate, onSelect, onEscape } = options;
  
  const totalItems = items.length;
  if (totalItems === 0) return;

  let newIndex = currentIndex;

  switch (event.key) {
    case 'ArrowRight':
      event.preventDefault();
      newIndex = currentIndex + 1;
      if (newIndex >= totalItems) {
        newIndex = loop ? 0 : totalItems - 1;
      }
      break;

    case 'ArrowLeft':
      event.preventDefault();
      newIndex = currentIndex - 1;
      if (newIndex < 0) {
        newIndex = loop ? totalItems - 1 : 0;
      }
      break;

    case 'ArrowDown':
      event.preventDefault();
      newIndex = currentIndex + columns;
      if (newIndex >= totalItems) {
        newIndex = loop ? currentIndex % columns : currentIndex;
      }
      break;

    case 'ArrowUp':
      event.preventDefault();
      newIndex = currentIndex - columns;
      if (newIndex < 0) {
        newIndex = loop 
          ? totalItems - (columns - (currentIndex % columns))
          : currentIndex;
      }
      break;

    case 'Home':
      event.preventDefault();
      newIndex = 0;
      break;

    case 'End':
      event.preventDefault();
      newIndex = totalItems - 1;
      break;

    case 'Enter':
    case ' ':
      event.preventDefault();
      onSelect?.(currentIndex);
      return;

    case 'Escape':
      event.preventDefault();
      onEscape?.();
      return;

    default:
      return;
  }

  if (newIndex !== currentIndex) {
    onNavigate(newIndex);
  }
}

/**
 * Hook for roving tabindex pattern
 */
export function useRovingTabIndex<T extends HTMLElement>(
  items: any[],
  options: {
    columns?: number;
    loop?: boolean;
    onSelect?: (index: number) => void;
  } = {}
) {
  const [focusedIndex, setFocusedIndex] = useState(0);
  const containerRef = useRef<T>(null);

  const getTabIndex = useCallback((index: number): number => {
    return index === focusedIndex ? 0 : -1;
  }, [focusedIndex]);

  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    handleGridKeyNavigation(event, {
      items,
      currentIndex: focusedIndex,
      columns: options.columns,
      loop: options.loop ?? true,
      onNavigate: setFocusedIndex,
      onSelect: options.onSelect,
    });
  }, [items, focusedIndex, options]);

  // Focus the item when focusedIndex changes
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const focusableElements = container.querySelectorAll('[role="gridcell"], [role="option"], [role="listitem"]');
    const element = focusableElements[focusedIndex] as HTMLElement;
    element?.focus();
  }, [focusedIndex]);

  return {
    focusedIndex,
    setFocusedIndex,
    getTabIndex,
    handleKeyDown,
    containerRef,
  };
}

// ============================================
// SCREEN READER ANNOUNCEMENTS
// ============================================

let announceTimeout: NodeJS.Timeout | null = null;
let liveRegion: HTMLElement | null = null;

/**
 * Initialize the live region for announcements
 */
function initLiveRegion(): HTMLElement {
  if (liveRegion) return liveRegion;

  liveRegion = document.createElement('div');
  liveRegion.setAttribute('role', 'status');
  liveRegion.setAttribute('aria-live', 'polite');
  liveRegion.setAttribute('aria-atomic', 'true');
  liveRegion.className = 'sr-only';
  liveRegion.style.cssText = `
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  `;
  document.body.appendChild(liveRegion);

  return liveRegion;
}

/**
 * Announce a message to screen readers
 */
export function announce(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
  const region = initLiveRegion();
  
  // Clear any pending announcements
  if (announceTimeout) {
    clearTimeout(announceTimeout);
  }

  // Set priority
  region.setAttribute('aria-live', priority);
  
  // Clear and set message (needed for some screen readers to re-announce)
  region.textContent = '';
  
  // Small delay to ensure screen readers pick up the change
  announceTimeout = setTimeout(() => {
    region.textContent = message;
  }, 50);
}

/**
 * Announce upload status
 */
export function announceUploadStatus(status: 'started' | 'progress' | 'complete' | 'error', details?: string): void {
  const messages = {
    started: 'Upload started',
    progress: `Upload in progress${details ? `: ${details}` : ''}`,
    complete: `Upload complete${details ? `: ${details}` : ''}`,
    error: `Upload failed${details ? `: ${details}` : ''}`,
  };

  announce(messages[status], status === 'error' ? 'assertive' : 'polite');
}

/**
 * Announce search results
 */
export function announceSearchResults(count: number, query: string): void {
  if (!query) {
    announce('Search cleared. Showing all sprites.');
  } else if (count === 0) {
    announce(`No sprites found for "${query}"`);
  } else {
    announce(`Found ${count} sprite${count !== 1 ? 's' : ''} matching "${query}"`);
  }
}

// ============================================
// FOCUS MANAGEMENT
// ============================================

/**
 * Focus trap for modals and dialogs
 */
export function useFocusTrap(isActive: boolean) {
  const containerRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isActive) return;

    // Store current focus
    previousFocus.current = document.activeElement as HTMLElement;

    const container = containerRef.current;
    if (!container) return;

    // Get focusable elements
    const getFocusableElements = () => {
      return container.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
    };

    // Focus first element
    const focusableElements = getFocusableElements();
    if (focusableElements.length > 0) {
      focusableElements[0].focus();
    }

    // Handle Tab key
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;

      const elements = getFocusableElements();
      const firstElement = elements[0];
      const lastElement = elements[elements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      // Restore focus
      previousFocus.current?.focus();
    };
  }, [isActive]);

  return containerRef;
}

/**
 * Skip to main content link
 */
export function SkipLink({ targetId }: { targetId: string }) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded font-comic"
    >
      Skip to main content
    </a>
  );
}

// ============================================
// HIGH CONTRAST MODE
// ============================================

/**
 * Hook to detect high contrast mode
 */
export function useHighContrastMode(): boolean {
  const [isHighContrast, setIsHighContrast] = useState(false);

  useEffect(() => {
    // Check for forced-colors media query (Windows High Contrast Mode)
    const mediaQuery = window.matchMedia('(forced-colors: active)');
    
    setIsHighContrast(mediaQuery.matches);

    const handler = (event: MediaQueryListEvent) => {
      setIsHighContrast(event.matches);
    };

    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  return isHighContrast;
}

/**
 * Hook to detect reduced motion preference
 */
export function useReducedMotion(): boolean {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    
    setReducedMotion(mediaQuery.matches);

    const handler = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
    };

    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  return reducedMotion;
}

// ============================================
// ACCESSIBLE ICONS
// ============================================

/**
 * Visually hidden text for screen readers
 */
export function VisuallyHidden({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        position: 'absolute',
        width: '1px',
        height: '1px',
        padding: 0,
        margin: '-1px',
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)',
        whiteSpace: 'nowrap',
        border: 0,
      }}
    >
      {children}
    </span>
  );
}

/**
 * Accessible icon with screen reader text
 */
export function AccessibleIcon({ 
  icon: Icon, 
  label,
  className,
}: { 
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  className?: string;
}) {
  return (
    <span role="img" aria-label={label}>
      <Icon className={className} aria-hidden="true" />
    </span>
  );
}

// ============================================
// FORM ACCESSIBILITY
// ============================================

/**
 * Generate unique IDs for form fields
 */
let idCounter = 0;
export function useFormFieldId(prefix: string = 'field'): string {
  const [id] = useState(() => `${prefix}-${++idCounter}`);
  return id;
}

/**
 * Form field with proper ARIA attributes
 */
export function getFormFieldProps(
  id: string,
  label: string,
  options: {
    required?: boolean;
    error?: string;
    description?: string;
  } = {}
) {
  const describedBy: string[] = [];
  
  if (options.description) {
    describedBy.push(`${id}-description`);
  }
  if (options.error) {
    describedBy.push(`${id}-error`);
  }

  return {
    input: {
      id,
      'aria-label': label,
      'aria-required': options.required,
      'aria-invalid': !!options.error,
      'aria-describedby': describedBy.length > 0 ? describedBy.join(' ') : undefined,
    },
    label: {
      htmlFor: id,
    },
    error: options.error ? {
      id: `${id}-error`,
      role: 'alert',
    } : null,
    description: options.description ? {
      id: `${id}-description`,
    } : null,
  };
}
