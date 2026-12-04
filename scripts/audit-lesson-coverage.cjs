/* Compare the course directory with the lesson entry files in this checkout. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const site = new URL('https://123456789zjy.github.io/math-learning-hub/');
const context = {URL, document: {currentScript: {src: new URL('assets/curriculum.js', site).href}}};
const curriculum = vm.runInNewContext(
  fs.readFileSync(path.join(root, 'assets/curriculum.js'), 'utf8') + '\nCURRICULUM', context
);

function status(link) {
  if (!link) return 'pending';
  const url = new URL(link, site);
  if (url.origin !== site.origin || !url.pathname.startsWith(site.pathname)) return 'external';
  const relative = decodeURIComponent(url.pathname.slice(site.pathname.length));
  const entry = path.join(root, relative, relative.endsWith('/') ? 'index.html' : '');
  if (!fs.existsSync(entry) || !fs.statSync(entry).isFile()) return 'broken';
  if (process.argv.includes('--assets')) {
    const html = fs.readFileSync(entry, 'utf8');
    for (const [tag] of html.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
      if (/^<link/i.test(tag) && !/\brel=["']stylesheet["']/i.test(tag)) continue;
      const ref = /\b(?:src|href)\s*=\s*["']([^"']+)["']/i.exec(tag);
      if (!ref) continue;
      const asset = new URL(ref[1], url);
      if (asset.origin !== site.origin || !asset.pathname.startsWith(site.pathname)) continue;
      if (!fs.existsSync(path.join(root, decodeURIComponent(asset.pathname.slice(site.pathname.length))))) {
        console.error('Missing local dependency:', relative, ref[1]);
        return 'broken';
      }
    }
  }
  return 'entry';
}

const showPending = process.argv.includes('--pending');
for (const [grade, form] of Object.entries(curriculum)) {
  const counts = {entry: 0, pending: 0, external: 0, broken: 0, review: 0};
  const missing = [];
  for (const [i, chapter] of form.chapters.entries()) {
    const number = chapter.number ?? i + 1;
    const urls = Array.isArray(chapter[3]) ? chapter[3] : [chapter[3]];
    for (const [j, name] of chapter[2].entries()) {
      const result = status(urls[j]);
      counts[result]++;
      if (result === 'pending' || result === 'broken') missing.push(number + '.' + (j + 1) + ' ' + name);
      if (result === 'broken') console.error('Missing lesson entry:', urls[j]);
    }
    if (chapter[4]) {
      const review = status(chapter[4]);
      if (review === 'entry') counts.review++;
      if (review === 'broken') {counts.broken++; console.error('Missing review entry:', chapter[4]);}
    }
  }
  console.log(grade.toUpperCase(), counts);
  if (showPending && missing.length) console.log('  ' + missing.join(' · '));
  if (counts.broken) process.exitCode = 1;
}
