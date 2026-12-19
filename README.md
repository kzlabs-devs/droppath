<p align="center">
  <img src="./assets/kzlabs_logo_512.png" alt="Kaze Labs — DropPath" width="64" height="64" />
</p>

<h1 align="center">DropPath</h1>

<p align="center">
  <b>Compact always-on-top desktop utility for AI agent context hygiene.</b><br/>
  Save long text or screenshots locally and copy clean <code>@file</code> paths in one click.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-D4A034?style=flat-square&labelColor=09090B" alt="Version 1.0.0" />
  <img src="https://img.shields.io/badge/electron-33-F4F4F5?style=flat-square&labelColor=09090B" alt="Electron 33" />
  <img src="https://img.shields.io/badge/privacy-100%25%20local-D4A034?style=flat-square&labelColor=09090B" alt="100% Local" />
  <img src="https://img.shields.io/badge/license-MIT-A1A1AA?style=flat-square&labelColor=09090B" alt="MIT License" />
</p>

---

## Why DropPath Exists

When working with AI coding agents (Antigravity, Claude Code, Cursor, Codex, etc.), pasting **huge logs, long source files, or screenshots** directly into the chat hurts your workflow:

1. **Context bloat:** Large inline pastes stay in the conversation history and get re-sent on every subsequent turn, consuming tokens and degrading recall.
2. **Manual friction:** Opening an editor, saving with a timestamp, finding the path, copying it, and typing `@` breaks your flow every time.

**DropPath solves this in one step:** paste text, paste a screenshot, or drop a file → it writes a timestamped file locally and copies **`path`** or **`@path`** to your clipboard so the agent reads it **once on demand**.

---

## Screenshots

<p align="center">
  <img src="./docs/droppath_main.png" alt="DropPath Main View — Recent tab and ENIG Gold segmented status bar" width="380" />
  &nbsp;&nbsp;&nbsp;
  <img src="./docs/droppath_snippets.png" alt="DropPath Snippets Tab — 5 persistent editable slots" width="380" />
</p>

<sub><i>Left: Main capture view with live text stats, optional suffix preview, ENIG Gold 24-segment LED feedback wave, and Recent history. Right: 5 persistent editable snippet slots for recurring prompts and terminal commands.</i></sub>

---

## Features

- **Always-on-top & Summonable:** Compact frameless window (`420×640`) with **`Pinned / Unpinned`** toggle and global hotkey **`Alt+Shift+V`**.
- **Output Folder & Copy Format:** Persistent destination folder (`Change` / `Open`) and segmented **`Path` | `@Path`** toggle.
- **Unified Input:** Paste text (`Ctrl+V`), paste screenshots (live preview + dimensions), or drag-and-drop any existing file to copy its reference immediately.
- **Optional Short Suffix:** Names files cleanly as `YYYY-MM-DD_HH-MM-SS_<suffix>.<ext>` (auto-detects `.md`, `.json`, `.py`, `.sql`, `.html`).
- **Companion `.md` Note for Screenshots:** When staging a screenshot, optionally attach a note that saves right alongside the PNG (`same_base_name.md`).
- **3 Core Actions:**
  - **`Paste`** — pulls text or image directly from the clipboard.
  - **`Save & Copy`** — saves the file, copies the formatted reference, and updates `Recent`.
  - **`+ Add to Last`** — appends the current text block into the **most recent `.md`/text file**, separated by `---` (great for combining multiple snippets into a single `@file`).
- **Bottom Panel (`Recent` | `Snippets`):**
  - **`Recent`** — click any entry to re-copy its path, or `↗` to reveal it in your file manager.
  - **`Snippets`** — 5 fixed, editable, persistent prompt/command slots with one-click `Copy`.
- **Visual Identity:** *Stealth Black & ENIG Gold* theme with Kaze Labs branding and a 24-segment LED wave status indicator.

---

## Privacy & Security

DropPath is designed to be **100% local and safe to share**:

- **Zero personal data in the repo:** On first launch, DropPath automatically creates `droppath-config.json` inside your OS `userData` folder (`%APPDATA%\droppath\` on Windows, `~/.config/droppath/` on Linux, `~/Library/Application Support/droppath/` on macOS).
- **Dynamic default folder:** Defaults to `<Documents>/DropPath` for the active user — no hardcoded paths.
- **Hardened Electron:** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, strict Content-Security-Policy, and a whitelisted IPC preload bridge (`window.droppathAPI`).

---

## Quick Start

```bash
git clone https://github.com/kzlabs-devs/droppath.git
cd droppath
npm install
npm start
```

On Windows, you can also double-click `run_droppath.bat` after installing dependencies.

### Run Helper Tests

```bash
npm test
```

---

## Project Structure

```text
droppath/
├── assets/               # Kaze Labs logo (SVG + 512px PNG icon)
├── docs/                 # UI screenshots
├── src/
│   ├── main/main.js      # Electron lifecycle, tray hotkey, IPC handlers
│   ├── preload/preload.js# Strict contextBridge whitelist
│   ├── renderer/         # Stealth Black & ENIG Gold UI (HTML/CSS/JS)
│   └── shared/helpers.js # Timestamp, suffix, extension detection, append logic
├── tests/helpers.test.js # Unit tests for core helpers
├── package.json
└── run_droppath.bat
```

---

## License

MIT — © 2026 **Kaze Labs**
