"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// main.ts
var main_exports = {};
__export(main_exports, {
  VIEW_TYPE_BRAIN: () => VIEW_TYPE_BRAIN,
  default: () => BrainCanvasPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");
var VIEW_TYPE_BRAIN = "brain-canvas-view";
var DEFAULT_RELATIONSHIP_PROP = "parents";
var DEFAULT_JUMP_PROP = "jumps";
function extractLinkpath(value) {
  if (typeof value !== "string") return null;
  const m = value.match(/^\[\[([^\]]+)\]\]/);
  if (m) return m[1];
  if (!value.includes("{") && !value.includes(":")) return value;
  return null;
}
function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}
var DEFAULT_SETTINGS = {
  useCurvedLinks: true,
  relationshipPropertyName: DEFAULT_RELATIONSHIP_PROP,
  jumpPropertyName: DEFAULT_JUMP_PROP,
  persistHistory: true,
  maxNodesPerColumn: 6
};
var RelationshipCache = class {
  constructor(app) {
    this.map = /* @__PURE__ */ new Map();
    this.app = app;
  }
  ensure(path) {
    let r = this.map.get(path);
    if (!r) {
      r = { parents: /* @__PURE__ */ new Set(), children: /* @__PURE__ */ new Set(), jumps: /* @__PURE__ */ new Set() };
      this.map.set(path, r);
    }
    return r;
  }
  rebuild(parentProp, jumpProp) {
    this.map.clear();
    const files = this.app.vault.getMarkdownFiles();
    for (const file of files) {
      this.update(file, parentProp, jumpProp);
    }
  }
  readProp(fm, prop) {
    let v = fm[prop];
    if (v == null) return [];
    if (!Array.isArray(v)) v = [v];
    return v.map(extractLinkpath).filter((s) => !!s);
  }
  update(file, parentProp, jumpProp) {
    var _a, _b, _c;
    const old = this.map.get(file.path);
    if (old) {
      for (const p of old.parents) (_a = this.map.get(p)) == null ? void 0 : _a.children.delete(file.path);
      for (const c of old.children) (_b = this.map.get(c)) == null ? void 0 : _b.parents.delete(file.path);
      for (const j of old.jumps) (_c = this.map.get(j)) == null ? void 0 : _c.jumps.delete(file.path);
      old.parents.clear();
      old.children.clear();
      old.jumps.clear();
    }
    const entry = this.ensure(file.path);
    const cache = this.app.metadataCache.getFileCache(file);
    const fm = cache == null ? void 0 : cache.frontmatter;
    if (!fm) return;
    for (const pname of this.readProp(fm, parentProp)) {
      const dest = this.app.metadataCache.getFirstLinkpathDest(pname, file.path);
      if (dest) {
        entry.parents.add(dest.path);
        this.ensure(dest.path).children.add(file.path);
      }
    }
    for (const jname of this.readProp(fm, jumpProp)) {
      const dest = this.app.metadataCache.getFirstLinkpathDest(jname, file.path);
      if (dest) {
        entry.jumps.add(dest.path);
        this.ensure(dest.path).jumps.add(file.path);
      }
    }
  }
  getChildren(file) {
    var _a, _b;
    const paths = (_b = (_a = this.map.get(file.path)) == null ? void 0 : _a.children) != null ? _b : /* @__PURE__ */ new Set();
    return [...paths].map((p) => this.app.vault.getAbstractFileByPath(p)).filter((f) => f instanceof import_obsidian.TFile);
  }
  getParents(file) {
    var _a, _b;
    const paths = (_b = (_a = this.map.get(file.path)) == null ? void 0 : _a.parents) != null ? _b : /* @__PURE__ */ new Set();
    return [...paths].map((p) => this.app.vault.getAbstractFileByPath(p)).filter((f) => f instanceof import_obsidian.TFile);
  }
  getJumps(file) {
    var _a, _b;
    const paths = (_b = (_a = this.map.get(file.path)) == null ? void 0 : _a.jumps) != null ? _b : /* @__PURE__ */ new Set();
    return [...paths].map((p) => this.app.vault.getAbstractFileByPath(p)).filter((f) => f instanceof import_obsidian.TFile);
  }
  isEmpty() {
    return this.map.size === 0;
  }
};
var BrainCanvasPlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.view = null;
  }
  async onload() {
    await this.loadSettings();
    this.cache = new RelationshipCache(this.app);
    this.app.workspace.onLayoutReady(() => {
      var _a;
      this.cache.rebuild(this.settings.relationshipPropertyName, this.settings.jumpPropertyName);
      (_a = this.view) == null ? void 0 : _a.refreshActive();
    });
    this.registerView(VIEW_TYPE_BRAIN, (leaf) => this.view = new BrainCanvasView(leaf, this));
    this.addRibbonIcon("network", "Open Brain Canvas", () => this.activateView());
    this.registerEvent(
      this.app.metadataCache.on("changed", (file) => {
        var _a, _b;
        this.cache.update(file, this.settings.relationshipPropertyName, this.settings.jumpPropertyName);
        if (((_b = (_a = this.view) == null ? void 0 : _a.activeFile) == null ? void 0 : _b.path) === file.path) {
          this.view.refreshActive();
        }
      })
    );
    this.registerEvent(
      this.app.workspace.on("file-open", (file) => {
        if (file && this.view) {
          this.view.navigateTo(file, false);
        }
      })
    );
    this.registerEvent(this.app.metadataCache.on("resolve", () => {
      var _a;
      this.cache.rebuild(this.settings.relationshipPropertyName, this.settings.jumpPropertyName);
      (_a = this.view) == null ? void 0 : _a.refreshActive();
    }));
    this.addCommand({ id: "open-brain-canvas", name: "Open Brain Canvas", callback: () => this.activateView() });
    this.addCommand({ id: "create-jump", name: "Create jump to another thought", checkCallback: (checking) => {
      const file = this.app.workspace.getActiveFile();
      if (!file || !this.view) return false;
      if (checking) return true;
      new JumpSuggestModal(this.app, this, file).open();
    } });
    this.addCommand({
      id: "create-child-note",
      name: "Create new child note",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!file) return false;
        if (checking) return true;
        this.promptAndCreateLinked(file, "child");
      }
    });
    this.addCommand({
      id: "create-parent-note",
      name: "Create new parent note",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!file) return false;
        if (checking) return true;
        this.promptAndCreateLinked(file, "parent");
      }
    });
    this.addCommand({
      id: "create-jump-note",
      name: "Create new jump note",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!file) return false;
        if (checking) return true;
        this.promptAndCreateLinked(file, "jump");
      }
    });
    this.addSettingTab(new BrainSettingTab(this.app, this));
  }
  onunload() {
  }
  async promptAndCreateLinked(source, kind) {
    const modal = new NewNotePromptModal(this.app, async (name) => {
      var _a, _b, _c;
      if (!name.trim()) return;
      const folder = (_b = (_a = source.parent) == null ? void 0 : _a.path) != null ? _b : "";
      const path = folder ? `${folder}/${name}.md` : `${name}.md`;
      const newFile = await this.app.vault.create(path, `---
`);
      if (kind === "parent") await this.addParent(source, newFile);
      else if (kind === "child") await this.addChildNote(source, newFile);
      else await this.addJump(source, newFile);
      new import_obsidian.Notice(`Created ${kind}: ${name}`);
      (_c = this.view) == null ? void 0 : _c.navigateTo(newFile, true);
    });
    modal.open();
  }
  async activateView() {
    const { workspace } = this.app;
    let leaf = null;
    const existing = workspace.getLeavesOfType(VIEW_TYPE_BRAIN);
    if (existing.length > 0) {
      leaf = existing[0];
    } else {
      leaf = workspace.getRightLeaf(false);
      if (leaf) {
        await leaf.setViewState({ type: VIEW_TYPE_BRAIN, active: true });
      }
    }
    if (leaf) {
      workspace.revealLeaf(leaf);
    }
  }
  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  get parentProp() {
    var _a;
    return ((_a = this.settings.relationshipPropertyName) == null ? void 0 : _a.trim()) || DEFAULT_RELATIONSHIP_PROP;
  }
  get jumpProp() {
    var _a;
    return ((_a = this.settings.jumpPropertyName) == null ? void 0 : _a.trim()) || DEFAULT_JUMP_PROP;
  }
  async modifyFrontMatter(file, fn) {
    await this.app.fileManager.processFrontMatter(file, (fm) => fn(fm));
  }
  async addParent(child, parent) {
    await this.modifyFrontMatter(child, (fm) => {
      var _a;
      let arr = (_a = fm[this.parentProp]) != null ? _a : [];
      if (!Array.isArray(arr)) arr = [arr];
      if (!arr.some((x) => extractLinkpath(x) === parent.basename)) {
        arr.push(`[[${parent.basename}]]`);
        fm[this.parentProp] = arr;
      }
    });
  }
  async removeParent(child, parent) {
    await this.modifyFrontMatter(child, (fm) => {
      let arr = fm[this.parentProp];
      if (arr == null) return;
      if (!Array.isArray(arr)) arr = [arr];
      arr = arr.filter((x) => extractLinkpath(x) !== parent.basename);
      if (arr.length === 0) delete fm[this.parentProp];
      else fm[this.parentProp] = arr;
    });
  }
  async addChildNote(parent, newChild) {
    await this.addParent(newChild, parent);
  }
  async addJump(a, b) {
    await this.modifyFrontMatter(a, (fm) => {
      var _a;
      let arr = (_a = fm[this.jumpProp]) != null ? _a : [];
      if (!Array.isArray(arr)) arr = [arr];
      if (!arr.some((x) => extractLinkpath(x) === b.basename)) {
        arr.push(`[[${b.basename}]]`);
        fm[this.jumpProp] = arr;
      }
    });
  }
  async removeJump(a, b) {
    await this.modifyFrontMatter(a, (fm) => {
      let arr = fm[this.jumpProp];
      if (arr == null) return;
      if (!Array.isArray(arr)) arr = [arr];
      arr = arr.filter((x) => extractLinkpath(x) !== b.basename);
      if (arr.length === 0) delete fm[this.jumpProp];
      else fm[this.jumpProp] = arr;
    });
  }
};
var JumpSuggestModal = class extends import_obsidian.FuzzySuggestModal {
  constructor(app, plugin, source) {
    super(app);
    this.plugin = plugin;
    this.source = source;
    this.setPlaceholder("Search for a thought to create a jump\u2026");
  }
  getItems() {
    return this.app.vault.getMarkdownFiles().filter((f) => f.path !== this.source.path);
  }
  getItemText(item) {
    return item.basename;
  }
  async onChooseItem(item) {
    await this.plugin.addJump(this.source, item);
    new import_obsidian.Notice(`Created jump: ${this.source.basename} \u2194 ${item.basename}`);
  }
};
var BrainCanvasView = class extends import_obsidian.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.activeFile = null;
    this.history = [];
    this.historyLoaded = false;
    this.historyIndex = -1;
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.svgLayer = null;
    this.draggingLink = null;
    this.panning = null;
    this.plugin = plugin;
  }
  getViewType() {
    return VIEW_TYPE_BRAIN;
  }
  getDisplayText() {
    return "Brain Canvas";
  }
  getIcon() {
    return "network";
  }
  async onOpen() {
    var _a;
    const container = this.containerEl.children[1];
    container.empty();
    container.addClass("brain-canvas-root");
    if (this.plugin.settings.persistHistory && !this.historyLoaded) {
      const saved = this.plugin.__history;
      if (saved && Array.isArray(saved.history)) {
        this.history = saved.history;
        this.historyIndex = (_a = saved.index) != null ? _a : -1;
      }
      this.historyLoaded = true;
    }
    const toolbar = container.createDiv({ cls: "brain-toolbar" });
    toolbar.createEl("button", { text: "\u2190 Back", cls: "brain-btn" }).onclick = () => this.goBack();
    toolbar.createEl("button", { text: "Forward \u2192", cls: "brain-btn" }).onclick = () => this.goForward();
    toolbar.createEl("button", { text: "+ Jump", cls: "brain-btn" }).onclick = () => {
      if (this.activeFile) new JumpSuggestModal(this.app, this.plugin, this.activeFile).open();
    };
    toolbar.createEl("button", { text: "Fit", cls: "brain-btn" }).onclick = () => this.zoomToFit();
    const crumbs = container.createDiv({ cls: "brain-breadcrumbs" });
    this.viewportEl = container.createDiv({ cls: "brain-viewport" });
    this.contentLayer = this.viewportEl.createDiv({ cls: "brain-content" });
    this.registerDomEvent(this.viewportEl, "wheel", this.onWheel.bind(this), { passive: false });
    this.registerDomEvent(this.viewportEl, "pointerdown", this.onViewportPointerDown.bind(this));
    this.registerDomEvent(this.containerEl, "keydown", this.onkeydown.bind(this));
    this.registerEvent(this.app.workspace.on("file-open", (file) => {
      if (file) this.navigateTo(file, false);
    }));
    if (this.plugin.cache.isEmpty()) {
      this.plugin.cache.rebuild(this.plugin.parentProp, this.plugin.jumpProp);
    }
    const current = this.app.workspace.getActiveFile();
    if (current) {
      await this.navigateTo(current, true);
    } else {
      const files = this.app.vault.getMarkdownFiles();
      if (files.length > 0) {
        await this.navigateTo(files[0], true);
      }
    }
  }
  async onClose() {
    if (this.plugin.settings.persistHistory) {
      this.plugin.__history = {
        history: this.history,
        index: this.historyIndex
      };
    }
  }
  refreshActive() {
    if (this.activeFile) this.render(this.activeFile);
  }
  async navigateTo(file, push = true) {
    if (push && this.history.length > 0 && this.history[this.historyIndex] === file.path) {
    } else if (push) {
      this.history = this.history.slice(0, this.historyIndex + 1);
      this.history.push(file.path);
      this.historyIndex = this.history.length - 1;
    }
    if (this.plugin.settings.persistHistory) {
      this.plugin.__history = {
        history: this.history,
        index: this.historyIndex
      };
    }
    this.activeFile = file;
    await this.render(file);
    this.updateHistoryButtons();
  }
  updateHistoryButtons() {
    const backBtn = this.containerEl.querySelector(".brain-btn");
    const fwdBtn = backBtn == null ? void 0 : backBtn.nextElementSibling;
    if (backBtn) backBtn.style.opacity = this.historyIndex > 0 ? "1" : "0.4";
    if (fwdBtn) fwdBtn.style.opacity = this.historyIndex < this.history.length - 1 ? "1" : "0.4";
  }
  goBack() {
    if (this.historyIndex <= 0) return;
    this.historyIndex--;
    const f = this.app.vault.getAbstractFileByPath(this.history[this.historyIndex]);
    if (f instanceof import_obsidian.TFile) {
      this.activeFile = f;
      this.render(f);
      this.updateHistoryButtons();
    }
  }
  goForward() {
    if (this.historyIndex >= this.history.length - 1) return;
    this.historyIndex++;
    const f = this.app.vault.getAbstractFileByPath(this.history[this.historyIndex]);
    if (f instanceof import_obsidian.TFile) {
      this.activeFile = f;
      this.render(f);
      this.updateHistoryButtons();
    }
  }
  async render(file) {
    this.activeFile = file;
    const layer = this.contentLayer;
    layer.empty();
    const parents = this.plugin.cache.getParents(file);
    const children = this.plugin.cache.getChildren(file);
    const jumps = this.plugin.cache.getJumps(file);
    const crumbs = this.containerEl.querySelector(".brain-breadcrumbs");
    if (crumbs) {
      crumbs.empty();
      const path = file.path.split("/");
      path.forEach((part, i) => {
        if (i > 0) crumbs.appendText(" \u203A ");
        const span = crumbs.createEl("span");
        span.textContent = part;
        if (i === path.length - 1) span.style.fontWeight = "bold";
      });
    }
    const parentRow = layer.createDiv({ cls: "brain-row brain-row--parents" });
    parents.forEach((p) => parentRow.appendChild(this.makeNode(p, "parent")));
    const activeRow = layer.createDiv({ cls: "brain-row brain-row--active" });
    const activeNode = this.makeNode(file, "active");
    activeRow.appendChild(activeNode);
    const jumpRow = layer.createDiv({ cls: "brain-row brain-row--jumps" });
    jumps.forEach((j) => jumpRow.appendChild(this.makeNode(j, "jump")));
    const childRow = layer.createDiv({ cls: "brain-row brain-row--children" });
    children.forEach((c) => childRow.appendChild(this.makeNode(c, "child")));
    this.drawLinks(parents, children, jumps, activeNode);
    this.applyTransform();
  }
  makeNode(file, kind) {
    const node = document.createElement("div");
    node.className = `brain-node brain-node--${kind}`;
    node.dataset.path = file.path;
    const label = node.createEl("span", { cls: "brain-label", text: file.basename });
    if (kind === "active") label.style.fontWeight = "700";
    node.addEventListener("pointerenter", (e) => {
      this.app.workspace.trigger("hover-link", {
        event: e,
        source: "obsidian-brain",
        hoverEl: node,
        targetText: file.basename,
        sourcePath: file.path
      });
    });
    node.addEventListener("click", (e) => {
      if (e.shiftKey) return;
      this.navigateTo(file, true);
    });
    node.addEventListener("dblclick", () => {
      this.app.workspace.getLeaf().openFile(file);
    });
    node.addEventListener("contextmenu", (e) => {
      const menu = new import_obsidian.Menu();
      menu.addItem((item) => item.setTitle("Open").setIcon("file-text").onClick(() => this.app.workspace.getLeaf().openFile(file)));
      menu.addItem((item) => item.setTitle("Navigate here").setIcon("arrow-right").onClick(() => this.navigateTo(file, true)));
      menu.addSeparator();
      if (kind === "parent") menu.addItem((item) => item.setTitle("Remove parent link").setIcon("unlink").onClick(async () => {
        if (this.activeFile) await this.plugin.removeParent(this.activeFile, file);
      }));
      if (kind === "child") menu.addItem((item) => item.setTitle("Remove child link").setIcon("unlink").onClick(async () => {
        if (this.activeFile) await this.plugin.removeParent(file, this.activeFile);
      }));
      if (kind === "jump") menu.addItem((item) => item.setTitle("Remove jump").setIcon("unlink").onClick(async () => {
        if (this.activeFile) await this.plugin.removeJump(this.activeFile, file);
      }));
      menu.showAtMouseEvent(e);
    });
    if (kind === "active") {
      node.appendChild(this.makePoint(file, "parent"));
      node.appendChild(this.makePoint(file, "child"));
      node.appendChild(this.makePoint(file, "jump-left"));
      node.appendChild(this.makePoint(file, "jump-right"));
    }
    return node;
  }
  makePoint(source, kind) {
    const pt = document.createElement("div");
    pt.className = `brain-point brain-point--${kind}`;
    pt.dataset.kind = kind;
    pt.title = kind.startsWith("jump") ? "Drag to create a jump" : `Drag to create a ${kind}`;
    pt.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      this.startDragLink(e, source, kind);
    });
    return pt;
  }
  startDragLink(e, source, kind) {
    e.preventDefault();
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const startX = rect.left + rect.width / 2;
    const startY = rect.top + rect.height / 2;
    const svg = this.ensureDragSvg();
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", String(startX));
    line.setAttribute("y1", String(startY));
    line.setAttribute("x2", String(startX));
    line.setAttribute("y2", String(startY));
    line.setAttribute("class", kind.startsWith("jump") ? "brain-link brain-link--jump" : "brain-link brain-link--hierarchy");
    svg.appendChild(line);
    this.draggingLink = { source, kind, lineEl: line, pointerId: e.pointerId };
    const move = (ev) => this.onLinkDragMove(ev);
    const up = (ev) => {
      this.onLinkDragEnd(ev);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
  ensureDragSvg() {
    let svg = this.viewportEl.querySelector(":scope > .brain-drag-svg");
    if (!svg) {
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.classList.add("brain-drag-svg");
      svg.style.position = "absolute";
      svg.style.top = "0";
      svg.style.left = "0";
      svg.style.width = "100%";
      svg.style.height = "100%";
      svg.style.pointerEvents = "none";
      svg.style.zIndex = "1000";
      svg.style.overflow = "visible";
      this.viewportEl.appendChild(svg);
    }
    return svg;
  }
  onLinkDragMove(e) {
    var _a;
    if (!this.draggingLink) return;
    const { lineEl } = this.draggingLink;
    const viewportRect = this.viewportEl.getBoundingClientRect();
    const localX = e.clientX - viewportRect.left;
    const localY = e.clientY - viewportRect.top;
    lineEl.setAttribute("x2", String(localX));
    lineEl.setAttribute("y2", String(localY));
    lineEl.style.display = "none";
    const overEl = (_a = document.elementFromPoint(e.clientX, e.clientY)) == null ? void 0 : _a.closest(".brain-node");
    lineEl.style.display = "";
    this.containerEl.querySelectorAll(".brain-drop-target").forEach(
      (el) => el.classList.remove("brain-drop-target")
    );
    overEl == null ? void 0 : overEl.classList.add("brain-drop-target");
  }
  async onLinkDragEnd(e) {
    var _a;
    if (!this.draggingLink) return;
    const { source, kind, lineEl } = this.draggingLink;
    lineEl.remove();
    this.containerEl.querySelectorAll(".brain-drop-target").forEach(
      (el) => el.classList.remove("brain-drop-target")
    );
    const overEl = (_a = document.elementFromPoint(e.clientX, e.clientY)) == null ? void 0 : _a.closest(".brain-node");
    if (overEl) {
      const targetPath = overEl.dataset.path;
      const target = targetPath ? this.app.vault.getAbstractFileByPath(targetPath) : null;
      if (target instanceof import_obsidian.TFile && target.path !== source.path) {
        if (kind === "parent")
          await this.plugin.addParent(source, target);
        else if (kind === "child")
          await this.plugin.addParent(target, source);
        else
          await this.plugin.addJump(source, target);
        new import_obsidian.Notice(`Linked: ${source.basename} \u2192 ${target.basename}`);
      }
    }
    const dragSvg = this.viewportEl.querySelector(":scope > .brain-drag-svg");
    if (dragSvg && !dragSvg.hasChildNodes()) dragSvg.remove();
    this.draggingLink = null;
  }
  ensureSvg() {
    if (this.svgLayer && this.contentLayer.contains(this.svgLayer)) return this.svgLayer;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("brain-svg-layer");
    svg.style.position = "absolute";
    svg.style.top = "0";
    svg.style.left = "0";
    svg.style.width = "100%";
    svg.style.height = "100%";
    svg.style.pointerEvents = "none";
    svg.style.overflow = "visible";
    this.contentLayer.insertBefore(svg, this.contentLayer.firstChild);
    this.svgLayer = svg;
    return svg;
  }
  drawLinks(parents, children, jumps, activeNode) {
    const svg = this.ensureSvg();
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const activeRect = activeNode.getBoundingClientRect();
    const layerRect = this.contentLayer.getBoundingClientRect();
    const toLocal = (clientX, clientY) => ({
      x: (clientX - layerRect.left) / this.zoom,
      y: (clientY - layerRect.top) / this.zoom
    });
    const ac = toLocal(activeRect.left + activeRect.width / 2, activeRect.top + activeRect.height / 2);
    const drawTo = (targetEl, className, isJump, index, total) => {
      if (!targetEl) return;
      const tr = targetEl.getBoundingClientRect();
      const tc = toLocal(tr.left + tr.width / 2, tr.top + tr.height / 2);
      if (this.plugin.settings.useCurvedLinks) {
        const dx = tc.x - ac.x;
        const dy = tc.y - ac.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const midX = (ac.x + tc.x) / 2;
        const midY = (ac.y + tc.y) / 2;
        const side = index % 2 === 0 ? 1 : -1;
        const curveStrength = isJump ? dist * 0.2 : dist * 0.08;
        const spread = total > 1 ? (index - (total - 1) / 2) / total : 0;
        const offset = curveStrength * side + spread * 30;
        const cx = midX + -dy / dist * offset;
        const cy = midY + dx / dist * offset;
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", `M ${ac.x} ${ac.y} Q ${cx} ${cy} ${tc.x} ${tc.y}`);
        path.setAttribute("class", `brain-link ${className}`);
        svg.appendChild(path);
      } else {
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", String(ac.x));
        line.setAttribute("y1", String(ac.y));
        line.setAttribute("x2", String(tc.x));
        line.setAttribute("y2", String(tc.y));
        line.setAttribute("class", `brain-link ${className}`);
        svg.appendChild(line);
      }
    };
    parents.forEach(
      (p, i) => drawTo(this.contentLayer.querySelector(`[data-path="${CSS.escape(p.path)}"]`), "brain-link--hierarchy", false, i, parents.length)
    );
    children.forEach(
      (c, i) => drawTo(this.contentLayer.querySelector(`[data-path="${CSS.escape(c.path)}"]`), "brain-link--hierarchy", false, i, children.length)
    );
    jumps.forEach(
      (j, i) => drawTo(this.contentLayer.querySelector(`[data-path="${CSS.escape(j.path)}"]`), "brain-link--jump", true, i, jumps.length)
    );
  }
  applyTransform() {
    this.contentLayer.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
  }
  onWheel(e) {
    e.preventDefault();
    const rect = this.viewportEl.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const delta = -e.deltaY * 1e-3;
    const newZoom = clamp(this.zoom * (1 + delta), 0.2, 4);
    const ratio = newZoom / this.zoom;
    this.panX = mx - (mx - this.panX) * ratio;
    this.panY = my - (my - this.panY) * ratio;
    this.zoom = newZoom;
    this.applyTransform();
  }
  onViewportPointerDown(e) {
    if (e.target.closest(".brain-node") || e.target.closest(".brain-point")) return;
    this.panning = { startX: e.clientX, startY: e.clientY, panX: this.panX, panY: this.panY, pointerId: e.pointerId };
    this.viewportEl.setPointerCapture(e.pointerId);
    const move = (ev) => {
      if (!this.panning) return;
      this.panX = this.panning.panX + (ev.clientX - this.panning.startX);
      this.panY = this.panning.panY + (ev.clientY - this.panning.startY);
      this.applyTransform();
    };
    const up = () => {
      this.panning = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
  zoomToFit() {
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.applyTransform();
  }
  async onkeydown(e) {
    if (!this.activeFile) return;
    const parents = this.plugin.cache.getParents(this.activeFile);
    const children = this.plugin.cache.getChildren(this.activeFile);
    const jumps = this.plugin.cache.getJumps(this.activeFile);
    switch (e.key) {
      case "ArrowUp":
        if (parents.length) await this.navigateTo(parents[0], true);
        e.preventDefault();
        break;
      case "ArrowDown":
        if (children.length) await this.navigateTo(children[0], true);
        e.preventDefault();
        break;
      case "ArrowLeft":
      case "ArrowRight":
        if (jumps.length) await this.navigateTo(jumps[0], true);
        e.preventDefault();
        break;
      case "Enter":
        if (this.activeFile) this.app.workspace.getLeaf().openFile(this.activeFile);
        e.preventDefault();
        break;
      case "Backspace":
        this.goBack();
        e.preventDefault();
        break;
      case "/":
      case "k":
        if (e.ctrlKey || e.metaKey || e.key === "/") {
          new QuickNavModal(this.app, this).open();
          e.preventDefault();
        }
        break;
    }
  }
};
var QuickNavModal = class extends import_obsidian.FuzzySuggestModal {
  constructor(app, view) {
    super(app);
    this.view = view;
    this.setPlaceholder("Jump to thought\u2026");
  }
  getItems() {
    return this.app.vault.getMarkdownFiles();
  }
  getItemText(item) {
    return item.basename;
  }
  onChooseItem(item) {
    this.view.navigateTo(item, true);
  }
};
var BrainSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Brain Canvas Settings" });
    new import_obsidian.Setting(containerEl).setName("Parent/child property name").setDesc("Frontmatter property for parent links.").addText((t) => t.setValue(this.plugin.settings.relationshipPropertyName).onChange(async (v) => {
      this.plugin.settings.relationshipPropertyName = v.trim() || DEFAULT_RELATIONSHIP_PROP;
      await this.plugin.saveSettings();
      this.plugin.cache.rebuild(this.plugin.parentProp, this.plugin.jumpProp);
    }));
    new import_obsidian.Setting(containerEl).setName("Jump property name").setDesc("Frontmatter property for jump links.").addText((t) => t.setValue(this.plugin.settings.jumpPropertyName).onChange(async (v) => {
      this.plugin.settings.jumpPropertyName = v.trim() || DEFAULT_JUMP_PROP;
      await this.plugin.saveSettings();
      this.plugin.cache.rebuild(this.plugin.parentProp, this.plugin.jumpProp);
    }));
    new import_obsidian.Setting(containerEl).setName("Use curved links").setDesc("Curves vs straight lines (visual only).").addToggle((t) => t.setValue(this.plugin.settings.useCurvedLinks).onChange(async (v) => {
      var _a;
      this.plugin.settings.useCurvedLinks = v;
      await this.plugin.saveSettings();
      (_a = this.plugin.view) == null ? void 0 : _a.refreshActive();
    }));
    new import_obsidian.Setting(containerEl).setName("Persist navigation history").setDesc("Keep back/forward across restarts.").addToggle((t) => t.setValue(this.plugin.settings.persistHistory).onChange(async (v) => {
      this.plugin.settings.persistHistory = v;
      await this.plugin.saveSettings();
    }));
  }
};
var NewNotePromptModal = class extends import_obsidian.Modal {
  constructor(app, onConfirm) {
    super(app);
    this.noteName = "";
    this.onConfirm = onConfirm;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: "Create new linked note" });
    const input = contentEl.createEl("input", { type: "text", placeholder: "Note name\u2026" });
    input.style.width = "100%";
    input.style.padding = "6px";
    input.style.marginBottom = "12px";
    input.focus();
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        this.noteName = input.value;
        this.onConfirm(this.noteName);
        this.close();
      }
    });
    const btn = contentEl.createEl("button", { text: "Create" });
    btn.onclick = () => {
      this.noteName = input.value;
      this.onConfirm(this.noteName);
      this.close();
    };
  }
  onClose() {
    this.contentEl.empty();
  }
};
