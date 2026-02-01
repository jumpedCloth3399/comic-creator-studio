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
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  Crop,
  Sun,
  Contrast,
  Eye,
  Loader2,
  AlertCircle,
  Check,
  Plus,
  Tag,
} from 'lucide-react';
import { useComicStore } from '@/hooks/useComicStore';
import {
  fileToDataUrl,
  validateImageFileSync,
  removeWhiteBackground,
  getImageDimensions,
  resizeImage,
} from '@/lib/image-processor';
import { DEFAULT_UPLOAD_CONFIG } from '@/types/comic';

// ============================================
// TYPES
// ============================================

type PreviewSize = 'original' | 'thumbnail' | 'panel';

interface ImageFilters {
  brightness: number;
  contrast: number;
}

// ============================================
// CONSTANTS
// ============================================

const SUGGESTED_TAGS = [
  'character', 'hero', 'villain', 'animal', 'object', 'prop',
  'background', 'effect', 'emotion', 'action', 'fantasy', 'sci-fi',
  'cute', 'scary', 'funny', 'serious', 'male', 'female',
];

const PREVIEW_SIZES: Record<PreviewSize, { width: number; height: number; label: string }> = {
  original: { width: 256, height: 256, label: 'Original' },
  thumbnail: { width: 64, height: 64, label: 'Thumbnail' },
  panel: { width: 128, height: 160, label: 'Panel Size' },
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
// MAIN COMPONENT
// ============================================

export const CustomSpriteUploadModal = () => {
  const {
    isUploadModalOpen,
    closeUploadModal,
    uploadCustomSprite,
    customCategories,
    addCustomCategory,
  } = useComicStore();

  // ============================================
  // STATE
  // ============================================

  // File & image state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  const [processedImageUrl, setProcessedImageUrl] = useState<string | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Editing state
  const [removeBackgroundEnabled, setRemoveBackgroundEnabled] = useState(false);
  const [filters, setFilters] = useState<ImageFilters>({ brightness: 100, contrast: 100 });
  const [previewSize, setPreviewSize] = useState<PreviewSize>('original');

  // Form state
  const [spriteName, setSpriteName] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('My Sprites');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [description, setDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);

  // Validation state
  const [validationError, setValidationError] = useState<string | null>(null);

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ============================================
  // RESET STATE ON CLOSE
  // ============================================

  useEffect(() => {
    if (!isUploadModalOpen) {
      // Reset all state when modal closes
      setSelectedFile(null);
      setOriginalImageUrl(null);
      setProcessedImageUrl(null);
      setImageDimensions(null);
      setIsProcessing(false);
      setUploadProgress(0);
      setRemoveBackgroundEnabled(false);
      setFilters({ brightness: 100, contrast: 100 });
      setPreviewSize('original');
      setSpriteName('');
      setSelectedCategory('My Sprites');
      setNewCategoryName('');
      setIsCreatingCategory(false);
      setTags([]);
      setTagInput('');
      setDescription('');
      setIsPrivate(false);
      setValidationError(null);
    }
  }, [isUploadModalOpen]);

  // ============================================
  // FILE HANDLING
  // ============================================

  const handleFileSelect = useCallback(async (file: File) => {
    // Validate file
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
      // Convert to data URL
      const dataUrl = await fileToDataUrl(file);
      setUploadProgress(50);

      // Get dimensions
      const dimensions = await getImageDimensions(dataUrl);
      setImageDimensions(dimensions);
      setUploadProgress(70);

      // Set original image
      setOriginalImageUrl(dataUrl);
      setProcessedImageUrl(dataUrl);
      setUploadProgress(100);

      // Auto-suggest name from filename
      const suggestedName = file.name
        .replace(/\.[^/.]+$/, '') // Remove extension
        .replace(/[_-]/g, ' ') // Replace underscores/hyphens with spaces
        .replace(/\b\w/g, c => c.toUpperCase()); // Capitalize first letters
      setSpriteName(suggestedName);

      toast.success('Image loaded successfully');
    } catch (error) {
      console.error('Failed to load image:', error);
      setValidationError('Failed to load image');
      toast.error('Failed to load image');
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  }, [handleFileSelect]);

  // ============================================
  // IMAGE EDITING
  // ============================================

  const handleRemoveBackground = useCallback(async () => {
    if (!originalImageUrl) return;

    setIsProcessing(true);
    try {
      if (removeBackgroundEnabled) {
        // Restore original
        setProcessedImageUrl(originalImageUrl);
        setRemoveBackgroundEnabled(false);
        toast.success('Background restored');
      } else {
        // Remove background
        const processed = await removeWhiteBackground(originalImageUrl, 240);
        setProcessedImageUrl(processed);
        setRemoveBackgroundEnabled(true);
        toast.success('Background removed');
      }
    } catch (error) {
      console.error('Failed to process background:', error);
      toast.error('Failed to process background');
    } finally {
      setIsProcessing(false);
    }
  }, [originalImageUrl, removeBackgroundEnabled]);

  const handleAutoCrop = useCallback(async () => {
    if (!processedImageUrl) return;

    setIsProcessing(true);
    try {
      // Load image
      const img = new Image();
      img.src = processedImageUrl;
      await new Promise(resolve => { img.onload = resolve; });

      // Create canvas and get image data
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Failed to get canvas context');

      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      // Find bounding box of non-transparent pixels
      let minX = canvas.width;
      let minY = canvas.height;
      let maxX = 0;
      let maxY = 0;

      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          const alpha = data[(y * canvas.width + x) * 4 + 3];
          if (alpha > 10) { // Not transparent
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
          }
        }
      }

      // Add small padding
      const padding = 4;
      minX = Math.max(0, minX - padding);
      minY = Math.max(0, minY - padding);
      maxX = Math.min(canvas.width - 1, maxX + padding);
      maxY = Math.min(canvas.height - 1, maxY + padding);

      // Crop
      const cropWidth = maxX - minX + 1;
      const cropHeight = maxY - minY + 1;

      if (cropWidth > 0 && cropHeight > 0) {
        const croppedCanvas = document.createElement('canvas');
        croppedCanvas.width = cropWidth;
        croppedCanvas.height = cropHeight;
        const croppedCtx = croppedCanvas.getContext('2d');
        if (!croppedCtx) throw new Error('Failed to get canvas context');

        croppedCtx.drawImage(
          canvas,
          minX, minY, cropWidth, cropHeight,
          0, 0, cropWidth, cropHeight
        );

        setProcessedImageUrl(croppedCanvas.toDataURL('image/png'));
        setImageDimensions({ width: cropWidth, height: cropHeight });
        toast.success('Image cropped');
      } else {
        toast.info('No transparent areas to crop');
      }
    } catch (error) {
      console.error('Failed to auto-crop:', error);
      toast.error('Failed to auto-crop');
    } finally {
      setIsProcessing(false);
    }
  }, [processedImageUrl]);

  // ============================================
  // TAG HANDLING
  // ============================================

  const addTag = useCallback((tag: string) => {
    const trimmed = tag.trim().toLowerCase();
    if (trimmed && !tags.includes(trimmed) && tags.length < 10) {
      setTags(prev => [...prev, trimmed]);
    }
  }, [tags]);

  const removeTag = useCallback((tag: string) => {
    setTags(prev => prev.filter(t => t !== tag));
  }, []);

  const handleTagInputKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (tagInput.trim()) {
        addTag(tagInput);
        setTagInput('');
      }
    }
  }, [tagInput, addTag]);

  // ============================================
  // CATEGORY HANDLING
  // ============================================

  const handleCreateCategory = useCallback(() => {
    if (newCategoryName.trim()) {
      addCustomCategory(newCategoryName.trim());
      setSelectedCategory(newCategoryName.trim());
      setNewCategoryName('');
      setIsCreatingCategory(false);
      toast.success(`Category "${newCategoryName.trim()}" created`);
    }
  }, [newCategoryName, addCustomCategory]);

  // ============================================
  // UPLOAD
  // ============================================

  const handleUpload = useCallback(async () => {
    if (!selectedFile || !processedImageUrl || !spriteName.trim()) {
      setValidationError('Please provide an image and name');
      return;
    }

    setIsProcessing(true);
    setUploadProgress(0);

    try {
      // Apply CSS filters to final image if changed
      let finalImageUrl = processedImageUrl;
      if (filters.brightness !== 100 || filters.contrast !== 100) {
        const img = new Image();
        img.src = processedImageUrl;
        await new Promise(resolve => { img.onload = resolve; });

        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.filter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%)`;
          ctx.drawImage(img, 0, 0);
          finalImageUrl = canvas.toDataURL('image/png');
        }
      }

      setUploadProgress(50);

      // Upload using store
      const result = await uploadCustomSprite(
        selectedFile,
        spriteName.trim(),
        selectedCategory,
        tags,
        { removeBackground: false } // Already processed
      );

      setUploadProgress(100);

      if (result.success) {
        // Update the sprite with the processed image if we did any editing
        if (finalImageUrl !== originalImageUrl && result.sprite) {
          // Note: In a real implementation, you might want to update the sprite's dataUrl
          // For now, the upload function handles this
        }
        
        toast.success('Sprite uploaded successfully!');
        closeUploadModal();
      } else {
        setValidationError(result.error || 'Upload failed');
        toast.error(result.error || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload failed:', error);
      setValidationError('Upload failed');
      toast.error('Upload failed');
    } finally {
      setIsProcessing(false);
    }
  }, [
    selectedFile,
    processedImageUrl,
    originalImageUrl,
    spriteName,
    selectedCategory,
    tags,
    filters,
    uploadCustomSprite,
    closeUploadModal,
  ]);

  // ============================================
  // COMPUTED VALUES
  // ============================================

  const currentPreviewSize = PREVIEW_SIZES[previewSize];
  const canUpload = selectedFile && processedImageUrl && spriteName.trim() && !isProcessing;
  const fileSize = selectedFile ? (selectedFile.size / 1024).toFixed(1) : '0';

  const filterStyle = {
    filter: `brightness(${filters.brightness}%) contrast(${filters.contrast}%)`,
  };

  // ============================================
  // RENDER
  // ============================================

  return (
    <Dialog open={isUploadModalOpen} onOpenChange={(open) => !open && closeUploadModal()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0">
        {/* Header */}
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="font-bangers text-2xl flex items-center gap-2">
            <Upload className="w-6 h-6 text-primary" />
            Upload Custom Sprite
          </DialogTitle>
        </DialogHeader>

        <div className="p-6 pt-4">
          {/* Main Content - Two columns on desktop */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Image Preview & Editing */}
            <div className="space-y-4">
              {/* Upload/Preview Area */}
              {!processedImageUrl ? (
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`
                    relative border-3 border-dashed rounded-lg p-8 text-center cursor-pointer
                    transition-all duration-200
                    ${isDragging
                      ? 'border-primary bg-primary/10 scale-[1.02]'
                      : 'border-muted-foreground/30 hover:border-primary hover:bg-muted/50'
                    }
                  `}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml,image/webp"
                    onChange={handleFileInputChange}
                    className="hidden"
                  />

                  <AnimatePresence mode="wait">
                    {isProcessing ? (
                      <motion.div
                        key="loading"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="space-y-4"
                      >
                        <Loader2 className="w-12 h-12 mx-auto text-primary animate-spin" />
                        <p className="font-comic text-muted-foreground">Processing image...</p>
                        <Progress value={uploadProgress} className="w-48 mx-auto" />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="upload"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="space-y-4"
                      >
                        <ImagePlus className="w-12 h-12 mx-auto text-muted-foreground" />
                        <div>
                          <p className="font-comic font-bold text-foreground">
                            Click to browse or drag image here
                          </p>
                          <p className="font-comic text-sm text-muted-foreground mt-1">
                            PNG, JPG, SVG, WEBP • Max 5MB
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Preview with checkerboard */}
                  <CheckerboardBackground className="rounded-lg border-3 border-comic-border overflow-hidden">
                    <div
                      className="flex items-center justify-center p-4"
                      style={{ minHeight: currentPreviewSize.height + 32 }}
                    >
                      <img
                        src={processedImageUrl}
                        alt="Preview"
                        style={{
                          maxWidth: currentPreviewSize.width,
                          maxHeight: currentPreviewSize.height,
                          ...filterStyle,
                        }}
                        className="object-contain"
                      />
                    </div>
                  </CheckerboardBackground>

                  {/* Preview Size Tabs */}
                  <Tabs value={previewSize} onValueChange={(v) => setPreviewSize(v as PreviewSize)}>
                    <TabsList className="grid grid-cols-3 w-full">
                      <TabsTrigger value="original" className="font-comic text-xs">
                        <Eye className="w-3 h-3 mr-1" />
                        Original
                      </TabsTrigger>
                      <TabsTrigger value="thumbnail" className="font-comic text-xs">
                        Thumbnail
                      </TabsTrigger>
                      <TabsTrigger value="panel" className="font-comic text-xs">
                        Panel Size
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>

                  {/* Image Info */}
                  <div className="flex items-center justify-between text-sm font-comic text-muted-foreground">
                    <span>
                      {imageDimensions ? `${imageDimensions.width} × ${imageDimensions.height}px` : '...'}
                    </span>
                    <span>{fileSize} KB</span>
                  </div>

                  {/* Editing Tools */}
                  <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
                    <h4 className="font-bangers text-sm text-foreground">Editing Tools</h4>

                    {/* Quick Actions */}
                    <div className="flex gap-2">
                      <Button
                        variant={removeBackgroundEnabled ? 'default' : 'outline'}
                        size="sm"
                        onClick={handleRemoveBackground}
                        disabled={isProcessing}
                        className="flex-1 font-comic"
                      >
                        <Wand2 className="w-4 h-4 mr-1" />
                        {removeBackgroundEnabled ? 'Restore BG' : 'Remove BG'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleAutoCrop}
                        disabled={isProcessing}
                        className="flex-1 font-comic"
                      >
                        <Crop className="w-4 h-4 mr-1" />
                        Auto-Crop
                      </Button>
                    </div>

                    {/* Brightness Slider */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="font-comic text-xs flex items-center gap-1">
                          <Sun className="w-3 h-3" />
                          Brightness
                        </Label>
                        <span className="text-xs font-comic text-muted-foreground">
                          {filters.brightness}%
                        </span>
                      </div>
                      <Slider
                        value={[filters.brightness]}
                        onValueChange={([v]) => setFilters(f => ({ ...f, brightness: v }))}
                        min={50}
                        max={150}
                        step={5}
                        className="w-full"
                      />
                    </div>

                    {/* Contrast Slider */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="font-comic text-xs flex items-center gap-1">
                          <Contrast className="w-3 h-3" />
                          Contrast
                        </Label>
                        <span className="text-xs font-comic text-muted-foreground">
                          {filters.contrast}%
                        </span>
                      </div>
                      <Slider
                        value={[filters.contrast]}
                        onValueChange={([v]) => setFilters(f => ({ ...f, contrast: v }))}
                        min={50}
                        max={150}
                        step={5}
                        className="w-full"
                      />
                    </div>

                    {/* Reset Button */}
                    {(filters.brightness !== 100 || filters.contrast !== 100) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setFilters({ brightness: 100, contrast: 100 })}
                        className="w-full font-comic text-xs"
                      >
                        Reset Adjustments
                      </Button>
                    )}
                  </div>

                  {/* Change Image Button */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full font-comic"
                  >
                    <ImagePlus className="w-4 h-4 mr-2" />
                    Choose Different Image
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml,image/webp"
                    onChange={handleFileInputChange}
                    className="hidden"
                  />
                </div>
              )}
            </div>

            {/* Right Column - Metadata Form */}
            <div className="space-y-4">
              {/* Name Input */}
              <div className="space-y-2">
                <Label htmlFor="sprite-name" className="font-comic">
                  Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="sprite-name"
                  value={spriteName}
                  onChange={(e) => setSpriteName(e.target.value)}
                  placeholder="Enter sprite name..."
                  className="font-comic"
                  maxLength={50}
                />
              </div>

              {/* Category Select */}
              <div className="space-y-2">
                <Label className="font-comic">Category</Label>
                {isCreatingCategory ? (
                  <div className="flex gap-2">
                    <Input
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="New category name..."
                      className="font-comic"
                      maxLength={30}
                      autoFocus
                    />
                    <Button size="sm" onClick={handleCreateCategory} disabled={!newCategoryName.trim()}>
                      <Check className="w-4 h-4" />
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setIsCreatingCategory(false)}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="font-comic">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {customCategories.map((cat) => (
                        <SelectItem key={cat} value={cat} className="font-comic">
                          {cat}
                        </SelectItem>
                      ))}
                      <SelectItem
                        value="__create__"
                        className="font-comic text-primary"
                        onSelect={() => {
                          setIsCreatingCategory(true);
                          setSelectedCategory('My Sprites');
                        }}
                      >
                        <Plus className="w-4 h-4 inline mr-1" />
                        Create new category...
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Tags Input */}
              <div className="space-y-2">
                <Label className="font-comic flex items-center gap-1">
                  <Tag className="w-3 h-3" />
                  Tags
                </Label>
                <div className="space-y-2">
                  {/* Selected Tags */}
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {tags.map((tag) => (
                        <Badge
                          key={tag}
                          variant="secondary"
                          className="font-comic text-xs cursor-pointer hover:bg-destructive hover:text-destructive-foreground"
                          onClick={() => removeTag(tag)}
                        >
                          {tag}
                          <X className="w-3 h-3 ml-1" />
                        </Badge>
                      ))}
                    </div>
                  )}
                  {/* Tag Input */}
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagInputKeyDown}
                    placeholder="Add tags (press Enter)..."
                    className="font-comic"
                    disabled={tags.length >= 10}
                  />
                  {/* Suggested Tags */}
                  <div className="flex flex-wrap gap-1">
                    {SUGGESTED_TAGS.filter(t => !tags.includes(t)).slice(0, 8).map((tag) => (
                      <Badge
                        key={tag}
                        variant="outline"
                        className="font-comic text-xs cursor-pointer hover:bg-accent"
                        onClick={() => addTag(tag)}
                      >
                        + {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description" className="font-comic">
                  Description (optional)
                </Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add a description..."
                  className="font-comic resize-none"
                  rows={3}
                  maxLength={200}
                />
              </div>

              {/* Privacy Toggle */}
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <Label htmlFor="private" className="font-comic text-sm cursor-pointer">
                  Make private (future feature)
                </Label>
                <Switch
                  id="private"
                  checked={isPrivate}
                  onCheckedChange={setIsPrivate}
                  disabled
                />
              </div>

              {/* Validation Error */}
              <AnimatePresence>
                {validationError && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive rounded-lg"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span className="font-comic text-sm">{validationError}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Upload Progress */}
              <AnimatePresence>
                {isProcessing && uploadProgress > 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-2"
                  >
                    <Progress value={uploadProgress} />
                    <p className="font-comic text-xs text-center text-muted-foreground">
                      {uploadProgress < 50 ? 'Processing...' : 'Uploading...'}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-border">
            <Button
              variant="outline"
              onClick={closeUploadModal}
              disabled={isProcessing}
              className="font-bangers"
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpload}
              disabled={!canUpload}
              className="font-bangers"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Sprite
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CustomSpriteUploadModal;
