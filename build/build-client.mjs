/**
 * Compose the published `client.js` from the Arco bundle and the filtered
 * Arco stylesheet.
 *
 * The factory form keeps the loader contract: the file registers a lazy
 * factory through `window.__ModuleLoader__.load`, and React/ReactDOM stay
 * external so the plugin shares the host's React instance.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { arcoCss } from './arco-css.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');

const bundle = fs.readFileSync(path.join(here, 'arco.bundle.cjs'), 'utf8');
const css = arcoCss();

const wrapper = `(function(){
var __ARCO_CSS=${JSON.stringify(css)};
window.__ModuleLoader__.load({
  id: '@local/travel-planner',
  factory: function(require){
    try {
      if (typeof document !== 'undefined' && !document.querySelector('style[data-plugin="@local/travel-planner-arco"]')) {
        var st = document.createElement('style');
        st.setAttribute('data-plugin', '@local/travel-planner-arco');
        st.textContent = __ARCO_CSS;
        document.head.appendChild(st);
      }
    } catch (e) {}
    function shim(name){ if (name === 'util') { return { types: {} }; } return require(name); }
    var module = { exports: {} };
    (function(module, exports, require){
${bundle}
    })(module, module.exports, shim);
    return module.exports.createClient();
  }
});
})();
`;

fs.writeFileSync(path.join(root, 'client.js'), wrapper, 'utf8');

console.log('client.js written:', wrapper.length, 'bytes (css', css.length, '| bundle', bundle.length, ')');
