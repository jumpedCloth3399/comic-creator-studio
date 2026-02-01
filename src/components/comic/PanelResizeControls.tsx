import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useComicStore } from '@/hooks/useComicStore';
import {
  ComicPanel,
  PanelPresetRatio,
  BackgroundScaleMode,
  PRESET_RATIO_CONFIG,
  DEFAULT_PANEL_CONSTRAINTS,
} from '@/types/comic';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  Lock,
  Unlock,
  RotateCcw,
  Maximize2,
  Image,
  Grid3X3,
} from 'lucide-react';

interface PanelResizeControlsProps {
  panel: ComicPanel;
  containerWidth?: number;  // Actual pixel width for display
  containerHeight?: number; // Actual pixel height for display
}

export const PanelResizeControls = ({
  panel,
  containerWidth = 800,
  containerHeight = 600,
}: PanelResizeControlsProps) => {
  const {
    resizePanel,
    setPanelAspectRatioLocked,
    applyPresetRatio,
    resetPanelSize,
    setPanelBackgroundScaleMode,
  } = useComicStore();

  // Local state for input fields (allows typing without immediate updates)
  const [localWidth, setLocalWidth] = useState(panel.width.toString());
  const [localHeight, setLocalHeight] = useState(panel.height.toString());

  // Sync local state when panel changes
  useEffect(() => {
    setLocalWidth(panel.width.toString());
    setLocalHeight(panel.height.toString());
  }, [panel.width, panel.height]);

  // Calculate pixel dimensions for display
  const pixelWidth = Math.round((panel.width / 100) * containerWidth);
  const pixelHeight = Math.round((panel.height / 100) * containerHeight);

  // Handle width change
  const handleWidthChange = useCallback((value: number[]) => {
    const newWidth = value[0];
    setLocalWidth(newWidth.toString());
    resizePanel(panel.id, newWidth, panel.height, panel.aspectRatioLocked);
  }, [panel.id, panel.height, panel.aspectRatioLocked, resizePanel]);

  // Handle height change
  const handleHeightChange = useCallback((value: number[]) => {
    const newHeight = value[0];
    setLocalHeight(newHeight.toString());
    resizePanel(panel.id, panel.width, newHeight, panel.aspectRatioLocked);
  }, [panel.id, panel.width, panel.aspectRatioLocked, resizePanel]);

  // Handle input field changes
  const handleWidthInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalWidth(e.target.value);
  }, []);

  const handleHeightInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalHeight(e.target.value);
  }, []);

  // Handle input field blur (commit changes)
  const handleWidthInputBlur = useCallback(() => {
    const value = Math.max(
      DEFAULT_PANEL_CONSTRAINTS.minWidth,
      Math.min(DEFAULT_PANEL_CONSTRAINTS.maxWidth, parseInt(localWidth) || 100)
    );
    setLocalWidth(value.toString());
    resizePanel(panel.id, value, panel.height, panel.aspectRatioLocked);
  }, [localWidth, panel.id, panel.height, panel.aspectRatioLocked, resizePanel]);

  const handleHeightInputBlur = useCallback(() => {
    const value = Math.max(
      DEFAULT_PANEL_CONSTRAINTS.minHeight,
      Math.min(DEFAULT_PANEL_CONSTRAINTS.maxHeight, parseInt(localHeight) || 100)
    );
    setLocalHeight(value.toString());
    resizePanel(panel.id, panel.width, value, panel.aspectRatioLocked);
  }, [localHeight, panel.id, panel.width, panel.aspectRatioLocked, resizePanel]);

  // Handle preset ratio change
  const handlePresetChange = useCallback((preset: string) => {
    applyPresetRatio(panel.id, preset as PanelPresetRatio);
  }, [panel.id, applyPresetRatio]);

  // Handle background scale mode change
  const handleBackgroundScaleChange = useCallback((mode: string) => {
    setPanelBackgroundScaleMode(panel.id, mode as BackgroundScaleMode);
  }, [panel.id, setPanelBackgroundScaleMode]);

  // Toggle aspect ratio lock
  const toggleAspectRatioLock = useCallback(() => {
    setPanelAspectRatioLocked(panel.id, !panel.aspectRatioLocked);
  }, [panel.id, panel.aspectRatioLocked, setPanelAspectRatioLocked]);

  // Reset panel size
  const handleReset = useCallback(() => {
    resetPanelSize(panel.id);
  }, [panel.id, resetPanelSize]);

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-4"
    >
      {/* Header with dimension display */}
      <div className="flex items-center justify-between">
        <h4 className="font-bangers text-base text-foreground">Panel Size</h4>
        <div className="flex items-center gap-2">
          <span className="font-comic text-xs text-muted-foreground">
            {pixelWidth}×{pixelHeight}px
          </span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                className="h-7 w-7 p-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" className="font-comic text-xs">
              Reset to default size
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Width Control */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="font-comic text-xs text-muted-foreground">Width</Label>
          <div className="flex items-center gap-1">
            <Input
              type="number"
              value={localWidth}
              onChange={handleWidthInputChange}
              onBlur={handleWidthInputBlur}
              min={DEFAULT_PANEL_CONSTRAINTS.minWidth}
              max={DEFAULT_PANEL_CONSTRAINTS.maxWidth}
              className="w-14 h-7 text-xs text-right font-comic"
            />
            <span className="font-comic text-xs text-muted-foreground">%</span>
          </div>
        </div>
        <Slider
          value={[panel.width]}
          onValueChange={handleWidthChange}
          min={DEFAULT_PANEL_CONSTRAINTS.minWidth}
          max={DEFAULT_PANEL_CONSTRAINTS.maxWidth}
          step={5}
          className="cursor-pointer"
        />
      </div>

      {/* Height Control */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="font-comic text-xs text-muted-foreground">Height</Label>
          <div className="flex items-center gap-1">
            <Input
              type="number"
              value={localHeight}
              onChange={handleHeightInputChange}
              onBlur={handleHeightInputBlur}
              min={DEFAULT_PANEL_CONSTRAINTS.minHeight}
              max={DEFAULT_PANEL_CONSTRAINTS.maxHeight}
              className="w-14 h-7 text-xs text-right font-comic"
            />
            <span className="font-comic text-xs text-muted-foreground">%</span>
          </div>
        </div>
        <Slider
          value={[panel.height]}
          onValueChange={handleHeightChange}
          min={DEFAULT_PANEL_CONSTRAINTS.minHeight}
          max={DEFAULT_PANEL_CONSTRAINTS.maxHeight}
          step={5}
          className="cursor-pointer"
        />
      </div>

      {/* Aspect Ratio Lock */}
      <div className="flex items-center justify-between pt-1">
        <Label className="font-comic text-xs text-muted-foreground">Lock Aspect Ratio</Label>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={panel.aspectRatioLocked ? 'default' : 'outline'}
              size="sm"
              onClick={toggleAspectRatioLock}
              className="h-7 gap-1.5"
            >
              {panel.aspectRatioLocked ? (
                <>
                  <Lock className="w-3 h-3" />
                  <span className="text-xs">Locked</span>
                </>
              ) : (
                <>
                  <Unlock className="w-3 h-3" />
                  <span className="text-xs">Unlocked</span>
                </>
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="font-comic text-xs">
            {panel.aspectRatioLocked 
              ? 'Width and height change together' 
              : 'Width and height change independently'}
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Preset Ratios */}
      <div className="space-y-2">
        <Label className="font-comic text-xs text-muted-foreground">Preset Ratio</Label>
        <Select value={panel.presetRatio} onValueChange={handlePresetChange}>
          <SelectTrigger className="h-9 font-comic text-sm">
            <SelectValue placeholder="Select ratio" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PRESET_RATIO_CONFIG).map(([key, config]) => (
              <SelectItem key={key} value={key} className="font-comic text-sm">
                <div className="flex items-center gap-2">
                  <span>{config.icon}</span>
                  <span>{config.label}</span>
                  <span className="text-muted-foreground text-xs">({config.description})</span>
                </div>
              </SelectItem>
            ))}
            <SelectItem value="custom" className="font-comic text-sm">
              <div className="flex items-center gap-2">
                <span>✏️</span>
                <span>Custom</span>
                <span className="text-muted-foreground text-xs">(User-defined)</span>
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Quick Presets Buttons */}
      <div className="grid grid-cols-3 gap-1.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={panel.presetRatio === 'square' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handlePresetChange('square')}
              className="h-8 text-xs font-comic"
            >
              ⬜ 1:1
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="font-comic text-xs">
            Square panel
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={panel.presetRatio === 'widescreen' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handlePresetChange('widescreen')}
              className="h-8 text-xs font-comic"
            >
              📺 16:9
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="font-comic text-xs">
            Widescreen panel
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={panel.presetRatio === 'portrait' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handlePresetChange('portrait')}
              className="h-8 text-xs font-comic"
            >
              📱 3:4
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="font-comic text-xs">
            Portrait panel
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Background Scale Mode (only if panel has a background) */}
      {panel.backgroundId && (
        <div className="space-y-2 pt-2 border-t border-border">
          <Label className="font-comic text-xs text-muted-foreground flex items-center gap-1.5">
            <Image className="w-3 h-3" />
            Background Fit
          </Label>
          <Select value={panel.backgroundScaleMode} onValueChange={handleBackgroundScaleChange}>
            <SelectTrigger className="h-8 font-comic text-sm">
              <SelectValue placeholder="Select fit mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cover" className="font-comic text-sm">
                Cover (fill, may crop)
              </SelectItem>
              <SelectItem value="contain" className="font-comic text-sm">
                Contain (fit, may letterbox)
              </SelectItem>
              <SelectItem value="stretch" className="font-comic text-sm">
                Stretch (fill, may distort)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Current Ratio Display */}
      <div className="pt-2 border-t border-border">
        <div className="flex items-center justify-between">
          <span className="font-comic text-xs text-muted-foreground">Current Ratio</span>
          <span className="font-comic text-xs font-medium">
            {panel.width}:{panel.height} 
            <span className="text-muted-foreground ml-1">
              ({(panel.width / panel.height).toFixed(2)})
            </span>
          </span>
        </div>
      </div>
    </motion.div>
  );
};

export default PanelResizeControls;
