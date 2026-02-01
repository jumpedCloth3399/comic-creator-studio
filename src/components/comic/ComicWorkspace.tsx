import { useRef, useState, useEffect, useCallback } from 'react';
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent } from '@dnd-kit/core';
import { motion, AnimatePresence } from 'framer-motion';
import { AssetSidebar } from './AssetSidebar';
import { ComicPanelComponent } from './ComicPanelComponent';
import { SinglePanelView } from './SinglePanelView';
import { DraggableAsset } from './DraggableAsset';
import { CustomAssetUploadModal } from './CustomAssetUploadModal';
import { 
  WorkspaceLayout, 
  NavigationHeader, 
  ContextSidebar, 
  StatusBar 
} from '@/components/layout';
import { MigrationDialog } from '@/components/migration';
import { OnboardingTour } from '@/components/onboarding';
import { useComicStore } from '@/hooks/useComicStore';
import { useGlobalShortcuts, useDesktopDrop, useDragIndicator } from '@/hooks/useKeyboardShortcuts';
import { Asset, getAssetByIdFromAll, AnimationType } from '@/types/comic';
import { X, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { toPng } from 'html-to-image';

export const ComicWorkspace = () => {
  const comicRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [activeAsset, setActiveAsset] = useState<Asset | null>(null);
  const [zoom, setZoom] = useState(100);
  const [showMigrationDialog, setShowMigrationDialog] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const {
    panels,
    viewMode,
    setViewMode,
    selectedElement,
    setSelectedElement,
    activePanelId,
    setActivePanelId,
    addElementToPanel,
    updateElement,
    deleteElement,
    clearPanel,
    duplicateElement,
    bringForward,
    sendBackward,
    setElementAnimation,
    setElementText,
    getSelectedElement,
    addPanel,
    customSprites,
    openUploadModal,
    // Focus mode
    focusMode,
    setFocusMode,
    enterFocusMode,
    exitFocusMode,
    navigateToPanel,
    // Panel resizing and positioning
    resizePanel,
    repositionPanel,
    // Multi-page
    navigatePage,
    currentPage,
  } = useComicStore();

  // Layout mode: 'flow' = flex wrap layout, 'free' = absolute positioning
  const [layoutMode, setLayoutMode] = useState<'flow' | 'free'>('free');

  const currentSelectedElement = getSelectedElement();
  const isDesktopDragging = useDragIndicator();

  // Handle files dropped from desktop
  const handleDesktopFileDrop = useCallback(async (files: FileList) => {
    if (files.length === 0) return;
    openUploadModal();
    toast.info(`${files.length} file(s) ready to upload`);
  }, [openUploadModal]);

  // Enable desktop drag and drop
  useDesktopDrop(handleDesktopFileDrop, {
    accept: ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'],
    enabled: viewMode === 'edit',
  });

  // Global keyboard shortcuts
  useGlobalShortcuts({
    openUpload: openUploadModal,
    delete: selectedElement ? () => deleteElement(selectedElement.panelId, selectedElement.elementId) : undefined,
    duplicate: selectedElement ? () => duplicateElement(selectedElement.panelId, selectedElement.elementId) : undefined,
    deselect: () => setSelectedElement(null),
    preview: () => setViewMode(viewMode === 'preview' ? 'edit' : 'preview'),
  });

  // Export handler
  const handleExport = useCallback(async () => {
    if (comicRef.current) {
      try {
        const dataUrl = await toPng(comicRef.current, { 
          quality: 1,
          backgroundColor: '#faf6f1',
        });
        const link = document.createElement('a');
        link.download = 'comic-craft-export.png';
        link.href = dataUrl;
        link.click();
        toast.success('Comic exported successfully!');
      } catch (error) {
        console.error('Failed to export:', error);
        toast.error('Failed to export comic');
      }
    }
  }, []);

  const handleDragStart = (event: DragStartEvent) => {
    const asset = getAssetByIdFromAll(event.active.id as string, customSprites);
    if (asset) {
      setActiveAsset(asset);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveAsset(null);
    
    const { active, over } = event;
    if (!over) return;

    const asset = getAssetByIdFromAll(active.id as string, customSprites);
    if (!asset) return;

    const panelId = over.id as string;
    
    const panelElement = document.getElementById(panelId) || document.querySelector(`[data-panel-id="${panelId}"]`);
    if (panelElement && event.activatorEvent instanceof MouseEvent) {
      const rect = panelElement.getBoundingClientRect();
      const x = ((event.activatorEvent.clientX - rect.left) / rect.width) * 100;
      const y = ((event.activatorEvent.clientY - rect.top) / rect.height) * 100;
      
      addElementToPanel(panelId, asset, Math.max(0, Math.min(80, x - 10)), Math.max(0, Math.min(80, y - 10)));
    } else {
      addElementToPanel(panelId, asset, 30, 30);
    }

    setActivePanelId(panelId);
  };

  // Keyboard shortcuts for focus mode, presentation mode, and page navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      // Escape - Exit presentation mode or focus mode
      if (e.key === 'Escape') {
        if (viewMode === 'presentation') {
          setViewMode('edit');
        } else if (focusMode === 'single') {
          exitFocusMode();
        } else if (selectedElement) {
          setSelectedElement(null);
        }
        return;
      }

      // F - Toggle focus mode (only in edit mode)
      if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey) {
        if (viewMode === 'edit' && panels.length > 0) {
          if (focusMode === 'single') {
            exitFocusMode();
          } else {
            const panelId = activePanelId || panels[0]?.id;
            if (panelId) {
              enterFocusMode(panelId);
            }
          }
        }
        return;
      }

      // Ctrl+Arrow keys - Navigate pages
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          navigatePage('prev');
          return;
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          navigatePage('next');
          return;
        }
      }

      // Arrow keys - Navigate panels in focus mode
      if (focusMode === 'single' && viewMode === 'edit') {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          navigateToPanel('prev');
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          navigateToPanel('next');
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, setViewMode, focusMode, exitFocusMode, enterFocusMode, navigateToPanel, navigatePage, panels, activePanelId, selectedElement, setSelectedElement]);

  // Presentation mode - fullscreen view
  if (viewMode === 'presentation') {
    return (
      <div className="fixed inset-0 bg-background z-50 flex items-center justify-center p-8">
        <button
          onClick={() => setViewMode('edit')}
          className="absolute top-4 right-4 p-3 bg-card border-2 border-border rounded-full hover:bg-muted transition-colors z-50"
        >
          <X className="w-6 h-6" />
        </button>
        <div 
          ref={comicRef}
          className="w-full max-w-6xl flex flex-wrap gap-4 items-start justify-center"
        >
          {panels.map((panel, index) => (
            <div
              key={panel.id}
              className="flex-shrink-0"
              style={{
                width: `calc(${panel.width}% - 1rem)`,
                minWidth: '200px',
                maxWidth: '100%',
              }}
            >
              <ComicPanelComponent
                panel={panel}
                panelIndex={index}
                isActive={false}
                selectedElementId={null}
                onSelectPanel={() => {}}
                onSelectElement={() => {}}
                onUpdateElement={() => {}}
                onDeleteElement={() => {}}
                onClearPanel={() => {}}
                isPreview={true}
                showResizeHandles={false}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const isPreview = viewMode === 'preview';

  // Render canvas content
  const renderCanvas = () => {
    if (focusMode === 'single' && viewMode === 'edit') {
      return (
        <SinglePanelView 
          key="single-panel-view"
          comicRef={comicRef as React.RefObject<HTMLDivElement>}
        />
      );
    }

    const useAbsolutePosition = layoutMode === 'free';
    const isPageSelected = !activePanelId && !selectedElement;

    const transitionType = currentPage?.transition || 'none';
    const variants = {
      fade: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } },
      slide: { initial: { x: '100%' }, animate: { x: 0 }, exit: { x: '-100%' } },
      swipe: { initial: { x: '100%', rotateY: 90 }, animate: { x: 0, rotateY: 0 }, exit: { x: '-100%', rotateY: -90 } },
      none: { initial: { opacity: 1 }, animate: { opacity: 1 }, exit: { opacity: 1 } },
    };
    const currentVariant = variants[transitionType as keyof typeof variants] || variants.none;

    return (
      <motion.div
        ref={workspaceRef}
        key={currentPage?.id || 'empty'}
        className="flex-1 overflow-auto p-6 halftone-bg"
        initial="initial"
        animate="animate"
        exit="exit"
        variants={currentVariant}
        transition={{ duration: (currentPage?.transitionDuration ?? 300) / 1000 }}
        style={{ 
          transform: `scale(${zoom / 100})`,
          transformOrigin: 'top center',
        }}
        onClick={() => {
          setSelectedElement(null);
          setActivePanelId(null);
        }}
      >
        <div 
          ref={comicRef}
          className={`${useAbsolutePosition 
            ? "max-w-5xl mx-auto relative min-h-[600px] border-2 border-dashed border-muted-foreground/20 rounded-lg"
            : "max-w-5xl mx-auto flex flex-wrap gap-6 items-start justify-center"
          } ${isPageSelected ? 'ring-4 ring-green-500 ring-offset-4' : ''}`}
          style={{
            ...(useAbsolutePosition ? { aspectRatio: '16/10' } : {}),
            backgroundColor: currentPage?.backgroundColor || '#ffffff',
          }}
        >
          {/* Layout mode toggle */}
          {!isPreview && (
            <div className="absolute -top-12 right-0 flex items-center gap-2 z-10">
              <span className="text-xs font-comic text-muted-foreground">Layout:</span>
              <button
                onClick={() => setLayoutMode('flow')}
                className={`px-2 py-1 text-xs font-comic rounded ${
                  layoutMode === 'flow' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                Auto Flow
              </button>
              <button
                onClick={() => setLayoutMode('free')}
                className={`px-2 py-1 text-xs font-comic rounded ${
                  layoutMode === 'free' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                Free Position
              </button>
            </div>
          )}

          {panels.map((panel, index) => (
            useAbsolutePosition ? (
              <ComicPanelComponent
                key={panel.id}
                panel={panel}
                panelIndex={index}
                isActive={activePanelId === panel.id}
                selectedElementId={selectedElement?.panelId === panel.id ? selectedElement.elementId : null}
                onSelectPanel={() => {
                  setActivePanelId(panel.id);
                  setSelectedElement(null);
                }}
                onSelectElement={(elementId) => {
                  setActivePanelId(panel.id);
                  setSelectedElement({ panelId: panel.id, elementId });
                }}
                onUpdateElement={(elementId, updates) => updateElement(panel.id, elementId, updates)}
                onDeleteElement={(elementId) => deleteElement(panel.id, elementId)}
                onClearPanel={() => clearPanel(panel.id)}
                onResize={(width, height) => resizePanel(panel.id, width, height)}
                onPositionChange={(x, y) => repositionPanel(panel.id, x, y)}
                isPreview={isPreview}
                onDoubleClick={() => enterFocusMode(panel.id)}
                showResizeHandles={!isPreview}
                workspaceRef={workspaceRef}
                useAbsolutePosition={true}
              />
            ) : (
              <div 
                key={panel.id}
                className="flex-shrink-0"
                style={{
                  width: `calc(${panel.width}% - 1.5rem)`,
                  minWidth: '200px',
                  maxWidth: '100%',
                }}
              >
                <ComicPanelComponent
                  panel={panel}
                  panelIndex={index}
                  isActive={activePanelId === panel.id}
                  selectedElementId={selectedElement?.panelId === panel.id ? selectedElement.elementId : null}
                  onSelectPanel={() => {
                    setActivePanelId(panel.id);
                    setSelectedElement(null);
                  }}
                  onSelectElement={(elementId) => {
                    setActivePanelId(panel.id);
                    setSelectedElement({ panelId: panel.id, elementId });
                  }}
                  onUpdateElement={(elementId, updates) => updateElement(panel.id, elementId, updates)}
                  onDeleteElement={(elementId) => deleteElement(panel.id, elementId)}
                  onClearPanel={() => clearPanel(panel.id)}
                  onResize={(width, height) => resizePanel(panel.id, width, height)}
                  isPreview={isPreview}
                  onDoubleClick={() => enterFocusMode(panel.id)}
                  showResizeHandles={!isPreview}
                  workspaceRef={workspaceRef}
                  useAbsolutePosition={false}
                />
              </div>
            )
          ))}
        </div>
      </motion.div>
    );
  };

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <WorkspaceLayout
        header={
          <NavigationHeader onExport={handleExport} />
        }
        leftSidebar={
          <AssetSidebar />
        }
        rightSidebar={
          <ContextSidebar
            onAddPanel={addPanel}
            onDeleteElement={() => {
              if (selectedElement) {
                deleteElement(selectedElement.panelId, selectedElement.elementId);
              }
            }}
            onDuplicateElement={() => {
              if (selectedElement) {
                duplicateElement(selectedElement.panelId, selectedElement.elementId);
              }
            }}
            onBringForward={() => {
              if (selectedElement) {
                bringForward(selectedElement.panelId, selectedElement.elementId);
              }
            }}
            onSendBackward={() => {
              if (selectedElement) {
                sendBackward(selectedElement.panelId, selectedElement.elementId);
              }
            }}
            onAnimationChange={(animation: AnimationType) => {
              if (selectedElement) {
                setElementAnimation(selectedElement.panelId, selectedElement.elementId, animation);
              }
            }}
            onTextChange={(text: string) => {
              if (selectedElement) {
                setElementText(selectedElement.panelId, selectedElement.elementId, text);
              }
            }}
          />
        }
        statusBar={
          <StatusBar 
            zoom={zoom} 
            onZoomChange={setZoom} 
          />
        }
        leftSidebarOpen={!isPreview}
        rightSidebarOpen={!isPreview}
      >
        {/* Main Canvas Area */}
        <div className="h-full flex flex-col overflow-hidden">
          <AnimatePresence mode="wait">
            {renderCanvas()}
          </AnimatePresence>
        </div>

        {/* Preview mode back button */}
        {isPreview && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={() => setViewMode('edit')}
            className="fixed bottom-6 right-6 bg-primary text-primary-foreground font-bangers text-xl px-6 py-3 rounded-lg shadow-xl hover:bg-primary/90 transition-colors"
          >
            Back to Edit
          </motion.button>
        )}
      </WorkspaceLayout>

      {/* Drag Overlay */}
      <DragOverlay>
        {activeAsset && (
          <div className="opacity-80 scale-110">
            <DraggableAsset asset={activeAsset} />
          </div>
        )}
      </DragOverlay>

      {/* Batch Upload Modal */}
      <CustomAssetUploadModal />

      {/* Migration Dialog */}
      <MigrationDialog 
        open={showMigrationDialog}
        onOpenChange={setShowMigrationDialog}
      />

      {/* Onboarding Tour */}
      <OnboardingTour />

      {/* Desktop Drag Indicator */}
      <AnimatePresence>
        {isDesktopDragging && viewMode === 'edit' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-primary/20 backdrop-blur-sm flex items-center justify-center pointer-events-none"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className="bg-card border-4 border-dashed border-primary rounded-xl p-12 text-center"
            >
              <Upload className="w-16 h-16 mx-auto text-primary mb-4" />
              <h2 className="font-bangers text-2xl text-foreground">Drop images to upload</h2>
              <p className="font-comic text-muted-foreground mt-2">
                PNG, JPG, SVG, or WEBP files
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </DndContext>
  );
};
