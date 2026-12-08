# dsh-trip-planner

[![ci](https://github.com/ksj1995/dsh-trip-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/ksj1995/dsh-trip-planner/actions/workflows/ci.yml) [![release](https://github.com/ksj1995/dsh-trip-planner/actions/workflows/release.yml/badge.svg)](https://github.com/ksj1995/dsh-trip-planner/releases) [![changelog](https://img.shields.io/badge/changelog-1.0.0-blue)](CHANGELOG.md)


Travel planner for [DeepSeek Harness](https://github.com/DeepSeek-Harness) (DSH).

Configure a trip in a left-sidebar panel — travel window, trip type, purpose, must-visit sights, must-eat food, and reusable traveler profiles — then apply everything to the conversation, where the bundled `travel-planner` skill turns it into a detailed day-by-day itinerary in a fixed, table-first format.

![Travel planner panel](docs/screenshot.png)

---

## Features

- **Travel window** — a range picker with time down to the second; the start defaults to `00:00:00` and the end to `23:59:59`. The number of days is derived from the window, so nothing is asked twice.
- **Trip type** — `休闲` (relaxed) or `特种兵` (hardcore). It sets the global pace of the plan.
- **Main purpose** — `景点` / `美食` / `景+吃（均衡）`. It decides how each day splits between sights and meals.
- **Must-visit sights & must-eat food** — free-text lists. Every named sight is scheduled, and every named dish is placed in a specific meal.
- **Traveler profiles** — name, relation, birth year-month, age, energy level, dietary notes and remarks. Select profiles to travel with; the traveler count follows the selection. Age is computed from the birth month when given, and typed manually when it is not.
- **Applies to the conversation** — one click sends the parameters as a new message in the active conversation; the agent loads the `travel-planner` skill and writes the plan.


## Development

The complete workflow — toolchain, branching, build, release and marketplace submission — is documented in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

`develop` is the branch for day-to-day work; `release` publishes; `main` holds the released code.

```sh
npm --prefix build install        # once
npm --prefix build run bundle     # rebuild client.js after a source change
npm --prefix build run check      # lint + tests
```

Pushing to `release` tags the version, publishes the GitHub release and refreshes the marketplace index. See [AGENTS.md](AGENTS.md) for the full guide and [docs/RELEASING.md](docs/RELEASING.md) for the release procedure.

## Install

In the app, open **Plugins** → **Add plugin**, then install `dsh-trip-planner`.

From the command line:

```sh
dsh plugin --profile <your-profile> add github:ksj1995/dsh-trip-planner
```

Or download the prebuilt package from the
[latest release](https://github.com/ksj1995/dsh-trip-planner/releases/latest)
and install the `dsh-trip-planner-<version>.tgz` file.

The client bundle ships prebuilt, so installing never runs a build step.
Restart after installing from the command line.

## Usage

1. Click the travel icon in the left sidebar.
2. Fill in **行程信息** (travel window, trip type, purpose, sights, food, budget, departure, destination).
3. In **出游人员**, create profiles once and tick the ones joining this trip.
4. Click **应用到对话并生成计划**.

The plan arrives in the conversation as a structured itinerary: a summary, one table per day, six appendix tables (tickets, weather, lodging, luggage, activities, costs) and closing reminders.

## What the skill enforces

The bundled `travel-planner` skill is a real DSH runtime skill, registered by the Host half of this package. It binds the form to the planning process:

- every activity must fit inside the chosen travel window;
- the trip type sets the pace, and each person's energy level fine-tunes their own intensity;
- the main purpose sets the daily mix of sights and meals;
- must-visit sights are never dropped — other sights may be flagged as optional;
- must-eat food is written into specific meals, and dietary restrictions are applied to every meal;
- every row of every day table carries a cost estimate, with per-person and total totals at the end.

## Details

| | |
|---|---|
| Client UI | [Arco Design React](https://arco.design) (MIT) bundled against the host React |
| Runtime skill | `travel-planner` (see `skills/travel-planner.md`) |
| Works with | DSH `>=0.2.0-rc.2` |
| License | MIT |

The Arco stylesheet is filtered before bundling: only `.arco-*` component rules and the design-token variables are kept, so the plugin cannot restyle the host application. The plugin follows the host's light and dark themes.

## Repository layout

```
index.js                 Host half — registers the travel-planner skill
client.js                Prebuilt browser bundle (committed, so no build is needed to install)
cordis.patch.yml         Bundle patch — inserts the plugin row
locale/{en,zh}.json      Display metadata
skills/travel-planner.md The runtime skill body
docs/                    Detail document and screenshots
build/                   Source of client.js and the test suite
```

## Development

```sh
cd build
npm install
npm run bundle   # rebuild arco.bundle.cjs and ../client.js
npm run lint     # ESLint no-undef over the client sources
npm run test     # unit tests + a jsdom run of the built client
npm run check    # lint + tests + stylesheet safety check
```

`npm run test` runs the real built `client.js` against a jsdom harness that mirrors the DSH client-module loader, so a broken panel or an undefined identifier fails before it ships.

## License

MIT — see [LICENSE](LICENSE). Third-party notices are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
