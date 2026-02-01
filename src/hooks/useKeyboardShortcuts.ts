import { useEffect, useCallback, useRef } from 'react';

export interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  meta?: boolean;
  description: string;
  action: () => void;
  enabled?: boolean;
}

/**
 * Hook to register and manage keyboard shortcuts
 */
export function useKeyboardShortcuts(shortcuts: KeyboardShortcut[]) {
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Don't trigger shortcuts when typing in inputs
    const target = e.target as HTMLElement;
    if (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable
    ) {
      return;
    }

    for (const shortcut of shortcuts) {
      if (shortcut.enabled === false) continue;

      const keyMatch = e.key.toLowerCase() === shortcut.key.toLowerCase();
      const ctrlMatch = !!shortcut.ctrl === (e.ctrlKey || e.metaKey);
      const shiftMatch = !!shortcut.shift === e.shiftKey;
      const altMatch = !!shortcut.alt === e.altKey;

      if (keyMatch && ctrlMatch && shiftMatch && altMatch) {
        e.preventDefault();
        shortcut.action();
        return;
      }
    }
  }, [shortcuts]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}

/**
 * Hook for global app shortcuts
 */
export function useGlobalShortcuts(actions: {
  openUpload?: () => void;
  undo?: () => void;
  redo?: () => void;
  delete?: () => void;
  duplicate?: () => void;
  selectAll?: () => void;
  deselect?: () => void;
  save?: () => void;
  export?: () => void;
  preview?: () => void;
  help?: () => void;
}) {
  const shortcuts: KeyboardShortcut[] = [
    {
      key: 'u',
      ctrl: true,
      description: 'Open upload dialog',
      action: actions.openUpload || (() => {}),
      enabled: !!actions.openUpload,
    },
    {
      key: 'z',
      ctrl: true,
      description: 'Undo',
      action: actions.undo || (() => {}),
      enabled: !!actions.undo,
    },
    {
      key: 'z',
      ctrl: true,
      shift: true,
      description: 'Redo',
      action: actions.redo || (() => {}),
      enabled: !!actions.redo,
    },
    {
      key: 'y',
      ctrl: true,
      description: 'Redo',
      action: actions.redo || (() => {}),
      enabled: !!actions.redo,
    },
    {
      key: 'Delete',
      description: 'Delete selected',
      action: actions.delete || (() => {}),
      enabled: !!actions.delete,
    },
    {
      key: 'Backspace',
      description: 'Delete selected',
      action: actions.delete || (() => {}),
      enabled: !!actions.delete,
    },
    {
      key: 'd',
      ctrl: true,
      description: 'Duplicate selected',
      action: actions.duplicate || (() => {}),
      enabled: !!actions.duplicate,
    },
    {
      key: 'a',
      ctrl: true,
      description: 'Select all',
      action: actions.selectAll || (() => {}),
      enabled: !!actions.selectAll,
    },
    {
      key: 'Escape',
      description: 'Deselect',
      action: actions.deselect || (() => {}),
      enabled: !!actions.deselect,
    },
    {
      key: 's',
      ctrl: true,
      description: 'Save',
      action: actions.save || (() => {}),
      enabled: !!actions.save,
    },
    {
      key: 'e',
      ctrl: true,
      description: 'Export',
      action: actions.export || (() => {}),
      enabled: !!actions.export,
    },
    {
      key: 'p',
      ctrl: true,
      description: 'Preview',
      action: actions.preview || (() => {}),
      enabled: !!actions.preview,
    },
    {
      key: '?',
      shift: true,
      description: 'Show help',
      action: actions.help || (() => {}),
      enabled: !!actions.help,
    },
  ];

  useKeyboardShortcuts(shortcuts);
}

/**
 * Hook to handle drag and drop from desktop
 */
export function useDesktopDrop(
  onFileDrop: (files: FileList) => void,
  options: {
    accept?: string[];
    enabled?: boolean;
  } = {}
) {
  const { accept = ['image/*'], enabled = true } = options;
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      
      if (e.dataTransfer?.types.includes('Files')) {
        isDraggingRef.current = true;
        document.body.classList.add('dragging-files');
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      
      // Only remove class if leaving the window
      if (e.clientX <= 0 || e.clientY <= 0 || 
          e.clientX >= window.innerWidth || e.clientY >= window.innerHeight) {
        isDraggingRef.current = false;
        document.body.classList.remove('dragging-files');
      }
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'copy';
      }
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      
      isDraggingRef.current = false;
      document.body.classList.remove('dragging-files');
      
      const files = e.dataTransfer?.files;
      if (!files || files.length === 0) return;
      
      // Filter by accepted types
      const validFiles = Array.from(files).filter(file => {
        return accept.some(pattern => {
          if (pattern === '*/*') return true;
          if (pattern.endsWith('/*')) {
            const [type] = pattern.split('/');
            return file.type.startsWith(type + '/');
          }
          return file.type === pattern;
        });
      });
      
      if (validFiles.length > 0) {
        // Create a FileList-like object
        const dt = new DataTransfer();
        validFiles.forEach(file => dt.items.add(file));
        onFileDrop(dt.files);
      }
    };

    // Add listeners to window for global drop handling
    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
      document.body.classList.remove('dragging-files');
    };
  }, [onFileDrop, accept, enabled]);

  return dropZoneRef;
}

/**
 * Hook for drag indicator overlay
 */
export function useDragIndicator() {
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const handleDragEnter = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) {
        setIsDragging(true);
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      if (e.clientX <= 0 || e.clientY <= 0 || 
          e.clientX >= window.innerWidth || e.clientY >= window.innerHeight) {
        setIsDragging(false);
      }
    };

    const handleDrop = () => {
      setIsDragging(false);
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('drop', handleDrop);
    };
  }, []);

  return isDragging;
}

// Need to import useState for useDragIndicator
import { useState } from 'react';

/**
 * Keyboard shortcut help data
 */
export const KEYBOARD_SHORTCUTS = [
  { keys: ['Ctrl', 'U'], description: 'Upload sprite' },
  { keys: ['Ctrl', 'Z'], description: 'Undo' },
  { keys: ['Ctrl', 'Shift', 'Z'], description: 'Redo' },
  { keys: ['Delete'], description: 'Delete selected' },
  { keys: ['Ctrl', 'D'], description: 'Duplicate selected' },
  { keys: ['Ctrl', 'A'], description: 'Select all' },
  { keys: ['Escape'], description: 'Deselect / Cancel' },
  { keys: ['Ctrl', 'E'], description: 'Export' },
  { keys: ['Ctrl', 'P'], description: 'Preview' },
  { keys: ['?'], description: 'Show shortcuts' },
];
