/**
 * Multi-Page System Tests
 * 
 * Tests for page management, navigation, layouts,
 * and related functionality.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  Comic,
  ComicPage,
  PageLayoutType,
  PageLayout,
  createComic,
  createPage,
  createPanel,
  createPanelsForLayout,
  duplicatePage,
  reorderPages,
  getPageById,
  getPageIndexById,
  PAGE_LAYOUT_TEMPLATES,
  DEFAULT_PAGE_LAYOUT,
  DEFAULT_PAGE_VALUES,
  COMIC_FORMAT_VERSION,
} from '@/types/comic';

// ============================================
// COMIC CREATION TESTS
// ============================================

describe('Comic Creation', () => {
  it('should create a comic with default values', () => {
    const comic = createComic('Test Comic');
    
    expect(comic.id).toBeDefined();
    expect(comic.version).toBe(COMIC_FORMAT_VERSION);
    expect(comic.metadata.title).toBe('Test Comic');
    expect(comic.pages).toHaveLength(1);
    expect(comic.defaultPageLayout).toEqual(DEFAULT_PAGE_LAYOUT);
    expect(comic.defaultTransition).toBe('none');
  });

  it('should create comic with unique ID', () => {
    const comic1 = createComic('Comic 1');
    const comic2 = createComic('Comic 2');
    
    expect(comic1.id).not.toBe(comic2.id);
  });

  it('should set metadata correctly', () => {
    const comic = createComic('My Comic');
    
    expect(comic.metadata.title).toBe('My Comic');
    expect(comic.metadata.author).toBe('');
    expect(comic.metadata.description).toBe('');
    expect(comic.metadata.tags).toEqual([]);
    expect(comic.metadata.createdAt).toBeDefined();
    expect(comic.metadata.modifiedAt).toBeDefined();
  });

  it('should have first page with correct structure', () => {
    const comic = createComic('Test');
    const firstPage = comic.pages[0];
    
    expect(firstPage.id).toBeDefined();
    expect(firstPage.pageNumber).toBe(1);
    expect(firstPage.title).toBe('Page 1');
    expect(firstPage.panels).toHaveLength(3); // Default layout
    expect(firstPage.status).toBe('draft');
    expect(firstPage.transition).toBe('none');
  });
});

// ============================================
// PAGE CREATION TESTS
// ============================================

describe('Page Creation', () => {
  it('should create a page with default layout', () => {
    const page = createPage(1);
    
    expect(page.id).toBeDefined();
    expect(page.pageNumber).toBe(1);
    expect(page.layout).toEqual(DEFAULT_PAGE_LAYOUT);
    expect(page.panels).toHaveLength(3); // grid-3 layout
    expect(page.backgroundColor).toBe('#ffffff');
    expect(page.status).toBe('draft');
  });

  it('should create pages with unique IDs', () => {
    const page1 = createPage(1);
    const page2 = createPage(2);
    
    expect(page1.id).not.toBe(page2.id);
  });

  it('should set correct page number', () => {
    for (let i = 1; i <= 10; i++) {
      const page = createPage(i);
      expect(page.pageNumber).toBe(i);
      expect(page.title).toBe(`Page ${i}`);
    }
  });

  it('should create page with specified layout', () => {
    const page = createPage(1, { type: 'single' });
    
    expect(page.layout.type).toBe('single');
    expect(page.panels).toHaveLength(1);
  });

  it('should apply default page values', () => {
    const page = createPage(1);
    
    expect(page.notes).toBe(DEFAULT_PAGE_VALUES.notes);
    expect(page.transitionDuration).toBe(DEFAULT_PAGE_VALUES.transitionDuration);
  });
});

// ============================================
// LAYOUT TEMPLATE TESTS
// ============================================

describe('Layout Templates', () => {
  it('should have all expected layout types', () => {
    expect(PAGE_LAYOUT_TEMPLATES.single).toBeDefined();
    expect(PAGE_LAYOUT_TEMPLATES['horizontal-2']).toBeDefined();
    expect(PAGE_LAYOUT_TEMPLATES['vertical-2']).toBeDefined();
    expect(PAGE_LAYOUT_TEMPLATES['grid-3']).toBeDefined();
    expect(PAGE_LAYOUT_TEMPLATES['grid-4']).toBeDefined();
    expect(PAGE_LAYOUT_TEMPLATES['grid-6']).toBeDefined();
    expect(PAGE_LAYOUT_TEMPLATES.custom).toBeDefined();
  });

  it('should have valid panel counts for each layout', () => {
    expect(PAGE_LAYOUT_TEMPLATES.single.panelCount).toBe(1);
    expect(PAGE_LAYOUT_TEMPLATES['horizontal-2'].panelCount).toBe(2);
    expect(PAGE_LAYOUT_TEMPLATES['vertical-2'].panelCount).toBe(2);
    expect(PAGE_LAYOUT_TEMPLATES['grid-3'].panelCount).toBe(3);
    expect(PAGE_LAYOUT_TEMPLATES['grid-4'].panelCount).toBe(4);
    expect(PAGE_LAYOUT_TEMPLATES['grid-6'].panelCount).toBe(6);
  });

  it('should have labels and descriptions', () => {
    Object.values(PAGE_LAYOUT_TEMPLATES).forEach(template => {
      expect(template.label).toBeDefined();
      expect(typeof template.label).toBe('string');
      expect(template.description).toBeDefined();
      expect(typeof template.description).toBe('string');
    });
  });
});

// ============================================
// PANELS FOR LAYOUT TESTS
// ============================================

describe('Create Panels for Layout', () => {
  it('should create correct number of panels for single layout', () => {
    const panels = createPanelsForLayout({ type: 'single' });
    expect(panels).toHaveLength(1);
  });

  it('should create correct number of panels for horizontal-2 layout', () => {
    const panels = createPanelsForLayout({ type: 'horizontal-2' });
    expect(panels).toHaveLength(2);
    
    // Both should be 50% width
    expect(panels[0].width).toBe(50);
    expect(panels[1].width).toBe(50);
  });

  it('should create correct number of panels for vertical-2 layout', () => {
    const panels = createPanelsForLayout({ type: 'vertical-2' });
    expect(panels).toHaveLength(2);
    
    // Both should be 100% width, 50% height
    expect(panels[0].width).toBe(100);
    expect(panels[0].height).toBe(50);
    expect(panels[1].width).toBe(100);
    expect(panels[1].height).toBe(50);
  });

  it('should create correct number of panels for grid-3 layout', () => {
    const panels = createPanelsForLayout({ type: 'grid-3' });
    expect(panels).toHaveLength(3);
  });

  it('should create correct number of panels for grid-4 layout', () => {
    const panels = createPanelsForLayout({ type: 'grid-4' });
    expect(panels).toHaveLength(4);
    
    // 2x2 grid, each panel should be 50% width
    panels.forEach(panel => {
      expect(panel.width).toBe(50);
    });
  });

  it('should create correct number of panels for grid-6 layout', () => {
    const panels = createPanelsForLayout({ type: 'grid-6' });
    expect(panels).toHaveLength(6);
  });

  it('should create custom layout with specified rows and columns', () => {
    const panels = createPanelsForLayout({ 
      type: 'custom',
      columns: 4,
      rows: 2,
    });
    expect(panels).toHaveLength(8); // 4 * 2
  });

  it('should create panels with unique IDs', () => {
    const panels = createPanelsForLayout({ type: 'grid-6' });
    const ids = panels.map(p => p.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(6);
  });
});

// ============================================
// PAGE DUPLICATION TESTS
// ============================================

describe('Page Duplication', () => {
  it('should duplicate a page with new ID', () => {
    const original = createPage(1);
    const duplicate = duplicatePage(original, 2);
    
    expect(duplicate.id).not.toBe(original.id);
    expect(duplicate.pageNumber).toBe(2);
  });

  it('should preserve page content', () => {
    const original = createPage(1);
    original.title = 'Original Title';
    original.backgroundColor = '#ff0000';
    original.notes = 'Some notes';
    
    const duplicate = duplicatePage(original, 2);
    
    expect(duplicate.title).toBe('Original Title (Copy)');
    expect(duplicate.backgroundColor).toBe('#ff0000');
    expect(duplicate.notes).toBe('Some notes');
  });

  it('should duplicate all panels with new IDs', () => {
    const original = createPage(1, { type: 'grid-4' });
    const duplicate = duplicatePage(original, 2);
    
    expect(duplicate.panels).toHaveLength(4);
    
    // All panel IDs should be different
    original.panels.forEach((origPanel, index) => {
      expect(duplicate.panels[index].id).not.toBe(origPanel.id);
    });
  });

  it('should duplicate elements within panels', () => {
    const original = createPage(1, { type: 'single' });
    original.panels[0].elements.push({
      id: 'elem-1',
      asset: { id: 'asset-1', name: 'Test', category: 'characters', src: '/test.png' },
      x: 50,
      y: 50,
      width: 20,
      height: 20,
      rotation: 0,
      zIndex: 0,
      animation: 'none',
    });
    
    const duplicate = duplicatePage(original, 2);
    
    expect(duplicate.panels[0].elements).toHaveLength(1);
    expect(duplicate.panels[0].elements[0].id).not.toBe(original.panels[0].elements[0].id);
  });

  it('should reset status to draft', () => {
    const original = createPage(1);
    original.status = 'complete';
    
    const duplicate = duplicatePage(original, 2);
    
    expect(duplicate.status).toBe('draft');
  });

  it('should update timestamps', () => {
    const original = createPage(1);
    const originalCreatedAt = original.createdAt;
    
    // Wait a tiny bit to ensure different timestamp
    const duplicate = duplicatePage(original, 2);
    
    expect(duplicate.createdAt).toBeGreaterThanOrEqual(originalCreatedAt);
    expect(duplicate.modifiedAt).toBeGreaterThanOrEqual(originalCreatedAt);
  });
});

// ============================================
// PAGE REORDERING TESTS
// ============================================

describe('Page Reordering', () => {
  let comic: Comic;

  beforeEach(() => {
    comic = createComic('Test');
    // Add more pages
    for (let i = 2; i <= 5; i++) {
      comic.pages.push(createPage(i));
    }
  });

  it('should reorder pages correctly', () => {
    const originalOrder = comic.pages.map(p => p.id);
    
    // Move page 0 to position 2
    const reordered = reorderPages(comic.pages, 0, 2);
    
    expect(reordered[0].id).toBe(originalOrder[1]);
    expect(reordered[1].id).toBe(originalOrder[2]);
    expect(reordered[2].id).toBe(originalOrder[0]);
  });

  it('should update page numbers after reorder', () => {
    const reordered = reorderPages(comic.pages, 0, 4);
    
    reordered.forEach((page, index) => {
      expect(page.pageNumber).toBe(index + 1);
    });
  });

  it('should handle moving to same position', () => {
    const originalOrder = comic.pages.map(p => p.id);
    const reordered = reorderPages(comic.pages, 2, 2);
    
    expect(reordered.map(p => p.id)).toEqual(originalOrder);
  });

  it('should handle moving to beginning', () => {
    const originalOrder = comic.pages.map(p => p.id);
    const reordered = reorderPages(comic.pages, 4, 0);
    
    expect(reordered[0].id).toBe(originalOrder[4]);
    expect(reordered[0].pageNumber).toBe(1);
  });

  it('should handle moving to end', () => {
    const originalOrder = comic.pages.map(p => p.id);
    const reordered = reorderPages(comic.pages, 0, 4);
    
    expect(reordered[4].id).toBe(originalOrder[0]);
    expect(reordered[4].pageNumber).toBe(5);
  });

  it('should handle invalid indices gracefully', () => {
    const originalOrder = comic.pages.map(p => p.id);
    
    // Out of bounds should return original
    const reordered1 = reorderPages(comic.pages, -1, 2);
    expect(reordered1.map(p => p.id)).toEqual(originalOrder);
    
    const reordered2 = reorderPages(comic.pages, 0, 100);
    expect(reordered2.map(p => p.id)).toEqual(originalOrder);
  });
});

// ============================================
// PAGE LOOKUP TESTS
// ============================================

describe('Page Lookup Functions', () => {
  let comic: Comic;

  beforeEach(() => {
    comic = createComic('Test');
    for (let i = 2; i <= 3; i++) {
      comic.pages.push(createPage(i));
    }
  });

  it('should find page by ID', () => {
    const targetPage = comic.pages[1];
    const found = getPageById(comic.pages, targetPage.id);
    
    expect(found).toBe(targetPage);
  });

  it('should return undefined for non-existent ID', () => {
    const found = getPageById(comic.pages, 'non-existent-id');
    
    expect(found).toBeUndefined();
  });

  it('should find page index by ID', () => {
    const targetPage = comic.pages[2];
    const index = getPageIndexById(comic.pages, targetPage.id);
    
    expect(index).toBe(2);
  });

  it('should return -1 for non-existent ID index lookup', () => {
    const index = getPageIndexById(comic.pages, 'non-existent-id');
    
    expect(index).toBe(-1);
  });

  it('should handle empty pages array', () => {
    const emptyPages: ComicPage[] = [];
    
    expect(getPageById(emptyPages, 'any-id')).toBeUndefined();
    expect(getPageIndexById(emptyPages, 'any-id')).toBe(-1);
  });
});

// ============================================
// PAGE NAVIGATION TESTS
// ============================================

describe('Page Navigation Logic', () => {
  it('should calculate next page correctly', () => {
    const totalPages = 5;
    let currentPage = 1;
    
    // Navigate forward
    for (let i = 1; i < totalPages; i++) {
      currentPage = Math.min(currentPage + 1, totalPages);
      expect(currentPage).toBe(i + 1);
    }
    
    // At last page, should stay
    currentPage = Math.min(currentPage + 1, totalPages);
    expect(currentPage).toBe(5);
  });

  it('should calculate previous page correctly', () => {
    const totalPages = 5;
    let currentPage = 5;
    
    // Navigate backward
    for (let i = 5; i > 1; i--) {
      currentPage = Math.max(currentPage - 1, 1);
      expect(currentPage).toBe(i - 1);
    }
    
    // At first page, should stay
    currentPage = Math.max(currentPage - 1, 1);
    expect(currentPage).toBe(1);
  });

  it('should handle single page comic', () => {
    let currentPage = 1;
    const totalPages = 1;
    
    currentPage = Math.min(currentPage + 1, totalPages);
    expect(currentPage).toBe(1);
    
    currentPage = Math.max(currentPage - 1, 1);
    expect(currentPage).toBe(1);
  });
});

// ============================================
// PAGE STATUS TESTS
// ============================================

describe('Page Status', () => {
  it('should have valid status values', () => {
    const validStatuses = ['draft', 'in-progress', 'complete', 'needs-review'];
    
    validStatuses.forEach(status => {
      const page = createPage(1);
      page.status = status as ComicPage['status'];
      expect(page.status).toBe(status);
    });
  });

  it('should default to draft status', () => {
    const page = createPage(1);
    expect(page.status).toBe('draft');
  });
});

// ============================================
// PAGE TRANSITION TESTS
// ============================================

describe('Page Transitions', () => {
  it('should have valid transition values', () => {
    const validTransitions = ['none', 'fade', 'slide', 'swipe'];
    
    validTransitions.forEach(transition => {
      const page = createPage(1);
      page.transition = transition as ComicPage['transition'];
      expect(page.transition).toBe(transition);
    });
  });

  it('should default to no transition', () => {
    const page = createPage(1);
    expect(page.transition).toBe('none');
  });

  it('should have default transition duration', () => {
    const page = createPage(1);
    expect(page.transitionDuration).toBe(300);
  });
});

// ============================================
// LARGE COMIC TESTS
// ============================================

describe('Large Comic Handling', () => {
  it('should handle comic with many pages', () => {
    const comic = createComic('Large Comic');
    
    // Add 100 pages
    for (let i = 2; i <= 100; i++) {
      comic.pages.push(createPage(i));
    }
    
    expect(comic.pages).toHaveLength(100);
    expect(comic.pages[99].pageNumber).toBe(100);
  });

  it('should handle page with many panels', () => {
    const page = createPage(1, { type: 'custom', columns: 10, rows: 10 });
    
    expect(page.panels).toHaveLength(100);
    
    // All panels should have unique IDs
    const ids = new Set(page.panels.map(p => p.id));
    expect(ids.size).toBe(100);
  });

  it('should perform reorder efficiently on large page list', () => {
    const comic = createComic('Large');
    for (let i = 2; i <= 50; i++) {
      comic.pages.push(createPage(i));
    }
    
    const startTime = performance.now();
    reorderPages(comic.pages, 0, 49);
    const endTime = performance.now();
    
    expect(endTime - startTime).toBeLessThan(50); // Should be very fast
  });
});
