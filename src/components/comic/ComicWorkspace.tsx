import { useRef, useState, useEffect } from 'react';
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent } from '@dnd-kit/core';
import { motion, AnimatePresence } from 'framer-motion';
import { AssetSidebar } from './AssetSidebar';
import { ControlSidebar } from './ControlSidebar';
import { ComicPanelComponent } from './ComicPanelComponent';
import { DraggableAsset } from './DraggableAsset';
import { useComicStore } from '@/hooks/useComicStore';
import { Asset, getAssetById } from '@/types/comic';
import { X } from 'lucide-react';

export const ComicWorkspace = () => {
  const comicRef = useRef<HTMLDivElement>(null);
  const [activeAsset, setActiveAsset] = useState<Asset | null>(null);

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
  } = useComicStore();

  const currentSelectedElement = getSelectedElement();

  const handleDragStart = (event: DragStartEvent) => {
    const asset = getAssetById(event.active.id as string);
    if (asset) {
      setActiveAsset(asset);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveAsset(null);
    
    const { active, over } = event;
    if (!over) return;

    const asset = getAssetById(active.id as string);
    if (!asset) return;

    const panelId = over.id as string;
    
    // Calculate drop position relative to panel
    const panelElement = document.getElementById(panelId) || document.querySelector(`[data-panel-id="${panelId}"]`);
    if (panelElement && event.activatorEvent instanceof MouseEvent) {
      const rect = panelElement.getBoundingClientRect();
      const x = ((event.activatorEvent.clientX - rect.left) / rect.width) * 100;
      const y = ((event.activatorEvent.clientY - rect.top) / rect.height) * 100;
      
      addElementToPanel(panelId, asset, Math.max(0, Math.min(80, x - 10)), Math.max(0, Math.min(80, y - 10)));
    } else {
      // Default center position
      addElementToPanel(panelId, asset, 30, 30);
    }

    setActivePanelId(panelId);
  };

  // Handle escape key to exit presentation mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && viewMode === 'presentation') {
        setViewMode('edit');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, setViewMode]);

  // Presentation mode
  if (viewMode === 'presentation') {
    return (
      <div className="fixed inset-0 bg-background z-50 flex items-center justify-center p-8">
        <button
          onClick={() => setViewMode('edit')}
          className="absolute top-4 right-4 p-3 bg-card border-3 border-comic-border rounded-full hover:bg-muted transition-colors z-50"
        >
          <X className="w-6 h-6" />
        </button>
        <div 
          ref={comicRef}
          className="w-full max-w-6xl grid gap-4"
          style={{ 
            gridTemplateColumns: `repeat(${Math.min(panels.length, 3)}, 1fr)`,
          }}
        >
          {panels.map((panel, index) => (
            <ComicPanelComponent
              key={panel.id}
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
            />
          ))}
        </div>
      </div>
    );
  }

  const isPreview = viewMode === 'preview';

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex h-screen overflow-hidden bg-background">
        {/* Left Sidebar - Assets */}
        <AnimatePresence>
          {!isPreview && (
            <motion.div
              initial={{ x: -264 }}
              animate={{ x: 0 }}
              exit={{ x: -264 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              <AssetSidebar />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Canvas Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <header className="h-16 bg-card border-b-4 border-comic-border flex items-center justify-center px-6 shrink-0">
            <motion.h1 
              className="font-bangers text-4xl tracking-wider"
              initial={{ y: -50 }}
              animate={{ y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            >
              <span className="text-primary">Comic</span>
              <span className="text-secondary">Craft</span>
            </motion.h1>
          </header>

          {/* Canvas */}
          <div className="flex-1 overflow-auto p-6 halftone-bg">
            <div 
              ref={comicRef}
              className="max-w-5xl mx-auto grid gap-6"
              style={{ 
                gridTemplateColumns: `repeat(${Math.min(panels.length, 3)}, 1fr)`,
              }}
            >
              {panels.map((panel, index) => (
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
                  isPreview={isPreview}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Sidebar - Controls */}
        <AnimatePresence>
          {!isPreview && (
            <motion.div
              initial={{ x: 264 }}
              animate={{ x: 0 }}
              exit={{ x: 264 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              <ControlSidebar
                selectedElement={currentSelectedElement}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                onAnimationChange={(animation) => {
                  if (selectedElement) {
                    setElementAnimation(selectedElement.panelId, selectedElement.elementId, animation);
                  }
                }}
                onTextChange={(text) => {
                  if (selectedElement) {
                    setElementText(selectedElement.panelId, selectedElement.elementId, text);
                  }
                }}
                onDelete={() => {
                  if (selectedElement) {
                    deleteElement(selectedElement.panelId, selectedElement.elementId);
                  }
                }}
                onDuplicate={() => {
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
                onAddPanel={addPanel}
                comicRef={comicRef as React.RefObject<HTMLDivElement>}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Preview mode back button */}
        {isPreview && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={() => setViewMode('edit')}
            className="fixed bottom-6 right-6 control-btn-primary text-xl px-6 py-3 shadow-xl"
          >
            Back to Edit
          </motion.button>
        )}
      </div>

      {/* Drag Overlay */}
      <DragOverlay>
        {activeAsset && (
          <div className="opacity-80 scale-110">
            <DraggableAsset asset={activeAsset} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
};
