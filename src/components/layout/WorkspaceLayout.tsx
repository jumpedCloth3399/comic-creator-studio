import { useState, useCallback, ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  PanelLeftClose, 
  PanelLeftOpen, 
  PanelRightClose, 
  PanelRightOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface WorkspaceLayoutProps {
  // Header content
  header: ReactNode;
  
  // Sidebar content
  leftSidebar: ReactNode;
  rightSidebar: ReactNode;
  
  // Main workspace content
  children: ReactNode;
  
  // Status bar content
  statusBar?: ReactNode;
  
  // Initial sidebar states
  leftSidebarOpen?: boolean;
  rightSidebarOpen?: boolean;
  
  // Sidebar widths
  leftSidebarWidth?: number;
  rightSidebarWidth?: number;
}

export const WorkspaceLayout = ({
  header,
  leftSidebar,
  rightSidebar,
  children,
  statusBar,
  leftSidebarOpen: initialLeftOpen = true,
  rightSidebarOpen: initialRightOpen = true,
  leftSidebarWidth = 280,
  rightSidebarWidth = 300,
}: WorkspaceLayoutProps) => {
  const [leftOpen, setLeftOpen] = useState(initialLeftOpen);
  const [rightOpen, setRightOpen] = useState(initialRightOpen);

  const toggleLeftSidebar = useCallback(() => {
    setLeftOpen(prev => !prev);
  }, []);

  const toggleRightSidebar = useCallback(() => {
    setRightOpen(prev => !prev);
  }, []);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-background">
      {/* Navigation Header */}
      <header className="h-14 shrink-0 border-b border-border bg-card z-50">
        {header}
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Sidebar */}
        <AnimatePresence initial={false}>
          {leftOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: leftSidebarWidth, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="h-full border-r border-border bg-sidebar overflow-hidden shrink-0"
            >
              <div className="h-full w-full overflow-hidden" style={{ width: leftSidebarWidth }}>
                {leftSidebar}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Left Sidebar Toggle */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 z-40">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleLeftSidebar}
                className={`h-16 w-6 rounded-l-none rounded-r-lg border border-l-0 border-border bg-card hover:bg-muted transition-all ${
                  leftOpen ? 'ml-0' : 'ml-0'
                }`}
                style={{ marginLeft: leftOpen ? leftSidebarWidth : 0 }}
              >
                {leftOpen ? (
                  <PanelLeftClose className="w-4 h-4" />
                ) : (
                  <PanelLeftOpen className="w-4 h-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right" className="font-comic text-xs">
              {leftOpen ? 'Collapse Assets' : 'Expand Assets'}
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Main Workspace */}
        <main className="flex-1 overflow-hidden relative">
          {children}
        </main>

        {/* Right Sidebar Toggle */}
        <div className="absolute right-0 top-1/2 -translate-y-1/2 z-40">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleRightSidebar}
                className={`h-16 w-6 rounded-r-none rounded-l-lg border border-r-0 border-border bg-card hover:bg-muted transition-all`}
                style={{ marginRight: rightOpen ? rightSidebarWidth : 0 }}
              >
                {rightOpen ? (
                  <PanelRightClose className="w-4 h-4" />
                ) : (
                  <PanelRightOpen className="w-4 h-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left" className="font-comic text-xs">
              {rightOpen ? 'Collapse Controls' : 'Expand Controls'}
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Right Sidebar */}
        <AnimatePresence initial={false}>
          {rightOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: rightSidebarWidth, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="h-full border-l border-border bg-sidebar overflow-hidden shrink-0"
            >
              <div className="h-full w-full overflow-hidden" style={{ width: rightSidebarWidth }}>
                {rightSidebar}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* Status Bar */}
      {statusBar && (
        <footer className="h-8 shrink-0 border-t border-border bg-card px-4 flex items-center">
          {statusBar}
        </footer>
      )}
    </div>
  );
};

export default WorkspaceLayout;
