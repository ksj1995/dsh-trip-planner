import fs from 'node:fs';
const final = fs.readFileSync('../client.js', 'utf8');
// extract the CSS string literal content between __ARCO_CSS=" and ";
const m = final.match(/var __ARCO_CSS=(.*?);\nwindow\.__ModuleLoader__/s);
const css = m ? JSON.parse(m[1]) : '';
console.log('css length:', css.length);
const re = /([^{}]*\*[^{}]*)\{/g;
let mm; const sels = new Set();
while ((mm = re.exec(css))) { const s = mm[1].trim().slice(-100); if (s) sels.add(s); }
console.log('selectors containing * count:', sels.size);
for (const s of [...sels].slice(0, 15)) console.log('   |', s);
console.log('global *{ :', /(^|[};])\*\s*\{/.test(css));
console.log('a{ :', /(^|[};])a\{/.test(css), 'b{ :', /(^|[};])b\{/.test(css), 'html{ :', /(^|[};])html\{/.test(css));
console.log('body{ count:', (css.match(/(^|[};])body\{/g) || []).length);
console.log('body[arco-theme count:', (css.match(/body\[arco-theme/g) || []).length);
console.log('url( count:', (css.match(/url\(/g) || []).length);
console.log('@font-face:', (css.match(/@font-face/g) || []).length);
// show all selectors that are pure-element (start with body/html/*) and their decls to ensure var-only
const rules = css.split('}');
for (const r of rules) {
  const k = r.lastIndexOf('{');
  if (k < 0) continue;
  const sel = r.slice(0, k).trim();
  const sel2 = sel.split(';').pop().trim();
  if (/^(body|html|\*|:root)(\[[^\]]*\])?$/.test(sel2)) {
    const decl = r.slice(k + 1).trim();
    const nonVar = decl.split(';').map((d) => d.trim()).filter(Boolean).filter((d) => !d.startsWith('--'));
    if (nonVar.length) console.log('GLOBAL NON-VAR RULE:', sel2, '=>', nonVar.slice(0, 3));
  }
}
console.log('done');
