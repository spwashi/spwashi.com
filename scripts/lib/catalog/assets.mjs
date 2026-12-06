/** Static CSS and client JS assets emitted by generate-design-catalog. */

export const CATALOG_CSS = `
/* Design catalog — reuses site typography, scopes only its own page chrome. */
.catalog-main {
  max-width: var(--page-width-atlas, 88rem);
  margin-inline: auto;
  padding: 2rem 1.25rem 6rem;
  display: grid;
  gap: 2.5rem;
}
.catalog-masthead h1 { margin-bottom: 0.5rem; }
.catalog-masthead__lede { color: var(--ink-soft, #556); max-width: 60ch; }
.catalog-masthead__counts { font-size: 0.9rem; color: var(--ink-soft, #667); font-variant-numeric: tabular-nums; }
.catalog-toc { display: flex; flex-wrap: wrap; gap: 1rem; margin-top: 1rem; font-size: 0.9rem; }
.catalog-toc--compact { gap: 0.5rem 0.75rem; font-size: 0.8rem; }
.catalog-toc a { text-decoration: none; border-bottom: 1px dotted currentColor; }

/* Sticky interactive search and filter toolbar */
.catalog-toolbar {
  position: sticky;
  top: 1rem;
  z-index: 100;
  background: var(--surface-glass, rgba(255, 255, 255, 0.85));
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid var(--line, rgba(0, 0, 0, 0.12));
  border-radius: 0.75rem;
  padding: 0.85rem 1.15rem;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
  display: grid;
  gap: 0.75rem;
}
.catalog-toolbar__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
.catalog-search-wrap {
  position: relative;
  flex: 1 1 20rem;
  display: flex;
  align-items: center;
}
#catalog-search {
  width: 100%;
  padding: 0.5rem 2rem 0.5rem 0.85rem;
  font-size: 0.92rem;
  border-radius: 0.45rem;
  border: 1px solid var(--line, rgba(0, 0, 0, 0.18));
  background: var(--surface, rgba(255, 255, 255, 0.9));
  color: inherit;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
#catalog-search:focus {
  border-color: var(--op-frame-color, #008899);
  box-shadow: 0 0 0 3px rgba(0, 136, 153, 0.18);
}
.catalog-search-clear {
  position: absolute;
  right: 0.5rem;
  background: none;
  border: none;
  font-size: 1.25rem;
  color: var(--ink-soft, #778);
  cursor: pointer;
  padding: 0.2rem;
  line-height: 1;
}
.catalog-count-badge {
  font-size: 0.85rem;
  color: var(--ink-soft, #556);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.catalog-toolbar__filters {
  font-size: 0.85rem;
}
.catalog-filter-group,
.catalog-density-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}
.catalog-filter-chip,
.catalog-density-btn {
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 500;
  border: 1px solid var(--line, rgba(0, 0, 0, 0.12));
  background: var(--surface-soft, rgba(0, 0, 0, 0.04));
  color: inherit;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.catalog-filter-chip[aria-pressed="true"],
.catalog-density-btn[aria-pressed="true"] {
  background: var(--op-frame-color, #008899);
  color: #fff;
  border-color: transparent;
}
.catalog-density-label {
  font-size: 0.8rem;
  color: var(--ink-soft, #667);
  margin-right: 0.2rem;
}

.catalog-section { display: grid; gap: 1rem; }
.catalog-section h2 { margin: 0; }
.catalog-entries { display: grid; gap: 0.75rem; }
.catalog-asset-buckets { display: grid; gap: 1.5rem; }
.catalog-asset-bucket { display: grid; gap: 0.75rem; }
.catalog-asset-bucket__header { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; align-items: baseline; }
.catalog-asset-bucket__meta { margin: 0; font-size: 0.85rem; color: var(--ink-soft, #667); }
.catalog-asset-grid { display: grid; gap: 0.75rem; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); }

.catalog-entry {
  padding: 0.75rem 1rem;
  border: 1px solid var(--line, rgba(0,0,0,0.1));
  border-radius: 0.5rem;
  background: var(--surface, rgba(255,255,255,0.6));
  display: grid; gap: 0.35rem;
  transition: border-color 0.15s ease, transform 0.15s ease;
}
.catalog-entry:hover {
  border-color: var(--op-frame-color, rgba(0, 136, 153, 0.4));
}
.catalog-entry--asset { gap: 0.6rem; }
.catalog-entry__header { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
.catalog-entry__title-wrap { display: flex; align-items: center; gap: 0.5rem; }
.catalog-entry__name { font-weight: 600; }
.catalog-entry__meta { font-size: 0.8rem; color: var(--ink-soft, #667); font-variant-numeric: tabular-nums; }
.catalog-entry__line { margin: 0; font-size: 0.88rem; }
.catalog-entry__line code { font-size: 0.82rem; }
.catalog-entry__line--warn { color: hsl(18 60% 40%); }
.catalog-entry__doc { margin: 0; font-size: 0.85rem; color: var(--ink-soft, #556); font-style: italic; }

/* Quick Copy button */
.catalog-copy-btn {
  padding: 0.12rem 0.45rem;
  font-size: 0.72rem;
  border-radius: 0.25rem;
  border: 1px solid var(--line, rgba(0, 0, 0, 0.15));
  background: var(--surface-soft, rgba(0, 0, 0, 0.04));
  color: var(--ink-soft, #556);
  cursor: pointer;
  opacity: 0.4;
  transition: opacity 0.15s ease, background 0.15s ease, color 0.15s ease;
}
.catalog-entry:hover .catalog-copy-btn,
.catalog-copy-btn:focus-visible {
  opacity: 1;
}
.catalog-copy-btn.copied {
  opacity: 1;
  background: var(--op-topic-color, #1a8754);
  color: #fff;
  border-color: transparent;
}

/* Token Color Swatch */
.catalog-token-swatch {
  display: inline-block;
  width: 0.9rem;
  height: 0.9rem;
  border-radius: 0.2rem;
  border: 1px solid var(--line, rgba(0, 0, 0, 0.2));
  vertical-align: middle;
  flex-shrink: 0;
}

/* Compact view mode */
.catalog-main[data-catalog-density="compact"] .catalog-entry {
  padding: 0.4rem 0.75rem;
  gap: 0.15rem;
}
.catalog-main[data-catalog-density="compact"] .catalog-entry__line {
  font-size: 0.8rem;
}
.catalog-main[data-catalog-density="compact"] .catalog-entries {
  gap: 0.4rem;
}

.orphan-list dt { font-weight: 600; margin-top: 0.5rem; }
.orphan-list dd { margin: 0.15rem 0 0.5rem 0; display: flex; flex-wrap: wrap; gap: 0.35rem; }
.catalog-entry__preview { display: block; border-radius: 0.45rem; overflow: hidden; aspect-ratio: 4 / 3; background: var(--surface-soft, rgba(0,0,0,0.04)); border: 1px solid var(--line, rgba(0,0,0,0.1)); }
.catalog-entry__preview img { width: 100%; height: 100%; object-fit: cover; display: block; }
.catalog-asset-chips { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.catalog-chip { display: inline-flex; align-items: center; padding: 0.15rem 0.45rem; border-radius: 999px; background: var(--surface-soft, rgba(0,0,0,0.05)); font-size: 0.75rem; }
.catalog-chip--link { text-decoration: none; color: inherit; }

.catalog-back-to-top {
  position: fixed;
  bottom: 2rem;
  right: 2rem;
  z-index: 99;
  padding: 0.5rem 0.9rem;
  border-radius: 999px;
  background: var(--surface-glass, rgba(255, 255, 255, 0.85));
  backdrop-filter: blur(12px);
  border: 1px solid var(--line, rgba(0, 0, 0, 0.15));
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  text-decoration: none;
  font-size: 0.85rem;
  font-weight: 600;
  color: inherit;
  cursor: pointer;
  transition: transform 0.15s ease;
}
.catalog-back-to-top:hover {
  transform: translateY(-2px);
}
@media (prefers-reduced-motion: reduce) {
  .catalog-entry,
  .catalog-filter-chip,
  .catalog-density-btn,
  .catalog-copy-btn,
  .catalog-back-to-top {
    transition: none;
  }
  .catalog-back-to-top:hover { transform: none; }
}
`;


export const CATALOG_FIELD_GUIDE_CSS = `
/* Field-guide projection: the canonical scan stays dense; its public rooms breathe. */
body[data-spw-page-role="catalog"] {
  background:
    radial-gradient(circle at 82% 7%, color-mix(in srgb, var(--op-probe-color, #7656a8) 10%, transparent), transparent 24rem),
    radial-gradient(circle at 9% 31%, color-mix(in srgb, var(--op-frame-color, #087f83) 9%, transparent), transparent 29rem),
    var(--page-bg, #f5f3ee);
}

body[data-spw-page-role="catalog"] > :is(
  .spw-discovery-notice-stack,
  .spw-section-handle,
  .spw-section-handle-shell,
  .spw-state-inspector
) {
  display: none;
}

.catalog-main {
  width: min(100%, var(--page-width-atlas, 88rem));
  padding: clamp(1rem, 2.5vw, 2.5rem) clamp(1rem, 3vw, 3rem) 7rem;
  gap: clamp(2rem, 5vw, 5rem);
}

.catalog-room-nav {
  position: sticky;
  top: 0.65rem;
  z-index: 110;
  display: flex;
  flex-wrap: wrap;
  width: fit-content;
  max-width: 100%;
  gap: 0.25rem;
  padding: 0.3rem;
  border: 1px solid color-mix(in srgb, var(--line, #ccd1cf) 86%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--surface, #fff) 88%, transparent);
  box-shadow: 0 0.55rem 1.8rem rgb(20 34 34 / 8%);
  backdrop-filter: blur(18px);
}

.catalog-room-nav a {
  min-height: 2.35rem;
  display: inline-flex;
  align-items: center;
  padding-inline: 0.8rem;
  border-radius: 999px;
  color: var(--ink-soft, #4e5d5c);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-decoration: none;
  white-space: nowrap;
}

.catalog-room-nav a[aria-current="page"] {
  background: var(--ink, #142323);
  color: var(--surface, #fff);
}

.catalog-masthead {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(15rem, 0.75fr);
  align-items: end;
  gap: clamp(2rem, 6vw, 7rem);
  min-height: min(72vh, 42rem);
  padding: clamp(1.5rem, 5vw, 5rem);
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--op-frame-color, #087f83) 22%, var(--line, #ccd1cf));
  border-radius: clamp(1rem, 2.5vw, 2rem);
  background:
    linear-gradient(140deg, color-mix(in srgb, var(--surface-strong, #fff) 94%, var(--op-frame-color, #087f83) 6%), color-mix(in srgb, var(--surface, #f7f4ee) 91%, var(--op-probe-color, #7656a8) 9%));
  box-shadow: 0 1.6rem 5rem rgb(24 42 42 / 10%);
}

.catalog-masthead::after {
  content: "";
  position: absolute;
  z-index: -1;
  inset: auto -7rem -10rem auto;
  width: min(36rem, 54vw);
  aspect-ratio: 1;
  border: clamp(2rem, 6vw, 6rem) solid color-mix(in srgb, var(--op-frame-color, #087f83) 8%, transparent);
  border-radius: 48% 52% 62% 38%;
  transform: rotate(17deg);
}

.catalog-masthead__copy {
  max-width: 66ch;
}

.catalog-masthead h1 {
  max-width: 11ch;
  margin: 0;
  font-size: clamp(3rem, 8vw, 7.6rem);
  line-height: 0.86;
  letter-spacing: -0.075em;
  text-wrap: balance;
}

.catalog-kicker,
.catalog-entry__eyebrow {
  margin: 0 0 0.7rem;
  color: color-mix(in srgb, var(--ink, #142323) 66%, var(--op-frame-color, #087f83) 34%);
  font-family: var(--site-mono-font, monospace);
  font-size: clamp(0.68rem, 1.2vw, 0.78rem);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.catalog-masthead__lede {
  max-width: 58ch;
  margin: clamp(1.2rem, 3vw, 2.2rem) 0 0;
  color: var(--ink, #142323);
  font-family: var(--site-body-font, sans-serif);
  font-size: clamp(1.05rem, 1.8vw, 1.42rem);
  line-height: 1.55;
}

.catalog-masthead__stamp {
  margin: 1.3rem 0 0;
  color: var(--ink-soft, #586564);
  font-family: var(--site-mono-font, monospace);
  font-size: 0.74rem;
}

.catalog-counts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  margin: 0;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--line, #ccd1cf) 80%, transparent);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--line, #ccd1cf) 70%, transparent);
}

.catalog-counts div {
  min-height: 7rem;
  display: grid;
  align-content: end;
  padding: 1rem;
  background: color-mix(in srgb, var(--surface, #fff) 92%, transparent);
}

.catalog-counts div:first-child {
  grid-column: span 2;
}

.catalog-counts dt {
  font-family: var(--site-heading-font, sans-serif);
  font-size: clamp(1.7rem, 3vw, 2.7rem);
  font-weight: 800;
  line-height: 1;
}

.catalog-counts dd {
  margin: 0.35rem 0 0;
  color: var(--ink-soft, #586564);
  font-size: 0.78rem;
}

.catalog-section {
  gap: clamp(1.1rem, 2.5vw, 2rem);
  scroll-margin-top: 6rem;
}

.catalog-section + .catalog-section,
.catalog-asset-buckets,
.catalog-index-group {
  padding-block-start: clamp(2rem, 5vw, 5rem);
  border-top: 1px solid color-mix(in srgb, var(--line, #ccd1cf) 78%, transparent);
}

.catalog-section__header {
  max-width: 76ch;
}

.catalog-section__header--split {
  max-width: none;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(16rem, 0.65fr);
  align-items: end;
  gap: 1.5rem;
}

.catalog-section__header h2 {
  max-width: 19ch;
  margin: 0;
  font-size: clamp(2rem, 4.4vw, 4.4rem);
  line-height: 1;
  letter-spacing: -0.045em;
  text-wrap: balance;
}

.catalog-section__header > p:last-child,
.catalog-section__header--split > p {
  margin: 1rem 0 0;
  color: var(--ink-soft, #586564);
  font-size: clamp(1rem, 1.4vw, 1.15rem);
  line-height: 1.65;
}

.catalog-study-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 1rem;
}

.catalog-study-card {
  grid-column: span 6;
  min-height: 19rem;
  display: flex;
  flex-direction: column;
  padding: clamp(1.2rem, 2.5vw, 2rem);
  border: 1px solid color-mix(in srgb, var(--line, #ccd1cf) 84%, transparent);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--surface, #fff) 86%, transparent);
  box-shadow: 0 1rem 3rem rgb(24 42 42 / 5%);
}

.catalog-study-card:nth-child(1) { grid-column: 1 / span 7; }
.catalog-study-card:nth-child(2) { grid-column: 8 / span 5; }
.catalog-study-card:nth-child(3) { grid-column: 2 / span 5; }
.catalog-study-card:nth-child(4) { grid-column: 7 / span 6; }

.catalog-study-card__label {
  margin: 0 0 auto;
  color: var(--op-frame-color, #087f83);
  font-family: var(--site-mono-font, monospace);
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.catalog-study-card h3 {
  max-width: 22ch;
  margin: 2.5rem 0 0;
  font-size: clamp(1.35rem, 2.1vw, 2rem);
  line-height: 1.12;
  text-wrap: balance;
}

.catalog-study-card > p:not(.catalog-study-card__label) {
  max-width: 56ch;
  color: var(--ink-soft, #586564);
  line-height: 1.6;
}

.catalog-study-card a,
.catalog-section__action a {
  width: fit-content;
  margin-top: auto;
  color: var(--ink, #142323);
  font-weight: 750;
  text-underline-offset: 0.22em;
}

.catalog-toolbar {
  top: 6.75rem;
  z-index: 90;
  border-radius: 1rem;
  background: color-mix(in srgb, var(--surface, #fff) 91%, transparent);
  box-shadow: 0 1rem 3rem rgb(24 42 42 / 9%);
}

.catalog-toolbar .visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

#catalog-search {
  min-height: 3.1rem;
  padding-inline: 1rem 3rem;
  border-radius: 0.7rem;
  font-family: var(--site-body-font, sans-serif);
  font-size: 1rem;
}

.catalog-filter-chip,
.catalog-density-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 2.35rem;
  padding-inline: 0.78rem;
}

.catalog-filter-chip span {
  opacity: 0.72;
  font-variant-numeric: tabular-nums;
}

.catalog-search-results {
  min-height: 8rem;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 0.75rem;
}

.catalog-search-prompt,
.catalog-search-empty {
  grid-column: 1 / -1;
  align-self: center;
  margin: 0;
  color: var(--ink-soft, #586564);
}

.catalog-search-result {
  display: grid;
  gap: 0.45rem;
  min-height: 9rem;
  padding: 1rem;
  border: 1px solid var(--line, #ccd1cf);
  border-radius: 0.75rem;
  background: var(--surface, #fff);
  color: inherit;
  text-decoration: none;
}

.catalog-search-result span {
  color: var(--op-frame-color, #087f83);
  font-family: var(--site-mono-font, monospace);
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
}

.catalog-search-result small {
  color: var(--ink-soft, #586564);
  line-height: 1.45;
}

.catalog-asset-grid {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
  gap: 1rem;
}

.catalog-entry--asset {
  min-width: 0;
  padding: 0;
  overflow: hidden;
  align-content: start;
  border-radius: 0.85rem;
  background: color-mix(in srgb, var(--surface, #fff) 92%, transparent);
}

.catalog-entry--asset .catalog-entry__preview {
  aspect-ratio: 4 / 3;
  border: 0;
  border-bottom: 1px solid var(--line, #ccd1cf);
  border-radius: 0;
  background:
    linear-gradient(45deg, rgb(0 0 0 / 3%) 25%, transparent 25% 75%, rgb(0 0 0 / 3%) 75%),
    linear-gradient(45deg, rgb(0 0 0 / 3%) 25%, transparent 25% 75%, rgb(0 0 0 / 3%) 75%);
  background-position: 0 0, 0.5rem 0.5rem;
  background-size: 1rem 1rem;
}

.catalog-entry--asset .catalog-entry__preview img {
  object-fit: contain;
  transition: transform 240ms ease;
}

.catalog-entry--asset:hover .catalog-entry__preview img {
  transform: scale(1.018);
}

.catalog-entry__body {
  display: grid;
  gap: 0.65rem;
  padding: 1rem;
}

.catalog-entry__body h3 {
  margin: 0;
  font-size: 1.12rem;
  line-height: 1.2;
}

.catalog-entry__description,
.catalog-entry__path,
.catalog-entry__routes {
  margin: 0;
  overflow-wrap: anywhere;
}

.catalog-entry__description {
  color: var(--ink-soft, #586564);
  font-size: 0.9rem;
  line-height: 1.5;
}

.catalog-entry__path {
  font-size: 0.72rem;
}

.catalog-entry__routes {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem 0.55rem;
  align-items: baseline;
  font-size: 0.76rem;
}

.catalog-entry__routes strong {
  width: 100%;
  color: var(--ink-soft, #586564);
}

.catalog-asset-grid--featured .catalog-entry--asset:first-child {
  grid-column: span 2;
}

.catalog-asset-grid--featured .catalog-entry--asset:first-child .catalog-entry__preview {
  aspect-ratio: 16 / 9;
}

.catalog-copy-btn {
  min-height: 2.1rem;
  opacity: 0.72;
}

.catalog-room-grid,
.catalog-wander-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: 0.75rem;
}

.catalog-room-card,
.catalog-wander-grid a {
  min-height: 12rem;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 0.45rem;
  padding: 1.2rem;
  border: 1px solid var(--line, #ccd1cf);
  border-radius: 0.8rem;
  background: color-mix(in srgb, var(--surface, #fff) 91%, transparent);
  color: inherit;
  text-decoration: none;
}

.catalog-room-card--visual {
  grid-column: span 2;
  background: linear-gradient(140deg, color-mix(in srgb, var(--op-frame-color, #087f83) 13%, var(--surface, #fff)), var(--surface, #fff));
}

.catalog-room-card--friction {
  background: linear-gradient(140deg, color-mix(in srgb, #c36b3f 9%, var(--surface, #fff)), var(--surface, #fff));
}

.catalog-room-card span {
  margin-bottom: auto;
  color: var(--op-frame-color, #087f83);
  font-family: var(--site-mono-font, monospace);
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
}

.catalog-room-card strong,
.catalog-wander-grid strong {
  font-size: 1.15rem;
}

.catalog-room-card em,
.catalog-wander-grid span {
  color: var(--ink-soft, #586564);
  font-size: 0.86rem;
  font-style: normal;
  line-height: 1.45;
}

.catalog-bucket-nav {
  display: flex;
  gap: 0.4rem;
  overflow-x: auto;
  padding: 0.25rem 0 0.7rem;
  scrollbar-width: thin;
}

.catalog-bucket-nav a {
  flex: 0 0 auto;
  display: inline-flex;
  gap: 0.45rem;
  padding: 0.5rem 0.7rem;
  border: 1px solid var(--line, #ccd1cf);
  border-radius: 999px;
  color: inherit;
  font-family: var(--site-mono-font, monospace);
  font-size: 0.72rem;
  text-decoration: none;
}

.catalog-bucket-nav span {
  color: var(--ink-soft, #586564);
}

.catalog-asset-bucket {
  scroll-margin-top: 10rem;
}

.catalog-asset-bucket__header h2,
.catalog-asset-bucket__header p {
  margin: 0;
}

.catalog-index-group {
  scroll-margin-top: 10rem;
}

.catalog-index-group > summary {
  min-height: 4rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  cursor: pointer;
  font-size: clamp(1.4rem, 2.5vw, 2.2rem);
  font-weight: 800;
}

.catalog-index-group > summary strong {
  color: var(--ink-soft, #586564);
  font-family: var(--site-mono-font, monospace);
  font-size: 0.82rem;
}

.catalog-index-group > .catalog-entries {
  margin-top: 1rem;
}

.catalog-friction-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  gap: 0.75rem;
}

.catalog-friction-grid details {
  padding: 1rem;
  border: 1px solid var(--line, #ccd1cf);
  border-radius: 0.75rem;
  background: var(--surface, #fff);
}

.catalog-friction-grid summary {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  cursor: pointer;
  font-weight: 700;
}

.catalog-friction-grid p {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.catalog-main[data-catalog-density="compact"] .catalog-asset-grid {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr));
}

.catalog-main[data-catalog-density="compact"] .catalog-entry__description,
.catalog-main[data-catalog-density="compact"] .catalog-entry__routes {
  display: none;
}

.catalog-main :where(a, button, input, summary):focus-visible {
  outline: 3px solid var(--focus-ring, color-mix(in srgb, var(--op-frame-color, #087f83) 70%, white));
  outline-offset: 3px;
}

@media (max-width: 52rem) {
  .catalog-masthead,
  .catalog-section__header--split {
    grid-template-columns: 1fr;
  }

  .catalog-masthead {
    min-height: auto;
  }

  .catalog-study-card,
  .catalog-study-card:nth-child(1),
  .catalog-study-card:nth-child(2),
  .catalog-study-card:nth-child(3),
  .catalog-study-card:nth-child(4) {
    grid-column: 1 / -1;
    min-height: 16rem;
  }

  .catalog-room-card--visual,
  .catalog-asset-grid--featured .catalog-entry--asset:first-child {
    grid-column: auto;
  }

  .catalog-toolbar__filters {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: stretch;
  }

  .catalog-filter-group {
    width: 100%;
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: 0.35rem;
  }

  .catalog-density-group {
    width: 100%;
    justify-content: flex-start;
  }
}

@media (max-width: 34rem) {
  .catalog-main {
    padding-inline: 0.75rem;
  }

  .catalog-room-nav {
    width: 100%;
    flex-wrap: nowrap;
    overflow-x: auto;
    border-radius: 0.8rem;
  }

  .catalog-masthead {
    padding: 1.25rem;
    border-radius: 1rem;
  }

  .catalog-masthead h1 {
    font-size: clamp(3.2rem, 18vw, 5rem);
  }

  .catalog-counts div {
    min-height: 5.5rem;
  }

  .catalog-toolbar {
    top: 7.5rem;
    padding: 0.7rem;
  }

  .catalog-toolbar__filters,
  .catalog-filter-group {
    flex-wrap: nowrap;
    overflow-x: auto;
    width: 100%;
    padding-bottom: 0.35rem;
  }

  .catalog-filter-chip,
  .catalog-density-btn {
    flex: 0 0 auto;
  }
}

@media (hover: none), (pointer: coarse) {
  .catalog-room-nav a,
  .catalog-filter-chip,
  .catalog-density-btn,
  .catalog-copy-btn,
  .catalog-bucket-nav a,
  .catalog-back-to-top {
    min-height: 44px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .catalog-entry--asset .catalog-entry__preview img {
    transition: none;
  }
}
`;


export const CATALOG_JS = `
const main = document.querySelector('.catalog-main');

if (main) {
  const searchInput = document.getElementById('catalog-search');
  const clearButton = document.getElementById('catalog-search-clear');
  const visibleCount = document.getElementById('catalog-visible-count');
  const results = document.getElementById('catalog-search-results');
  const backToTop = document.getElementById('catalog-back-to-top');
  const page = main.dataset.catalogPage || 'overview';
  const params = new URLSearchParams(window.location.search);
  let query = params.get('q') || '';
  let kind = params.get('kind') || 'all';
  let state = params.get('state') || 'all';
  let catalogIndex = null;
  let renderSequence = 0;

  function setPressed(selector, value, datasetKey) {
    document.querySelectorAll(selector).forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset[datasetKey] === value));
    });
  }

  function syncUrl() {
    const next = new URL(window.location.href);
    if (query) next.searchParams.set('q', query);
    else next.searchParams.delete('q');
    if (kind !== 'all') next.searchParams.set('kind', kind);
    else next.searchParams.delete('kind');
    if (state !== 'all') next.searchParams.set('state', state);
    else next.searchParams.delete('state');
    if (main.dataset.catalogDensity === 'compact') next.searchParams.set('density', 'compact');
    else next.searchParams.delete('density');
    window.history.replaceState({}, '', next);
  }

  function matchesEntry(entry) {
    const entryKind = entry.dataset.spwCatalogKind || '';
    const matchesKind = kind === 'all'
      || entryKind === kind
      || (kind === 'color' && entry.dataset.catalogColor === 'true');
    const matchesState = state === 'all' || entry.dataset.catalogState === state;
    const matchesQuery = !query || entry.textContent.toLowerCase().includes(query.toLowerCase());
    return matchesKind && matchesState && matchesQuery;
  }

  function filterStaticEntries() {
    const entries = Array.from(document.querySelectorAll('[data-catalog-entry]'));
    let count = 0;
    for (const entry of entries) {
      const visible = matchesEntry(entry);
      entry.hidden = !visible;
      if (visible) count += 1;
    }
    document.querySelectorAll('[data-catalog-group]').forEach((group) => {
      const hasVisible = Boolean(group.querySelector('[data-catalog-entry]:not([hidden])'));
      group.hidden = !hasVisible;
      if (hasVisible && (query || kind !== 'all' || state !== 'all') && group.tagName === 'DETAILS') group.open = true;
    });
    if (visibleCount) visibleCount.textContent = String(count);
    syncUrl();
  }

  function flattenCatalog(data) {
    const entries = [];
    for (const attribute of Object.values(data.attributes || {})) {
      entries.push({kind: 'attribute', title: attribute.name, meta: (attribute.htmlUsageCount || 0) + ' HTML uses · ' + attribute.cssSelectors.length + ' CSS readers', href: '/design/catalog/systems/#attr-' + attribute.name, search: [attribute.name, ...(attribute.valuesInHtml || []), ...(attribute.cssFiles || []), ...(attribute.jsFiles || [])].join(' ')});
    }
    for (const [file, info] of Object.entries(data.cssFiles || {})) {
      entries.push({kind: 'css-file', title: file, meta: 'layer ' + (info.layer || 'unassigned') + ' · ' + info.attributesUsed.length + ' attributes', href: '/design/catalog/systems/#css-' + slug(file), search: [file, info.header || '', ...(info.attributesUsed || []), ...(info.tokensDefined || [])].join(' ')});
    }
    for (const token of data.tokens || []) {
      entries.push({kind: 'token', title: token.name, meta: token.consumerCount + ' reads' + (token.initialValue ? ' · ' + token.initialValue : ''), href: '/design/catalog/tokens/#token-' + token.name, search: [token.name, token.initialValue || '', ...(token.consumerFiles || [])].join(' ')});
    }
    for (const [file, info] of Object.entries(data.docs || {})) {
      entries.push({kind: 'doc', title: file, meta: info.attributesMentioned.length + ' attributes · ' + info.tokensMentioned.length + ' tokens', href: '/design/catalog/systems/#doc-' + slug(file), search: [file, info.title || '', ...(info.attributesMentioned || []), ...(info.tokensMentioned || [])].join(' ')});
    }
    for (const asset of data.imageAssets || []) {
      const routes = [...new Set((asset.usages || []).map((usage) => usage.route))];
      entries.push({kind: 'image-asset', title: asset.alt || asset.path, meta: asset.state + ' · ' + asset.bucket + (routes.length ? ' · ' + routes.length + ' routes' : ''), href: '/design/catalog/assets/#image-' + slug(asset.path), search: [asset.path, asset.alt || '', asset.bucket, asset.state, ...routes].join(' ')});
    }
    return entries;
  }

  function slug(value) {
    return String(value).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  }

  function resultCard(entry) {
    const link = document.createElement('a');
    link.className = 'catalog-search-result';
    link.href = entry.href;
    const label = document.createElement('span');
    label.textContent = entry.kind.replace('-', ' ');
    const title = document.createElement('strong');
    title.textContent = entry.title;
    const meta = document.createElement('small');
    meta.textContent = entry.meta;
    link.append(label, title, meta);
    return link;
  }

  async function searchOverview() {
    const sequence = ++renderSequence;
    const canBrowseKind = kind !== 'all';
    if (!results || (query.trim().length < 2 && !canBrowseKind)) {
      if (results) results.innerHTML = '<p class="catalog-search-prompt">Type two or more characters, or choose a kind, to search the canonical graph.</p>';
      if (visibleCount) visibleCount.textContent = '0';
      syncUrl();
      return;
    }
    if (!catalogIndex) {
      results.innerHTML = '<p class="catalog-search-prompt">Opening the design graph…</p>';
      const response = await fetch('/design/catalog/catalog.json');
      if (!response.ok) throw new Error('Catalog graph could not be loaded');
      catalogIndex = flattenCatalog(await response.json());
    }
    if (sequence !== renderSequence) return;
    const needle = query.trim().toLowerCase();
    const matches = catalogIndex
      .filter((entry) => (kind === 'all' || entry.kind === kind) && (!needle || entry.search.toLowerCase().includes(needle)))
      .sort((left, right) => {
        const leftStarts = needle && left.title.toLowerCase().startsWith(needle) ? 0 : 1;
        const rightStarts = needle && right.title.toLowerCase().startsWith(needle) ? 0 : 1;
        return leftStarts - rightStarts || left.title.localeCompare(right.title);
      });
    results.replaceChildren(...matches.slice(0, 48).map(resultCard));
    if (!matches.length) results.innerHTML = '<p class="catalog-search-empty">No matching handle. Try a shorter stem or another room.</p>';
    if (matches.length > 48) {
      const note = document.createElement('p');
      note.className = 'catalog-search-empty';
      note.textContent = 'Showing 48 of ' + matches.length + ' matches. Refine the search or open a focused room.';
      results.append(note);
    }
    if (visibleCount) visibleCount.textContent = String(matches.length);
    syncUrl();
  }

  function update() {
    if (page === 'overview') searchOverview().catch((error) => {
      if (results) results.innerHTML = '<p class="catalog-search-empty">' + error.message + '.</p>';
    });
    else filterStaticEntries();
  }

  if (searchInput) {
    searchInput.value = query;
    clearButton.hidden = !query;
    searchInput.addEventListener('input', () => {
      query = searchInput.value.trim();
      clearButton.hidden = !query;
      update();
    });
  }

  clearButton?.addEventListener('click', () => {
    query = '';
    searchInput.value = '';
    clearButton.hidden = true;
    searchInput.focus();
    update();
  });

  document.addEventListener('keydown', (event) => {
    const tag = document.activeElement?.tagName?.toLowerCase();
    if (event.key === '/' && !['input', 'textarea', 'select'].includes(tag)) {
      event.preventDefault();
      searchInput?.focus();
    }
    if (event.key === 'Escape' && document.activeElement === searchInput) {
      query = '';
      searchInput.value = '';
      clearButton.hidden = true;
      searchInput.blur();
      update();
    }
  });

  document.querySelectorAll('[data-catalog-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      kind = button.dataset.catalogFilter || 'all';
      setPressed('[data-catalog-filter]', kind, 'catalogFilter');
      update();
    });
  });

  document.querySelectorAll('[data-catalog-state-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      state = button.dataset.catalogStateFilter || 'all';
      setPressed('[data-catalog-state-filter]', state, 'catalogStateFilter');
      update();
    });
  });

  document.querySelectorAll('[data-catalog-density]').forEach((button) => {
    button.addEventListener('click', () => {
      main.dataset.catalogDensity = button.dataset.catalogDensity || 'standard';
      setPressed('[data-catalog-density]', main.dataset.catalogDensity, 'catalogDensity');
      syncUrl();
    });
  });

  document.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-copy-target]');
    if (!button) return;
    try {
      await navigator.clipboard.writeText(button.dataset.copyTarget || '');
      const prior = button.textContent;
      button.textContent = 'Copied';
      button.classList.add('copied');
      window.setTimeout(() => { button.textContent = prior; button.classList.remove('copied'); }, 1400);
    } catch {
      button.textContent = 'Copy unavailable';
    }
  });

  if (params.get('density') === 'compact') main.dataset.catalogDensity = 'compact';
  setPressed('[data-catalog-filter]', kind, 'catalogFilter');
  setPressed('[data-catalog-state-filter]', state, 'catalogStateFilter');
  setPressed('[data-catalog-density]', main.dataset.catalogDensity, 'catalogDensity');
  if (backToTop) {
    const updateBackToTop = () => { backToTop.hidden = window.scrollY < 600; };
    window.addEventListener('scroll', updateBackToTop, {passive: true});
    backToTop.addEventListener('click', () => window.location.assign(backToTop.dataset.catalogTopHref || '/design/catalog/'));
    updateBackToTop();
  }
  update();
}
`;
