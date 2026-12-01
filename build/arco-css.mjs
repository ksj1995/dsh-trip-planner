/**
 * Arco stylesheet filter.
 *
 * Arco's `arco.min.css` ships `normalize.css`, whose global element resets
 * (`body`, `html`, `a`, `*`, …) would restyle the whole host application.
 * This module keeps only the `.arco-*` component rules and the design-token
 * custom properties, so the injected stylesheet can never leak outside the
 * plugin's own components.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ARCO_CSS = path.join(here, 'node_modules', '@arco-design', 'web-react', 'dist', 'css', 'arco.min.css');

/** Split a CSS string on a separator that is not inside (), [] or a string. */
function splitTop(str, sepChar) {
  const out = [];
  let depthP = 0;
  let depthB = 0;
  let cur = '';
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if (c === '(') depthP++;
    else if (c === ')') depthP--;
    else if (c === '[') depthB++;
    else if (c === ']') depthB--;
    if (c === sepChar && depthP === 0 && depthB === 0) { out.push(cur); cur = ''; continue; }
    cur += c;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

function varsOnly(body) {
  const decls = splitTop(body, ';').map((d) => d.trim()).filter(Boolean);
  return decls.length > 0 && decls.every((d) => d.startsWith('--'));
}

function keepSelector(sel, body) {
  const t = sel.trim();
  if (!t) return false;
  if (t.indexOf('.arco') >= 0) return true;
  if (/^(body|html|:root)(\[[^\]]*\])?$/.test(t) && varsOnly(body)) return true;
  return false;
}

/** Strip every rule that is not an `.arco-*` rule or a token variable rule. */
export function filterArcoCss(css) {
  let out = '';
  let i = 0;
  const n = css.length;
  while (i < n) {
    if (css.startsWith('/*', i)) { const e = css.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    if (/\s/.test(css[i])) { i++; continue; }
    let j = i;
    while (j < n && css[j] !== '{' && css[j] !== '}') {
      if (css.startsWith('/*', j)) { const e = css.indexOf('*/', j + 2); j = e < 0 ? n : e + 2; continue; }
      j++;
    }
    if (j >= n) break;
    if (css[j] === ';') { i = j + 1; continue; }
    const sel = css.slice(i, j).trim();
    let depth = 0;
    let p = j;
    while (p < n) {
      if (css[p] === '{') depth++;
      else if (css[p] === '}') { depth--; if (depth === 0) break; }
      p++;
    }
    const body = css.slice(j + 1, p);
    i = p + 1;
    if (sel.startsWith('@')) {
      if (/^@(media|supports|layer|container|document)/i.test(sel)) {
        const inner = filterArcoCss(body);
        if (inner.trim()) out += sel + '{' + inner + '}';
      } else if (/^@keyframes/i.test(sel)) {
        out += sel + '{' + body + '}';
      }
      continue;
    }
    const kept = splitTop(sel, ',').map((s) => s.trim()).filter((s) => keepSelector(s, body));
    if (kept.length) out += kept.join(',') + '{' + body + '}';
  }
  return out;
}

/** The filtered Arco stylesheet, ready to inject. */
export function arcoCss() {
  const raw = fs.readFileSync(ARCO_CSS, 'utf8');
  return filterArcoCss(raw);
}
