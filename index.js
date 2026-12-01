/**
 * Host half of the travel planner bundle.
 *
 * The panel itself is the Client module. This half owns the one piece the
 * browser cannot provide: the `travel-planner` skill that the agent loads when
 * the form is applied to the conversation. The skill body is the merged
 * planning-steps + output-format specification, shipped as a package asset.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const SKILL_NAME = 'travel-planner'
const PROVIDER_NAME = 'travel-planner'
const SKILL_BODY_URL = new URL('./skills/travel-planner.md', import.meta.url)

const DESCRIPTION = [
  'Plan a trip from the travel planner form: build a day-by-day itinerary with',
  'transport, tickets, sights, weather, food, lodging, luggage, activities and a',
  'cost breakdown, then output it in the fixed travel-plan format (summary, one',
  'table per day, six appendix tables, closing reminders).',
  'Use whenever the travel planner form parameters are applied to a conversation.',
].join(' ')

/** Cordis plugin name. */
export const name = 'travel-planner'
/** Services required by this half. */
export const inject = ['skills']

/** Register the `travel-planner` skill provider on `ctx.skills`. */
export function apply(ctx) {
  const resourceBase = {
    kind: 'directory',
    path: fileURLToPath(new URL('./skills/', import.meta.url)),
  }
  const candidate = {
    name: SKILL_NAME,
    description: DESCRIPTION,
    whenToUse: 'Use after the travel planner form has been applied to the conversation.',
    invocation: { modelInvocable: true, userInvocable: true },
    provider: PROVIDER_NAME,
    source: 'bundled',
    resourceBase,
    rank: 50,
    locator: SKILL_BODY_URL,
  }

  const provider = {
    name: PROVIDER_NAME,
    list: () => Promise.resolve([candidate]),
    async get() {
      return {
        name: candidate.name,
        description: candidate.description,
        whenToUse: candidate.whenToUse,
        invocation: candidate.invocation,
        provider: candidate.provider,
        source: candidate.source,
        resourceBase,
        content: readFileSync(SKILL_BODY_URL, 'utf8'),
      }
    },
  }

  ctx.skills.registerProvider(() => provider)
}
