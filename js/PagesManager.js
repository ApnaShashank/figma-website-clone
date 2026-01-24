/**
 * ====================================
 * FIGMA CLONE - PAGES MANAGER
 * Handles multiple pages functionality
 * ====================================
 */

import { eventBus, Events } from './core/EventBus.js';
import { stateManager } from './core/StateManager.js';

class PagesManager {
    constructor(app) {
        this.app = app;
        this.pages = [
            { id: 'page-1', name: 'Page 1', elements: [] }
        ];
        this.currentPageId = 'page-1';
        this.pagesContainer = null;
        
        this.init();
    }

    init() {
        this.cacheElements();
        this.setupEventListeners();
        this.render();
    }

    cacheElements() {
        this.pagesContainer = document.getElementById('pages-list');
    }

    setupEventListeners() {
        // Add page button
        document.getElementById('add-page-btn')?.addEventListener('click', () => this.addPage());
        
        // Listen for element changes to sync with current page
        eventBus.on(Events.ELEMENTS_CHANGED, () => {
            this.syncCurrentPage();
        });
    }

    // ============ Page Operations ============

    addPage() {
        const newPage = {
            id: `page-${Date.now()}`,
            name: `Page ${this.pages.length + 1}`,
            elements: []
        };
        this.pages.push(newPage);
        this.render();
        this.switchPage(newPage.id);
        eventBus.emit(Events.NOTIFICATION, { type: 'success', message: `Created ${newPage.name}` });
    }

    deletePage(pageId) {
        if (this.pages.length <= 1) {
            eventBus.emit(Events.NOTIFICATION, { type: 'warning', message: 'Cannot delete the last page' });
            return;
        }

        const index = this.pages.findIndex(p => p.id === pageId);
        if (index === -1) return;

        const deletedPage = this.pages.splice(index, 1)[0];
        
        // If deleting current page, switch to another
        if (this.currentPageId === pageId) {
            const newIndex = Math.max(0, index - 1);
            this.switchPage(this.pages[newIndex].id);
        }
        
        this.render();
        eventBus.emit(Events.NOTIFICATION, { type: 'info', message: `Deleted ${deletedPage.name}` });
    }

    renamePage(pageId, newName) {
        const page = this.pages.find(p => p.id === pageId);
        if (page && newName.trim()) {
            page.name = newName.trim();
            this.render();
        }
    }

    duplicatePage(pageId) {
        const page = this.pages.find(p => p.id === pageId);
        if (!page) return;

        const newPage = {
            id: `page-${Date.now()}`,
            name: `${page.name} copy`,
            elements: JSON.parse(JSON.stringify(page.elements))
        };
        
        const index = this.pages.findIndex(p => p.id === pageId);
        this.pages.splice(index + 1, 0, newPage);
        this.render();
        eventBus.emit(Events.NOTIFICATION, { type: 'success', message: `Duplicated ${page.name}` });
    }

    switchPage(pageId) {
        if (this.currentPageId === pageId) return;

        // Save current page elements
        this.syncCurrentPage();

        // Switch to new page
        this.currentPageId = pageId;
        const newPage = this.pages.find(p => p.id === pageId);
        
        if (newPage) {
            // Load new page elements into state
            stateManager.elements = JSON.parse(JSON.stringify(newPage.elements));
            stateManager.clearSelection();
            eventBus.emit(Events.ELEMENTS_CHANGED, stateManager.elements);
            this.render();
        }
    }

    syncCurrentPage() {
        const currentPage = this.pages.find(p => p.id === this.currentPageId);
        if (currentPage) {
            currentPage.elements = JSON.parse(JSON.stringify(stateManager.elements));
        }
    }

    getPage(pageId) {
        return this.pages.find(p => p.id === pageId);
    }

    getCurrentPage() {
        return this.getPage(this.currentPageId);
    }

    // ============ Rendering ============

    render() {
        if (!this.pagesContainer) {
            // Create pages container if it doesn't exist
            const pagesSection = document.querySelector('.pages-section');
            if (pagesSection) {
                let container = pagesSection.querySelector('.pages-list');
                if (!container) {
                    container = document.createElement('div');
                    container.className = 'pages-list';
                    container.id = 'pages-list';
                    pagesSection.appendChild(container);
                }
                this.pagesContainer = container;
            }
        }

        if (!this.pagesContainer) return;

        this.pagesContainer.innerHTML = '';

        this.pages.forEach(page => {
            const pageItem = document.createElement('div');
            pageItem.className = `page-item ${page.id === this.currentPageId ? 'active' : ''}`;
            pageItem.dataset.pageId = page.id;

            pageItem.innerHTML = `
                <i class="fas fa-file"></i>
                <span class="page-name">${page.name}</span>
                <div class="page-actions">
                    <button class="page-action-btn" data-action="duplicate" title="Duplicate">
                        <i class="fas fa-copy"></i>
                    </button>
                    <button class="page-action-btn" data-action="delete" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;

            // Click to switch
            pageItem.addEventListener('click', (e) => {
                if (e.target.closest('.page-action-btn')) return;
                this.switchPage(page.id);
            });

            // Double-click to rename
            pageItem.querySelector('.page-name').addEventListener('dblclick', (e) => {
                e.stopPropagation();
                this.startRename(page.id, e.target);
            });

            // Duplicate button
            pageItem.querySelector('[data-action="duplicate"]')?.addEventListener('click', (e) => {
                e.stopPropagation();
                this.duplicatePage(page.id);
            });

            // Delete button
            pageItem.querySelector('[data-action="delete"]')?.addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm(`Delete "${page.name}"?`)) {
                    this.deletePage(page.id);
                }
            });

            this.pagesContainer.appendChild(pageItem);
        });
    }

    startRename(pageId, element) {
        const page = this.pages.find(p => p.id === pageId);
        if (!page) return;

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'page-rename-input';
        input.value = page.name;
        
        element.replaceWith(input);
        input.focus();
        input.select();

        const finishRename = () => {
            this.renamePage(pageId, input.value);
        };

        input.addEventListener('blur', finishRename);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                finishRename();
            } else if (e.key === 'Escape') {
                this.render();
            }
        });
    }

    // ============ Export/Import ============

    exportPages() {
        this.syncCurrentPage();
        return JSON.stringify({
            version: '1.0',
            pages: this.pages,
            currentPageId: this.currentPageId
        }, null, 2);
    }

    importPages(data) {
        try {
            const parsed = JSON.parse(data);
            if (parsed.pages && Array.isArray(parsed.pages)) {
                this.pages = parsed.pages;
                this.currentPageId = parsed.currentPageId || this.pages[0]?.id;
                this.switchPage(this.currentPageId);
                return true;
            }
        } catch (e) {
            console.error('Failed to import pages:', e);
        }
        return false;
    }
}

export { PagesManager };
