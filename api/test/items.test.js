const assert = require('node:assert/strict');
const test = require('node:test');
const { normalizeItemName } = require('../validation');
const { parseTestCases, renderReport } = require('../scripts/generate-test-report');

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

test('parses JUnit results and renders escaped failure details', () => {
  const cases = parseTestCases(
    '<testsuites><testcase name="rejects &amp; validates" time="0.01"><failure message="&lt;bad&gt;">detail &amp; more</failure></testcase><testcase name="pending" time="0.02"><skipped/></testcase></testsuites>'
  );
  const report = renderReport(cases, '2026-12-05T00:00:00.000Z');

  assert.deepEqual(cases.map(({ name, status }) => ({ name, status })), [
    { name: 'rejects & validates', status: 'failed' },
    { name: 'pending', status: 'skipped' }
  ]);
  assert.match(report, /&lt;bad&gt;/);
  assert.match(report, /detail &amp; more/);
  assert.match(report, /2 tests completed/);
});
