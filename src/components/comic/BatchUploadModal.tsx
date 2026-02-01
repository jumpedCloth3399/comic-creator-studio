import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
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
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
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
import { toast } from 'sonner';
import {
  Upload,
  X,
  ImagePlus,
  Wand2,
  Crop,
  Sun,
  Contrast,
  Loader2,
  AlertCircle,
  Check,
  Plus,
  Tag,
  Palette,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  FlipHorizontal,
  FlipVertical,
  Droplet,
  Circle,
  Layers,
  Undo2,
  Redo2,
  Eye,
  AlertTriangle,
  Sparkles,
  FileImage,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';
import { useComicStore } from '@/hooks/useComicStore';
import {
  fileToDataUrl,
  validateImageFileSync,
  removeWhiteBackground,
  getImageDimensions,
} from '@/lib/image-processor';
import {
  extractDominantColors,
  generateColorTags,
  checkForDuplicates,
  suggestSmartCrop,
  applyCrop,
  applyImageEffects,
  DEFAULT_EFFECTS,
  ImageEffects,
  ColorInfo,
  DuplicateCheckResult,
  CropSuggestion,
  BatchProcessingItem,
  processBatch,
} from '@/lib/image-processing-advanced';
import { DEFAULT_UPLOAD_CONFIG, CustomSprite } from '@/types/comic';

// ============================================
// TYPES
// ============================================

interface UploadFile {
  id: string;
  file: File;
  name: string;
  dataUrl: string | null;
  processedUrl: string | null;
  status: 'pending' | 'loading' | 'ready' | 'uploading' | 'complete' | 'error';
  progress: number;
  error?: string;
  // Smart features
  colors: ColorInfo[];
  autoTags: string[];
  duplicateCheck: DuplicateCheckResult | null;
  cropSuggestion: CropSuggestion | null;
  // User edits
  effects: ImageEffects;
  userTags: string[];
  category: string;
}

interface EditHistory {
  past: ImageEffects[];
  present: ImageEffects;
  future: ImageEffects[];
}

// ============================================
// CHECKERBOARD BACKGROUND COMPONENT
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

export const BatchUploadModal = () => {
  const {
    isUploadModalOpen,
    closeUploadModal,
    uploadCustomSprite,
    customCategories,
    addCustomCategory,
    customSprites,
  } = useComicStore();

  // ============================================
  // STATE
  // ============================================

  // Files state
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Processing options
  const [autoExtractColors, setAutoExtractColors] = useState(true);
  const [autoGenerateTags, setAutoGenerateTags] = useState(true);
  const [checkDuplicates, setCheckDuplicates] = useState(true);
  const [suggestCrop, setSuggestCrop] = useState(true);

  // Common metadata for batch
  const [commonCategory, setCommonCategory] = useState('My Sprites');
  const [commonTags, setCommonTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // Edit history for undo/redo
  const [editHistory, setEditHistory] = useState<Map<string, EditHistory>>(new Map());

  // UI state
  const [activeTab, setActiveTab] = useState<'upload' | 'edit' | 'review'>('upload');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ============================================
  // COMPUTED VALUES
  // ============================================

  const selectedFile = useMemo(() => {
    return files.find(f => f.id === selectedFileId) || null;
  }, [files, selectedFileId]);

  const readyFiles = useMemo(() => files.filter(f => f.status === 'ready'), [files]);
  const pendingFiles = useMemo(() => files.filter(f => f.status === 'pending' || f.status === 'loading'), [files]);
  const completeFiles = useMemo(() => files.filter(f => f.status === 'complete'), [files]);
  const errorFiles = useMemo(() => files.filter(f => f.status === 'error'), [files]);

  const duplicateWarnings = useMemo(() => {
    return files.filter(f => f.duplicateCheck?.isDuplicate);
  }, [files]);

  // ============================================
  // RESET ON CLOSE
  // ============================================

  useEffect(() => {
    if (!isUploadModalOpen) {
      setFiles([]);
      setSelectedFileId(null);
      setActiveTab('upload');
      setCommonCategory('My Sprites');
      setCommonTags([]);
      setTagInput('');
      setEditHistory(new Map());
      setIsProcessing(false);
    }
  }, [isUploadModalOpen]);

  // ============================================
  // FILE HANDLING
  // ============================================

  const processFile = useCallback(async (file: File): Promise<UploadFile> => {
    const id = `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const uploadFile: UploadFile = {
      id,
      file,
      name: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '),
      dataUrl: null,
      processedUrl: null,
      status: 'loading',
      progress: 0,
      colors: [],
      autoTags: [],
      duplicateCheck: null,
      cropSuggestion: null,
      effects: { ...DEFAULT_EFFECTS },
      userTags: [],
      category: commonCategory,
    };

    try {
      // Validate
      const validation = validateImageFileSync(file, DEFAULT_UPLOAD_CONFIG);
      if (!validation.isValid) {
        throw new Error(validation.error);
      }

      // Read file
      const dataUrl = await fileToDataUrl(file);
      uploadFile.dataUrl = dataUrl;
      uploadFile.processedUrl = dataUrl;
      uploadFile.progress = 30;

      // Extract colors
      if (autoExtractColors) {
        try {
          uploadFile.colors = await extractDominantColors(dataUrl, 5);
          if (autoGenerateTags) {
            uploadFile.autoTags = generateColorTags(uploadFile.colors);
          }
        } catch (e) {
          console.warn('Color extraction failed:', e);
        }
      }
      uploadFile.progress = 50;

      // Check duplicates
      if (checkDuplicates && customSprites.length > 0) {
        try {
          uploadFile.duplicateCheck = await checkForDuplicates(dataUrl, customSprites);
        } catch (e) {
          console.warn('Duplicate check failed:', e);
        }
      }
      uploadFile.progress = 70;

      // Suggest crop
      if (suggestCrop) {
        try {
          uploadFile.cropSuggestion = await suggestSmartCrop(dataUrl);
        } catch (e) {
          console.warn('Crop suggestion failed:', e);
        }
      }
      uploadFile.progress = 100;
      uploadFile.status = 'ready';

    } catch (error) {
      uploadFile.status = 'error';
      uploadFile.error = error instanceof Error ? error.message : 'Failed to process file';
    }

    return uploadFile;
  }, [autoExtractColors, autoGenerateTags, checkDuplicates, suggestCrop, customSprites, commonCategory]);

  const handleFilesSelect = useCallback(async (selectedFiles: FileList | File[]) => {
    const fileArray = Array.from(selectedFiles);
    if (fileArray.length === 0) return;

    setIsProcessing(true);

    // Add files to state with pending status
    const newFiles: UploadFile[] = fileArray.map((file, index) => ({
      id: `file-${Date.now()}-${index}`,
      file,
      name: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '),
      dataUrl: null,
      processedUrl: null,
      status: 'pending' as const,
      progress: 0,
      colors: [],
      autoTags: [],
      duplicateCheck: null,
      cropSuggestion: null,
      effects: { ...DEFAULT_EFFECTS },
      userTags: [],
      category: commonCategory,
    }));

    setFiles(prev => [...prev, ...newFiles]);

    // Process files
    for (const newFile of newFiles) {
      const processed = await processFile(newFile.file);
      setFiles(prev => prev.map(f => f.id === newFile.id ? { ...processed, id: newFile.id } : f));
    }

    // Select first new file
    if (newFiles.length > 0) {
      setSelectedFileId(newFiles[0].id);
      if (newFiles.length === 1) {
        setActiveTab('edit');
      }
    }

    setIsProcessing(false);
    toast.success(`${fileArray.length} file(s) added`);
  }, [processFile, commonCategory]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFilesSelect(e.dataTransfer.files);
  }, [handleFilesSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const removeFile = useCallback((id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    if (selectedFileId === id) {
      setSelectedFileId(files.find(f => f.id !== id)?.id || null);
    }
  }, [selectedFileId, files]);

  // ============================================
  // EDITING
  // ============================================

  const updateFileEffects = useCallback((id: string, effects: Partial<ImageEffects>) => {
    setFiles(prev => prev.map(f => {
      if (f.id !== id) return f;
      const newEffects = { ...f.effects, ...effects };
      
      // Update history
      setEditHistory(prevHistory => {
        const history = prevHistory.get(id) || { past: [], present: f.effects, future: [] };
        return new Map(prevHistory).set(id, {
          past: [...history.past, history.present],
          present: newEffects,
          future: [],
        });
      });
      
      return { ...f, effects: newEffects };
    }));
  }, []);

  const undo = useCallback((id: string) => {
    const history = editHistory.get(id);
    if (!history || history.past.length === 0) return;

    const previous = history.past[history.past.length - 1];
    const newPast = history.past.slice(0, -1);

    setEditHistory(prev => new Map(prev).set(id, {
      past: newPast,
      present: previous,
      future: [history.present, ...history.future],
    }));

    setFiles(prev => prev.map(f => 
      f.id === id ? { ...f, effects: previous } : f
    ));
  }, [editHistory]);

  const redo = useCallback((id: string) => {
    const history = editHistory.get(id);
    if (!history || history.future.length === 0) return;

    const next = history.future[0];
    const newFuture = history.future.slice(1);

    setEditHistory(prev => new Map(prev).set(id, {
      past: [...history.past, history.present],
      present: next,
      future: newFuture,
    }));

    setFiles(prev => prev.map(f => 
      f.id === id ? { ...f, effects: next } : f
    ));
  }, [editHistory]);

  const applySmartCrop = useCallback(async (id: string) => {
    const file = files.find(f => f.id === id);
    if (!file?.cropSuggestion || !file.processedUrl) return;

    setIsProcessing(true);
    try {
      const cropped = await applyCrop(file.processedUrl, file.cropSuggestion);
      setFiles(prev => prev.map(f => 
        f.id === id ? { ...f, processedUrl: cropped, dataUrl: cropped, cropSuggestion: null } : f
      ));
      toast.success('Smart crop applied');
    } catch (error) {
      toast.error('Failed to apply crop');
    }
    setIsProcessing(false);
  }, [files]);

  const removeBackground = useCallback(async (id: string) => {
    const file = files.find(f => f.id === id);
    if (!file?.processedUrl) return;

    setIsProcessing(true);
    try {
      const processed = await removeWhiteBackground(file.processedUrl, 240);
      setFiles(prev => prev.map(f => 
        f.id === id ? { ...f, processedUrl: processed } : f
      ));
      toast.success('Background removed');
    } catch (error) {
      toast.error('Failed to remove background');
    }
    setIsProcessing(false);
  }, [files]);

  // ============================================
  // TAGGING
  // ============================================

  const addTagToFile = useCallback((id: string, tag: string) => {
    const trimmed = tag.trim().toLowerCase();
    if (!trimmed) return;
    
    setFiles(prev => prev.map(f => {
      if (f.id !== id) return f;
      if (f.userTags.includes(trimmed)) return f;
      return { ...f, userTags: [...f.userTags, trimmed] };
    }));
  }, []);

  const removeTagFromFile = useCallback((id: string, tag: string) => {
    setFiles(prev => prev.map(f => 
      f.id === id ? { ...f, userTags: f.userTags.filter(t => t !== tag) } : f
    ));
  }, []);

  const addCommonTag = useCallback((tag: string) => {
    const trimmed = tag.trim().toLowerCase();
    if (trimmed && !commonTags.includes(trimmed)) {
      setCommonTags(prev => [...prev, trimmed]);
    }
  }, [commonTags]);

  // ============================================
  // UPLOAD
  // ============================================

  const uploadAllFiles = useCallback(async () => {
    const filesToUpload = readyFiles;
    if (filesToUpload.length === 0) return;

    setIsProcessing(true);
    let successCount = 0;
    let errorCount = 0;

    for (const file of filesToUpload) {
      setFiles(prev => prev.map(f => 
        f.id === file.id ? { ...f, status: 'uploading', progress: 50 } : f
      ));

      try {
        // Apply effects if any
        let finalUrl = file.processedUrl || file.dataUrl;
        if (finalUrl && JSON.stringify(file.effects) !== JSON.stringify(DEFAULT_EFFECTS)) {
          finalUrl = await applyImageEffects(finalUrl, file.effects);
        }

        if (!finalUrl) throw new Error('No image data');

        // Combine tags
        const allTags = [...new Set([...file.autoTags, ...file.userTags, ...commonTags])];

        // Upload
        const result = await uploadCustomSprite(
          file.file,
          file.name,
          file.category,
          allTags
        );

        if (result.success) {
          setFiles(prev => prev.map(f => 
            f.id === file.id ? { ...f, status: 'complete', progress: 100 } : f
          ));
          successCount++;
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        setFiles(prev => prev.map(f => 
          f.id === file.id ? { 
            ...f, 
            status: 'error', 
            error: error instanceof Error ? error.message : 'Upload failed' 
          } : f
        ));
        errorCount++;
      }
    }

    setIsProcessing(false);

    if (successCount > 0 && errorCount === 0) {
      toast.success(`${successCount} sprite(s) uploaded successfully!`);
      closeUploadModal();
    } else if (successCount > 0) {
      toast.warning(`${successCount} uploaded, ${errorCount} failed`);
    } else {
      toast.error('All uploads failed');
    }
  }, [readyFiles, commonTags, uploadCustomSprite, closeUploadModal]);

  // ============================================
  // KEYBOARD SHORTCUTS
  // ============================================

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isUploadModalOpen) return;

      // Ctrl+Z = Undo
      if (e.ctrlKey && e.key === 'z' && !e.shiftKey && selectedFileId) {
        e.preventDefault();
        undo(selectedFileId);
      }
      // Ctrl+Shift+Z or Ctrl+Y = Redo
      if ((e.ctrlKey && e.shiftKey && e.key === 'z') || (e.ctrlKey && e.key === 'y')) {
        if (selectedFileId) {
          e.preventDefault();
          redo(selectedFileId);
        }
      }
      // Delete = Remove selected file
      if (e.key === 'Delete' && selectedFileId) {
        e.preventDefault();
        removeFile(selectedFileId);
      }
      // Arrow keys = Navigate files
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const currentIndex = files.findIndex(f => f.id === selectedFileId);
        if (currentIndex !== -1) {
          const newIndex = e.key === 'ArrowLeft' 
            ? Math.max(0, currentIndex - 1)
            : Math.min(files.length - 1, currentIndex + 1);
          setSelectedFileId(files[newIndex].id);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isUploadModalOpen, selectedFileId, files, undo, redo, removeFile]);

  // ============================================
  // RENDER
  // ============================================

  const canUndo = selectedFileId ? (editHistory.get(selectedFileId)?.past.length || 0) > 0 : false;
  const canRedo = selectedFileId ? (editHistory.get(selectedFileId)?.future.length || 0) > 0 : false;

  return (
    <Dialog open={isUploadModalOpen} onOpenChange={(open) => !open && closeUploadModal()}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden p-0 flex flex-col">
        {/* Header */}
        <DialogHeader className="p-4 pb-2 border-b border-border shrink-0">
          <DialogTitle className="font-bangers text-xl flex items-center gap-2">
            <Upload className="w-5 h-5 text-primary" />
            Upload Custom Sprites
            {files.length > 0 && (
              <Badge variant="secondary" className="ml-2 font-comic">
                {files.length} file{files.length !== 1 ? 's' : ''}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="mx-4 mt-2 grid grid-cols-3 shrink-0">
            <TabsTrigger value="upload" className="font-comic text-xs">
              <ImagePlus className="w-3 h-3 mr-1" />
              Upload
            </TabsTrigger>
            <TabsTrigger value="edit" className="font-comic text-xs" disabled={files.length === 0}>
              <Wand2 className="w-3 h-3 mr-1" />
              Edit
            </TabsTrigger>
            <TabsTrigger value="review" className="font-comic text-xs" disabled={readyFiles.length === 0}>
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Review ({readyFiles.length})
            </TabsTrigger>
          </TabsList>

          {/* ============================================ */}
          {/* UPLOAD TAB */}
          {/* ============================================ */}
          <TabsContent value="upload" className="flex-1 overflow-auto m-0 p-4">
            <div className="space-y-4">
              {/* Drop Zone */}
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                className={`
                  relative border-3 border-dashed rounded-lg p-8 text-center cursor-pointer
                  transition-all duration-200 min-h-[200px] flex flex-col items-center justify-center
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
                  onChange={(e) => e.target.files && handleFilesSelect(e.target.files)}
                  className="hidden"
                  multiple
                />
                
                <ImagePlus className="w-12 h-12 text-muted-foreground mb-3" />
                <p className="font-comic font-bold text-foreground">
                  Drop images here or click to browse
                </p>
                <p className="font-comic text-sm text-muted-foreground mt-1">
                  PNG, JPG, SVG, WEBP • Max 5MB each • Multiple files supported
                </p>
              </div>

              {/* Processing Options */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center justify-between">
                  <Label className="font-comic text-sm flex items-center gap-2">
                    <Palette className="w-4 h-4" />
                    Auto-extract colors
                  </Label>
                  <Switch checked={autoExtractColors} onCheckedChange={setAutoExtractColors} />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="font-comic text-sm flex items-center gap-2">
                    <Tag className="w-4 h-4" />
                    Auto-generate tags
                  </Label>
                  <Switch checked={autoGenerateTags} onCheckedChange={setAutoGenerateTags} />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="font-comic text-sm flex items-center gap-2">
                    <Copy className="w-4 h-4" />
                    Check for duplicates
                  </Label>
                  <Switch checked={checkDuplicates} onCheckedChange={setCheckDuplicates} />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="font-comic text-sm flex items-center gap-2">
                    <Crop className="w-4 h-4" />
                    Suggest smart crop
                  </Label>
                  <Switch checked={suggestCrop} onCheckedChange={setSuggestCrop} />
                </div>
              </div>

              {/* Common Metadata */}
              <div className="space-y-3 p-4 bg-muted/50 rounded-lg">
                <h4 className="font-bangers text-sm">Common Metadata (applies to all)</h4>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="font-comic text-xs">Category</Label>
                    <Select value={commonCategory} onValueChange={setCommonCategory}>
                      <SelectTrigger className="h-8 font-comic text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {customCategories.map(cat => (
                          <SelectItem key={cat} value={cat} className="font-comic text-sm">{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="font-comic text-xs">Common Tags</Label>
                    <div className="flex gap-1">
                      <Input
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            addCommonTag(tagInput);
                            setTagInput('');
                          }
                        }}
                        placeholder="Add tag..."
                        className="h-8 font-comic text-sm"
                      />
                    </div>
                  </div>
                </div>

                {commonTags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {commonTags.map(tag => (
                      <Badge
                        key={tag}
                        variant="secondary"
                        className="font-comic text-xs cursor-pointer hover:bg-destructive hover:text-destructive-foreground"
                        onClick={() => setCommonTags(prev => prev.filter(t => t !== tag))}
                      >
                        {tag} <X className="w-3 h-3 ml-1" />
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* File Queue */}
              {files.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bangers text-sm flex items-center gap-2">
                    <Layers className="w-4 h-4" />
                    Upload Queue
                  </h4>
                  <ScrollArea className="h-[200px] border rounded-lg">
                    <div className="p-2 space-y-2">
                      {files.map(file => (
                        <div
                          key={file.id}
                          onClick={() => {
                            setSelectedFileId(file.id);
                            if (file.status === 'ready') setActiveTab('edit');
                          }}
                          className={`flex items-center gap-2 p-2 rounded-md cursor-pointer transition-colors ${
                            selectedFileId === file.id ? 'bg-primary/20' : 'hover:bg-muted'
                          }`}
                        >
                          {/* Status Icon */}
                          {file.status === 'pending' && <Clock className="w-4 h-4 text-muted-foreground" />}
                          {file.status === 'loading' && <Loader2 className="w-4 h-4 text-primary animate-spin" />}
                          {file.status === 'ready' && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                          {file.status === 'uploading' && <Loader2 className="w-4 h-4 text-primary animate-spin" />}
                          {file.status === 'complete' && <Check className="w-4 h-4 text-green-500" />}
                          {file.status === 'error' && <XCircle className="w-4 h-4 text-destructive" />}

                          {/* Thumbnail */}
                          {file.dataUrl && (
                            <div className="w-8 h-8 rounded overflow-hidden bg-muted shrink-0">
                              <img src={file.dataUrl} alt="" className="w-full h-full object-contain" />
                            </div>
                          )}

                          {/* Name */}
                          <span className="flex-1 font-comic text-sm truncate">{file.name}</span>

                          {/* Warnings */}
                          {file.duplicateCheck?.isDuplicate && (
                            <Tooltip>
                              <TooltipTrigger>
                                <AlertTriangle className="w-4 h-4 text-yellow-500" />
                              </TooltipTrigger>
                              <TooltipContent className="font-comic text-xs">
                                Possible duplicate of "{file.duplicateCheck.matchingName}"
                              </TooltipContent>
                            </Tooltip>
                          )}

                          {/* Progress */}
                          {(file.status === 'loading' || file.status === 'uploading') && (
                            <Progress value={file.progress} className="w-16 h-2" />
                          )}

                          {/* Remove */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFile(file.id);
                            }}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}
            </div>
          </TabsContent>

          {/* ============================================ */}
          {/* EDIT TAB */}
          {/* ============================================ */}
          <TabsContent value="edit" className="flex-1 overflow-hidden m-0 p-4">
            {selectedFile ? (
              <div className="grid grid-cols-2 gap-4 h-full">
                {/* Preview */}
                <div className="flex flex-col gap-2">
                  {/* Toolbar */}
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => selectedFileId && undo(selectedFileId)}
                      disabled={!canUndo}
                      className="h-8"
                    >
                      <Undo2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => selectedFileId && redo(selectedFileId)}
                      disabled={!canRedo}
                      className="h-8"
                    >
                      <Redo2 className="w-4 h-4" />
                    </Button>
                    <div className="flex-1" />
                    <Button
                      variant="outline"
                      size="sm"
                      onMouseDown={() => setShowOriginal(true)}
                      onMouseUp={() => setShowOriginal(false)}
                      onMouseLeave={() => setShowOriginal(false)}
                      className="h-8"
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      Original
                    </Button>
                  </div>

                  {/* Preview Image */}
                  <CheckerboardBackground className="flex-1 rounded-lg border overflow-hidden flex items-center justify-center">
                    {selectedFile.processedUrl && (
                      <img
                        src={showOriginal ? selectedFile.dataUrl! : selectedFile.processedUrl}
                        alt={selectedFile.name}
                        className="max-w-full max-h-full object-contain"
                        style={{
                          filter: showOriginal ? 'none' : `
                            brightness(${100 + selectedFile.effects.brightness}%)
                            contrast(${100 + selectedFile.effects.contrast}%)
                            saturate(${100 + selectedFile.effects.saturation}%)
                            hue-rotate(${selectedFile.effects.hue}deg)
                          `,
                          transform: `
                            scaleX(${selectedFile.effects.flipHorizontal ? -1 : 1})
                            scaleY(${selectedFile.effects.flipVertical ? -1 : 1})
                          `,
                        }}
                      />
                    )}
                  </CheckerboardBackground>

                  {/* File Navigation */}
                  {files.length > 1 && (
                    <div className="flex items-center justify-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const idx = files.findIndex(f => f.id === selectedFileId);
                          if (idx > 0) setSelectedFileId(files[idx - 1].id);
                        }}
                        disabled={files.findIndex(f => f.id === selectedFileId) === 0}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <span className="font-comic text-sm">
                        {files.findIndex(f => f.id === selectedFileId) + 1} / {files.length}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const idx = files.findIndex(f => f.id === selectedFileId);
                          if (idx < files.length - 1) setSelectedFileId(files[idx + 1].id);
                        }}
                        disabled={files.findIndex(f => f.id === selectedFileId) === files.length - 1}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>

                {/* Edit Controls */}
                <ScrollArea className="h-full">
                  <div className="space-y-4 pr-2">
                    {/* Name */}
                    <div>
                      <Label className="font-comic text-xs">Name</Label>
                      <Input
                        value={selectedFile.name}
                        onChange={(e) => setFiles(prev => prev.map(f => 
                          f.id === selectedFileId ? { ...f, name: e.target.value } : f
                        ))}
                        className="h-8 font-comic"
                      />
                    </div>

                    {/* Quick Actions */}
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => selectedFileId && removeBackground(selectedFileId)}
                        disabled={isProcessing}
                        className="font-comic"
                      >
                        <Wand2 className="w-4 h-4 mr-1" />
                        Remove BG
                      </Button>
                      {selectedFile.cropSuggestion && selectedFile.cropSuggestion.confidence > 0.2 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => selectedFileId && applySmartCrop(selectedFileId)}
                          disabled={isProcessing}
                          className="font-comic"
                        >
                          <Crop className="w-4 h-4 mr-1" />
                          Smart Crop
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateFileEffects(selectedFileId!, { flipHorizontal: !selectedFile.effects.flipHorizontal })}
                        className="font-comic"
                      >
                        <FlipHorizontal className="w-4 h-4 mr-1" />
                        Flip H
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateFileEffects(selectedFileId!, { flipVertical: !selectedFile.effects.flipVertical })}
                        className="font-comic"
                      >
                        <FlipVertical className="w-4 h-4 mr-1" />
                        Flip V
                      </Button>
                    </div>

                    {/* Color Adjustments */}
                    <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
                      <h4 className="font-bangers text-sm">Color Adjustments</h4>
                      
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="font-comic text-xs flex items-center gap-1">
                            <Sun className="w-3 h-3" /> Brightness
                          </Label>
                          <span className="font-comic text-xs">{selectedFile.effects.brightness}</span>
                        </div>
                        <Slider
                          value={[selectedFile.effects.brightness]}
                          onValueChange={([v]) => updateFileEffects(selectedFileId!, { brightness: v })}
                          min={-100}
                          max={100}
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="font-comic text-xs flex items-center gap-1">
                            <Contrast className="w-3 h-3" /> Contrast
                          </Label>
                          <span className="font-comic text-xs">{selectedFile.effects.contrast}</span>
                        </div>
                        <Slider
                          value={[selectedFile.effects.contrast]}
                          onValueChange={([v]) => updateFileEffects(selectedFileId!, { contrast: v })}
                          min={-100}
                          max={100}
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="font-comic text-xs flex items-center gap-1">
                            <Droplet className="w-3 h-3" /> Saturation
                          </Label>
                          <span className="font-comic text-xs">{selectedFile.effects.saturation}</span>
                        </div>
                        <Slider
                          value={[selectedFile.effects.saturation]}
                          onValueChange={([v]) => updateFileEffects(selectedFileId!, { saturation: v })}
                          min={-100}
                          max={100}
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="font-comic text-xs flex items-center gap-1">
                            <Palette className="w-3 h-3" /> Hue
                          </Label>
                          <span className="font-comic text-xs">{selectedFile.effects.hue}°</span>
                        </div>
                        <Slider
                          value={[selectedFile.effects.hue]}
                          onValueChange={([v]) => updateFileEffects(selectedFileId!, { hue: v })}
                          min={-180}
                          max={180}
                        />
                      </div>
                    </div>

                    {/* Extracted Colors */}
                    {selectedFile.colors.length > 0 && (
                      <div className="space-y-2 p-3 bg-muted/50 rounded-lg">
                        <h4 className="font-bangers text-sm">Detected Colors</h4>
                        <div className="flex gap-2">
                          {selectedFile.colors.map((color, i) => (
                            <Tooltip key={i}>
                              <TooltipTrigger>
                                <div
                                  className="w-8 h-8 rounded-full border-2 border-white shadow"
                                  style={{ backgroundColor: color.hex }}
                                />
                              </TooltipTrigger>
                              <TooltipContent className="font-comic text-xs">
                                {color.name} ({color.percentage}%)
                              </TooltipContent>
                            </Tooltip>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Tags */}
                    <div className="space-y-2 p-3 bg-muted/50 rounded-lg">
                      <h4 className="font-bangers text-sm">Tags</h4>
                      
                      {/* Auto tags */}
                      {selectedFile.autoTags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {selectedFile.autoTags.map(tag => (
                            <Badge key={tag} variant="outline" className="font-comic text-xs">
                              <Sparkles className="w-2 h-2 mr-1" />
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {/* User tags */}
                      <div className="flex flex-wrap gap-1">
                        {selectedFile.userTags.map(tag => (
                          <Badge
                            key={tag}
                            variant="secondary"
                            className="font-comic text-xs cursor-pointer hover:bg-destructive"
                            onClick={() => selectedFileId && removeTagFromFile(selectedFileId, tag)}
                          >
                            {tag} <X className="w-2 h-2 ml-1" />
                          </Badge>
                        ))}
                      </div>

                      <Input
                        placeholder="Add tag..."
                        className="h-7 font-comic text-xs"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && e.currentTarget.value && selectedFileId) {
                            addTagToFile(selectedFileId, e.currentTarget.value);
                            e.currentTarget.value = '';
                          }
                        }}
                      />
                    </div>

                    {/* Duplicate Warning */}
                    {selectedFile.duplicateCheck?.isDuplicate && (
                      <div className="flex items-center gap-2 p-3 bg-yellow-500/20 rounded-lg">
                        <AlertTriangle className="w-4 h-4 text-yellow-500" />
                        <span className="font-comic text-xs">
                          This looks similar to "{selectedFile.duplicateCheck.matchingName}" 
                          ({Math.round((selectedFile.duplicateCheck.similarity || 0) * 100)}% match)
                        </span>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center">
                <p className="font-comic text-muted-foreground">Select a file to edit</p>
              </div>
            )}
          </TabsContent>

          {/* ============================================ */}
          {/* REVIEW TAB */}
          {/* ============================================ */}
          <TabsContent value="review" className="flex-1 overflow-auto m-0 p-4">
            <div className="space-y-4">
              {/* Summary */}
              <div className="grid grid-cols-4 gap-4">
                <div className="p-3 bg-muted/50 rounded-lg text-center">
                  <p className="font-bangers text-2xl text-foreground">{readyFiles.length}</p>
                  <p className="font-comic text-xs text-muted-foreground">Ready</p>
                </div>
                <div className="p-3 bg-green-500/20 rounded-lg text-center">
                  <p className="font-bangers text-2xl text-green-500">{completeFiles.length}</p>
                  <p className="font-comic text-xs text-muted-foreground">Uploaded</p>
                </div>
                <div className="p-3 bg-yellow-500/20 rounded-lg text-center">
                  <p className="font-bangers text-2xl text-yellow-500">{duplicateWarnings.length}</p>
                  <p className="font-comic text-xs text-muted-foreground">Warnings</p>
                </div>
                <div className="p-3 bg-destructive/20 rounded-lg text-center">
                  <p className="font-bangers text-2xl text-destructive">{errorFiles.length}</p>
                  <p className="font-comic text-xs text-muted-foreground">Errors</p>
                </div>
              </div>

              {/* File Grid */}
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {readyFiles.map(file => (
                  <div
                    key={file.id}
                    className="relative group rounded-lg border overflow-hidden cursor-pointer hover:border-primary"
                    onClick={() => {
                      setSelectedFileId(file.id);
                      setActiveTab('edit');
                    }}
                  >
                    <CheckerboardBackground className="aspect-square">
                      {file.processedUrl && (
                        <img
                          src={file.processedUrl}
                          alt={file.name}
                          className="w-full h-full object-contain"
                        />
                      )}
                    </CheckerboardBackground>
                    <div className="absolute inset-x-0 bottom-0 bg-black/70 p-1">
                      <p className="font-comic text-[10px] text-white truncate">{file.name}</p>
                    </div>
                    {file.duplicateCheck?.isDuplicate && (
                      <div className="absolute top-1 right-1">
                        <AlertTriangle className="w-4 h-4 text-yellow-500" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Footer */}
        <div className="p-4 border-t border-border flex items-center justify-between shrink-0">
          <div className="text-xs font-comic text-muted-foreground">
            {isProcessing && <Loader2 className="w-4 h-4 animate-spin inline mr-2" />}
            {readyFiles.length} ready to upload
            {duplicateWarnings.length > 0 && ` • ${duplicateWarnings.length} potential duplicates`}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={closeUploadModal} className="font-bangers">
              Cancel
            </Button>
            <Button
              onClick={uploadAllFiles}
              disabled={readyFiles.length === 0 || isProcessing}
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
                  Upload {readyFiles.length} Sprite{readyFiles.length !== 1 ? 's' : ''}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BatchUploadModal;
