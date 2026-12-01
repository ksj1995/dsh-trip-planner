/**
 * Harness that runs the plugin's built client.js the way the DSH browser module
 * loader does: a `window.__ModuleLoader__.load({ id, factory })` registration
 * and a `require` that resolves seeded modules (react / react-dom) or throws.
 */
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><head></head><body><div id="root"></div></body></html>', { url: 'http://127.0.0.1:51395/', pretendToBeVisual: true });
global.window = dom.window;
global.document = dom.window.document;
try { Object.defineProperty(global, 'navigator', { value: dom.window.navigator, configurable: true }); } catch (e) { /* keep default */ }
global.HTMLElement = dom.window.HTMLElement;
global.Element = dom.window.Element;
global.Node = dom.window.Node;
global.getComputedStyle = dom.window.getComputedStyle;
global.MutationObserver = dom.window.MutationObserver;
global.requestAnimationFrame = dom.window.requestAnimationFrame?.bind(dom.window) ?? ((cb) => setTimeout(cb, 16));
global.cancelAnimationFrame = dom.window.cancelAnimationFrame?.bind(dom.window) ?? clearTimeout;
global.IS_REACT_ACT_ENVIRONMENT = true;

const react = (await import('react')).default;
const reactDom = await import('react-dom');

const clientSrc = fs.readFileSync('../client.js', 'utf8');

let factory = null;
dom.window.__ModuleLoader__ = {
  load(def) { factory = def.factory; },
};

try {
  // eslint-disable-next-line no-new-func
  new Function('window', 'document', 'navigator', clientSrc)(dom.window, dom.window.document, dom.window.navigator);
} catch (error) {
  console.log('❌ script evaluation threw:', error && error.stack ? error.stack.split('\n').slice(0, 6).join('\n') : error);
  process.exit(1);
}

if (!factory) { console.log('❌ no factory registered'); process.exit(1); }
console.log('✔ factory registered');

// require() mirrors the loader: seed words resolve, unknown specifiers throw.
const seed = new Map([['react', react], ['react-dom', reactDom], ['react-dom/client', reactDom]]);
function makeRequire() {
  return function require(spec) {
    if (seed.has(spec)) return seed.get(spec);
    throw new Error(`client-modules: require("${spec}") missed the module table`);
  };
}

let client;
try {
  client = factory(makeRequire());
} catch (error) {
  console.log('❌ factory threw:', error && error.stack ? error.stack.split('\n').slice(0, 12).join('\n') : error);
  process.exit(1);
}
console.log('✔ factory executed:', Object.keys(client));

// Build a tiny Cordis-like ctx and apply the client, then render the main panel.
const registrations = [];
const ctx = {
  effect(fn) { const cleanup = fn(); registrations.push(cleanup); return cleanup; },
  inject(names, fn) { if (typeof fn === 'function') fn(ctx); return () => {}; },
  get(name) { return undefined; },
  slots: {
    inject(slotKey, cb) { registrations.push(cb()); return () => {}; },
    register(meta, component) { return { meta, component }; },
  },
};
try {
  client.apply(ctx);
} catch (error) {
  console.log('❌ apply threw:', error && error.stack ? error.stack.split('\n').slice(0, 12).join('\n') : error);
  process.exit(1);
}
console.log('✔ apply() ok');

// Render the registered main-panel component into the DOM.
const slot = registrations.find((r) => r && r.meta && r.meta.name === 'main');
if (!slot) { console.log('❌ no main slot registration'); process.exit(1); }
const root = dom.window.document.getElementById('root');
try {
  const { createRoot } = reactDom;
  const r = createRoot(root);
  r.render(react.createElement(slot.component, {}));
  await new Promise((res) => setTimeout(res, 400));
  const html = root.innerHTML;
  console.log('✔ render ok, html length:', html.length);
  console.log('  contains panel markup:', html.includes('tp-page'), '| has heading:', html.includes('tp-title'));
  if (!html.includes('tp-page')) {
    console.log('  --- rendered html (first 800 chars) ---');
    console.log(html.slice(0, 800));
  }
} catch (error) {
  console.log('❌ render threw:', error && error.stack ? error.stack.split('\n').slice(0, 14).join('\n') : error);
  process.exit(1);
}
