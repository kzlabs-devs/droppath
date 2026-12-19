const api = window.droppathAPI;

const LED_COUNT = 24;
let state = {
  config: null,
  mode: 'text', // 'text' | 'image'
  imageDataUrl: '',
  imageSize: null,
  waveTimer: null,
  waveIndex: 0
};

const el = {
  btnPin: document.getElementById('btn-pin'),
  btnMin: document.getElementById('btn-min'),
  btnClose: document.getElementById('btn-close'),
  folderPath: document.getElementById('folder-path'),
  btnChangeFolder: document.getElementById('btn-change-folder'),
  btnOpenFolder: document.getElementById('btn-open-folder'),
  modePlain: document.getElementById('mode-plain'),
  modeAt: document.getElementById('mode-at'),
  dropZone: document.getElementById('drop-zone'),
  inputLabel: document.getElementById('input-label'),
  inputStats: document.getElementById('input-stats'),
  btnClear: document.getElementById('btn-clear'),
  textInput: document.getElementById('text-input'),
  imageStage: document.getElementById('image-stage'),
  imagePreview: document.getElementById('image-preview'),
  imageDims: document.getElementById('image-dims'),
  imageNote: document.getElementById('image-note'),
  suffixInput: document.getElementById('suffix-input'),
  filenamePreview: document.getElementById('filename-preview'),
  btnPaste: document.getElementById('btn-paste'),
  btnSave: document.getElementById('btn-save'),
  btnAppend: document.getElementById('btn-append'),
  ledBar: document.getElementById('led-bar'),
  statusText: document.getElementById('status-text'),
  tabRecent: document.getElementById('tab-recent'),
  tabSnippets: document.getElementById('tab-snippets'),
  panelRecent: document.getElementById('panel-recent'),
  panelSnippets: document.getElementById('panel-snippets'),
  recentList: document.getElementById('recent-list'),
  snippetsList: document.getElementById('snippets-list')
};

function buildLedBar() {
  el.ledBar.innerHTML = '';
  for (let i = 0; i < LED_COUNT; i++) {
    const seg = document.createElement('div');
    seg.className = 'led-seg';
    el.ledBar.appendChild(seg);
  }
}

function clearLeds() {
  if (state.waveTimer) {
    clearInterval(state.waveTimer);
    state.waveTimer = null;
  }
  const segs = el.ledBar.querySelectorAll('.led-seg');
  segs.forEach((s) => (s.className = 'led-seg'));
}

function playLedWave(durationMs = 850, isError = false) {
  clearLeds();
  const segs = Array.from(el.ledBar.querySelectorAll('.led-seg'));
  if (isError) {
    segs.forEach((s, idx) => {
      if (idx % 3 === 0) s.classList.add('error');
    });
    setTimeout(clearLeds, 900);
    return;
  }

  let head = 0;
  const start = Date.now();
  state.waveTimer = setInterval(() => {
    segs.forEach((s, idx) => {
      const dist = head - idx;
      s.className = 'led-seg';
      if (dist >= 0 && dist <= 1) s.classList.add('hot');
      else if (dist >= 2 && dist <= 3) s.classList.add('mid');
      else if (dist >= 4 && dist <= 6) s.classList.add('trail');
    });
    head = (head + 1) % (LED_COUNT + 6);
    if (Date.now() - start >= durationMs) {
      clearLeds();
    }
  }, 32);
}

function setStatus(message, animate = false, isError = false) {
  el.statusText.textContent = message;
  if (animate || isError) {
    playLedWave(750, isError);
  }
}

function sanitizeSuffixPreview(val) {
  const clean = String(val || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return clean || (state.mode === 'image' ? 'shot' : 'clip');
}

function updateFilenamePreview() {
  const suf = sanitizeSuffixPreview(el.suffixInput.value);
  const ext = state.mode === 'image' ? 'png' : 'md';
  el.filenamePreview.textContent = `YYYY-MM-DD_HH-MM-SS_${suf}.${ext}`;
}

function friendlyError(err, fallback = 'Action failed') {
  const raw = String(err?.message || err || fallback);
  return raw.replace(/^Error invoking remote method '[^']+':\s*(Error:\s*)?/i, '').trim() || fallback;
}

function getLastTextFile() {
  return (state.config?.history || []).find((h) => h.kind === 'text') || null;
}

function updateStats() {
  const lastText = getLastTextFile();
  if (lastText) {
    el.btnAppend.title = `Add (---) to ${lastText.fileName}`;
  } else {
    el.btnAppend.title = 'Save a text file first, then use + Add to Last to combine blocks separated by ---';
  }

  if (state.mode === 'image') {
    const dims = state.imageSize ? `${state.imageSize.width}×${state.imageSize.height}` : 'PNG';
    el.inputStats.textContent = dims;
    el.btnClear.classList.remove('hidden');
    el.btnAppend.disabled = true;
    return;
  }

  const txt = el.textInput.value || '';
  if (!txt.length) {
    el.inputStats.textContent = 'Empty';
    el.btnClear.classList.add('hidden');
  } else {
    const lines = txt.split(/\r?\n/).length;
    el.inputStats.textContent = `${txt.length} chars · ${lines} ln`;
    el.btnClear.classList.remove('hidden');
  }

  el.btnAppend.disabled = !lastText;
}

function showTextMode() {
  state.mode = 'text';
  state.imageDataUrl = '';
  state.imageSize = null;
  el.imageStage.classList.add('hidden');
  el.textInput.classList.remove('hidden');
  el.inputLabel.textContent = 'Text, screenshot (Ctrl+V), or drop a file';
  updateStats();
  updateFilenamePreview();
}

function showImageMode(dataUrl, size) {
  state.mode = 'image';
  state.imageDataUrl = dataUrl;
  state.imageSize = size || null;
  el.imagePreview.src = dataUrl;
  el.imageDims.textContent = size ? `${size.width}×${size.height} PNG` : 'PNG';
  el.textInput.classList.add('hidden');
  el.imageStage.classList.remove('hidden');
  el.inputLabel.textContent = 'Screenshot staged · add optional note below';
  updateStats();
  updateFilenamePreview();
}

function applyPinUI(pinned) {
  el.btnPin.classList.toggle('active', Boolean(pinned));
  el.btnPin.textContent = pinned ? 'Pinned' : 'Unpinned';
}

function applyCopyModeUI(copyMode) {
  el.modePlain.classList.toggle('active', copyMode === 'plain');
  el.modeAt.classList.toggle('active', copyMode !== 'plain');
}

function renderRecent() {
  const history = state.config?.history || [];
  el.recentList.innerHTML = '';
  if (!history.length) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'Saved files and dropped references will appear here.';
    el.recentList.appendChild(empty);
    return;
  }

  for (const item of history) {
    const li = document.createElement('li');
    li.className = 'recent-item';
    li.title = item.filePath;

    const badge = document.createElement('span');
    badge.className = `kind-badge ${item.kind || 'text'}`;
    badge.textContent = item.kind === 'image' ? 'PNG' : item.kind === 'drop' ? 'DROP' : 'TXT';

    const name = document.createElement('span');
    name.className = 'recent-name';
    name.textContent = item.fileName;

    const reveal = document.createElement('button');
    reveal.className = 'reveal-btn';
    reveal.title = 'Show in folder';
    reveal.textContent = '↗';
    reveal.addEventListener('click', (e) => {
      e.stopPropagation();
      api.revealFile(item.filePath);
    });

    li.addEventListener('click', async () => {
      const ref = state.config.copyMode === 'plain' ? item.filePath : `@${item.filePath}`;
      await api.writeClipboard(ref);
      setStatus(`Copied: ${item.fileName}`, true);
    });

    li.appendChild(badge);
    li.appendChild(name);
    li.appendChild(reveal);
    el.recentList.appendChild(li);
  }
}

let snippetSaveTimer = null;
function scheduleSnippetSave() {
  if (snippetSaveTimer) clearTimeout(snippetSaveTimer);
  snippetSaveTimer = setTimeout(async () => {
    const rows = Array.from(el.snippetsList.querySelectorAll('.snippet-row'));
    const snippets = rows.map((row, idx) => ({
      id: idx + 1,
      label: row.querySelector('.snippet-label').value.trim() || `Slot ${idx + 1}`,
      text: row.querySelector('.snippet-text').value
    }));
    state.config = await api.updateConfig({ snippets });
    setStatus('Snippets saved locally');
  }, 350);
}

function renderSnippets() {
  const snippets = state.config?.snippets || [];
  el.snippetsList.innerHTML = '';

  snippets.forEach((snip, idx) => {
    const row = document.createElement('div');
    row.className = 'snippet-row';

    const label = document.createElement('input');
    label.className = 'snippet-label';
    label.value = snip.label || `Slot ${idx + 1}`;
    label.maxLength = 24;
    label.addEventListener('input', scheduleSnippetSave);

    const text = document.createElement('input');
    text.className = 'snippet-text';
    text.value = snip.text || '';
    text.placeholder = 'Prompt or terminal command…';
    text.addEventListener('input', scheduleSnippetSave);

    const copyBtn = document.createElement('button');
    copyBtn.className = 'snippet-copy';
    copyBtn.textContent = 'Copy';
    copyBtn.addEventListener('click', async () => {
      await api.writeClipboard(text.value);
      setStatus(`Copied snippet: ${label.value}`, true);
    });

    row.appendChild(label);
    row.appendChild(text);
    row.appendChild(copyBtn);
    el.snippetsList.appendChild(row);
  });
}

async function handlePasteFromClipboard() {
  try {
    const clip = await api.readClipboard();
    if (clip.hasImage && clip.imageDataUrl) {
      showImageMode(clip.imageDataUrl, clip.imageSize);
      setStatus('Screenshot staged · click Save & Copy', true);
    } else if (clip.text) {
      showTextMode();
      el.textInput.value = clip.text;
      updateStats();
      setStatus('Pasted text from clipboard', true);
    } else {
      setStatus('Clipboard is empty', false, true);
    }
  } catch (err) {
    setStatus(err.message || 'Clipboard read failed', false, true);
  }
}

async function handleSave() {
  try {
    const suffix = el.suffixInput.value.trim();
    if (state.mode === 'image') {
      const res = await api.saveImage({
        suffix,
        note: el.imageNote.value,
        dataUrl: state.imageDataUrl
      });
      state.config.history = res.history;
      renderRecent();
      el.imageNote.value = '';
      showTextMode();
      setStatus(`Saved & copied: ${res.fileName}${res.notePath ? ' (+ .md)' : ''}`, true);
    } else {
      const content = el.textInput.value;
      if (!content || !content.trim()) {
        setStatus('Nothing to save — paste text or a screenshot first', false, true);
        return;
      }
      const res = await api.saveText({ content, suffix });
      state.config.history = res.history;
      renderRecent();
      el.textInput.value = '';
      updateStats();
      setStatus(`Saved & copied: ${res.fileName}`, true);
    }
  } catch (err) {
    setStatus(friendlyError(err, 'Save failed'), false, true);
  }
}

async function handleAppend() {
  try {
    const lastText = getLastTextFile();
    if (!lastText) {
      setStatus('Save a text file first before using + Add to Last', false, true);
      return;
    }
    const content = el.textInput.value;
    if (!content || !content.trim()) {
      setStatus('Box is empty — paste text to add (---)', false, true);
      return;
    }
    const res = await api.appendText({ content, targetPath: lastText.filePath });
    el.textInput.value = '';
    updateStats();
    setStatus(`Added (---) → ${res.fileName}`, true);
  } catch (err) {
    setStatus(friendlyError(err, 'Append failed'), false, true);
  }
}

function wireEvents() {
  el.btnPin.addEventListener('click', async () => {
    const pinned = await api.setPin(!state.config.pinned);
    state.config.pinned = pinned;
    applyPinUI(pinned);
  });

  el.btnMin.addEventListener('click', () => api.windowAction('minimize'));
  el.btnClose.addEventListener('click', () => api.windowAction('close'));

  el.btnChangeFolder.addEventListener('click', async () => {
    const selected = await api.selectFolder();
    if (selected) {
      state.config.targetFolder = selected;
      el.folderPath.textContent = selected;
      el.folderPath.title = selected;
      setStatus(`Folder updated`, true);
    }
  });

  el.btnOpenFolder.addEventListener('click', () => api.openFolder());

  [el.modePlain, el.modeAt].forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mode = btn.dataset.mode;
      state.config = await api.updateConfig({ copyMode: mode });
      applyCopyModeUI(state.config.copyMode);
      setStatus(`Copy mode: ${mode === 'plain' ? 'Path' : '@Path'}`);
    });
  });

  el.textInput.addEventListener('input', updateStats);
  el.suffixInput.addEventListener('input', updateFilenamePreview);

  el.btnClear.addEventListener('click', () => {
    el.textInput.value = '';
    el.imageNote.value = '';
    showTextMode();
    setStatus('Cleared');
  });

  el.btnPaste.addEventListener('click', handlePasteFromClipboard);
  el.btnSave.addEventListener('click', handleSave);
  el.btnAppend.addEventListener('click', handleAppend);

  // Ctrl+V image capture anywhere in window
  window.addEventListener('paste', async (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imgItem = items.find((i) => i.type.startsWith('image/'));
    if (imgItem) {
      e.preventDefault();
      await handlePasteFromClipboard();
    }
  });

  // Drag & drop files
  ['dragenter', 'dragover'].forEach((evt) => {
    el.dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      el.dropZone.classList.add('drag-over');
    });
  });
  ['dragleave', 'drop'].forEach((evt) => {
    el.dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      el.dropZone.classList.remove('drag-over');
    });
  });
  el.dropZone.addEventListener('drop', async (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    const filePath = api.getPathForFile(file);
    if (!filePath) return;
    try {
      const res = await api.dropFile(filePath);
      state.config.history = res.history;
      renderRecent();
      setStatus(`Copied drop: ${res.fileName}`, true);
    } catch (err) {
      setStatus(err.message || 'Drop failed', false, true);
    }
  });

  // Tabs
  [el.tabRecent, el.tabSnippets].forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      el.tabRecent.classList.toggle('active', target === 'recent');
      el.tabSnippets.classList.toggle('active', target === 'snippets');
      el.panelRecent.classList.toggle('hidden', target !== 'recent');
      el.panelSnippets.classList.toggle('hidden', target !== 'snippets');
    });
  });
}

async function init() {
  buildLedBar();
  state.config = await api.getConfig();
  el.folderPath.textContent = state.config.targetFolder;
  el.folderPath.title = state.config.targetFolder;
  el.suffixInput.value = state.config.defaultSuffix || 'clip';
  applyPinUI(state.config.pinned);
  applyCopyModeUI(state.config.copyMode);
  updateFilenamePreview();
  updateStats();
  renderRecent();
  renderSnippets();
  wireEvents();
  playLedWave(650);
}

init();
