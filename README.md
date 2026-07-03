# Obsidian Brain

A TheBrain-inspired knowledge management plugin for Obsidian. Visualize your notes as a **plex**: an active thought at the center, parents above, children below, and **jumps** — lateral cross-links — to the sides.

![plex layout concept](https://via.placeholder.com/800x400?text=Active+thought+centered,+parents+above,+children+below,+jumps+to+sides)

## Features

### Three relationship kinds (TheBrain-style)
- **Parent / Child** — hierarchical links stored in a configurable frontmatter property (default: `parents`).
- **Jump** — lateral/cross links stored in a separate frontmatter property (default: `jumps`). Jumps are bidirectional in the UI: creating A→B surfaces B↔A on both nodes.

### Plex view
- Active thought centered with parents above, children below, jumps to the sides.
- Connection points appear on hover:
  - **Top point** → drag to create a parent link
  - **Bottom point** → drag to create a child link
  - **Left/right points** → drag to create a jump
- Drop on any existing node to link to it.
- Dashed lines distinguish jumps from solid hierarchy links.

### Navigation
- **Single-click** a node to navigate (recenter) to that thought.
- **Double-click** to open the note in the editor.
- **Back / Forward** buttons (or `Backspace` to go back) step through a navigation history that survives restarts.
- **Breadcrumbs** show the current vault path.
- **Keyboard navigation**:
  - `↑` — go to the first parent
  - `↓` — go to the first child
  - `←` / `→` — go to the first jump
  - `Enter` — open the active note in the editor
  - `Backspace` — go back
  - `Cmd/Ctrl+K` or `/` — quick-search to jump to any thought by name
- **Hover preview** — Obsidian's native note preview appears when hovering a node.
- **Pan** by dragging empty space; **zoom** with the mouse wheel (zooms toward cursor). **Fit** button resets the view.

### Drag-and-drop
- Drag a note from Obsidian's file explorer onto the plex to link it as a parent of the active thought.
- Drag from a connection point to a target node to create a parent/child/jump link.
- Drop targets highlight during drag.
- **Touch support** via Pointer Events (works on tablets/phones).

### Disconnect (remove links)
- Right-click any connected node and choose **Remove parent link / Remove child link / Remove jump**.

## Frontmatter format

Notes store their relationships in frontmatter as wikilink lists:
```yaml
---
parents:
  - "[[Concept A]]"
  - "[[Concept B]]"
jumps:
  - "[[Tangentially related note]]"
---
```

Both property names are configurable in **Settings → Brain Canvas**.

## Installation

### From source
1. Clone this repo.
2. `npm install`
3. `npm run dev` (watches and rebuilds via esbuild) or `npm run build`.
4. Copy `main.js`, `manifest.json`, and `styles.css` into your vault under `.obsidian/plugins/obsidian-brain/`.
5. Enable the plugin in Obsidian under **Settings → Community plugins**.

### Build scripts
- `npm run build` — production build
- `npm run dev` — watch mode
- `npm run typecheck` — runs `tsc --noEmit` to catch type errors (recommended before committing)

## Performance

The plugin maintains a **reverse-index cache** of parent/child/jump relationships, rebuilt incrementally on `metadataCache` `changed`/`resolve` events. Lookups during render are O(1) per relationship rather than O(vault size), so the plex stays responsive on large vaults.

## Settings

| Setting | Default | Description |
|---|---|---|
| Parent/child property name | `parents` | Frontmatter key for hierarchical links |
| Jump property name | `jumps` | Frontmatter key for lateral/jump links |
| Use curved links | `true` | Render links as curves rather than straight lines (visual only) |
| Persist navigation history | `true` | Keep back/forward history across Obsidian restarts |

## Keyboard shortcuts

| Key | Action |
|---|---|
| `↑` | Navigate to first parent |
| `↓` | Navigate to first child |
| `←` / `→` | Navigate to first jump |
| `Enter` | Open active note in editor |
| `Backspace` | Go back |
| `Cmd/Ctrl+K` or `/` | Quick-search navigation |

## Acknowledgements

Inspired by [TheBrain](https://www.thebrain.com/) knowledge management software.

## License

MIT