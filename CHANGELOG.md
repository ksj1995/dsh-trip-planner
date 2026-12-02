# Changelog

All notable changes to this project are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project uses [semantic versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

Nothing yet.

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

[Unreleased]: https://github.com/ksj1995/dsh-trip-planner/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/ksj1995/dsh-trip-planner/releases/tag/v1.0.0
