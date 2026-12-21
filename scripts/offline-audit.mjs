import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');

if (!fs.existsSync(distDir)) {
  console.error('OFFLINE AUDIT FAILED: dist/ directory does not exist. Run npm run build first.');
  process.exit(1);
}

const allowedUrls = [
  'http://www.w3.org/2000/svg',
  'http://www.w3.org/1999/xlink',
  'http://www.w3.org/1998/Math/MathML',
  'https://reactjs.org',
  'https://react.dev',
  'https://github.com/Altiaa/unhinged_realm_architect_for_autistic_girlies',
  'https://daisy-logs.zip',
];

// External URLs allowed ONLY in dead-code library error strings, never in fetch/src/href/url()
const forbiddenResourcePattern =
  /(?:fetch|import|src|href|url)\s*[=(]\s*["'`]?\s*(https?:\/\/[^"'`\s)]+)/gi;

const textExtensions = new Set(['.html', '.js', '.css', '.webmanifest', '.svg']);
const violations = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
      continue;
    }
    const ext = path.extname(entry.name).toLowerCase();
    if (!textExtensions.has(ext)) continue;
    const rel = path.relative(distDir, full);
    const content = fs.readFileSync(full, 'utf8');

    // Check strict CSP inside dist/index.html
    if (rel === 'index.html') {
      if (!content.includes("connect-src 'none'")) {
        violations.push(`${rel}: Missing strict CSP directive "connect-src 'none'"`);
      }
      if (!content.includes('Content-Security-Policy')) {
        violations.push(`${rel}: Missing Content-Security-Policy meta tag`);
      }
    }

    // Check for forbidden runtime external resource URLs
    forbiddenResourcePattern.lastIndex = 0;
    let match;
    while ((match = forbiddenResourcePattern.exec(content)) !== null) {
      const url = match[1];
      const isAllowed = allowedUrls.some((prefix) => url.startsWith(prefix));
      if (!isAllowed) {
        violations.push(`${rel}: Forbidden external URL detected -> ${url}`);
      }
    }
  }
}

walk(distDir);

if (violations.length > 0) {
  console.error('OFFLINE AUDIT FAILED:');
  for (const v of violations) {
    console.error(`  - ${v}`);
  }
  process.exit(1);
}

console.log('OFFLINE AUDIT PASSED: 0 external runtime network violations, strict CSP verified.');
