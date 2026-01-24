/**
 * ====================================
 * FIGMA CLONE - EVENT BUS
 * Central event system for communication
 * ====================================
 */

class EventBus {
  constructor() {
    this.events = new Map();
  }

  /**
   * Subscribe to an event
   * @param {string} event - Event name
   * @param {Function} callback - Handler function
   * @returns {Function} Unsubscribe function
   */
  on(event, callback) {
    if (!this.events.has(event)) {
      this.events.set(event, new Set());
    }
    this.events.get(event).add(callback);

    // Return unsubscribe function
    return () => this.off(event, callback);
  }

  /**
   * Subscribe to an event (one-time)
   * @param {string} event - Event name
   * @param {Function} callback - Handler function
   */
  once(event, callback) {
    const wrapper = (data) => {
      callback(data);
      this.off(event, wrapper);
    };
    this.on(event, wrapper);
  }

  /**
   * Unsubscribe from an event
   * @param {string} event - Event name
   * @param {Function} callback - Handler function
   */
  off(event, callback) {
    if (this.events.has(event)) {
      this.events.get(event).delete(callback);
    }
  }

  /**
   * Emit an event
   * @param {string} event - Event name
   * @param {*} data - Event data
   */
  emit(event, data) {
    if (this.events.has(event)) {
      this.events.get(event).forEach((callback) => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event handler for "${event}":`, error);
        }
      });
    }
  }

  /**
   * Clear all listeners for an event
   * @param {string} event - Event name (optional, clears all if not provided)
   */
  clear(event) {
    if (event) {
      this.events.delete(event);
    } else {
      this.events.clear();
    }
  }
}

// Event Names Constants
const Events = {
  // State Events
  STATE_CHANGED: "state:changed",
  ELEMENTS_CHANGED: "elements:changed",
  SELECTION_CHANGED: "selection:changed",

  // Tool Events
  TOOL_CHANGED: "tool:changed",

  // Element Events
  ELEMENT_CREATED: "element:created",
  ELEMENT_UPDATED: "element:updated",
  ELEMENT_DELETED: "element:deleted",
  ELEMENT_SELECTED: "element:selected",
  ELEMENT_DESELECTED: "element:deselected",

  // Transform Events
  TRANSFORM_START: "transform:start",
  TRANSFORM_UPDATE: "transform:update",
  TRANSFORM_END: "transform:end",

  // History Events
  HISTORY_CHANGED: "history:changed",
  UNDO: "history:undo",
  REDO: "history:redo",

  // Canvas Events
  CANVAS_ZOOM: "canvas:zoom",
  CANVAS_PAN: "canvas:pan",
  CANVAS_CLICK: "canvas:click",

  // UI Events
  LAYERS_UPDATED: "layers:updated",
  PROPERTIES_UPDATED: "properties:updated",
  CONTEXT_MENU: "contextmenu:show",

  // File Events
  FILE_SAVE: "file:save",
  FILE_LOAD: "file:load",
  FILE_EXPORT: "file:export",

  // Notification Events
  NOTIFICATION: "notification:show",
};

// Create global instance
const eventBus = new EventBus();

export { EventBus, Events, eventBus };
