import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import {
  Settings2,
  Grid3X3,
  List,
  Search,
  SortAsc,
  SortDesc,
  Trash2,
  Download,
  Upload,
  FolderPlus,
  Pencil,
  Eye,
  Check,
  X,
  MoreVertical,
  GripVertical,
  HardDrive,
  PieChart,
  Clock,
  AlertTriangle,
  Archive,
  CloudUpload,
  RefreshCw,
  Sparkles,
  Image,
  Calendar,
  FileImage,
  ChevronRight,
  FolderOpen,
  Layers,
} from 'lucide-react';
import { useComicStore } from '@/hooks/useComicStore';
import { CustomSprite } from '@/types/comic';

// ============================================
// TYPES
// ============================================

type SortField = 'name' | 'uploadedAt' | 'fileSize' | 'lastUsed';
type SortDirection = 'asc' | 'desc';
type ViewMode = 'grid' | 'list';

interface ManagementPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

// ============================================
// CONSTANTS
// ============================================

const MAX_STORAGE_OPTIONS = [10, 25, 50, 75, 100];
const DEFAULT_MAX_STORAGE_MB = 50;

// ============================================
// HELPER FUNCTIONS
// ============================================

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDate = (timestamp: number | undefined): string => {
  if (!timestamp) return 'Never';
  const date = new Date(timestamp);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  return date.toLocaleDateString();
};

const isUnused = (sprite: CustomSprite, days: number = 30): boolean => {
  if (!sprite.lastUsed) return true;
  const daysSinceUsed = (Date.now() - sprite.lastUsed) / (1000 * 60 * 60 * 24);
  return daysSinceUsed > days;
};

// ============================================
// MAIN COMPONENT
// ============================================

export const CustomSpriteManagementPanel = ({ isOpen, onClose }: ManagementPanelProps) => {
  const {
    customSprites,
    customCategories,
    deleteCustomSprite,
    updateCustomSprite,
    addCustomCategory,
    renameCustomCategory,
    deleteCustomCategory,
  } = useComicStore();

  // ============================================
  // STATE
  // ============================================

  // Tab state
  const [activeTab, setActiveTab] = useState('sprites');

  // All Sprites tab state
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [sortField, setSortField] = useState<SortField>('uploadedAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [selectedSpriteIds, setSelectedSpriteIds] = useState<Set<string>>(new Set());
  const [editingSpriteId, setEditingSpriteId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  // Categories tab state
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategoryName, setEditingCategoryName] = useState<string | null>(null);
  const [editingCategoryValue, setEditingCategoryValue] = useState('');
  const [categoryOrder, setCategoryOrder] = useState<string[]>(customCategories);

  // Storage tab state
  const [maxStorageMB, setMaxStorageMB] = useState(DEFAULT_MAX_STORAGE_MB);
  const [autoBackup, setAutoBackup] = useState(false);
  const [autoCleanup, setAutoCleanup] = useState(false);
  const [autoRemoveBackground, setAutoRemoveBackground] = useState(true);

  // Dialog state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [previewSprite, setPreviewSprite] = useState<CustomSprite | null>(null);

  // ============================================
  // COMPUTED VALUES
  // ============================================

  // Filtered and sorted sprites
  const filteredSprites = useMemo(() => {
    let sprites = [...customSprites];

    // Filter by category
    if (filterCategory !== 'all') {
      sprites = sprites.filter(s => s.userCategory === filterCategory);
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      sprites = sprites.filter(s =>
        s.name.toLowerCase().includes(query) ||
        s.tags?.some(tag => tag.toLowerCase().includes(query)) ||
        s.originalFilename?.toLowerCase().includes(query)
      );
    }

    // Sort
    sprites.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'uploadedAt':
          comparison = (a.uploadedAt || 0) - (b.uploadedAt || 0);
          break;
        case 'fileSize':
          comparison = (a.fileSize || 0) - (b.fileSize || 0);
          break;
        case 'lastUsed':
          comparison = (a.lastUsed || 0) - (b.lastUsed || 0);
          break;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return sprites;
  }, [customSprites, filterCategory, searchQuery, sortField, sortDirection]);

  // Storage calculations
  const storageStats = useMemo(() => {
    const totalBytes = customSprites.reduce((sum, s) => sum + (s.fileSize || 0), 0);
    const usedMB = totalBytes / (1024 * 1024);
    const percentage = (usedMB / maxStorageMB) * 100;
    const unusedSprites = customSprites.filter(s => isUnused(s, 30));
    const largeSprites = [...customSprites]
      .sort((a, b) => (b.fileSize || 0) - (a.fileSize || 0))
      .slice(0, 5);

    // Category breakdown
    const categoryBreakdown = customCategories.map(cat => ({
      name: cat,
      count: customSprites.filter(s => s.userCategory === cat).length,
      size: customSprites
        .filter(s => s.userCategory === cat)
        .reduce((sum, s) => sum + (s.fileSize || 0), 0),
    }));

    return {
      totalBytes,
      usedMB,
      percentage: Math.min(100, percentage),
      unusedSprites,
      largeSprites,
      categoryBreakdown,
    };
  }, [customSprites, customCategories, maxStorageMB]);

  // ============================================
  // HANDLERS
  // ============================================

  const handleSelectAll = useCallback(() => {
    if (selectedSpriteIds.size === filteredSprites.length) {
      setSelectedSpriteIds(new Set());
    } else {
      setSelectedSpriteIds(new Set(filteredSprites.map(s => s.id)));
    }
  }, [filteredSprites, selectedSpriteIds]);

  const handleSelectSprite = useCallback((id: string) => {
    setSelectedSpriteIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleSelectUnused = useCallback(() => {
    const unusedIds = customSprites.filter(s => isUnused(s, 30)).map(s => s.id);
    setSelectedSpriteIds(new Set(unusedIds));
  }, [customSprites]);

  const handleSelectLarge = useCallback(() => {
    const largeIds = customSprites.filter(s => (s.fileSize || 0) > 1024 * 1024).map(s => s.id);
    setSelectedSpriteIds(new Set(largeIds));
  }, [customSprites]);

  const handleBulkDelete = useCallback(() => {
    selectedSpriteIds.forEach(id => deleteCustomSprite(id));
    toast.success(`Deleted ${selectedSpriteIds.size} sprites`);
    setSelectedSpriteIds(new Set());
    setBulkDeleteOpen(false);
  }, [selectedSpriteIds, deleteCustomSprite]);

  const handleBulkChangeCategory = useCallback((category: string) => {
    selectedSpriteIds.forEach(id => {
      updateCustomSprite(id, { userCategory: category });
    });
    toast.success(`Moved ${selectedSpriteIds.size} sprites to "${category}"`);
    setSelectedSpriteIds(new Set());
  }, [selectedSpriteIds, updateCustomSprite]);

  const handleExportSelected = useCallback(() => {
    // Export selected sprites as individual downloads
    const sprites = customSprites.filter(s => selectedSpriteIds.has(s.id));
    sprites.forEach(sprite => {
      const link = document.createElement('a');
      link.download = `${sprite.name.replace(/[^a-z0-9]/gi, '_')}.png`;
      link.href = sprite.dataUrl || sprite.image || '';
      link.click();
    });
    toast.success(`Exported ${sprites.length} sprites`);
  }, [customSprites, selectedSpriteIds]);

  const handleSaveSpriteName = useCallback((spriteId: string) => {
    if (editingName.trim()) {
      updateCustomSprite(spriteId, { name: editingName.trim() });
      toast.success('Sprite renamed');
    }
    setEditingSpriteId(null);
    setEditingName('');
  }, [editingName, updateCustomSprite]);

  const handleAddCategory = useCallback(() => {
    if (newCategoryName.trim()) {
      addCustomCategory(newCategoryName.trim());
      setNewCategoryName('');
      toast.success('Category created');
    }
  }, [newCategoryName, addCustomCategory]);

  const handleSaveCategoryName = useCallback(() => {
    if (editingCategoryName && editingCategoryValue.trim()) {
      renameCustomCategory(editingCategoryName, editingCategoryValue.trim());
      toast.success('Category renamed');
    }
    setEditingCategoryName(null);
    setEditingCategoryValue('');
  }, [editingCategoryName, editingCategoryValue, renameCustomCategory]);

  const handleDeleteCategory = useCallback((category: string) => {
    deleteCustomCategory(category);
    toast.success('Category deleted');
  }, [deleteCustomCategory]);

  const handleExportAll = useCallback(() => {
    // Export all sprites
    customSprites.forEach(sprite => {
      const link = document.createElement('a');
      link.download = `${sprite.name.replace(/[^a-z0-9]/gi, '_')}.png`;
      link.href = sprite.dataUrl || sprite.image || '';
      link.click();
    });
    toast.success(`Exported ${customSprites.length} sprites`);
  }, [customSprites]);

  const handleCleanupUnused = useCallback(() => {
    const unusedIds = customSprites.filter(s => isUnused(s, 30)).map(s => s.id);
    unusedIds.forEach(id => deleteCustomSprite(id));
    toast.success(`Deleted ${unusedIds.length} unused sprites`);
  }, [customSprites, deleteCustomSprite]);

  // ============================================
  // RENDER
  // ============================================

  return (
    <>
      <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <SheetContent side="right" className="w-full sm:max-w-xl p-0 flex flex-col">
          {/* Header */}
          <SheetHeader className="p-4 border-b border-border shrink-0">
            <SheetTitle className="font-bangers text-xl flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-primary" />
              Manage Custom Sprites
            </SheetTitle>
          </SheetHeader>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
            <TabsList className="grid grid-cols-3 mx-4 mt-4">
              <TabsTrigger value="sprites" className="font-comic text-xs">
                <Layers className="w-3 h-3 mr-1" />
                All Sprites
              </TabsTrigger>
              <TabsTrigger value="categories" className="font-comic text-xs">
                <FolderOpen className="w-3 h-3 mr-1" />
                Categories
              </TabsTrigger>
              <TabsTrigger value="storage" className="font-comic text-xs">
                <HardDrive className="w-3 h-3 mr-1" />
                Storage
              </TabsTrigger>
            </TabsList>

            {/* ============================================ */}
            {/* ALL SPRITES TAB */}
            {/* ============================================ */}
            <TabsContent value="sprites" className="flex-1 flex flex-col overflow-hidden m-0 p-4 pt-2">
              {/* Toolbar */}
              <div className="space-y-2 shrink-0">
                {/* View & Sort */}
                <div className="flex items-center gap-2">
                  {/* View Toggle */}
                  <div className="flex border rounded-md">
                    <Button
                      variant={viewMode === 'list' ? 'default' : 'ghost'}
                      size="sm"
                      className="h-8 px-2"
                      onClick={() => setViewMode('list')}
                    >
                      <List className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={viewMode === 'grid' ? 'default' : 'ghost'}
                      size="sm"
                      className="h-8 px-2"
                      onClick={() => setViewMode('grid')}
                    >
                      <Grid3X3 className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Sort */}
                  <Select value={sortField} onValueChange={(v) => setSortField(v as SortField)}>
                    <SelectTrigger className="w-32 h-8 text-xs font-comic">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="name" className="text-xs font-comic">Name</SelectItem>
                      <SelectItem value="uploadedAt" className="text-xs font-comic">Date Added</SelectItem>
                      <SelectItem value="fileSize" className="text-xs font-comic">Size</SelectItem>
                      <SelectItem value="lastUsed" className="text-xs font-comic">Last Used</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2"
                    onClick={() => setSortDirection(d => d === 'asc' ? 'desc' : 'asc')}
                  >
                    {sortDirection === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
                  </Button>

                  {/* Category Filter */}
                  <Select value={filterCategory} onValueChange={setFilterCategory}>
                    <SelectTrigger className="w-28 h-8 text-xs font-comic">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs font-comic">All</SelectItem>
                      {customCategories.map(cat => (
                        <SelectItem key={cat} value={cat} className="text-xs font-comic">{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, tag, or filename..."
                    className="pl-8 h-8 text-xs font-comic"
                  />
                </div>

                {/* Bulk Actions */}
                {selectedSpriteIds.size > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2 p-2 bg-primary/10 rounded-md"
                  >
                    <span className="text-xs font-comic font-bold text-primary">
                      {selectedSpriteIds.size} selected
                    </span>
                    <div className="flex-1" />
                    <Select onValueChange={handleBulkChangeCategory}>
                      <SelectTrigger className="w-28 h-7 text-xs font-comic">
                        <SelectValue placeholder="Move to..." />
                      </SelectTrigger>
                      <SelectContent>
                        {customCategories.map(cat => (
                          <SelectItem key={cat} value={cat} className="text-xs font-comic">{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={handleExportSelected}>
                      <Download className="w-3 h-3 mr-1" />
                      Export
                    </Button>
                    <Button size="sm" variant="destructive" className="h-7 text-xs" onClick={() => setBulkDeleteOpen(true)}>
                      <Trash2 className="w-3 h-3 mr-1" />
                      Delete
                    </Button>
                  </motion.div>
                )}

                {/* Quick Select */}
                <div className="flex items-center gap-2 text-xs">
                  <Checkbox
                    checked={selectedSpriteIds.size === filteredSprites.length && filteredSprites.length > 0}
                    onCheckedChange={handleSelectAll}
                  />
                  <span className="font-comic text-muted-foreground">Select all</span>
                  <span className="text-muted-foreground">•</span>
                  <button onClick={handleSelectUnused} className="font-comic text-primary hover:underline">
                    Unused ({storageStats.unusedSprites.length})
                  </button>
                  <span className="text-muted-foreground">•</span>
                  <button onClick={handleSelectLarge} className="font-comic text-primary hover:underline">
                    Over 1MB
                  </button>
                </div>
              </div>

              {/* Sprite List */}
              <ScrollArea className="flex-1 mt-3">
                {filteredSprites.length > 0 ? (
                  viewMode === 'list' ? (
                    <div className="space-y-1">
                      {filteredSprites.map(sprite => (
                        <div
                          key={sprite.id}
                          className={`flex items-center gap-2 p-2 rounded-md hover:bg-muted/50 transition-colors ${
                            selectedSpriteIds.has(sprite.id) ? 'bg-primary/10' : ''
                          }`}
                        >
                          <Checkbox
                            checked={selectedSpriteIds.has(sprite.id)}
                            onCheckedChange={() => handleSelectSprite(sprite.id)}
                          />
                          
                          {/* Thumbnail */}
                          <div
                            className="w-10 h-10 rounded overflow-hidden shrink-0"
                            style={{
                              backgroundImage: 'linear-gradient(45deg, #e0e0e0 25%, transparent 25%), linear-gradient(-45deg, #e0e0e0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e0e0e0 75%), linear-gradient(-45deg, transparent 75%, #e0e0e0 75%)',
                              backgroundSize: '8px 8px',
                              backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0px',
                              backgroundColor: '#f5f5f5',
                            }}
                          >
                            <img
                              src={sprite.dataUrl || sprite.image}
                              alt={sprite.name}
                              className="w-full h-full object-contain"
                            />
                          </div>

                          {/* Name */}
                          <div className="flex-1 min-w-0">
                            {editingSpriteId === sprite.id ? (
                              <div className="flex items-center gap-1">
                                <Input
                                  value={editingName}
                                  onChange={(e) => setEditingName(e.target.value)}
                                  className="h-6 text-xs font-comic"
                                  autoFocus
                                  onKeyDown={(e) => e.key === 'Enter' && handleSaveSpriteName(sprite.id)}
                                />
                                <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => handleSaveSpriteName(sprite.id)}>
                                  <Check className="w-3 h-3" />
                                </Button>
                                <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => setEditingSpriteId(null)}>
                                  <X className="w-3 h-3" />
                                </Button>
                              </div>
                            ) : (
                              <p className="text-sm font-comic truncate">{sprite.name}</p>
                            )}
                            <p className="text-xs text-muted-foreground font-comic">
                              {sprite.userCategory} • {formatFileSize(sprite.fileSize || 0)}
                            </p>
                          </div>

                          {/* Last Used */}
                          <div className="text-xs text-muted-foreground font-comic hidden sm:block">
                            {formatDate(sprite.lastUsed)}
                          </div>

                          {/* Actions */}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setPreviewSprite(sprite)}>
                                <Eye className="w-3 h-3 mr-2" />
                                Preview
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => {
                                setEditingSpriteId(sprite.id);
                                setEditingName(sprite.name);
                              }}>
                                <Pencil className="w-3 h-3 mr-2" />
                                Rename
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => {
                                const link = document.createElement('a');
                                link.download = `${sprite.name}.png`;
                                link.href = sprite.dataUrl || '';
                                link.click();
                              }}>
                                <Download className="w-3 h-3 mr-2" />
                                Export
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => {
                                  deleteCustomSprite(sprite.id);
                                  toast.success('Sprite deleted');
                                }}
                              >
                                <Trash2 className="w-3 h-3 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      ))}
                    </div>
                  ) : (
                    // Grid View
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {filteredSprites.map(sprite => (
                        <div
                          key={sprite.id}
                          className={`relative p-2 rounded-lg border transition-all cursor-pointer hover:border-primary ${
                            selectedSpriteIds.has(sprite.id) ? 'border-primary bg-primary/10' : 'border-border'
                          }`}
                          onClick={() => handleSelectSprite(sprite.id)}
                        >
                          <Checkbox
                            checked={selectedSpriteIds.has(sprite.id)}
                            className="absolute top-1 left-1 z-10"
                            onClick={(e) => e.stopPropagation()}
                            onCheckedChange={() => handleSelectSprite(sprite.id)}
                          />
                          <div
                            className="aspect-square rounded overflow-hidden mb-1"
                            style={{
                              backgroundImage: 'linear-gradient(45deg, #e0e0e0 25%, transparent 25%), linear-gradient(-45deg, #e0e0e0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e0e0e0 75%), linear-gradient(-45deg, transparent 75%, #e0e0e0 75%)',
                              backgroundSize: '8px 8px',
                              backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0px',
                              backgroundColor: '#f5f5f5',
                            }}
                          >
                            <img
                              src={sprite.dataUrl || sprite.image}
                              alt={sprite.name}
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <p className="text-xs font-comic truncate text-center">{sprite.name}</p>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <div className="flex flex-col items-center justify-center h-40 text-center">
                    <FileImage className="w-10 h-10 text-muted-foreground/50 mb-2" />
                    <p className="font-comic text-sm text-muted-foreground">No sprites found</p>
                  </div>
                )}
              </ScrollArea>

              {/* Stats */}
              <div className="shrink-0 pt-2 mt-2 border-t border-border text-xs font-comic text-muted-foreground">
                Showing {filteredSprites.length} of {customSprites.length} sprites
              </div>
            </TabsContent>

            {/* ============================================ */}
            {/* CATEGORIES TAB */}
            {/* ============================================ */}
            <TabsContent value="categories" className="flex-1 flex flex-col overflow-hidden m-0 p-4 pt-2">
              {/* Add Category */}
              <div className="flex gap-2 shrink-0 mb-4">
                <Input
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="New category name..."
                  className="h-9 font-comic"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
                />
                <Button onClick={handleAddCategory} disabled={!newCategoryName.trim()} className="h-9">
                  <FolderPlus className="w-4 h-4 mr-1" />
                  Add
                </Button>
              </div>

              {/* Categories List */}
              <ScrollArea className="flex-1">
                <Reorder.Group values={categoryOrder} onReorder={setCategoryOrder} className="space-y-2">
                  {customCategories.map(category => {
                    const spriteCount = customSprites.filter(s => s.userCategory === category).length;
                    const isEditing = editingCategoryName === category;
                    
                    return (
                      <Reorder.Item key={category} value={category}>
                        <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg group">
                          <GripVertical className="w-4 h-4 text-muted-foreground cursor-grab" />
                          
                          {isEditing ? (
                            <div className="flex-1 flex items-center gap-2">
                              <Input
                                value={editingCategoryValue}
                                onChange={(e) => setEditingCategoryValue(e.target.value)}
                                className="h-8 font-comic"
                                autoFocus
                                onKeyDown={(e) => e.key === 'Enter' && handleSaveCategoryName()}
                              />
                              <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={handleSaveCategoryName}>
                                <Check className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => setEditingCategoryName(null)}>
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          ) : (
                            <>
                              <FolderOpen className="w-4 h-4 text-primary" />
                              <span className="flex-1 font-comic">{category}</span>
                              <Badge variant="secondary" className="font-comic">
                                {spriteCount}
                              </Badge>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100"
                                onClick={() => {
                                  setEditingCategoryName(category);
                                  setEditingCategoryValue(category);
                                }}
                              >
                                <Pencil className="w-3 h-3" />
                              </Button>
                              {category !== 'My Sprites' && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 text-destructive"
                                  onClick={() => handleDeleteCategory(category)}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              )}
                            </>
                          )}
                        </div>
                      </Reorder.Item>
                    );
                  })}
                </Reorder.Group>
              </ScrollArea>
            </TabsContent>

            {/* ============================================ */}
            {/* STORAGE TAB */}
            {/* ============================================ */}
            <TabsContent value="storage" className="flex-1 flex flex-col overflow-hidden m-0 p-4 pt-2">
              <ScrollArea className="flex-1">
                <div className="space-y-6">
                  {/* Storage Overview */}
                  <div className="p-4 bg-muted/50 rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-comic font-bold flex items-center gap-2">
                        <PieChart className="w-4 h-4 text-primary" />
                        Storage Used
                      </span>
                      <span className="font-comic text-sm">
                        {storageStats.usedMB.toFixed(2)} MB / {maxStorageMB} MB
                      </span>
                    </div>
                    <Progress value={storageStats.percentage} className="h-3" />
                    <p className="text-xs font-comic text-muted-foreground">
                      {customSprites.length} sprites stored
                    </p>
                  </div>

                  {/* Category Breakdown */}
                  <div className="space-y-2">
                    <h4 className="font-bangers text-sm flex items-center gap-2">
                      <Layers className="w-4 h-4" />
                      Storage by Category
                    </h4>
                    {storageStats.categoryBreakdown.map(cat => (
                      <div key={cat.name} className="flex items-center gap-2">
                        <span className="font-comic text-sm w-24 truncate">{cat.name}</span>
                        <Progress
                          value={(cat.size / (storageStats.totalBytes || 1)) * 100}
                          className="flex-1 h-2"
                        />
                        <span className="font-comic text-xs text-muted-foreground w-16 text-right">
                          {formatFileSize(cat.size)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  {/* Largest Sprites */}
                  <div className="space-y-2">
                    <h4 className="font-bangers text-sm flex items-center gap-2">
                      <Image className="w-4 h-4" />
                      Largest Sprites
                    </h4>
                    {storageStats.largeSprites.map(sprite => (
                      <div key={sprite.id} className="flex items-center gap-2 text-sm">
                        <div className="w-8 h-8 rounded overflow-hidden shrink-0 bg-muted">
                          <img src={sprite.dataUrl} alt="" className="w-full h-full object-contain" />
                        </div>
                        <span className="font-comic flex-1 truncate">{sprite.name}</span>
                        <span className="font-comic text-muted-foreground">{formatFileSize(sprite.fileSize || 0)}</span>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  {/* Unused Sprites */}
                  <div className="space-y-2">
                    <h4 className="font-bangers text-sm flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Unused Sprites (30+ days)
                    </h4>
                    {storageStats.unusedSprites.length > 0 ? (
                      <>
                        <p className="font-comic text-xs text-muted-foreground">
                          {storageStats.unusedSprites.length} sprites haven't been used recently
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          className="font-comic"
                          onClick={handleCleanupUnused}
                        >
                          <Trash2 className="w-3 h-3 mr-2" />
                          Delete All Unused
                        </Button>
                      </>
                    ) : (
                      <p className="font-comic text-xs text-muted-foreground">
                        All sprites are being used regularly!
                      </p>
                    )}
                  </div>

                  <Separator />

                  {/* Import/Export */}
                  <div className="space-y-2">
                    <h4 className="font-bangers text-sm flex items-center gap-2">
                      <Archive className="w-4 h-4" />
                      Import / Export
                    </h4>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1 font-comic" onClick={handleExportAll}>
                        <Download className="w-3 h-3 mr-2" />
                        Export All
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1 font-comic" disabled>
                        <Upload className="w-3 h-3 mr-2" />
                        Import ZIP
                      </Button>
                    </div>
                    <Button variant="outline" size="sm" className="w-full font-comic" disabled>
                      <CloudUpload className="w-3 h-3 mr-2" />
                      Backup to Cloud (Coming Soon)
                    </Button>
                  </div>

                  <Separator />

                  {/* Settings */}
                  <div className="space-y-4">
                    <h4 className="font-bangers text-sm flex items-center gap-2">
                      <Settings2 className="w-4 h-4" />
                      Settings
                    </h4>

                    {/* Max Storage */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="font-comic text-sm">Maximum Storage</Label>
                        <span className="font-comic text-sm text-muted-foreground">{maxStorageMB} MB</span>
                      </div>
                      <Slider
                        value={[maxStorageMB]}
                        onValueChange={([v]) => setMaxStorageMB(v)}
                        min={10}
                        max={100}
                        step={10}
                      />
                    </div>

                    {/* Auto Settings */}
                    <div className="flex items-center justify-between">
                      <Label className="font-comic text-sm">Auto-remove background on upload</Label>
                      <Switch checked={autoRemoveBackground} onCheckedChange={setAutoRemoveBackground} />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="font-comic text-sm">Auto-cleanup old sprites</Label>
                      <Switch checked={autoCleanup} onCheckedChange={setAutoCleanup} />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="font-comic text-sm">Auto-backup (Coming Soon)</Label>
                      <Switch checked={autoBackup} onCheckedChange={setAutoBackup} disabled />
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </SheetContent>
      </Sheet>

      {/* Bulk Delete Confirmation */}
      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-bangers">Delete {selectedSpriteIds.size} Sprites?</AlertDialogTitle>
            <AlertDialogDescription className="font-comic">
              This action cannot be undone. All selected sprites will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="font-comic">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkDelete} className="font-comic bg-destructive text-destructive-foreground">
              Delete All
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Preview Dialog */}
      <AlertDialog open={!!previewSprite} onOpenChange={() => setPreviewSprite(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-bangers">{previewSprite?.name}</AlertDialogTitle>
          </AlertDialogHeader>
          <div
            className="aspect-square rounded-lg overflow-hidden mx-auto max-w-64"
            style={{
              backgroundImage: 'linear-gradient(45deg, #e0e0e0 25%, transparent 25%), linear-gradient(-45deg, #e0e0e0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e0e0e0 75%), linear-gradient(-45deg, transparent 75%, #e0e0e0 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
              backgroundColor: '#f5f5f5',
            }}
          >
            {previewSprite && (
              <img
                src={previewSprite.dataUrl || previewSprite.image}
                alt={previewSprite.name}
                className="w-full h-full object-contain"
              />
            )}
          </div>
          {previewSprite && (
            <div className="text-sm font-comic text-muted-foreground space-y-1">
              <p>Category: {previewSprite.userCategory}</p>
              <p>Size: {formatFileSize(previewSprite.fileSize || 0)}</p>
              <p>Added: {formatDate(previewSprite.uploadedAt)}</p>
              <p>Last used: {formatDate(previewSprite.lastUsed)}</p>
              {previewSprite.tags && previewSprite.tags.length > 0 && (
                <p>Tags: {previewSprite.tags.join(', ')}</p>
              )}
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel className="font-comic">Close</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default CustomSpriteManagementPanel;
