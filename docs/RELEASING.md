# Releasing

The repository ships a GitHub Actions pipeline so a release is one command.

## Branches

| Branch | What happens on push |
| --- | --- |
| `main` | CI runs: build, verify the committed bundle, lint, test, preflight, validate the marketplace entry, dry-run pack. |
| `release` | The same checks, then tag, GitHub release, and (optionally) npm publish. |

## Releasing

```sh
# 1. bump the version — this is the single source of truth for the tag
npm version patch        # or minor / major

# 2. commit the version bump together with any source changes
git add -A && git commit -m "chore: release v$(node -p "require('./package.json').version")"

# 3. push to the release branch — the pipeline does the rest
git push origin release
```

The pipeline then:

1. installs the build dependencies and rebuilds `client.js`
2. fails if the rebuilt bundle differs from the committed one
3. lints, tests, preflights and packs the package
4. creates the annotated tag `v<version>` and pushes it
5. creates the GitHub release with the `.tgz` attached
6. publishes to npm when the `NPM_TOKEN` secret is present
7. records the release time, regenerates the marketplace index from it and
   commits the index to the `market-index` branch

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
