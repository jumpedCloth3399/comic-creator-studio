import { motion } from 'framer-motion';
import { PlacedElement, ANIMATION_OPTIONS, AnimationType } from '@/types/comic';
import { 
  Play, 
  Eye, 
  Maximize, 
  Download, 
  Trash2, 
  Copy, 
  ArrowUp, 
  ArrowDown,
  RotateCcw,
  Plus,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { useRef } from 'react';

interface ControlSidebarProps {
  selectedElement: PlacedElement | null;
  viewMode: 'edit' | 'preview' | 'presentation';
  onViewModeChange: (mode: 'edit' | 'preview' | 'presentation') => void;
  onAnimationChange: (animation: AnimationType) => void;
  onTextChange: (text: string) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onAddPanel: () => void;
  comicRef: React.RefObject<HTMLDivElement>;
}

export const ControlSidebar = ({
  selectedElement,
  viewMode,
  onViewModeChange,
  onAnimationChange,
  onTextChange,
  onDelete,
  onDuplicate,
  onBringForward,
  onSendBackward,
  onAddPanel,
  comicRef,
}: ControlSidebarProps) => {

  const handleExport = async () => {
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
      } catch (error) {
        console.error('Failed to export:', error);
      }
    }
  };

  return (
    <div className="w-64 h-full bg-sidebar border-l-4 border-comic-border flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b-4 border-comic-border bg-secondary">
        <h2 className="font-bangers text-2xl text-secondary-foreground tracking-wide">
          Controls
        </h2>
      </div>

      {/* View Mode Controls */}
      <div className="p-4 border-b-2 border-comic-border">
        <h3 className="font-bangers text-lg mb-3 text-foreground">View Mode</h3>
        <div className="flex flex-col gap-2">
          <button
            onClick={() => onViewModeChange('edit')}
            className={`control-btn flex items-center gap-2 justify-center ${
              viewMode === 'edit' ? 'bg-primary text-primary-foreground' : 'bg-card text-foreground'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            Edit
          </button>
          <button
            onClick={() => onViewModeChange('preview')}
            className={`control-btn flex items-center gap-2 justify-center ${
              viewMode === 'preview' ? 'bg-primary text-primary-foreground' : 'bg-card text-foreground'
            }`}
          >
            <Eye className="w-4 h-4" />
            Preview
          </button>
          <button
            onClick={() => onViewModeChange('presentation')}
            className={`control-btn flex items-center gap-2 justify-center ${
              viewMode === 'presentation' ? 'bg-primary text-primary-foreground' : 'bg-card text-foreground'
            }`}
          >
            <Maximize className="w-4 h-4" />
            Fullscreen
          </button>
        </div>
      </div>

      {/* Selected Element Controls */}
      {selectedElement && viewMode === 'edit' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 border-b-2 border-comic-border"
        >
          <h3 className="font-bangers text-lg mb-3 text-foreground">
            Selected: {selectedElement.asset.name}
          </h3>

          {/* Animation Selector */}
          <div className="mb-4">
            <label className="font-comic text-sm text-muted-foreground mb-1 block">
              Animation
            </label>
            <select
              value={selectedElement.animation}
              onChange={(e) => onAnimationChange(e.target.value as AnimationType)}
              className="w-full p-2 bg-card border-2 border-comic-border rounded font-comic text-sm"
            >
              {ANIMATION_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Text input for bubbles */}
          {selectedElement.asset.category === 'bubbles' && (
            <div className="mb-4">
              <label className="font-comic text-sm text-muted-foreground mb-1 block">
                Text
              </label>
              <textarea
                value={selectedElement.text || ''}
                onChange={(e) => onTextChange(e.target.value)}
                className="w-full p-2 bg-card border-2 border-comic-border rounded font-comic text-sm resize-none h-20"
                placeholder="Enter dialogue..."
              />
            </div>
          )}

          {/* Layer Controls */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={onBringForward}
              className="flex-1 control-btn bg-card text-foreground flex items-center justify-center gap-1 text-sm"
            >
              <ArrowUp className="w-3 h-3" /> Front
            </button>
            <button
              onClick={onSendBackward}
              className="flex-1 control-btn bg-card text-foreground flex items-center justify-center gap-1 text-sm"
            >
              <ArrowDown className="w-3 h-3" /> Back
            </button>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <button
              onClick={onDuplicate}
              className="flex-1 control-btn bg-accent text-accent-foreground flex items-center justify-center gap-1 text-sm"
            >
              <Copy className="w-3 h-3" /> Copy
            </button>
            <button
              onClick={onDelete}
              className="flex-1 control-btn bg-destructive text-destructive-foreground flex items-center justify-center gap-1 text-sm"
            >
              <Trash2 className="w-3 h-3" /> Delete
            </button>
          </div>
        </motion.div>
      )}

      {/* Panel Controls */}
      <div className="p-4 border-b-2 border-comic-border">
        <h3 className="font-bangers text-lg mb-3 text-foreground">Panels</h3>
        <button
          onClick={onAddPanel}
          className="w-full control-btn bg-comic-green text-card flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Panel
        </button>
      </div>

      {/* Export */}
      <div className="p-4 mt-auto">
        <button
          onClick={handleExport}
          className="w-full control-btn-primary flex items-center justify-center gap-2"
        >
          <Download className="w-5 h-5" />
          Export as PNG
        </button>
      </div>
    </div>
  );
};
