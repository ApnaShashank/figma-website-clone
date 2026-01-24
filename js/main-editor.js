/**
 * ====================================
 * FIGMA CLONE - MAIN APPLICATION
 * Entry point and initialization
 * ====================================
 */

import { eventBus, Events } from './core/EventBus.js';
import { stateManager } from './core/StateManager.js';
import { ElementFactory, ColorPalette } from './models/Element.js';
import { MathUtils, DOMUtils, debounce } from './utils/utils.js';
import { MenuManager } from './MenuManager.js';
import { PagesManager } from './PagesManager.js';
import { RulersManager } from './RulersManager.js';

// ============ Application Class ============

class FigmaClone {
    constructor() {
        this.canvas = null;
        this.canvasContainer = null;
        this.isDrawing = false;
        this.isDragging = false;
        this.isResizing = false;
        this.isRotating = false;
        this.isPanning = false;
        
        this.startPoint = { x: 0, y: 0 };
        this.currentHandle = null;
        this.previewElement = null;
        this.menuManager = null;
        
        this.init();
    }

    init() {
        this.cacheElements();
        this.setupEventListeners();
        this.setupKeyboardShortcuts();
        this.renderLayers();
        this.updatePropertiesPanel();
        
        // Initialize menu manager
        this.menuManager = new MenuManager(this);
        
        // Initialize pages manager
        this.pagesManager = new PagesManager(this);
        
        // Initialize rulers manager
        this.rulersManager = new RulersManager(this);
        
        // Initialize history with empty state
        stateManager.saveToHistory('Initialize');
        
        // Try to load saved data on startup
        this.loadSavedData();
        
        //Set up auto-save
        this.setupAutoSave();
        
        console.log('Figma Clone initialized!');
    }

    /**
     * Load saved data from localStorage
     */
    loadSavedData() {
        const loaded = stateManager.loadFromStorage();
        if (loaded) {
            this.render();
            this.renderLayers();
            this.updateSaveStatus('saved');
        }
    }

    /**
     * Set up auto-save functionality
     */
    setupAutoSave() {
        // Auto-save every 30 seconds
        this.autoSaveInterval = setInterval(() => {
            this.autoSave();
        }, 30000); // 30 seconds

        // Also save on window beforeunload
        window.addEventListener('beforeunload', () => {
            if (stateManager.getElements().length > 0) {
                stateManager.saveToStorage();
            }
        });
    }

    /**
     * Perform auto-save
     */
    autoSave() {
        if (stateManager.getElements().length === 0) return;

        this.updateSaveStatus('saving');
        
        setTimeout(() => {
            const success = stateManager.saveToStorage();
            this.updateSaveStatus(success ? 'saved' : 'error');
        }, 500); // Brief delay to show saving state
    }

    /**
     * Update save status indicator
     */
    updateSaveStatus(status) {
        const statusElement = document.getElementById('save-status');
        if (!statusElement) return;

        const icon = statusElement.querySelector('i');
        const text = statusElement.querySelector('span');

        // Remove all status classes
        statusElement.classList.remove('saving', 'error');

        switch (status) {
            case 'saving':
                statusElement.classList.add('saving');
                icon.className = 'fas fa-spinner';
                text.textContent = 'Saving...';
                break;
            case 'saved':
                icon.className = 'fas fa-check-circle';
                text.textContent = 'Saved';
                break;
            case 'error':
                statusElement.classList.add('error');
                icon.className = 'fas fa-exclamation-circle';
                text.textContent = 'Error';
                break;
        }
    }

    cacheElements() {
        this.canvas = document.getElementById('main-canvas');
        this.canvasContainer = document.getElementById('canvas-container');
        this.layersList = document.getElementById('layers-list');
        this.propertiesContainer = document.getElementById('properties-container');
        this.selectionBox = document.getElementById('selection-box');
        this.contextMenu = document.getElementById('element-context-menu');
        this.zoomLevel = document.querySelector('.zoom-level');
        this.coordsDisplay = document.getElementById('canvas-coords');
        this.selectedCountDisplay = document.getElementById('selected-count');
    }

    // ============ Event Listeners ============

    setupEventListeners() {
        // Tool buttons
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.addEventListener('click', () => this.selectTool(btn.dataset.tool));
        });

        // Action buttons
        document.getElementById('undo-btn')?.addEventListener('click', () => stateManager.undo());
        document.getElementById('redo-btn')?.addEventListener('click', () => stateManager.redo());

        // Canvas events
        this.canvas.addEventListener('mousedown', (e) => this.onCanvasMouseDown(e));
        document.addEventListener('mousemove', (e) => this.onMouseMove(e));
        document.addEventListener('mouseup', (e) => this.onMouseUp(e));

        // Canvas container for panning
        this.canvasContainer.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
        this.canvasContainer.addEventListener('mousemove', (e) => this.updateCoords(e));

        // Context menu
        this.canvas.addEventListener('contextmenu', (e) => this.showContextMenu(e));
        document.addEventListener('click', () => this.hideContextMenu());

        // Zoom buttons
        document.getElementById('zoom-in')?.addEventListener('click', () => this.zoom(0.1));
        document.getElementById('zoom-out')?.addEventListener('click', () => this.zoom(-0.1));

        // Grid and Snap toggles
        document.getElementById('grid-toggle')?.addEventListener('click', (e) => {
            e.target.closest('.canvas-btn').classList.toggle('active');
            stateManager.settings.gridEnabled = !stateManager.settings.gridEnabled;
            this.canvasContainer.classList.toggle('show-grid', stateManager.settings.gridEnabled);
        });

        document.getElementById('snap-toggle')?.addEventListener('click', (e) => {
            e.target.closest('.canvas-btn').classList.toggle('active');
            stateManager.settings.snapEnabled = !stateManager.settings.snapEnabled;
        });

        // Rulers toggle
        document.getElementById('rulers-toggle')?.addEventListener('click', (e) => {
            const btn = e.target.closest('.canvas-btn');
            btn.classList.toggle('active');
            stateManager.settings.rulersEnabled = !stateManager.settings.rulersEnabled;
            if (this.rulersManager) {
                this.rulersManager.toggle();
            }
        });

        // Export buttons
        document.getElementById('export-json')?.addEventListener('click', () => this.exportJSON());
        document.getElementById('export-html')?.addEventListener('click', () => this.exportHTML());
        document.getElementById('export-png')?.addEventListener('click', () => this.exportPNG());

        // Save/Load (using menu or keyboard)
        document.getElementById('save-btn')?.addEventListener('click', () => stateManager.saveToStorage());
        document.getElementById('load-btn')?.addEventListener('click', () => stateManager.loadFromStorage());

        // Event bus subscriptions
        eventBus.on(Events.ELEMENTS_CHANGED, () => {
            this.render();
            this.renderLayers();
        });

        eventBus.on(Events.SELECTION_CHANGED, (selected) => {
            this.updateSelectionUI();
            this.updatePropertiesPanel();
            this.updateSelectedCount(selected.length);
        });

        eventBus.on(Events.TOOL_CHANGED, (tool) => {
            this.updateToolUI(tool);
        });

        eventBus.on(Events.HISTORY_CHANGED, ({ canUndo, canRedo }) => {
            const undoBtn = document.getElementById('undo-btn');
            const redoBtn = document.getElementById('redo-btn');
            if (undoBtn) undoBtn.disabled = !canUndo;
            if (redoBtn) redoBtn.disabled = !canRedo;
        });

        eventBus.on(Events.NOTIFICATION, ({ type, message }) => {
            this.showNotification(type, message);
        });

        // Assets Panel event listeners
        this.setupAssetsPanel();
        
        // Panel Resizing
        this.setupPanelResizing();

        // Enable grid by default
        this.canvasContainer.classList.add('show-grid');
        document.getElementById('grid-toggle')?.classList.add('active');
    }

    /**
     * Set up assets panel functionality
     */
    setupAssetsPanel() {
        // Shape/Icon click to add
        document.querySelectorAll('.asset-item[data-shape], .asset-item[data-icon]').forEach(item => {
            item.addEventListener('click', () => {
                const shape = item.dataset.shape || item.dataset.icon;
                this.addAssetToCanvas(shape, item.dataset.icon ? 'icon' : 'shape');
            });
        });

        // Color swatch click
        document.querySelectorAll('.color-swatch').forEach(swatch => {
            swatch.addEventListener('click', () => {
                const color = swatch.dataset.color;
                this.applyColorToSelected(color);
            });
        });

        // Gradient swatch click
        document.querySelectorAll('.gradient-swatch').forEach(swatch => {
            swatch.addEventListener('click', () => {
                const gradient = swatch.dataset.gradient;
                this.applyGradientToSelected(gradient);
            });
        });
    }

    /**
     * Add asset to canvas
     */
    addAssetToCanvas(assetType, category = 'shape') {
        const centerX = stateManager.canvas.width / 2 - 50;
        const centerY = stateManager.canvas.height / 2 - 50;

        let element;
        if (category === 'icon') {
            // Create icon as text element with FontAwesome
            element = ElementFactory.create('text', {
                x: centerX,
                y: centerY,
                width: 100,
                height: 100,
                textContent: this.getIconChar(assetType),
                fontFamily: 'Font Awesome 6 Free',
                fontSize: 48,
                fillColor: '#3b82f6'
            });
        } else {
            // Create shape
            if (assetType === 'rounded-rect') {
                element = ElementFactory.create('rectangle', {
                    x: centerX,
                    y: centerY,
                    width: 100,
                    height: 100,
                    cornerRadius: 12
                });
            } else {
                element = ElementFactory.create(assetType, {
                    x: centerX,
                    y: centerY,
                    width: 100,
                    height: 100
                });
            }
        }

        stateManager.addElement(element);
        stateManager.selectElement(element.id);
        this.render();
        this.updateSaveStatus('saving');
        setTimeout(() => this.updateSaveStatus('saved'), 500);
    }

    /**
     * Get FontAwesome icon character
     */
    getIconChar(iconType) {
        const icons = {
            'heart': '\uf004',
            'user': '\uf007',
            'home': '\uf015',
            'settings': '\uf013',
            'mail': '\uf0e0',
            'search': '\uf002',
            'phone': '\uf095',
            'camera': '\uf030'
        };
        return icons[iconType] || '\uf111';
    }

    /**
     * Apply color to selected elements
     */
    applyColorToSelected(color) {
        const selected = stateManager.getSelectedElements();
        if (selected.length === 0) {
            eventBus.emit(Events.NOTIFICATION, {
                type: 'warning',
                message: 'Select an element first'
            });
            return;
        }

        selected.forEach(el => {
            stateManager.updateElement(el.id, { fillColor: color });
        });

        stateManager.saveToHistory('Change color');
        this.render();
        this.updatePropertiesPanel();
        eventBus.emit(Events.NOTIFICATION, {
            type: 'success',
            message: 'Color applied'
        });
    }

    /**
     * Apply gradient to selected elements
     */
    applyGradientToSelected(gradient) {
        const selected = stateManager.getSelectedElements();
        if (selected.length === 0) {
            eventBus.emit(Events.NOTIFICATION, {
                type: 'warning',
                message: 'Select an element first'
            });
            return;
        }

        selected.forEach(el => {
            stateManager.updateElement(el.id, { 
                fillColor: gradient,
                gradient: true
            });
        });

        stateManager.saveToHistory('Apply gradient');
        this.render();
        this.updatePropertiesPanel();
        eventBus.emit(Events.NOTIFICATION, {
            type: 'success',
            message: 'Gradient applied'
        });
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ignore if typing in input or contenteditable
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) {
                return;
            }

            const key = e.key.toLowerCase();
            const ctrl = e.ctrlKey || e.metaKey;
            const shift = e.shiftKey;

            // Tool shortcuts
            if (!ctrl && !shift) {
                switch (key) {
                    case 'v': this.selectTool('select'); break;
                    case 'r': this.selectTool('rectangle'); break;
                    case 't': this.selectTool('text'); break;
                    case 'l': this.selectTool('line'); break;
                    case 'c': this.selectTool('circle'); break;
                    case 'h': this.selectTool('hand'); break;
                }
            }

            // Delete
            if (key === 'delete' || key === 'backspace') {
                e.preventDefault();
                stateManager.deleteSelected();
            }

            // Ctrl shortcuts
            if (ctrl) {
                switch (key) {
                    case 'z':
                        e.preventDefault();
                        if (shift) {
                            stateManager.redo();
                        } else {
                            stateManager.undo();
                        }
                        break;
                    case 'y':
                        e.preventDefault();
                        stateManager.redo();
                        break;
                    case 'c':
                        e.preventDefault();
                        stateManager.copySelected();
                        break;
                    case 'v':
                        e.preventDefault();
                        stateManager.paste();
                        break;
                    case 'd':
                        e.preventDefault();
                        stateManager.duplicateSelected();
                        break;
                    case 'a':
                        e.preventDefault();
                        stateManager.selectAll();
                        break;
                    case 's':
                        e.preventDefault();
                        stateManager.saveToStorage();
                        break;
                    case 'g':
                        e.preventDefault();
                        if (shift) {
                            stateManager.ungroupSelected();
                        } else {
                            stateManager.groupSelected();
                        }
                        this.render();
                        break;
                }
            }

            // Arrow keys for nudging
            const selected = stateManager.getSelectedElements();
            if (selected.length > 0 && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
                e.preventDefault();
                const amount = shift ? 10 : 1;
                selected.forEach(el => {
                    switch (key) {
                        case 'arrowup': el.y -= amount; break;
                        case 'arrowdown': el.y += amount; break;
                        case 'arrowleft': el.x -= amount; break;
                        case 'arrowright': el.x += amount; break;
                    }
                    stateManager.updateElement(el.id, { x: el.x, y: el.y });
                });
                stateManager.saveToHistory('Nudge');
                this.render();
            }

            // Escape to deselect
            if (key === 'escape') {
                stateManager.clearSelection();
                this.selectTool('select');
            }
        });

        // Space for panning
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && !this.isPanning) {
                this.canvasContainer.classList.add('grab');
            }
        });

        document.addEventListener('keyup', (e) => {
            if (e.code === 'Space') {
                this.canvasContainer.classList.remove('grab', 'grabbing');
            }
        });
    }

    // ============ Tool Selection ============

    selectTool(tool) {
        stateManager.setTool(tool);
        this.updateToolUI(tool);
        
        // Update cursor
        if (tool === 'select') {
            this.canvasContainer.classList.remove('crosshair', 'grab');
        } else if (tool === 'hand') {
            this.canvasContainer.classList.remove('crosshair');
            this.canvasContainer.classList.add('grab');
        } else {
            this.canvasContainer.classList.remove('grab');
            this.canvasContainer.classList.add('crosshair');
        }
    }

    updateToolUI(tool) {
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tool === tool);
        });
    }

    // ============ Canvas Mouse Handlers ============

    onCanvasMouseDown(e) {
        if (e.button !== 0) return; // Only left click
        
        const pos = this.getCanvasPosition(e);
        this.startPoint = pos;
        
        const tool = stateManager.getTool();
        
        if (tool === 'select') {
            this.handleSelectionStart(e, pos);
        } else if (tool === 'hand') {
            this.isPanning = true;
            this.canvasContainer.classList.add('grabbing');
            this.canvasContainer.classList.remove('grab');
            this.panStartMouse = {
                x: e.clientX,
                y: e.clientY
            };
            this.panStartScroll = {
                x: this.canvasContainer.scrollLeft,
                y: this.canvasContainer.scrollTop
            };
        } else {
            this.startDrawing(pos);
        }
    }

    handleSelectionStart(e, pos) {
        // Check if clicking on a resize handle
        const handle = e.target.closest('.resize-handle');
        if (handle) {
            this.isResizing = true;
            this.currentHandle = handle.dataset.handle;
            return;
        }

        // Check if clicking on rotation handle
        if (e.target.closest('.rotation-handle')) {
            this.isRotating = true;
            return;
        }

        // Check if clicking on an element
        let clickedElement = null;
        
        // Priority 1: Check DOM target (more reliable)
        const elementNode = e.target.closest('.element');
        if (elementNode && elementNode.dataset.id) {
            clickedElement = stateManager.getElementById(elementNode.dataset.id);
        }
        
        // Priority 2: Coordinate check (fallback)
        if (!clickedElement) {
            clickedElement = this.getElementAtPosition(pos.x, pos.y);
        }
        
        if (clickedElement) {
            // ... existing single selection logic ...
            if (!stateManager.isSelected(clickedElement.id)) {
                // If shift key is pressed, toggle selection
                if (e.shiftKey) {
                    stateManager.toggleSelection(clickedElement.id);
                } else {
                    // logic for single select (unless already selected)
                    const isAlreadySelected = stateManager.isSelected(clickedElement.id);
                    if (!isAlreadySelected) {
                        stateManager.selectElement(clickedElement.id, false);
                    }
                }
            } else if (e.shiftKey) {
                // Deselect if already selected and shift is pressed
                stateManager.toggleSelection(clickedElement.id);
                return; // Don't drag immediately on deselect
            }
            
            this.isDragging = true;
            this.dragOffset = {
                x: pos.x - clickedElement.x,
                y: pos.y - clickedElement.y
            };
        } else {
            // Clicked on empty canvas - Start Box Selection
            if (!e.shiftKey) {
                stateManager.clearSelection();
            }
            this.isSelecting = true;
            this.selectionStart = pos;
            
            // Show selection box
            if (this.selectionBox) {
                this.selectionBox.style.display = 'block';
                this.selectionBox.style.left = pos.x + 'px';
                this.selectionBox.style.top = pos.y + 'px';
                this.selectionBox.style.width = '0px';
                this.selectionBox.style.height = '0px';
            }
        }
    }

    startDrawing(pos) {
        this.isDrawing = true;
        
        // Create preview element
        this.previewElement = document.createElement('div');
        this.previewElement.className = 'element-preview';
        this.previewElement.style.left = pos.x + 'px';
        this.previewElement.style.top = pos.y + 'px';
        this.previewElement.style.width = '0px';
        this.previewElement.style.height = '0px';
        this.canvas.appendChild(this.previewElement);
    }

    onMouseMove(e) {
        const pos = this.getCanvasPosition(e);
        
        if (this.isDrawing) {
            this.updatePreview(pos);
        } else if (this.isDragging) {
            this.handleDrag(pos);
        } else if (this.isResizing) {
            this.handleResize(pos);
        } else if (this.isRotating) {
            this.handleRotation(pos);
        } else if (this.isPanning) {
            this.handlePanning(e);
        } else if (this.isSelecting) {
            this.handleSelectionBox(pos);
        }
    }

    updatePreview(pos) {
        if (!this.previewElement) return;

        const width = Math.abs(pos.x - this.startPoint.x);
        const height = Math.abs(pos.y - this.startPoint.y);
        const left = Math.min(pos.x, this.startPoint.x);
        const top = Math.min(pos.y, this.startPoint.y);

        this.previewElement.style.left = left + 'px';
        this.previewElement.style.top = top + 'px';
        this.previewElement.style.width = width + 'px';
        this.previewElement.style.height = height + 'px';
    }

    handleDrag(pos) {
        const selected = stateManager.getSelectedElements();
        if (selected.length === 0) return;

        selected.forEach((el, i) => {
            if (el.isLocked) return;

            let newX = pos.x - this.dragOffset.x;
            let newY = pos.y - this.dragOffset.y;

            // Snap to grid if enabled
            if (stateManager.settings.snapEnabled) {
                newX = MathUtils.snapToGrid(newX, stateManager.settings.gridSize);
                newY = MathUtils.snapToGrid(newY, stateManager.settings.gridSize);
            }

            // Constrain to canvas
            newX = MathUtils.clamp(newX, 0, stateManager.canvas.width - el.width);
            newY = MathUtils.clamp(newY, 0, stateManager.canvas.height - el.height);

            stateManager.updateElement(el.id, { x: newX, y: newY });
        });

        this.render();
    }

    handleResize(pos) {
        const selected = stateManager.getSelectedElements()[0];
        if (!selected || selected.isLocked) return;

        const minSize = 10;
        let newX = selected.x;
        let newY = selected.y;
        let newWidth = selected.width;
        let newHeight = selected.height;

        switch (this.currentHandle) {
            case 'se':
                newWidth = Math.max(minSize, pos.x - selected.x);
                newHeight = Math.max(minSize, pos.y - selected.y);
                break;
            case 'sw':
                newWidth = Math.max(minSize, selected.x + selected.width - pos.x);
                newHeight = Math.max(minSize, pos.y - selected.y);
                newX = Math.min(pos.x, selected.x + selected.width - minSize);
                break;
            case 'ne':
                newWidth = Math.max(minSize, pos.x - selected.x);
                newHeight = Math.max(minSize, selected.y + selected.height - pos.y);
                newY = Math.min(pos.y, selected.y + selected.height - minSize);
                break;
            case 'nw':
                newWidth = Math.max(minSize, selected.x + selected.width - pos.x);
                newHeight = Math.max(minSize, selected.y + selected.height - pos.y);
                newX = Math.min(pos.x, selected.x + selected.width - minSize);
                newY = Math.min(pos.y, selected.y + selected.height - minSize);
                break;
            case 'n':
                newHeight = Math.max(minSize, selected.y + selected.height - pos.y);
                newY = Math.min(pos.y, selected.y + selected.height - minSize);
                break;
            case 's':
                newHeight = Math.max(minSize, pos.y - selected.y);
                break;
            case 'e':
                newWidth = Math.max(minSize, pos.x - selected.x);
                break;
            case 'w':
                newWidth = Math.max(minSize, selected.x + selected.width - pos.x);
                newX = Math.min(pos.x, selected.x + selected.width - minSize);
                break;
        }

        stateManager.updateElement(selected.id, {
            x: newX,
            y: newY,
            width: newWidth,
            height: newHeight
        });

        this.render();
    }

    handleRotation(pos) {
        const selected = stateManager.getSelectedElements()[0];
        if (!selected || selected.isLocked) return;

        const centerX = selected.x + selected.width / 2;
        const centerY = selected.y + selected.height / 2;
        
        const angle = MathUtils.radToDeg(MathUtils.angleBetween(centerX, centerY, pos.x, pos.y)) + 90;
        
        stateManager.updateElement(selected.id, { rotation: angle });
        this.render();
    }

    handlePanning(e) {
        if (!this.panStartScroll || !this.panStartMouse) return;
        
        const deltaX = (e.clientX - this.panStartMouse.x);
        const deltaY = (e.clientY - this.panStartMouse.y);
        
        this.canvasContainer.scrollLeft = this.panStartScroll.x - deltaX;
        this.canvasContainer.scrollTop = this.panStartScroll.y - deltaY;
    }

    onMouseUp(e) {
        if (this.isDrawing && this.previewElement) {
            this.finishDrawing();
        }
        
        if (this.isDragging || this.isResizing || this.isRotating) {
            stateManager.saveToHistory('Transform');
        }

        if (this.isPanning) {
            this.isPanning = false;
            const tool = stateManager.getTool();
            if (tool === 'hand') {
                this.canvasContainer.classList.remove('grabbing');
                this.canvasContainer.classList.add('grab');
            }
        }

        if (this.isSelecting) {
            this.finishSelectionBox();
        }

        this.isDrawing = false;
        this.isDragging = false;
        this.isResizing = false;
        this.isRotating = false;
        this.isSelecting = false;
        this.currentHandle = null;
    }

    handleSelectionBox(pos) {
        if (!this.selectionBox) return;

        const x = Math.min(pos.x, this.selectionStart.x);
        const y = Math.min(pos.y, this.selectionStart.y);
        const width = Math.abs(pos.x - this.selectionStart.x);
        const height = Math.abs(pos.y - this.selectionStart.y);

        this.selectionBox.style.left = x + 'px';
        this.selectionBox.style.top = y + 'px';
        this.selectionBox.style.width = width + 'px';
        this.selectionBox.style.height = height + 'px';
    }

    finishSelectionBox() {
        if (!this.selectionBox) return;

        // Get selection box rect in canvas coordinates
        const boxRect = {
            x: parseFloat(this.selectionBox.style.left),
            y: parseFloat(this.selectionBox.style.top),
            width: parseFloat(this.selectionBox.style.width),
            height: parseFloat(this.selectionBox.style.height)
        };

        // Hide box
        this.selectionBox.style.display = 'none';

        // Select elements intersecting with box
        if (boxRect.width > 2 && boxRect.height > 2) {
            const elements = stateManager.getElements();
            elements.forEach(el => {
                if (!el.isVisible || el.isLocked) return;
                
                // Simple AABB intersection
                const intersect = !(
                    boxRect.x > el.x + el.width ||
                    boxRect.x + boxRect.width < el.x ||
                    boxRect.y > el.y + el.height ||
                    boxRect.y + boxRect.height < el.y
                );

                if (intersect) {
                    stateManager.selectElement(el.id, true); // true = append to selection
                }
            });
        }
    }

    finishDrawing() {
        const rect = this.previewElement.getBoundingClientRect();
        
        let x = parseInt(this.previewElement.style.left);
        let y = parseInt(this.previewElement.style.top);
        let width = parseInt(this.previewElement.style.width);
        let height = parseInt(this.previewElement.style.height);

        // Remove preview
        this.previewElement.remove();
        this.previewElement = null;

        const tool = stateManager.getTool();

        // Handle Text Tool Click-to-Create
        if (tool === 'text' && (width < 5 || height < 5)) {
            width = 100;
            height = 30;
            // Add default text element
            const element = ElementFactory.create(tool, {
                x, y, width, height,
                textContent: 'Type something',
                fontSize: 16
            });
            stateManager.addElement(element);
            stateManager.selectElement(element.id);
            this.selectTool('select');
            return;
        }

        // Only create if size is meaningful for other shapes
        if (width < 5 || height < 5) return;

        let type = tool;
        
        const element = ElementFactory.create(type, {
            x, y, width, height
        });

        stateManager.addElement(element);
        stateManager.selectElement(element.id);
        this.selectTool('select');
    }

    // ============ Canvas Utilities ============

    getCanvasPosition(e) {
        const rect = this.canvas.getBoundingClientRect();
        const zoom = stateManager.canvas.zoom;
        
        // Account for zoom level when calculating position
        const x = (e.clientX - rect.left) / zoom;
        const y = (e.clientY - rect.top) / zoom;
        
        return { x, y };
    }

    getElementAtPosition(x, y) {
        // Iterate in reverse to check top elements first
        const elements = stateManager.getElements();
        console.log('Checking click at:', x, y, 'Elements:', elements.length);
        for (let i = elements.length - 1; i >= 0; i--) {
            const el = elements[i];
            if (!el.isVisible) continue;
            console.log('Element:', el.id, 'at', el.x, el.y, el.width, el.height);
            if (MathUtils.pointInRect(x, y, { x: el.x, y: el.y, width: el.width, height: el.height })) {
                console.log('Found element:', el.id);
                return el;
            }
        }
        return null;
    }

    updateCoords(e) {
        const pos = this.getCanvasPosition(e);
        if (this.coordsDisplay) {
            this.coordsDisplay.textContent = `X: ${Math.round(pos.x)}, Y: ${Math.round(pos.y)}`;
        }
    }

    // ============ Zoom & Pan ============

    onWheel(e) {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            this.zoom(delta);
        }
    }

    zoom(delta) {
        const newZoom = MathUtils.clamp(stateManager.canvas.zoom + delta, 0.25, 4);
        this.zoomTo(newZoom);
    }

    zoomTo(level) {
        const newZoom = MathUtils.clamp(level, 0.25, 4);
        stateManager.updateCanvas({ zoom: newZoom });
        this.canvas.style.transform = `translate(-50%, -50%) scale(${newZoom})`;
        
        // Update zoom display
        const zoomPercentage = document.getElementById('zoom-percentage');
        if (zoomPercentage) {
            zoomPercentage.textContent = Math.round(newZoom * 100) + '%';
        }
        if (this.zoomLevel) {
            this.zoomLevel.textContent = Math.round(newZoom * 100) + '%';
        }
    }

    zoomToFit() {
        const containerRect = this.canvasContainer.getBoundingClientRect();
        const canvasWidth = stateManager.canvas.width;
        const canvasHeight = stateManager.canvas.height;
        
        const scaleX = (containerRect.width - 80) / canvasWidth;
        const scaleY = (containerRect.height - 80) / canvasHeight;
        const newZoom = Math.min(scaleX, scaleY, 1);
        
        this.zoomTo(newZoom);
    }

    // ============ Rendering ============

    render() {
        // Clear existing elements
        this.canvas.querySelectorAll('.element').forEach(el => el.remove());

        // Render each element
        const elements = stateManager.getElements();
        elements.forEach(el => {
            if (!el.isVisible) return;
            
            const dom = this.createElementDOM(el);
            this.canvas.appendChild(dom);
            el.domElement = dom;
        });

        // Update selection UI
        this.updateSelectionUI();
    }

    createElementDOM(element) {
        const div = document.createElement('div');
        div.className = `element ${element.type}`;
        div.id = `element-${element.id}`;
        div.dataset.id = element.id;

        // Position and size
        div.style.left = element.x + 'px';
        div.style.top = element.y + 'px';
        div.style.width = element.width + 'px';
        div.style.height = element.height + 'px';
        div.style.zIndex = element.zIndex;
        div.style.opacity = element.opacity;

        // Rotation
        if (element.rotation) {
            div.style.transform = `rotate(${element.rotation}deg)`;
        }

        // Type-specific styling
        if (element.type === 'rectangle' || element.type === 'circle') {
            div.style.setProperty('--fill-color', element.fillColor);
            div.style.setProperty('--stroke-color', element.strokeColor);
            div.style.setProperty('--stroke-width', element.strokeWidth + 'px');
            div.style.backgroundColor = element.fillColor;
            div.style.border = `${element.strokeWidth}px solid ${element.strokeColor}`;
            
            if (element.type === 'rectangle') {
                if (element.independentCorners) {
                    div.style.borderRadius = `${element.radiusTL || 0}px ${element.radiusTR || 0}px ${element.radiusBR || 0}px ${element.radiusBL || 0}px`;
                } else {
                    div.style.borderRadius = element.cornerRadius + 'px';
                }
            }
        } else if (element.type === 'triangle') {
            div.style.setProperty('--fill-color', element.fillColor);
            div.style.setProperty('--stroke-color', element.strokeColor);
            div.style.backgroundColor = element.fillColor;
        } else if (element.type === 'star') {
            div.style.setProperty('--fill-color', element.fillColor);
            div.style.backgroundColor = element.fillColor;
        } else if (element.type === 'text') {
            div.style.setProperty('--font-family', element.fontFamily);
            div.style.setProperty('--font-size', element.fontSize + 'px');
            div.style.fontFamily = element.fontFamily;
            div.style.fontSize = element.fontSize + 'px';
            div.style.color = element.fillColor;
            div.style.textAlign = element.textAlign;
            div.textContent = element.textContent;
            div.style.whiteSpace = 'nowrap'; // Text specific fix
        } else if (element.type === 'line') {
            div.style.backgroundColor = element.strokeColor;
            div.style.height = element.strokeWidth + 'px';
        }

        // Selection state
        if (stateManager.isSelected(element.id)) {
            div.classList.add('selected');
        }

        // Locked state
        if (element.isLocked) {
            div.classList.add('locked');
        }

        return div;
    }

    updateSelectionUI() {
        // Remove existing handles
        this.canvas.querySelectorAll('.resize-handle, .rotation-handle, .rotation-line').forEach(el => el.remove());
        
        // Remove selected class from all
        this.canvas.querySelectorAll('.element.selected').forEach(el => el.classList.remove('selected'));

        const selected = stateManager.getSelectedElements();
        
        selected.forEach(el => {
            const dom = document.getElementById(`element-${el.id}`);
            if (dom) {
                dom.classList.add('selected');
                
                // Only show handles for single selection
                if (selected.length === 1 && !el.isLocked) {
                    this.addResizeHandles(dom);
                    this.addRotationHandle(dom);
                }
            }
        });
    }

    addResizeHandles(element) {
        const handles = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
        handles.forEach(pos => {
            const handle = document.createElement('div');
            handle.className = `resize-handle ${pos}`;
            handle.dataset.handle = pos;
            element.appendChild(handle);
        });
    }

    addRotationHandle(element) {
        const line = document.createElement('div');
        line.className = 'rotation-line';
        element.appendChild(line);

        const handle = document.createElement('div');
        handle.className = 'rotation-handle';
        element.appendChild(handle);
    }

    updateSelectedCount(count) {
        if (this.selectedCountDisplay) {
            this.selectedCountDisplay.textContent = count === 0 
                ? 'No selection' 
                : count === 1 
                    ? '1 element selected' 
                    : `${count} elements selected`;
        }
    }

    // ============ Layers Panel ============

    renderLayers() {
        if (!this.layersList) return;

        this.layersList.innerHTML = '';
        const elements = stateManager.getElements();

        if (elements.length === 0) {
            this.layersList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-layer-group"></i>
                    <p>No layers yet</p>
                </div>
            `;
            return;
        }

        // Reverse order for visual hierarchy (top layer first)
        [...elements].reverse().forEach((el, index) => {
            const item = document.createElement('div');
            item.className = 'layer-item';
            item.draggable = true;
            item.dataset.id = el.id;
            item.dataset.index = index; // Display index (0 is top)
            
            if (stateManager.isSelected(el.id)) {
                item.classList.add('selected');
            }

            const icon = this.getLayerIcon(el.type);
            
            item.innerHTML = `
                <span class="layer-icon"><i class="${icon}"></i></span>
                <span class="layer-color" style="background-color: ${el.fillColor}"></span>
                <span class="layer-name">${el.name || el.type}</span>
                <div class="layer-actions">
                    <button class="layer-action-btn ${el.isVisible ? 'active' : 'hidden-layer'}" data-action="visibility" title="Toggle Visibility">
                        <i class="fas fa-${el.isVisible ? 'eye' : 'eye-slash'}"></i>
                    </button>
                    <button class="layer-action-btn ${el.isLocked ? 'active' : ''}" data-action="lock" title="Toggle Lock">
                        <i class="fas fa-${el.isLocked ? 'lock' : 'unlock'}"></i>
                    </button>
                </div>
            `;

            // Click to select
            item.addEventListener('click', (e) => {
                if (e.target.closest('.layer-action-btn')) return;
                stateManager.selectElement(el.id, e.shiftKey);
            });

            // Visibility toggle
            item.querySelector('[data-action="visibility"]').addEventListener('click', () => {
                stateManager.updateElement(el.id, { isVisible: !el.isVisible });
                this.render();
                this.renderLayers();
            });

            // Lock toggle
            item.querySelector('[data-action="lock"]').addEventListener('click', () => {
                stateManager.updateElement(el.id, { isLocked: !el.isLocked });
                this.render();
                this.renderLayers();
            });

            // Drag and Drop Events
            item.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', index); // Display index
                e.dataTransfer.effectAllowed = 'move';
                item.classList.add('dragging');
            });

            item.addEventListener('dragend', () => {
                item.classList.remove('dragging');
                document.querySelectorAll('.layer-item').forEach(el => {
                    el.classList.remove('drag-over', 'drag-over-bottom');
                });
            });

            item.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                
                const rect = item.getBoundingClientRect();
                const midY = rect.top + rect.height / 2;
                
                item.classList.remove('drag-over', 'drag-over-bottom');
                if (e.clientY < midY) {
                    item.classList.add('drag-over');
                } else {
                    item.classList.add('drag-over-bottom');
                }
            });

            item.addEventListener('dragleave', () => {
                item.classList.remove('drag-over', 'drag-over-bottom');
            });

            item.addEventListener('drop', (e) => {
                e.preventDefault();
                const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
                const toIndex = index;
                
                // Determine actual target index based on drop position (top vs bottom)
                const rect = item.getBoundingClientRect();
                const midY = rect.top + rect.height / 2;
                const dropAfter = e.clientY >= midY;
                
                let targetIndex = toIndex;
                if (dropAfter && fromIndex < toIndex) {
                    // Already moving down, no adjustment needed
                } else if (dropAfter && fromIndex > toIndex) {
                    targetIndex += 1;
                }
                
                if (fromIndex !== targetIndex) {
                    stateManager.reorderLayer(fromIndex, targetIndex);
                }
            });

            this.layersList.appendChild(item);
        });
    }

    setupPanelResizing() {
        const leftHandle = document.getElementById('resize-left');
        const rightHandle = document.getElementById('resize-right');
        
        let isResizingLeft = false;
        let isResizingRight = false;

        if (leftHandle) {
            leftHandle.addEventListener('mousedown', (e) => {
                isResizingLeft = true;
                leftHandle.classList.add('active');
                e.preventDefault();
            });
        }

        if (rightHandle) {
            rightHandle.addEventListener('mousedown', (e) => {
                isResizingRight = true;
                rightHandle.classList.add('active');
                e.preventDefault();
            });
        }

        document.addEventListener('mousemove', (e) => {
            if (!isResizingLeft && !isResizingRight) return;

            if (isResizingLeft) {
                const width = Math.max(200, Math.min(e.clientX, 400));
                document.documentElement.style.setProperty('--left-panel-width', `${width}px`);
            }

            if (isResizingRight) {
                const width = Math.max(240, Math.min(window.innerWidth - e.clientX, 500));
                document.documentElement.style.setProperty('--right-panel-width', `${width}px`);
            }
        });

        document.addEventListener('mouseup', () => {
            if (isResizingLeft) {
                isResizingLeft = false;
                if (leftHandle) leftHandle.classList.remove('active');
            }
            if (isResizingRight) {
                isResizingRight = false;
                if (rightHandle) rightHandle.classList.remove('active');
            }
        });
    }

    getLayerIcon(type) {
        switch (type) {
            case 'rectangle': return 'fas fa-square';
            case 'circle': return 'fas fa-circle';
            case 'text': return 'fas fa-font';
            case 'line': return 'fas fa-minus';
            case 'triangle': return 'fas fa-play';
            case 'star': return 'fas fa-star';
            default: return 'fas fa-shapes';
        }
    }

    // ============ Properties Panel ============

    updatePropertiesPanel() {
        if (!this.propertiesContainer) return;

        const selected = stateManager.getSelectedElements();
        
        if (selected.length === 0) {
            this.propertiesContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-hand-pointer"></i>
                    <p>Select an element to edit properties</p>
                </div>
            `;
            return;
        }

        const el = selected[0]; // Edit first selected element

        this.propertiesContainer.innerHTML = `
            <!-- Alignment Toolbar -->
            <div class="property-group" style="padding: 4px;">
                <div class="align-buttons" style="justify-content: space-between; width: 100%;">
                    <button class="align-btn" data-align="left" title="Align Left"><i class="fas fa-align-left"></i></button>
                    <button class="align-btn" data-align="center" title="Align Horizontal Center"><i class="fas fa-align-center"></i></button>
                    <button class="align-btn" data-align="right" title="Align Right"><i class="fas fa-align-right"></i></button>
                    <button class="align-btn" data-align="top" title="Align Top"><i class="fas fa-align-justify" style="transform: rotate(-90deg)"></i></button>
                    <button class="align-btn" data-align="middle" title="Align Vertical Center"><i class="fas fa-align-center" style="transform: rotate(90deg)"></i></button>
                    <button class="align-btn" data-align="bottom" title="Align Bottom"><i class="fas fa-align-left" style="transform: rotate(-90deg)"></i></button>
                </div>
            </div>

            <div class="property-group">
                <!-- X and Y -->
                <div class="property-row">
                    <div class="property-col-half">
                        <label class="small-label">X</label>
                        <input type="number" id="prop-x" class="property-input compact" value="${Math.round(el.x)}" step="1">
                    </div>
                    <div class="property-col-half">
                        <label class="small-label">Y</label>
                        <input type="number" id="prop-y" class="property-input compact" value="${Math.round(el.y)}" step="1">
                    </div>
                </div>
                
                <!-- Width and Height -->
                <div class="property-row">
                    <div class="property-col-half">
                        <label class="small-label">W</label>
                        <input type="number" id="prop-width" class="property-input compact" value="${Math.round(el.width)}" step="1">
                    </div>
                    <div class="property-col-half">
                        <label class="small-label">H</label>
                        <input type="number" id="prop-height" class="property-input compact" value="${Math.round(el.height)}" step="1">
                    </div>
                </div>

                <!-- Rotation -->
                <div class="property-row">
                    <label class="small-label" style="width: 60px;">Rotation</label>
                    <input type="number" id="prop-rotation" class="property-input compact" value="${Math.round(el.rotation || 0)}" style="flex: 1;">
                    <span class="property-unit">°</span>
                </div>
                
                <!-- Action Buttons (Rotate/Flip) -->
                <div class="property-row" style="justify-content: space-between; margin-top: 8px;">
                    <button class="icon-btn" id="btn-rotate-90" title="Rotate 90°" style="flex: 1; margin-right: 4px;"><i class="fas fa-redo"></i> 90°</button>
                    <button class="icon-btn" id="btn-flip-h" title="Flip Horizontal" style="flex: 1; margin: 0 4px;"><i class="fas fa-arrows-alt-h"></i></button>
                    <button class="icon-btn" id="btn-flip-v" title="Flip Vertical" style="flex: 1; margin-left: 4px;"><i class="fas fa-arrows-alt-v"></i></button>
                </div>

                ${el.type === 'rectangle' ? `
                <!-- Corner Radius -->
                <div class="property-row">
                    <div class="property-col-half" style="flex: 1;">
                        <label class="small-label"><i class="far fa-square"></i></label>
                        <input type="number" id="prop-radius" class="property-input compact" value="${el.cornerRadius || 0}" ${el.independentCorners ? 'disabled' : ''}>
                    </div>
                    <div class="property-col-quarter" style="flex: 0 0 30px;">
                        <button class="icon-btn ${el.independentCorners ? 'active' : ''}" id="btn-independent-corners" title="Independent Corners">
                            <i class="fas fa-expand"></i>
                        </button>
                    </div>
                </div>
                ${el.independentCorners ? `
                <div class="property-row">
                    <div class="property-col-half">
                        <label class="small-label" style="width: 20px; font-size: 10px;">TL</label>
                        <input type="number" id="prop-radius-tl" class="property-input compact" value="${el.radiusTL || el.cornerRadius || 0}" title="Top Left">
                    </div>
                    <div class="property-col-half">
                        <label class="small-label" style="width: 20px; font-size: 10px;">TR</label>
                        <input type="number" id="prop-radius-tr" class="property-input compact" value="${el.radiusTR || el.cornerRadius || 0}" title="Top Right">
                    </div>
                </div>
                <div class="property-row">
                    <div class="property-col-half">
                        <label class="small-label" style="width: 20px; font-size: 10px;">BR</label>
                        <input type="number" id="prop-radius-br" class="property-input compact" value="${el.radiusBR || el.cornerRadius || 0}" title="Bottom Right">
                    </div>
                    <div class="property-col-half">
                        <label class="small-label" style="width: 20px; font-size: 10px;">BL</label>
                        <input type="number" id="prop-radius-bl" class="property-input compact" value="${el.radiusBL || el.cornerRadius || 0}" title="Bottom Left">
                    </div>
                </div>
                ` : ''}
                ` : ''}
            </div>

            <div class="property-group">
                <h4>Fill & Stroke</h4>
                ${el.type === 'rectangle' || el.type === 'circle' || el.type === 'text' ? `
                <div class="property-row">
                    <div class="color-preview-box" style="background-color: ${el.fillColor}; cursor: pointer;" id="fill-color-preview"></div>
                    <label>Fill</label>
                    <input type="text" id="prop-fill-hex" class="property-hex" value="${el.fillColor}">
                    <input type="color" id="prop-fill-color" class="property-color" value="${el.fillColor}" style="width:0; height:0; opacity:0; position:absolute;">
                </div>
                ` : ''}
                
                ${el.type === 'rectangle' || el.type === 'circle' || el.type === 'line' ? `
                <div class="property-row">
                    <div class="color-preview-box" style="background-color: ${el.strokeColor}; cursor: pointer;" id="stroke-color-preview"></div>
                    <label>Stroke</label>
                    <input type="text" id="prop-stroke-hex" class="property-hex" value="${el.strokeColor}">
                    <input type="color" id="prop-stroke-color" class="property-color" value="${el.strokeColor}" style="width:0; height:0; opacity:0; position:absolute;">
                </div>
                <div class="property-row">
                    <label>Width</label>
                    <input type="range" id="prop-stroke-width" class="property-range" value="${el.strokeWidth}" min="0" max="20">
                    <span class="property-value">${el.strokeWidth}px</span>
                </div>
                ` : ''}

                <div class="property-row">
                    <label>Opacity</label>
                    <input type="range" id="prop-opacity" class="property-range" value="${el.opacity * 100}" min="0" max="100">
                    <span class="property-value">${Math.round(el.opacity * 100)}%</span>
                </div>
            </div>
            
            ${el.type === 'text' ? `
            <div class="property-group">
                <h4>Text</h4>
                <div class="property-row">
                    <textarea id="prop-text-content" class="property-textarea">${el.textContent}</textarea>
                </div>
                <div class="property-row">
                    <label>Size</label>
                    <input type="number" id="prop-font-size" class="property-input" value="${el.fontSize}">
                </div>
                <div class="property-row">
                    <label>Align</label>
                    <div class="align-buttons">
                        <button class="align-btn ${el.textAlign === 'left' ? 'active' : ''}" data-align="left"><i class="fas fa-align-left"></i></button>
                        <button class="align-btn ${el.textAlign === 'center' ? 'active' : ''}" data-align="center"><i class="fas fa-align-center"></i></button>
                        <button class="align-btn ${el.textAlign === 'right' ? 'active' : ''}" data-align="right"><i class="fas fa-align-right"></i></button>
                    </div>
                </div>
            </div>
            ` : ''}
        `;

        this.setupPropertyListeners(el);
    }

    setupPropertyListeners(element) {
        const bindInput = (id, property, parser = parseFloat) => {
            const input = document.getElementById(id);
            if (input) {
                input.addEventListener('change', () => {
                    const value = parser(input.value);
                    stateManager.updateElement(element.id, { [property]: value });
                    stateManager.saveToHistory(`Change ${property}`);
                    this.render();
                });
            }
        };

        // Position and size
        bindInput('prop-x', 'x');
        bindInput('prop-y', 'y');
        bindInput('prop-width', 'width');
        bindInput('prop-height', 'height');
        bindInput('prop-rotation', 'rotation');

        // Rotation buttons
        document.getElementById('btn-rotate-90')?.addEventListener('click', () => {
            const current = element.rotation || 0;
            stateManager.updateElement(element.id, { rotation: current + 90 });
            this.render();
            this.updatePropertiesPanel();
        });

        // Toggle independent corners
        const btnIndependent = document.getElementById('btn-independent-corners');
        if (btnIndependent) {
            btnIndependent.addEventListener('click', () => {
                const isIndependent = !element.independentCorners;
                const update = { independentCorners: isIndependent };
                
                if (isIndependent) {
                    // Initialize corners with current uniform radius
                    const r = element.cornerRadius || 0;
                    update.radiusTL = element.radiusTL || r;
                    update.radiusTR = element.radiusTR || r;
                    update.radiusBR = element.radiusBR || r;
                    update.radiusBL = element.radiusBL || r;
                }
                
                stateManager.updateElement(element.id, update);
                this.render();
                this.updatePropertiesPanel();
            });
        }

        // Independent Corner Inputs
        ['tl', 'tr', 'br', 'bl'].forEach(corner => {
            const propName = `radius${corner.toUpperCase()}`;
            const id = `prop-radius-${corner}`;
            bindInput(id, propName, parseInt);
        });

        // Uniform Corner Radius
        bindInput('prop-radius', 'cornerRadius', (v) => parseInt(v) || 0);

        // Alignment Toolbar buttons
        document.querySelectorAll('.align-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const alignType = btn.dataset.align;
                if (['left', 'center', 'right', 'top', 'middle', 'bottom'].includes(alignType)) {
                     const canvasW = stateManager.canvas.width;
                     const canvasH = stateManager.canvas.height;
                     let update = {};
                     
                     if (alignType === 'left') update.x = 0;
                     if (alignType === 'right') update.x = canvasW - element.width;
                     if (alignType === 'center') update.x = (canvasW - element.width) / 2;
                     if (alignType === 'top') update.y = 0;
                     if (alignType === 'bottom') update.y = canvasH - element.height;
                     if (alignType === 'middle') update.y = (canvasH - element.height) / 2;
                     
                     if (Object.keys(update).length > 0) {
                         stateManager.updateElement(element.id, update);
                         this.render();
                         this.updatePropertiesPanel(); // Update input values
                     }
                }
            });
        });

        // Colors
        const bindColor = (type) => {
            const picker = document.getElementById(`prop-${type}-color`);
            const hex = document.getElementById(`prop-${type}-hex`);
            const preview = document.getElementById(`${type}-color-preview`);
            const propName = `${type}Color`;

            if (preview && picker) {
                preview.addEventListener('click', () => picker.click());
            }

            if (picker) {
                picker.addEventListener('input', () => {
                    stateManager.updateElement(element.id, { [propName]: picker.value });
                    if (hex) hex.value = picker.value;
                    if (preview) preview.style.backgroundColor = picker.value;
                    this.render();
                });
                picker.addEventListener('change', () => stateManager.saveToHistory(`Change ${type} color`));
            }
        };

        bindColor('fill');
        bindColor('stroke');

        // Stroke width with display update
        const strokeWidth = document.getElementById('prop-stroke-width');
        const strokeWidthDisplay = strokeWidth?.nextElementSibling;
        if (strokeWidth) {
            strokeWidth.addEventListener('input', () => {
                const value = parseFloat(strokeWidth.value);
                stateManager.updateElement(element.id, { strokeWidth: value });
                if (strokeWidthDisplay) strokeWidthDisplay.textContent = value + 'px';
                this.render();
            });
            strokeWidth.addEventListener('change', () => stateManager.saveToHistory('Change stroke width'));
        }

        // Opacity with display update
        const opacity = document.getElementById('prop-opacity');
        const opacityDisplay = opacity?.nextElementSibling;
        if (opacity) {
            opacity.addEventListener('input', () => {
                const value = parseFloat(opacity.value) / 100;
                stateManager.updateElement(element.id, { opacity: value });
                if (opacityDisplay) opacityDisplay.textContent = Math.round(value * 100) + '%';
                this.render();
            });
            opacity.addEventListener('change', () => stateManager.saveToHistory('Change opacity'));
        }

        // Text properties
        if (element.type === 'text') {
            const textContent = document.getElementById('prop-text-content');
            if (textContent) {
                textContent.addEventListener('input', () => {
                    stateManager.updateElement(element.id, { textContent: textContent.value });
                    this.render();
                });
            }

            const fontFamily = document.getElementById('prop-font-family');
            if (fontFamily) {
                fontFamily.addEventListener('change', () => {
                    stateManager.updateElement(element.id, { fontFamily: fontFamily.value });
                    this.render();
                });
            }

            bindInput('prop-font-size', 'fontSize', parseInt);
            
            // Text alignment buttons
            document.querySelectorAll('.align-btn').forEach(btn => {
                // Check if this is text align button
                const align = btn.dataset.align;
                if (['left', 'center', 'right'].includes(align) && btn.closest('.property-group').querySelector('h4').textContent === 'Text') {
                    btn.addEventListener('click', () => {
                        stateManager.updateElement(element.id, { textAlign: align });
                        this.render();
                        this.updatePropertiesPanel();
                    });
                }
            });
        }
    }

    // ============ Context Menu ============

    showContextMenu(e) {
        e.preventDefault();
        
        const pos = this.getCanvasPosition(e);
        const clickedElement = this.getElementAtPosition(pos.x, pos.y);
        
        if (clickedElement && !stateManager.isSelected(clickedElement.id)) {
            stateManager.selectElement(clickedElement.id);
        }

        if (!this.contextMenu) return;

        this.contextMenu.style.left = e.clientX + 'px';
        this.contextMenu.style.top = e.clientY + 'px';
        this.contextMenu.classList.add('visible');
    }

    hideContextMenu() {
        if (this.contextMenu) {
            this.contextMenu.classList.remove('visible');
        }
    }

    // ============ Export Functions ============

    exportJSON() {
        const json = stateManager.exportJSON();
        DOMUtils.downloadFile(json, 'design.json', 'application/json');
        eventBus.emit(Events.NOTIFICATION, { type: 'success', message: 'Exported as JSON!' });
    }

    exportHTML() {
        const html = stateManager.exportHTML();
        DOMUtils.downloadFile(html, 'design.html', 'text/html');
        eventBus.emit(Events.NOTIFICATION, { type: 'success', message: 'Exported as HTML!' });
    }

    exportPNG() {
        // For PNG export, we'd need html2canvas library
        // For now, show a notification
        eventBus.emit(Events.NOTIFICATION, { type: 'info', message: 'PNG export requires html2canvas library' });
    }

    // ============ Notifications ============

    showNotification(type, message) {
        // Remove existing notification
        const existing = document.querySelector('.notification');
        if (existing) existing.remove();

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;
        document.body.appendChild(notification);

        // Animate in
        requestAnimationFrame(() => {
            notification.classList.add('visible');
        });

        // Remove after 3 seconds
        setTimeout(() => {
            notification.classList.remove('visible');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
}

// ============ Initialize Application ============

document.addEventListener('DOMContentLoaded', () => {
    window.app = new FigmaClone();
    
    // Document Title Editing Logic
    const docTitle = document.getElementById('doc-title');
    if (docTitle) {
        docTitle.addEventListener('keydown', (e) => {
            e.stopPropagation(); // Prevent shortcuts
            if (e.key === 'Enter') {
                e.preventDefault();
                docTitle.blur();
            }
        });
        
        docTitle.addEventListener('blur', () => {
            const newTitle = docTitle.textContent.trim();
            if(!newTitle) {
                docTitle.textContent = 'Untitled';
            }
            // Could save to project metadata here
        });
    }
});
