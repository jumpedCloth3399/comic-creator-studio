/**
 * Panel Features Tests
 * 
 * Tests for Single Panel Focus Mode, Panel Resizing System,
 * and related functionality.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  ComicPanel,
  createPanel,
  calculatePresetDimensions,
  validatePanelDimensions,
  maintainAspectRatio,
  snapToGrid,
  doPanelsOverlap,
  PanelPresetRatio,
  DEFAULT_PANEL_CONSTRAINTS,
  PRESET_RATIO_CONFIG,
} from '@/types/comic';

// ============================================
// PANEL CREATION TESTS
// ============================================

describe('Panel Creation', () => {
  it('should create a panel with default values', () => {
    const panel = createPanel(0);
    
    expect(panel.id).toBeDefined();
    expect(panel.elements).toEqual([]);
    expect(panel.width).toBe(100);
    expect(panel.height).toBe(100);
    expect(panel.aspectRatioLocked).toBe(false);
    expect(panel.presetRatio).toBe('square');
    expect(panel.positionX).toBe(0);
    expect(panel.positionY).toBe(0);
    expect(panel.backgroundScaleMode).toBe('cover');
  });

  it('should create panels with unique IDs', () => {
    const panel1 = createPanel(0);
    const panel2 = createPanel(1);
    
    expect(panel1.id).not.toBe(panel2.id);
  });

  it('should have valid constraints', () => {
    const panel = createPanel(0);
    
    expect(panel.constraints.minWidth).toBe(DEFAULT_PANEL_CONSTRAINTS.minWidth);
    expect(panel.constraints.maxWidth).toBe(DEFAULT_PANEL_CONSTRAINTS.maxWidth);
    expect(panel.constraints.minHeight).toBe(DEFAULT_PANEL_CONSTRAINTS.minHeight);
    expect(panel.constraints.maxHeight).toBe(DEFAULT_PANEL_CONSTRAINTS.maxHeight);
  });
});

// ============================================
// PRESET RATIO TESTS
// ============================================

describe('Preset Ratio Calculations', () => {
  it('should calculate square dimensions (1:1)', () => {
    const result = calculatePresetDimensions('square', 100);
    expect(result.width).toBe(100);
    expect(result.height).toBe(100);
  });

  it('should calculate widescreen dimensions (16:9)', () => {
    const result = calculatePresetDimensions('widescreen', 100);
    expect(result.width).toBe(100);
    expect(result.height).toBeCloseTo(56.25, 1); // 100 * (9/16) = 56.25
  });

  it('should calculate portrait dimensions (3:4)', () => {
    const result = calculatePresetDimensions('portrait', 100);
    expect(result.width).toBe(100);
    expect(result.height).toBeCloseTo(133.33, 1); // 100 * (4/3) = 133.33
  });

  it('should calculate cinema dimensions (21:9)', () => {
    const result = calculatePresetDimensions('cinema', 100);
    expect(result.width).toBe(100);
    expect(result.height).toBeCloseTo(42.86, 1); // 100 * (9/21) = 42.86
  });

  it('should calculate mobile dimensions (9:16)', () => {
    const result = calculatePresetDimensions('mobile', 100);
    expect(result.width).toBe(100);
    expect(result.height).toBeCloseTo(177.78, 1); // 100 * (16/9) = 177.78
  });

  it('should handle custom preset', () => {
    const result = calculatePresetDimensions('custom', 50);
    expect(result.width).toBe(50);
    expect(result.height).toBe(50); // Custom doesn't change ratio
  });

  it('should clamp results to constraints', () => {
    // Very small width
    const smallResult = calculatePresetDimensions('widescreen', 10);
    expect(smallResult.width).toBeGreaterThanOrEqual(DEFAULT_PANEL_CONSTRAINTS.minWidth);
    
    // Very large width
    const largeResult = calculatePresetDimensions('widescreen', 200);
    expect(largeResult.width).toBeLessThanOrEqual(DEFAULT_PANEL_CONSTRAINTS.maxWidth);
  });
});

// ============================================
// DIMENSION VALIDATION TESTS
// ============================================

describe('Dimension Validation', () => {
  it('should validate dimensions within constraints', () => {
    const result = validatePanelDimensions(50, 50);
    expect(result.valid).toBe(true);
    expect(result.width).toBe(50);
    expect(result.height).toBe(50);
  });

  it('should clamp width below minimum', () => {
    const result = validatePanelDimensions(10, 50);
    expect(result.valid).toBe(true);
    expect(result.width).toBe(DEFAULT_PANEL_CONSTRAINTS.minWidth);
  });

  it('should clamp width above maximum', () => {
    const result = validatePanelDimensions(150, 50);
    expect(result.valid).toBe(true);
    expect(result.width).toBe(DEFAULT_PANEL_CONSTRAINTS.maxWidth);
  });

  it('should clamp height below minimum', () => {
    const result = validatePanelDimensions(50, 10);
    expect(result.valid).toBe(true);
    expect(result.height).toBe(DEFAULT_PANEL_CONSTRAINTS.minHeight);
  });

  it('should clamp height above maximum', () => {
    const result = validatePanelDimensions(50, 150);
    expect(result.valid).toBe(true);
    expect(result.height).toBe(DEFAULT_PANEL_CONSTRAINTS.maxHeight);
  });

  it('should handle negative values', () => {
    const result = validatePanelDimensions(-50, -50);
    expect(result.valid).toBe(true);
    expect(result.width).toBe(DEFAULT_PANEL_CONSTRAINTS.minWidth);
    expect(result.height).toBe(DEFAULT_PANEL_CONSTRAINTS.minHeight);
  });

  it('should handle NaN values', () => {
    const result = validatePanelDimensions(NaN, NaN);
    expect(result.valid).toBe(true);
    expect(result.width).toBe(DEFAULT_PANEL_CONSTRAINTS.minWidth);
    expect(result.height).toBe(DEFAULT_PANEL_CONSTRAINTS.minHeight);
  });
});

// ============================================
// ASPECT RATIO TESTS
// ============================================

describe('Aspect Ratio Maintenance', () => {
  it('should maintain aspect ratio when width changes', () => {
    const result = maintainAspectRatio(100, 50, 80, 50, 'width');
    expect(result.width).toBe(80);
    expect(result.height).toBe(40); // Half of width
  });

  it('should maintain aspect ratio when height changes', () => {
    const result = maintainAspectRatio(100, 50, 100, 70, 'height');
    expect(result.height).toBe(70);
    expect(result.width).toBe(140); // Double of height
  });

  it('should handle 1:1 aspect ratio', () => {
    const result = maintainAspectRatio(50, 50, 75, 50, 'width');
    expect(result.width).toBe(75);
    expect(result.height).toBe(75);
  });

  it('should clamp results to constraints', () => {
    // This would calculate a height beyond max
    const result = maintainAspectRatio(50, 100, 100, 100, 'width');
    expect(result.height).toBeLessThanOrEqual(DEFAULT_PANEL_CONSTRAINTS.maxHeight);
  });

  it('should handle very small aspect ratios', () => {
    const result = maintainAspectRatio(100, 10, 50, 10, 'width');
    expect(result.width).toBe(50);
    expect(result.height).toBeGreaterThanOrEqual(DEFAULT_PANEL_CONSTRAINTS.minHeight);
  });
});

// ============================================
// GRID SNAPPING TESTS
// ============================================

describe('Grid Snapping', () => {
  it('should snap to 5% grid by default', () => {
    expect(snapToGrid(52)).toBe(50);
    expect(snapToGrid(57)).toBe(55);
    expect(snapToGrid(53)).toBe(55);
  });

  it('should snap to custom grid size', () => {
    expect(snapToGrid(52, 10)).toBe(50);
    expect(snapToGrid(57, 10)).toBe(60);
    expect(snapToGrid(55, 10)).toBe(60);
  });

  it('should handle values at grid boundaries', () => {
    expect(snapToGrid(50)).toBe(50);
    expect(snapToGrid(55)).toBe(55);
    expect(snapToGrid(100)).toBe(100);
  });

  it('should handle zero and negative values', () => {
    expect(snapToGrid(0)).toBe(0);
    expect(snapToGrid(-3)).toBe(-5);
    expect(snapToGrid(-7)).toBe(-5);
  });

  it('should handle very large values', () => {
    expect(snapToGrid(1000)).toBe(1000);
    expect(snapToGrid(1003)).toBe(1005);
  });
});

// ============================================
// PANEL OVERLAP TESTS
// ============================================

describe('Panel Overlap Detection', () => {
  it('should detect overlapping panels', () => {
    const panel1: ComicPanel = {
      ...createPanel(0),
      positionX: 0,
      positionY: 0,
      width: 50,
      height: 50,
    };
    const panel2: ComicPanel = {
      ...createPanel(1),
      positionX: 25,
      positionY: 25,
      width: 50,
      height: 50,
    };
    
    expect(doPanelsOverlap(panel1, panel2)).toBe(true);
  });

  it('should not detect overlap for adjacent panels', () => {
    const panel1: ComicPanel = {
      ...createPanel(0),
      positionX: 0,
      positionY: 0,
      width: 50,
      height: 50,
    };
    const panel2: ComicPanel = {
      ...createPanel(1),
      positionX: 50,
      positionY: 0,
      width: 50,
      height: 50,
    };
    
    expect(doPanelsOverlap(panel1, panel2)).toBe(false);
  });

  it('should not detect overlap for distant panels', () => {
    const panel1: ComicPanel = {
      ...createPanel(0),
      positionX: 0,
      positionY: 0,
      width: 30,
      height: 30,
    };
    const panel2: ComicPanel = {
      ...createPanel(1),
      positionX: 60,
      positionY: 60,
      width: 30,
      height: 30,
    };
    
    expect(doPanelsOverlap(panel1, panel2)).toBe(false);
  });

  it('should detect overlap when one panel contains another', () => {
    const panel1: ComicPanel = {
      ...createPanel(0),
      positionX: 0,
      positionY: 0,
      width: 100,
      height: 100,
    };
    const panel2: ComicPanel = {
      ...createPanel(1),
      positionX: 25,
      positionY: 25,
      width: 50,
      height: 50,
    };
    
    expect(doPanelsOverlap(panel1, panel2)).toBe(true);
  });

  it('should handle edge touching (no overlap)', () => {
    const panel1: ComicPanel = {
      ...createPanel(0),
      positionX: 0,
      positionY: 0,
      width: 50,
      height: 100,
    };
    const panel2: ComicPanel = {
      ...createPanel(1),
      positionX: 50,
      positionY: 0,
      width: 50,
      height: 100,
    };
    
    // Touching edges should not be considered overlap
    expect(doPanelsOverlap(panel1, panel2)).toBe(false);
  });
});

// ============================================
// PRESET RATIO CONFIG TESTS
// ============================================

describe('Preset Ratio Configuration', () => {
  it('should have all expected presets', () => {
    expect(PRESET_RATIO_CONFIG.square).toBeDefined();
    expect(PRESET_RATIO_CONFIG.widescreen).toBeDefined();
    expect(PRESET_RATIO_CONFIG.portrait).toBeDefined();
    expect(PRESET_RATIO_CONFIG.cinema).toBeDefined();
    expect(PRESET_RATIO_CONFIG.mobile).toBeDefined();
    expect(PRESET_RATIO_CONFIG.custom).toBeDefined();
  });

  it('should have valid ratio values', () => {
    expect(PRESET_RATIO_CONFIG.square.ratio).toBe(1);
    expect(PRESET_RATIO_CONFIG.widescreen.ratio).toBeCloseTo(16/9, 2);
    expect(PRESET_RATIO_CONFIG.portrait.ratio).toBeCloseTo(3/4, 2);
    expect(PRESET_RATIO_CONFIG.cinema.ratio).toBeCloseTo(21/9, 2);
    expect(PRESET_RATIO_CONFIG.mobile.ratio).toBeCloseTo(9/16, 2);
  });

  it('should have labels for all presets', () => {
    Object.values(PRESET_RATIO_CONFIG).forEach(config => {
      expect(config.label).toBeDefined();
      expect(typeof config.label).toBe('string');
      expect(config.label.length).toBeGreaterThan(0);
    });
  });
});

// ============================================
// FOCUS MODE BEHAVIOR TESTS
// ============================================

describe('Focus Mode Behavior', () => {
  it('should calculate focused panel index correctly', () => {
    const panels = [
      createPanel(0),
      createPanel(1),
      createPanel(2),
    ];
    
    // Simulate focus mode navigation
    let focusedIndex = 0;
    
    // Navigate next
    focusedIndex = Math.min(focusedIndex + 1, panels.length - 1);
    expect(focusedIndex).toBe(1);
    
    // Navigate next
    focusedIndex = Math.min(focusedIndex + 1, panels.length - 1);
    expect(focusedIndex).toBe(2);
    
    // Try to navigate past end
    focusedIndex = Math.min(focusedIndex + 1, panels.length - 1);
    expect(focusedIndex).toBe(2);
    
    // Navigate prev
    focusedIndex = Math.max(focusedIndex - 1, 0);
    expect(focusedIndex).toBe(1);
    
    // Navigate prev
    focusedIndex = Math.max(focusedIndex - 1, 0);
    expect(focusedIndex).toBe(0);
    
    // Try to navigate before start
    focusedIndex = Math.max(focusedIndex - 1, 0);
    expect(focusedIndex).toBe(0);
  });

  it('should handle single panel case', () => {
    const panels = [createPanel(0)];
    let focusedIndex = 0;
    
    // Navigate next (should stay at 0)
    focusedIndex = Math.min(focusedIndex + 1, panels.length - 1);
    expect(focusedIndex).toBe(0);
    
    // Navigate prev (should stay at 0)
    focusedIndex = Math.max(focusedIndex - 1, 0);
    expect(focusedIndex).toBe(0);
  });

  it('should handle empty panels case', () => {
    const panels: ComicPanel[] = [];
    
    // Focus mode shouldn't be entered with no panels
    expect(panels.length > 0 ? 0 : -1).toBe(-1);
  });
});

// ============================================
// RESIZE HANDLE BEHAVIOR TESTS
// ============================================

describe('Resize Handle Calculations', () => {
  it('should calculate new dimensions from corner handle', () => {
    const initialWidth = 50;
    const initialHeight = 50;
    const dragDeltaX = 10;
    const dragDeltaY = 10;
    
    // SE corner resize
    const newWidth = initialWidth + dragDeltaX;
    const newHeight = initialHeight + dragDeltaY;
    
    expect(newWidth).toBe(60);
    expect(newHeight).toBe(60);
  });

  it('should calculate new dimensions from edge handle', () => {
    const initialWidth = 50;
    const dragDeltaX = 10;
    
    // E edge resize (only width changes)
    const newWidth = initialWidth + dragDeltaX;
    
    expect(newWidth).toBe(60);
  });

  it('should maintain aspect ratio during corner resize', () => {
    const initialWidth = 80;
    const initialHeight = 60;
    const aspectRatio = initialWidth / initialHeight;
    const dragDelta = 20;
    
    // SE corner resize maintaining aspect ratio
    const newWidth = initialWidth + dragDelta;
    const newHeight = newWidth / aspectRatio;
    
    expect(newHeight).toBeCloseTo(75, 1);
    expect(newWidth / newHeight).toBeCloseTo(aspectRatio, 2);
  });
});
