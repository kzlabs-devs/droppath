const assert = require('node:assert');
const {
  formatTimestamp,
  sanitizeSuffix,
  detectExtension,
  formatReference,
  buildAppendedContent
} = require('../src/shared/helpers');

// 1. formatTimestamp
const d = new Date(2026, 11, 19, 1, 56, 9);
assert.strictEqual(formatTimestamp(d), '2026-12-19_01-56-09');

// 2. sanitizeSuffix
assert.strictEqual(sanitizeSuffix('  Build Log! '), 'Build_Log');
assert.strictEqual(sanitizeSuffix(''), 'clip');
assert.strictEqual(sanitizeSuffix('', 'shot'), 'shot');

// 3. detectExtension
assert.strictEqual(detectExtension('{"a": 1, "b": 2}'), 'json');
assert.strictEqual(detectExtension('def hello():\n  print("hi")'), 'py');
assert.strictEqual(detectExtension('SELECT * FROM metrics;'), 'sql');
assert.strictEqual(detectExtension('<!DOCTYPE html><html></html>'), 'html');
assert.strictEqual(detectExtension('Plain notes for agent'), 'md');

// 4. formatReference
assert.strictEqual(
  formatReference('C:\\DropPath\\2026-12-19_01-56-09_clip.md', 'at_path'),
  '@C:\\DropPath\\2026-12-19_01-56-09_clip.md'
);
assert.strictEqual(
  formatReference('C:\\DropPath\\2026-12-19_01-56-09_clip.md', 'plain'),
  'C:\\DropPath\\2026-12-19_01-56-09_clip.md'
);

// 5. buildAppendedContent
assert.strictEqual(
  buildAppendedContent('First block\n', '\nSecond block'),
  'First block\n\n---\n\nSecond block'
);

console.log('ALL DROPPATH HELPER TESTS PASSED!');
