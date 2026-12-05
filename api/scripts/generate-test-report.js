const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

function decodeXml(value) {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function parseTestCases(xml) {
  const cases = [];
  const testCasePattern = /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g;
  let match;

  while ((match = testCasePattern.exec(xml)) !== null) {
    const attributes = match[1];
    const body = match[2] || '';
    const name = attributes.match(/\bname="([^"]*)"/)?.[1] || 'Unnamed test';
    const duration = Number(attributes.match(/\btime="([^"]*)"/)?.[1] || 0);
    const failure = body.match(/<failure\b([^>]*)>([\s\S]*?)<\/failure>/);
    const skipped = /<skipped\b/.test(body);
    const message = failure?.[1].match(/\bmessage="([^"]*)"/)?.[1] || '';
    const details = failure?.[2].replace(/<[^>]*>/g, '') || '';

    cases.push({
      name: decodeXml(name),
      duration: Number.isFinite(duration) ? duration : 0,
      status: failure ? 'failed' : skipped ? 'skipped' : 'passed',
      details: decodeXml([message, details].filter(Boolean).join('\n'))
    });
  }

  return cases;
}

function renderReport(cases, generatedAt) {
  const passed = cases.filter((testCase) => testCase.status === 'passed').length;
  const failed = cases.filter((testCase) => testCase.status === 'failed').length;
  const skipped = cases.filter((testCase) => testCase.status === 'skipped').length;
  const status = failed === 0 ? 'Passed' : 'Failed';
  const rows = cases.map((testCase) => `
        <tr>
          <td><span class="badge ${testCase.status}">${testCase.status}</span></td>
          <td>${escapeHtml(testCase.name)}${testCase.details
    ? `<details><summary>Failure details</summary><pre>${escapeHtml(testCase.details)}</pre></details>`
    : ''}</td>
          <td class="duration">${(testCase.duration * 1000).toFixed(1)} ms</td>
        </tr>`).join('');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>API Test Report</title>
    <style>
      :root { color-scheme: light; font-family: Inter, ui-sans-serif, system-ui, sans-serif; color: #172033; background: #f3f6fb; }
      * { box-sizing: border-box; }
      body { margin: 0; padding: 48px 20px; }
      main { max-width: 900px; margin: auto; }
      header, .card, .results { background: white; border: 1px solid #e3e9f2; border-radius: 16px; box-shadow: 0 8px 30px #1c31500c; }
      header { padding: 28px 32px; border-top: 5px solid ${failed ? '#dc4561' : '#2caa79'}; }
      h1 { margin: 0 0 8px; font-size: 28px; }
      .subtitle, .muted { color: #647189; }
      .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin: 20px 0; }
      .card { padding: 18px 20px; }
      .card strong { display: block; font-size: 25px; margin-bottom: 4px; }
      .card span { color: #647189; font-size: 13px; }
      .results { overflow: hidden; }
      .results h2 { font-size: 17px; margin: 0; padding: 20px 24px; }
      table { width: 100%; border-collapse: collapse; text-align: left; }
      th, td { padding: 14px 18px; border-top: 1px solid #edf0f5; }
      th { color: #647189; font-size: 12px; text-transform: uppercase; letter-spacing: .06em; }
      .badge { display: inline-block; border-radius: 999px; padding: 5px 9px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
      .passed { color: #13724e; background: #e4f7ed; }
      .failed { color: #a9233d; background: #ffeaee; }
      .skipped { color: #8a6413; background: #fff4d8; }
      .duration { color: #647189; white-space: nowrap; font-variant-numeric: tabular-nums; }
      details { margin-top: 8px; color: #a9233d; }
      pre { max-width: 650px; overflow: auto; padding: 12px; border-radius: 8px; background: #fff3f5; color: #692032; white-space: pre-wrap; }
      footer { padding: 16px 4px; color: #647189; font-size: 12px; }
      @media (max-width: 600px) { body { padding: 24px 12px; } header { padding: 22px; } .summary { grid-template-columns: repeat(2, 1fr); } th, td { padding: 12px 10px; } }
    </style>
  </head>
  <body>
    <main>
      <header>
        <h1>API Test Report</h1>
        <div class="subtitle">${status} · ${cases.length} test${cases.length === 1 ? '' : 's'} completed</div>
      </header>
      <section class="summary" aria-label="Test summary">
        <div class="card"><strong>${cases.length}</strong><span>Total tests</span></div>
        <div class="card"><strong>${passed}</strong><span>Passed</span></div>
        <div class="card"><strong>${failed}</strong><span>Failed</span></div>
        <div class="card"><strong>${skipped}</strong><span>Skipped</span></div>
      </section>
      <section class="results">
        <h2>Results</h2>
        <table>
          <thead><tr><th>Status</th><th>Test</th><th>Duration</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="3">No tests were reported.</td></tr>'}</tbody>
        </table>
      </section>
      <footer>Generated ${escapeHtml(generatedAt)} · Node.js built-in test runner</footer>
    </main>
  </body>
</html>
`;
}

function main() {
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=junit'], {
    cwd: path.join(__dirname, '..'),
    encoding: 'utf8'
  });
  const cases = parseTestCases(result.stdout || '');

  if (result.error || (result.status !== 0 && cases.every((testCase) => testCase.status !== 'failed'))) {
    cases.push({
      name: 'Test runner',
      duration: 0,
      status: 'failed',
      details: result.error?.message || result.stderr || `Test runner exited with status ${result.status}`
    });
  }

  const reportPath = path.resolve(
    process.env.TEST_REPORT_PATH || path.join(__dirname, '..', 'reports', 'api-test-report.html')
  );
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, renderReport(cases, new Date().toISOString()));

  const passed = cases.filter((testCase) => testCase.status === 'passed').length;
  const failed = cases.filter((testCase) => testCase.status === 'failed').length;
  const skipped = cases.filter((testCase) => testCase.status === 'skipped').length;
  console.log(`Tests: ${passed} passed, ${failed} failed, ${skipped} skipped`);
  console.log(`HTML report: ${reportPath}`);

  process.exitCode = result.status ?? 1;
}

if (require.main === module) {
  main();
}

module.exports = { parseTestCases, renderReport };
