import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import {
  Upload,
  X,
  ImagePlus,
  Wand2,
  Eye,
  Loader2,
  AlertCircle,
  Check,
  Plus,
  Tag,
  Users,
  Image,
  Square,
  MessageCircle,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Info,
} from 'lucide-react';
import { useComicStore } from '@/hooks/useComicStore';
import {
  fileToDataUrl,
  validateImageFileSync,
  removeWhiteBackground,
  getImageDimensions,
  resizeImage,
  createThumbnail,
} from '@/lib/image-processor';
import {
  DEFAULT_UPLOAD_CONFIG,
  CustomAssetCategory,
  CATEGORY_UPLOAD_GUIDELINES,
  BackgroundSceneType,
  BackgroundTimeOfDay,
  BubbleTailPosition,
  BubbleStyle,
  EffectLayer,
  BackgroundMetadata,
  PropMetadata,
  BubbleMetadata,
  EffectMetadata,
} from '@/types/comic';

// ============================================
// TYPES
// ============================================

type UploadStep = 'category' | 'upload' | 'metadata';

interface ImageFilters {
  brightness: number;
  contrast: number;
}

// ============================================
// CONSTANTS
// ============================================

const CATEGORY_ICONS: Record<CustomAssetCategory, React.ReactNode> = {
  characters: <Users className="w-6 h-6" />,
  backgrounds: <Image className="w-6 h-6" />,
  props: <Square className="w-6 h-6" />,
  bubbles: <MessageCircle className="w-6 h-6" />,
  effects: <Sparkles className="w-6 h-6" />,
};

const CATEGORY_COLORS: Record<CustomAssetCategory, string> = {
  characters: 'bg-blue-500',
  backgrounds: 'bg-green-500',
  props: 'bg-orange-500',
  bubbles: 'bg-purple-500',
  effects: 'bg-pink-500',
};

const SUGGESTED_TAGS: Record<CustomAssetCategory, string[]> = {
  characters: ['hero', 'villain', 'sidekick', 'animal', 'male', 'female', 'fantasy', 'sci-fi', 'cute', 'scary'],
  backgrounds: ['indoor', 'outdoor', 'city', 'nature', 'fantasy', 'sci-fi', 'day', 'night', 'cozy', 'dramatic'],
  props: ['furniture', 'weapon', 'food', 'vehicle', 'technology', 'nature', 'decoration', 'tool', 'magical'],
  bubbles: ['round', 'cloud', 'spiky', 'square', 'decorative', 'minimal', 'comic', 'manga'],
  effects: ['explosion', 'magic', 'weather', 'emotion', 'motion', 'glow', 'particles', 'impact'],
};

// ============================================
// HELPER COMPONENTS
// ============================================

const CheckerboardBackground = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <div
    className={`relative ${className}`}
    style={{
      backgroundImage: `
        linear-gradient(45deg, #e0e0e0 25%, transparent 25%),
        linear-gradient(-45deg, #e0e0e0 25%, transparent 25%),
        linear-gradient(45deg, transparent 75%, #e0e0e0 75%),
        linear-gradient(-45deg, transparent 75%, #e0e0e0 75%)
      `,
      backgroundSize: '16px 16px',
      backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
      backgroundColor: '#f5f5f5',
    }}
  >
    {children}
  </div>
);

// ============================================
// CATEGORY SELECTION STEP
// ============================================

const CategorySelectionStep = ({
  selectedCategory,
  onSelectCategory,
  onNext,
}: {
  selectedCategory: CustomAssetCategory | null;
  onSelectCategory: (category: CustomAssetCategory) => void;
  onNext: () => void;
}) => {
  const categories: CustomAssetCategory[] = ['characters', 'backgrounds', 'props', 'bubbles', 'effects'];

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="font-bangers text-xl mb-2">What type of asset are you uploading?</h3>
        <p className="text-sm text-muted-foreground">Select a category to see upload guidelines</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {categories.map((category) => {
          const guidelines = CATEGORY_UPLOAD_GUIDELINES[category];
          const isSelected = selectedCategory === category;

          return (
            <button
              key={category}
              onClick={() => onSelectCategory(category)}
              className={`p-4 rounded-xl border-2 transition-all text-left ${
                isSelected
                  ? 'border-primary bg-primary/10 ring-2 ring-primary/20'
                  : 'border-border hover:border-primary/50 hover:bg-muted/50'
              }`}
            >
              <div className={`w-12 h-12 rounded-lg ${CATEGORY_COLORS[category]} flex items-center justify-center text-white mb-3`}>
                {CATEGORY_ICONS[category]}
              </div>
              <h4 className="font-comic font-bold capitalize">{category}</h4>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                {guidelines.description}
              </p>
            </button>
          );
        })}
      </div>

      {selectedCategory && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-muted/50 rounded-lg p-4 space-y-3"
        >
          <div className="flex items-start gap-2">
            <Info className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-comic font-bold">{CATEGORY_UPLOAD_GUIDELINES[selectedCategory].title}</h4>
              <p className="text-sm text-muted-foreground">
                Recommended: {CATEGORY_UPLOAD_GUIDELINES[selectedCategory].recommendedSize}
              </p>
              <p className="text-sm text-muted-foreground">
                Formats: {CATEGORY_UPLOAD_GUIDELINES[selectedCategory].acceptedFormats}
              </p>
            </div>
          </div>
          <ul className="text-sm space-y-1">
            {CATEGORY_UPLOAD_GUIDELINES[selectedCategory].tips.map((tip, i) => (
              <li key={i} className="flex items-center gap-2">
                <Check className="w-3 h-3 text-green-500" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      )}

      <div className="flex justify-end">
        <Button onClick={onNext} disabled={!selectedCategory}>
          Continue
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
};

// ============================================
// UPLOAD STEP
// ============================================

const UploadStep = ({
  category,
  selectedFile,
  processedImageUrl,
  imageDimensions,
  isProcessing,
  uploadProgress,
  validationError,
  removeBackgroundEnabled,
  filters,
  onFileSelect,
  onRemoveBackgroundToggle,
  onFiltersChange,
  onBack,
  onNext,
}: {
  category: CustomAssetCategory;
  selectedFile: File | null;
  processedImageUrl: string | null;
  imageDimensions: { width: number; height: number } | null;
  isProcessing: boolean;
  uploadProgress: number;
  validationError: string | null;
  removeBackgroundEnabled: boolean;
  filters: ImageFilters;
  onFileSelect: (file: File) => void;
  onRemoveBackgroundToggle: (enabled: boolean) => void;
  onFiltersChange: (filters: ImageFilters) => void;
  onBack: () => void;
  onNext: () => void;
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) onFileSelect(file);
  }, [onFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const guidelines = CATEGORY_UPLOAD_GUIDELINES[category];

  return (
    <div className="space-y-4">
      {/* Category indicator */}
      <div className="flex items-center gap-2 text-sm">
        <div className={`w-6 h-6 rounded ${CATEGORY_COLORS[category]} flex items-center justify-center text-white`}>
          {CATEGORY_ICONS[category]}
        </div>
        <span className="font-comic capitalize">{category}</span>
        <span className="text-muted-foreground">• {guidelines.recommendedSize}</span>
      </div>

      {/* Upload area */}
      {!selectedFile ? (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
            isDragging
              ? 'border-primary bg-primary/10'
              : 'border-border hover:border-primary/50 hover:bg-muted/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={(e) => e.target.files?.[0] && onFileSelect(e.target.files[0])}
            className="hidden"
          />
          <ImagePlus className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <p className="font-comic text-lg mb-2">
            {isDragging ? 'Drop your image here!' : 'Click or drag image here'}
          </p>
          <p className="text-sm text-muted-foreground">
            {guidelines.acceptedFormats}
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {/* Image preview */}
          <div className="space-y-3">
            <Label className="font-comic">Preview</Label>
            <CheckerboardBackground className="rounded-lg overflow-hidden aspect-square flex items-center justify-center">
              {isProcessing ? (
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
                  <p className="text-sm">Processing...</p>
                  <Progress value={uploadProgress} className="w-32 mx-auto mt-2" />
                </div>
              ) : processedImageUrl ? (
                <img
                  src={processedImageUrl}
                  alt="Preview"
                  className="max-w-full max-h-full object-contain"
                  style={{
                    filter: `brightness(${filters.brightness}%) contrast(${filters.contrast}%)`,
                  }}
                />
              ) : null}
            </CheckerboardBackground>
            {imageDimensions && (
              <p className="text-xs text-center text-muted-foreground">
                {imageDimensions.width} × {imageDimensions.height} pixels
              </p>
            )}
          </div>

          {/* Edit controls */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="font-comic">Remove Background</Label>
              <Switch
                checked={removeBackgroundEnabled}
                onCheckedChange={onRemoveBackgroundToggle}
              />
            </div>

            <div className="space-y-2">
              <Label className="font-comic text-sm">Brightness: {filters.brightness}%</Label>
              <Slider
                value={[filters.brightness]}
                onValueChange={([v]) => onFiltersChange({ ...filters, brightness: v })}
                min={50}
                max={150}
                step={5}
              />
            </div>

            <div className="space-y-2">
              <Label className="font-comic text-sm">Contrast: {filters.contrast}%</Label>
              <Slider
                value={[filters.contrast]}
                onValueChange={([v]) => onFiltersChange({ ...filters, contrast: v })}
                min={50}
                max={150}
                step={5}
              />
            </div>

            <Button
              variant="outline"
              className="w-full"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-4 h-4 mr-2" />
              Choose Different Image
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => e.target.files?.[0] && onFileSelect(e.target.files[0])}
              className="hidden"
            />
          </div>
        </div>
      )}

      {/* Validation error */}
      {validationError && (
        <div className="flex items-center gap-2 text-destructive text-sm">
          <AlertCircle className="w-4 h-4" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Button onClick={onNext} disabled={!processedImageUrl || isProcessing}>
          Continue
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
};

// ============================================
// METADATA STEP - Category-specific forms
// ============================================

const MetadataStep = ({
  category,
  assetName,
  tags,
  description,
  userCategory,
  customCategories,
  categoryMetadata,
  onAssetNameChange,
  onTagsChange,
  onDescriptionChange,
  onUserCategoryChange,
  onAddCustomCategory,
  onCategoryMetadataChange,
  onBack,
  onSubmit,
  isSubmitting,
}: {
  category: CustomAssetCategory;
  assetName: string;
  tags: string[];
  description: string;
  userCategory: string;
  customCategories: string[];
  categoryMetadata: Record<string, unknown>;
  onAssetNameChange: (name: string) => void;
  onTagsChange: (tags: string[]) => void;
  onDescriptionChange: (desc: string) => void;
  onUserCategoryChange: (cat: string) => void;
  onAddCustomCategory: (name: string) => void;
  onCategoryMetadataChange: (metadata: Record<string, unknown>) => void;
  onBack: () => void;
  onSubmit: () => void;
  isSubmitting: boolean;
}) => {
  const [tagInput, setTagInput] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);

  const suggestedTags = SUGGESTED_TAGS[category];

  const handleAddTag = (tag: string) => {
    const trimmed = tag.trim().toLowerCase();
    if (trimmed && !tags.includes(trimmed)) {
      onTagsChange([...tags, trimmed]);
    }
    setTagInput('');
  };

  const handleRemoveTag = (tag: string) => {
    onTagsChange(tags.filter(t => t !== tag));
  };

  const handleCreateCategory = () => {
    if (newCategoryName.trim()) {
      onAddCustomCategory(newCategoryName.trim());
      onUserCategoryChange(newCategoryName.trim());
      setNewCategoryName('');
      setIsCreatingCategory(false);
    }
  };

  return (
    <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
      {/* Basic info */}
      <div className="space-y-2">
        <Label className="font-comic">Asset Name *</Label>
        <Input
          value={assetName}
          onChange={(e) => onAssetNameChange(e.target.value)}
          placeholder="Enter a name for this asset"
        />
      </div>

      {/* User category */}
      <div className="space-y-2">
        <Label className="font-comic">Organization Folder</Label>
        {isCreatingCategory ? (
          <div className="flex gap-2">
            <Input
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New folder name"
              onKeyDown={(e) => e.key === 'Enter' && handleCreateCategory()}
            />
            <Button size="sm" onClick={handleCreateCategory}>Add</Button>
            <Button size="sm" variant="ghost" onClick={() => setIsCreatingCategory(false)}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Select value={userCategory} onValueChange={onUserCategoryChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select folder" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={`My ${category.charAt(0).toUpperCase() + category.slice(1)}`}>
                  My {category.charAt(0).toUpperCase() + category.slice(1)}
                </SelectItem>
                {customCategories.map(cat => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="icon" variant="outline" onClick={() => setIsCreatingCategory(true)}>
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Tags */}
      <div className="space-y-2">
        <Label className="font-comic">Tags</Label>
        <div className="flex flex-wrap gap-1 mb-2">
          {tags.map(tag => (
            <Badge key={tag} variant="secondary" className="cursor-pointer" onClick={() => handleRemoveTag(tag)}>
              {tag} <X className="w-3 h-3 ml-1" />
            </Badge>
          ))}
        </div>
        <Input
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          placeholder="Add tags (press Enter)"
          onKeyDown={(e) => e.key === 'Enter' && handleAddTag(tagInput)}
        />
        <div className="flex flex-wrap gap-1 mt-2">
          {suggestedTags.filter(t => !tags.includes(t)).slice(0, 8).map(tag => (
            <Badge
              key={tag}
              variant="outline"
              className="cursor-pointer hover:bg-primary/10"
              onClick={() => handleAddTag(tag)}
            >
              <Plus className="w-3 h-3 mr-1" /> {tag}
            </Badge>
          ))}
        </div>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label className="font-comic">Description (optional)</Label>
        <Textarea
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="Add a description..."
          rows={2}
        />
      </div>

      {/* Category-specific metadata */}
      {category === 'backgrounds' && (
        <BackgroundMetadataForm
          metadata={categoryMetadata as Partial<BackgroundMetadata>}
          onChange={onCategoryMetadataChange}
        />
      )}
      {category === 'props' && (
        <PropMetadataForm
          metadata={categoryMetadata as Partial<PropMetadata>}
          onChange={onCategoryMetadataChange}
        />
      )}
      {category === 'bubbles' && (
        <BubbleMetadataForm
          metadata={categoryMetadata as Partial<BubbleMetadata>}
          onChange={onCategoryMetadataChange}
        />
      )}
      {category === 'effects' && (
        <EffectMetadataForm
          metadata={categoryMetadata as Partial<EffectMetadata>}
          onChange={onCategoryMetadataChange}
        />
      )}

      {/* Navigation */}
      <div className="flex justify-between pt-4 sticky bottom-0 bg-background">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Button onClick={onSubmit} disabled={!assetName.trim() || isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Check className="w-4 h-4 mr-2" />
              Upload Asset
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

// ============================================
// CATEGORY-SPECIFIC METADATA FORMS
// ============================================

const BackgroundMetadataForm = ({
  metadata,
  onChange,
}: {
  metadata: Partial<BackgroundMetadata>;
  onChange: (m: Partial<BackgroundMetadata>) => void;
}) => (
  <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
    <h4 className="font-comic text-sm font-bold">Background Options</h4>
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-1">
        <Label className="text-xs">Scene Type</Label>
        <Select
          value={metadata.sceneType || 'other'}
          onValueChange={(v) => onChange({ ...metadata, sceneType: v as BackgroundSceneType })}
        >
          <SelectTrigger className="h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="indoor">Indoor</SelectItem>
            <SelectItem value="outdoor">Outdoor</SelectItem>
            <SelectItem value="abstract">Abstract</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Time of Day</Label>
        <Select
          value={metadata.timeOfDay || 'any'}
          onValueChange={(v) => onChange({ ...metadata, timeOfDay: v as BackgroundTimeOfDay })}
        >
          <SelectTrigger className="h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="day">Day</SelectItem>
            <SelectItem value="night">Night</SelectItem>
            <SelectItem value="dawn">Dawn</SelectItem>
            <SelectItem value="dusk">Dusk</SelectItem>
            <SelectItem value="any">Any</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
    <div className="flex items-center gap-2">
      <Switch
        checked={metadata.isTileable || false}
        onCheckedChange={(v) => onChange({ ...metadata, isTileable: v })}
      />
      <Label className="text-xs">Tileable/Repeating pattern</Label>
    </div>
  </div>
);

const PropMetadataForm = ({
  metadata,
  onChange,
}: {
  metadata: Partial<PropMetadata>;
  onChange: (m: Partial<PropMetadata>) => void;
}) => (
  <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
    <h4 className="font-comic text-sm font-bold">Prop Options</h4>
    <div className="space-y-1">
      <Label className="text-xs">Default Size</Label>
      <Select
        value={metadata.defaultSize || 'medium'}
        onValueChange={(v) => onChange({ ...metadata, defaultSize: v as 'small' | 'medium' | 'large' })}
      >
        <SelectTrigger className="h-8">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="small">Small</SelectItem>
          <SelectItem value="medium">Medium</SelectItem>
          <SelectItem value="large">Large</SelectItem>
        </SelectContent>
      </Select>
    </div>
    <div className="flex items-center gap-2">
      <Switch
        checked={metadata.canRotate !== false}
        onCheckedChange={(v) => onChange({ ...metadata, canRotate: v })}
      />
      <Label className="text-xs">Can be rotated</Label>
    </div>
  </div>
);

const BubbleMetadataForm = ({
  metadata,
  onChange,
}: {
  metadata: Partial<BubbleMetadata>;
  onChange: (m: Partial<BubbleMetadata>) => void;
}) => (
  <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
    <h4 className="font-comic text-sm font-bold">Bubble Options</h4>
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-1">
        <Label className="text-xs">Bubble Style</Label>
        <Select
          value={metadata.bubbleStyle || 'speech'}
          onValueChange={(v) => onChange({ ...metadata, bubbleStyle: v as BubbleStyle })}
        >
          <SelectTrigger className="h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="speech">Speech</SelectItem>
            <SelectItem value="thought">Thought</SelectItem>
            <SelectItem value="shout">Shout</SelectItem>
            <SelectItem value="whisper">Whisper</SelectItem>
            <SelectItem value="narration">Narration</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Tail Position</Label>
        <Select
          value={metadata.tailPosition || 'bottom-left'}
          onValueChange={(v) => onChange({ ...metadata, tailPosition: v as BubbleTailPosition })}
        >
          <SelectTrigger className="h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="bottom-left">Bottom Left</SelectItem>
            <SelectItem value="bottom-right">Bottom Right</SelectItem>
            <SelectItem value="top-left">Top Left</SelectItem>
            <SelectItem value="top-right">Top Right</SelectItem>
            <SelectItem value="left">Left</SelectItem>
            <SelectItem value="right">Right</SelectItem>
            <SelectItem value="none">None</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  </div>
);

const EffectMetadataForm = ({
  metadata,
  onChange,
}: {
  metadata: Partial<EffectMetadata>;
  onChange: (m: Partial<EffectMetadata>) => void;
}) => (
  <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
    <h4 className="font-comic text-sm font-bold">Effect Options</h4>
    <div className="space-y-1">
      <Label className="text-xs">Layer Position</Label>
      <Select
        value={metadata.layer || 'overlay'}
        onValueChange={(v) => onChange({ ...metadata, layer: v as EffectLayer })}
      >
        <SelectTrigger className="h-8">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="foreground">Foreground</SelectItem>
          <SelectItem value="background">Background</SelectItem>
          <SelectItem value="overlay">Overlay</SelectItem>
        </SelectContent>
      </Select>
    </div>
    <div className="flex items-center gap-2">
      <Switch
        checked={metadata.isAnimated || false}
        onCheckedChange={(v) => onChange({ ...metadata, isAnimated: v })}
      />
      <Label className="text-xs">Animated effect</Label>
    </div>
    <div className="flex items-center gap-2">
      <Switch
        checked={metadata.loops !== false}
        onCheckedChange={(v) => onChange({ ...metadata, loops: v })}
      />
      <Label className="text-xs">Loop animation</Label>
    </div>
  </div>
);

// ============================================
// MAIN COMPONENT
// ============================================

export const CustomAssetUploadModal = () => {
  const {
    isUploadModalOpen,
    closeUploadModal,
    uploadCustomSprite,
    customCategories,
    addCustomCategory,
  } = useComicStore();

  // Step state
  const [currentStep, setCurrentStep] = useState<UploadStep>('category');
  const [selectedCategory, setSelectedCategory] = useState<CustomAssetCategory | null>(null);

  // File & image state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  const [processedImageUrl, setProcessedImageUrl] = useState<string | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Editing state
  const [removeBackgroundEnabled, setRemoveBackgroundEnabled] = useState(false);
  const [filters, setFilters] = useState<ImageFilters>({ brightness: 100, contrast: 100 });

  // Form state
  const [assetName, setAssetName] = useState('');
  const [userCategory, setUserCategory] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [categoryMetadata, setCategoryMetadata] = useState<Record<string, unknown>>({});

  // Validation state
  const [validationError, setValidationError] = useState<string | null>(null);

  // Reset state on close
  useEffect(() => {
    if (!isUploadModalOpen) {
      setCurrentStep('category');
      setSelectedCategory(null);
      setSelectedFile(null);
      setOriginalImageUrl(null);
      setProcessedImageUrl(null);
      setImageDimensions(null);
      setIsProcessing(false);
      setUploadProgress(0);
      setIsSubmitting(false);
      setRemoveBackgroundEnabled(false);
      setFilters({ brightness: 100, contrast: 100 });
      setAssetName('');
      setUserCategory('');
      setTags([]);
      setDescription('');
      setCategoryMetadata({});
      setValidationError(null);
    }
  }, [isUploadModalOpen]);

  // Set default user category when category is selected
  useEffect(() => {
    if (selectedCategory) {
      setUserCategory(`My ${selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1)}`);
    }
  }, [selectedCategory]);

  // File handling
  const handleFileSelect = useCallback(async (file: File) => {
    const validation = validateImageFileSync(file, DEFAULT_UPLOAD_CONFIG);
    if (!validation.isValid) {
      setValidationError(validation.error || 'Invalid file');
      toast.error(validation.error || 'Invalid file');
      return;
    }

    setValidationError(null);
    setSelectedFile(file);
    setIsProcessing(true);
    setUploadProgress(20);

    try {
      const dataUrl = await fileToDataUrl(file);
      setUploadProgress(50);

      const dimensions = await getImageDimensions(dataUrl);
      setImageDimensions(dimensions);
      setUploadProgress(70);

      setOriginalImageUrl(dataUrl);
      setProcessedImageUrl(dataUrl);
      setUploadProgress(100);

      // Auto-suggest name from filename
      const suggestedName = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]/g, ' ')
        .replace(/\b\w/g, c => c.toUpperCase());
      setAssetName(suggestedName);

      toast.success('Image loaded successfully');
    } catch (error) {
      console.error('Failed to load image:', error);
      setValidationError('Failed to load image');
      toast.error('Failed to load image');
    } finally {
      setIsProcessing(false);
    }
  }, []);

  // Apply background removal
  useEffect(() => {
    if (!originalImageUrl) return;

    const processImage = async () => {
      setIsProcessing(true);
      try {
        let result = originalImageUrl;
        if (removeBackgroundEnabled) {
          result = await removeWhiteBackground(result);
        }
        setProcessedImageUrl(result);
      } catch (error) {
        console.error('Failed to process image:', error);
      } finally {
        setIsProcessing(false);
      }
    };

    processImage();
  }, [originalImageUrl, removeBackgroundEnabled]);

  // Submit handler
  const handleSubmit = async () => {
    if (!processedImageUrl || !assetName.trim() || !selectedCategory) return;

    setIsSubmitting(true);
    try {
      // Create thumbnail
      const thumbnailUrl = await createThumbnail(processedImageUrl, 64);

      // Apply filters to final image
      let finalImageUrl = processedImageUrl;
      if (filters.brightness !== 100 || filters.contrast !== 100) {
        // Apply filters via canvas
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();
        
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = reject;
          img.src = processedImageUrl;
        });

        canvas.width = img.width;
        canvas.height = img.height;
        if (ctx) {
          ctx.filter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%)`;
          ctx.drawImage(img, 0, 0);
          finalImageUrl = canvas.toDataURL('image/png');
        }
      }

      // Upload the asset
      const result = await uploadCustomSprite(
        selectedFile!,
        assetName.trim(),
        userCategory,
        tags,
        selectedCategory,
        categoryMetadata,
        description,
        finalImageUrl,
        thumbnailUrl
      );

      if (result.success) {
        toast.success(`${CATEGORY_UPLOAD_GUIDELINES[selectedCategory].title} uploaded successfully!`);
        closeUploadModal();
      } else {
        toast.error(result.error || 'Failed to upload asset');
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload asset');
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepTitles: Record<UploadStep, string> = {
    category: 'Select Asset Type',
    upload: 'Upload Image',
    metadata: 'Asset Details',
  };

  return (
    <Dialog open={isUploadModalOpen} onOpenChange={closeUploadModal}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="font-bangers text-2xl flex items-center gap-2">
            <Upload className="w-6 h-6" />
            {stepTitles[currentStep]}
          </DialogTitle>
        </DialogHeader>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-2 py-2">
          {(['category', 'upload', 'metadata'] as UploadStep[]).map((step, i) => (
            <div key={step} className="flex items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  currentStep === step
                    ? 'bg-primary text-primary-foreground'
                    : i < ['category', 'upload', 'metadata'].indexOf(currentStep)
                    ? 'bg-green-500 text-white'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {i < ['category', 'upload', 'metadata'].indexOf(currentStep) ? (
                  <Check className="w-4 h-4" />
                ) : (
                  i + 1
                )}
              </div>
              {i < 2 && (
                <div
                  className={`w-12 h-0.5 ${
                    i < ['category', 'upload', 'metadata'].indexOf(currentStep)
                      ? 'bg-green-500'
                      : 'bg-muted'
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {currentStep === 'category' && (
              <CategorySelectionStep
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onNext={() => setCurrentStep('upload')}
              />
            )}

            {currentStep === 'upload' && selectedCategory && (
              <UploadStep
                category={selectedCategory}
                selectedFile={selectedFile}
                processedImageUrl={processedImageUrl}
                imageDimensions={imageDimensions}
                isProcessing={isProcessing}
                uploadProgress={uploadProgress}
                validationError={validationError}
                removeBackgroundEnabled={removeBackgroundEnabled}
                filters={filters}
                onFileSelect={handleFileSelect}
                onRemoveBackgroundToggle={setRemoveBackgroundEnabled}
                onFiltersChange={setFilters}
                onBack={() => setCurrentStep('category')}
                onNext={() => setCurrentStep('metadata')}
              />
            )}

            {currentStep === 'metadata' && selectedCategory && (
              <MetadataStep
                category={selectedCategory}
                assetName={assetName}
                tags={tags}
                description={description}
                userCategory={userCategory}
                customCategories={customCategories}
                categoryMetadata={categoryMetadata}
                onAssetNameChange={setAssetName}
                onTagsChange={setTags}
                onDescriptionChange={setDescription}
                onUserCategoryChange={setUserCategory}
                onAddCustomCategory={addCustomCategory}
                onCategoryMetadataChange={setCategoryMetadata}
                onBack={() => setCurrentStep('upload')}
                onSubmit={handleSubmit}
                isSubmitting={isSubmitting}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
};

// Keep backward compatibility export
export const CustomSpriteUploadModal = CustomAssetUploadModal;
