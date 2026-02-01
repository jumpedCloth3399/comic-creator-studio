import { useState, useCallback } from 'react';
import { useComicStore } from '@/hooks/useComicStore';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Info,
  Keyboard,
  HelpCircle,
  Layers,
  FileText,
  Sparkles,
} from 'lucide-react';

interface StatusBarProps {
  zoom?: number;
  onZoomChange?: (zoom: number) => void;
}

export const StatusBar = ({ 
  zoom = 100, 
  onZoomChange 
}: StatusBarProps) => {
  const {
    currentPage,
    activePanelId,
    selectedElement,
    panels,
    getSelectedElement,
    focusMode,
  } = useComicStore();

  const selectedElementData = getSelectedElement();
  const activePanel = activePanelId 
    ? panels.find(p => p.id === activePanelId) 
    : undefined;

  // Zoom controls
  const handleZoomIn = useCallback(() => {
    onZoomChange?.(Math.min(200, zoom + 25));
  }, [zoom, onZoomChange]);

  const handleZoomOut = useCallback(() => {
    onZoomChange?.(Math.max(25, zoom - 25));
  }, [zoom, onZoomChange]);

  const handleZoomFit = useCallback(() => {
    onZoomChange?.(100);
  }, [onZoomChange]);

  // Build selection info text
  const getSelectionInfo = () => {
    if (selectedElementData) {
      return {
        icon: Sparkles,
        text: `${selectedElementData.asset.name} (${selectedElementData.asset.category})`,
        color: 'text-purple-500',
      };
    }
    if (activePanel) {
      const panelIndex = panels.findIndex(p => p.id === activePanelId);
      return {
        icon: Layers,
        text: `Panel ${panelIndex + 1} selected`,
        color: 'text-blue-500',
      };
    }
    return {
      icon: FileText,
      text: currentPage ? `Page: ${currentPage.title || `Page ${currentPage.pageNumber}`}` : 'No page',
      color: 'text-muted-foreground',
    };
  };

  const selectionInfo = getSelectionInfo();

  // Keyboard shortcuts list
  const shortcuts = [
    { keys: 'F', description: 'Toggle Focus Mode' },
    { keys: 'Delete', description: 'Delete selected element' },
    { keys: 'Ctrl+D', description: 'Duplicate selected' },
    { keys: 'Ctrl+Z', description: 'Undo' },
    { keys: 'Ctrl+Shift+Z', description: 'Redo' },
    { keys: '←/→', description: 'Navigate panels (Focus Mode)' },
    { keys: 'Ctrl+←/→', description: 'Navigate pages' },
    { keys: 'Escape', description: 'Deselect / Exit mode' },
    { keys: 'Ctrl+U', description: 'Upload sprite' },
  ];

  return (
    <div className="h-full flex items-center justify-between text-xs">
      {/* Left Section - Selection Info */}
      <div className="flex items-center gap-4">
        {/* Current selection indicator */}
        <div className={`flex items-center gap-1.5 ${selectionInfo.color}`}>
          <selectionInfo.icon className="w-3.5 h-3.5" />
          <span className="font-comic">{selectionInfo.text}</span>
        </div>

        {/* Divider */}
        <div className="h-4 w-px bg-border" />

        {/* Mode indicator */}
        {focusMode === 'single' && (
          <div className="flex items-center gap-1.5 text-primary">
            <span className="font-comic">Focus Mode</span>
          </div>
        )}

        {/* Panel count */}
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Layers className="w-3.5 h-3.5" />
          <span className="font-comic">{panels.length} panels</span>
        </div>
      </div>

      {/* Center Section - Tips */}
      <div className="flex items-center">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="h-6 px-2 gap-1">
              <Info className="w-3 h-3" />
              <span className="font-comic text-xs text-muted-foreground">
                {selectedElementData 
                  ? 'Drag to move, handles to resize'
                  : 'Click a panel to select, double-click for focus mode'}
              </span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="center" className="w-64">
            <div className="space-y-2">
              <h4 className="font-bangers text-sm">Quick Tips</h4>
              <ul className="space-y-1 text-xs font-comic text-muted-foreground">
                <li>• Drag assets from the left sidebar to panels</li>
                <li>• Double-click a panel to enter Focus Mode</li>
                <li>• Use right sidebar for context-specific controls</li>
                <li>• Press F to toggle Focus Mode</li>
              </ul>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Right Section - Zoom & Help */}
      <div className="flex items-center gap-2">
        {/* Keyboard Shortcuts */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="h-6 px-2">
              <Keyboard className="w-3.5 h-3.5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72">
            <div className="space-y-3">
              <h4 className="font-bangers text-sm">Keyboard Shortcuts</h4>
              <div className="space-y-1">
                {shortcuts.map((shortcut, index) => (
                  <div key={index} className="flex items-center justify-between text-xs">
                    <span className="font-comic text-muted-foreground">{shortcut.description}</span>
                    <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-mono">
                      {shortcut.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {/* Divider */}
        <div className="h-4 w-px bg-border" />

        {/* Zoom Controls */}
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleZoomOut}
                disabled={zoom <= 25}
                className="h-6 w-6 p-0"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent className="font-comic text-xs">
              Zoom Out
            </TooltipContent>
          </Tooltip>

          <Popover>
            <PopoverTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-6 px-2 min-w-[50px]"
              >
                <span className="font-comic text-xs">{zoom}%</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-48 p-3">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-comic text-xs">Zoom</span>
                  <span className="font-comic text-xs text-muted-foreground">{zoom}%</span>
                </div>
                <Slider
                  value={[zoom]}
                  onValueChange={(value) => onZoomChange?.(value[0])}
                  min={25}
                  max={200}
                  step={25}
                />
                <div className="flex gap-1">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => onZoomChange?.(50)}
                    className="flex-1 h-6 text-xs"
                  >
                    50%
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => onZoomChange?.(100)}
                    className="flex-1 h-6 text-xs"
                  >
                    100%
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => onZoomChange?.(150)}
                    className="flex-1 h-6 text-xs"
                  >
                    150%
                  </Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleZoomIn}
                disabled={zoom >= 200}
                className="h-6 w-6 p-0"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent className="font-comic text-xs">
              Zoom In
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleZoomFit}
                className="h-6 w-6 p-0"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent className="font-comic text-xs">
              Fit to Screen
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Help */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
              <HelpCircle className="w-3.5 h-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent className="font-comic text-xs">
            Help
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
};

export default StatusBar;
