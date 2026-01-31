import { useState, useCallback } from 'react';
import { ComicPanel, PlacedElement, ViewMode, Asset, AnimationType } from '@/types/comic';

const createInitialPanels = (): ComicPanel[] => [
  { id: 'panel-1', elements: [] },
  { id: 'panel-2', elements: [] },
  { id: 'panel-3', elements: [] },
];

export const useComicStore = () => {
  const [panels, setPanels] = useState<ComicPanel[]>(createInitialPanels);
  const [viewMode, setViewMode] = useState<ViewMode>('edit');
  const [selectedElement, setSelectedElement] = useState<{ panelId: string; elementId: string } | null>(null);
  const [activePanelId, setActivePanelId] = useState<string | null>(null);

  const addElementToPanel = useCallback((panelId: string, asset: Asset, x: number, y: number) => {
    const newElement: PlacedElement = {
      id: `element-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      assetId: asset.id,
      asset,
      x,
      y,
      width: asset.category === 'backgrounds' ? 100 : asset.category === 'characters' ? 30 : 20,
      height: asset.category === 'backgrounds' ? 100 : asset.category === 'characters' ? 40 : 20,
      rotation: 0,
      zIndex: asset.category === 'backgrounds' ? 0 : 10,
      animation: asset.defaultAnimation || 'none',
      text: asset.category === 'bubbles' ? 'Type here...' : undefined,
    };

    setPanels(prev => prev.map(panel => {
      if (panel.id === panelId) {
        // If it's a background, set it as the panel background
        if (asset.category === 'backgrounds') {
          return { ...panel, backgroundId: asset.id };
        }
        return { ...panel, elements: [...panel.elements, newElement] };
      }
      return panel;
    }));

    return newElement.id;
  }, []);

  const updateElement = useCallback((panelId: string, elementId: string, updates: Partial<PlacedElement>) => {
    setPanels(prev => prev.map(panel => {
      if (panel.id === panelId) {
        return {
          ...panel,
          elements: panel.elements.map(el => 
            el.id === elementId ? { ...el, ...updates } : el
          ),
        };
      }
      return panel;
    }));
  }, []);

  const deleteElement = useCallback((panelId: string, elementId: string) => {
    setPanels(prev => prev.map(panel => {
      if (panel.id === panelId) {
        return {
          ...panel,
          elements: panel.elements.filter(el => el.id !== elementId),
        };
      }
      return panel;
    }));
    setSelectedElement(null);
  }, []);

  const clearPanel = useCallback((panelId: string) => {
    setPanels(prev => prev.map(panel => {
      if (panel.id === panelId) {
        return { ...panel, elements: [], backgroundId: undefined };
      }
      return panel;
    }));
    setSelectedElement(null);
  }, []);

  const duplicateElement = useCallback((panelId: string, elementId: string) => {
    setPanels(prev => prev.map(panel => {
      if (panel.id === panelId) {
        const element = panel.elements.find(el => el.id === elementId);
        if (element) {
          const duplicated: PlacedElement = {
            ...element,
            id: `element-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            x: element.x + 5,
            y: element.y + 5,
          };
          return { ...panel, elements: [...panel.elements, duplicated] };
        }
      }
      return panel;
    }));
  }, []);

  const bringForward = useCallback((panelId: string, elementId: string) => {
    setPanels(prev => prev.map(panel => {
      if (panel.id === panelId) {
        const maxZ = Math.max(...panel.elements.map(el => el.zIndex));
        return {
          ...panel,
          elements: panel.elements.map(el =>
            el.id === elementId ? { ...el, zIndex: maxZ + 1 } : el
          ),
        };
      }
      return panel;
    }));
  }, []);

  const sendBackward = useCallback((panelId: string, elementId: string) => {
    setPanels(prev => prev.map(panel => {
      if (panel.id === panelId) {
        const minZ = Math.min(...panel.elements.map(el => el.zIndex));
        return {
          ...panel,
          elements: panel.elements.map(el =>
            el.id === elementId ? { ...el, zIndex: Math.max(1, minZ - 1) } : el
          ),
        };
      }
      return panel;
    }));
  }, []);

  const setElementAnimation = useCallback((panelId: string, elementId: string, animation: AnimationType) => {
    updateElement(panelId, elementId, { animation });
  }, [updateElement]);

  const setElementText = useCallback((panelId: string, elementId: string, text: string) => {
    updateElement(panelId, elementId, { text });
  }, [updateElement]);

  const getSelectedElement = useCallback((): PlacedElement | null => {
    if (!selectedElement) return null;
    const panel = panels.find(p => p.id === selectedElement.panelId);
    return panel?.elements.find(el => el.id === selectedElement.elementId) || null;
  }, [panels, selectedElement]);

  const addPanel = useCallback(() => {
    const newPanel: ComicPanel = {
      id: `panel-${Date.now()}`,
      elements: [],
    };
    setPanels(prev => [...prev, newPanel]);
  }, []);

  const removePanel = useCallback((panelId: string) => {
    setPanels(prev => prev.filter(p => p.id !== panelId));
    if (activePanelId === panelId) {
      setActivePanelId(null);
    }
  }, [activePanelId]);

  return {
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
    removePanel,
  };
};
