import { useState, useEffect, useRef, useMemo, useCallback } from 'react';

interface VirtualScrollOptions {
  itemHeight: number;
  containerHeight: number;
  overscan?: number; // Extra items to render above/below viewport
}

interface VirtualScrollResult<T> {
  virtualItems: Array<{
    index: number;
    item: T;
    style: React.CSSProperties;
  }>;
  totalHeight: number;
  containerRef: React.RefObject<HTMLDivElement>;
  scrollToIndex: (index: number) => void;
}

/**
 * Custom hook for virtual scrolling of large lists
 * Renders only visible items plus overscan buffer
 */
export function useVirtualScroll<T>(
  items: T[],
  options: VirtualScrollOptions
): VirtualScrollResult<T> {
  const { itemHeight, containerHeight, overscan = 3 } = options;
  
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  
  // Calculate visible range
  const visibleRange = useMemo(() => {
    const start = Math.floor(scrollTop / itemHeight);
    const visibleCount = Math.ceil(containerHeight / itemHeight);
    
    return {
      start: Math.max(0, start - overscan),
      end: Math.min(items.length, start + visibleCount + overscan),
    };
  }, [scrollTop, itemHeight, containerHeight, items.length, overscan]);
  
  // Create virtual items with positioning
  const virtualItems = useMemo(() => {
    const result = [];
    
    for (let i = visibleRange.start; i < visibleRange.end; i++) {
      result.push({
        index: i,
        item: items[i],
        style: {
          position: 'absolute' as const,
          top: i * itemHeight,
          left: 0,
          right: 0,
          height: itemHeight,
        },
      });
    }
    
    return result;
  }, [items, visibleRange, itemHeight]);
  
  // Handle scroll events
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    const handleScroll = () => {
      setScrollTop(container.scrollTop);
    };
    
    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);
  
  // Scroll to specific index
  const scrollToIndex = useCallback((index: number) => {
    const container = containerRef.current;
    if (!container) return;
    
    container.scrollTop = index * itemHeight;
  }, [itemHeight]);
  
  return {
    virtualItems,
    totalHeight: items.length * itemHeight,
    containerRef,
    scrollToIndex,
  };
}

/**
 * Grid-based virtual scrolling for grid layouts
 */
interface VirtualGridOptions {
  itemWidth: number;
  itemHeight: number;
  containerWidth: number;
  containerHeight: number;
  gap?: number;
  overscan?: number;
}

interface VirtualGridResult<T> {
  virtualItems: Array<{
    index: number;
    item: T;
    style: React.CSSProperties;
  }>;
  totalHeight: number;
  columns: number;
  containerRef: React.RefObject<HTMLDivElement>;
  scrollToIndex: (index: number) => void;
}

export function useVirtualGrid<T>(
  items: T[],
  options: VirtualGridOptions
): VirtualGridResult<T> {
  const { 
    itemWidth, 
    itemHeight, 
    containerWidth, 
    containerHeight, 
    gap = 8,
    overscan = 2 
  } = options;
  
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  
  // Calculate columns
  const columns = useMemo(() => {
    return Math.max(1, Math.floor((containerWidth + gap) / (itemWidth + gap)));
  }, [containerWidth, itemWidth, gap]);
  
  // Calculate row height including gap
  const rowHeight = itemHeight + gap;
  
  // Calculate total rows
  const totalRows = Math.ceil(items.length / columns);
  const totalHeight = totalRows * rowHeight - gap; // Remove last gap
  
  // Calculate visible range
  const visibleRange = useMemo(() => {
    const startRow = Math.floor(scrollTop / rowHeight);
    const visibleRows = Math.ceil(containerHeight / rowHeight);
    
    const startIndex = Math.max(0, (startRow - overscan) * columns);
    const endIndex = Math.min(items.length, (startRow + visibleRows + overscan) * columns);
    
    return { start: startIndex, end: endIndex };
  }, [scrollTop, rowHeight, containerHeight, columns, items.length, overscan]);
  
  // Create virtual items with positioning
  const virtualItems = useMemo(() => {
    const result = [];
    
    for (let i = visibleRange.start; i < visibleRange.end; i++) {
      const row = Math.floor(i / columns);
      const col = i % columns;
      
      result.push({
        index: i,
        item: items[i],
        style: {
          position: 'absolute' as const,
          top: row * rowHeight,
          left: col * (itemWidth + gap),
          width: itemWidth,
          height: itemHeight,
        },
      });
    }
    
    return result;
  }, [items, visibleRange, columns, rowHeight, itemWidth, itemHeight, gap]);
  
  // Handle scroll events
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    const handleScroll = () => {
      setScrollTop(container.scrollTop);
    };
    
    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);
  
  // Scroll to specific index
  const scrollToIndex = useCallback((index: number) => {
    const container = containerRef.current;
    if (!container) return;
    
    const row = Math.floor(index / columns);
    container.scrollTop = row * rowHeight;
  }, [columns, rowHeight]);
  
  return {
    virtualItems,
    totalHeight,
    columns,
    containerRef,
    scrollToIndex,
  };
}

/**
 * Lazy loading hook for images
 * Returns whether an element should load based on intersection
 */
export function useLazyLoad(threshold: number = 0.1) {
  const [isVisible, setIsVisible] = useState(false);
  const elementRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect(); // Stop observing once visible
        }
      },
      { threshold }
    );
    
    observer.observe(element);
    
    return () => observer.disconnect();
  }, [threshold]);
  
  return { isVisible, elementRef };
}

/**
 * Image cache for frequently used sprites
 */
class ImageCache {
  private cache: Map<string, HTMLImageElement> = new Map();
  private maxSize: number;
  private accessOrder: string[] = [];
  
  constructor(maxSize: number = 50) {
    this.maxSize = maxSize;
  }
  
  get(key: string): HTMLImageElement | undefined {
    const img = this.cache.get(key);
    if (img) {
      // Move to end of access order (LRU)
      this.accessOrder = this.accessOrder.filter(k => k !== key);
      this.accessOrder.push(key);
    }
    return img;
  }
  
  set(key: string, img: HTMLImageElement): void {
    if (this.cache.size >= this.maxSize) {
      // Remove least recently used
      const lruKey = this.accessOrder.shift();
      if (lruKey) {
        this.cache.delete(lruKey);
      }
    }
    
    this.cache.set(key, img);
    this.accessOrder.push(key);
  }
  
  has(key: string): boolean {
    return this.cache.has(key);
  }
  
  clear(): void {
    this.cache.clear();
    this.accessOrder = [];
  }
}

export const imageCache = new ImageCache(100);

/**
 * Hook to preload and cache images
 */
export function useCachedImage(src: string | undefined) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  
  useEffect(() => {
    if (!src) return;
    
    // Check cache first
    if (imageCache.has(src)) {
      setLoaded(true);
      return;
    }
    
    // Load image
    const img = new Image();
    img.onload = () => {
      imageCache.set(src, img);
      setLoaded(true);
    };
    img.onerror = () => setError(true);
    img.src = src;
    
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [src]);
  
  return { loaded, error };
}
