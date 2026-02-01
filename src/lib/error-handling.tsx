/**
 * Error Handling Utilities
 * Provides error boundaries, retry logic, graceful degradation, and user feedback
 */

import React, { Component, ReactNode, useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { AlertCircle, RefreshCw, Wifi, WifiOff, HardDrive, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

// ============================================
// ERROR TYPES
// ============================================

export interface AppError {
  code: string;
  message: string;
  details?: string;
  recoverable: boolean;
  retry?: () => Promise<void>;
}

export const ERROR_CODES = {
  // File errors
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
  FILE_READ_FAILED: 'FILE_READ_FAILED',
  FILE_CORRUPT: 'FILE_CORRUPT',
  
  // Processing errors
  CANVAS_ERROR: 'CANVAS_ERROR',
  IMAGE_LOAD_FAILED: 'IMAGE_LOAD_FAILED',
  PROCESSING_TIMEOUT: 'PROCESSING_TIMEOUT',
  MEMORY_EXCEEDED: 'MEMORY_EXCEEDED',
  
  // Storage errors
  STORAGE_FULL: 'STORAGE_FULL',
  STORAGE_UNAVAILABLE: 'STORAGE_UNAVAILABLE',
  STORAGE_CORRUPT: 'STORAGE_CORRUPT',
  STORAGE_QUOTA_EXCEEDED: 'STORAGE_QUOTA_EXCEEDED',
  
  // Network errors
  NETWORK_OFFLINE: 'NETWORK_OFFLINE',
  NETWORK_TIMEOUT: 'NETWORK_TIMEOUT',
  
  // Generic
  UNKNOWN: 'UNKNOWN',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

// ============================================
// ERROR MESSAGES
// ============================================

export const ERROR_MESSAGES: Record<ErrorCode, { title: string; description: string; action?: string }> = {
  [ERROR_CODES.FILE_TOO_LARGE]: {
    title: 'File Too Large',
    description: 'The file exceeds the maximum size limit of 5MB.',
    action: 'Try compressing the image or using a smaller file.',
  },
  [ERROR_CODES.INVALID_FILE_TYPE]: {
    title: 'Invalid File Type',
    description: 'Only PNG, JPEG, WebP, and SVG files are supported.',
    action: 'Convert your image to a supported format.',
  },
  [ERROR_CODES.FILE_READ_FAILED]: {
    title: 'Cannot Read File',
    description: 'The file could not be read. It may be corrupted or inaccessible.',
    action: 'Try selecting the file again.',
  },
  [ERROR_CODES.FILE_CORRUPT]: {
    title: 'Corrupted File',
    description: 'The file appears to be damaged and cannot be processed.',
    action: 'Try using a different copy of the image.',
  },
  [ERROR_CODES.CANVAS_ERROR]: {
    title: 'Processing Error',
    description: 'An error occurred while processing the image.',
    action: 'The original image will be used instead.',
  },
  [ERROR_CODES.IMAGE_LOAD_FAILED]: {
    title: 'Image Load Failed',
    description: 'The image could not be loaded for processing.',
    action: 'Try re-selecting the file.',
  },
  [ERROR_CODES.PROCESSING_TIMEOUT]: {
    title: 'Processing Timeout',
    description: 'Image processing took too long and was cancelled.',
    action: 'Try a smaller image or disable some processing options.',
  },
  [ERROR_CODES.MEMORY_EXCEEDED]: {
    title: 'Memory Limit Exceeded',
    description: 'Not enough memory to process this image.',
    action: 'Close other applications or try a smaller image.',
  },
  [ERROR_CODES.STORAGE_FULL]: {
    title: 'Storage Full',
    description: 'Your custom sprite storage is full.',
    action: 'Delete some unused sprites to free up space.',
  },
  [ERROR_CODES.STORAGE_UNAVAILABLE]: {
    title: 'Storage Unavailable',
    description: 'Browser storage is not available.',
    action: 'Check your browser settings and try again.',
  },
  [ERROR_CODES.STORAGE_CORRUPT]: {
    title: 'Storage Corrupted',
    description: 'Your sprite data appears to be corrupted.',
    action: 'Some data may be lost. Click to attempt recovery.',
  },
  [ERROR_CODES.STORAGE_QUOTA_EXCEEDED]: {
    title: 'Storage Quota Exceeded',
    description: 'Browser storage limit has been reached.',
    action: 'Clear some browser data or delete unused sprites.',
  },
  [ERROR_CODES.NETWORK_OFFLINE]: {
    title: 'You\'re Offline',
    description: 'Some features require an internet connection.',
    action: 'Your work will be saved locally.',
  },
  [ERROR_CODES.NETWORK_TIMEOUT]: {
    title: 'Connection Timeout',
    description: 'The operation timed out due to slow connection.',
    action: 'Check your connection and try again.',
  },
  [ERROR_CODES.UNKNOWN]: {
    title: 'Something Went Wrong',
    description: 'An unexpected error occurred.',
    action: 'Please try again. If the problem persists, refresh the page.',
  },
};

// ============================================
// ERROR BOUNDARY
// ============================================

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error Boundary caught error:', error, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex items-center justify-center p-8">
          <div className="text-center space-y-4 max-w-md">
            <AlertCircle className="w-12 h-12 mx-auto text-destructive" />
            <h2 className="font-bangers text-xl">Something went wrong</h2>
            <p className="font-comic text-sm text-muted-foreground">
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
            <Button onClick={this.handleReset} className="font-bangers">
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// ============================================
// UPLOAD ERROR BOUNDARY
// ============================================

export const UploadErrorBoundary: React.FC<{ children: ReactNode; onClose?: () => void }> = ({ 
  children, 
  onClose 
}) => {
  return (
    <ErrorBoundary
      onError={(error) => {
        console.error('Upload error:', error);
        toast.error('Upload failed. Please try again.');
      }}
      fallback={
        <div className="p-6 text-center space-y-4">
          <AlertCircle className="w-12 h-12 mx-auto text-destructive" />
          <h3 className="font-bangers text-lg">Upload Error</h3>
          <p className="font-comic text-sm text-muted-foreground">
            Something went wrong with the upload process.
          </p>
          <div className="flex gap-2 justify-center">
            <Button variant="outline" onClick={onClose} className="font-comic">
              Close
            </Button>
            <Button onClick={() => window.location.reload()} className="font-bangers">
              <RefreshCw className="w-4 h-4 mr-2" />
              Reload Page
            </Button>
          </div>
        </div>
      }
    >
      {children}
    </ErrorBoundary>
  );
};

// ============================================
// RETRY LOGIC
// ============================================

interface RetryOptions {
  maxAttempts?: number;
  delayMs?: number;
  backoff?: 'linear' | 'exponential';
  onRetry?: (attempt: number, error: Error) => void;
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxAttempts = 3,
    delayMs = 1000,
    backoff = 'exponential',
    onRetry,
  } = options;

  let lastError: Error;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (attempt < maxAttempts) {
        onRetry?.(attempt, lastError);
        
        const delay = backoff === 'exponential'
          ? delayMs * Math.pow(2, attempt - 1)
          : delayMs * attempt;
        
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError!;
}

// ============================================
// GRACEFUL DEGRADATION
// ============================================

export async function withFallback<T>(
  primary: () => Promise<T>,
  fallback: T,
  onFallback?: (error: Error) => void
): Promise<T> {
  try {
    return await primary();
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    onFallback?.(err);
    console.warn('Using fallback due to error:', err.message);
    return fallback;
  }
}

export function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutError: string = 'Operation timed out'
): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => 
      setTimeout(() => reject(new Error(timeoutError)), timeoutMs)
    ),
  ]);
}

// ============================================
// STORAGE ERROR RECOVERY
// ============================================

export function recoverFromCorruptedStorage<T>(
  key: string,
  defaultValue: T,
  validator?: (data: unknown) => data is T
): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;

    const parsed = JSON.parse(raw);
    
    if (validator && !validator(parsed)) {
      console.warn(`Storage validation failed for ${key}, using default`);
      // Backup corrupted data
      localStorage.setItem(`${key}_backup_${Date.now()}`, raw);
      localStorage.setItem(key, JSON.stringify(defaultValue));
      return defaultValue;
    }

    return parsed;
  } catch (error) {
    console.error(`Storage recovery for ${key}:`, error);
    
    // Try to backup corrupted data
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        localStorage.setItem(`${key}_corrupted_${Date.now()}`, raw);
      }
    } catch {
      // Ignore backup errors
    }

    // Reset to default
    try {
      localStorage.setItem(key, JSON.stringify(defaultValue));
    } catch {
      // Storage might be full
    }

    return defaultValue;
  }
}

export function safeStorageWrite(key: string, data: unknown): { success: boolean; error?: AppError } {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return { success: true };
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    
    if (err.name === 'QuotaExceededError' || err.message.includes('quota')) {
      return {
        success: false,
        error: {
          code: ERROR_CODES.STORAGE_QUOTA_EXCEEDED,
          message: ERROR_MESSAGES[ERROR_CODES.STORAGE_QUOTA_EXCEEDED].description,
          recoverable: true,
        },
      };
    }

    return {
      success: false,
      error: {
        code: ERROR_CODES.STORAGE_UNAVAILABLE,
        message: ERROR_MESSAGES[ERROR_CODES.STORAGE_UNAVAILABLE].description,
        recoverable: false,
      },
    };
  }
}

// ============================================
// INPUT VALIDATION
// ============================================

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export const validators = {
  spriteName: (name: string): ValidationResult => {
    if (!name || name.trim().length === 0) {
      return { valid: false, error: 'Name is required' };
    }
    if (name.length > 50) {
      return { valid: false, error: 'Name must be 50 characters or less' };
    }
    if (/[<>:"/\\|?*]/.test(name)) {
      return { valid: false, error: 'Name contains invalid characters' };
    }
    return { valid: true };
  },

  categoryName: (name: string): ValidationResult => {
    if (!name || name.trim().length === 0) {
      return { valid: false, error: 'Category name is required' };
    }
    if (name.length > 30) {
      return { valid: false, error: 'Category name must be 30 characters or less' };
    }
    return { valid: true };
  },

  tags: (tags: string[]): ValidationResult => {
    if (tags.length > 10) {
      return { valid: false, error: 'Maximum 10 tags allowed' };
    }
    for (const tag of tags) {
      if (tag.length > 20) {
        return { valid: false, error: `Tag "${tag}" is too long (max 20 characters)` };
      }
    }
    return { valid: true };
  },

  dataUrl: (url: string): ValidationResult => {
    if (!url || !url.startsWith('data:image/')) {
      return { valid: false, error: 'Invalid image data' };
    }
    return { valid: true };
  },
};

// ============================================
// USER FEEDBACK HELPERS
// ============================================

export function showError(error: AppError | ErrorCode | string): void {
  let errorInfo: { title: string; description: string; action?: string };

  if (typeof error === 'string') {
    if (error in ERROR_MESSAGES) {
      errorInfo = ERROR_MESSAGES[error as ErrorCode];
    } else {
      errorInfo = { title: 'Error', description: error };
    }
  } else if ('code' in error) {
    errorInfo = ERROR_MESSAGES[error.code as ErrorCode] || {
      title: 'Error',
      description: error.message,
    };
  } else {
    errorInfo = ERROR_MESSAGES[ERROR_CODES.UNKNOWN];
  }

  toast.error(errorInfo.title, {
    description: errorInfo.description,
    action: errorInfo.action ? {
      label: 'Learn More',
      onClick: () => console.info(errorInfo.action),
    } : undefined,
  });
}

export function showWarning(message: string, description?: string): void {
  toast.warning(message, { description });
}

export function showSuccess(message: string, description?: string): void {
  toast.success(message, { description });
}

export function showInfo(message: string, description?: string): void {
  toast.info(message, { description });
}

// ============================================
// NETWORK STATUS HOOK
// ============================================

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.success('Back online', { description: 'Your connection has been restored.' });
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast.warning('You\'re offline', { description: 'Some features may be limited.' });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

// ============================================
// OFFLINE QUEUE
// ============================================

interface QueuedOperation {
  id: string;
  type: string;
  data: unknown;
  timestamp: number;
  retries: number;
}

export function useOfflineQueue() {
  const [queue, setQueue] = useState<QueuedOperation[]>([]);
  const isOnline = useNetworkStatus();

  const addToQueue = useCallback((type: string, data: unknown) => {
    const operation: QueuedOperation = {
      id: `op-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      data,
      timestamp: Date.now(),
      retries: 0,
    };
    
    setQueue(prev => [...prev, operation]);
    return operation.id;
  }, []);

  const removeFromQueue = useCallback((id: string) => {
    setQueue(prev => prev.filter(op => op.id !== id));
  }, []);

  const processQueue = useCallback(async (
    processor: (op: QueuedOperation) => Promise<boolean>
  ) => {
    if (!isOnline || queue.length === 0) return;

    for (const operation of queue) {
      try {
        const success = await processor(operation);
        if (success) {
          removeFromQueue(operation.id);
        } else {
          // Increment retry count
          setQueue(prev => prev.map(op => 
            op.id === operation.id 
              ? { ...op, retries: op.retries + 1 }
              : op
          ));
        }
      } catch (error) {
        console.error('Queue processing error:', error);
      }
    }
  }, [isOnline, queue, removeFromQueue]);

  return { queue, addToQueue, removeFromQueue, processQueue };
}

// ============================================
// ERROR ALERT COMPONENT
// ============================================

export const ErrorAlert: React.FC<{
  error: AppError | ErrorCode;
  onDismiss?: () => void;
  onRetry?: () => void;
}> = ({ error, onDismiss, onRetry }) => {
  const errorInfo = typeof error === 'string'
    ? ERROR_MESSAGES[error as ErrorCode] || ERROR_MESSAGES[ERROR_CODES.UNKNOWN]
    : ERROR_MESSAGES[error.code as ErrorCode] || { title: 'Error', description: error.message };

  return (
    <Alert variant="destructive" className="relative">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle className="font-bangers">{errorInfo.title}</AlertTitle>
      <AlertDescription className="font-comic text-sm">
        {errorInfo.description}
        {errorInfo.action && (
          <p className="mt-1 text-xs opacity-80">{errorInfo.action}</p>
        )}
      </AlertDescription>
      <div className="absolute top-2 right-2 flex gap-1">
        {onRetry && (
          <Button variant="ghost" size="sm" onClick={onRetry} className="h-6 w-6 p-0">
            <RefreshCw className="w-3 h-3" />
          </Button>
        )}
        {onDismiss && (
          <Button variant="ghost" size="sm" onClick={onDismiss} className="h-6 w-6 p-0">
            <X className="w-3 h-3" />
          </Button>
        )}
      </div>
    </Alert>
  );
};

// ============================================
// NETWORK STATUS INDICATOR
// ============================================

export const NetworkStatusIndicator: React.FC = () => {
  const isOnline = useNetworkStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 bg-yellow-500/90 text-yellow-950 px-4 py-2 rounded-lg shadow-lg font-comic text-sm">
      <WifiOff className="w-4 h-4" />
      You're offline
    </div>
  );
};
