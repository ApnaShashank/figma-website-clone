/**
 * ====================================
 * FIGMA CLONE - RULERS MANAGER
 * Handles rulers and guides
 * ====================================
 */

import { eventBus, Events } from './core/EventBus.js';
import { stateManager } from './core/StateManager.js';

class RulersManager {
    constructor(app) {
        this.app = app;
        this.guides = [];
        this.isVisible = false;
        this.zoom = 1;
        this.offset = { x: 0, y: 0 };
        
        this.init();
    }

    init() {
        this.cacheElements();
        this.setupEventListeners();
        this.drawRulers();
    }

    cacheElements() {
        this.canvasArea = document.querySelector('.canvas-area');
        this.rulerH = document.getElementById('ruler-horizontal');
        this.rulerV = document.getElementById('ruler-vertical');
        this.rulerCorner = document.getElementById('ruler-corner');
        this.guidesContainer = document.getElementById('guides-container');
    }

    setupEventListeners() {
        // Toggle rulers button
        document.getElementById('rulers-toggle')?.addEventListener('click', () => {
            this.toggle();
        });

        // Create guide on ruler click
        this.rulerH?.addEventListener('mousedown', (e) => {
            this.createGuide('horizontal', e);
        });

        this.rulerV?.addEventListener('mousedown', (e) => {
            this.createGuide('vertical', e);
        });

        // Listen for zoom changes
        eventBus.on(Events.CANVAS_ZOOM, (canvas) => {
            this.zoom = canvas.zoom;
            this.drawRulers();
        });
    }

    toggle() {
        this.isVisible = !this.isVisible;
        this.canvasArea?.classList.toggle('show-rulers', this.isVisible);
        stateManager.settings.rulersEnabled = this.isVisible;
        
        const btn = document.getElementById('rulers-toggle');
        btn?.classList.toggle('active', this.isVisible);
        
        if (this.isVisible) {
            this.drawRulers();
        }
    }

    drawRulers() {
        if (!this.rulerH || !this.rulerV) return;
        
        this.drawHorizontalRuler();
        this.drawVerticalRuler();
    }

    drawHorizontalRuler() {
        this.rulerH.innerHTML = '';
        
        const width = this.rulerH.offsetWidth;
        const step = this.calculateStep();
        const majorInterval = step * 10;
        
        for (let i = 0; i <= width; i += step) {
            const tick = document.createElement('div');
            tick.className = 'ruler-tick';
            
            if (i % majorInterval === 0) {
                tick.classList.add('major');
                
                // Add label
                const label = document.createElement('div');
                label.className = 'ruler-label';
                label.textContent = Math.round(i / this.zoom);
                label.style.left = i + 'px';
                this.rulerH.appendChild(label);
            } else {
                tick.classList.add('minor');
            }
            
            tick.style.left = i + 'px';
            this.rulerH.appendChild(tick);
        }
    }

    drawVerticalRuler() {
        this.rulerV.innerHTML = '';
        
        const height = this.rulerV.offsetHeight;
        const step = this.calculateStep();
        const majorInterval = step * 10;
        
        for (let i = 0; i <= height; i += step) {
            const tick = document.createElement('div');
            tick.className = 'ruler-tick';
            
            if (i % majorInterval === 0) {
                tick.classList.add('major');
                
                // Add label
                const label = document.createElement('div');
                label.className = 'ruler-label';
                label.textContent = Math.round(i / this.zoom);
                label.style.top = i + 'px';
                this.rulerV.appendChild(label);
            } else {
                tick.classList.add('minor');
            }
            
            tick.style.top = i + 'px';
            this.rulerV.appendChild(tick);
        }
    }

    calculateStep() {
        // Adjust step based on zoom level
        if (this.zoom >= 2) return 5;
        if (this.zoom >= 1) return 10;
        if (this.zoom >= 0.5) return 20;
        return 50;
    }

    // ============ Guides ============

    createGuide(direction, event) {
        const guide = {
            id: Date.now(),
            direction,
            position: direction === 'horizontal' 
                ? event.clientY - this.canvasArea.getBoundingClientRect().top 
                : event.clientX - this.canvasArea.getBoundingClientRect().left
        };

        this.guides.push(guide);
        this.renderGuides();
        this.startDragGuide(guide, event);
    }

    renderGuides() {
        if (!this.guidesContainer) return;
        
        this.guidesContainer.innerHTML = '';
        
        this.guides.forEach(guide => {
            const el = document.createElement('div');
            el.className = `guide guide-${guide.direction}`;
            el.dataset.guideId = guide.id;
            
            if (guide.direction === 'horizontal') {
                el.style.top = guide.position + 'px';
            } else {
                el.style.left = guide.position + 'px';
            }
            
            // Position label
            const label = document.createElement('div');
            label.className = 'guide-position';
            label.textContent = Math.round(guide.position) + 'px';
            el.appendChild(label);
            
            // Drag to move
            el.addEventListener('mousedown', (e) => {
                e.stopPropagation();
                this.startDragGuide(guide, e);
            });
            
            // Double-click to delete
            el.addEventListener('dblclick', () => {
                this.removeGuide(guide.id);
            });
            
            this.guidesContainer.appendChild(el);
        });
    }

    startDragGuide(guide, startEvent) {
        startEvent.preventDefault();
        
        const guideEl = this.guidesContainer?.querySelector(`[data-guide-id="${guide.id}"]`);
        guideEl?.classList.add('dragging');
        
        const onMouseMove = (e) => {
            if (guide.direction === 'horizontal') {
                guide.position = e.clientY - this.canvasArea.getBoundingClientRect().top;
                if (guideEl) guideEl.style.top = guide.position + 'px';
            } else {
                guide.position = e.clientX - this.canvasArea.getBoundingClientRect().left;
                if (guideEl) guideEl.style.left = guide.position + 'px';
            }
            
            // Update label
            const label = guideEl?.querySelector('.guide-position');
            if (label) label.textContent = Math.round(guide.position) + 'px';
        };
        
        const onMouseUp = (e) => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            guideEl?.classList.remove('dragging');
            
            // Remove if dragged outside canvas
            const rect = this.canvasArea.getBoundingClientRect();
            if (e.clientX < rect.left || e.clientX > rect.right || 
                e.clientY < rect.top || e.clientY > rect.bottom) {
                this.removeGuide(guide.id);
            }
        };
        
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    }

    removeGuide(id) {
        this.guides = this.guides.filter(g => g.id !== id);
        this.renderGuides();
    }

    clearGuides() {
        this.guides = [];
        this.renderGuides();
    }

    // Get guides for snapping
    getSnapPoints() {
        return this.guides.map(g => ({
            direction: g.direction,
            position: g.position
        }));
    }
}

export { RulersManager };
