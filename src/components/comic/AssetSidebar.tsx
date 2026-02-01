import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { DraggableAsset } from './DraggableAsset';
import { CustomSpriteManagementPanel } from './CustomSpriteManagementPanel';
import {
  CHARACTERS,
  BACKGROUNDS,
  PROPS,
  SPEECH_BUBBLES,
  EFFECTS,
  AssetCategory,
  Asset,
  CustomSprite,
  CustomAssetCategory,
} from '@/types/comic';
import { useComicStore } from '@/hooks/useComicStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Users,
  Image,
  Package,
  MessageCircle,
  Sparkles,
  ChevronRight,
  FolderHeart,
  Upload,
  Search,
  Star,
  MoreVertical,
  Pencil,
  Copy,
  Trash2,
  Download,
  Clock,
  ImagePlus,
  HardDrive,
  Settings2,
} from 'lucide-react';
import { toast } from 'sonner';

// ============================================
// TYPES
// ============================================

type CategoryTab = AssetCategory | 'custom';

// ============================================
// CONSTANTS
// ============================================

const CATEGORIES: { id: CategoryTab; label: string; icon: React.ReactNode }[] = [
  { id: 'characters', label: 'Characters', icon: <Users className="w-4 h-4" /> },
  { id: 'backgrounds', label: 'Backgrounds', icon: <Image className="w-4 h-4" /> },
  { id: 'props', label: 'Props', icon: <Package className="w-4 h-4" /> },
  { id: 'bubbles', label: 'Bubbles', icon: <MessageCircle className="w-4 h-4" /> },
  { id: 'effects', label: 'Effects', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'custom', label: 'My Sprites', icon: <FolderHeart className="w-4 h-4" /> },
];

const MAX_STORAGE_MB = 50;

const getAssetsByCategory = (category: AssetCategory): Asset[] => {
  switch (category) {
    case 'characters': return CHARACTERS;
    case 'backgrounds': return BACKGROUNDS;
    case 'props': return PROPS;
    case 'bubbles': return SPEECH_BUBBLES;
    case 'effects': return EFFECTS;
    default: return [];
  }
};

// ============================================
// CUSTOM SPRITE CARD COMPONENT
// ============================================

interface CustomSpriteCardProps {
  sprite: CustomSprite;
  isFavorite: boolean;
  isRecentlyUsed: boolean;
  onFavoriteToggle: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onExport: () => void;
}

const CustomSpriteCard = ({
  sprite,
  isFavorite,
  isRecentlyUsed,
  onFavoriteToggle,
  onEdit,
  onDuplicate,
  onDelete,
  onExport,
}: CustomSpriteCardProps) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: sprite.id,
    data: { asset: sprite },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="asset-item relative flex flex-col items-center justify-center gap-1 min-h-[90px] select-none group"
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
    >
      {/* Favorite Star */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onFavoriteToggle();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className={`absolute top-1 left-1 p-1 rounded-full transition-all z-10
          ${isFavorite
            ? 'text-yellow-500 bg-yellow-500/20'
            : 'text-muted-foreground/50 hover:text-yellow-500 opacity-0 group-hover:opacity-100'
          }`}
      >
        <Star className={`w-3 h-3 ${isFavorite ? 'fill-current' : ''}`} />
      </button>

      {/* Context Menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-1 right-1 p-1 rounded-full text-muted-foreground/50 hover:text-foreground hover:bg-muted opacity-0 group-hover:opacity-100 transition-all z-10"
          >
            <MoreVertical className="w-3 h-3" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem onClick={onEdit} className="font-comic text-xs">
            <Pencil className="w-3 h-3 mr-2" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onDuplicate} className="font-comic text-xs">
            <Copy className="w-3 h-3 mr-2" />
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onExport} className="font-comic text-xs">
            <Download className="w-3 h-3 mr-2" />
            Export PNG
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onDelete} className="font-comic text-xs text-destructive">
            <Trash2 className="w-3 h-3 mr-2" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Recently Used Badge */}
      {isRecentlyUsed && (
        <Badge
          variant="secondary"
          className="absolute -top-1 -right-1 text-[8px] px-1 py-0 font-comic bg-primary/20 text-primary"
        >
          <Clock className="w-2 h-2 mr-0.5" />
          Recent
        </Badge>
      )}

      {/* Thumbnail */}
      <div
        className="w-14 h-14 flex items-center justify-center rounded overflow-hidden"
        style={{
          backgroundImage: `
            linear-gradient(45deg, #e0e0e0 25%, transparent 25%),
            linear-gradient(-45deg, #e0e0e0 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, #e0e0e0 75%),
            linear-gradient(-45deg, transparent 75%, #e0e0e0 75%)
          `,
          backgroundSize: '8px 8px',
          backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0px',
          backgroundColor: '#f5f5f5',
        }}
      >
        <img
          src={sprite.dataUrl || sprite.image}
          alt={sprite.name}
          className="max-w-full max-h-full object-contain"
          draggable={false}
        />
      </div>

      {/* Name */}
      <span
        className="text-xs font-comic text-center text-foreground/80 truncate w-full px-1"
        title={sprite.name}
      >
        {sprite.name}
      </span>
    </motion.div>
  );
};

// ============================================
// MAIN COMPONENT
// ============================================

export const AssetSidebar = () => {
  // ============================================
  // STORE
  // ============================================
  const {
    customSprites,
    customCategories,
    favoriteSpriteIds,
    recentlyUsedSpriteIds,
    openUploadModal,
    toggleFavoriteSprite,
    deleteCustomSprite,
    updateCustomSprite,
    isFavorite,
    getCustomAssetsForCategory,
  } = useComicStore();

  // ============================================
  // STATE
  // ============================================
  const [activeCategory, setActiveCategory] = useState<CategoryTab>('characters');
  const [customCategoryFilter, setCustomCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirmSprite, setDeleteConfirmSprite] = useState<CustomSprite | null>(null);
  const [editingSprite, setEditingSprite] = useState<CustomSprite | null>(null);
  const [editName, setEditName] = useState('');
  const [isManagementPanelOpen, setIsManagementPanelOpen] = useState(false);

  // ============================================
  // COMPUTED VALUES
  // ============================================

  // Filter and search custom sprites
  const filteredCustomSprites = useMemo(() => {
    let sprites = [...customSprites];

    // Filter by user category
    if (customCategoryFilter !== 'all') {
      sprites = sprites.filter(s => s.userCategory === customCategoryFilter);
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      sprites = sprites.filter(s =>
        s.name.toLowerCase().includes(query) ||
        s.tags?.some(tag => tag.toLowerCase().includes(query))
      );
    }

    // Sort: favorites first, then by uploadedAt
    sprites.sort((a, b) => {
      const aFav = favoriteSpriteIds.includes(a.id) ? 1 : 0;
      const bFav = favoriteSpriteIds.includes(b.id) ? 1 : 0;
      if (aFav !== bFav) return bFav - aFav;
      return (b.uploadedAt || 0) - (a.uploadedAt || 0);
    });

    return sprites;
  }, [customSprites, customCategoryFilter, searchQuery, favoriteSpriteIds]);

  // Calculate storage usage
  const storageUsedMB = useMemo(() => {
    const totalBytes = customSprites.reduce((sum, s) => sum + (s.fileSize || 0), 0);
    return totalBytes / (1024 * 1024);
  }, [customSprites]);

  const storagePercentage = Math.min(100, (storageUsedMB / MAX_STORAGE_MB) * 100);

  // Check if sprite was used recently (within 7 days)
  const isRecentlyUsed = (spriteId: string): boolean => {
    return recentlyUsedSpriteIds.includes(spriteId);
  };

  // Get built-in assets for current category
  const builtInAssets = activeCategory !== 'custom'
    ? getAssetsByCategory(activeCategory as AssetCategory)
    : [];

  // Get custom assets for current category (if it's a valid CustomAssetCategory)
  const customAssetsForCategory = useMemo(() => {
    if (activeCategory === 'custom') return [];
    const validCategories: CustomAssetCategory[] = ['characters', 'backgrounds', 'props', 'bubbles', 'effects'];
    if (validCategories.includes(activeCategory as CustomAssetCategory)) {
      return getCustomAssetsForCategory(activeCategory as CustomAssetCategory);
    }
    return [];
  }, [activeCategory, getCustomAssetsForCategory]);

  // ============================================
  // HANDLERS
  // ============================================

  const handleDeleteSprite = (sprite: CustomSprite) => {
    setDeleteConfirmSprite(sprite);
  };

  const confirmDelete = () => {
    if (deleteConfirmSprite) {
      deleteCustomSprite(deleteConfirmSprite.id);
      toast.success(`"${deleteConfirmSprite.name}" deleted`);
      setDeleteConfirmSprite(null);
    }
  };

  const handleEditSprite = (sprite: CustomSprite) => {
    setEditingSprite(sprite);
    setEditName(sprite.name);
  };

  const handleSaveEdit = () => {
    if (editingSprite && editName.trim()) {
      updateCustomSprite(editingSprite.id, { name: editName.trim() });
      toast.success('Sprite updated');
      setEditingSprite(null);
    }
  };

  const handleDuplicateSprite = (sprite: CustomSprite) => {
    // Create a duplicate by uploading the same data
    const duplicatedName = `${sprite.name} (Copy)`;
    const duplicatedSprite: CustomSprite = {
      ...sprite,
      id: `custom-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: duplicatedName,
      uploadedAt: Date.now(),
    };
    // We need to add this to the store - for now just show a toast
    // In a real implementation, we'd add an addCustomSprite action
    toast.info('Duplicate feature coming soon!');
  };

  const handleExportSprite = (sprite: CustomSprite) => {
    try {
      const link = document.createElement('a');
      link.download = `${sprite.name.replace(/[^a-z0-9]/gi, '_')}.png`;
      link.href = sprite.dataUrl || sprite.image || '';
      link.click();
      toast.success('Sprite exported');
    } catch (error) {
      toast.error('Failed to export sprite');
    }
  };

  // ============================================
  // RENDER
  // ============================================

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
            {category.id === 'custom' && customSprites.length > 0 && (
              <Badge variant="secondary" className="ml-auto text-xs px-1.5 py-0">
                {customSprites.length}
              </Badge>
            )}
            {activeCategory === category.id && category.id !== 'custom' && (
              <ChevronRight className="w-4 h-4 ml-auto" />
            )}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {activeCategory === 'custom' ? (
            // ============================================
            // CUSTOM SPRITES TAB
            // ============================================
            <motion.div
              key="custom"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col h-full"
            >
              {/* Custom Sprites Header */}
              <div className="p-3 space-y-2 border-b border-border">
                {/* Upload Button */}
                <Button
                  onClick={openUploadModal}
                  className="w-full font-bangers"
                  size="sm"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload New
                </Button>

                {/* Category Filter & Search */}
                <div className="flex gap-2">
                  <Select value={customCategoryFilter} onValueChange={setCustomCategoryFilter}>
                    <SelectTrigger className="flex-1 h-8 text-xs font-comic">
                      <SelectValue placeholder="All" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="font-comic text-xs">All Sprites</SelectItem>
                      {customCategories.map(cat => (
                        <SelectItem key={cat} value={cat} className="font-comic text-xs">
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Search Input */}
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search sprites..."
                    className="h-8 pl-7 text-xs font-comic"
                  />
                </div>
              </div>

              {/* Custom Sprites Grid */}
              <div className="flex-1 overflow-y-auto p-3">
                {filteredCustomSprites.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    {filteredCustomSprites.map((sprite) => (
                      <CustomSpriteCard
                        key={sprite.id}
                        sprite={sprite}
                        isFavorite={isFavorite(sprite.id)}
                        isRecentlyUsed={isRecentlyUsed(sprite.id)}
                        onFavoriteToggle={() => toggleFavoriteSprite(sprite.id)}
                        onEdit={() => handleEditSprite(sprite)}
                        onDuplicate={() => handleDuplicateSprite(sprite)}
                        onDelete={() => handleDeleteSprite(sprite)}
                        onExport={() => handleExportSprite(sprite)}
                      />
                    ))}
                  </div>
                ) : (
                  // Empty State
                  <div className="flex flex-col items-center justify-center h-full text-center p-4">
                    <ImagePlus className="w-12 h-12 text-muted-foreground/50 mb-3" />
                    <p className="font-comic text-sm text-muted-foreground mb-1">
                      {searchQuery || customCategoryFilter !== 'all'
                        ? 'No sprites match your search'
                        : 'No custom sprites yet'}
                    </p>
                    <p className="font-comic text-xs text-muted-foreground/70 mb-4">
                      {searchQuery || customCategoryFilter !== 'all'
                        ? 'Try different filters'
                        : 'Upload your first one!'}
                    </p>
                    {!searchQuery && customCategoryFilter === 'all' && (
                      <Button
                        onClick={openUploadModal}
                        variant="outline"
                        size="sm"
                        className="font-comic"
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        Upload Sprite
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {/* Storage Usage */}
              <div className="p-3 bg-muted/50 border-t border-border space-y-2">
                <div className="flex items-center justify-between text-xs font-comic text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <HardDrive className="w-3 h-3" />
                    Storage
                  </span>
                  <span>{storageUsedMB.toFixed(1)} MB / {MAX_STORAGE_MB} MB</span>
                </div>
                <Progress value={storagePercentage} className="h-1.5" />
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full h-7 text-xs font-comic"
                  onClick={() => setIsManagementPanelOpen(true)}
                >
                  <Settings2 className="w-3 h-3 mr-1" />
                  Manage Sprites
                </Button>
              </div>
            </motion.div>
          ) : (
            // ============================================
            // BUILT-IN ASSETS TAB (with custom assets)
            // ============================================
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="p-3 space-y-4"
            >
              {/* Built-in Assets */}
              <div>
                <h3 className="font-comic text-xs text-muted-foreground mb-2 flex items-center gap-1">
                  <Package className="w-3 h-3" />
                  Built-in
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {builtInAssets.map((asset) => (
                    <DraggableAsset key={asset.id} asset={asset} />
                  ))}
                </div>
              </div>

              {/* Custom Assets for this category */}
              <div className="border-t border-border pt-3">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-comic text-xs text-muted-foreground flex items-center gap-1">
                    <FolderHeart className="w-3 h-3" />
                    My {activeCategory.charAt(0).toUpperCase() + activeCategory.slice(1)}
                    {customAssetsForCategory.length > 0 && (
                      <Badge variant="secondary" className="ml-1 text-[10px] px-1 py-0">
                        {customAssetsForCategory.length}
                      </Badge>
                    )}
                  </h3>
                  <Button
                    onClick={openUploadModal}
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs font-comic"
                  >
                    <Upload className="w-3 h-3 mr-1" />
                    Add
                  </Button>
                </div>

                {customAssetsForCategory.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    {customAssetsForCategory.map((sprite) => (
                      <CustomSpriteCard
                        key={sprite.id}
                        sprite={sprite}
                        isFavorite={isFavorite(sprite.id)}
                        isRecentlyUsed={isRecentlyUsed(sprite.id)}
                        onFavoriteToggle={() => toggleFavoriteSprite(sprite.id)}
                        onEdit={() => handleEditSprite(sprite)}
                        onDuplicate={() => handleDuplicateSprite(sprite)}
                        onDelete={() => handleDeleteSprite(sprite)}
                        onExport={() => handleExportSprite(sprite)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 bg-muted/30 rounded-lg">
                    <ImagePlus className="w-8 h-8 mx-auto text-muted-foreground/40 mb-2" />
                    <p className="text-xs font-comic text-muted-foreground">
                      No custom {activeCategory} yet
                    </p>
                    <Button
                      onClick={openUploadModal}
                      variant="link"
                      size="sm"
                      className="text-xs font-comic mt-1 h-auto p-0"
                    >
                      Upload your own
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Instructions (only for built-in assets) */}
      {activeCategory !== 'custom' && (
        <div className="p-3 bg-accent/30 border-t-2 border-comic-border">
          <p className="text-xs font-comic text-muted-foreground text-center">
            Drag assets to the panels to add them to your comic!
          </p>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteConfirmSprite} onOpenChange={() => setDeleteConfirmSprite(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-bangers">Delete Sprite?</AlertDialogTitle>
            <AlertDialogDescription className="font-comic">
              Are you sure you want to delete "{deleteConfirmSprite?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="font-comic">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="font-comic bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Sprite Dialog */}
      <AlertDialog open={!!editingSprite} onOpenChange={() => setEditingSprite(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-bangers">Edit Sprite</AlertDialogTitle>
            <AlertDialogDescription className="font-comic">
              Update the sprite name.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Sprite name"
              className="font-comic"
              autoFocus
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel className="font-comic">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSaveEdit} className="font-comic" disabled={!editName.trim()}>
              Save
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Sprite Management Panel */}
      <CustomSpriteManagementPanel
        isOpen={isManagementPanelOpen}
        onClose={() => setIsManagementPanelOpen(false)}
      />
    </div>
  );
};
