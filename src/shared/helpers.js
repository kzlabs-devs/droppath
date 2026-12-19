const path = require('node:path');

/**
 * Formats a Date into YYYY-MM-DD_HH-MM-SS (local time).
 */
function formatTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  const ss = pad(date.getSeconds());
  return `${y}-${m}-${d}_${hh}-${mm}-${ss}`;
}

/**
 * Sanitizes an optional short filename suffix.
 */
function sanitizeSuffix(suffix, fallback = 'clip') {
  const clean = String(suffix || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return clean || fallback;
}

/**
 * Auto-detects file extension for pasted text. Defaults to 'md'.
 */
function detectExtension(content) {
  const text = String(content || '').trim();
  if (!text) return 'md';

  if ((text.startsWith('{') && text.endsWith('}')) || (text.startsWith('[') && text.endsWith(']'))) {
    try {
      JSON.parse(text);
      return 'json';
    } catch (_) {
      // Not strict JSON
    }
  }

  if (/^<!doctype\s+html/i.test(text) || /^<html[\s>]/i.test(text)) {
    return 'html';
  }

  if (/^(def\s+\w+\(|class\s+\w+[:(]|import\s+\w+|from\s+\w+\s+import\s+)/m.test(text) && !text.includes('```')) {
    return 'py';
  }

  if (/^(SELECT\s+.+\s+FROM\s+|INSERT\s+INTO\s+|CREATE\s+TABLE\s+|UPDATE\s+.+\s+SET\s+)/im.test(text) && !text.includes('```')) {
    return 'sql';
  }

  return 'md';
}

/**
 * Formats the clipboard reference string.
 * mode: 'plain' (C:\...) | 'at_path' (@C:\...)
 */
function formatReference(filePath, mode = 'at_path') {
  const normalized = path.normalize(filePath);
  if (mode === 'plain') {
    return normalized;
  }
  return `@${normalized}`;
}

/**
 * Builds the appended text block separated by a Markdown horizontal rule.
 */
function buildAppendedContent(existing, addition) {
  const base = String(existing || '').replace(/\s+$/, '');
  const next = String(addition || '').replace(/^\s+/, '');
  if (!base) return next;
  if (!next) return base;
  return `${base}\n\n---\n\n${next}`;
}

module.exports = {
  formatTimestamp,
  sanitizeSuffix,
  detectExtension,
  formatReference,
  buildAppendedContent
};
