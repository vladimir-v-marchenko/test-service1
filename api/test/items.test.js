const assert = require('node:assert/strict');
const test = require('node:test');
const { normalizeItemName } = require('../validation');

test('normalizes a valid item name', () => {
  assert.equal(normalizeItemName('  Sample item  '), 'Sample item');
});

test('rejects empty, non-string, and overlong item names', () => {
  assert.equal(normalizeItemName('  '), null);
  assert.equal(normalizeItemName(42), null);
  assert.equal(normalizeItemName('a'.repeat(201)), null);
});

test('accepts item names at the maximum length', () => {
  assert.equal(normalizeItemName('a'.repeat(200)), 'a'.repeat(200));
});
