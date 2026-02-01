/**
 * Performance Monitoring Utilities
 * Track operation timing, memory usage, and provide optimization helpers
 */

import { useCallback, useEffect, useRef, useState } from 'react';

// ============================================
// PERFORMANCE METRICS
// ============================================

export interface PerformanceMetric {
  name: string;
  duration: number;
  timestamp: number;
  metadata?: Record<string, unknown>;
}

export interface MemoryInfo {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

// Store metrics (in-memory, could be sent to analytics)
const metrics: PerformanceMetric[] = [];
const MAX_METRICS = 100;

// Thresholds for warnings
const THRESHOLDS = {
  slowOperation: 1000, // 1 second
  verySlowOperation: 5000, // 5 seconds
  highMemoryUsage: 0.8, // 80% of heap
  largeCollection: 100, // sprites
  veryLargeCollection: 500, // sprites
  largeFileSize: 2 * 1024 * 1024, // 2MB
};

// ============================================
// OPERATION TIMING
// ============================================

/**
 * Measure operation duration
 */
export function measureOperation<T>(
  name: string,
  operation: () => T,
  metadata?: Record<string, unknown>
): T {
  const startTime = performance.now();
  
  try {
    const result = operation();
    
    // Handle promises
    if (result instanceof Promise) {
      return result.then((value) => {
        recordMetric(name, performance.now() - startTime, metadata);
        return value;
      }).catch((error) => {
        recordMetric(name, performance.now() - startTime, { ...metadata, error: true });
        throw error;
      }) as T;
    }
    
    recordMetric(name, performance.now() - startTime, metadata);
    return result;
  } catch (error) {
    recordMetric(name, performance.now() - startTime, { ...metadata, error: true });
    throw error;
  }
}

/**
 * Async version of measureOperation
 */
export async function measureAsync<T>(
  name: string,
  operation: () => Promise<T>,
  metadata?: Record<string, unknown>
): Promise<T> {
  const startTime = performance.now();
  
  try {
    const result = await operation();
    recordMetric(name, performance.now() - startTime, metadata);
    return result;
  } catch (error) {
    recordMetric(name, performance.now() - startTime, { ...metadata, error: true });
    throw error;
  }
}

/**
 * Record a performance metric
 */
function recordMetric(name: string, duration: number, metadata?: Record<string, unknown>): void {
  const metric: PerformanceMetric = {
    name,
    duration,
    timestamp: Date.now(),
    metadata,
  };
  
  // Log slow operations
  if (duration > THRESHOLDS.verySlowOperation) {
    console.warn(`⚠️ Very slow operation: ${name} took ${duration.toFixed(0)}ms`, metadata);
  } else if (duration > THRESHOLDS.slowOperation) {
    console.warn(`⏱️ Slow operation: ${name} took ${duration.toFixed(0)}ms`);
  }
  
  // Store metric
  metrics.push(metric);
  if (metrics.length > MAX_METRICS) {
    metrics.shift();
  }
}

/**
 * Get recent metrics
 */
export function getMetrics(): PerformanceMetric[] {
  return [...metrics];
}

/**
 * Get average duration for an operation
 */
export function getAverageDuration(name: string): number | null {
  const matching = metrics.filter(m => m.name === name);
  if (matching.length === 0) return null;
  
  const total = matching.reduce((sum, m) => sum + m.duration, 0);
  return total / matching.length;
}

// ============================================
// MEMORY MONITORING
// ============================================

/**
 * Check if memory API is available
 */
export function isMemoryAPIAvailable(): boolean {
  return 'memory' in performance;
}

/**
 * Get current memory usage
 */
export function getMemoryUsage(): MemoryInfo | null {
  if (!isMemoryAPIAvailable()) return null;
  
  const memory = (performance as any).memory;
  return {
    usedJSHeapSize: memory.usedJSHeapSize,
    totalJSHeapSize: memory.totalJSHeapSize,
    jsHeapSizeLimit: memory.jsHeapSizeLimit,
  };
}

/**
 * Check if memory usage is high
 */
export function checkMemoryUsage(): { isHigh: boolean; percentage: number } | null {
  const memory = getMemoryUsage();
  if (!memory) return null;
  
  const percentage = memory.usedJSHeapSize / memory.jsHeapSizeLimit;
  const isHigh = percentage > THRESHOLDS.highMemoryUsage;
  
  if (isHigh) {
    console.warn(`⚠️ High memory usage: ${(percentage * 100).toFixed(1)}%`);
  }
  
  return { isHigh, percentage };
}

/**
 * Hook to monitor memory usage
 */
export function useMemoryMonitor(intervalMs: number = 10000) {
  const [memoryInfo, setMemoryInfo] = useState<{
    percentage: number;
    isHigh: boolean;
  } | null>(null);

  useEffect(() => {
    if (!isMemoryAPIAvailable()) return;

    const check = () => {
      const result = checkMemoryUsage();
      if (result) {
        setMemoryInfo(result);
      }
    };

    check();
    const interval = setInterval(check, intervalMs);
    return () => clearInterval(interval);
  }, [intervalMs]);

  return memoryInfo;
}

// ============================================
// COLLECTION SIZE MONITORING
// ============================================

/**
 * Check collection size and warn if large
 */
export function checkCollectionSize(
  name: string,
  size: number
): { isLarge: boolean; warning?: string } {
  if (size >= THRESHOLDS.veryLargeCollection) {
    const warning = `⚠️ Very large ${name} collection (${size} items). Performance may be affected. Consider cleanup.`;
    console.warn(warning);
    return { isLarge: true, warning };
  }
  
  if (size >= THRESHOLDS.largeCollection) {
    const warning = `📊 Large ${name} collection (${size} items). Virtual scrolling recommended.`;
    console.info(warning);
    return { isLarge: true, warning };
  }
  
  return { isLarge: false };
}

/**
 * Calculate storage usage from data URLs
 */
export function calculateStorageUsage(dataUrls: string[]): {
  totalBytes: number;
  totalMB: number;
  averageBytes: number;
  largestBytes: number;
} {
  let totalBytes = 0;
  let largestBytes = 0;
  
  for (const url of dataUrls) {
    // Base64 is ~75% efficient
    const base64Length = url.split(',')[1]?.length || 0;
    const bytes = Math.round(base64Length * 0.75);
    totalBytes += bytes;
    largestBytes = Math.max(largestBytes, bytes);
  }
  
  return {
    totalBytes,
    totalMB: totalBytes / (1024 * 1024),
    averageBytes: dataUrls.length > 0 ? totalBytes / dataUrls.length : 0,
    largestBytes,
  };
}

// ============================================
// DEBOUNCE & THROTTLE
// ============================================

/**
 * Debounce a function
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Throttle a function
 */
export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

/**
 * Hook for debounced value
 */
export function useDebouncedValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timeout);
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Hook for debounced callback
 */
export function useDebouncedCallback<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T {
  const timeoutRef = useRef<NodeJS.Timeout>();
  const callbackRef = useRef(callback);
  
  // Update callback ref on each render
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  return useCallback((...args: Parameters<T>) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      callbackRef.current(...args);
    }, delay);
  }, [delay]) as T;
}

// ============================================
// RENDER PERFORMANCE
// ============================================

/**
 * Hook to detect unnecessary re-renders
 */
export function useRenderCount(componentName: string): number {
  const countRef = useRef(0);
  countRef.current++;
  
  if (process.env.NODE_ENV === 'development' && countRef.current > 50) {
    console.warn(`⚠️ ${componentName} has rendered ${countRef.current} times. Check for unnecessary re-renders.`);
  }
  
  return countRef.current;
}

/**
 * Hook to track prop changes
 */
export function useWhyDidYouUpdate<T extends Record<string, any>>(
  componentName: string,
  props: T
): void {
  const previousProps = useRef<T>();

  useEffect(() => {
    if (previousProps.current && process.env.NODE_ENV === 'development') {
      const changedProps: Record<string, { from: any; to: any }> = {};
      
      const allKeys = new Set([
        ...Object.keys(previousProps.current),
        ...Object.keys(props),
      ]);

      for (const key of allKeys) {
        if (previousProps.current[key] !== props[key]) {
          changedProps[key] = {
            from: previousProps.current[key],
            to: props[key],
          };
        }
      }

      if (Object.keys(changedProps).length > 0) {
        console.log(`[${componentName}] Props changed:`, changedProps);
      }
    }

    previousProps.current = props;
  });
}

// ============================================
// LAZY INITIALIZATION
// ============================================

/**
 * Lazy initialize expensive values
 */
export function useLazyInit<T>(initializer: () => T): T {
  const ref = useRef<{ value: T; initialized: boolean }>({
    value: undefined as T,
    initialized: false,
  });

  if (!ref.current.initialized) {
    ref.current.value = initializer();
    ref.current.initialized = true;
  }

  return ref.current.value;
}

// ============================================
// BATCH OPERATIONS
// ============================================

/**
 * Batch multiple operations with idle callback
 */
export function batchOperations<T>(
  operations: Array<() => T>,
  onComplete: (results: T[]) => void,
  batchSize: number = 10
): void {
  const results: T[] = [];
  let index = 0;

  function processBatch(deadline?: IdleDeadline) {
    while (index < operations.length) {
      // Check if we should yield to the browser
      if (deadline && deadline.timeRemaining() < 1) {
        requestIdleCallback(processBatch);
        return;
      }

      // Process batch
      const batchEnd = Math.min(index + batchSize, operations.length);
      while (index < batchEnd) {
        results.push(operations[index]());
        index++;
      }
    }

    onComplete(results);
  }

  if ('requestIdleCallback' in window) {
    requestIdleCallback(processBatch);
  } else {
    // Fallback for Safari
    setTimeout(() => processBatch(), 1);
  }
}

// ============================================
// PERFORMANCE PROFILER
// ============================================

export class PerformanceProfiler {
  private name: string;
  private startTime: number;
  private marks: Map<string, number> = new Map();

  constructor(name: string) {
    this.name = name;
    this.startTime = performance.now();
  }

  mark(label: string): void {
    this.marks.set(label, performance.now());
  }

  measure(fromLabel: string, toLabel?: string): number {
    const from = this.marks.get(fromLabel) || this.startTime;
    const to = toLabel ? this.marks.get(toLabel) : performance.now();
    return (to || performance.now()) - from;
  }

  finish(): { total: number; breakdown: Record<string, number> } {
    const total = performance.now() - this.startTime;
    const breakdown: Record<string, number> = {};

    const sortedMarks = Array.from(this.marks.entries())
      .sort((a, b) => a[1] - b[1]);

    let prevTime = this.startTime;
    for (const [label, time] of sortedMarks) {
      breakdown[label] = time - prevTime;
      prevTime = time;
    }
    breakdown['remaining'] = performance.now() - prevTime;

    if (total > THRESHOLDS.slowOperation) {
      console.group(`⏱️ ${this.name} Profile (${total.toFixed(0)}ms)`);
      console.table(breakdown);
      console.groupEnd();
    }

    return { total, breakdown };
  }
}

// ============================================
// FILE SIZE WARNINGS
// ============================================

/**
 * Check if file size is concerning
 */
export function checkFileSize(bytes: number): {
  isLarge: boolean;
  recommendation?: string;
} {
  if (bytes > THRESHOLDS.largeFileSize) {
    return {
      isLarge: true,
      recommendation: `File is ${(bytes / (1024 * 1024)).toFixed(1)}MB. Consider compressing for better performance.`,
    };
  }
  return { isLarge: false };
}

// ============================================
// EXPORT UTILITIES
// ============================================

export const PerformanceUtils = {
  measureOperation,
  measureAsync,
  getMetrics,
  getAverageDuration,
  getMemoryUsage,
  checkMemoryUsage,
  checkCollectionSize,
  calculateStorageUsage,
  debounce,
  throttle,
  checkFileSize,
  THRESHOLDS,
};

export default PerformanceUtils;
