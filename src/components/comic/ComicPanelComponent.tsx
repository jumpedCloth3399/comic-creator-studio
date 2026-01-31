import { useDroppable } from '@dnd-kit/core';
import { AnimatePresence } from 'framer-motion';
import { PlacedElementComponent } from './PlacedElementComponent';
import { ComicPanel as ComicPanelType, PlacedElement, getBackgroundById } from '@/types/comic';
import { Trash2 } from 'lucide-react';

interface ComicPanelProps {
  panel: ComicPanelType;
  panelIndex: number;
  isActive: boolean;
  selectedElementId: string | null;
  onSelectPanel: () => void;
  onSelectElement: (elementId: string) => void;
  onUpdateElement: (elementId: string, updates: Partial<PlacedElement>) => void;
  onDeleteElement: (elementId: string) => void;
  onClearPanel: () => void;
  isPreview?: boolean;
}

export const ComicPanelComponent = ({
  panel,
  panelIndex,
  isActive,
  selectedElementId,
  onSelectPanel,
  onSelectElement,
  onUpdateElement,
  onDeleteElement,
  onClearPanel,
  isPreview = false,
}: ComicPanelProps) => {
  const { setNodeRef, isOver } = useDroppable({
    id: panel.id,
  });

  const background = panel.backgroundId ? getBackgroundById(panel.backgroundId) : null;

  return (
    <div
      ref={setNodeRef}
      className={`comic-panel relative aspect-[4/3] transition-all duration-200 ${
        isActive && !isPreview ? 'ring-4 ring-primary ring-offset-4' : ''
      } ${isOver ? 'ring-4 ring-accent ring-offset-2' : ''}`}
      onClick={() => !isPreview && onSelectPanel()}
    >
      {/* Panel number badge */}
      {!isPreview && (
        <div className="absolute -top-3 -left-3 w-8 h-8 bg-primary rounded-full flex items-center justify-center z-50 border-3 border-card shadow-lg">
          <span className="font-bangers text-primary-foreground">{panelIndex + 1}</span>
        </div>
      )}

      {/* Background */}
      {background?.image && (
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${background.image})` }}
        />
      )}

      {/* Halftone overlay for empty panels */}
      {!background && (
        <div className="absolute inset-0 halftone-bg bg-card" />
      )}

      {/* Panel elements */}
      <AnimatePresence>
        {panel.elements
          .slice()
          .sort((a, b) => a.zIndex - b.zIndex)
          .map((element) => (
            <PlacedElementComponent
              key={element.id}
              element={element}
              isSelected={selectedElementId === element.id}
              onSelect={() => onSelectElement(element.id)}
              onUpdate={(updates) => onUpdateElement(element.id, updates)}
              onDelete={() => onDeleteElement(element.id)}
              isPreview={isPreview}
            />
          ))}
      </AnimatePresence>

      {/* Drop indicator */}
      {isOver && (
        <div className="absolute inset-0 bg-accent/30 flex items-center justify-center pointer-events-none z-40">
          <span className="font-bangers text-2xl text-foreground animate-bounce">
            Drop Here!
          </span>
        </div>
      )}

      {/* Clear button */}
      {!isPreview && panel.elements.length > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClearPanel();
          }}
          className="absolute top-2 right-2 p-2 bg-destructive text-destructive-foreground rounded-full opacity-0 hover:opacity-100 transition-opacity z-50 hover:scale-110"
          title="Clear panel"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}

      {/* Empty state */}
      {!background && panel.elements.length === 0 && !isPreview && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <p className="font-comic text-muted-foreground text-center px-4">
            Drag a background here to get started!
          </p>
        </div>
      )}
    </div>
  );
};
