/**
 * ====================================
 * FIGMA CLONE - MENU MANAGER
 * Handles dropdown menus and actions
 * ====================================
 */

import { eventBus, Events } from "./core/EventBus.js";
import { stateManager } from "./core/StateManager.js";

class MenuManager {
  constructor(app) {
    this.app = app;
    this.activeMenu = null;
    this.init();
  }

  init() {
    this.setupMenuListeners();
    this.setupActionListeners();
    this.setupClickOutside();
  }

  setupMenuListeners() {
    // Menu button click to toggle dropdown
    document.querySelectorAll(".menu-item .menu-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const menuItem = btn.closest(".menu-item");
        const dropdown = menuItem.querySelector(".menu-dropdown");

        if (this.activeMenu && this.activeMenu !== dropdown) {
          this.activeMenu.classList.remove("show");
          this.activeMenu
            .closest(".menu-item")
            .querySelector(".menu-btn")
            .classList.remove("active");
        }

        dropdown.classList.toggle("show");
        btn.classList.toggle("active");
        this.activeMenu = dropdown.classList.contains("show") ? dropdown : null;
      });
    });
  }

  setupActionListeners() {
    // Dropdown item click
    document.querySelectorAll(".dropdown-item[data-action]").forEach((item) => {
      item.addEventListener("click", (e) => {
        const action = item.dataset.action;
        if (!action || item.classList.contains("disabled")) return;

        // Don't close for submenu parents
        if (item.classList.contains("dropdown-submenu")) return;

        this.executeAction(action);
        this.closeAllMenus();
      });
    });
  }

  setupClickOutside() {
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".menu-item")) {
        this.closeAllMenus();
      }
    });
  }

  closeAllMenus() {
    document.querySelectorAll(".menu-dropdown.show").forEach((menu) => {
      menu.classList.remove("show");
    });
    document.querySelectorAll(".menu-btn.active").forEach((btn) => {
      btn.classList.remove("active");
    });
    this.activeMenu = null;
  }

  executeAction(action) {
    console.log("Menu action:", action);

    switch (action) {
      // File Menu
      case "new-file":
        this.newFile();
        break;
      case "open-file":
        this.openFile();
        break;
      case "save":
        stateManager.saveToStorage();
        break;
      case "save-as":
        this.saveAs();
        break;
      case "export-png":
        this.app.exportPNG();
        break;
      case "export-jpg":
        this.app.exportJPG();
        break;
      case "export-svg":
        this.app.exportSVG();
        break;
      case "export-json":
        this.app.exportJSON();
        break;
      case "export-html":
        this.app.exportHTML();
        break;
      case "import":
        this.importFile();
        break;
      case "settings":
        this.openSettings();
        break;

      // Edit Menu
      case "undo":
        stateManager.undo();
        break;
      case "redo":
        stateManager.redo();
        break;
      case "cut":
        stateManager.copySelected();
        stateManager.deleteSelected();
        break;
      case "copy":
        stateManager.copySelected();
        break;
      case "paste":
        stateManager.paste();
        break;
      case "duplicate":
        stateManager.duplicateSelected();
        break;
      case "select-all":
        stateManager.selectAll();
        break;
      case "deselect":
        stateManager.clearSelection();
        break;
      case "delete":
        stateManager.deleteSelected();
        break;

      // View Menu
      case "zoom-in":
        this.app.zoom(0.1);
        break;
      case "zoom-out":
        this.app.zoom(-0.1);
        break;
      case "zoom-fit":
        this.app.zoomToFit();
        break;
      case "zoom-100":
        this.app.zoomTo(1);
        break;
      case "toggle-grid":
        this.toggleGrid();
        break;
      case "toggle-rulers":
        this.toggleRulers();
        break;
      case "toggle-snap":
        this.toggleSnap();
        break;
      case "toggle-left-panel":
        this.toggleLeftPanel();
        break;
      case "toggle-right-panel":
        this.toggleRightPanel();
        break;

      // Object Menu
      case "group":
        stateManager.groupSelected();
        break;
      case "ungroup":
        stateManager.ungroupSelected();
        break;
      case "bring-front":
        this.bringToFront();
        break;
      case "bring-forward":
        this.bringForward();
        break;
      case "send-backward":
        this.sendBackward();
        break;
      case "send-back":
        this.sendToBack();
        break;
      case "lock":
        this.lockSelected();
        break;
      case "unlock":
        this.unlockAll();
        break;
      case "flip-h":
        this.flipHorizontal();
        break;
      case "flip-v":
        this.flipVertical();
        break;

      // Arrange Menu
      case "align-left":
        this.align("left");
        break;
      case "align-center-h":
        this.align("center-h");
        break;
      case "align-right":
        this.align("right");
        break;
      case "align-top":
        this.align("top");
        break;
      case "align-center-v":
        this.align("center-v");
        break;
      case "align-bottom":
        this.align("bottom");
        break;
      case "distribute-h":
        this.distribute("horizontal");
        break;
      case "distribute-v":
        this.distribute("vertical");
        break;

      // Help Menu
      case "shortcuts":
        this.showShortcuts();
        break;
      case "about":
        this.showAbout();
        break;

      default:
        console.log("Unknown action:", action);
    }
  }

  // ============ File Actions ============

  newFile() {
    if (confirm("Create a new file? Unsaved changes will be lost.")) {
      stateManager.reset();
      eventBus.emit(Events.NOTIFICATION, {
        type: "info",
        message: "New file created",
      });
    }
  }

  openFile() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const data = JSON.parse(event.target.result);
            if (data.elements) {
              stateManager.elements = data.elements;
              if (data.canvas) Object.assign(stateManager.canvas, data.canvas);
              stateManager.clearSelection();
              stateManager.saveToHistory("Open file");
              eventBus.emit(Events.ELEMENTS_CHANGED, stateManager.elements);
              eventBus.emit(Events.NOTIFICATION, {
                type: "success",
                message: "File loaded!",
              });
            }
          } catch (err) {
            eventBus.emit(Events.NOTIFICATION, {
              type: "error",
              message: "Failed to open file",
            });
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  }

  saveAs() {
    const json = stateManager.exportJSON();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `designmate-project-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    eventBus.emit(Events.NOTIFICATION, {
      type: "success",
      message: "File saved!",
    });
  }

  importFile() {
    this.openFile();
  }

  openSettings() {
    eventBus.emit(Events.NOTIFICATION, {
      type: "info",
      message: "Settings panel coming soon!",
    });
  }

  // ============ View Actions ============

  toggleGrid() {
    const btn = document.getElementById("grid-toggle");
    btn?.click();
  }

  toggleRulers() {
    const btn = document.getElementById("rulers-toggle");
    stateManager.settings.rulersEnabled = !stateManager.settings.rulersEnabled;
    btn?.classList.toggle("active", stateManager.settings.rulersEnabled);
    document
      .querySelector(".canvas-area")
      ?.classList.toggle("show-rulers", stateManager.settings.rulersEnabled);
  }

  toggleSnap() {
    const btn = document.getElementById("snap-toggle");
    btn?.click();
  }

  toggleLeftPanel() {
    document.querySelector(".left-panel")?.classList.toggle("hidden");
  }

  toggleRightPanel() {
    document.querySelector(".right-panel")?.classList.toggle("hidden");
  }

  // ============ Object Actions ============

  bringToFront() {
    const selected = stateManager.getSelectedElements();
    selected.forEach((el) => stateManager.moveElementZIndex(el.id, "front"));
  }

  bringForward() {
    const selected = stateManager.getSelectedElements();
    selected.forEach((el) => stateManager.moveElementZIndex(el.id, "up"));
  }

  sendBackward() {
    const selected = stateManager.getSelectedElements();
    selected.forEach((el) => stateManager.moveElementZIndex(el.id, "down"));
  }

  sendToBack() {
    const selected = stateManager.getSelectedElements();
    selected.forEach((el) => stateManager.moveElementZIndex(el.id, "back"));
  }

  lockSelected() {
    const selected = stateManager.getSelectedElements();
    selected.forEach((el) =>
      stateManager.updateElement(el.id, { isLocked: true }),
    );
    eventBus.emit(Events.ELEMENTS_CHANGED, stateManager.elements);
    eventBus.emit(Events.NOTIFICATION, {
      type: "info",
      message: `${selected.length} element(s) locked`,
    });
  }

  unlockAll() {
    stateManager.elements.forEach((el) =>
      stateManager.updateElement(el.id, { isLocked: false }),
    );
    eventBus.emit(Events.ELEMENTS_CHANGED, stateManager.elements);
    eventBus.emit(Events.NOTIFICATION, {
      type: "info",
      message: "All elements unlocked",
    });
  }

  flipHorizontal() {
    const selected = stateManager.getSelectedElements();
    selected.forEach((el) => {
      stateManager.updateElement(el.id, { scaleX: (el.scaleX || 1) * -1 });
    });
    eventBus.emit(Events.ELEMENTS_CHANGED, stateManager.elements);
  }

  flipVertical() {
    const selected = stateManager.getSelectedElements();
    selected.forEach((el) => {
      stateManager.updateElement(el.id, { scaleY: (el.scaleY || 1) * -1 });
    });
    eventBus.emit(Events.ELEMENTS_CHANGED, stateManager.elements);
  }

  // ============ Align Actions ============

  align(direction) {
    const selected = stateManager.getSelectedElements();
    if (selected.length < 2) {
      eventBus.emit(Events.NOTIFICATION, {
        type: "warning",
        message: "Select at least 2 elements to align",
      });
      return;
    }

    const bounds = this.getSelectionBounds(selected);

    selected.forEach((el) => {
      let updates = {};
      switch (direction) {
        case "left":
          updates.x = bounds.minX;
          break;
        case "center-h":
          updates.x =
            bounds.minX + (bounds.maxX - bounds.minX) / 2 - el.width / 2;
          break;
        case "right":
          updates.x = bounds.maxX - el.width;
          break;
        case "top":
          updates.y = bounds.minY;
          break;
        case "center-v":
          updates.y =
            bounds.minY + (bounds.maxY - bounds.minY) / 2 - el.height / 2;
          break;
        case "bottom":
          updates.y = bounds.maxY - el.height;
          break;
      }
      stateManager.updateElement(el.id, updates);
    });

    stateManager.saveToHistory("Align");
    eventBus.emit(Events.ELEMENTS_CHANGED, stateManager.elements);
  }

  distribute(direction) {
    const selected = stateManager.getSelectedElements();
    if (selected.length < 3) {
      eventBus.emit(Events.NOTIFICATION, {
        type: "warning",
        message: "Select at least 3 elements to distribute",
      });
      return;
    }

    const sorted = [...selected].sort((a, b) =>
      direction === "horizontal" ? a.x - b.x : a.y - b.y,
    );

    if (direction === "horizontal") {
      const totalWidth = sorted.reduce((sum, el) => sum + el.width, 0);
      const totalSpace =
        sorted[sorted.length - 1].x +
        sorted[sorted.length - 1].width -
        sorted[0].x;
      const gap = (totalSpace - totalWidth) / (sorted.length - 1);

      let currentX = sorted[0].x;
      sorted.forEach((el, i) => {
        if (i > 0) {
          stateManager.updateElement(el.id, { x: currentX });
        }
        currentX += el.width + gap;
      });
    } else {
      const totalHeight = sorted.reduce((sum, el) => sum + el.height, 0);
      const totalSpace =
        sorted[sorted.length - 1].y +
        sorted[sorted.length - 1].height -
        sorted[0].y;
      const gap = (totalSpace - totalHeight) / (sorted.length - 1);

      let currentY = sorted[0].y;
      sorted.forEach((el, i) => {
        if (i > 0) {
          stateManager.updateElement(el.id, { y: currentY });
        }
        currentY += el.height + gap;
      });
    }

    stateManager.saveToHistory("Distribute");
    eventBus.emit(Events.ELEMENTS_CHANGED, stateManager.elements);
  }

  getSelectionBounds(elements) {
    let minX = Infinity,
      minY = Infinity;
    let maxX = -Infinity,
      maxY = -Infinity;

    elements.forEach((el) => {
      minX = Math.min(minX, el.x);
      minY = Math.min(minY, el.y);
      maxX = Math.max(maxX, el.x + el.width);
      maxY = Math.max(maxY, el.y + el.height);
    });

    return { minX, minY, maxX, maxY };
  }

  // ============ Help Actions ============

  showShortcuts() {
    const shortcuts = `
            <div class="shortcuts-modal">
                <h3>Keyboard Shortcuts</h3>
                <div class="shortcut-group">
                    <h4>Tools</h4>
                    <p><kbd>V</kbd> Selection Tool</p>
                    <p><kbd>R</kbd> Rectangle Tool</p>
                    <p><kbd>C</kbd> Circle Tool</p>
                    <p><kbd>T</kbd> Text Tool</p>
                    <p><kbd>L</kbd> Line Tool</p>
                </div>
                <div class="shortcut-group">
                    <h4>Edit</h4>
                    <p><kbd>Ctrl+Z</kbd> Undo</p>
                    <p><kbd>Ctrl+Y</kbd> Redo</p>
                    <p><kbd>Ctrl+C</kbd> Copy</p>
                    <p><kbd>Ctrl+V</kbd> Paste</p>
                    <p><kbd>Ctrl+D</kbd> Duplicate</p>
                    <p><kbd>Delete</kbd> Delete</p>
                </div>
                <div class="shortcut-group">
                    <h4>View</h4>
                    <p><kbd>Ctrl++</kbd> Zoom In</p>
                    <p><kbd>Ctrl+-</kbd> Zoom Out</p>
                    <p><kbd>Ctrl+S</kbd> Save</p>
                </div>
            </div>
        `;
    // For now, show a simple alert
    alert(
      "Keyboard Shortcuts:\n\nTools: V=Select, R=Rect, C=Circle, T=Text, L=Line\nEdit: Ctrl+Z=Undo, Ctrl+Y=Redo, Ctrl+C/V=Copy/Paste\nView: Ctrl+/- = Zoom, Ctrl+S = Save",
    );
  }

  showAbout() {
    alert(
      "DesignMate v1.0\n\nA Figma-inspired design tool built with HTML, CSS, and JavaScript.\n\nNo frameworks, no dependencies. Just pure web technology.",
    );
  }
}

export { MenuManager };
