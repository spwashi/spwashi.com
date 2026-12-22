# Promo / Wonder Cycle Plan

**Working questions · align · tending.** Topics' working questions link to existing Services bundle selections and back to the underlying methods. Services carries an editable, hypothetical Spw resource scenario into Factshift via an explicit form submission. Factshift's app source reads authored statuses and local resource coverage with optional usable share. Numeric predictions, private financial data, and implicit conversion remain outside this slice. TikTok's experiment area invites observation cards and links to the studio practice. Verify copy accessors, bundle query presets, both local previews, and the normal site gate.

**Status 2026-11-17.** The rotating layer (`603f18d8`, typed in `ccafd1ac`), intent-picked toast (`9b149fec`), and layered pricing scenes (`0b4bdaf9`) now pair with two 2026-11-17 landings: `2695d825` added `/tiktok/` (`Fan · Heart Me` + `Subscriber` + non-TikTok exits) and `60ec8391` added `readPageRelevanceTokens()` + `scoreNoticeRelevance()` in `public/js/interface/discovery-notices.js` so notices exclude the active path and stay silent unless surface context overlaps. **Open:** `P1` (shown/accepted/closed counter, gated on `wonder_promo_wonder_cycle_notice_demo`), `L3` (Services top-of-page Scope Card decisive door), `L4` (Now close ledger), `L6`/`L7` (`wonder_promo_wonder_cycle_gifts_out` and `live_value`), and `L8` (career + website-wonder entries in `promo-wonder-cycle.json` once `topic-building-blocks` H1/H2 land). **Model & psychology:** codified in [streaming-attention-rooms-2026-11.spw](../../../.spw/caches/streaming-attention-rooms-2026-11.spw#sa-007_wonder_promo_psychology_and_pricing) and [model-guided-refinement.spw](../../../.spw/conventions/model-guided-refinement.spw#creative_marketing_engine).

**Related:** [ecosystem-offer-2026-10](../archive/ecosystem-offer-2026-10/PLAN.md) (archived 2026-11-06) · [discovery-powerups](../archive/discovery-powerups/PLAN.md) (archived). **Absorbed 2026-10-06:** [cadence-text-resonance](../archive/cadence-text-resonance/PLAN.md) · [release-day-discovery-2026-09-26](../archive/release-day-discovery-2026-09-26/PLAN.md) · [release-day-resonance-2026-09-13](../archive/release-day-resonance-2026-09-13/PLAN.md) · [rpg-playable-copy](../archive/rpg-playable-copy/PLAN.md).

## Public Goal
Create site structures that can change by day and by week, with separate lanes for:
- **promo**: conversion-facing highlights, CTA cards, services, work samples, and contact nudges
- **wonder**: atmospheric, exploratory, lore-adjacent, or curiosity-building surfaces

The site should be able to serve those structures from local HTML first, then optionally hydrate them from a JSON feed.

## Intended Model
- **Promo structures** are concrete, low-friction, and action-oriented.
- **Wonder structures** are ambient, adjacent, and imagination-oriented.
- **Day structures** change fast and should be easy to override.
- **Week structures** change more slowly and can carry larger themes.
- JSON should be optional, not mandatory. Static markup remains the fallback.

## Settled in code (603f18d8, ccafd1ac)
- One feed file, `public/data/promo-wonder-cycle.json` (`daily`, `weekly`, `cycle`, with `sourceLocale` and `localization`).
- The reader's local date: `pickDaily` takes the weekday, `pickWeekly` the week index from `feed-utils.js`, so a date always picks the same entries.
- Closes on the 13th (A-cycle) and the 26th (B-cycle); `upcomingReleaseForecasts` names the next two.
- When the feed fails, `DEFAULT_FEED` fills in, and the host's authored HTML is what a reader without scripts sees.
- One host rotates today: `[data-promo-wonder-cycle]` on Home. Which other surfaces may rotate stays a per-page call.

## Constraints
- Keep the static site usable without JavaScript.
- Do not make the homepage dependent on the feed.
- Do not replace the existing logo or core navigation contract.
- Avoid a generic CMS model; this should stay legible as Spwashi site structure.

## Notice attention

The creator's 2026-09-18 critique of the daily wonder (no closure or way back, one CTA shape, little relevance to what a page can do, module-load prompts as noise) is answered in `.spw/caches/notice-attention-refinement-2026-09.spw`: a close control that returns focus to main, three CTA shapes by destination (`data-spw-cta-shape` here | there | out), and one "On this page" card. 9b149fec added relevance and the no-modal rule: each feed entry names the intents it serves, `kernel/visit-intent.js` holds the visit's intent, and `interface/discovery-notices.js` picks one entry and speaks only from a resting seat (`restingSeatDecision`: the page's end in view, 1.4 s after the last scroll, 12 s into the visit), as a toast.

**P1. The counter.** `discovery-notices.js` records dismissals (`dismissNotice`) and counts nothing. Count each notice shown, accepted or closed, per cadence (daily, weekly, cycle), on the device only, beside the dismissals it already keeps. Touches `public/js/interface/discovery-notices.js`. Gate: the creator approves the 9b149fec demo on a phone. Verify: `node --check`, `npm run test:modules`, and three visits in a browser that move each count once. A here-shaped promo preferred where the current route offers the capability follows the counter, so its effect can be read.

## Validation
- Day and week selection is deterministic for a given date.
- The static fallback renders without the feed.
- Route copy reads cleanly for human visitors. Promo and wonder sentences on landings belong to person-magazine and design-surface; do not invent whimsy. Shop-talk and unkeyed first-fold fails: `.spw/caches/copy-hypermedia-key-2026-09.spw`.
- `git diff --check`, and `node --check` for any edited JS module.

## Out of Scope
- Authentication
- Admin UI
- A full CMS
- Remote editing workflows
- Replacing the current site topology

## Release-day receipts

Each release close was its own one-day plan until 2026-10-06; the receipts live here.

- 2026-09-13, A-cycle close on Home and `/now/`: [release-day-resonance](../archive/release-day-resonance-2026-09-13/PLAN.md), landed in `98821df8` and `52508d6e`, follow-ups `a0ed3849` and `0a93f6ab`.
- 2026-09-26, the release as an invitation to explore: [release-day-discovery](../archive/release-day-discovery-2026-09-26/PLAN.md), landed in `50bc29f8`; `/now/` holds the receipts.
- 2026-10-13, the A-cycle close with its receipts: `9bb8c2e2`, which pointed Home at October 26.
- 2026-10-26, the B-cycle close: no receipts written. Home and `/now/` named it (d423d57f) and then named the rule instead (d931a6e5).
- Next: 2026-11-13.

Proposed, for the creator's copy: `/now/` keeps the closes as a ledger played straight, one row for every 13th and 26th, and a close that passed without receipts says "no receipts filed" in its row rather than leaving a gap. The rule then teaches itself: a reader sees the cadence in the dates, and the missing receipt is a fact on the record, not a hole in the page.

## Pricing in layers — 2026-11-06

The creator, answering the open price questions: pricing is answered with layers. TikTok gifts can be a medium for exchange; more specific business development happens through conversation; transparency is valuable, and pricing anchors need to be tangible enough. The specifics matter less: the value and the flow of creation depend on how we work together, what has already been made, and where the show's momentum is. Then: exercise discernment, motivate both an apprehensive audience on TikTok and a more decisive small-business owner, with paths that leave room to wonder about dimension. The Enigma concept on TikTok was first offered as a pricing anchor; a note the creator pasted the same day settled that it is not one (`#>wonder_promo_wonder_cycle_enigma_anchor`). Enigma is a TikTok LIVE anonymity mode: for a stretch of time a viewer's name, profile, gift bubble and entrance are masked, and their comments show only to the host, moderators and other Enigmas. The note reports the unlock at about 13,000 coins for seven days, paid to TikTok for the mask; gifts sent while masked are a separate payment and reach the creator as ordinary gifts. It anchors no sandwich, proof card or live gift, and it stays off the support ladder. If it ever appears in copy, one sentence is enough: an Enigma is someone who paid TikTok to send gifts without the room seeing their name.

**The three layers, and what already stands for each.**

- **Anchors**, transparent and picturable. A figure anchors when it names a thing: `$10` a sandwich on a long build day, `$20` lunch or a quick question answered, `$50` a full day, `$75` one fix shipped, `$250` a screenshot-ready proof card, `$500` a scope note, `$750` a session and memo, `$225/hr`. A range that names no thing does not anchor: Creator Work `$600–$12,000+` spans twenty times, Systems Sprint `$5,000–$12,000+`, Ecosystem Routing `free–$500+`, Render Season `$5,000+` (read 2026-11-06 from `services/index.html` Pricing and Render Queue; the composer's 28 `data-min` figures run from 20 to 12,000, median 600).
- **Media**, the forms an exchange can take: a Heart Me or a gift during a TikTok live (already said on `/services/#support` and `/now/`'s support ladder), tips, a gifted SuperGrok or Midjourney year, Patreon as the steady version. Dregg stays a medium the creator makes work in, not a way to pay.
- **Conversation**, for everything specific: Custom & Hybrid Quotes already promises an honest scope and a number or range, and `/cards/#back-the-film` already says "we agree on what fits". A wide range should read as where a conversation starts, not as a quote.

**Two paths, written to intent rather than identity** (copy-audience principle). Each shows where a step lands before it is taken, names the dimension it opens, and keeps a way back.

1. **Watching and unsure** (the creator's example: an apprehensive viewer on TikTok). The first step is what they already hold, a gift during a live, with one anchor they can picture beside it (a sandwich on a long build day). Where it lands: the close on the 13th or the 26th says what the period's support became (a day of build, a scanned folio, a scene for the film), in aggregate and never by giver, which also keeps faith with anyone who paid for an Enigma's mask. That close ledger is P2's proposal and the October 26 close had no receipts, so this path waits on the ledger; do not promise a receipt the site does not keep. No countdowns and no scarcity: an apprehensive reader is motivated by seeing that small things land, not by pressure.
2. **Ready to decide** (the creator's example: a small-business owner). The first step is one number and one door: the Scope Card (`$250` proof card, `$500` scope note, `$750` session and memo), then a custom quote. Where it lands: the proof artifacts (architecture memo, QA checklist, series home, a running product) show the dimensions a scope can grow into, and the composer lets a reader combine them as a sketch, not a quote. Discernment: `/services/` has seventeen sections and three priced surfaces before the conversation door; a decisive reader needs one first number near the top, not the whole ladder.

**Slices.**

- **L1 — Anchor read.** Done above; the census is the next check whenever a figure changes.
- **L2 — scenes, 2026-11-06.** The one-line version (0b4bdaf9) named the layers. The creator then asked for paths a person can imagine, so each surface now says what you leave holding. `/services/#conversion-paths` is "What You Leave With": a gift shows on the live and the public work comes back on Now; a Scope Card is a card, a note, or a call and memo; a card is something you screenshot and send; membership is a role you can name; an introduction is the ecosystem door. The same scenes are on `/now/`'s ladder and How To Help, and on `/services/#pricing` and `#support`. `$250` stays off the Now ladder. Enigma stays off both.
- **L3 — The decisive path.** One first number and one door near the top of `/services/`, with the proof artifacts as the dimensions it opens. Placement is [landing-visual-hierarchy](../landing-visual-hierarchy/PLAN.md)'s Services parcel; gate: the creator's look. The Scope Card sentence now sits in the pricing lede and in What You Leave With; the top of the page is still the seventeen-section walk.
- **L4 — The watcher's scene, without the ledger.** The gift, the sandwich, and the day are on the Now ladder. What comes back is named as the public work on that page. The close ledger is still unwritten, so the copy does not promise a receipt on the 13th or the 26th. Gate for the ledger line: the ledger.
- **L5 — retired 2026-11-06.** The wide ranges stay as they are. The pricing lede says anything larger is set in conversation.
- **L6 — Where gifts go, said.** Gate: `wonder_promo_wonder_cycle_gifts_out`. If gifts go back out in battles as a practice, one sentence on `/now/` and `/services/` says so beside what a gift does in the pie game. A dated figure appears only if the creator chooses it.
- **L7 — A live-development rung (proposal).** Gate: `wonder_promo_wonder_cycle_live_value`. If the live work should be priceable, start from anchors the plan already has: `$20` a question answered, `$75` one fix shipped (neither is on the Now ladder).

## Live gifts, read 2026-11-13

The creator streamed for five hours on 2026-11-12 and sent that live's gifts straight back out in battles for other streamers. They had been updating lore.land during battles that day and the next. `wip.spw` quotes them, with the figure, and lists what landed in lore.land on those dates, as commits rather than hours.

- **The tension.** The watcher's path (L2, L4) lands a gift as build support, and that day's gifts went back out. Four phrasings say a gift counts with the rungs or reaches the creator the same way as an amount. Proposed 2026-11-13, for the creator's review: they stop saying so, and the dollar pictures read as one-time amounts. No rung, figure or Scope Card changes.
- **What a gift does, said.** 25689644 says what a gift does in lore.land's pie game during a battle. The creator's frame is a transparent process ("I describe what I do with the TikTok gifts while I participate with the battling structure"), with the story left open ("not knowing how the story will be written is part of the fun and a reason skill may be recognized").
- **Open, as wonders:** where gifts go (`wonder_promo_wonder_cycle_gifts_out`), and what feels psychologically easy, for whom, beside the value of the live work (`wonder_promo_wonder_cycle_live_value`).

## Career notices — 2026-11-17

`60ec8391` scores a notice against the page being read (`readPageRelevanceTokens` and `scoreNoticeRelevance` in `public/js/interface/discovery-notices.js`) and stays silent when no entry overlaps.

- **L8. Career entries in the feed.** Once [topic-building-blocks](../topic-building-blocks/PLAN.md) H1 and H2 exist, add `daily` or `weekly` entries in `public/data/promo-wonder-cycle.json` whose context terms overlap those hubs. No new wonder type and no new `data-spw-*` family. A website card points at `/tiktok/` or `/services/#pricing`. A brief, if one comes, is the parked ask in [semantic-copy-depth](../semantic-copy-depth/PLAN.md), reusing `public/js/interface/intake.js`. Gate: the hubs, then one card the creator has looked at. Check: `node --check public/js/interface/discovery-notices.js` and `npm run test:modules`.

## Integrated wonder/promo guidance (features · onboarding · community)

Psychology and pricing stay one coherent contract across the three site loops (also cached in `.spw/caches/streaming-attention-rooms-2026-11.spw#sa-007_wonder_promo_psychology_and_pricing`):

- **Psychological spine:** Speak to the *visit posture* (`watching & unsure` vs `ready to decide`), not a boxed persona. Earn attention via `restingSeatDecision` + `scoreNoticeRelevance` (`60ec8391`); name visible consequences ("what you leave holding", including honest separation of battle-recycled gifts from build funding); replace bureaucratic briefs with a `goal + limit + visual ref` intake (`interface/intake.js`).
- **Features:** *Wonder (`?`/`~`)* gives <10s browser-local proof (`spw-parser` presets, `character-sheet`, `layout-shift-audit`, portable UI cards); *Promo (`@`/`!`)* prefers `data-spw-cta-shape="here"` before linking outward to `/services/#pricing`.
- **Onboarding:** *Wonder* offers a zero-login foothold (laminated folio strip on `/tiktok/`, hibernating `hash + word` seed on `brainstorm.monster`, editable paste on Home); *Promo* splits cleanly into Fan (`Heart Me`) / `autonomous.feedback/{seed}` vs Scope Card (`$250/$500/$750`, 100% credited within 30 days) / light website intake.
- **Community:** *Wonder* keeps live battles (`lore.land/pie`), RPG Wednesday, and personal `brainstorm.monster` loops open-ended; *Promo* grounds trust in the 13th/26th aggregate close ledger on `/now/` (marking quiet closes `"no receipts filed"`) and explicit off-TikTok doors.
- **Authoring gate:** Every new card must fill all six fields of `.spw/conventions/model-guided-refinement.spw#creative_marketing_engine` (`audience`, `offer`, `proof`, `resonance`, `extension`, `next_action`) and honor `data-spw-cta-shape` (`here|there|out`) plus the finite seven `data-spw-wonder` types in `wonder-architecture.spw`.

## Productive theory of professional fruit & peers — 2026-12-06

Primed in [card-trajectory-fruit-2026-12](../../../.spw/caches/card-trajectory-fruit-2026-12.spw) and `.spw/surfaces/ecosystem-marketing-bundles.spw`:

- **Orchard cycle (`.soil ~> ?blossom ~> *fruit ~> ~seed`):** Supportive craft soil (`.`) and free `<10s` Wonder blossoms (`?` on `spwashi.com` and sibling hosts) ripen on the 13th and 26th into **professional fruit** (`*`/`^`) — scoped work that answers a real `goal & limit` *and* leaves an inspectable edition (Scope Card, laminated folio, `lore.land` Series Opening, runnable parser bench, `$500` Taste pass) rather than NDA exhaustion or credential theater. Every fruit carries a **transitionary seed** (`~` — Spw block, proof card, or peer-forward share door) that plants the next conversation when shared.
- **L9 · Peer return legs & guild grafting:** Pair the five public marketing bundles in `.spw/surfaces/ecosystem-marketing-bundles.spw` with quiet, intent-matched craft return doors across the five currently unlinked active peer hosts (`texture.website`, `tealstripesvibes.com`, `attention.productions`, `mutex.buzz`, `wap.mom`, keeping `smut.today` strictly decoupled), and use Spw Cards (Scope, Taste, Profile/Character, Referral) as sovereign grafting joints across `engineer × illustrator × author` peer guilds. Gate: creator review per host voice; verify with `node scripts/check-workers.mjs` and `npm run test:modules`.

## Absorbed 2026-11-06 — ecosystem-offer-2026-10

The season's offer copy landed 2026-09-28 (23acc4ae) across `/about/`, `/services/`, `/now/` and the topic shelves, with the granular prices in the `/services/` bundle composer (1b5fb817). October closed and the plan archived by its own rule. Its two open questions now live in this plan's `index.spw` under their old names:

- `#>wonder_ecosystem_offer_prices`: answered 2026-11-06 with layers (see "Pricing in layers").
- `#>wonder_ecosystem_offer_film_backer`: answered 2026-11-06: what a backer receives is set in conversation, as the `/cards/#back-the-film` card (55de30bd) already says.

Rules worth keeping: every proof card points to evidence and a next action (from funding-proof-cards); financial and sponsorship wording waits on the creator's confirmation; copy leads with Spwashi, and the legal name appears only on `/about/sam-washington/` in copy the creator writes or approves; the high-school play title stays out of copy until the creator supplies it. Source: [ecosystem-offer-2026-10](../archive/ecosystem-offer-2026-10/PLAN.md).
