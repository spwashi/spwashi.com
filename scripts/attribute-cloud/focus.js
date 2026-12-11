// Paths scope the evidence shown in each view. A file can serve several focuses.
export const focuses = {
  all: {
    label: 'Whole workspace',
    description: 'Trace attributes across site code, worker units, and Spw files.',
    paths: /.*/,
  },
  care: {
    label: 'Care & composition',
    description: 'Follow kept records, live expressions, and the next move in the cauldron.',
    reference: '.agents/plans/cauldron-lens-composition/PLAN.md',
    paths: /(?:^care\/|cauldron|care-arc|care-handle|field-composition|kept-record|lens-modes)/,
  },
  routes: {
    label: 'Routes & membership',
    description: 'Inspect the visitor paths connecting membership, research, RPG, and care.',
    reference: '.agents/plans/route-audit/PLAN.md',
    paths: /^(?:membership|research|rpg|care|_partials)\/|route-(?:audit|runtime|links)|character-sheet/,
  },
  attention: {
    label: 'Attention & material',
    description: 'Follow arrival posture and attention through the site and its material studies.',
    reference: '.spw/conventions/attention-field.spw',
    paths: /attention|arrival|material|resonance|texture-website|peer-kit/,
  },
  authoring: {
    label: 'Spw & authoring',
    description: 'Follow the language from source tokens to the site’s editor and the Quest rooms.',
    reference: '.agents/plans/spellcraft-authoring/PLAN.md',
    paths: /^\.spw\/language\/|spw-quest|spw-parser|workbench-reader|spellcraft|spw-code|spw-cms/,
  },
  workers: {
    label: 'Worker cluster',
    description: 'Choose a host unit to inspect its attribute evidence and serving notes.',
    reference: 'workers/cluster.json',
    paths: /^workers\//,
  },
};

export function scopeEvidence(refs, focus, unit) {
  if (focus === 'all') return refs;
  return refs.filter(ref => focuses[focus].paths.test(ref.path) &&
    (!unit || ref.path.startsWith(unit.dir + '/')));
}
