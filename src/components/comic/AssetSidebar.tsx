import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DraggableAsset } from './DraggableAsset';
import { CHARACTERS, BACKGROUNDS, PROPS, SPEECH_BUBBLES, EFFECTS, AssetCategory } from '@/types/comic';
import { Users, Image, Package, MessageCircle, Sparkles, ChevronRight } from 'lucide-react';

const CATEGORIES: { id: AssetCategory; label: string; icon: React.ReactNode }[] = [
  { id: 'characters', label: 'Characters', icon: <Users className="w-4 h-4" /> },
  { id: 'backgrounds', label: 'Backgrounds', icon: <Image className="w-4 h-4" /> },
  { id: 'props', label: 'Props', icon: <Package className="w-4 h-4" /> },
  { id: 'bubbles', label: 'Bubbles', icon: <MessageCircle className="w-4 h-4" /> },
  { id: 'effects', label: 'Effects', icon: <Sparkles className="w-4 h-4" /> },
];

const getAssetsByCategory = (category: AssetCategory) => {
  switch (category) {
    case 'characters': return CHARACTERS;
    case 'backgrounds': return BACKGROUNDS;
    case 'props': return PROPS;
    case 'bubbles': return SPEECH_BUBBLES;
    case 'effects': return EFFECTS;
  }
};

export const AssetSidebar = () => {
  const [activeCategory, setActiveCategory] = useState<AssetCategory>('characters');
  const assets = getAssetsByCategory(activeCategory);

  return (
    <div className="w-64 h-full bg-sidebar border-r-4 border-comic-border flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b-4 border-comic-border bg-primary">
        <h2 className="font-bangers text-2xl text-primary-foreground tracking-wide">
          Assets
        </h2>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-col gap-1 p-2 bg-muted border-b-2 border-comic-border">
        {CATEGORIES.map((category) => (
          <button
            key={category.id}
            onClick={() => setActiveCategory(category.id)}
            className={`flex items-center gap-2 px-3 py-2 rounded-md font-comic text-sm transition-all
              ${activeCategory === category.id 
                ? 'bg-primary text-primary-foreground shadow-md' 
                : 'bg-card hover:bg-accent text-foreground'
              }`}
          >
            {category.icon}
            <span>{category.label}</span>
            {activeCategory === category.id && (
              <ChevronRight className="w-4 h-4 ml-auto" />
            )}
          </button>
        ))}
      </div>

      {/* Assets Grid */}
      <div className="flex-1 overflow-y-auto p-3">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-2 gap-2"
          >
            {assets.map((asset) => (
              <DraggableAsset key={asset.id} asset={asset} />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Instructions */}
      <div className="p-3 bg-accent/30 border-t-2 border-comic-border">
        <p className="text-xs font-comic text-muted-foreground text-center">
          Drag assets to the panels to add them to your comic!
        </p>
      </div>
    </div>
  );
};
