import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useComicStore } from '@/hooks/useComicStore';
import { ViewMode, PageLayoutType, PAGE_LAYOUT_TEMPLATES } from '@/types/comic';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Edit3,
  Eye,
  Focus,
  Maximize,
  ChevronDown,
  Plus,
  Copy,
  Trash2,
  FileText,
  Download,
  Settings,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Grid3X3,
} from 'lucide-react';

interface NavigationHeaderProps {
  onExport?: () => void;
}

export const NavigationHeader = ({ onExport }: NavigationHeaderProps) => {
  const {
    comic,
    currentPageId,
    currentPage,
    viewMode,
    setViewMode,
    focusMode,
    setFocusMode,
    goToPage,
    addPage,
    deletePage,
    duplicatePageAction,
    navigatePage,
    getTotalPages,
    getCurrentPageNumber,
  } = useComicStore();

  const totalPages = getTotalPages();
  const currentPageNum = getCurrentPageNumber();

  // View mode options with icons and descriptions
  const viewModes = [
    { 
      value: 'edit' as ViewMode, 
      label: 'Edit', 
      icon: Edit3, 
      description: 'Full editing controls',
      shortcut: 'E'
    },
    { 
      value: 'preview' as ViewMode, 
      label: 'Preview', 
      icon: Eye, 
      description: 'Clean preview',
      shortcut: 'P'
    },
    { 
      value: 'presentation' as ViewMode, 
      label: 'Present', 
      icon: Maximize, 
      description: 'Fullscreen presentation',
      shortcut: 'F11'
    },
  ];

  const getCurrentViewMode = () => {
    if (viewMode === 'edit' && focusMode === 'single') {
      return { label: 'Focus', icon: Focus };
    }
    return viewModes.find(m => m.value === viewMode) || viewModes[0];
  };

  const currentViewModeInfo = getCurrentViewMode();

  // Handle view mode change
  const handleViewModeChange = useCallback((mode: ViewMode) => {
    if (mode === 'edit') {
      setFocusMode('multi');
    }
    setViewMode(mode);
  }, [setViewMode, setFocusMode]);

  // Toggle focus mode
  const toggleFocusMode = useCallback(() => {
    if (viewMode === 'edit') {
      setFocusMode(focusMode === 'single' ? 'multi' : 'single');
    }
  }, [viewMode, focusMode, setFocusMode]);

  // Add new page with layout selection
  const handleAddPage = useCallback((layoutType?: PageLayoutType) => {
    const layout = layoutType 
      ? { type: layoutType, ...PAGE_LAYOUT_TEMPLATES[layoutType as keyof typeof PAGE_LAYOUT_TEMPLATES] }
      : undefined;
    addPage(layout, currentPageId);
  }, [addPage, currentPageId]);

  return (
    <div className="h-full flex items-center justify-between px-4">
      {/* Left Section - Logo & Title */}
      <div className="flex items-center gap-4">
        {/* Logo */}
        <motion.div 
          className="flex items-center gap-2"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <span className="font-bangers text-2xl">
            <span className="text-primary">Comic</span>
            <span className="text-secondary">Craft</span>
          </span>
        </motion.div>

        {/* Divider */}
        <div className="h-6 w-px bg-border" />

        {/* Comic Title */}
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-muted-foreground" />
          <span className="font-comic text-sm text-foreground truncate max-w-[150px]">
            {comic.metadata.title}
          </span>
        </div>
      </div>

      {/* Center Section - Page Navigation */}
      <div className="flex items-center gap-2">
        {/* Previous Page */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigatePage('prev')}
              disabled={currentPageNum <= 1}
              className="h-8 w-8 p-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent className="font-comic text-xs">
            Previous Page (Ctrl+←)
          </TooltipContent>
        </Tooltip>

        {/* Pages Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 gap-2 min-w-[140px]">
              <LayoutGrid className="w-4 h-4" />
              <span className="font-comic text-sm">
                Page {currentPageNum} of {totalPages}
              </span>
              <ChevronDown className="w-3 h-3 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="center" className="w-64">
            <DropdownMenuLabel className="font-bangers">Pages</DropdownMenuLabel>
            <DropdownMenuSeparator />
            
            {/* Page List */}
            <div className="max-h-64 overflow-y-auto">
              {comic.pages.map((page) => (
                <DropdownMenuItem
                  key={page.id}
                  onClick={() => goToPage(page.id)}
                  className={`flex items-center gap-3 cursor-pointer ${
                    page.id === currentPageId ? 'bg-accent' : ''
                  }`}
                >
                  <div className="w-8 h-8 bg-muted rounded border border-border flex items-center justify-center shrink-0">
                    <span className="font-bangers text-xs">{page.pageNumber}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-comic text-sm truncate">
                      {page.title || `Page ${page.pageNumber}`}
                    </div>
                    <div className="flex items-center gap-1">
                      <Badge variant="outline" className="text-[10px] px-1 py-0">
                        {page.panels.length} panels
                      </Badge>
                      {page.status === 'complete' && (
                        <Badge variant="default" className="text-[10px] px-1 py-0 bg-green-500">
                          ✓
                        </Badge>
                      )}
                    </div>
                  </div>
                </DropdownMenuItem>
              ))}
            </div>

            <DropdownMenuSeparator />

            {/* Add Page Options */}
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Plus className="w-4 h-4 mr-2" />
                Add New Page
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuLabel className="font-bangers text-xs">Layout</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {Object.entries(PAGE_LAYOUT_TEMPLATES).map(([key, template]) => (
                  <DropdownMenuItem
                    key={key}
                    onClick={() => handleAddPage(key as PageLayoutType)}
                  >
                    <Grid3X3 className="w-4 h-4 mr-2" />
                    <div className="flex flex-col">
                      <span className="font-comic text-sm">{template.label}</span>
                      <span className="text-xs text-muted-foreground">{template.description}</span>
                    </div>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>

            {/* Current Page Actions */}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => duplicatePageAction(currentPageId)}>
              <Copy className="w-4 h-4 mr-2" />
              Duplicate Page
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => deletePage(currentPageId)}
              disabled={totalPages <= 1}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete Page
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Next Page */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigatePage('next')}
              disabled={currentPageNum >= totalPages}
              className="h-8 w-8 p-0"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent className="font-comic text-xs">
            Next Page (Ctrl+→)
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Right Section - View Mode & Actions */}
      <div className="flex items-center gap-2">
        {/* View Mode Selector */}
        <div className="flex items-center bg-muted rounded-lg p-1">
          {viewModes.map((mode) => (
            <Tooltip key={mode.value}>
              <TooltipTrigger asChild>
                <Button
                  variant={viewMode === mode.value && focusMode !== 'single' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => handleViewModeChange(mode.value)}
                  className="h-7 px-2"
                >
                  <mode.icon className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="font-comic text-xs">
                <p>{mode.label}</p>
                <p className="text-muted-foreground">{mode.description}</p>
              </TooltipContent>
            </Tooltip>
          ))}
          
          {/* Focus Mode Toggle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={focusMode === 'single' ? 'default' : 'ghost'}
                size="sm"
                onClick={toggleFocusMode}
                disabled={viewMode !== 'edit'}
                className="h-7 px-2"
              >
                <Focus className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent className="font-comic text-xs">
              <p>Focus Mode</p>
              <p className="text-muted-foreground">Single panel editing (F)</p>
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Divider */}
        <div className="h-6 w-px bg-border" />

        {/* Export Button */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="default" size="sm" className="h-8 gap-2">
              <Download className="w-4 h-4" />
              <span className="font-comic text-sm">Export</span>
              <ChevronDown className="w-3 h-3 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onExport}>
              <Download className="w-4 h-4 mr-2" />
              Export Current Page (PNG)
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Download className="w-4 h-4 mr-2" />
              Export All Pages (ZIP)
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <FileText className="w-4 h-4 mr-2" />
              Export as PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Settings */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Settings className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent className="font-comic text-xs">
            Settings
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
};

export default NavigationHeader;
