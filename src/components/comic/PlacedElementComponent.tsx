import { useRef, useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { PlacedElement, AnimationType } from '@/types/comic';

interface PlacedElementComponentProps {
  element: PlacedElement;
  isSelected: boolean;
  onSelect: () => void;
  onUpdate: (updates: Partial<PlacedElement>) => void;
  onDelete: () => void;
  isPreview?: boolean;
}

const getAnimationClass = (animation: AnimationType): string => {
  switch (animation) {
    case 'float': return 'animate-float';
    case 'bounce': return 'animate-bounce-gentle';
    case 'shake': return 'animate-shake';
    case 'pulse': return 'animate-pulse-glow';
    case 'spin': return 'animate-spin-slow';
    case 'wiggle': return 'animate-wiggle';
    case 'walk': return 'animate-walk';
    case 'jump': return 'animate-jump';
    case 'pop-in': return 'animate-pop-in';
    default: return '';
  }
};

export const PlacedElementComponent = ({
  element,
  isSelected,
  onSelect,
  onUpdate,
  onDelete,
  isPreview = false,
}: PlacedElementComponentProps) => {
  const elementRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  
  // Local drag position for immediate visual feedback (no state propagation delay)
  const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);
  
  // Local resize state for immediate visual feedback
  const [isResizing, setIsResizing] = useState(false);
  const [resizeState, setResizeState] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const resizeStateRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  
  // Use refs to avoid stale closure issues during drag
  const elementDimensionsRef = useRef({ width: element.width, height: element.height });
  const onUpdateRef = useRef(onUpdate);
  const dragPositionRef = useRef<{ x: number; y: number } | null>(null);
  
  // Keep refs updated
  useEffect(() => {
    elementDimensionsRef.current = { width: element.width, height: element.height };
  }, [element.width, element.height]);
  
  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  // Resize handlers
  const handleResizeStart = useCallback(() => {
    setIsResizing(true);
    const initial = { x: element.x, y: element.y, width: element.width, height: element.height };
    setResizeState(initial);
    resizeStateRef.current = initial;
  }, [element.x, element.y, element.width, element.height]);

  const handleResizeMove = useCallback((updates: { x: number; y: number; width: number; height: number }) => {
    setResizeState(updates);
    resizeStateRef.current = updates;
  }, []);

  const handleResizeEnd = useCallback(() => {
    // Commit final size to store
    if (resizeStateRef.current) {
      onUpdateRef.current(resizeStateRef.current);
    }
    setIsResizing(false);
    setResizeState(null);
    resizeStateRef.current = null;
  }, []);

  const handleDragStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (isPreview) return;
    e.stopPropagation();
    e.preventDefault();
    
    // Initialize drag position with current element position
    const initialPos = { x: element.x, y: element.y };
    setDragPosition(initialPos);
    dragPositionRef.current = initialPos;
    setIsDragging(true);
    onSelect();
  }, [isPreview, onSelect, element.x, element.y]);

  // Handle drag with local state for immediate visual feedback
  const handleDrag = useCallback((e: MouseEvent | TouchEvent) => {
    if (!elementRef.current) return;

    const parent = elementRef.current.parentElement;
    if (!parent) return;

    const rect = parent.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    
    const dims = elementDimensionsRef.current;
    
    const newX = Math.max(0, Math.min(100 - dims.width, x - dims.width / 2));
    const newY = Math.max(0, Math.min(100 - dims.height, y - dims.height / 2));
    
    // Update local state immediately for visual feedback
    const newPos = { x: newX, y: newY };
    setDragPosition(newPos);
    dragPositionRef.current = newPos;
  }, []);

  const handleDragEnd = useCallback(() => {
    // Commit final position to store
    if (dragPositionRef.current) {
      onUpdateRef.current({
        x: dragPositionRef.current.x,
        y: dragPositionRef.current.y,
      });
    }
    
    setIsDragging(false);
    setDragPosition(null);
    dragPositionRef.current = null;
  }, []);

  useEffect(() => {
    if (isDragging) {
      // Add event listeners to document for better drag handling
      document.addEventListener('mousemove', handleDrag);
      document.addEventListener('mouseup', handleDragEnd);
      document.addEventListener('touchmove', handleDrag, { passive: false });
      document.addEventListener('touchend', handleDragEnd);
      
      // Prevent text selection during drag
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'grabbing';
      
      return () => {
        document.removeEventListener('mousemove', handleDrag);
        document.removeEventListener('mouseup', handleDragEnd);
        document.removeEventListener('touchmove', handleDrag);
        document.removeEventListener('touchend', handleDragEnd);
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
      };
    }
  }, [isDragging, handleDrag, handleDragEnd]);

  // Use local state during drag/resize for immediate visual feedback
  const displayX = isResizing && resizeState ? resizeState.x : (isDragging && dragPosition ? dragPosition.x : element.x);
  const displayY = isResizing && resizeState ? resizeState.y : (isDragging && dragPosition ? dragPosition.y : element.y);
  const displayWidth = isResizing && resizeState ? resizeState.width : element.width;
  const displayHeight = isResizing && resizeState ? resizeState.height : element.height;

  const renderContent = () => {
    const { asset, text } = element;

    // Character or image asset
    if (asset.image) {
      return (
        <img
          src={asset.image}
          alt={asset.name}
          className="w-full h-full object-contain pointer-events-none"
          draggable={false}
        />
      );
    }

    // Emoji props/effects
    if (asset.emoji) {
      return (
        <span className="text-4xl select-none">{asset.emoji}</span>
      );
    }

    // Speech bubbles
    if (asset.category === 'bubbles') {
      const bubbleContent = (
        <>
          {isEditing && !isPreview ? (
            <textarea
              value={text || ''}
              onChange={(e) => onUpdate({ text: e.target.value })}
              onBlur={() => setIsEditing(false)}
              autoFocus
              className="w-full h-full bg-transparent resize-none font-comic text-sm text-center focus:outline-none"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span 
              className="font-comic text-sm text-center cursor-text"
              onDoubleClick={() => !isPreview && setIsEditing(true)}
            >
              {text || 'Type here...'}
            </span>
          )}
        </>
      );

      if (asset.id === 'normal') {
        return (
          <div className="speech-bubble w-full h-full flex items-center justify-center">
            {bubbleContent}
            <div className="speech-bubble-tail" />
          </div>
        );
      }

      if (asset.id === 'shout') {
        return (
          <div className="shout-bubble w-full h-full flex items-center justify-center text-foreground">
            {bubbleContent}
          </div>
        );
      }

      if (asset.id === 'thought') {
        return (
          <div className="thought-bubble w-full h-full flex items-center justify-center">
            {bubbleContent}
            <div className="absolute -bottom-3 left-4 w-3 h-3 bg-card border-2 border-comic-border rounded-full" />
            <div className="absolute -bottom-6 left-2 w-2 h-2 bg-card border-2 border-comic-border rounded-full" />
          </div>
        );
      }

      if (asset.id === 'whisper') {
        return (
          <div className="speech-bubble w-full h-full flex items-center justify-center border-dashed opacity-80">
            <span className="italic text-muted-foreground">{bubbleContent}</span>
          </div>
        );
      }
    }

    // Text effects
    if (asset.category === 'effects' && !asset.emoji) {
      const colors: Record<string, string> = {
        pow: 'text-secondary',
        zap: 'text-accent',
        boom: 'text-comic-orange',
      };

      return (
        <div 
          className={`effect-text ${colors[asset.id] || 'text-primary'} transform -rotate-6`}
          style={{ fontSize: Math.min(element.width, element.height) * 0.4 }}
        >
          {asset.name}
        </div>
      );
    }

    return null;
  };

  const animationClass = (isDragging || isResizing) ? '' : getAnimationClass(element.animation);
  const isInteracting = isDragging || isResizing;

  return (
    <motion.div
      ref={elementRef}
      className={`absolute ${isDragging ? 'cursor-grabbing' : 'cursor-move'} ${animationClass} ${isSelected && !isPreview ? 'ring-2 ring-primary ring-offset-2' : ''} ${isInteracting ? 'z-[100] opacity-90 shadow-xl' : ''}`}
      style={{
        left: `${displayX}%`,
        top: `${displayY}%`,
        width: `${displayWidth}%`,
        height: `${displayHeight}%`,
        zIndex: isInteracting ? 1000 : element.zIndex,
        transform: `rotate(${element.rotation}deg)`,
      }}
      onMouseDown={handleDragStart}
      onTouchStart={handleDragStart}
      onClick={(e) => {
        e.stopPropagation();
        if (!isPreview) onSelect();
      }}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
    >
      <div className="w-full h-full flex items-center justify-center">
        {renderContent()}
      </div>

      {/* Selection handles with resize functionality */}
      {isSelected && !isPreview && !isDragging && (
        <>
          <ResizeHandle 
            position="nw" 
            element={element} 
            elementRef={elementRef} 
            onResizeStart={handleResizeStart}
            onResizeMove={handleResizeMove}
            onResizeEnd={handleResizeEnd}
          />
          <ResizeHandle 
            position="ne" 
            element={element} 
            elementRef={elementRef} 
            onResizeStart={handleResizeStart}
            onResizeMove={handleResizeMove}
            onResizeEnd={handleResizeEnd}
          />
          <ResizeHandle 
            position="sw" 
            element={element} 
            elementRef={elementRef} 
            onResizeStart={handleResizeStart}
            onResizeMove={handleResizeMove}
            onResizeEnd={handleResizeEnd}
          />
          <ResizeHandle 
            position="se" 
            element={element} 
            elementRef={elementRef} 
            onResizeStart={handleResizeStart}
            onResizeMove={handleResizeMove}
            onResizeEnd={handleResizeEnd}
          />
        </>
      )}
    </motion.div>
  );
};

// Resize handle component for elements with local state preview
interface ResizeHandleProps {
  position: 'nw' | 'ne' | 'sw' | 'se';
  element: PlacedElement;
  elementRef: React.RefObject<HTMLDivElement>;
  onResizeStart: () => void;
  onResizeMove: (updates: { x: number; y: number; width: number; height: number }) => void;
  onResizeEnd: () => void;
}

const ResizeHandle = ({ position, element, elementRef, onResizeStart, onResizeMove, onResizeEnd }: ResizeHandleProps) => {
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    
    onResizeStart();
    
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = element.width;
    const startHeight = element.height;
    const startElementX = element.x;
    const startElementY = element.y;
    
    const parent = elementRef.current?.parentElement;
    if (!parent) return;
    
    const parentRect = parent.getBoundingClientRect();

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = ((moveEvent.clientX - startX) / parentRect.width) * 100;
      const deltaY = ((moveEvent.clientY - startY) / parentRect.height) * 100;
      
      let newWidth = startWidth;
      let newHeight = startHeight;
      let newX = startElementX;
      let newY = startElementY;
      
      // Calculate new dimensions based on handle position
      switch (position) {
        case 'se':
          newWidth = Math.max(5, startWidth + deltaX);
          newHeight = Math.max(5, startHeight + deltaY);
          break;
        case 'sw':
          newWidth = Math.max(5, startWidth - deltaX);
          newHeight = Math.max(5, startHeight + deltaY);
          newX = startElementX + deltaX;
          break;
        case 'ne':
          newWidth = Math.max(5, startWidth + deltaX);
          newHeight = Math.max(5, startHeight - deltaY);
          newY = startElementY + deltaY;
          break;
        case 'nw':
          newWidth = Math.max(5, startWidth - deltaX);
          newHeight = Math.max(5, startHeight - deltaY);
          newX = startElementX + deltaX;
          newY = startElementY + deltaY;
          break;
      }
      
      // Clamp values
      newWidth = Math.min(100, Math.max(5, newWidth));
      newHeight = Math.min(100, Math.max(5, newHeight));
      newX = Math.max(0, Math.min(100 - newWidth, newX));
      newY = Math.max(0, Math.min(100 - newHeight, newY));
      
      // Update local preview state (immediate visual feedback)
      onResizeMove({ x: newX, y: newY, width: newWidth, height: newHeight });
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      onResizeEnd();
    };
    
    document.body.style.userSelect = 'none';
    document.body.style.cursor = `${position}-resize`;
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [position, element, elementRef, onResizeStart, onResizeMove, onResizeEnd]);

  const positionStyles: Record<string, string> = {
    nw: '-top-2 -left-2 cursor-nw-resize',
    ne: '-top-2 -right-2 cursor-ne-resize',
    sw: '-bottom-2 -left-2 cursor-sw-resize',
    se: '-bottom-2 -right-2 cursor-se-resize',
  };

  return (
    <div 
      className={`absolute w-4 h-4 bg-primary border-2 border-card rounded-full z-50 hover:scale-125 transition-transform ${positionStyles[position]}`}
      onMouseDown={handleMouseDown}
    />
  );
};
