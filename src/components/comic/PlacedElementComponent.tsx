import { useRef, useState, useEffect } from 'react';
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

  const handleDragStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (isPreview) return;
    e.stopPropagation();
    setIsDragging(true);
    onSelect();
  };

  const handleDrag = (e: MouseEvent | TouchEvent) => {
    if (!isDragging || !elementRef.current) return;

    const parent = elementRef.current.parentElement;
    if (!parent) return;

    const rect = parent.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;

    onUpdate({
      x: Math.max(0, Math.min(100 - element.width, x - element.width / 2)),
      y: Math.max(0, Math.min(100 - element.height, y - element.height / 2)),
    });
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleDrag);
      window.addEventListener('mouseup', handleDragEnd);
      window.addEventListener('touchmove', handleDrag);
      window.addEventListener('touchend', handleDragEnd);
      return () => {
        window.removeEventListener('mousemove', handleDrag);
        window.removeEventListener('mouseup', handleDragEnd);
        window.removeEventListener('touchmove', handleDrag);
        window.removeEventListener('touchend', handleDragEnd);
      };
    }
  }, [isDragging]);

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

  const animationClass = getAnimationClass(element.animation);

  return (
    <motion.div
      ref={elementRef}
      className={`absolute cursor-move ${animationClass} ${isSelected && !isPreview ? 'ring-2 ring-primary ring-offset-2' : ''}`}
      style={{
        left: `${element.x}%`,
        top: `${element.y}%`,
        width: `${element.width}%`,
        height: `${element.height}%`,
        zIndex: element.zIndex,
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

      {/* Selection handles */}
      {isSelected && !isPreview && (
        <>
          <div className="absolute -top-2 -left-2 w-4 h-4 bg-primary border-2 border-card rounded-full cursor-nw-resize" />
          <div className="absolute -top-2 -right-2 w-4 h-4 bg-primary border-2 border-card rounded-full cursor-ne-resize" />
          <div className="absolute -bottom-2 -left-2 w-4 h-4 bg-primary border-2 border-card rounded-full cursor-sw-resize" />
          <div className="absolute -bottom-2 -right-2 w-4 h-4 bg-primary border-2 border-card rounded-full cursor-se-resize" />
        </>
      )}
    </motion.div>
  );
};
