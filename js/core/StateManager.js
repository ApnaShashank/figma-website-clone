/**
 * ====================================
 * FIGMA CLONE - STATE MANAGER
 * Central state management system
 * ====================================
 */

import { eventBus, Events } from './EventBus.js';

class StateManager {
    constructor() {
        // Elements state
        this.elements = [];
        this.selectedIds = new Set();
        
        // Tool state
        this.currentTool = 'select';
        
        // Canvas state
        this.canvas = {
            zoom: 1,
            offsetX: 0,
            offsetY: 0,
            width: 1200,
            height: 800
        };
        
        // Settings
        this.settings = {
            gridEnabled: true,
            snapEnabled: true,
            rulersEnabled: false,
            gridSize: 20
        };
        
        // History for undo/redo
        this.history = [];
        this.historyIndex = -1;
        this.maxHistory = 100;
        
        // Clipboard
        this.clipboard = [];
        
        // Counter for unique IDs
        this.idCounter = 0;
    }

    /**
     * Generate unique element ID
     */
    generateId() {
        return `elem_${Date.now()}_${++this.idCounter}`;
    }

    /**
     * Get all elements
     */
    getElements() {
        return this.elements;
    }

    /**
     * Get element by ID
     */
    getElementById(id) {
        return this.elements.find(el => el.id === id);
    }

    /**
     * Get selected elements
     */
    getSelectedElements() {
        return this.elements.filter(el => this.selectedIds.has(el.id));
    }

    /**
     * Add element to state
     */
    addElement(element) {
        element.id = element.id || this.generateId();
        element.zIndex = this.elements.length;
        this.elements.push(element);
        this.saveToHistory('Add ' + element.type);
        eventBus.emit(Events.ELEMENT_CREATED, element);
        eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
        return element;
    }

    /**
     * Update element properties
     */
    updateElement(id, updates) {
        const element = this.getElementById(id);
        if (element) {
            Object.assign(element, updates);
            eventBus.emit(Events.ELEMENT_UPDATED, element);
            eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
        }
        return element;
    }

    /**
     * Delete element by ID
     */
    deleteElement(id) {
        const index = this.elements.findIndex(el => el.id === id);
        if (index !== -1) {
            const element = this.elements.splice(index, 1)[0];
            this.selectedIds.delete(id);
            this.saveToHistory('Delete ' + element.type);
            eventBus.emit(Events.ELEMENT_DELETED, element);
            eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
            eventBus.emit(Events.SELECTION_CHANGED, this.getSelectedElements());
        }
    }

    /**
     * Delete selected elements
     */
    deleteSelected() {
        if (this.selectedIds.size === 0) return;
        
        const toDelete = Array.from(this.selectedIds);
        toDelete.forEach(id => {
            const index = this.elements.findIndex(el => el.id === id);
            if (index !== -1) {
                this.elements.splice(index, 1);
            }
        });
        
        this.selectedIds.clear();
        this.saveToHistory('Delete elements');
        eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
        eventBus.emit(Events.SELECTION_CHANGED, []);
    }

    /**
     * Select element
     */
    selectElement(id, multiple = false) {
        if (!multiple) {
            this.selectedIds.clear();
        }
        
        if (id) {
            this.selectedIds.add(id);
            eventBus.emit(Events.ELEMENT_SELECTED, this.getElementById(id));
        }
        
        eventBus.emit(Events.SELECTION_CHANGED, this.getSelectedElements());
    }

    /**
     * Deselect element
     */
    deselectElement(id) {
        if (id) {
            this.selectedIds.delete(id);
        } else {
            this.selectedIds.clear();
        }
        eventBus.emit(Events.SELECTION_CHANGED, this.getSelectedElements());
    }

    /**
     * Toggle element selection (for shift-click)
     */
    toggleSelection(id) {
        if (this.selectedIds.has(id)) {
            this.selectedIds.delete(id);
        } else {
            this.selectedIds.add(id);
        }
        eventBus.emit(Events.SELECTION_CHANGED, this.getSelectedElements());
    }

    /**
     * Select all elements
     */
    selectAll() {
        this.elements.forEach(el => {
            if (!el.isLocked) {
                this.selectedIds.add(el.id);
            }
        });
        eventBus.emit(Events.SELECTION_CHANGED, this.getSelectedElements());
    }

    /**
     * Clear selection
     */
    clearSelection() {
        this.selectedIds.clear();
        eventBus.emit(Events.SELECTION_CHANGED, []);
    }

    /**
     * Check if element is selected
     */
    isSelected(id) {
        return this.selectedIds.has(id);
    }

    /**
     * Set current tool
     */
    setTool(tool) {
        this.currentTool = tool;
        eventBus.emit(Events.TOOL_CHANGED, tool);
    }

    /**
     * Get current tool
     */
    getTool() {
        return this.currentTool;
    }

    /**
     * Update canvas settings
     */
    updateCanvas(updates) {
        Object.assign(this.canvas, updates);
        eventBus.emit(Events.CANVAS_ZOOM, this.canvas);
    }

    /**
     * Update settings
     */
    updateSettings(updates) {
        Object.assign(this.settings, updates);
    }

    /**
     * Move element in z-order
     */
    moveElementZIndex(id, direction) {
        const element = this.getElementById(id);
        if (!element) return;

        const currentIndex = this.elements.indexOf(element);
        let newIndex;

        if (direction === 'front') {
            newIndex = this.elements.length - 1;
        } else if (direction === 'back') {
            newIndex = 0;
        } else if (direction === 'up') {
            newIndex = Math.min(currentIndex + 1, this.elements.length - 1);
        } else if (direction === 'down') {
            newIndex = Math.max(currentIndex - 1, 0);
        }

        if (newIndex !== currentIndex) {
            this.elements.splice(currentIndex, 1);
            this.elements.splice(newIndex, 0, element);
            
            // Update zIndex values
            this.elements.forEach((el, i) => {
                el.zIndex = i;
            });
            
            this.saveToHistory('Reorder layers');
            eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
            eventBus.emit(Events.LAYERS_UPDATED, this.elements);
        }
    }

    /**
     * Reorder layer to specific index (for drag and drop)
     */
    reorderLayer(fromIndex, toIndex) {
        if (fromIndex === toIndex) return;
        if (fromIndex < 0 || fromIndex >= this.elements.length) return;
        if (toIndex < 0 || toIndex >= this.elements.length) return;

        // Note: layers list is reversed (top element is last in array)
        // Convert UI indices (0 is top) to array indices (last is top)
        const fromArrIndex = this.elements.length - 1 - fromIndex;
        const toArrIndex = this.elements.length - 1 - toIndex;

        const element = this.elements[fromArrIndex];
        this.elements.splice(fromArrIndex, 1);
        this.elements.splice(toArrIndex, 0, element);

        // Update zIndex values
        this.elements.forEach((el, i) => {
            el.zIndex = i;
        });

        this.saveToHistory('Reorder layers');
        eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
        eventBus.emit(Events.LAYERS_UPDATED, this.elements);
    }

    /**
     * Copy selected elements to clipboard
     */
    copySelected() {
        this.clipboard = this.getSelectedElements().map(el => ({
            ...el,
            id: null // Will generate new ID on paste
        }));
    }

    /**
     * Paste from clipboard
     */
    paste() {
        if (this.clipboard.length === 0) return;

        const offset = 20; // Offset pasted elements
        const newElements = [];

        this.clipboard.forEach(el => {
            const newElement = {
                ...el,
                id: this.generateId(),
                x: el.x + offset,
                y: el.y + offset
            };
            this.elements.push(newElement);
            newElements.push(newElement);
        });

        // Select pasted elements
        this.clearSelection();
        newElements.forEach(el => this.selectedIds.add(el.id));

        this.saveToHistory('Paste elements');
        eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
        eventBus.emit(Events.SELECTION_CHANGED, this.getSelectedElements());
    }

    /**
     * Duplicate selected elements
     */
    duplicateSelected() {
        this.copySelected();
        this.paste();
    }

    /**
     * Group selected elements
     */
    groupSelected() {
        const selected = this.getSelectedElements();
        if (selected.length < 2) {
            eventBus.emit(Events.NOTIFICATION, { type: 'warning', message: 'Select at least 2 elements to group' });
            return null;
        }

        // Calculate bounding box of all selected elements
        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;

        selected.forEach(el => {
            minX = Math.min(minX, el.x);
            minY = Math.min(minY, el.y);
            maxX = Math.max(maxX, el.x + el.width);
            maxY = Math.max(maxY, el.y + el.height);
        });

        // Create group element
        const group = {
            id: this.generateId(),
            type: 'group',
            name: 'Group',
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY,
            rotation: 0,
            opacity: 1,
            isVisible: true,
            isLocked: false,
            zIndex: Math.max(...selected.map(el => el.zIndex)),
            children: selected.map(el => el.id)
        };

        // Update child elements to be relative to group
        selected.forEach(el => {
            el.parentId = group.id;
            el.relativeX = el.x - minX;
            el.relativeY = el.y - minY;
        });

        // Add group to elements
        this.elements.push(group);

        // Clear selection and select group
        this.clearSelection();
        this.selectElement(group.id);

        this.saveToHistory('Group elements');
        eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
        eventBus.emit(Events.NOTIFICATION, { type: 'success', message: 'Elements grouped' });

        return group;
    }

    /**
     * Ungroup selected group
     */
    ungroupSelected() {
        const selected = this.getSelectedElements();
        const groups = selected.filter(el => el.type === 'group');

        if (groups.length === 0) {
            eventBus.emit(Events.NOTIFICATION, { type: 'warning', message: 'Select a group to ungroup' });
            return;
        }

        const newSelection = [];

        groups.forEach(group => {
            // Find and restore child elements
            const children = this.elements.filter(el => el.parentId === group.id);
            
            children.forEach(child => {
                // Reset absolute positions
                child.x = group.x + child.relativeX;
                child.y = group.y + child.relativeY;
                delete child.parentId;
                delete child.relativeX;
                delete child.relativeY;
                newSelection.push(child.id);
            });

            // Remove group element
            const index = this.elements.findIndex(el => el.id === group.id);
            if (index !== -1) {
                this.elements.splice(index, 1);
            }
        });

        // Select ungrouped elements
        this.clearSelection();
        newSelection.forEach(id => this.selectedIds.add(id));

        this.saveToHistory('Ungroup elements');
        eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
        eventBus.emit(Events.SELECTION_CHANGED, this.getSelectedElements());
        eventBus.emit(Events.NOTIFICATION, { type: 'success', message: 'Elements ungrouped' });
    }

    /**
     * Align selected elements
     * @param {string} alignment - left, center, right, top, middle, bottom
     */
    alignSelected(alignment) {
        const selected = this.getSelectedElements();
        if (selected.length < 2) return;

        // Calculate bounding box
        let minX = Math.min(...selected.map(el => el.x));
        let maxX = Math.max(...selected.map(el => el.x + el.width));
        let minY = Math.min(...selected.map(el => el.y));
        let maxY = Math.max(...selected.map(el => el.y + el.height));
        let centerX = (minX + maxX) / 2;
        let centerY = (minY + maxY) / 2;

        selected.forEach(el => {
            switch (alignment) {
                case 'left':
                    el.x = minX;
                    break;
                case 'center':
                    el.x = centerX - el.width / 2;
                    break;
                case 'right':
                    el.x = maxX - el.width;
                    break;
                case 'top':
                    el.y = minY;
                    break;
                case 'middle':
                    el.y = centerY - el.height / 2;
                    break;
                case 'bottom':
                    el.y = maxY - el.height;
                    break;
            }
            this.updateElement(el.id, { x: el.x, y: el.y });
        });

        this.saveToHistory('Align ' + alignment);
        eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
    }

    /**
     * Distribute selected elements
     * @param {string} direction - horizontal or vertical
     */
    distributeSelected(direction) {
        const selected = this.getSelectedElements();
        if (selected.length < 3) {
            eventBus.emit(Events.NOTIFICATION, { type: 'warning', message: 'Select at least 3 elements to distribute' });
            return;
        }

        if (direction === 'horizontal') {
            // Sort by x position
            const sorted = [...selected].sort((a, b) => a.x - b.x);
            const first = sorted[0];
            const last = sorted[sorted.length - 1];
            const totalWidth = last.x + last.width - first.x;
            const spacing = (totalWidth - sorted.reduce((sum, el) => sum + el.width, 0)) / (sorted.length - 1);

            let currentX = first.x + first.width;
            for (let i = 1; i < sorted.length - 1; i++) {
                sorted[i].x = currentX + spacing;
                this.updateElement(sorted[i].id, { x: sorted[i].x });
                currentX = sorted[i].x + sorted[i].width;
            }
        } else {
            // Sort by y position
            const sorted = [...selected].sort((a, b) => a.y - b.y);
            const first = sorted[0];
            const last = sorted[sorted.length - 1];
            const totalHeight = last.y + last.height - first.y;
            const spacing = (totalHeight - sorted.reduce((sum, el) => sum + el.height, 0)) / (sorted.length - 1);

            let currentY = first.y + first.height;
            for (let i = 1; i < sorted.length - 1; i++) {
                sorted[i].y = currentY + spacing;
                this.updateElement(sorted[i].id, { y: sorted[i].y });
                currentY = sorted[i].y + sorted[i].height;
            }
        }

        this.saveToHistory('Distribute ' + direction);
        eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
    }


    /**
     * Save current state to history
     */
    saveToHistory(action) {
        // Remove any future states if we're in the middle of history
        this.history = this.history.slice(0, this.historyIndex + 1);

        // Save current state
        const state = {
            action,
            timestamp: Date.now(),
            elements: JSON.parse(JSON.stringify(this.elements)),
            selectedIds: Array.from(this.selectedIds)
        };

        this.history.push(state);
        this.historyIndex = this.history.length - 1;

        // Limit history size
        if (this.history.length > this.maxHistory) {
            this.history.shift();
            this.historyIndex--;
        }

        eventBus.emit(Events.HISTORY_CHANGED, {
            canUndo: this.canUndo(),
            canRedo: this.canRedo()
        });
    }

    /**
     * Check if undo is available
     */
    canUndo() {
        return this.historyIndex > 0;
    }

    /**
     * Check if redo is available
     */
    canRedo() {
        return this.historyIndex < this.history.length - 1;
    }

    /**
     * Undo last action
     */
    undo() {
        if (!this.canUndo()) return;

        this.historyIndex--;
        const state = this.history[this.historyIndex];
        
        this.elements = JSON.parse(JSON.stringify(state.elements));
        this.selectedIds = new Set(state.selectedIds);

        eventBus.emit(Events.UNDO, state);
        eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
        eventBus.emit(Events.SELECTION_CHANGED, this.getSelectedElements());
        eventBus.emit(Events.HISTORY_CHANGED, {
            canUndo: this.canUndo(),
            canRedo: this.canRedo()
        });
    }

    /**
     * Redo last undone action
     */
    redo() {
        if (!this.canRedo()) return;

        this.historyIndex++;
        const state = this.history[this.historyIndex];
        
        this.elements = JSON.parse(JSON.stringify(state.elements));
        this.selectedIds = new Set(state.selectedIds);

        eventBus.emit(Events.REDO, state);
        eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
        eventBus.emit(Events.SELECTION_CHANGED, this.getSelectedElements());
        eventBus.emit(Events.HISTORY_CHANGED, {
            canUndo: this.canUndo(),
            canRedo: this.canRedo()
        });
    }

    /**
     * Save to localStorage
     */
    saveToStorage() {
        try {
            const data = {
                elements: this.elements,
                canvas: this.canvas,
                settings: this.settings,
                savedAt: Date.now()
            };
            localStorage.setItem('figma-clone-data', JSON.stringify(data));
            eventBus.emit(Events.FILE_SAVE, { success: true });
            eventBus.emit(Events.NOTIFICATION, { type: 'success', message: 'Project saved!' });
            return true;
        } catch (error) {
            console.error('Failed to save:', error);
            eventBus.emit(Events.NOTIFICATION, { type: 'error', message: 'Failed to save project' });
            return false;
        }
    }

    /**
     * Load from localStorage
     */
    loadFromStorage() {
        try {
            const data = localStorage.getItem('figma-clone-data');
            if (data) {
                const parsed = JSON.parse(data);
                this.elements = parsed.elements || [];
                this.canvas = { ...this.canvas, ...parsed.canvas };
                this.settings = { ...this.settings, ...parsed.settings };
                this.clearSelection();
                this.history = [];
                this.historyIndex = -1;
                this.saveToHistory('Load project');
                
                eventBus.emit(Events.FILE_LOAD, { success: true });
                eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
                eventBus.emit(Events.NOTIFICATION, { type: 'success', message: 'Project loaded!' });
                return true;
            }
            return false;
        } catch (error) {
            console.error('Failed to load:', error);
            eventBus.emit(Events.NOTIFICATION, { type: 'error', message: 'Failed to load project' });
            return false;
        }
    }

    /**
     * Export as JSON
     */
    exportJSON() {
        const data = {
            version: '1.0',
            exportedAt: new Date().toISOString(),
            canvas: this.canvas,
            elements: this.elements
        };
        return JSON.stringify(data, null, 2);
    }

    /**
     * Export as HTML
     */
    exportHTML() {
        let html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Exported Design</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { background: #f5f5f5; min-height: 100vh; display: flex; justify-content: center; align-items: center; }
        .canvas { position: relative; width: ${this.canvas.width}px; height: ${this.canvas.height}px; background: #fff; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
    </style>
</head>
<body>
    <div class="canvas">
`;

        // Sort elements by zIndex
        const sortedElements = [...this.elements].sort((a, b) => a.zIndex - b.zIndex);

        sortedElements.forEach(el => {
            const style = `position: absolute; left: ${el.x}px; top: ${el.y}px; width: ${el.width}px; height: ${el.height}px;`;
            const transform = el.rotation ? `transform: rotate(${el.rotation}deg);` : '';

            if (el.type === 'rectangle') {
                html += `        <div style="${style} background-color: ${el.fillColor}; border: ${el.strokeWidth}px solid ${el.strokeColor}; border-radius: ${el.cornerRadius}px; opacity: ${el.opacity}; ${transform}"></div>\n`;
            } else if (el.type === 'circle') {
                html += `        <div style="${style} background-color: ${el.fillColor}; border: ${el.strokeWidth}px solid ${el.strokeColor}; border-radius: 50%; opacity: ${el.opacity}; ${transform}"></div>\n`;
            } else if (el.type === 'text') {
                html += `        <div style="${style} font-family: ${el.fontFamily}; font-size: ${el.fontSize}px; color: ${el.fillColor}; text-align: ${el.textAlign}; opacity: ${el.opacity}; ${transform}">${el.textContent}</div>\n`;
            }
        });

        html += `    </div>
</body>
</html>`;

        return html;
    }

    /**
     * Reset state
     */
    reset() {
        this.elements = [];
        this.selectedIds.clear();
        this.history = [];
        this.historyIndex = -1;
        this.clipboard = [];
        this.currentTool = 'select';
        
        eventBus.emit(Events.ELEMENTS_CHANGED, this.elements);
        eventBus.emit(Events.SELECTION_CHANGED, []);
    }
}

// Create global instance
const stateManager = new StateManager();

export { StateManager, stateManager };
