/**
 * ====================================
 * FIGMA CLONE - ELEMENT MODEL
 * Base element class and factory
 * ====================================
 */

// Color palette for new elements (solid colors, no gradients)
const ColorPalette = {
    blue: '#3B82F6',
    green: '#10B981',
    yellow: '#F59E0B',
    red: '#EF4444',
    purple: '#8B5CF6',
    pink: '#EC4899',
    indigo: '#6366F1',
    teal: '#14B8A6',
    orange: '#F97316',
    cyan: '#06B6D4',
    emerald: '#059669',
    rose: '#F43F5E',
    violet: '#7C3AED',
    amber: '#D97706',
    lime: '#84CC16',
    sky: '#0EA5E9',
    fuchsia: '#D946EF',
    slate: '#64748B',
    gray: '#6B7280',
    zinc: '#71717A'
};

// Get random color from palette
function getRandomColor() {
    const colors = Object.values(ColorPalette);
    return colors[Math.floor(Math.random() * colors.length)];
}

/**
 * Base Element Class
 */
class Element {
    constructor(type, options = {}) {
        this.id = options.id || null;
        this.type = type;
        
        // Position and size
        this.x = options.x || 0;
        this.y = options.y || 0;
        this.width = options.width || 100;
        this.height = options.height || 100;
        this.rotation = options.rotation || 0;
        this.zIndex = options.zIndex || 0;
        
        // State
        this.isLocked = options.isLocked || false;
        this.isVisible = options.isVisible !== false;
        this.name = options.name || `${type} ${Date.now()}`;
        
        // Visual properties
        this.fillColor = options.fillColor || getRandomColor();
        this.strokeColor = options.strokeColor || '#374151';
        this.strokeWidth = options.strokeWidth || 0;
        this.opacity = options.opacity !== undefined ? options.opacity : 1;
        this.cornerRadius = options.cornerRadius || 0;
        
        // DOM reference (not serialized)
        this.domElement = null;
    }

    /**
     * Get bounding box
     */
    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height,
            right: this.x + this.width,
            bottom: this.y + this.height,
            centerX: this.x + this.width / 2,
            centerY: this.y + this.height / 2
        };
    }

    /**
     * Check if point is inside element
     */
    containsPoint(px, py) {
        const bounds = this.getBounds();
        return px >= bounds.x && px <= bounds.right &&
               py >= bounds.y && py <= bounds.bottom;
    }

    /**
     * Convert to JSON for serialization
     */
    toJSON() {
        return {
            id: this.id,
            type: this.type,
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height,
            rotation: this.rotation,
            zIndex: this.zIndex,
            isLocked: this.isLocked,
            isVisible: this.isVisible,
            name: this.name,
            fillColor: this.fillColor,
            strokeColor: this.strokeColor,
            strokeWidth: this.strokeWidth,
            opacity: this.opacity,
            cornerRadius: this.cornerRadius
        };
    }

    /**
     * Create element from JSON
     */
    static fromJSON(json) {
        return ElementFactory.create(json.type, json);
    }
}

/**
 * Rectangle Element
 */
class RectangleElement extends Element {
    constructor(options = {}) {
        super('rectangle', options);
        this.cornerRadius = options.cornerRadius || 0;
    }

    toJSON() {
        return {
            ...super.toJSON(),
            cornerRadius: this.cornerRadius
        };
    }
}

/**
 * Circle Element
 */
class CircleElement extends Element {
    constructor(options = {}) {
        super('circle', options);
    }
}

/**
 * Line Element
 */
class LineElement extends Element {
    constructor(options = {}) {
        super('line', options);
        this.strokeWidth = options.strokeWidth || 2;
        this.strokeColor = options.strokeColor || '#374151';
        this.height = this.strokeWidth;
    }

    toJSON() {
        return {
            ...super.toJSON(),
            height: this.strokeWidth
        };
    }
}

/**
 * Text Element
 */
class TextElement extends Element {
    constructor(options = {}) {
        super('text', options);
        this.textContent = options.textContent || 'Text';
        this.fontFamily = options.fontFamily || 'Arial';
        this.fontSize = options.fontSize || 16;
        this.textAlign = options.textAlign || 'left';
        this.fontWeight = options.fontWeight || 'normal';
        this.fillColor = options.fillColor || '#111827';
    }

    toJSON() {
        return {
            ...super.toJSON(),
            textContent: this.textContent,
            fontFamily: this.fontFamily,
            fontSize: this.fontSize,
            textAlign: this.textAlign,
            fontWeight: this.fontWeight
        };
    }
}

/**
 * Triangle Element
 */
class TriangleElement extends Element {
    constructor(options = {}) {
        super('triangle', options);
        this.fillColor = options.fillColor || '#F59E0B';
    }
}

/**
 * Star Element
 */
class StarElement extends Element {
    constructor(options = {}) {
        super('star', options);
        this.fillColor = options.fillColor || '#EAB308';
        this.points = options.points || 5;
    }

    toJSON() {
        return {
            ...super.toJSON(),
            points: this.points
        };
    }
}

/**
 * Element Factory
 */
const ElementFactory = {
    create(type, options = {}) {
        switch (type) {
            case 'rectangle':
                return new RectangleElement(options);
            case 'rounded-rect':
                // Treat rounded-rect as rectangle with default corner radius
                return new RectangleElement({ ...options, cornerRadius: options.cornerRadius || 12 });
            case 'circle':
                return new CircleElement(options);
            case 'line':
                return new LineElement(options);
            case 'text':
                return new TextElement(options);
            case 'triangle':
                return new TriangleElement(options);
            case 'star':
                return new StarElement(options);
            default:
                return new Element(type, options);
        }
    }
};

export { 
    Element, 
    RectangleElement, 
    CircleElement, 
    LineElement, 
    TextElement, 
    TriangleElement,
    StarElement,
    ElementFactory,
    ColorPalette,
    getRandomColor
};
