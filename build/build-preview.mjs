/**
 * Build the standalone preview page used for repository screenshots.
 *
 * It bundles React locally (unlike the shipped client, which resolves React
 * from the host) so the page runs in any browser without a module loader.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { arcoCss } from './arco-css.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, '..', 'docs');
fs.mkdirSync(outDir, { recursive: true });

const bundlePath = path.join(here, 'preview.bundle.js');
await build({
  entryPoints: ['preview-entry.jsx'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'chrome110',
  jsx: 'transform',
  minify: true,
  outfile: bundlePath,
  absWorkingDir: here,
});

const css = arcoCss();
const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>dsh-trip-planner · preview</title>
<style>
  html, body { margin: 0; padding: 0; background: #f7f8fa; }
  #root { min-height: 100vh; }
  /* host theme tokens, approximating the DSH light theme */
  :root {
    --dsw-alias-bg-base: #ffffff;
    --dsw-alias-bg-layer-1: #ffffff;
    --dsw-alias-bg-layer-2: #f7f8fa;
    --dsw-alias-bg-overlay: #ffffff;
    --dsw-alias-border-l1: #e5e6eb;
    --dsw-alias-border-l2: #c9cdd4;
    --dsw-alias-brand-primary: #165dff;
    --dsw-alias-label-primary: #1d2129;
    --dsw-alias-label-secondary: #4e5969;
    --dsw-alias-state-error-primary: #f53f3f;
    --dsw-alias-state-success-primary: #00b42a;
    --dsw-specific-sidebar-fill: #f7f8fa;
  }
</style>
<style>${css}</style>
</head>
<body>
<div id="root"></div>
<script src="./preview.bundle.js"></script>
</body>
</html>
`;

fs.writeFileSync(path.join(outDir, 'preview.html'), html, 'utf8');
console.log('preview written:', path.join(outDir, 'preview.html'), '| css bytes:', css.length);
