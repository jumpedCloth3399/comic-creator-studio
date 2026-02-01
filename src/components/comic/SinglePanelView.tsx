import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useComicStore } from '@/hooks/useComicStore';
import { ComicPanelComponent } from './ComicPanelComponent';
import { PanelNavigation } from './PanelNavigation';

interface SinglePanelViewProps {
  comicRef: React.RefObject<HTMLDivElement>;
}

export const SinglePanelView = ({ comicRef }: SinglePanelViewProps) => {
  const {
    panels,
    focusedPanelIndex,
    selectedElement,
    setSelectedElement,
    setActivePanelId,
    updateElement,
    deleteElement,
    clearPanel,
    exitFocusMode,
  } = useComicStore();

  const focusedPanel = panels[focusedPanelIndex];
  const panelContainerRef = useRef<HTMLDivElement>(null);

  // Handle click outside to exit focus mode
  const handleOverlayClick = (e: React.MouseEvent) => {
    // Only exit if clicking directly on the overlay, not on the panel
    if (e.target === e.currentTarget) {
      exitFocusMode();
    }
  };

  // Focus the panel when entering focus mode
  useEffect(() => {
    if (focusedPanel) {
      setActivePanelId(focusedPanel.id);
    }
  }, [focusedPanel, setActivePanelId]);

  if (!focusedPanel) {
    return null;
  }

  return (
    <motion.div
      className="flex-1 flex flex-col overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Dimmed Background with Centered Panel */}
      <div
        className="flex-1 relative flex items-center justify-center p-6 overflow-auto"
        onClick={handleOverlayClick}
        style={{
          background: 'rgba(0, 0, 0, 0.5)',
        }}
      >
        {/* Animated Panel Container */}
        <motion.div
          ref={panelContainerRef}
          className="relative w-full max-w-4xl"
          style={{ aspectRatio: '16/10' }}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{
            type: 'spring',
            stiffness: 300,
            damping: 25,
            delay: 0.1,
          }}
        >
          {/* Pulse Animation on Enter */}
          <motion.div
            className="absolute -inset-2 rounded-xl bg-primary/20"
            initial={{ opacity: 0.8, scale: 1 }}
            animate={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />

          {/* Panel Content */}
          <div
            ref={comicRef}
            className="w-full h-full"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={focusedPanel.id}
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ duration: 0.2 }}
                className="w-full h-full"
              >
                <ComicPanelComponent
                  panel={focusedPanel}
                  panelIndex={focusedPanelIndex}
                  isActive={true}
                  selectedElementId={
                    selectedElement?.panelId === focusedPanel.id
                      ? selectedElement.elementId
                      : null
                  }
                  onSelectPanel={() => {
                    setActivePanelId(focusedPanel.id);
                    setSelectedElement(null);
                  }}
                  onSelectElement={(elementId) => {
                    setActivePanelId(focusedPanel.id);
                    setSelectedElement({ panelId: focusedPanel.id, elementId });
                  }}
                  onUpdateElement={(elementId, updates) =>
                    updateElement(focusedPanel.id, elementId, updates)
                  }
                  onDeleteElement={(elementId) =>
                    deleteElement(focusedPanel.id, elementId)
                  }
                  onClearPanel={() => clearPanel(focusedPanel.id)}
                  isPreview={false}
                  isFocusMode={true}
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Decorative Corner Elements */}
          <div className="absolute -top-3 -left-3 w-6 h-6 border-l-4 border-t-4 border-primary rounded-tl-lg" />
          <div className="absolute -top-3 -right-3 w-6 h-6 border-r-4 border-t-4 border-primary rounded-tr-lg" />
          <div className="absolute -bottom-3 -left-3 w-6 h-6 border-l-4 border-b-4 border-primary rounded-bl-lg" />
          <div className="absolute -bottom-3 -right-3 w-6 h-6 border-r-4 border-b-4 border-primary rounded-br-lg" />
        </motion.div>
      </div>

      {/* Navigation Controls */}
      <div className="shrink-0 py-4 px-6 bg-card border-t-4 border-comic-border">
        <PanelNavigation />
      </div>
    </motion.div>
  );
};

export default SinglePanelView;
