import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  ChevronRight,
  ChevronLeft,
  X,
  Sparkles,
  Layers,
  LayoutGrid,
  Focus,
  Scaling,
  FileText,
  Download,
  Keyboard,
  CheckCircle2,
  Rocket,
} from 'lucide-react';

// ============================================
// TOUR STEP DEFINITIONS
// ============================================

interface TourStep {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  feature: 'general' | 'multi-page' | 'focus-mode' | 'panel-resize' | 'ui';
  tips: string[];
  keyboardShortcuts?: { key: string; action: string }[];
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to ComicCraft 2.0!',
    description: 'We\'ve added exciting new features to help you create amazing comics. Let\'s take a quick tour!',
    icon: Rocket,
    feature: 'general',
    tips: [
      'This tour will show you all the new features',
      'You can skip this tour and explore on your own',
      'Access this tour anytime from the help menu',
    ],
  },
  {
    id: 'multi-page',
    title: 'Multi-Page Comics',
    description: 'Create comics with multiple pages! Navigate between pages, add new pages with different layouts, and organize your story.',
    icon: FileText,
    feature: 'multi-page',
    tips: [
      'Use the Pages dropdown in the header to navigate',
      'Add new pages with different layout templates',
      'Drag to reorder pages in the dropdown',
      'Each page can have its own background and style',
    ],
    keyboardShortcuts: [
      { key: 'Ctrl+←', action: 'Previous page' },
      { key: 'Ctrl+→', action: 'Next page' },
    ],
  },
  {
    id: 'focus-mode',
    title: 'Focus Mode',
    description: 'Edit one panel at a time with Focus Mode. Perfect for detailed work on individual panels.',
    icon: Focus,
    feature: 'focus-mode',
    tips: [
      'Double-click any panel to enter Focus Mode',
      'Navigate between panels with arrow keys',
      'All editing tools work in Focus Mode',
      'Press Escape or F to exit Focus Mode',
    ],
    keyboardShortcuts: [
      { key: 'F', action: 'Toggle Focus Mode' },
      { key: '←/→', action: 'Navigate panels' },
      { key: 'Escape', action: 'Exit Focus Mode' },
    ],
  },
  {
    id: 'panel-resize',
    title: 'Panel Resizing',
    description: 'Create dynamic layouts with resizable panels. Use preset ratios or custom sizes for creative flexibility.',
    icon: Scaling,
    feature: 'panel-resize',
    tips: [
      'Click a panel to see resize controls in the sidebar',
      'Drag panel corners to resize directly',
      'Use preset ratios like Widescreen (16:9) or Portrait (3:4)',
      'Lock aspect ratio to maintain proportions',
      'Panels snap to a 5% grid for alignment',
    ],
  },
  {
    id: 'new-ui',
    title: 'Redesigned Workspace',
    description: 'The new workspace layout puts everything at your fingertips. Collapsible sidebars, context-sensitive controls, and a status bar.',
    icon: LayoutGrid,
    feature: 'ui',
    tips: [
      'Left sidebar: Asset library with all your sprites',
      'Right sidebar: Controls that change based on selection',
      'Header: Page navigation and view modes',
      'Status bar: Zoom controls and quick info',
      'Toggle sidebars with the edge buttons',
    ],
  },
  {
    id: 'context-controls',
    title: 'Context-Sensitive Controls',
    description: 'The right sidebar adapts to show relevant controls based on what you\'ve selected.',
    icon: Sparkles,
    feature: 'ui',
    tips: [
      'Select nothing: Page controls',
      'Select a panel: Panel size and layout controls',
      'Select an element: Animation, layer, and transform controls',
      'Look for the colored context indicator at the top',
    ],
  },
  {
    id: 'keyboard-shortcuts',
    title: 'Keyboard Shortcuts',
    description: 'Work faster with keyboard shortcuts for common actions.',
    icon: Keyboard,
    feature: 'general',
    tips: [
      'View all shortcuts in the status bar',
      'Most shortcuts work globally',
      'Shortcuts are disabled when typing in inputs',
    ],
    keyboardShortcuts: [
      { key: 'F', action: 'Toggle Focus Mode' },
      { key: 'Delete', action: 'Delete selected' },
      { key: 'Ctrl+D', action: 'Duplicate selected' },
      { key: 'Ctrl+U', action: 'Upload sprite' },
      { key: 'Escape', action: 'Deselect/Exit' },
    ],
  },
  {
    id: 'export',
    title: 'Export Options',
    description: 'Export your comic in various formats. Single pages, all pages as a ZIP, or as a PDF.',
    icon: Download,
    feature: 'multi-page',
    tips: [
      'Export current page as PNG',
      'Export all pages as a ZIP file',
      'Export as multi-page PDF (coming soon)',
      'Access export from the header button',
    ],
  },
  {
    id: 'complete',
    title: 'You\'re All Set!',
    description: 'You\'re ready to create amazing comics with all the new features. Have fun!',
    icon: CheckCircle2,
    feature: 'general',
    tips: [
      'Explore at your own pace',
      'Your work is auto-saved',
      'Check the help menu for more tips',
      'Feedback? We\'d love to hear from you!',
    ],
  },
];

// ============================================
// STORAGE
// ============================================

const ONBOARDING_STORAGE_KEY = 'comiccraft-onboarding';

interface OnboardingState {
  hasCompletedTour: boolean;
  completedAt?: number;
  skippedAt?: number;
  viewedSteps: string[];
}

function loadOnboardingState(): OnboardingState {
  try {
    const stored = localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // Ignore errors
  }
  return {
    hasCompletedTour: false,
    viewedSteps: [],
  };
}

function saveOnboardingState(state: OnboardingState): void {
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore errors
  }
}

// ============================================
// ONBOARDING TOUR COMPONENT
// ============================================

interface OnboardingTourProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  forceShow?: boolean;
}

export const OnboardingTour = ({
  open: controlledOpen,
  onOpenChange,
  forceShow = false,
}: OnboardingTourProps) => {
  const [onboardingState, setOnboardingState] = useState<OnboardingState>(() => loadOnboardingState());
  const [internalOpen, setInternalOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  // Show tour for first-time users
  useEffect(() => {
    if (forceShow) {
      setOpen(true);
      return;
    }
    if (!onboardingState.hasCompletedTour && !onboardingState.skippedAt) {
      // Small delay to let the app initialize
      const timer = setTimeout(() => setOpen(true), 1000);
      return () => clearTimeout(timer);
    }
  }, [forceShow, onboardingState.hasCompletedTour, onboardingState.skippedAt, setOpen]);

  const currentStepData = TOUR_STEPS[currentStep];
  const progress = ((currentStep + 1) / TOUR_STEPS.length) * 100;
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === TOUR_STEPS.length - 1;

  const handleNext = useCallback(() => {
    if (isLastStep) {
      // Complete tour
      const newState: OnboardingState = {
        ...onboardingState,
        hasCompletedTour: true,
        completedAt: Date.now(),
        viewedSteps: TOUR_STEPS.map(s => s.id),
      };
      setOnboardingState(newState);
      saveOnboardingState(newState);
      setOpen(false);
      setCurrentStep(0);
    } else {
      // Mark step as viewed and go to next
      const newState: OnboardingState = {
        ...onboardingState,
        viewedSteps: [...new Set([...onboardingState.viewedSteps, currentStepData.id])],
      };
      setOnboardingState(newState);
      saveOnboardingState(newState);
      setCurrentStep(prev => prev + 1);
    }
  }, [isLastStep, onboardingState, currentStepData.id, setOpen]);

  const handlePrev = useCallback(() => {
    if (!isFirstStep) {
      setCurrentStep(prev => prev - 1);
    }
  }, [isFirstStep]);

  const handleSkip = useCallback(() => {
    const newState: OnboardingState = {
      ...onboardingState,
      skippedAt: Date.now(),
    };
    setOnboardingState(newState);
    saveOnboardingState(newState);
    setOpen(false);
    setCurrentStep(0);
  }, [onboardingState, setOpen]);

  const handleClose = useCallback(() => {
    setOpen(false);
    setCurrentStep(0);
  }, [setOpen]);

  // Feature badge color
  const getFeatureColor = (feature: TourStep['feature']) => {
    switch (feature) {
      case 'multi-page': return 'bg-blue-500';
      case 'focus-mode': return 'bg-purple-500';
      case 'panel-resize': return 'bg-green-500';
      case 'ui': return 'bg-orange-500';
      default: return 'bg-primary';
    }
  };

  const getFeatureLabel = (feature: TourStep['feature']) => {
    switch (feature) {
      case 'multi-page': return 'Multi-Page';
      case 'focus-mode': return 'Focus Mode';
      case 'panel-resize': return 'Panel Resize';
      case 'ui': return 'New UI';
      default: return 'General';
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <Badge className={`${getFeatureColor(currentStepData.feature)} text-white font-comic text-xs`}>
              {getFeatureLabel(currentStepData.feature)}
            </Badge>
            <span className="text-xs font-comic text-muted-foreground">
              {currentStep + 1} of {TOUR_STEPS.length}
            </span>
          </div>
          <DialogTitle className="font-bangers text-2xl flex items-center gap-3 mt-2">
            <motion.div
              key={currentStepData.id}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 300 }}
              className="p-2 rounded-lg bg-primary/10"
            >
              <currentStepData.icon className="w-6 h-6 text-primary" />
            </motion.div>
            {currentStepData.title}
          </DialogTitle>
          <DialogDescription className="font-comic text-base">
            {currentStepData.description}
          </DialogDescription>
        </DialogHeader>

        <div className="my-4">
          {/* Progress */}
          <Progress value={progress} className="h-1 mb-4" />

          {/* Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStepData.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {/* Tips */}
              <div className="space-y-2 mb-4">
                <h4 className="font-bangers text-sm text-muted-foreground">Tips:</h4>
                <ul className="space-y-1">
                  {currentStepData.tips.map((tip, index) => (
                    <motion.li
                      key={index}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-start gap-2 text-sm font-comic"
                    >
                      <span className="text-primary mt-1">•</span>
                      {tip}
                    </motion.li>
                  ))}
                </ul>
              </div>

              {/* Keyboard Shortcuts */}
              {currentStepData.keyboardShortcuts && currentStepData.keyboardShortcuts.length > 0 && (
                <div className="p-3 bg-muted rounded-lg">
                  <h4 className="font-bangers text-sm mb-2 flex items-center gap-2">
                    <Keyboard className="w-4 h-4" />
                    Keyboard Shortcuts
                  </h4>
                  <div className="space-y-1">
                    {currentStepData.keyboardShortcuts.map((shortcut, index) => (
                      <div key={index} className="flex items-center justify-between text-sm">
                        <span className="font-comic text-muted-foreground">{shortcut.action}</span>
                        <kbd className="px-2 py-0.5 bg-background rounded text-xs font-mono">
                          {shortcut.key}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <div className="flex gap-2 w-full sm:w-auto">
            {!isFirstStep && (
              <Button
                variant="outline"
                onClick={handlePrev}
                className="font-comic flex-1 sm:flex-none"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Back
              </Button>
            )}
            {isFirstStep && (
              <Button
                variant="ghost"
                onClick={handleSkip}
                className="font-comic flex-1 sm:flex-none text-muted-foreground"
              >
                Skip Tour
              </Button>
            )}
          </div>
          <Button
            onClick={handleNext}
            className="font-comic flex-1 sm:flex-none"
          >
            {isLastStep ? (
              <>
                Get Started
                <Sparkles className="w-4 h-4 ml-1" />
              </>
            ) : (
              <>
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============================================
// RESET ONBOARDING UTILITY
// ============================================

export function resetOnboarding(): void {
  localStorage.removeItem(ONBOARDING_STORAGE_KEY);
}

export function hasCompletedOnboarding(): boolean {
  return loadOnboardingState().hasCompletedTour;
}

export default OnboardingTour;
