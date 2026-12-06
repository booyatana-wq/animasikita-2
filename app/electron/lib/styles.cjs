// Style discovery for the New Film wizard. Personal styles first (styles/<slug>/my-style.json), then library styles
// (styles/<slug>/style.json; folders starting with _ are templates). Read-only.
const fs = require('fs');
const path = require('path');

const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const DEFAULT_STYLE = 'kafekita-flat';
const readJson = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };

function discoverStyles(root) {
  const dir = path.join(root, 'styles');
  if (!fs.existsSync(dir)) return [];
  const mine = [], lib = [];
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith('_') || !SLUG.test(d.name)) continue;
    const sd = path.join(dir, d.name), hasEngine = fs.existsSync(path.join(sd, 'engine')), hasStyleMd = fs.existsSync(path.join(sd, 'STYLE.md'));
    const my = readJson(path.join(sd, 'my-style.json'));
    if (my) { mine.push({ slug: d.name, name: my.en || d.name, alt: my.id || my.cn || '', category: 'Style saya', personal: true, hasEngine, hasStyleMd, needs: my.needs || [], basedOn: my.based_on || null }); continue; }
    const s = readJson(path.join(sd, 'style.json'));
    if (s) lib.push({ slug: d.name, name: s.en || d.name, alt: s.cn || '', category: s.category_en || '', personal: false, hasEngine, hasStyleMd, needs: s.needs || [], basedOn: null });
  }
  mine.sort((a, b) => a.name.localeCompare(b.name));
  lib.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  return [...mine, ...lib];
}

// the wizard's default: the setting if that style exists, else KafeKita Flat, else the first personal style, else the first
function defaultStyle(styles, preferred) {
  const has = s => styles.some(x => x.slug === s);
  if (preferred && has(preferred)) return preferred;
  if (has(DEFAULT_STYLE)) return DEFAULT_STYLE;
  return (styles.find(s => s.personal) || styles[0] || {}).slug || null;
}

module.exports = { discoverStyles, defaultStyle, DEFAULT_STYLE };
