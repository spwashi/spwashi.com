/**
 * modules/cards/seed-text.js
 * ---------------------------------------------------------------------------
 * Seed card templates, home addresses, and Spw serialization / parsing.
 *
 * A leaf on purpose: spw-paste mounts across provenance pages in idle-default
 * and only needs to recognize a pasted seed and know its home. Keeping the
 * schema and text reader apart from the SeedCard DOM widget avoids pulling
 * visible-seed-cards onto pages that never open a card.
 */

/** Seed card templates — pivot between these */
export const SEED_TEMPLATES = {
  newyear: {
    label: 'new year',
    sigil: '^seed[NewYear.Joy year:',
    fields: [
      { key: 'threshold', op: '>', label: 'threshold', placeholder: 'what you are crossing from → into', hint: 'The boundary. What is behind you, what is ahead.' },
      { key: 'vow',       op: '^', label: 'vow',       placeholder: 'one thing you mean, stated plainly', hint: 'One commitment. Not a resolution list — one load-bearing thing.' },
      { key: 'bundle',    op: '~', label: 'bundle',    placeholder: 'what deserves another cycle', hint: 'Compress: what carries forward. Cull the rest.' },
      { key: 'relay',     op: '~', label: 'relay',     placeholder: 'how this travels outward', hint: 'How joy spreads. A card, a meal, a message, a practice.' },
      { key: 'revisit',   op: '?[', label: 'revisit',  placeholder: 'what should return in March, with more life', hint: 'Revisit after the first charge fades. When? After you have lived with the vow a while.' },
    ],
  },
  session: {
    label: 'session',
    sigil: '^seed[Session year:',
    fields: [
      { key: 'date',      op: '@', label: 'date',      placeholder: 'YYYY-MM-DD', hint: 'The event marker.' },
      { key: 'scene',     op: '^', label: 'scene',     placeholder: 'where and what', hint: 'The setting and circumstance.' },
      { key: 'turn',      op: '>', label: 'turn',      placeholder: 'what shifted', hint: 'The pivot — what changed or was revealed.' },
      { key: 'carry',     op: '~', label: 'carry',     placeholder: 'what continues', hint: 'Open threads, unresolved questions, living arcs.' },
      { key: 'revisit',   op: '?[', label: 'revisit',  placeholder: 'return after next session', hint: 'What needs more context before it resolves.' },
    ],
  },
  wonder: {
    label: 'wonder',
    sigil: '^seed[Wonder.Prompt year:',
    fields: [
      { key: 'question',  op: '?', label: 'question',  placeholder: 'the open question', hint: 'The thing you are genuinely uncertain about.' },
      { key: 'tension',   op: '!', label: 'tension',   placeholder: 'what resists the answer', hint: 'The constraint or opposing force.' },
      { key: 'material',  op: '^', label: 'material',  placeholder: 'what substrate could hold this', hint: 'A card, a code experiment, a recipe, a diagram.' },
      { key: 'relay',     op: '~', label: 'relay',     placeholder: 'who else should wonder about this', hint: 'Who benefits from this question existing.' },
      { key: 'revisit',   op: '?[', label: 'revisit',  placeholder: 'return when you have more evidence', hint: 'This is a probe — it should come back with more life.' },
    ],
  },

  services: {
    label: 'services',
    sigil: '^seed[Services.Offer ref:',
    fields: [
      { key: 'offer',     op: '>', label: 'offer',     placeholder: 'what you bring', hint: 'State what you do, plainly. Engineering, teaching, systems design, tooling, play facilitation.' },
      { key: 'scope',     op: '^', label: 'scope',     placeholder: 'what a collaboration looks like', hint: 'What is included. What is not. What a good engagement produces.' },
      { key: 'rate',      op: '@', label: 'rate',      placeholder: 'how this is priced or negotiated', hint: 'Rate, range, or trade. Be direct. Context can soften what numbers cannot.' },
      { key: 'context',   op: '~', label: 'context',   placeholder: 'where I already work', hint: 'RPG Wednesday, Pretext.js, spw-workbench, spwashi.com — the work is visible.' },
      { key: 'contact',   op: '>', label: 'contact',   placeholder: 'how to reach me', hint: 'Email, link, or shared context. Make the first step easy.' },
    ],
  },

  folio: {
    label: 'folio order',
    sigil: '^seed[Folio.Order ref:',
    fields: [
      { key: 'piece',     op: '>', label: 'piece',     placeholder: 'which folio, tier, or motif', hint: 'A scan you saw, a new / legacy / integrated starting point, or a motif you want painted.' },
      { key: 'form',      op: '^', label: 'form',      placeholder: 'original, print, collage, or custom', hint: 'The physical form you want. Prints and collages mint from the same scanned source.' },
      { key: 'story',     op: '~', label: 'story',     placeholder: 'a lore.land scene, or your own', hint: 'A chapter, character, or scene the piece should carry. Leave empty if the picture is enough.' },
      { key: 'range',     op: '@', label: 'range',     placeholder: 'what you can put toward it', hint: 'A number or a range. The planning bands sit above this card; commissions live on the services ladder.' },
      { key: 'relay',     op: '~', label: 'relay',     placeholder: 'how to reach you, roughly where it ships', hint: 'Email, handle, or the chat we already share. A city is enough until packed weight is known. A screenshot of this card is an order.' },
    ],
  },

  ask: {
    label: 'ask',
    sigil: '^seed[Ask.Card ref:',
    fields: [
      { key: 'need',      op: '>', label: 'need',      placeholder: 'what I need right now', hint: 'Be specific. Food, a bill, supplies, time. Vague asks are harder to answer.' },
      { key: 'context',   op: '^', label: 'context',   placeholder: 'why now / what is happening', hint: 'The situation. Enough context to make the ask feel real, not performative.' },
      { key: 'amount',    op: '@', label: 'amount',    placeholder: 'how much / how many', hint: 'A number, if relevant. Or a range. Make it easy to act.' },
      { key: 'offer',     op: '~', label: 'offer',     placeholder: 'what I can offer in return', hint: 'Optional. Time, skills, a session seed, a future exchange. Or just gratitude.' },
      { key: 'relay',     op: '~', label: 'relay',     placeholder: 'how to send or respond', hint: 'A link, an address, a method. Make the path frictionless.' },
    ],
  },

  // Pinned: offered only where a host names it (data-templates="costuming").
  costuming: {
    label: 'costume sheet',
    sigil: '^seed[Costuming.Way year:',
    pinned: true,
    fields: [
      { key: 'appeared',  op: '@', label: 'who you appeared as', placeholder: 'a figure, a character, a name', hint: 'The figure, character, or name. A costume, a character, a voice.' },
      { key: 'affirms',   op: '^', label: 'what it affirms', placeholder: 'what the costume says yes to', hint: 'What the costume says yes to: a self you are growing into, a value, a joy. Name it plainly.' },
      { key: 'source',    op: '~', label: 'where you met it, who taught it', placeholder: 'where it came from', hint: 'Where the costume or the practice came from, and what is not yours to claim.' },
      { key: 'stayed',    op: '.', label: 'what stayed', placeholder: 'what remained after the night', hint: 'What remained after the night. It may be more than you expected.' },
      { key: 'learning',  op: '?[', label: 'what you are still learning', placeholder: 'what you are still working out', hint: 'Change is a practice. Name what you are still working out, and when you will look again.' },
    ],
  },
};

/** Generate the Spw seed block from current field values */
export function buildSeedText(template, year, values) {
  const { sigil, fields } = template;
  const header = `${sigil}${year}]`;
  const lines = fields.map((f) => {
    const val = values[f.key] || '';
    return `  ${f.key.padEnd(10)}: ${JSON.stringify(val)}`;
  });
  return `${header}{\n${lines.join('\n')}\n}`;
}

/** Where each template's card lives, so a pasted seed can go home and fill it. */
export const SEED_HOMES = Object.freeze({
  newyear: { href: '/newyear/#seed-card', card: 'newyear-seed-2026', place: 'New Year' },
  session: { href: '/newyear/#seed-card', card: 'newyear-seed-2026', place: 'New Year' },
  wonder: { href: '/newyear/#seed-card', card: 'newyear-seed-2026', place: 'New Year' },
  services: { href: '/services/#spw-services-card', card: 'spw-services-card', place: 'Services' },
  ask: { href: '/services/#spw-ask-card', card: 'spw-ask-card', place: 'Services' },
  folio: { href: '/design/folios/#folio-request', card: 'folio-request-2026', place: 'Art' },
  costuming: { href: '/holidays/costuming/#costume-sheet', card: 'costuming-seed-2026', place: 'Costuming' },
});

export const SEED_HANDOFF_KEY = 'spw.seed.handoff';

const ESCAPES = Object.freeze({ n: '\n', t: '\t', r: '\r', '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f' });

/**
 * Read one quoted value starting at its opening quote. Escapes are honored.
 * Seeds copied before values were escaped can hold a bare quote or a line
 * break, so a quote closes the value only where the rest of its line is empty
 * or closes the block.
 */
function readQuoted(text, quoteAt) {
  let value = '';
  let i = quoteAt + 1;
  for (; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '\\' && i + 1 < text.length) {
      const next = text[i + 1];
      const hex = text.slice(i + 2, i + 6);
      if (next === 'u' && /^[0-9a-fA-F]{4}$/.test(hex)) {
        value += String.fromCharCode(parseInt(hex, 16));
        i += 5;
      } else {
        value += ESCAPES[next] ?? next;
        i += 1;
      }
      continue;
    }
    if (ch === '"') {
      const lineEnd = text.indexOf('\n', i + 1);
      const rest = text.slice(i + 1, lineEnd < 0 ? text.length : lineEnd);
      if (/^\s*\}?\s*$/.test(rest)) return { value, end: i + 1 };
    }
    value += ch;
  }
  return { value, end: i };
}

/**
 * Read a copied seed back: which template it came from, its year or ref, and
 * the value of each field the template knows. Returns null for text that holds
 * no seed. The earliest seed in the text wins.
 */
export function readSeedText(source) {
  const text = String(source ?? '');
  let found = null;
  for (const [key, template] of Object.entries(SEED_TEMPLATES)) {
    const unquotedBase = template.sigil.replace(/\s+\w+:$/, '');
    const stem = unquotedBase.slice('^seed['.length);
    const markAttr = template.sigil.slice(unquotedBase.length);
    const bare = `${unquotedBase}]`;
    const quotedBase = `^seed["${stem}"`;
    const quotedMarkedSigil = markAttr ? `${quotedBase}${markAttr}` : '';
    const quotedPlain = `${quotedBase}]`;
    const candidates = [
      [template.sigil, template.sigil.length],
      [bare, bare.length - 1],
      ...(quotedMarkedSigil ? [[quotedMarkedSigil, quotedMarkedSigil.length]] : []),
      [quotedPlain, quotedPlain.length - 1],
    ];
    for (const [needle, head] of candidates) {
      const at = text.indexOf(needle);
      if (at >= 0 && (!found || at < found.at)) found = { at, key, template, head };
    }
  }
  if (!found) return null;
  const { at, key, template, head } = found;
  const close = text.indexOf(']', at + head);
  const open = close < 0 ? -1 : text.indexOf('{', close);
  if (open < 0) return null;
  const known = new Set(template.fields.map((field) => field.key));
  const values = {};
  const line = /([A-Za-z_][\w-]*)\s*:\s*"/g;
  line.lastIndex = open + 1;
  let match;
  while ((match = line.exec(text))) {
    const { value, end } = readQuoted(text, match.index + match[0].length - 1);
    if (known.has(match[1]) && !(match[1] in values)) values[match[1]] = value;
    line.lastIndex = end;
    if (/^\s*\}/.test(text.slice(end))) break;
  }
  const rawMark = text.slice(at + head, close).trim();
  const mark = /^".*"$/.test(rawMark) ? rawMark.slice(1, -1) : rawMark;
  return {
    templateKey: key,
    template,
    mark,
    values,
    filled: Object.values(values).filter((value) => value.trim()).length,
  };
}

/** Carry a seed to the page whose card it belongs to; that card fills itself on arrival. */
export function deliverSeedHome(seed) {
  const home = SEED_HOMES[seed?.templateKey];
  if (!home) return false;
  try {
    sessionStorage.setItem(SEED_HANDOFF_KEY, JSON.stringify({
      templateKey: seed.templateKey, mark: seed.mark, values: seed.values, card: home.card,
    }));
  } catch {
    return false;
  }
  globalThis.location?.assign(home.href);
  return true;
}

/**
 * A host names the templates it offers with data-templates="folio,ask"; a host
 * that names none offers every template that is not pinned. A pinned template
 * appears only where a host names it. The pivot only shows when there is a
 * choice to make.
 */
export function readTemplateKeys(el) {
  const named = String(el.dataset.templates || '')
    .split(/[\s,]+/)
    .map((key) => key.trim())
    .filter((key) => key && SEED_TEMPLATES[key]);
  return named.length ? named : Object.keys(SEED_TEMPLATES).filter((key) => !SEED_TEMPLATES[key].pinned);
}
