// A card and its invitation share the game's board choices. No new save format.
export const grounds = [
    {
        ink: 'ember', label: 'Market', scene: 'ember-market', edge: 'resin-edge', hour: 'noon', roadside: 'ruled',
        material: 'Pine resin', kind: 'Force', prop: 'resin', format: 'Repair receipt',
        symbol: 'A gold seam is an unpaid line of work.',
        direction: 'Run a hairline from the scale to the signature. At each repair, widen the line by one stroke. Leave the widest place for the name of the last person paid.',
        proof: 'Cover the glow. Can the clerk still find the break by its width?'
    },
    {
        ink: 'lantern', label: 'Arcade', scene: 'lantern-roof', edge: 'teal-scales', hour: 'dusk', roadside: 'dressed',
        material: 'Cicada wing', kind: 'Figure', prop: 'wing', format: 'Door pass',
        symbol: 'An outline identifies an office. A crack lets the person through.',
        direction: 'Print the office on a translucent sleeve. Put the bearer’s name on a slip beneath it. Cut a notch through the sleeve where a thumb would open the door.',
        proof: 'Trade the slips. Can both people still use the same door?'
    },
    {
        ink: 'vellum', label: 'Notice hall', scene: 'notice-desk', edge: 'mycelium-thread', hour: 'dawn', roadside: 'ruled',
        material: 'Mycelium paper', kind: 'Faction', prop: 'paper', format: 'Public notice',
        symbol: 'The bottom edge of one law becomes the top of the next.',
        direction: 'Set two notices on one grid. Leave the older date and signature visible. Thread one line through both margins where their instructions disagree.',
        proof: 'Fold away the new notice. Can a reader still tell who wrote the first rule?'
    },
    {
        ink: 'baize', label: 'Nursery', scene: 'baize-canopy', edge: 'woven-crust', hour: 'night', roadside: 'lush',
        material: 'Honeycomb wax', kind: 'Pattern', prop: 'wax', format: 'Seating plan',
        symbol: 'One empty cell keeps a room habitable.',
        direction: 'Repeat a chair mark in a tight grid. Leave one cell unprinted. Let a row of compressed marks lead to it from the kitchen.',
        proof: 'Shrink the plan to a ticket. Does the empty seat still look deliberate?'
    }
].map(ground => ({
    ...ground,
    line: `^board{ =board_ink[${ground.ink}] =board_hour[${ground.hour}] =board_edge[${ground.roadside}] }`
}));

export const art = name => '/public/images/play/rpg-wednesday/rpg-' + name + '.webp';

export function renderBriefs() {
    return `<section class="pie-briefs" id="briefs" aria-labelledby="brief-title">
        <p class="hub-eyebrow">Starlock · Fire Utility · table proposals</p>
        <h2 id="brief-title">Who pays for the warmth?</h2>
        <p>Everything holding Starlock together used to be alive. Design a piece of civic stationery that tells us who still has a claim on it. Start with the ground, then draw the figure by hand.</p>
        <div class="pie-proofs">
        ${grounds.map(({ink, format, kind, material, direction, symbol, proof, prop, scene, edge, line}, i) =>
        `<article id="brief-${ink}">
          <div class="pie-proof-art"><img src="${art(scene)}" alt="" loading="lazy"><img src="${art(edge)}" alt="" loading="lazy"></div>
          <small>0${i + 1} · ${material} / ${kind}</small>
          <h3>${format}</h3>
          <p><strong>${symbol}</strong></p>
          <p>${direction}</p>
          <p><em>${proof}</em></p>
          <code>${line}</code>
          <div><button type="button" class="editor-btn" value="${line}">Use this ground</button>
          <a href="/play/rpg-wednesday/#prop-${prop}">Play the scene</a></div>
        </article>`).join('\n')}
        </div>
        <p>For handoff, export the SVG for layout or the PNG for review. Include the board line to reproduce the lighting and roadside in Pie. The Midjourney grounds stay raster images inside the SVG.</p>
      </section>`;
}
