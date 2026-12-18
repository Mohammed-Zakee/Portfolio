// Fails if any local link, image, video or anchor in the site's HTML points at something that does not exist.
// Run: node tests/check-links.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pages = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) pages.push(p);
  }
})(root);

const problems = [];
for (const page of pages) {
  const html = fs.readFileSync(page, 'utf8');
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  const refs = [...html.matchAll(/\s(?:href|src|poster|srcset)="([^"]+)"/g)]
    .flatMap(m => m[1].split(',').map(s => s.trim().split(/\s+/)[0]));
  for (let ref of refs) {
    ref = ref.replaceAll('&amp;', '&');
    if (!ref || /^(https?:|mailto:|tel:|data:|javascript:)/.test(ref)) continue;
    const [p, hash] = ref.split('#');
    if (!p) { if (hash && !ids.has(hash)) problems.push(`${path.relative(root, page)}: missing anchor #${hash}`); continue; }
    let target = decodeURIComponent(p.split('?')[0]);
    target = target.startsWith('/Portfolio/') ? path.join(root, target.slice('/Portfolio/'.length))
      : target.startsWith('/') ? path.join(root, target) : path.join(path.dirname(page), target);
    if (fs.existsSync(target) && fs.statSync(target).isDirectory()) target = path.join(target, 'index.html');
    if (!fs.existsSync(target)) problems.push(`${path.relative(root, page)}: missing ${ref}`);
  }
}
for (const css of ['assets/site.css', 'assets/case-theme.css']) {
  const text = fs.readFileSync(path.join(root, css), 'utf8');
  for (const [, u] of text.matchAll(/url\("?([^")]+)"?\)/g)) {
    if (u.startsWith('data:') || /^https?:/.test(u)) continue;
    if (!fs.existsSync(path.join(root, path.dirname(css), u))) problems.push(`${css}: missing ${u}`);
  }
}
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'assets/certificates/catalog.json'), 'utf8'));
for (const v of JSON.stringify(catalog).match(/[\w./-]+\.webp/g) ?? []) {
  const p = v.includes('/') ? path.join(root, v) : path.join(root, 'assets/certificates', v);
  if (!fs.existsSync(p)) problems.push(`catalog.json: missing ${v}`);
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`Checked ${pages.length} pages: every local link, asset and anchor resolves.`);
