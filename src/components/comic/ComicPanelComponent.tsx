import { useState, useRef, useCallback, useEffect } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { AnimatePresence, motion } from 'framer-motion';
import { PlacedElementComponent } from './PlacedElementComponent';
import { 
  ComicPanel as ComicPanelType, 
  PlacedElement, 
  getBackgroundById,
  DEFAULT_PANEL_CONSTRAINTS,
  DEFAULT_BACKGROUND_SETTINGS,
  BackgroundScaleMode,
  BackgroundPosition,
  CustomSprite,
  Asset,
} from '@/types/comic';
import { useComicStore } from '@/hooks/useComicStore';
import { Trash2, Move } from 'lucide-react';

// Resize handle positions
type ResizeHandle = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';

interface ComicPanelProps {
  panel: ComicPanelType;
  panelIndex: number;
  isActive: boolean;
  selectedElementId: string | null;
  onSelectPanel: () => void;
  onSelectElement: (elementId: string) => void;
  onUpdateElement: (elementId: string, updates: Partial<PlacedElement>) => void;
  onDeleteElement: (elementId: string) => void;
  onClearPanel: () => void;
  onResize?: (width: number, height: number) => void;
  onPositionChange?: (x: number, y: number) => void;
  isPreview?: boolean;
  isFocusMode?: boolean;
  onDoubleClick?: () => void;
  showResizeHandles?: boolean;
  workspaceRef?: React.RefObject<HTMLDivElement>;
  useAbsolutePosition?: boolean;
}

// Get cursor style for resize handle
const getHandleCursor = (handle: ResizeHandle): string => {
  const cursors: Record<ResizeHandle, string> = {
    n: 'ns-resize',
    s: 'ns-resize',
    e: 'ew-resize',
    w: 'ew-resize',
    ne: 'nesw-resize',
    sw: 'nesw-resize',
    nw: 'nwse-resize',
    se: 'nwse-resize',
  };
  return cursors[handle];
};

// Get handle position styles
const getHandlePosition = (handle: ResizeHandle): React.CSSProperties => {
  const size = 14;
  const edgeSize = 28;
  const offset = -size / 2;
  
  const positions: Record<ResizeHandle, React.CSSProperties> = {
    n: { top: offset, left: '50%', transform: 'translateX(-50%)', width: edgeSize, height: size, borderRadius: 4 },
    s: { bottom: offset, left: '50%', transform: 'translateX(-50%)', width: edgeSize, height: size, borderRadius: 4 },
    e: { right: offset, top: '50%', transform: 'translateY(-50%)', width: size, height: edgeSize, borderRadius: 4 },
    w: { left: offset, top: '50%', transform: 'translateY(-50%)', width: size, height: edgeSize, borderRadius: 4 },
    ne: { top: offset, right: offset, width: size, height: size, borderRadius: '50%' },
    se: { bottom: offset, right: offset, width: size, height: size, borderRadius: '50%' },
    sw: { bottom: offset, left: offset, width: size, height: size, borderRadius: '50%' },
    nw: { top: offset, left: offset, width: size, height: size, borderRadius: '50%' },
  };
  return positions[handle];
};

export const ComicPanelComponent = ({
  panel,
  panelIndex,
  isActive,
  selectedElementId,
  onSelectPanel,
  onSelectElement,
  onUpdateElement,
  onDeleteElement,
  onClearPanel,
  onResize,
  onPositionChange,
  isPreview = false,
  isFocusMode = false,
  onDoubleClick,
  showResizeHandles = true,
  workspaceRef,
  useAbsolutePosition = false,
}: ComicPanelProps) => {
  const { setNodeRef, isOver } = useDroppable({
    id: panel.id,
  });

  const panelRef = useRef<HTMLDivElement>(null);
  
  // Resize state
  const [isResizing, setIsResizing] = useState(false);
  const [activeHandle, setActiveHandle] = useState<ResizeHandle | null>(null);
  const [resizePreview, setResizePreview] = useState<{ width: number; height: number } | null>(null);
  
  // DRAG STATE - for moving the entire panel
  const [isDragging, setIsDragging] = useState(false);
  const [dragPreview, setDragPreview] = useState<{ x: number; y: number } | null>(null);

  // Refs for tracking values during operations
  const resizeDataRef = useRef({
    startX: 0,
    startY: 0,
    startWidth: 0,
    startHeight: 0,
    startPositionX: 0,
    startPositionY: 0,
    containerWidth: 0,
    containerHeight: 0,
  });
  const resizeValuesRef = useRef<{ width: number; height: number } | null>(null);
  const resizePosRef = useRef<{ x: number; y: number } | null>(null);
  
  const dragDataRef = useRef({
    startMouseX: 0,
    startMouseY: 0,
    startPanelX: 0,
    startPanelY: 0,
    containerWidth: 0,
    containerHeight: 0,
  });
  const dragValuesRef = useRef<{ x: number; y: number } | null>(null);

  // Get custom sprites from store to look up custom backgrounds
  const { customSprites } = useComicStore();

  // Find background - check built-in first, then custom sprites
  const background = panel.backgroundId ? (
    // First try built-in backgrounds
    getBackgroundById(panel.backgroundId) ||
    // Then check custom sprites that are backgrounds
    customSprites.find(sprite => 
      sprite.id === panel.backgroundId && 
      sprite.targetCategory === 'backgrounds'
    ) as (Asset & { dataUrl?: string }) | undefined
  ) : null;

  // For custom backgrounds, use dataUrl as the image source
  const backgroundImage = background 
    ? ('dataUrl' in background && background.dataUrl) 
      ? background.dataUrl 
      : background.image 
    : null;
  
  // Get background settings with fallback to defaults
  const bgSettings = panel.backgroundSettings || DEFAULT_BACKGROUND_SETTINGS;
  const scaleMode: BackgroundScaleMode = bgSettings.scaleMode || panel.backgroundScaleMode || 'cover';
  const bgPosition: BackgroundPosition = bgSettings.position || 'center';
  const bgOpacity = bgSettings.opacity ?? 100;
  const bgBlur = bgSettings.blur ?? 0;

  // Calculate background CSS properties based on scale mode
  const getBackgroundStyles = (): React.CSSProperties => {
    const baseStyles: React.CSSProperties = {
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      opacity: bgOpacity / 100,
      filter: bgBlur > 0 ? `blur(${bgBlur}px)` : undefined,
    };

    if (!backgroundImage) return baseStyles;

    // Determine background-size based on scale mode
    let backgroundSize: string;
    let backgroundRepeat: string = 'no-repeat';

    switch (scaleMode) {
      case 'contain':
        backgroundSize = 'contain';
        break;
      case 'stretch':
        backgroundSize = '100% 100%';
        break;
      case 'tile':
        backgroundSize = 'auto';
        backgroundRepeat = 'repeat';
        break;
      case 'center':
        backgroundSize = 'auto';
        break;
      case 'cover':
      default:
        backgroundSize = 'cover';
        break;
    }

    // Determine background-position based on position setting
    let backgroundPosition: string;

    if (bgPosition === 'custom' && bgSettings.customX !== undefined && bgSettings.customY !== undefined) {
      backgroundPosition = `${bgSettings.customX}% ${bgSettings.customY}%`;
    } else {
      const positionMap: Record<BackgroundPosition, string> = {
        'center': 'center center',
        'top': 'center top',
        'bottom': 'center bottom',
        'left': 'left center',
        'right': 'right center',
        'top-left': 'left top',
        'top-right': 'right top',
        'bottom-left': 'left bottom',
        'bottom-right': 'right bottom',
        'custom': 'center center',
      };
      backgroundPosition = positionMap[bgPosition] || 'center center';
    }

    return {
      ...baseStyles,
      backgroundImage: `url(${backgroundImage})`,
      backgroundSize,
      backgroundPosition,
      backgroundRepeat,
    };
  };

  // ============================================
  // PANEL DRAG HANDLERS (for repositioning)
  // ============================================
  
  const handlePanelDragStart = useCallback((e: React.MouseEvent) => {
    if (isPreview || isFocusMode || !onPositionChange) return;
    if (isResizing) return; // Don't start drag if resizing
    
    // Only start drag from the panel badge/handle area
    const target = e.target as HTMLElement;
    const isDragHandle = target.closest('[data-drag-handle]');
    if (!isDragHandle) return;
    
    e.stopPropagation();
    e.preventDefault();
    
    const workspace = workspaceRef?.current || panelRef.current?.closest('.halftone-bg') as HTMLElement;
    if (!workspace) return;
    
    const workspaceRect = workspace.getBoundingClientRect();
    
    dragDataRef.current = {
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startPanelX: panel.positionX,
      startPanelY: panel.positionY,
      containerWidth: workspaceRect.width,
      containerHeight: workspaceRect.height,
    };
    
    const initialPos = { x: panel.positionX, y: panel.positionY };
    setDragPreview(initialPos);
    dragValuesRef.current = initialPos;
    setIsDragging(true);
    
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'grabbing';
  }, [isPreview, isFocusMode, onPositionChange, isResizing, panel.positionX, panel.positionY, workspaceRef]);

  // Panel drag mouse move/up handlers
  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const { startMouseX, startMouseY, startPanelX, startPanelY, containerWidth, containerHeight } = dragDataRef.current;
      
      const deltaX = e.clientX - startMouseX;
      const deltaY = e.clientY - startMouseY;
      
      // Convert pixel delta to percentage
      const deltaXPercent = (deltaX / containerWidth) * 100;
      const deltaYPercent = (deltaY / containerHeight) * 100;
      
      let newX = startPanelX + deltaXPercent;
      let newY = startPanelY + deltaYPercent;
      
      // Constrain to workspace bounds
      newX = Math.max(0, Math.min(100 - panel.width, newX));
      newY = Math.max(0, Math.min(100 - panel.height, newY));
      
      // Optional: Snap to grid ONLY when Shift is pressed (smooth movement by default)
      if (e.shiftKey) {
        const gridSize = 5;
        newX = Math.round(newX / gridSize) * gridSize;
        newY = Math.round(newY / gridSize) * gridSize;
      }
      
      const newPos = { x: newX, y: newY };
      setDragPreview(newPos);
      dragValuesRef.current = newPos;
    };

    const handleMouseUp = () => {
      if (dragValuesRef.current && onPositionChange) {
        onPositionChange(dragValuesRef.current.x, dragValuesRef.current.y);
      }
      
      setIsDragging(false);
      setDragPreview(null);
      dragValuesRef.current = null;
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDragging(false);
        setDragPreview(null);
        dragValuesRef.current = null;
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('keydown', handleKeyDown);
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDragging, onPositionChange, panel.width, panel.height]);

  // ============================================
  // RESIZE HANDLERS
  // ============================================
  
  const handleResizeStart = useCallback((e: React.MouseEvent, handle: ResizeHandle) => {
    if (isPreview || isFocusMode || !onResize) return;
    
    e.stopPropagation();
    e.preventDefault();
    
    const workspace = workspaceRef?.current || panelRef.current?.closest('.halftone-bg') as HTMLElement;
    if (!workspace) return;
    
    const workspaceRect = workspace.getBoundingClientRect();
    
    resizeDataRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startWidth: panel.width,
      startHeight: panel.height,
      startPositionX: panel.positionX,
      startPositionY: panel.positionY,
      containerWidth: workspaceRect.width,
      containerHeight: workspaceRect.height,
    };
    
    const initialValues = { width: panel.width, height: panel.height };
    setResizePreview(initialValues);
    resizeValuesRef.current = initialValues;
    resizePosRef.current = null;
    setIsResizing(true);
    setActiveHandle(handle);
    
    document.body.style.userSelect = 'none';
    document.body.style.cursor = getHandleCursor(handle);
  }, [isPreview, isFocusMode, onResize, panel.width, panel.height, panel.positionX, panel.positionY, workspaceRef]);

  useEffect(() => {
    if (!isResizing || !activeHandle) return;

    const handleMouseMove = (e: MouseEvent) => {
      const { startX, startY, startWidth, startHeight, startPositionX, startPositionY, containerWidth, containerHeight } = resizeDataRef.current;
      
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      
      const deltaWidthPercent = (deltaX / containerWidth) * 100;
      const deltaHeightPercent = (deltaY / containerHeight) * 100;
      
      let newWidth = startWidth;
      let newHeight = startHeight;
      
      const lockAspectRatio = e.shiftKey;
      const aspectRatio = startWidth / startHeight;

      switch (activeHandle) {
        case 'e':
          newWidth = startWidth + deltaWidthPercent;
          if (lockAspectRatio) newHeight = newWidth / aspectRatio;
          break;
        case 'w':
          newWidth = startWidth - deltaWidthPercent;
          if (lockAspectRatio) newHeight = newWidth / aspectRatio;
          break;
        case 's':
          newHeight = startHeight + deltaHeightPercent;
          if (lockAspectRatio) newWidth = newHeight * aspectRatio;
          break;
        case 'n':
          newHeight = startHeight - deltaHeightPercent;
          if (lockAspectRatio) newWidth = newHeight * aspectRatio;
          break;
        case 'se':
          newWidth = startWidth + deltaWidthPercent;
          newHeight = startHeight + deltaHeightPercent;
          if (lockAspectRatio) newHeight = newWidth / aspectRatio;
          break;
        case 'sw':
          newWidth = startWidth - deltaWidthPercent;
          newHeight = startHeight + deltaHeightPercent;
          if (lockAspectRatio) newHeight = newWidth / aspectRatio;
          break;
        case 'ne':
          newWidth = startWidth + deltaWidthPercent;
          newHeight = startHeight - deltaHeightPercent;
          if (lockAspectRatio) newHeight = newWidth / aspectRatio;
          break;
        case 'nw':
          newWidth = startWidth - deltaWidthPercent;
          newHeight = startHeight - deltaHeightPercent;
          if (lockAspectRatio) newHeight = newWidth / aspectRatio;
          break;
      }

      newWidth = Math.max(DEFAULT_PANEL_CONSTRAINTS.minWidth, Math.min(DEFAULT_PANEL_CONSTRAINTS.maxWidth, newWidth));
      newHeight = Math.max(DEFAULT_PANEL_CONSTRAINTS.minHeight, Math.min(DEFAULT_PANEL_CONSTRAINTS.maxHeight, newHeight));
      
      // Optional: Snap to grid ONLY when Shift is pressed (smooth resize by default)
      if (e.shiftKey) {
        const gridSize = 5;
        newWidth = Math.round(newWidth / gridSize) * gridSize;
        newHeight = Math.round(newHeight / gridSize) * gridSize;
      }

      const newValues = { width: newWidth, height: newHeight };
      setResizePreview(newValues);
      resizeValuesRef.current = newValues;

      // For left/top handles: update position so the opposite edge stays fixed
      const handlesAffectingX: ResizeHandle[] = ['w', 'nw', 'sw'];
      const handlesAffectingY: ResizeHandle[] = ['n', 'nw', 'ne'];
      let newX: number | null = null;
      let newY: number | null = null;
      if (handlesAffectingX.includes(activeHandle)) {
        newX = startPositionX + (startWidth - newWidth);
        newX = Math.max(0, Math.min(100 - newWidth, newX));
      }
      if (handlesAffectingY.includes(activeHandle)) {
        newY = startPositionY + (startHeight - newHeight);
        newY = Math.max(0, Math.min(100 - newHeight, newY));
      }
      resizePosRef.current = newX !== null || newY !== null
        ? { x: newX ?? startPositionX, y: newY ?? startPositionY }
        : null;
    };

    const handleMouseUp = () => {
      if (resizeValuesRef.current && onResize) {
        onResize(resizeValuesRef.current.width, resizeValuesRef.current.height);
      }
      if (resizePosRef.current && onPositionChange) {
        onPositionChange(resizePosRef.current.x, resizePosRef.current.y);
      }
      
      setIsResizing(false);
      setActiveHandle(null);
      setResizePreview(null);
      resizeValuesRef.current = null;
      resizePosRef.current = null;
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsResizing(false);
        setActiveHandle(null);
        setResizePreview(null);
        resizeValuesRef.current = null;
        resizePosRef.current = null;
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('keydown', handleKeyDown);
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isResizing, activeHandle, onResize, onPositionChange]);

  // Resize handles array
  const resizeHandles: ResizeHandle[] = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];

  // Use preview values during operations
  const displayWidth = isResizing && resizePreview ? resizePreview.width : panel.width;
  const displayHeight = isResizing && resizePreview ? resizePreview.height : panel.height;
  const displayX = isResizing && resizePosRef.current
    ? resizePosRef.current.x
    : isDragging && dragPreview
      ? dragPreview.x
      : panel.positionX;
  const displayY = isResizing && resizePosRef.current
    ? resizePosRef.current.y
    : isDragging && dragPreview
      ? dragPreview.y
      : panel.positionY;
  
  const aspectRatio = displayWidth / displayHeight;
  const isInteracting = isResizing || isDragging;

  // Determine panel style based on positioning mode
  const panelStyle: React.CSSProperties = useAbsolutePosition ? {
    position: 'absolute',
    left: `${displayX}%`,
    top: `${displayY}%`,
    width: `${displayWidth}%`,
    height: `${displayHeight}%`,
  } : {
    aspectRatio: isFocusMode ? '16/10' : aspectRatio,
    height: isFocusMode ? '100%' : undefined,
    width: isFocusMode ? undefined : `${displayWidth}%`,
  };

  return (
    <div
      ref={(node) => {
        setNodeRef(node);
        if (panelRef.current !== node) {
          (panelRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }
      }}
      id={panel.id}
      data-panel-id={panel.id}
      className={`comic-panel relative select-none ${
        isInteracting ? '' : 'transition-all duration-150'
      } ${
        isActive && !isPreview ? 'ring-4 ring-primary ring-offset-4' : ''
      } ${isOver ? 'ring-4 ring-accent ring-offset-2' : ''} ${
        isResizing ? 'ring-4 ring-primary/50 shadow-2xl' : ''
      } ${isDragging ? 'ring-4 ring-accent shadow-2xl z-[100]' : ''}`}
      style={panelStyle}
      onClick={(e) => {
        e.stopPropagation();
        if (!isPreview && !isInteracting) onSelectPanel();
      }}
      onDoubleClick={() => !isPreview && !isFocusMode && !isInteracting && onDoubleClick?.()}
    >
      {/* Panel number badge with DRAG HANDLE */}
      {!isPreview && !isFocusMode && (
        <div 
          data-drag-handle
          className={`absolute -top-3 -left-3 flex items-center gap-1 z-50 ${
            onPositionChange ? 'cursor-grab active:cursor-grabbing' : ''
          }`}
          onMouseDown={handlePanelDragStart}
          title={onPositionChange ? "Drag to move panel" : undefined}
        >
          <div className={`w-8 h-8 rounded-full flex items-center justify-center border-3 border-card shadow-lg ${
            isDragging ? 'bg-accent' : 'bg-primary'
          }`}>
            <span className="font-bangers text-primary-foreground">{panelIndex + 1}</span>
          </div>
          {onPositionChange && isActive && (
            <div className={`rounded px-1.5 py-1 flex items-center gap-0.5 ${
              isDragging ? 'bg-accent' : 'bg-primary'
            }`}>
              <Move className="w-4 h-4 text-primary-foreground" />
              <span className="text-[10px] text-primary-foreground font-comic">Drag</span>
            </div>
          )}
        </div>
      )}

      {/* Background */}
      {backgroundImage && (
        <div 
          className="transition-opacity duration-200"
          style={getBackgroundStyles()}
        />
      )}

      {/* Halftone overlay for empty panels */}
      {!backgroundImage && (
        <div className="absolute inset-0 halftone-bg bg-card pointer-events-none" />
      )}

      {/* Panel elements */}
      <AnimatePresence>
        {panel.elements
          .slice()
          .sort((a, b) => a.zIndex - b.zIndex)
          .map((element) => (
            <PlacedElementComponent
              key={element.id}
              element={element}
              isSelected={selectedElementId === element.id}
              onSelect={() => onSelectElement(element.id)}
              onUpdate={(updates) => onUpdateElement(element.id, updates)}
              onDelete={() => onDeleteElement(element.id)}
              isPreview={isPreview}
            />
          ))}
      </AnimatePresence>

      {/* Drop indicator */}
      {isOver && (
        <div className="absolute inset-0 bg-accent/30 flex items-center justify-center pointer-events-none z-40">
          <span className="font-bangers text-2xl text-foreground animate-bounce">
            Drop Here!
          </span>
        </div>
      )}

      {/* Resize handles */}
      {isActive && !isPreview && !isFocusMode && showResizeHandles && onResize && !isDragging && (
        <>
          {resizeHandles.map((handle) => (
            <div
              key={handle}
              className={`absolute bg-primary border-2 border-white shadow-md z-50 hover:bg-accent hover:scale-125 transition-all ${
                isResizing && activeHandle === handle ? 'scale-150 bg-accent' : ''
              }`}
              style={{
                ...getHandlePosition(handle),
                cursor: getHandleCursor(handle),
              }}
              onMouseDown={(e) => handleResizeStart(e, handle)}
            />
          ))}
        </>
      )}

      {/* Resize info overlay */}
      {isResizing && resizePreview && (
        <>
          <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground px-3 py-1.5 rounded-lg text-sm font-comic z-50 whitespace-nowrap shadow-lg">
            <span className="font-bold">{resizePreview.width.toFixed(0)}%</span>
            <span className="mx-1 opacity-70">×</span>
            <span className="font-bold">{resizePreview.height.toFixed(0)}%</span>
          </div>
          
          <div className="absolute inset-0 pointer-events-none z-40">
            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-primary" />
            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-primary" />
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-primary" />
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-primary" />
          </div>

          <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 flex gap-2 z-50">
            <span className="bg-muted text-muted-foreground px-2 py-0.5 rounded text-xs font-comic">
              Shift = Snap to Grid
            </span>
          </div>
        </>
      )}

      {/* DRAG INFO OVERLAY */}
      {isDragging && dragPreview && (
        <>
          <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground px-3 py-1.5 rounded-lg text-sm font-comic z-50 whitespace-nowrap shadow-lg">
            <span className="font-bold">X: {dragPreview.x.toFixed(0)}%</span>
            <span className="mx-2 opacity-70">|</span>
            <span className="font-bold">Y: {dragPreview.y.toFixed(0)}%</span>
          </div>
          
          {/* Movement guides */}
          <div className="absolute inset-0 border-2 border-dashed border-accent pointer-events-none z-40" />
          
          <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 flex gap-2 z-50">
            <span className="bg-muted text-muted-foreground px-2 py-0.5 rounded text-xs font-comic">
              Shift = Snap to Grid
            </span>
            <span className="bg-muted text-muted-foreground px-2 py-0.5 rounded text-xs font-comic">
              Esc = Cancel
            </span>
          </div>
        </>
      )}

      {/* Clear button */}
      {!isPreview && panel.elements.length > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClearPanel();
          }}
          className="absolute top-2 right-2 p-2 bg-destructive text-destructive-foreground rounded-full opacity-0 hover:opacity-100 transition-opacity z-50 hover:scale-110"
          title="Clear panel"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}

      {/* Dimension/position badge */}
      {isActive && !isPreview && !isFocusMode && !isInteracting && (
        <motion.div 
          className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-muted text-muted-foreground px-2 py-0.5 rounded text-xs font-comic z-40"
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {useAbsolutePosition 
            ? `(${panel.positionX.toFixed(0)}%, ${panel.positionY.toFixed(0)}%) ${panel.width}% × ${panel.height}%`
            : `${panel.width}% × ${panel.height}%`
          }
        </motion.div>
      )}

      {/* Empty state */}
      {!backgroundImage && panel.elements.length === 0 && !isPreview && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <p className="font-comic text-muted-foreground text-center px-4">
            Drag a background here to get started!
          </p>
        </div>
      )}
    </div>
  );
};
