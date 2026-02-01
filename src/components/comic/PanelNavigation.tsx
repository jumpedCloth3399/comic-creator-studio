import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useComicStore } from '@/hooks/useComicStore';

interface PanelNavigationProps {
  className?: string;
}

export const PanelNavigation = ({ className = '' }: PanelNavigationProps) => {
  const {
    panels,
    focusedPanelIndex,
    navigateToPanel,
    exitFocusMode,
  } = useComicStore();

  const totalPanels = panels.length;
  const currentPanel = focusedPanelIndex + 1;

  if (totalPanels === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.2 }}
      className={`flex items-center justify-center gap-4 ${className}`}
    >
      {/* Previous Button */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="lg"
            onClick={() => navigateToPanel('prev')}
            disabled={totalPanels <= 1}
            className="font-bangers bg-card border-3 border-comic-border hover:bg-muted transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
          >
            <ChevronLeft className="w-6 h-6" />
            <span className="sr-only">Previous Panel</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top" className="font-comic text-xs">
          <p>Previous Panel</p>
          <p className="text-muted-foreground">← Left Arrow</p>
        </TooltipContent>
      </Tooltip>

      {/* Panel Indicator */}
      <div className="flex items-center gap-3 px-6 py-2 bg-card border-3 border-comic-border rounded-lg">
        <span className="font-bangers text-xl text-foreground">
          Panel {currentPanel}
        </span>
        <span className="font-comic text-muted-foreground">
          of {totalPanels}
        </span>
        
        {/* Dot Indicators */}
        <div className="flex gap-1.5 ml-2">
          {panels.map((_, index) => (
            <motion.button
              key={index}
              onClick={() => {
                const diff = index - focusedPanelIndex;
                if (diff > 0) {
                  for (let i = 0; i < diff; i++) navigateToPanel('next');
                } else if (diff < 0) {
                  for (let i = 0; i < Math.abs(diff); i++) navigateToPanel('prev');
                }
              }}
              className={`w-2.5 h-2.5 rounded-full transition-colors ${
                index === focusedPanelIndex
                  ? 'bg-primary'
                  : 'bg-muted-foreground/30 hover:bg-muted-foreground/50'
              }`}
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.9 }}
              aria-label={`Go to panel ${index + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Next Button */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="lg"
            onClick={() => navigateToPanel('next')}
            disabled={totalPanels <= 1}
            className="font-bangers bg-card border-3 border-comic-border hover:bg-muted transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
          >
            <ChevronRight className="w-6 h-6" />
            <span className="sr-only">Next Panel</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top" className="font-comic text-xs">
          <p>Next Panel</p>
          <p className="text-muted-foreground">→ Right Arrow</p>
        </TooltipContent>
      </Tooltip>

      {/* Exit Focus Mode Button */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="destructive"
            size="lg"
            onClick={exitFocusMode}
            className="font-bangers ml-4 border-3 border-comic-border hover:scale-105 transition-all"
          >
            <X className="w-5 h-5 mr-2" />
            Exit Focus
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top" className="font-comic text-xs">
          <p>Return to Multi-Panel View</p>
          <p className="text-muted-foreground">ESC or F</p>
        </TooltipContent>
      </Tooltip>
    </motion.div>
  );
};

export default PanelNavigation;
