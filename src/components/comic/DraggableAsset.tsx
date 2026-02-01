import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Asset } from '@/types/comic';
import { motion } from 'framer-motion';

interface DraggableAssetProps {
  asset: Asset;
}

export const DraggableAsset = ({ asset }: DraggableAssetProps) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: asset.id,
    data: { asset },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : 1,
  };

  const renderAssetPreview = () => {
    if (asset.image) {
      return (
        <img 
          src={asset.image} 
          alt={asset.name}
          className="w-full h-full object-contain"
          draggable={false}
        />
      );
    }

    if (asset.emoji) {
      return <span className="text-3xl">{asset.emoji}</span>;
    }

    // Speech bubbles and effects without images
    if (asset.category === 'bubbles') {
      return (
        <div className="relative">
          {asset.id === 'normal' && (
            <div className="w-12 h-8 bg-card border-2 border-comic-border rounded-xl relative">
              <div className="absolute -bottom-1 left-3 w-2 h-2 bg-card border-b-2 border-r-2 border-comic-border transform rotate-45" />
            </div>
          )}
          {asset.id === 'shout' && (
            <div className="w-12 h-8 bg-accent border-2 border-comic-border font-bangers text-xs flex items-center justify-center"
              style={{ clipPath: 'polygon(10% 0%, 90% 0%, 100% 50%, 90% 100%, 10% 100%, 0% 50%)' }}>
              !
            </div>
          )}
          {asset.id === 'thought' && (
            <div className="w-12 h-8 bg-card border-2 border-comic-border rounded-full relative">
              <div className="absolute -bottom-2 left-2 w-2 h-2 bg-card border border-comic-border rounded-full" />
              <div className="absolute -bottom-4 left-1 w-1.5 h-1.5 bg-card border border-comic-border rounded-full" />
            </div>
          )}
          {asset.id === 'whisper' && (
            <div className="w-12 h-8 bg-card border-2 border-comic-border border-dashed rounded-xl opacity-70" />
          )}
        </div>
      );
    }

    if (asset.category === 'effects') {
      return (
        <div className="font-bangers text-sm text-secondary transform -rotate-6">
          {asset.name}
        </div>
      );
    }

    return <span className="text-2xl">📦</span>;
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="asset-item flex flex-col items-center justify-center gap-1 min-h-[80px] select-none"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      <div className="w-16 h-16 flex items-center justify-center">
        {renderAssetPreview()}
      </div>
      <span className="text-xs font-comic text-center text-foreground/80">{asset.name}</span>
    </motion.div>
  );
};
