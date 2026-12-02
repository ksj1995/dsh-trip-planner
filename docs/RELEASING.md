# Releasing

The version in `package.json` is the single source of truth for the tag.

## Branching model

```
develop ──── feature work lands here ────┐
   │                                     │  merge when stable
   ▼                                     ▼
release ──── push here to publish ───> tag + GitHub Release + market index
   │
   └── after the release, the pipeline opens pull requests into `main` and `develop`
```

| Branch | Holds | Pushing here |
| --- | --- | --- |
| `develop` | Day-to-day work. | Runs CI only. |
| `release` | The code for the next version. | Runs CI **and** the full release pipeline. |
| `main` | The published code. | Runs CI only. |

Two branches are written by the pipeline, never by hand:

| Branch | Content |
| --- | --- |
| `market-index` | The generated format-1 index, at `index/index.json`. |
| `ci-logs` | The CI build log, readable without the GitHub API. |
| `release-logs` | The release build log, readable without the GitHub API. |

## Releasing

```sh
# 1. cut the release: bring the stable work from develop into release
git checkout release
git merge develop

# 2. bump the version
npm version patch        # or minor / major

# 3. commit the version bump together with any source changes
git add -A && git commit -m "chore: release v$(node -p "require('./package.json').version")"

# 4. push to the release branch — the pipeline does the rest
git push origin release
```

The pipeline then:

1. installs the build dependencies and rebuilds `client.js`
2. fails if the rebuilt bundle differs from the committed one
3. lints, tests, preflights and packs the package
4. creates the annotated tag `v<version>` and pushes it
5. creates the GitHub release with the `.tgz` attached
6. syncs `main` and `develop` with the released code — it opens a pull
   request when the repository allows the Actions token to do so, and pushes
   the branches directly otherwise
7. records the release time, regenerates the marketplace index from it and
   commits the index to the `market-index` branch
8. publishes the build log to the `ci-logs` branch

## Reading a failed build

The log is committed to the `ci-logs` branch, so it can be read from a plain
URL without the GitHub API:

```
https://raw.githubusercontent.com/ksj1995/dsh-trip-planner/ci-logs/logs/ci-latest.log
https://raw.githubusercontent.com/ksj1995/dsh-trip-planner/release-logs/logs/release-latest.log
```

## npm publishing (optional, off by default)

This plugin is distributed through GitHub, so the release tarball is the
installable artifact and npm is not required. The npm step only runs when a
workflow is started by hand with `publish_npm` checked, or when the
`NPM_TOKEN` secret is present.

npm requires account 2FA or a bypass-2FA granular token.

1. Create a token: <https://www.npmjs.com/settings/access-tokens/new>
   - type **Granular access token**
   - package access **Read and write** (publish and stage)
   - **Bypass 2FA** enabled
   - scope **All packages** or just `dsh-trip-planner`
2. Add it as a repository secret:
   **Settings → Secrets and variables → Actions → New repository secret**
   - name: `NPM_TOKEN`
   - value: the token
3. Keep the npm publish step enabled (it only runs when the secret exists).

Publishing uses `--provenance`, so the npm page links back to the commit
that produced the tarball.

## Manual publishing

The pipeline can also be triggered by hand from
**Actions → release → Run workflow**, with a `publish_npm` checkbox.

## What a user installs

```sh
dsh plugin add github:ksj1995/dsh-trip-planner
```

or, from the GitHub release page, the attached `dsh-trip-planner-<version>.tgz`.

The client bundle is committed to the repository, so installing never runs a
build step.
