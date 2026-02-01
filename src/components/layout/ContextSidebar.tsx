import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useComicStore } from '@/hooks/useComicStore';
import { PanelResizeControls } from '@/components/comic/PanelResizeControls';
import { 
  PlacedElement, 
  ANIMATION_OPTIONS, 
  AnimationType,
  PAGE_LAYOUT_TEMPLATES,
  PageLayoutType,
  BackgroundScaleMode,
  BackgroundPosition,
  getBackgroundById,
  DEFAULT_BACKGROUND_SETTINGS,
} from '@/types/comic';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  FileText,
  Layers,
  Settings,
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Palette,
  LayoutGrid,
  Sparkles,
  Type,
  Scaling,
  Grid3X3,
  Move,
  CheckCircle2,
  Clock,
  AlertCircle,
  Edit3,
  Image,
  Maximize,
  Minimize,
  Square,
  AlignCenter,
} from 'lucide-react';

type ContextType = 'page' | 'panel' | 'element' | 'none';

interface ContextSidebarProps {
  onAddPanel?: () => void;
  onDeleteElement?: () => void;
  onDuplicateElement?: () => void;
  onBringForward?: () => void;
  onSendBackward?: () => void;
  onAnimationChange?: (animation: AnimationType) => void;
  onTextChange?: (text: string) => void;
}

export const ContextSidebar = ({
  onAddPanel,
  onDeleteElement,
  onDuplicateElement,
  onBringForward,
  onSendBackward,
  onAnimationChange,
  onTextChange,
}: ContextSidebarProps) => {
  const {
    currentPage,
    panels,
    activePanelId,
    selectedElement,
    getSelectedElement,
    getPanelById,
    updatePage,
    setPageLayout,
    setPageStatus,
    removePanel,
  } = useComicStore();

  const selectedElementData = getSelectedElement();
  const activePanel = activePanelId ? getPanelById(activePanelId) : undefined;

  // Determine current context
  const context: ContextType = useMemo(() => {
    if (selectedElement && selectedElementData) return 'element';
    if (activePanelId && activePanel) return 'panel';
    if (currentPage) return 'page';
    return 'none';
  }, [selectedElement, selectedElementData, activePanelId, activePanel, currentPage]);

  // Context info for header
  const contextInfo = useMemo(() => {
    switch (context) {
      case 'element':
        return {
          icon: Sparkles,
          label: selectedElementData?.asset.name || 'Element',
          color: 'text-purple-500',
          bgColor: 'bg-purple-500/10',
        };
      case 'panel':
        const panelIndex = panels.findIndex(p => p.id === activePanelId);
        return {
          icon: Layers,
          label: `Panel ${panelIndex + 1}`,
          color: 'text-blue-500',
          bgColor: 'bg-blue-500/10',
        };
      case 'page':
        return {
          icon: FileText,
          label: currentPage?.title || 'Page',
          color: 'text-green-500',
          bgColor: 'bg-green-500/10',
        };
      default:
        return {
          icon: Settings,
          label: 'No Selection',
          color: 'text-muted-foreground',
          bgColor: 'bg-muted',
        };
    }
  }, [context, selectedElementData, activePanelId, panels, currentPage]);

  return (
    <div className="h-full flex flex-col">
      {/* Context Header */}
      <div className="p-4 border-b border-border shrink-0">
        <div className={`flex items-center gap-2 p-2 rounded-lg ${contextInfo.bgColor}`}>
          <contextInfo.icon className={`w-4 h-4 ${contextInfo.color}`} />
          <span className={`font-bangers text-sm ${contextInfo.color}`}>
            {contextInfo.label}
          </span>
        </div>
      </div>

      {/* Context Content */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {context === 'element' && selectedElementData && (
            <motion.div
              key="element"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4"
            >
              <ElementControls
                element={selectedElementData}
                onAnimationChange={onAnimationChange}
                onTextChange={onTextChange}
                onDelete={onDeleteElement}
                onDuplicate={onDuplicateElement}
                onBringForward={onBringForward}
                onSendBackward={onSendBackward}
              />
            </motion.div>
          )}

          {context === 'panel' && activePanel && (
            <motion.div
              key="panel"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4"
            >
              <PanelControls
                panel={activePanel}
                panelIndex={panels.findIndex(p => p.id === activePanelId)}
                onDelete={() => removePanel(activePanelId!)}
                onAddPanel={onAddPanel}
              />
            </motion.div>
          )}

          {context === 'page' && currentPage && (
            <motion.div
              key="page"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4"
            >
              <PageControls
                page={currentPage}
                onUpdatePage={(updates) => updatePage(currentPage.id, updates)}
                onSetLayout={(layout) => setPageLayout(currentPage.id, layout)}
                onSetStatus={(status) => setPageStatus(currentPage.id, status)}
                onAddPanel={onAddPanel}
              />
            </motion.div>
          )}

          {context === 'none' && (
            <motion.div
              key="none"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 text-center"
            >
              <div className="py-8 text-muted-foreground">
                <Settings className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="font-comic text-sm">Select a panel or element</p>
                <p className="font-comic text-xs">to see controls</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// ============================================
// ELEMENT CONTROLS
// ============================================

interface ElementControlsProps {
  element: PlacedElement;
  onAnimationChange?: (animation: AnimationType) => void;
  onTextChange?: (text: string) => void;
  onDelete?: () => void;
  onDuplicate?: () => void;
  onBringForward?: () => void;
  onSendBackward?: () => void;
}

const ElementControls = ({
  element,
  onAnimationChange,
  onTextChange,
  onDelete,
  onDuplicate,
  onBringForward,
  onSendBackward,
}: ElementControlsProps) => {
  return (
    <Tabs defaultValue="properties" className="w-full">
      <TabsList className="w-full grid grid-cols-3">
        <TabsTrigger value="properties" className="text-xs">
          <Settings className="w-3 h-3 mr-1" />
          Props
        </TabsTrigger>
        <TabsTrigger value="animation" className="text-xs">
          <Sparkles className="w-3 h-3 mr-1" />
          Anim
        </TabsTrigger>
        <TabsTrigger value="layer" className="text-xs">
          <Layers className="w-3 h-3 mr-1" />
          Layer
        </TabsTrigger>
      </TabsList>

      {/* Properties Tab */}
      <TabsContent value="properties" className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label className="font-comic text-xs">Element Type</Label>
          <div className="flex items-center gap-2 p-2 bg-muted rounded">
            <Badge variant="outline" className="font-comic text-xs">
              {element.asset.category}
            </Badge>
            <span className="font-comic text-sm">{element.asset.name}</span>
          </div>
        </div>

        {/* Text Input for Bubbles */}
        {element.asset.category === 'bubbles' && (
          <div className="space-y-2">
            <Label className="font-comic text-xs">Text</Label>
            <Textarea
              value={element.text || ''}
              onChange={(e) => onTextChange?.(e.target.value)}
              placeholder="Enter dialogue..."
              className="font-comic text-sm resize-none h-24"
            />
          </div>
        )}

        {/* Position Info */}
        <div className="space-y-2">
          <Label className="font-comic text-xs">Position</Label>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-1 p-2 bg-muted rounded text-xs font-comic">
              <Move className="w-3 h-3" />
              X: {Math.round(element.x)}%
            </div>
            <div className="flex items-center gap-1 p-2 bg-muted rounded text-xs font-comic">
              <Move className="w-3 h-3" />
              Y: {Math.round(element.y)}%
            </div>
          </div>
        </div>

        {/* Size Info */}
        <div className="space-y-2">
          <Label className="font-comic text-xs">Size</Label>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-1 p-2 bg-muted rounded text-xs font-comic">
              <Scaling className="w-3 h-3" />
              W: {Math.round(element.width)}%
            </div>
            <div className="flex items-center gap-1 p-2 bg-muted rounded text-xs font-comic">
              <Scaling className="w-3 h-3" />
              H: {Math.round(element.height)}%
            </div>
          </div>
        </div>
      </TabsContent>

      {/* Animation Tab */}
      <TabsContent value="animation" className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label className="font-comic text-xs">Animation Style</Label>
          <Select
            value={element.animation}
            onValueChange={(value) => onAnimationChange?.(value as AnimationType)}
          >
            <SelectTrigger className="font-comic">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ANIMATION_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value} className="font-comic">
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Animation Preview */}
        <div className="p-4 bg-muted rounded-lg flex items-center justify-center">
          <div className={`text-4xl ${element.animation !== 'none' ? `animate-${element.animation}` : ''}`}>
            {element.asset.emoji || '🎨'}
          </div>
        </div>
      </TabsContent>

      {/* Layer Tab */}
      <TabsContent value="layer" className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label className="font-comic text-xs">Z-Index</Label>
          <div className="flex items-center gap-1 p-2 bg-muted rounded text-xs font-comic">
            <Layers className="w-3 h-3" />
            Layer: {element.zIndex}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onBringForward}
            className="font-comic text-xs"
          >
            <ArrowUp className="w-3 h-3 mr-1" />
            Forward
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onSendBackward}
            className="font-comic text-xs"
          >
            <ArrowDown className="w-3 h-3 mr-1" />
            Backward
          </Button>
        </div>

        <div className="pt-4 border-t border-border space-y-2">
          <Label className="font-comic text-xs">Actions</Label>
          <div className="grid grid-cols-2 gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onDuplicate}
              className="font-comic text-xs"
            >
              <Copy className="w-3 h-3 mr-1" />
              Duplicate
            </Button>
            <Button 
              variant="destructive" 
              size="sm" 
              onClick={onDelete}
              className="font-comic text-xs"
            >
              <Trash2 className="w-3 h-3 mr-1" />
              Delete
            </Button>
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
};

// ============================================
// PANEL CONTROLS
// ============================================

interface PanelControlsProps {
  panel: NonNullable<ReturnType<typeof useComicStore>['panels'][0]>;
  panelIndex: number;
  onDelete?: () => void;
  onAddPanel?: () => void;
}

const PanelControls = ({
  panel,
  panelIndex,
  onDelete,
  onAddPanel,
}: PanelControlsProps) => {
  const { panels, updatePanelBackgroundSettings, resetPanelBackgroundSettings, customSprites } = useComicStore();
  
  // Find background - check built-in first, then custom sprites
  const background = panel.backgroundId ? (
    getBackgroundById(panel.backgroundId) ||
    customSprites.find(sprite => 
      sprite.id === panel.backgroundId && 
      sprite.targetCategory === 'backgrounds'
    )
  ) : null;
  
  // Get image URL (dataUrl for custom, image for built-in)
  const backgroundImage = background 
    ? ('dataUrl' in background && background.dataUrl) 
      ? background.dataUrl 
      : background.image 
    : null;
  
  const bgSettings = panel.backgroundSettings || DEFAULT_BACKGROUND_SETTINGS;

  const scaleModeOptions: { value: BackgroundScaleMode; label: string; icon: React.ReactNode }[] = [
    { value: 'cover', label: 'Cover (fill)', icon: <Maximize className="w-3 h-3" /> },
    { value: 'contain', label: 'Contain (fit)', icon: <Minimize className="w-3 h-3" /> },
    { value: 'stretch', label: 'Stretch', icon: <Square className="w-3 h-3" /> },
    { value: 'tile', label: 'Tile (repeat)', icon: <Grid3X3 className="w-3 h-3" /> },
    { value: 'center', label: 'Center (no scale)', icon: <AlignCenter className="w-3 h-3" /> },
  ];

  const positionOptions: { value: BackgroundPosition; label: string }[] = [
    { value: 'center', label: 'Center' },
    { value: 'top', label: 'Top' },
    { value: 'bottom', label: 'Bottom' },
    { value: 'left', label: 'Left' },
    { value: 'right', label: 'Right' },
    { value: 'top-left', label: 'Top Left' },
    { value: 'top-right', label: 'Top Right' },
    { value: 'bottom-left', label: 'Bottom Left' },
    { value: 'bottom-right', label: 'Bottom Right' },
    { value: 'custom', label: 'Custom...' },
  ];

  return (
    <Tabs defaultValue="size" className="w-full">
      <TabsList className="w-full grid grid-cols-3">
        <TabsTrigger value="size" className="text-xs">
          <Scaling className="w-3 h-3 mr-1" />
          Size
        </TabsTrigger>
        <TabsTrigger value="background" className="text-xs">
          <Image className="w-3 h-3 mr-1" />
          BG
        </TabsTrigger>
        <TabsTrigger value="actions" className="text-xs">
          <Settings className="w-3 h-3 mr-1" />
          Actions
        </TabsTrigger>
      </TabsList>

      {/* Size Tab */}
      <TabsContent value="size" className="mt-4">
        <PanelResizeControls panel={panel} />
      </TabsContent>

      {/* Background Tab */}
      <TabsContent value="background" className="space-y-4 mt-4">
        {backgroundImage ? (
          <>
            {/* Background Preview */}
            <div className="space-y-2">
              <Label className="font-comic text-xs">Current Background</Label>
              <div className="relative w-full aspect-video bg-muted rounded-lg overflow-hidden border">
                <img 
                  src={backgroundImage || ''} 
                  alt={background?.name || 'Background'}
                  className="w-full h-full object-cover"
                  style={{ opacity: (bgSettings.opacity ?? 100) / 100 }}
                />
              </div>
              <p className="text-xs text-muted-foreground font-comic truncate">{background.name}</p>
            </div>

            {/* Scale Mode */}
            <div className="space-y-2">
              <Label className="font-comic text-xs">Fit Mode</Label>
              <Select 
                value={bgSettings.scaleMode || 'cover'}
                onValueChange={(v) => updatePanelBackgroundSettings(panel.id, { scaleMode: v as BackgroundScaleMode })}
              >
                <SelectTrigger className="h-8 text-xs font-comic">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {scaleModeOptions.map(opt => (
                    <SelectItem key={opt.value} value={opt.value} className="font-comic text-xs">
                      <div className="flex items-center gap-2">
                        {opt.icon}
                        {opt.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Position */}
            <div className="space-y-2">
              <Label className="font-comic text-xs">Position</Label>
              <Select 
                value={bgSettings.position || 'center'}
                onValueChange={(v) => updatePanelBackgroundSettings(panel.id, { position: v as BackgroundPosition })}
              >
                <SelectTrigger className="h-8 text-xs font-comic">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {positionOptions.map(opt => (
                    <SelectItem key={opt.value} value={opt.value} className="font-comic text-xs">
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Custom Position Controls */}
            {bgSettings.position === 'custom' && (
              <div className="space-y-3 p-2 bg-muted/50 rounded-lg">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <Label className="font-comic text-xs">Horizontal</Label>
                    <span className="text-xs text-muted-foreground">{bgSettings.customX ?? 50}%</span>
                  </div>
                  <Slider
                    value={[bgSettings.customX ?? 50]}
                    onValueChange={([v]) => updatePanelBackgroundSettings(panel.id, { customX: v })}
                    min={0}
                    max={100}
                    step={1}
                    className="h-4"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <Label className="font-comic text-xs">Vertical</Label>
                    <span className="text-xs text-muted-foreground">{bgSettings.customY ?? 50}%</span>
                  </div>
                  <Slider
                    value={[bgSettings.customY ?? 50]}
                    onValueChange={([v]) => updatePanelBackgroundSettings(panel.id, { customY: v })}
                    min={0}
                    max={100}
                    step={1}
                    className="h-4"
                  />
                </div>
              </div>
            )}

            {/* Opacity */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <Label className="font-comic text-xs">Opacity</Label>
                <span className="text-xs text-muted-foreground">{bgSettings.opacity ?? 100}%</span>
              </div>
              <Slider
                value={[bgSettings.opacity ?? 100]}
                onValueChange={([v]) => updatePanelBackgroundSettings(panel.id, { opacity: v })}
                min={10}
                max={100}
                step={5}
                className="h-4"
              />
            </div>

            {/* Blur */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <Label className="font-comic text-xs">Blur</Label>
                <span className="text-xs text-muted-foreground">{bgSettings.blur ?? 0}px</span>
              </div>
              <Slider
                value={[bgSettings.blur ?? 0]}
                onValueChange={([v]) => updatePanelBackgroundSettings(panel.id, { blur: v })}
                min={0}
                max={20}
                step={1}
                className="h-4"
              />
            </div>

            {/* Reset Button */}
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => resetPanelBackgroundSettings(panel.id)}
              className="w-full font-comic text-xs"
            >
              <RotateCcw className="w-3 h-3 mr-2" />
              Reset Background Settings
            </Button>
          </>
        ) : (
          <div className="text-center py-8">
            <Image className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3" />
            <p className="font-comic text-sm text-muted-foreground">No background set</p>
            <p className="font-comic text-xs text-muted-foreground/70 mt-1">
              Drag a background from the sidebar to this panel
            </p>
          </div>
        )}
      </TabsContent>

      {/* Actions Tab */}
      <TabsContent value="actions" className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label className="font-comic text-xs">Panel Info</Label>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 bg-muted rounded text-xs font-comic">
              <span className="text-muted-foreground">Elements:</span> {panel.elements.length}
            </div>
            <div className="p-2 bg-muted rounded text-xs font-comic">
              <span className="text-muted-foreground">Background:</span> {panel.backgroundId ? '✓' : '✗'}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="font-comic text-xs">Panel Actions</Label>
          <div className="grid grid-cols-1 gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onAddPanel}
              className="font-comic text-xs w-full justify-start"
            >
              <Plus className="w-3 h-3 mr-2" />
              Add Panel to Page
            </Button>
            <Button 
              variant="destructive" 
              size="sm" 
              onClick={onDelete}
              disabled={panels.length <= 1}
              className="font-comic text-xs w-full justify-start"
            >
              <Trash2 className="w-3 h-3 mr-2" />
              Delete Panel
            </Button>
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
};

// ============================================
// PAGE CONTROLS
// ============================================

interface PageControlsProps {
  page: NonNullable<ReturnType<typeof useComicStore>['currentPage']>;
  onUpdatePage: (updates: Partial<typeof page>) => void;
  onSetLayout: (layout: { type: PageLayoutType }) => void;
  onSetStatus: (status: typeof page.status) => void;
  onAddPanel?: () => void;
}

const PageControls = ({
  page,
  onUpdatePage,
  onSetLayout,
  onSetStatus,
  onAddPanel,
}: PageControlsProps) => {
  const statusOptions = [
    { value: 'draft', label: 'Draft', icon: Edit3, color: 'text-gray-500' },
    { value: 'in-progress', label: 'In Progress', icon: Clock, color: 'text-yellow-500' },
    { value: 'needs-review', label: 'Needs Review', icon: AlertCircle, color: 'text-orange-500' },
    { value: 'complete', label: 'Complete', icon: CheckCircle2, color: 'text-green-500' },
  ] as const;

  return (
    <Tabs defaultValue="info" className="w-full">
      <TabsList className="w-full grid grid-cols-3">
        <TabsTrigger value="info" className="text-xs">
          <FileText className="w-3 h-3 mr-1" />
          Info
        </TabsTrigger>
        <TabsTrigger value="layout" className="text-xs">
          <LayoutGrid className="w-3 h-3 mr-1" />
          Layout
        </TabsTrigger>
        <TabsTrigger value="style" className="text-xs">
          <Palette className="w-3 h-3 mr-1" />
          Style
        </TabsTrigger>
      </TabsList>

      {/* Info Tab */}
      <TabsContent value="info" className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label className="font-comic text-xs">Page Title</Label>
          <Input
            value={page.title}
            onChange={(e) => onUpdatePage({ title: e.target.value })}
            placeholder="Enter page title..."
            className="font-comic text-sm"
          />
        </div>

        <div className="space-y-2">
          <Label className="font-comic text-xs">Status</Label>
          <Select
            value={page.status}
            onValueChange={(value) => onSetStatus(value as typeof page.status)}
          >
            <SelectTrigger className="font-comic">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((option) => (
                <SelectItem key={option.value} value={option.value} className="font-comic">
                  <div className="flex items-center gap-2">
                    <option.icon className={`w-3 h-3 ${option.color}`} />
                    {option.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="font-comic text-xs">Notes</Label>
          <Textarea
            value={page.notes}
            onChange={(e) => onUpdatePage({ notes: e.target.value })}
            placeholder="Add page notes..."
            className="font-comic text-sm resize-none h-20"
          />
        </div>

        <div className="space-y-2">
          <Label className="font-comic text-xs">Statistics</Label>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 bg-muted rounded text-xs font-comic">
              <span className="text-muted-foreground">Panels:</span> {page.panels.length}
            </div>
            <div className="p-2 bg-muted rounded text-xs font-comic">
              <span className="text-muted-foreground">Elements:</span> {page.panels.reduce((sum, p) => sum + p.elements.length, 0)}
            </div>
          </div>
        </div>
      </TabsContent>

      {/* Layout Tab */}
      <TabsContent value="layout" className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label className="font-comic text-xs">Page Layout</Label>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(PAGE_LAYOUT_TEMPLATES).map(([key, template]) => (
              <Button
                key={key}
                variant={page.layout.type === key ? 'default' : 'outline'}
                size="sm"
                onClick={() => onSetLayout({ type: key as PageLayoutType })}
                className="font-comic text-xs h-auto py-2 flex-col items-start"
              >
                <Grid3X3 className="w-4 h-4 mb-1" />
                <span>{template.label}</span>
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label className="font-comic text-xs">Panel Actions</Label>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onAddPanel}
            className="font-comic text-xs w-full"
          >
            <Plus className="w-3 h-3 mr-2" />
            Add Panel
          </Button>
        </div>
      </TabsContent>

      {/* Style Tab */}
      <TabsContent value="style" className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label className="font-comic text-xs">Background Color</Label>
          <div className="flex items-center gap-2">
            <Input
              type="color"
              value={page.backgroundColor}
              onChange={(e) => onUpdatePage({ backgroundColor: e.target.value })}
              className="w-12 h-8 p-0 border-0"
            />
            <Input
              value={page.backgroundColor}
              onChange={(e) => onUpdatePage({ backgroundColor: e.target.value })}
              className="font-comic text-sm flex-1"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label className="font-comic text-xs">Page Transition</Label>
          <Select
            value={page.transition}
            onValueChange={(value) => onUpdatePage({ transition: value as typeof page.transition })}
          >
            <SelectTrigger className="font-comic">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none" className="font-comic">None (Instant)</SelectItem>
              <SelectItem value="fade" className="font-comic">Fade</SelectItem>
              <SelectItem value="slide" className="font-comic">Slide</SelectItem>
              <SelectItem value="swipe" className="font-comic">Swipe (Page Turn)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </TabsContent>
    </Tabs>
  );
};

export default ContextSidebar;
