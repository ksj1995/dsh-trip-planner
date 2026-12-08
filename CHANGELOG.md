# Changelog

All notable changes to this project are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project uses [semantic versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

Nothing yet.

## [1.0.3] - 2026-12-08

### Fixed

- The release workflow publishes its build log again. The marketplace step
  checks out the `market-index` branch, which was created from an older
  commit and has no `scripts/` directory, so the publisher was missing from
  the working tree when the log step ran. The step now returns to the
  workflow's commit first.

## [1.0.2] - 2026-12-08

Documentation and tooling. The plugin itself is unchanged.

### Added

- `docs/DEVELOPMENT.md`: the complete development and release playbook —
  toolchain, branch model, build loop, local install, release procedure,
  marketplace submission, optional npm publishing, and a troubleshooting table
  built from the failures hit while building this plugin.
- `scripts/publish-log.sh`: the shared publisher for the build log, used by
  both workflows.

### Changed

- The CI and release build logs now share one `ci-logs` branch instead of
  one branch each. The publisher fetches before it commits, forces the switch
  so a dirty working tree cannot abort it, and retries on a concurrent push.
- The publisher configures the git identity itself and the workflows write
  the run metadata explicitly, so a failed publish cannot pass unnoticed.

## [1.0.1] - 2026-12-02

Tooling and documentation only; the plugin itself is unchanged.

### Added

- `AGENTS.md` describing the layout, the commands, the branching model and
  the rules that must not be broken.
- `CHANGELOG.md`.
- A `develop` branch for day-to-day work; `release` publishes and `main`
  holds the released code.
- The release pipeline opens sync pull requests from `release` into `main`
  and `develop` after publishing.

### Changed

- The marketplace index takes its publish time from the release pipeline
  instead of asking the npm registry.
- The build log is published to the `ci-logs` branch, so a failed run can be
  read without the GitHub API.

## [1.0.0] - 2026-12-02

First public release.

### Added

- Left-sidebar travel planner panel for DeepSeek Harness.
- Travel window picker with hour/minute/second precision. The start defaults
  to `00:00:00` and the end to `23:59:59`; the number of days is derived from
  the window, so it is never asked twice.
- Trip type (`休闲` / `特种兵`) and main purpose (`景点` / `美食` /
  `景+吃（均衡）`) selectors that set the pace and the daily mix.
- Must-visit sights and must-eat food fields. Every named sight is scheduled
  and every named dish is placed in a specific meal.
- Reusable traveler profiles: name, relation, birth year-month, age, energy
  level, dietary notes and remarks. The age is computed from the birth month
  when one is given, and typed by hand otherwise.
- One-click "apply to the conversation": the parameters are sent to the
  active conversation, the agent loads the `travel-planner` skill and writes
  the plan.
- The `travel-planner` skill, carrying the planning-procedure and
  output-format specifications.
- English and Chinese panel metadata.
- A prebuilt client bundle, so installing from GitHub never runs a build.

### Changed

- The panel was rebuilt on Arco Design React, replacing the hand-written CSS.
- The Arco stylesheet is filtered down to its `.arco-*` rules so it cannot
  restyle the host application.
- The package was renamed to `dsh-trip-planner`; storage keys under the old
  `@local/travel-planner` name are migrated automatically on first read.

[Unreleased]: https://github.com/ksj1995/dsh-trip-planner/compare/v1.0.3...HEAD
[1.0.3]: https://github.com/ksj1995/dsh-trip-planner/compare/v1.0.2...v1.0.3
[1.0.2]: https://github.com/ksj1995/dsh-trip-planner/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/ksj1995/dsh-trip-planner/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/ksj1995/dsh-trip-planner/releases/tag/v1.0.0
