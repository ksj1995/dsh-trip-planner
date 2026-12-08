# AGENTS.md

Guidance for AI agents and contributors working on **dsh-trip-planner**, a
plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)
(DSH).

Read this before changing anything. The details below are not obvious from the
code alone, and several of them were learned the hard way.

---

## What this project is

A DSH plugin that plans trips. The user fills a form in a left-sidebar panel
(travel window, trip type, main purpose, must-visit sights, must-eat food,
traveler profiles), presses one button, and the parameters are sent to the
active conversation. The agent then loads the bundled `travel-planner` skill
and writes a detailed day-by-day itinerary in a fixed, table-first format.

The plugin has two halves:

| File | Runs in | Responsibility |
| --- | --- | --- |
| `index.js` | Host | Registers the `travel-planner` skill provider. |
| `client.js` | Browser | The panel UI (Arco Design, prebuilt and committed). |

---

## Repository layout

```
index.js                    Host half — skill registration
client.js                   Browser bundle — PREBUILT AND COMMITTED (see below)
cordis.patch.yml            Loader row: id travel-planner, name dsh-trip-planner
package.json                Identity, dsh manifest, engines.dsh, publishConfig
skills/travel-planner.md    The skill body (contains the user's two specs)
locale/{en,zh}.json         Panel metadata
assets/                     icon-180.png (market tile), screenshot-1.png
docs/                       DETAIL.md, DETAIL.zh.md, screenshot.png, RELEASING.md
market/data/plugins/        Entry file for the awesome-dsh-plugin catalogue
build/                      Build pipeline: sources, tests, tooling
docs/DEVELOPMENT.md           The full development and release playbook
.github/workflows/          ci.yml and release.yml
```

### The build directory

`build/` holds the real sources. The browser bundle is produced from them:

| File | Purpose |
| --- | --- |
| `build/entry.jsx` | The Arco panel component. |
| `build/logic.mjs` | Pure logic: dictionaries, age maths, prompt building, storage. |
| `build/arco-css.mjs` | Filters Arco's stylesheet down to `.arco-*` rules. |
| `build/build-client.mjs` | Wraps the esbuild output into the published `client.js`. |
| `build/test-logic.mjs` | Unit tests for the logic. |
| `build/harness-ui.mjs` | Drives the real panel in jsdom. |
| `build/check.mjs` | Asserts no global CSS reset leaked into the host. |
| `build/preflight.mjs` | 31 checks that run before every pack. |
| `build/check-market-entry.mjs` | Validates the catalogue entry against its rules. |
| `build/make-index.mjs` | Generates the format-1 marketplace index. |

`build/package.json` and `build/package-lock.json` are **separate** from the
root package. The root package is the published artifact; `build/` is the
toolchain and is excluded from the tarball.

---

## Commands

```sh
# one-time setup
npm --prefix build install

# rebuild the browser bundle — REQUIRED after any change under build/
npm --prefix build run bundle

# everything: lint + unit tests + the jsdom interaction harness
npm --prefix build run check

# the single CSS safety check
node build/check.mjs

# publish readiness (also runs automatically via prepack)
node build/preflight.mjs

# the marketplace catalogue entry
node build/check-market-entry.mjs
node build/make-index.mjs index.json
```

`npm --prefix build run bundle` rewrites `client.js` at the repository root.
**Commit that file together with the source change** — CI rebuilds and compares
byte for byte, and a mismatch fails the build.

---

## Branching model

```
develop ──── feature work lands here ────┐
   │                                     │  merge when stable
   ▼                                     ▼
release ──── push here to publish ───> tag + GitHub Release + market index
   │
   └── after the release, the pipeline syncs `main` and `develop`
```

| Branch | Holds | Pushing here |
| --- | --- | --- |
| `develop` | Day-to-day work. | Runs CI only. |
| `release` | The code for the next version. | Runs CI **and** the full release pipeline. |
| `main` | The published code. | Runs CI only. |

Two more branches are written by the pipeline, never by hand:

| Branch | Content |
| --- | --- |
| `market-index` | The generated format-1 index, at `index/index.json`. |
| `ci-logs` | The CI build log, readable without the GitHub API. |
| `release-logs` | The release build log, readable without the GitHub API. |

---

## Releasing

The version in `package.json` is the single source of truth for the tag.

```sh
# 1. cut the release: merge the stable work from develop into release
git checkout release
git merge develop

# 2. bump the version
npm version patch          # or minor / major

# 3. commit and publish
git commit -am "chore: release v$(node -p "require('./package.json').version")"
git push origin release
```

The pipeline then runs: install → rebuild → verify the committed bundle →
lint → test → preflight → pack → tag → GitHub Release with the `.tgz` →
sync `main` and `develop` → record the release time → regenerate the
marketplace index → publish the build log.

The sync step prefers a pull request, but that needs the repository setting
**Allow GitHub Actions to create and approve pull requests** (Settings →
Actions → General → Workflow permissions). While that setting is off, the
API answers 403 and the pipeline updates the branches directly instead.
Either way the two branches end up on the released commit.

npm publishing exists but is **off by default** — the plugin ships through
GitHub, and the release tarball is the installable artifact. The npm step
only runs on a manual `workflow_dispatch` with `publish_npm` checked.

See `docs/RELEASING.md` for the full description.

---

## Rules that must not be broken

### 1. The skill body is the user's specification — keep it verbatim

`skills/travel-planner.md` embeds two specification documents written by the
user: a planning-procedure spec and an output-format spec. **The output
format is a hard constraint** — summary, then one five-column table per day,
then six appendix tables, then the closing reminders. Do not restructure,
reword, summarise or "improve" those sections.

If the file is edited, verify the two specs are still character-for-character
identical to their originals before committing.

### 2. The client bundle is committed and must stay reproducible

Users install from GitHub and never run a build, so `client.js` has to be in
the repository and has to match its sources. The CI step "Verify the
committed bundle matches the build" enforces this. If it fails, run
`npm --prefix build run bundle` and commit the result.

### 3. The loader module id must equal the package name

`build/build-client.mjs` emits `window.__ModuleLoader__.load({ id: ... })`.
The loader rejects a module whose id does not match the package name, and the
failure is silent — the panel just renders nothing. The package name is
`dsh-trip-planner`, so the id must be `dsh-trip-planner`.

The same applies to `cordis.patch.yml`: the row must name the package, not a
stale alias. A leftover `@local/...` name there breaks every install.

### 4. Arco's stylesheet must stay isolated

Arco ships `normalize.css` inside `arco.min.css`. Injecting it verbatim
restyles the whole host application. `build/arco-css.mjs` keeps only the
`.arco-*` component rules and the design-token custom properties.
`build/check.mjs` fails the build if a global reset (`*`, `html`, `body`,
`a`) sneaks back in. Do not bypass that filter.

### 5. The prompt must not depend on the machine locale

`build/logic.mjs` reads `navigator.language` once at module load to pick the
panel language. That value must never leak into the generated prompt
silently: `buildPrompt(form, profiles, lang)` takes an explicit language for
a single call. The panel passes nothing and follows the browser; the tests
pass an explicit value and cover both the Chinese and the English path.

A prompt that changes with the machine locale is a bug — it produced one
already, where the tests only passed on the author's Chinese machine.

### 6. Local storage keys belong to the package namespace

Drafts and profiles live under `dsh-trip-planner/draft` and
`dsh-trip-planner/profiles`. `readStored()` migrates the pre-rename
`@local/travel-planner/*` keys on first read, so existing users keep their
data. Keep that migration working.

### 7. Keep the catalogue entry valid

`market/data/plugins/ksj1995__dsh-trip-planner.yml` must keep its filename in
the `owner__repo.yml` shape, a `https://github.com/owner/repo` URL, a category
from the published list, and a single-line `description.en` that ends with a
period. Run `node build/check-market-entry.mjs` after editing it.

---

## Testing notes

- `build/harness-ui.mjs` renders the real panel in jsdom and drives the
  actual controls. It seeds local storage first, so it exercises the real
  persistence path.
- jsdom's `navigator.language` defaults to `en-US`; the harness overrides it
  to `zh-CN` explicitly. Do not remove that.
- Arco's focus-lock needs `HTMLIFrameElement`, so the harness mirrors the
  jsdom constructors onto `global`. Keep that in place.
- The panel must not crash on mount. A single undefined identifier unmounts
  the whole React tree and the panel renders as a blank area, with no error
  in the console — which is why ESLint runs with `no-undef`.

---

## Dependencies

`@arco-design/web-react` is bundled into `client.js` (MIT licence, see
`THIRD-PARTY-NOTICES.md`). React and ReactDOM stay **external** so the plugin
shares the host application's React instance. Do not bundle React.

The plugin itself has **no runtime dependencies** — it is self-contained
apart from what the host provides.

---

## Commit style

Short, imperative subject lines. Conventional-ish prefixes are used:

```
feat:      a new capability
fix:       a bug fix
ci:        workflow changes
chore:     housekeeping
docs:      documentation
```

Two examples from the history that show the expected granularity:

```
fix: make the generated prompt independent of the machine locale
ci: configure the git identity before tagging
```
