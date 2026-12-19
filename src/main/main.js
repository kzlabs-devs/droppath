const { app, BrowserWindow, ipcMain, clipboard, dialog, shell, globalShortcut } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const {
  formatTimestamp,
  sanitizeSuffix,
  detectExtension,
  formatReference,
  buildAppendedContent
} = require('../shared/helpers');

const DEFAULT_SNIPPETS = [
  { id: 1, label: 'Read file', text: 'Read this file and summarize the key points:' },
  { id: 2, label: 'Code review', text: 'Inspect this file for bugs, edge cases, and cleanup opportunities:' },
  { id: 3, label: 'Debug error', text: 'Analyze this log/traceback and propose the minimal root-cause fix:' },
  { id: 4, label: 'UI review', text: 'Review this screenshot for layout alignment, contrast, and visual polish:' },
  { id: 5, label: 'Custom', text: '' }
];

let mainWindow = null;

function getDefaultFolder() {
  return path.join(app.getPath('documents'), 'DropPath');
}

function getConfigPath() {
  return path.join(app.getPath('userData'), 'droppath-config.json');
}

function loadConfig() {
  const defaults = {
    targetFolder: getDefaultFolder(),
    copyMode: 'at_path', // 'plain' | 'at_path'
    pinned: true,
    defaultSuffix: 'clip',
    snippets: DEFAULT_SNIPPETS,
    history: []
  };
  try {
    const cfgPath = getConfigPath();
    if (fs.existsSync(cfgPath)) {
      const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
      const snippets = Array.isArray(raw.snippets) && raw.snippets.length === 5 ? raw.snippets : DEFAULT_SNIPPETS;
      return { ...defaults, ...raw, snippets };
    }
  } catch (err) {
    console.error('Error loading DropPath config:', err);
  }
  return defaults;
}

function saveConfig(config) {
  try {
    fs.writeFileSync(getConfigPath(), JSON.stringify(config, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving DropPath config:', err);
  }
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function addHistoryItem(config, entry) {
  const filtered = (config.history || []).filter((h) => h.filePath !== entry.filePath);
  config.history = [entry, ...filtered].slice(0, 10);
  saveConfig(config);
  return config.history;
}

function createWindow() {
  const config = loadConfig();
  ensureDir(config.targetFolder);

  const iconPath = path.join(__dirname, '../../assets/kzlabs_logo_512.png');

  mainWindow = new BrowserWindow({
    width: 420,
    height: 640,
    minWidth: 370,
    minHeight: 520,
    frame: false,
    transparent: false,
    backgroundColor: '#09090B',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    alwaysOnTop: Boolean(config.pinned),
    resizable: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      experimentalFeatures: false,
      preload: path.join(__dirname, '../preload/preload.js')
    }
  });

  if (config.pinned) {
    mainWindow.setAlwaysOnTop(true, 'floating');
  }

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();

    try {
      globalShortcut.register('Alt+Shift+V', () => {
        if (!mainWindow) return;
        if (mainWindow.isVisible() && mainWindow.isFocused()) {
          mainWindow.hide();
        } else {
          mainWindow.show();
          mainWindow.focus();
        }
      });
    } catch (err) {
      console.error('Could not register global shortcut:', err);
    }
  });
}

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// ============================================================================
// IPC Handlers (Strict Whitelist)
// ============================================================================

ipcMain.handle('config:get', () => loadConfig());

ipcMain.handle('config:update', (_event, partial) => {
  const cfg = loadConfig();
  const allowed = {};
  if (partial && typeof partial === 'object') {
    if (partial.copyMode === 'plain' || partial.copyMode === 'at_path') allowed.copyMode = partial.copyMode;
    if (typeof partial.defaultSuffix === 'string') allowed.defaultSuffix = sanitizeSuffix(partial.defaultSuffix);
    if (Array.isArray(partial.snippets) && partial.snippets.length === 5) {
      allowed.snippets = partial.snippets.map((s, idx) => ({
        id: idx + 1,
        label: String(s.label || `Slot ${idx + 1}`).slice(0, 24),
        text: String(s.text || '')
      }));
    }
  }
  const updated = { ...cfg, ...allowed };
  saveConfig(updated);
  return updated;
});

ipcMain.handle('window:set-pin', (_event, pinned) => {
  const cfg = loadConfig();
  cfg.pinned = Boolean(pinned);
  saveConfig(cfg);
  if (mainWindow) {
    mainWindow.setAlwaysOnTop(cfg.pinned, cfg.pinned ? 'floating' : 'normal');
  }
  return cfg.pinned;
});

ipcMain.handle('window:action', (_event, action) => {
  if (!mainWindow) return;
  if (action === 'minimize') mainWindow.minimize();
  else if (action === 'close') mainWindow.close();
});

ipcMain.handle('folder:select', async () => {
  if (!mainWindow) return null;
  const cfg = loadConfig();
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Select DropPath Output Folder',
    defaultPath: cfg.targetFolder,
    properties: ['openDirectory', 'createDirectory']
  });
  if (result.canceled || !result.filePaths.length) return null;
  cfg.targetFolder = result.filePaths[0];
  ensureDir(cfg.targetFolder);
  saveConfig(cfg);
  return cfg.targetFolder;
});

ipcMain.handle('folder:open', async () => {
  const cfg = loadConfig();
  ensureDir(cfg.targetFolder);
  await shell.openPath(cfg.targetFolder);
  return true;
});

ipcMain.handle('folder:reveal', (_event, filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    shell.showItemInFolder(path.normalize(filePath));
    return true;
  }
  return false;
});

ipcMain.handle('clipboard:read', () => {
  const img = clipboard.readImage();
  const hasImage = !img.isEmpty();
  const imageDataUrl = hasImage ? img.toDataURL() : '';
  const imageSize = hasImage ? img.getSize() : null;
  const text = clipboard.readText() || '';
  return { text, hasImage, imageDataUrl, imageSize };
});

ipcMain.handle('clipboard:write', (_event, text) => {
  clipboard.writeText(String(text || ''));
  return true;
});

ipcMain.handle('clip:save-text', (_event, payload) => {
  const { content, suffix } = payload || {};
  if (!content || !String(content).trim()) {
    throw new Error('Nothing to save yet.');
  }
  const cfg = loadConfig();
  ensureDir(cfg.targetFolder);

  const stamp = formatTimestamp(new Date());
  const cleanSuffix = sanitizeSuffix(suffix, cfg.defaultSuffix || 'clip');
  const finalExt = detectExtension(content);
  const fileName = `${stamp}_${cleanSuffix}.${finalExt}`;
  const fullPath = path.join(cfg.targetFolder, fileName);

  fs.writeFileSync(fullPath, String(content), 'utf-8');

  const ref = formatReference(fullPath, cfg.copyMode);
  clipboard.writeText(ref);

  cfg.defaultSuffix = cleanSuffix;
  const history = addHistoryItem(cfg, {
    fileName,
    filePath: fullPath,
    suffix: cleanSuffix,
    kind: 'text',
    createdAt: new Date().toISOString()
  });

  return { fileName, filePath: fullPath, reference: ref, history };
});

ipcMain.handle('clip:append-text', (_event, payload) => {
  const { content, targetPath } = payload || {};
  if (!content || !String(content).trim()) {
    throw new Error('Nothing to append yet.');
  }
  const cfg = loadConfig();
  const lastText = targetPath
    ? (cfg.history || []).find((h) => h.filePath === targetPath && h.kind === 'text')
    : (cfg.history || []).find((h) => h.kind === 'text');

  if (!lastText || !fs.existsSync(lastText.filePath)) {
    throw new Error('No recent text file found to append to.');
  }

  const existing = fs.readFileSync(lastText.filePath, 'utf-8');
  const merged = buildAppendedContent(existing, content);
  fs.writeFileSync(lastText.filePath, merged, 'utf-8');

  const ref = formatReference(lastText.filePath, cfg.copyMode);
  clipboard.writeText(ref);

  return {
    fileName: lastText.fileName,
    filePath: lastText.filePath,
    reference: ref,
    appended: true,
    history: cfg.history
  };
});

ipcMain.handle('clip:save-image', (_event, payload) => {
  const { suffix, note, dataUrl } = payload || {};
  let pngBuffer = null;

  if (dataUrl && typeof dataUrl === 'string' && dataUrl.startsWith('data:image/png;base64,')) {
    pngBuffer = Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');
  } else {
    const img = clipboard.readImage();
    if (img.isEmpty()) {
      throw new Error('No image found in clipboard.');
    }
    pngBuffer = img.toPNG();
  }

  const cfg = loadConfig();
  ensureDir(cfg.targetFolder);

  const stamp = formatTimestamp(new Date());
  const cleanSuffix = sanitizeSuffix(suffix, 'shot');
  const baseName = `${stamp}_${cleanSuffix}`;
  const imgName = `${baseName}.png`;
  const imgPath = path.join(cfg.targetFolder, imgName);

  fs.writeFileSync(imgPath, pngBuffer);

  let notePath = '';
  let ref = formatReference(imgPath, cfg.copyMode);
  const trimmedNote = String(note || '').trim();
  if (trimmedNote) {
    const noteName = `${baseName}.md`;
    notePath = path.join(cfg.targetFolder, noteName);
    const mdBody = `![${imgName}](./${imgName})\n\n${trimmedNote}\n`;
    fs.writeFileSync(notePath, mdBody, 'utf-8');
    ref = `${ref} ${formatReference(notePath, cfg.copyMode)}`;
  }

  clipboard.writeText(ref);

  cfg.defaultSuffix = cleanSuffix;
  const history = addHistoryItem(cfg, {
    fileName: imgName,
    filePath: imgPath,
    notePath,
    suffix: cleanSuffix,
    kind: 'image',
    createdAt: new Date().toISOString()
  });

  return { fileName: imgName, filePath: imgPath, notePath, reference: ref, history };
});

ipcMain.handle('clip:drop-file', (_event, filePath) => {
  if (!filePath || !fs.existsSync(filePath)) {
    throw new Error('Could not locate dropped file.');
  }
  const cfg = loadConfig();
  const normalized = path.normalize(filePath);
  const fileName = path.basename(normalized);
  const ref = formatReference(normalized, cfg.copyMode);
  clipboard.writeText(ref);

  const history = addHistoryItem(cfg, {
    fileName,
    filePath: normalized,
    suffix: 'drop',
    kind: 'drop',
    createdAt: new Date().toISOString()
  });

  return { fileName, filePath: normalized, reference: ref, history };
});
