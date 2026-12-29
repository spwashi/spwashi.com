import { COMPOSITIONS, CONTAINERS, OPERATORS, OPERATOR_BY_NAME } from "./guide.js";
import { ACORN_CSS, acornAddress, acornStage } from "./acorn.js";
import { PICTURES_CSS, pictureAddress, pictureStage } from "./pictures.js";
import { startersSection } from "./starters.js";
import { EXAMPLE_FILE, EXAMPLE_FILE_HEADERS, EXAMPLES, EXAMPLE_GROUPS, workedExample, exampleById } from "./examples.js";
import { EXPECTED_FILES, GIT_GUIDE, GIT_MARKDOWN, INSTRUCTION_SETS, QUEST_PROMPTS, QUEST_TEXT, WORKBENCH } from "./quest.js";
import { STEPS } from "./steps.js";
import { spokenLine, SPW_PARSER_BUILD } from "./workbench.js";
import { selectionKit } from "./selection.js";
import { embedResponse } from "./embed.js";
import { LINE_LIMIT, liveScript } from "./reader.js";
import { FILE_CSS, FILE_LIMIT, SHELF_FROM_PAGE, editorField, handBar, keepReadings, landingLine, liveFileScript, outlineFile, paintFile, readFile, shelfBlock, snippetCanvasSource } from "./file-reader.js";
import { PANEL_EDGES, SHELF_LINKS } from "./readings-data.js";
import { noteBootScript } from "./note.js";
import { PANEL_CSS, QUEST_WORD, carriedWord, stepSurface, withWord } from "./panel.js";
import { BUILD_CSS, BUILD_DEFAULTS, MAX_SCRIPT, assemble, scriptAddress, buildFrom, buildSurface, factshiftScriptHref, focusLines, focusSlots, formatScript, readSpw64, safeName, toolActions } from "./build.js";
import { PAPER_THEME } from "./paper.js";
import { LIVE_CSP, SCRIPT_CSP, masthead, page, pickRow, QUEST_HEAD, QUEST_SHEET, QUEST_SHEET_CSS, QUEST_SHEET_PATH, questLayout } from "./page.js";
import { displayMenu, displayScript } from "./display.js";
import { handleParser, isParserPath } from "./parser-releases.js";
import { SWITCH_CSS, parserSwitch, switchBanner, switchLoader, switchModulePath } from "./parser-switch.js";
import { FACTSHIFT_LIMIT, SPECIMENS_CSS, factshiftHref, specimenById, specimenState, specimensBody, specimensText } from "./specimens.js";
import { SPECIMENS } from "./specimens-data.js";
import { renderConstructs } from "./constructs.js";
import { clientLensInit, clientLensPayload, lensBarHtml, lensCss, lensHtmlAttrs, resolveLens } from "./lens.js";
import { pivotState, pivotText, renderPivot } from "./pivot.js";
import { physicsState, renderPhysics } from "./physics.js";
import { WALK_CSS, walkSection } from "./walk.js";
import { ADDRESS_INDEX, FULL_INDEX, canvasRefusal, notFoundText } from "./addresses.js";
import { ANSWER_BRIEF_CSS, ANSWER_GIST, answerBrief, cardReading, cardText, lineFromPath, renderCard } from "./answer.js";
import { PINNED_READER, PINNED_RELEASE, SHELL_VERSION, newestPublished, releaseNotice } from "./shell-pin.js";
import { ROBOTS, sitemap, wantsText, withRobots } from "./crawl.js";
import { APP_INSTALL_CSS, MANIFEST_PATH, appInstallSection, isAppIconPath, questAppInstall, serveAppIcon, serveManifest } from "./quest-manifest.js";
import { socialImage } from "../../lib/http.js";
import { BASE_SECURITY, escapeHtml, jsonResponse, wantsJson } from "../../lib/shell.js";
import { PEER_BRACES, PEER_SIGILS } from "../../lib/peer-kit.js";
import { isPeerAssetPath, servePeerAsset } from "../../lib/peer-assets.js";

const VERSION = "0.1.0";
const FEEDBACK_CONFIG = {
  schema: "autonomous-feedback.client.v0",
  host: "spw.quest",
  name: "spw.quest",
  title: "Feedback",
  intro: "What was hard to follow in this guide or the setup instructions.",
  kinds: ["broken", "confusing", "missing", "wrong", "question"],
  routes: [{ name: "Guide", path: "/" }, { name: "Reading", path: "/read" }, { name: "Install", path: "/install" }, { name: "Recipe", path: "/init" }],
  contact: { bluesky: "spwashi.com", x: "spwashi" },
  button: "Send",
  queue: { want: true },
  frame: { ancestors: ["https://spw.quest", "https://spwashi.com"] },
  theme: { mode: "light", ...PAPER_THEME, corners: "round", font: "system" },
};
const SIGIL_TYPES = new Map(PEER_SIGILS.map(({ sigil, type }) => [sigil, type]));
const BRACE_TYPES = new Map(PEER_BRACES.map(({ open, type }) => [open, type]));
const PAINTED_CACHE = new Map();
const paintOneLine = (line) => {
  // paintFile takes a reading ({ text, tokens }) since the syntax was unified (d060ab15); called with a bare line it painted nothing.
  if (!PAINTED_CACHE.has(line)) PAINTED_CACHE.set(line, paintFile({ text: line, tokens: readFile(line).tokens }));
  return PAINTED_CACHE.get(line);
};

/**
 * Two-way line <-> interpretation controller on `/` (progressive enhancement only).
 * - Click any painted mark/brace token inside an expression -> illuminate all matching expressions,
 *   highlight its definition card, and open the compact interpretive dock (cycle matches, copy, canvas, partner).
 * - Click "Highlight on page" on an operator/brace card -> light and cycle every matching expression.
 * - Click any Copy button -> copy the raw Spw line with inline "Copied" confirmation.
 * - Click an interpretive row inside #reading -> jump to that exact line in the live #try editor.
 */
function interactiveInterpretations(catalog) {
  const byToken = new Map(catalog.map((item) => [item.token, item]));
  const dock = document.querySelector("[data-interpret-dock]");
  const exprs = [...document.querySelectorAll("[data-spw-expr]")];
  const cards = [...document.querySelectorAll("#operators li[id], #braces li[id]")];
  for (const el of document.querySelectorAll("[data-spw-expr] [data-t]")) {
    const item = byToken.get(el.dataset.t);
    if (!item) continue;
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.title = `${item.sigil} ${item.name} — ${item.cue}`;
  }
  let activeToken = "";
  let matches = [];
  let cursor = 0;

  const clear = () => {
    activeToken = "";
    matches = [];
    cursor = 0;
    for (const el of exprs) {
      delete el.dataset.spwMatch;
      delete el.dataset.spwCurrent;
    }
    for (const card of cards) delete card.dataset.spwActive;
    for (const btn of document.querySelectorAll("[data-highlight-token]")) btn.setAttribute("aria-pressed", "false");
    if (dock) dock.hidden = true;
  };

  const renderDock = (item, line) => {
    if (!dock || !item) return;
    const set = (sel, text) => { const n = dock.querySelector(sel); if (n) n.textContent = text; };
    const sigil = dock.querySelector("[data-dock-sigil]");
    if (sigil) {
      sigil.textContent = item.sigil;
      sigil.dataset.t = item.token;
    }
    set("[data-dock-name]", item.name);
    set("[data-dock-meta]", item.meta);
    set("[data-dock-reads]", item.reads);
    const formsNode = dock.querySelector("[data-dock-forms]");
    if (formsNode) {
      formsNode.textContent = item.forms || "";
      formsNode.hidden = !item.forms;
    }
    set("[data-dock-count]", matches.length ? `${cursor + 1} / ${matches.length} on page` : "0 matches");
    const defLink = dock.querySelector("[data-dock-def]");
    if (defLink) defLink.href = `#${item.id}`;
    const partnerLink = dock.querySelector("[data-dock-partner]");
    if (partnerLink) {
      if (item.partnerId) {
        partnerLink.hidden = false;
        partnerLink.href = `#${item.partnerId}`;
        partnerLink.dataset.partnerToken = item.partnerToken || "";
        partnerLink.textContent = `↔ ${item.partnerLabel}`;
      } else {
        partnerLink.hidden = true;
        delete partnerLink.dataset.partnerToken;
      }
    }
    const copyBtn = dock.querySelector("[data-dock-copy]");
    const activeLine = line || matches[cursor]?.dataset.spwExpr || item.line || "";
    if (copyBtn) {
      copyBtn.dataset.copyLine = activeLine;
      copyBtn.hidden = !activeLine;
      copyBtn.textContent = "Copy line";
    }
    const canvasLink = dock.querySelector("[data-dock-canvas]");
    if (canvasLink) {
      if (activeLine && !activeLine.includes("\n")) {
        canvasLink.hidden = false;
        canvasLink.href = `https://factshift.center/?spw=${encodeURIComponent(activeLine)}`;
      } else {
        canvasLink.hidden = true;
      }
    }
    const prevBtn = dock.querySelector("[data-dock-prev]");
    const nextBtn = dock.querySelector("[data-dock-next]");
    if (prevBtn) prevBtn.disabled = matches.length < 2;
    if (nextBtn) nextBtn.disabled = matches.length < 2;
    dock.hidden = false;
  };

  const focusMatch = (index, scroll = true) => {
    if (!matches.length) return;
    cursor = ((index % matches.length) + matches.length) % matches.length;
    matches.forEach((el, i) => {
      if (i === cursor) el.dataset.spwCurrent = "true";
      else delete el.dataset.spwCurrent;
    });
    const el = matches[cursor];
    if (scroll && el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    renderDock(byToken.get(activeToken), el?.dataset.spwExpr || "");
  };

  const activate = (token, { sourceExpr = null, scroll = false } = {}) => {
    const item = byToken.get(token);
    if (!item) return;
    if (activeToken === token && !sourceExpr) {
      clear();
      return;
    }
    activeToken = token;
    matches = exprs.filter((el) => el.querySelector(`[data-t="${CSS.escape(token)}"]`));
    for (const el of exprs) {
      if (matches.includes(el)) el.dataset.spwMatch = "true";
      else delete el.dataset.spwMatch;
      delete el.dataset.spwCurrent;
    }
    for (const card of cards) {
      if (card.id === item.id) card.dataset.spwActive = "true";
      else delete card.dataset.spwActive;
    }
    for (const btn of document.querySelectorAll("[data-highlight-token]")) {
      btn.setAttribute("aria-pressed", String(btn.dataset.highlightToken === token));
    }
    const idx = sourceExpr ? Math.max(0, matches.indexOf(sourceExpr)) : 0;
    cursor = idx;
    if (matches[cursor]) matches[cursor].dataset.spwCurrent = "true";
    renderDock(item, sourceExpr?.dataset.spwExpr || matches[cursor]?.dataset.spwExpr || item.line || "");
    if (scroll && matches[cursor]) matches[cursor].scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const copyText = async (button, text) => {
    if (!text) return;
    const prev = button.textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied";
      setTimeout(() => { button.textContent = prev; }, 1400);
    } catch {
      button.textContent = "Select to copy";
      setTimeout(() => { button.textContent = prev; }, 1400);
    }
  };

  document.addEventListener("click", (event) => {
    const copyBtn = event.target.closest("[data-copy-line]");
    if (copyBtn) {
      event.preventDefault();
      copyText(copyBtn, copyBtn.dataset.copyLine);
      return;
    }
    const hlBtn = event.target.closest("[data-highlight-token]");
    if (hlBtn) {
      event.preventDefault();
      activate(hlBtn.dataset.highlightToken, { scroll: true });
      return;
    }
    if (event.target.closest("[data-dock-close]")) { clear(); return; }
    if (event.target.closest("[data-dock-prev]")) { focusMatch(cursor - 1, true); return; }
    if (event.target.closest("[data-dock-next]")) { focusMatch(cursor + 1, true); return; }
    const partnerEl = event.target.closest("[data-dock-partner]");
    if (partnerEl && partnerEl.dataset.partnerToken && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
      event.preventDefault();
      activate(partnerEl.dataset.partnerToken, { scroll: false });
      return;
    }
    const tokenEl = event.target.closest("[data-spw-expr] [data-t]");
    if (tokenEl && byToken.has(tokenEl.dataset.t)) {
      event.preventDefault();
      activate(tokenEl.dataset.t, { sourceExpr: tokenEl.closest("[data-spw-expr]"), scroll: false });
      return;
    }
    const readingRow = event.target.closest("#reading .pairs li, #reading .frames li, #reading .entries li, #reading .facts .q");
    if (readingRow && !event.target.closest("a")) {
      const needle = (readingRow.querySelector(".key")?.textContent || readingRow.querySelector(".what")?.textContent || readingRow.textContent || "").replace(/^\[|\]$/g, "").trim();
      const field = document.getElementById("script");
      if (needle && field) {
        const at = field.value.indexOf(needle);
        if (at >= 0) {
          const lineStart = field.value.lastIndexOf("\n", at) + 1;
          const nextNl = field.value.indexOf("\n", at);
          const lineEnd = nextNl < 0 ? field.value.length : nextNl;
          field.focus();
          field.setSelectionRange(lineStart, lineEnd);
          field.dispatchEvent(new Event("keyup", { bubbles: true }));
          document.getElementById("try")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }
    }
  });

  document.addEventListener("keydown", (event) => {
    const tokenFocus = event.target.closest?.("[data-spw-expr] [data-t]");
    if (tokenFocus && (event.key === "Enter" || event.key === " ") && byToken.has(tokenFocus.dataset.t)) {
      event.preventDefault();
      activate(tokenFocus.dataset.t, { sourceExpr: tokenFocus.closest("[data-spw-expr]"), scroll: false });
      return;
    }
    if (!activeToken) return;
    if (event.key === "Escape") { clear(); return; }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target.closest?.("input, textarea, select, [contenteditable]")) return;
    if (event.key === "[") { event.preventDefault(); focusMatch(cursor - 1, true); }
    else if (event.key === "]") { event.preventDefault(); focusMatch(cursor + 1, true); }
    else if (event.key === "p") {
      const currentItem = byToken.get(activeToken);
      if (currentItem?.partnerToken) {
        event.preventDefault();
        activate(currentItem.partnerToken, { scroll: false });
      }
    }
  });
}
const QUEST = Object.freeze({
  designer: "Spwashi",
  ...WORKBENCH,
  entrypoint: "https://spw.quest/init",
  source: `${WORKBENCH.repository}/blob/${WORKBENCH.revision}/docs/runtime/md/quick-start.md`,
  ownership: `${WORKBENCH.repository}/blob/${WORKBENCH.revision}/docs/runtime/md/mounted-workbench.md`,
});

/** "^20.19.0 || >=22.12.0" reads as "20.19+ or 22.12+". Agents keep the exact range in /init. */
function readableNode(range) {
  return range.split("||").map((part) => part.trim().replace(/^(\^|>=)(\d+\.\d+)\.0$/, "$2+")).join(" or ");
}

/**
 * Tabs for who runs the setup (ARIA tabs pattern). Without script every set
 * shows stacked with its own caption; with script one panel shows, arrows move
 * between tabs, and the hash (#claude) keeps the choice.
 */
function questTabs() {
  document.documentElement.classList.add("tabs-ready");
  const tabs = [...document.querySelectorAll('[role="tab"][data-set]')];
  const git = document.getElementById("git-guide");
  const gitNote = document.getElementById("git-covered");
  if (!tabs.length) return;
  const panelFor = (tab) => document.getElementById(tab.getAttribute("aria-controls"));

  const select = (tab, { focus = false, remember = true } = {}) => {
    for (const other of tabs) {
      const chosen = other === tab;
      other.setAttribute("aria-selected", String(chosen));
      other.tabIndex = chosen ? 0 : -1;
      panelFor(other).hidden = !chosen;
    }
    // The shell set already runs the git guide; step it aside instead of repeating it.
    const covered = tab.dataset.includesGit === "true";
    if (git) git.hidden = covered;
    if (gitNote) gitNote.hidden = !covered;
    if (focus) tab.focus();
    if (remember) history.replaceState(null, "", `#${tab.dataset.set}`);
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (event) => {
      const moves = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 };
      if (!(event.key in moves)) return;
      event.preventDefault();
      select(tabs[(moves[event.key] + tabs.length) % tabs.length], { focus: true });
    });
  });

  // Include the git guide in an agent set's copy.
  document.querySelectorAll("[data-include-git]").forEach((box) => {
    const pre = document.getElementById(box.dataset.includeGit);
    const base = pre.textContent;
    const guide = document.getElementById("git-copy")?.textContent.trim() || "";
    box.addEventListener("change", () => {
      pre.textContent = box.checked ? `${base}\n\n${guide}` : base;
    });
  });

  const fromHash = tabs.find((tab) => `#${tab.dataset.set}` === location.hash);
  select(fromHash || tabs.find((tab) => tab.getAttribute("aria-selected") === "true") || tabs[0], { remember: Boolean(fromHash) });
}

function renderInstall() {
  const tabs = INSTRUCTION_SETS.map((set, index) => `<button type="button" role="tab" id="tab-${escapeHtml(set.id)}" aria-controls="panel-${escapeHtml(set.id)}" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}" data-set="${escapeHtml(set.id)}" data-includes-git="${set.includesGit}">${escapeHtml(set.label)}</button>`).join("\n    ");
  const panels = INSTRUCTION_SETS.map((set) => `<section class="tabpanel" role="tabpanel" id="panel-${escapeHtml(set.id)}" aria-labelledby="tab-${escapeHtml(set.id)}" tabindex="0">
    <aside class="draft-card">
      <p class="draft-eyebrow">What this does</p>
      <p><strong>${escapeHtml(set.does)}</strong> ${escapeHtml(set.keeps)}</p>
      <p class="note">${escapeHtml(set.next)}</p>
    </aside>${set.includesGit ? "" : `
    <label class="check"><input type="checkbox" data-include-git="set-${escapeHtml(set.id)}"> Include the git commands in this copy</label>
    <p class="git-added">This copy now ends with the five git commands. They do not commit.</p>`}
    <figure class="codeblock">
      <figcaption><span>${escapeHtml(set.label)}</span><button type="button" data-copy="set-${escapeHtml(set.id)}">${escapeHtml(set.copy)}</button></figcaption>
      <pre id="set-${escapeHtml(set.id)}">${escapeHtml(set.text)}</pre>
    </figure>
  </section>`).join("\n  ");
  const firstPatch = QUEST_PROMPTS.find((prompt) => prompt.id === "first-patch");
  return questLayout({
    title: "spw.quest — on your phone, or in a repository",
    description: "Add spw.quest to your home screen, or initialize Spw Workbench in a repository: copy one block and run it from the root. It stops before any commit.",
    canonical: "https://spw.quest/install",
    head: QUEST_HEAD,
    script: `(${questTabs.toString()})();\n(${questAppInstall.toString()})();`,
    themeCss: `${APP_INSTALL_CSS}
    main > :not(.masthead) { max-width: 46rem; }
    html:not(.js) label.check, html:not(.js) .git-added { display: none; }
    html.js .tabpanel .git-added { display: none; margin: .2rem 0 .7rem; }
    html.js .tabpanel:has([data-include-git]:checked) .git-added { display: block; }`,
    body: `${masthead("/install")}
<h1>Keep Spw on your phone, or in a repository.</h1>
<p class="lede">On a phone, spw.quest opens from your home screen. In a repository, Spw Workbench adds the language's tools beside your own files.</p>
${appInstallSection()}
<h2 id="repository">In a repository</h2>
<p>Choose who runs the setup. Copy one block. Run it from the repository root. It stops before any commit.</p>
<p>Spw Workbench adds the Spw language, parser, CLI, and editor tooling. It mounts at <code>.spw/_workbench</code>; your repository keeps its own <code>.spw/</code>. It needs Git and Node ${escapeHtml(readableNode(WORKBENCH.node))}.</p>
<div class="tabs">
  <div class="tablist" role="tablist" aria-label="Who runs the setup">
    ${tabs}
  </div>
  ${panels}
</div>
<p class="note" id="git-covered" hidden>Git is already in the commands above. The same five commands are at <a href="/git.txt">git.txt</a> and <a href="/git.md">git.md</a>.</p>
<section id="git-guide">
  <h2>Git, in this order</h2>
  <p>Use this when the block you copied does not already run git. Run only the command that matches the folder you have.</p>
  <ol>
    <li>No <code>.git</code> yet → <code>git init</code>. Creates the repository.</li>
    <li>No <code>.spw/_workbench</code> in <code>.gitmodules</code> → <code>git submodule add</code>. Records where the workbench comes from.</li>
    <li>Link just added → <code>checkout</code>. Pins the reviewed revision.</li>
    <li>Link recorded, folder empty → <code>submodule update --init</code>. Downloads that revision.</li>
    <li><code>git diff --check</code> only looks. It does not edit or commit.</li>
  </ol>
  <figure class="codeblock">
    <figcaption><span><a href="/git.txt">git.txt</a> · <a href="/git.md">git.md</a></span><button type="button" data-copy="git-copy">Copy</button></figcaption>
    <pre id="git-copy">${escapeHtml(GIT_GUIDE)}</pre>
  </figure>
</section>
<section id="after" aria-labelledby="after-title">
  <h2 id="after-title">When it worked</h2>
  <p>Same result for every choice above.</p>
  <ul>
    <li><code>spw:doctor</code> finishes with no errors.</li>
    <li>These files exist: ${EXPECTED_FILES.map((file) => `<code>${escapeHtml(file)}</code>`).join(", ")}. The initializer may add a few more.</li>
    <li>Nothing was committed. Read the diff, then commit it yourself.</li>
  </ul>
  <h2 id="next-title">Then, if you want</h2>
  <p>After doctor, give the same agent one question about this repository. Skip this if you only wanted the mount.</p>
  <figure class="codeblock">
    <figcaption><span>${escapeHtml(firstPatch.title)}</span><button type="button" data-copy="first-patch">Copy</button></figcaption>
    <pre id="first-patch">${escapeHtml(firstPatch.body)}</pre>
  </figure>
</section>
<p><a href="/">What Spw is</a> · <a href="/init">Full recipe</a> · <a href="/prompts.json">Prompts</a> · <a href="/quest.json">quest.json</a> · <a href="${QUEST.source}">Upstream quick start</a> · <a href="https://autonomous.feedback/spw.quest?at=/install">What was hard to follow</a></p>`,
  });
}

/** Old links carried the setup choice (#claude) or a panel (#act) on the front page; send them where those live now. */
function forwardOldHash() {
  const sets = document.documentElement.dataset.setupSets.split(" ");
  const panels = document.documentElement.dataset.panels.split(" ");
  const id = location.hash.slice(1);
  if (sets.includes(id)) location.replace(`/install#${id}`);
  else if (panels.includes(id)) location.replace(`/learn#${id}`);
}

/** Which panels' lines use each operator and each brace pair: the edges back from a card to the panels, carried by carry-readings.mjs. */
const EDGES_IN = { ops: new Map(Object.entries(PANEL_EDGES.ops)), braces: new Map(Object.entries(PANEL_EDGES.braces)) };

// The guide's files never change, so each is read once an isolate, on first use.
keepReadings(EXAMPLES.map((example) => example.script));
/** The files open together, each with the files its paths name (carry-readings.mjs): a path in a reading is a way to the file it names. */
const SHELF = EXAMPLES.map((example) => ({ ...example, links: SHELF_LINKS[example.id],
  variation: example.edit ? scriptAddress(workedExample(example)) : null, }));

/** Links to the panels in a set, as number and name. */
const panelLinks = (indexes) => [...(indexes || [])].sort((a, b) => a - b)
  .map((i) => `<a href="/learn#${escapeHtml(STEPS[i].id)}"><span class="n">${i + 1}</span> ${escapeHtml(STEPS[i].id)}</a>`).join(" ");

/** A heading's own address, named by the heading. */
const selfLink = (section, title) => `<a class="self" href="#${section}" aria-labelledby="${title}">#</a>`;

/** The seven panels as a path of numbered nodes; the node of the panel you landed on lights. */
const PATH_CSS = `.path { margin: 0 0 1.5rem; }
    .path ol { position: relative; display: grid; grid-template-columns: repeat(${STEPS.length}, minmax(0, 1fr)); margin: 0; padding: 0; list-style: none; }
    .path ol::before { content: ""; position: absolute; top: 22px; left: calc(100% / ${STEPS.length * 2}); right: calc(100% / ${STEPS.length * 2}); height: 1px; background: var(--edge); }
    .path li { display: flex; justify-content: center; margin: 0; }
    .path a { position: relative; display: grid; justify-items: center; gap: .3rem; color: var(--muted); text-decoration: none; }
    .path a:visited { color: color-mix(in oklab, var(--accent) 55%, var(--muted)); }
    .path .n { display: grid; place-items: center; width: 44px; height: 44px; border: 4px solid transparent; border-radius: 50%; background: var(--surface) padding-box; box-shadow: inset 0 0 0 1px currentColor; font: 600 .92rem/1 var(--mono); font-variant-numeric: tabular-nums; transition: background-color 140ms ease, box-shadow 140ms ease; }
    .path a[aria-current="step"] { color: var(--accent); }
    .path a[aria-current="step"] .n { background-color: var(--accent); color: var(--field); box-shadow: none; }
    .path .id { font: .76rem/1 var(--mono); }
    .path a:hover, .path a:focus-visible { color: var(--accent); }
    .path a:hover .n, .path a:focus-visible .n { background: var(--accent-soft); }
    .path a:focus-visible { outline: none; }
    .path a:focus-visible .n { outline: 2px solid var(--accent); outline-offset: 2px; }
    ${STEPS.map((step) => `body:has(#${step.id}:target) .path a[href="#${step.id}"]`).join(",\n    ")} { color: var(--accent); }
    ${STEPS.map((step) => `body:has(#${step.id}:target) .path a[href="#${step.id}"] .n`).join(",\n    ")} { background-color: var(--accent-soft); box-shadow: inset 0 0 0 2px var(--accent); }
    @media (prefers-reduced-motion: reduce) { .path .n { transition: none; } }`;

/** The path itself: on the guide each node is a panel on this page; on /read it is that panel's own reading. */
function pathNav(current = -1, word = "") {
  const wordQuery = word ? `&word=${encodeURIComponent(word)}` : "";
  const nodes = STEPS.map((step, index) => {
    const id = escapeHtml(step.id);
    const href = current < 0 ? `#${id}` : `/read?step=${id}${wordQuery}`;
    return `<li><a href="${href}"${index === current ? ' aria-current="step"' : ""}><span class="n">${index + 1}</span><span class="id">${id}</span></a></li>`;
  });
  return `<nav class="path" aria-label="Panels">
  <ol>
    ${nodes.join("\n    ")}
  </ol>
</nav>`;
}

/** The guide's own sections below the file. */
const GUIDE_CSS = `.opening { margin: 0; }
    .opening h1 { margin: 0; letter-spacing: -.02em; }
    .opening .lede { max-width: 42rem; margin: .5rem 0 0; color: var(--ink-soft); font: 400 clamp(1.12rem, 2.5vw, 1.4rem)/1.4 var(--manuscript); }
    /* A whole line, beside what holds it together, and under them three ways on. */
    .whole-line { display: grid; grid-template-columns: minmax(0, 42rem) minmax(0, 1fr); align-items: center; gap: 1rem 2rem; margin: 2.4rem 0 0; }
    .whole-line > p { margin: 0; font-size: 1.02rem; }
    .whole-line > :not(.title-spw-wrap, .title-spw-wrap + p) { grid-column: 1 / -1; }
    .whole-line .answer-brief { margin: 0; }
    .whole-line .doors { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 2rem; margin: .4rem 0 0; border-top: 1px solid var(--line); }
    .whole-line .door { padding: 1rem 0 0; background: none; box-shadow: none; }
    @media (max-width: 60rem) { .whole-line { grid-template-columns: minmax(0, 1fr); } }
    @media (max-width: 40rem) { .whole-line .doors { grid-template-columns: minmax(0, 1fr); border-top: 0; } .whole-line .door { padding: .8rem 0; border-top: 1px solid var(--line); } }
    .title-spw { box-sizing: border-box; width: min(100%, 42rem); height: auto; min-height: calc(1lh + 1.15rem + 2px); max-height: 70vh; margin: 0; padding: .65rem .95rem .85rem; overflow: auto; resize: vertical; border: 1px solid var(--line); border-radius: var(--radius); background: linear-gradient(175deg, color-mix(in srgb, var(--field) 94%, #182232) 0%, var(--field) 100%); color: var(--fg); font: 600 .98rem/1.65 var(--mono); font-variant-ligatures: none; font-feature-settings: "calt" 0, "liga" 0; white-space: pre; box-shadow: inset 0 2px 6px rgba(0, 0, 0, .14), inset 0 1px 0 rgba(255, 255, 255, .04), 0 2px 10px -2px rgba(0, 0, 0, .06), 0 0 0 1px color-mix(in srgb, var(--line) 70%, transparent); }
    .title-spw code { font: inherit; }
    h2.eyebrow { margin: 0 0 .5rem; color: var(--fg); font: 600 clamp(1.35rem, 3vw, 1.7rem)/1.15 var(--manuscript); letter-spacing: -.012em; }
    .band { margin: clamp(3.4rem, 8vw, 5.6rem) 0 0; }
    .band > p { max-width: 48rem; font-size: 1.02rem; line-height: 1.55; }
    details.band > summary { display: block; cursor: pointer; list-style: none; }
    details.band > summary::-webkit-details-marker { display: none; }
    details.band > summary h2 { display: flex; align-items: baseline; gap: .45rem; }
    details.band > summary h2::after { content: ""; width: .42rem; height: .42rem; margin-left: .15rem; border-right: 1.5px solid var(--muted); border-bottom: 1.5px solid var(--muted); transform: translateY(-.12em) rotate(-45deg); flex: none; }
    details.band[open] > summary h2::after { transform: translateY(.05em) rotate(45deg); }
    [id] { scroll-margin-top: 1.25rem; }
    h2 .self { margin-left: .45rem; color: var(--muted); font: 400 .7em var(--mono); text-decoration: none; opacity: .5; }
    h2 .self:hover, h2 .self:focus-visible, section:target h2 .self { color: var(--accent); opacity: 1; }
    .sigils { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 16.5rem), 1fr)); gap: .75rem; margin: 1.4rem 0 0; padding: 0; list-style: none; }
    .sigils li { display: grid; grid-template-columns: 2.5rem minmax(0, 1fr); gap: .15rem .75rem; align-content: start; margin: 0; padding: .85rem .95rem .9rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); box-shadow: 0 1px 3px rgba(0, 0, 0, .03), inset 0 0 0 1px rgba(255, 255, 255, .04); position: relative; transition: transform .18s cubic-bezier(.16, 1, .3, 1), box-shadow .18s cubic-bezier(.16, 1, .3, 1), border-color .18s ease; }
    .sigils li:hover, .sigils li:focus-within { transform: translateY(-2px); border-color: color-mix(in srgb, var(--accent) 70%, var(--line)); box-shadow: 0 8px 24px -4px rgba(0, 0, 0, .08), 0 2px 6px -1px rgba(0, 0, 0, .04), 0 0 0 1px var(--accent); }
    .sigils li:active { transform: translateY(1px) scale(.995); box-shadow: 0 1px 2px rgba(0, 0, 0, .06); }
    .sigils li:target { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent), 0 8px 24px -4px color-mix(in srgb, var(--accent) 25%, transparent); }
    .sigils .sigil { grid-row: span 4; display: flex; align-items: center; justify-content: center; width: 2.5rem; height: 2.5rem; border-radius: calc(var(--radius) - 2px); background: color-mix(in srgb, currentColor 8%, var(--surface)); border: 1px solid color-mix(in srgb, currentColor 24%, var(--line)); font: 700 1.65rem/1 var(--mono); text-shadow: 0 0 10px color-mix(in srgb, currentColor 25%, transparent); transition: transform .22s cubic-bezier(.34, 1.56, .64, 1), filter .2s ease, border-color .2s ease, background-color .2s ease; }
    .sigils li:hover .sigil, .sigils li:focus-within .sigil, .sigils li:target .sigil { transform: scale(1.08); filter: drop-shadow(0 2px 8px color-mix(in srgb, currentColor 35%, transparent)); border-color: currentColor; background: color-mix(in srgb, currentColor 14%, var(--surface)); }
    .sigils p { margin: 0; }
    /* Everything but the sigil sits in the second column: the sigil spans four rows, and a fifth child (Find on page) used to fall into its 2.5rem column and over the note. */
    .sigils li > :not(.sigil) { grid-column: 2; min-width: 0; }
    .sigils .name { display: flex; align-items: baseline; gap: .35rem; font-weight: 700; font-size: .95rem; letter-spacing: -.01em; color: var(--fg); }
    .sigils .name code { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    .sigils .reads { margin-top: .1rem; font-size: .88rem; line-height: 1.48; color: var(--fg); }
    .sigils .op-meta { display: flex; flex-wrap: wrap; align-items: center; gap: .2rem .55rem; margin: .15rem 0 .2rem; font: .76rem/1.3 var(--mono); color: var(--muted); }
    .sigils .op-valence { padding: .08rem .38rem; border-radius: 3px; background: color-mix(in srgb, var(--accent) 10%, var(--surface)); color: var(--fg); border: 1px solid color-mix(in srgb, var(--line) 80%, transparent); }
    .sigils .op-partner { color: var(--accent); text-decoration: none; }
    .sigils .op-partner:hover, .sigils .op-partner:focus-visible { text-decoration: underline; }
    .sigils .op-forms { display: flex; flex-wrap: wrap; gap: .2rem .45rem; margin: .25rem 0 0; padding: 0; list-style: none; font-size: .75rem; line-height: 1.3; color: var(--muted); }
    .sigils .op-forms li { display: inline-flex; align-items: baseline; gap: .22rem; margin: 0; padding: .08rem .35rem; border: 1px solid color-mix(in srgb, var(--line) 80%, transparent); border-radius: 4px; background: color-mix(in srgb, var(--field) 65%, var(--surface)); }
    .sigils .op-forms code { color: var(--fg); font: 600 .75rem/1.2 var(--mono); }
    .sigils .op-line, .braces .op-line { margin: .25rem 0 0; }
    .sigils .op-line code, .braces .op-line code { font-size: .82rem; overflow-wrap: anywhere; }
    .expr-row { display: flex; align-items: flex-start; justify-content: space-between; gap: .4rem; }
    [data-spw-expr] [data-t] { cursor: pointer; border-radius: 2px; transition: background-color 120ms ease; }
    [data-spw-expr] [data-t]:hover, [data-spw-expr] [data-t]:focus-visible { background: color-mix(in srgb, currentColor 18%, transparent); }
    [data-spw-expr] [data-t]:focus-visible { outline: 1.5px solid currentColor; outline-offset: 1px; }
    [data-spw-match="true"] { border-radius: 4px; background: color-mix(in srgb, var(--accent) 10%, transparent); box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 45%, transparent); }
    [data-spw-current="true"] { background: color-mix(in srgb, var(--accent) 20%, transparent); box-shadow: 0 0 0 2px var(--accent); }
    .sigils li[data-spw-active="true"], .braces li[data-spw-active="true"] { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent), 0 8px 24px -4px color-mix(in srgb, var(--accent) 22%, transparent); }
    .copy-expr, .op-find { flex: none; padding: .15rem .45rem; border: 1px solid var(--line); border-radius: var(--pill); background: var(--surface); color: var(--muted); font: 600 .74rem/1.3 var(--mono); cursor: pointer; }
    .copy-expr:hover, .copy-expr:focus-visible, .op-find:hover, .op-find:focus-visible, .op-find[aria-pressed="true"] { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); }
    html:not(.js) .copy-expr, html:not(.js) .op-find, html:not(.js) .interpret-dock { display: none; }
    .op-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .25rem .55rem; margin-top: .35rem; font-size: .8rem; }
    .title-spw-wrap { position: relative; width: min(100%, 42rem); }
    .title-spw-wrap .copy-expr { position: absolute; top: .5rem; right: .55rem; }
    /* The Copy button sits over the box's corner, so the lines keep clear of it. */
    .title-spw-wrap .title-spw { padding-right: 4.6rem; }
    /* The quest's path: the page's four steps in order, a map for a long guide. */
    .quest-path { margin: 0; }
    .quest-path ol { display: flex; flex-wrap: wrap; gap: 0 1.6rem; margin: 0; padding: 0; list-style: none; }
    .quest-path a { display: inline-flex; align-items: center; gap: .45rem; min-height: 44px; color: var(--fg); font-size: .95rem; text-decoration: none; white-space: nowrap; }
    .quest-path a:hover, .quest-path a:focus-visible { color: var(--accent); text-decoration: underline; }
    .quest-path .step { display: inline-grid; place-items: center; width: 1.65rem; height: 1.65rem; border-radius: 50%; background: color-mix(in srgb, var(--accent) 14%, var(--surface)); color: var(--accent); font: 700 .78rem/1 var(--mono); }
    @media (max-width: 40rem) {
      /* On a phone the opening lines wrap, so the whole expression is read without scrolling sideways under the Copy button. */
      .title-spw-wrap .title-spw { white-space: pre-wrap; overflow-wrap: anywhere; }
      .quest-path ol { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; padding-bottom: .2rem; }
      .quest-path ol::-webkit-scrollbar { display: none; }
      .quest-path li { flex: none; }
    }
    /* The starters are one row at every width, a card and the edge of the next: a set you pick from scrolls sideways, and what you read stacks. */
    #start .doors { display: flex; gap: .9rem; margin-inline: -.5rem; padding: .3rem .5rem .9rem; overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x proximity; scroll-padding-inline: .5rem; scrollbar-width: thin; scrollbar-color: var(--edge) transparent; }
    #start .door { flex: 0 0 min(84%, 16.3rem); scroll-snap-align: start; }
    .starter p { font-size: .9rem; }
    /* Hear: the line as the reader says it, the quiet gloss under the line it reads. */
    .starter .said { margin-top: -.15rem; color: var(--muted); font-size: .8rem; line-height: 1.4; }
    .starter .said strong { color: var(--ink-soft); }
    .starter strong { margin-right: .3rem; color: var(--fg); }
    .starter .starter-ways { margin-top: .35rem; font-size: .85rem; }
    .interpret-dock { position: sticky; bottom: .75rem; z-index: 20; max-width: 54rem; margin: 1.4rem auto 0; padding: .7rem .95rem; border: 1px solid var(--accent); border-radius: var(--radius); background: color-mix(in srgb, var(--field) 96%, transparent); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); box-shadow: 0 10px 28px -6px rgba(0, 0, 0, .2); display: grid; gap: .35rem; }
    .interpret-dock[hidden] { display: none; }
    .interpret-dock-head { display: flex; flex-wrap: wrap; align-items: center; gap: .45rem .65rem; }
    .interpret-dock-sigil { display: inline-flex; align-items: center; justify-content: center; min-width: 1.85rem; padding: .15rem .45rem; border-radius: 4px; background: color-mix(in srgb, currentColor 12%, var(--surface)); border: 1px solid currentColor; font: 700 1rem/1.1 var(--mono); }
    .interpret-dock-meta { color: var(--muted); font: .78rem/1.2 var(--mono); }
    .interpret-dock-reads { margin: 0; font-size: .88rem; line-height: 1.42; color: var(--fg); }
    .interpret-dock-forms { margin: 0; color: var(--muted); font: .76rem/1.35 var(--mono); }
    .interpret-dock-keys { color: var(--muted); font: .74rem/1.2 var(--mono); }
    @media (pointer: coarse) { .interpret-dock-keys { display: none; } }
    .interpret-dock-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .35rem .65rem; font-size: .82rem; }
    .interpret-dock-actions button { padding: .2rem .55rem; border: 1px solid var(--line); border-radius: var(--pill); background: var(--surface); color: var(--fg); font: 600 .78rem/1.2 var(--mono); cursor: pointer; }
    .interpret-dock-actions button:hover:not(:disabled), .interpret-dock-actions button:focus-visible:not(:disabled) { border-color: var(--accent); color: var(--accent); }
    .interpret-dock-actions button:disabled { opacity: .4; cursor: default; }
    .interpret-dock-count { color: var(--muted); font: .78rem/1.2 var(--mono); font-variant-numeric: tabular-nums; }
    .interpret-dock-close { margin-left: auto; }
    /* On a phone the trace is a strip, not half the screen: one head row with the close at its end, the reading in three lines (Definition opens the rest), and the acts one row. */
    @media (max-width: 40rem) {
      .interpret-dock { grid-template-columns: minmax(0, 1fr); bottom: max(.5rem, env(safe-area-inset-bottom)); gap: .3rem; padding: .5rem .7rem .55rem; }
      .interpret-dock-head { flex-wrap: nowrap; gap: .5rem; }
      .interpret-dock-meta { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .interpret-dock-reads { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; font-size: .84rem; }
    }
    ${pickRow(".interpret-dock-actions")}
    #reading .pairs li, #reading .frames li, #reading .entries li, #reading .facts .q { cursor: pointer; border-radius: 3px; }
    #reading .pairs li:hover, #reading .frames li:hover, #reading .entries li:hover, #reading .facts .q:hover { background: color-mix(in srgb, var(--accent) 8%, transparent); }
    .sigils .note { margin-top: .35rem; padding-top: .35rem; border-top: 1px dashed color-mix(in srgb, var(--line) 75%, transparent); font-size: .8rem; line-height: 1.42; color: var(--ink-soft); }
    /* The key: the twelve marks on their own, two rows of six on a wide screen; each its glyph, its name and its plain word, and a way to its card. */
    .sigil-key { margin: 1.3rem 0 0; }
    .sigil-key ol { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: .4rem; margin: 0; padding: 0; list-style: none; }
    .sigil-key a { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; column-gap: .45rem; min-height: 44px; padding: .3rem .45rem; border: 1px solid var(--line); border-radius: var(--radius); background: color-mix(in srgb, var(--surface) 70%, transparent); color: var(--fg); text-decoration: none; }
    .sigil-key a:hover, .sigil-key a:focus-visible { background: var(--accent-soft); }
    .sigil-key .glyph { grid-row: span 2; width: 1.2em; font: 700 1.3rem/1 var(--mono); text-align: center; }
    .sigil-key .nm { min-width: 0; overflow: hidden; text-overflow: ellipsis; font: .76rem/1.2 var(--mono); color: var(--ink-soft); }
    .sigil-key .plain { min-width: 0; font-size: .8rem; line-height: 1.25; }
    ${OPERATORS.map((op) => `body:has(#op-${op.name}:target) .sigil-key a[href="#op-${op.name}"]`).join(",\n    ")} { background: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent); }
    @media (max-width: 52rem) { .sigil-key ol { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
    @media (max-width: 30rem) { .sigil-key ol { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    /* On a phone the twelve cards are one row that snaps a card at a time (as the starters do); the key above is the way to any one of them. */
    @media (max-width: 40rem) {
      .sigils { display: flex; gap: .7rem; margin-right: -1rem; padding: 4px 1.2rem .5rem 0; overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x mandatory; scrollbar-width: none; }
      .sigils::-webkit-scrollbar { display: none; }
      .sigils li { flex: 0 0 min(86%, 21rem); scroll-snap-align: start; }
      .sigils li:hover, .sigils li:focus-within { transform: none; }
    }
    .sigils .in-file { grid-column: 2; font: .78rem/1.2 var(--mono); }
    .sigils .in-file a { display: inline-flex; align-items: center; gap: .3rem; min-height: 32px; text-decoration: none; }
    .sigils .in-file .count { color: var(--muted); font-variant-numeric: tabular-nums; }
    @media (pointer: coarse) { .sigils .in-file a { min-height: 44px; } }
    .edges-in { display: flex; flex-wrap: wrap; gap: 0 .6rem; padding-top: .35rem; font: .78rem/1.2 var(--mono); }
    .edges-in a { display: inline-flex; align-items: center; gap: .25rem; min-height: 32px; text-decoration: none; }
    .edges-in .n { color: var(--muted); font-variant-numeric: tabular-nums; }
    .braces { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 26rem), 1fr)); gap: .75rem; margin: 1.4rem 0 0; padding: 0; list-style: none; }
    .braces li { display: grid; grid-template-columns: 3.8rem minmax(0, 1fr); gap: .18rem .75rem; align-content: start; margin: 0; padding: .75rem .9rem .8rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); box-shadow: 0 1px 3px rgba(0, 0, 0, .03); transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease; }
    .braces li > :not(.pair) { grid-column: 2; min-width: 0; }
    .braces li p { margin: 0; }
    .braces li:hover, .braces li:focus-within { transform: translateY(-1.5px); border-color: var(--accent); box-shadow: 0 4px 14px -2px rgba(0, 0, 0, .05); }
    .braces li:active { transform: translateY(1px) scale(.995); box-shadow: 0 1px 2px rgba(0, 0, 0, .05); }
    .braces li:target { background: color-mix(in srgb, var(--accent) 8%, var(--surface)); border-color: var(--accent); }
    .braces .pair { grid-row: span 4; align-self: start; display: inline-flex; justify-content: space-between; align-items: center; width: 3.4rem; padding: .2rem .5rem; border-radius: 4px; background: color-mix(in srgb, currentColor 8%, var(--surface)); border: 1px solid color-mix(in srgb, currentColor 22%, var(--line)); font: 700 1.15rem/1.2 var(--mono); font-variant-ligatures: none; font-feature-settings: "calt" 0, "liga" 0; transition: transform .18s ease, border-color .18s ease; }
    .braces li:hover .pair, .braces li:focus-within .pair, .braces li:target .pair { transform: scale(1.05); border-color: currentColor; background: color-mix(in srgb, currentColor 14%, var(--surface)); }
    .braces .pair span { text-align: center; }
    .braces .brace-q { color: var(--muted); font: .76rem/1.3 var(--mono); }
    .braces .brace-reads { font-size: .9rem; line-height: 1.45; }
    .braces .brace-reads strong { font-weight: 700; color: var(--fg); margin-right: .3rem; }
    .braces .edges-in { grid-column: 2; padding-top: 0; }
    .compositions { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 16.5rem), 1fr)); gap: 0 1.6rem; margin: 1.2rem 0 0; padding: 0; list-style: none; }
    .compositions li { display: grid; gap: .15rem; align-content: start; margin: 0; padding: .7rem 0 .5rem; border-top: 1px solid var(--line); font-size: .88rem; line-height: 1.4; }
    .compositions .comp-head { display: flex; align-items: baseline; justify-content: space-between; gap: .4rem; }
    .compositions code { font: 600 .86rem/1.3 var(--mono); font-variant-ligatures: none; }
    .compositions .comp-kind { color: var(--muted); font: .76rem/1.2 var(--mono); }
    .compositions .comp-says { color: var(--ink-soft); }
    .join-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: .25rem 1.4rem; max-width: 48rem; margin: .9rem 0 1.1rem; padding: 0; list-style: none; }
    .join-list li { display: grid; grid-template-columns: 2.8rem minmax(0, 1fr); gap: .2rem .7rem; align-items: baseline; margin: 0; padding: .5rem 0; border-top: 1px solid var(--line); }
    .join-list code { font: 700 1.1rem/1.2 var(--mono); font-variant-ligatures: none; font-feature-settings: "calt" 0, "liga" 0; }
    .doors { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 16.5rem), 1fr)); gap: .8rem; margin: 1.4rem 0 0; }
    .door { display: grid; align-content: start; gap: .4rem; margin: 0; padding: 1.15rem 1.15rem 1.25rem; border: 0; border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
    .door h3 { margin: 0; font-size: 1.05rem; }
    .door h3 a { color: var(--fg); text-decoration: none; }
    .door h3 a::after { content: "→"; margin-inline-start: .28em; color: var(--accent); }
    .door h3 a:hover, .door h3 a:focus-visible { text-decoration: underline; }
    .door p { margin: 0; color: var(--ink-soft); font-size: .92rem; line-height: 1.48; }
    .door p:has(> code:first-child) { margin-top: .2rem; padding-top: .45rem; border-top: 1px solid var(--line); }
    .door code { overflow-wrap: anywhere; font-size: .82rem; }
    .door p > code:first-child { display: block; }
    #embed { grid-column: span 2; }
    #embed .expr-row { min-width: 0; }
    #embed .expr-row code { min-width: 0; overflow-x: auto; white-space: nowrap; }
    @media (max-width: 40rem) { #embed { grid-column: auto; } }
    .shell-line { max-width: 34rem; margin-inline: auto; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .6rem .8rem; padding: .65rem 1rem; border-color: color-mix(in srgb, var(--accent) 35%, var(--edge, var(--line))); background: color-mix(in srgb, var(--surface) 94%, transparent); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); box-shadow: 0 4px 20px -2px rgba(0, 0, 0, .14), 0 2px 6px -1px rgba(0, 0, 0, .06); }
    .shell-line .quiet-button { border: 1px solid color-mix(in srgb, var(--accent) 45%, var(--line)); background: color-mix(in srgb, var(--accent) 14%, var(--surface)); font-weight: 600; color: var(--accent); }
    .shell-line .quiet-button:hover { background: color-mix(in srgb, var(--accent) 24%, var(--surface)); }
    @media (display-mode: standalone) {
      body { -webkit-tap-highlight-color: transparent; }
      main { padding-top: max(1rem, env(safe-area-inset-top)); padding-bottom: max(2rem, env(safe-area-inset-bottom)); padding-left: max(0rem, env(safe-area-inset-left)); padding-right: max(0rem, env(safe-area-inset-right)); }
      .masthead { position: sticky; top: 0; z-index: 10; background: color-mix(in srgb, var(--bg) 92%, transparent); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); padding-top: max(.4rem, env(safe-area-inset-top)); border-bottom: 1px solid color-mix(in srgb, var(--line) 75%, transparent); }
      .masthead .brand { display: inline-flex; align-items: center; gap: .45rem; }
      .masthead .brand::before { content: "#>"; display: inline-flex; align-items: center; justify-content: center; width: 1.45rem; height: 1.45rem; border-radius: 4px; background: color-mix(in srgb, var(--accent) 15%, var(--surface)); border: 1px solid color-mix(in srgb, var(--accent) 40%, var(--line)); color: var(--accent); font: 700 .75rem/1 var(--mono); }
    }`;

/** The guide. With `parser` ({ value, from }, from a valid ?parser=), a banner leads and the page reads with that build. */
function renderGuide(parser = null, example = EXAMPLES[0], at = "", lens = null) {
  // The edge back from a mark's card to the file open above: how many times that file uses it. The page keeps it in step as the file changes.
  const used = new Map(readFile(example.script).marks.map((mark) => [mark.name, mark.count]));
  const inFile = (name) => `
      <p class="in-file" data-in-file="${escapeHtml(name)}"${used.has(name) ? "" : " hidden"}><a href="#try">in <span data-in-file-name>${escapeHtml(example.file)}</span> <span class="count">×<span data-in-file-count>${used.get(name) || 0}</span></span></a></p>`;
  const sigils = OPERATORS.map((op) => {
    const tok = SIGIL_TYPES.get(op.sigil) || "";
    const partnerOp = OPERATOR_BY_NAME.get(op.partner);
    const partnerHtml = partnerOp
      ? `<a class="op-partner" href="#op-${escapeHtml(partnerOp.name)}" title="Jump to dimensional symmetry partner">↔ ${escapeHtml(partnerOp.sigil)} ${escapeHtml(partnerOp.name)}</a>`
      : "";
    const formsHtml = op.forms?.length
      ? `\n      <ul class="op-forms" aria-label="Positions">${op.forms.map((f) => `<li><code>${escapeHtml(f.form)}</code> <span>${escapeHtml(f.role)}</span></li>`).join("")}</ul>`
      : "";
    return `<li id="op-${escapeHtml(op.name)}">
      <span class="sigil" data-t="${escapeHtml(tok)}" aria-hidden="true">${escapeHtml(op.sigil)}</span>
      <p class="name">${escapeHtml(op.name)} <code>${escapeHtml(op.sigil)}</code></p>
      <p class="op-meta"><span class="op-valence">${escapeHtml(op.valence)}</span><span>${escapeHtml(op.axis)}</span>${partnerHtml}</p>
      <p class="reads">${escapeHtml(op.reads)}</p>${formsHtml}
      <p class="op-line expr-row"><code class="spw-expr" data-spw-expr="${escapeHtml(op.line)}">${paintOneLine(op.line)}</code><button type="button" class="copy-expr" data-copy-line="${escapeHtml(op.line)}" aria-label="Copy ${escapeHtml(op.name)} example">Copy</button></p>
      <p class="op-actions"><button type="button" class="op-find" data-highlight-token="${escapeHtml(tok)}" aria-pressed="false">Find on page</button><a href="/build?script=${encodeURIComponent(op.line)}#build">Edit</a> · <a href="${escapeHtml(factshiftHref(op.line))}" target="_blank" rel="noopener">Canvas ↗</a></p>
      <p class="note">Runtime: ${escapeHtml(op.does)}</p>${EDGES_IN.ops.has(op.name) ? `
      <p class="edges-in">${panelLinks(EDGES_IN.ops.get(op.name))}</p>` : ""}${inFile(op.name)}
    </li>`;
  }).join("\n    ");
  // The key: the twelve on their own, each its glyph, name and plain word, and a way to its card.
  const keyMarks = OPERATORS.map((op) => `<li><a href="#op-${escapeHtml(op.name)}"><span class="glyph" data-t="${escapeHtml(SIGIL_TYPES.get(op.sigil) || "")}" aria-hidden="true">${escapeHtml(op.sigil)}</span><span class="nm">${escapeHtml(op.name)}</span><span class="plain">${escapeHtml(op.plain)}</span></a></li>`).join("\n      ");
  const braces = CONTAINERS.map((c) => {
    const btok = `b-${BRACE_TYPES.get(c.open) || ""}`;
    return `<li id="brace-${escapeHtml(c.name)}">
      <code class="pair" data-t="${escapeHtml(btok)}"><span>${escapeHtml(c.open)}</span><span>${escapeHtml(c.close)}</span></code>
      <p class="brace-reads"><strong>${escapeHtml(c.name)}</strong> <em>(${escapeHtml(c.axis)})</em> — <span class="brace-q">${escapeHtml(c.question)}</span></p>
      <p class="reads">${escapeHtml(c.reads)}</p>
      <p class="op-line expr-row"><code class="spw-expr" data-spw-expr="${escapeHtml(c.line)}">${paintOneLine(c.line)}</code><button type="button" class="copy-expr" data-copy-line="${escapeHtml(c.line)}" aria-label="Copy ${escapeHtml(c.name)} example">Copy</button></p>
      <p class="op-actions"><button type="button" class="op-find" data-highlight-token="${escapeHtml(btok)}" aria-pressed="false">Find on page</button><a href="/build?script=${encodeURIComponent(c.line)}#build">Edit</a> · <a href="${escapeHtml(factshiftHref(c.line))}" target="_blank" rel="noopener">Canvas ↗</a></p>${EDGES_IN.braces.has(c.name) ? `
      <span class="edges-in">${panelLinks(EDGES_IN.braces.get(c.name))}</span>` : ""}
    </li>`;
  }).join("\n    ");
  const compositions = COMPOSITIONS.map((comp) => `<li>
      <span class="comp-head"><code class="spw-expr" data-spw-expr="${escapeHtml(comp.glyph)}">${paintOneLine(comp.glyph)}</code><span class="comp-kind">${escapeHtml(comp.label)}</span></span>
      <span class="comp-says">${escapeHtml(comp.says)}</span>
    </li>`).join("\n    ");
  const interpretCatalog = [
    ...OPERATORS.map((op) => {
      const partnerOp = OPERATOR_BY_NAME.get(op.partner);
      return {
        token: SIGIL_TYPES.get(op.sigil) || "",
        id: `op-${op.name}`,
        sigil: op.sigil,
        name: op.name,
        cue: op.cue,
        meta: `${op.valence} · ${op.axis}`,
        forms: (op.forms || []).map((f) => `${f.form} (${f.role})`).join(" · "),
        reads: op.reads,
        line: op.line,
        partnerId: partnerOp ? `op-${partnerOp.name}` : "",
        partnerToken: partnerOp ? (SIGIL_TYPES.get(partnerOp.sigil) || "") : "",
        partnerLabel: partnerOp ? `${partnerOp.sigil} ${partnerOp.name}` : "",
      };
    }),
    ...CONTAINERS.map((c) => ({
      token: `b-${BRACE_TYPES.get(c.open) || ""}`,
      id: `brace-${c.name}`,
      sigil: `${c.open}${c.close}`,
      name: c.name,
      cue: c.cue,
      meta: `${c.axis} · objective open → subjective close`,
      forms: c.question,
      reads: c.reads,
      line: c.line,
      partnerId: "",
      partnerToken: "",
      partnerLabel: "",
    })),
  ];
  const heroExpr = `editor@cut{rough ~> fine ~> locked}(deadline)<reel>\n?["what broke the pacing?"]{ !probe{ "watch scene 3 muted" } }`;
  const setIds = INSTRUCTION_SETS.map((set) => set.id).join(" ");
  const scopeAttr = lens ? ` data-server-lens="true" ${lensHtmlAttrs(lens)}` : "";
  return questLayout({
    title: "spw.quest — a guide to the Spw language",
    description: ANSWER_GIST,
    canonical: "https://spw.quest/",
    head: `${QUEST_HEAD}\n  <link rel="alternate" type="text/plain" href="/llms.txt" title="What can be done here by address, and how to answer in Spw">
  <meta name="twitter:card" content="summary">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="spw.quest">
  <meta property="og:title" content="spw.quest — readings you can compare">
  <meta property="og:description" content="${escapeHtml(ANSWER_GIST)}">
  <meta property="og:url" content="https://spw.quest/">
  <meta property="og:image" content="${socialImage("https://spw.quest/icons/quest-512.png")}">
  <meta property="og:image:alt" content="The spw.quest mark">`,
    script: `document.documentElement.dataset.setupSets = ${JSON.stringify(setIds)};\ndocument.documentElement.dataset.panels = ${JSON.stringify(STEPS.map((step) => step.id).join(" "))};\n(${forwardOldHash.toString()})();\n(${acornAddress.toString()})();\n(${pictureAddress.toString()})();\n(${toolActions.toString()})((${selectionKit.toString()})(), ${JSON.stringify(PINNED_RELEASE)});\n(${interactiveInterpretations.toString()})(${JSON.stringify(interpretCatalog).replace(/</g, "\\u003c")});\n(${releaseNotice.toString()})(${JSON.stringify(PINNED_RELEASE)}, ${newestPublished.toString()});\n(${clientLensInit.toString()})(${JSON.stringify(clientLensPayload())});`,
    themeCss: `${FILE_CSS}
    ${GUIDE_CSS}
    ${ACORN_CSS}
    ${PICTURES_CSS}
    ${WALK_CSS}
    ${ANSWER_BRIEF_CSS}
    ${lensCss()}${parser ? `\n    ${SWITCH_CSS}` : ""}`,
    body: `${masthead("/")}
<div class="lens-scope"${scopeAttr}>
${parser ? `${switchBanner(parser.value, parser.from)}\n` : ""}<section class="opening" aria-labelledby="title">
  <h1 id="title">A notation for readings you can compare.</h1>
  <p class="lede">A mark says how you stand toward a word. Put one on the acorn.</p>
  ${acornStage(escapeHtml, {
    editHref: (line) => `/build?script=${encodeURIComponent(line)}#build`,
    canvasHref: (line) => factshiftScriptHref(line),
  })}
</section>
${pictureStage(escapeHtml, {
  editHref: (line) => `/build?script=${encodeURIComponent(line)}#build`,
  canvasHref: (line) => factshiftScriptHref(line),
})}
<section class="whole-line" aria-label="A whole line">
  <div class="title-spw-wrap">
    <pre class="title-spw" data-spw-expr="${escapeHtml(heroExpr)}" aria-label="Two Spw lines showing prefix force, perspective, path, and containment"><code><span data-t="perspective">editor@</span>cut<span data-t="b-direction">{</span>rough <span data-t="stream">~&gt;</span> fine <span data-t="stream">~&gt;</span> locked<span data-t="b-direction">}</span><span data-t="b-scene">(</span>deadline<span data-t="b-scene">)</span><span data-t="b-concept">&lt;</span>reel<span data-t="b-concept">&gt;</span>
<span data-t="wonder">?</span><span data-t="b-mode">[</span>"what broke the pacing?"<span data-t="b-mode">]</span><span data-t="b-direction">{</span> <span data-t="action">!</span>probe<span data-t="b-direction">{</span> "watch scene 3 muted" <span data-t="b-direction">}</span> <span data-t="b-direction">}</span></code></pre>
    <button type="button" class="copy-expr" data-copy-line="${escapeHtml(heroExpr)}" aria-label="Copy opening Spw example">Copy</button>
  </div>
  <p>A container bounds what belongs inside — in any order, nested, or alone. Click any colored mark or brace to trace it across the page, or project lines onto a spatial canvas at <a href="https://factshift.center" target="_blank" rel="noopener">factshift.center</a>.</p>
  <div class="doors" aria-label="Choose your path into Spw">
    <article class="door"><h3><a href="/learn">New to Spw</a></h3><p>Seven one-line storyboard panels starting from plain prose — no jargon required.</p></article>
    <article class="door"><h3><a href="/build">Engineer or editor</a></h3><p>Take a line apart, compare <a href="/forms/">forms side by side</a>, or mount <a href="/install#repository">.spw/_workbench</a>.</p></article>
    <article class="door"><h3><a href="/llms.txt">How to answer in Spw</a></h3><p>For language models and agents: the plain-text grammar, worked answers, <a href="/llms-full.txt">full corpus</a>, and <a href="/init">repo setup</a>.</p></article>
  </div>
  ${answerBrief({ open: false })}
  <nav class="quest-path" aria-label="On this page">
    <ol>
      <li><a href="#start"><span class="step">1</span> Start from a line</a></li>
      <li><a href="#try"><span class="step">2</span> Open a file</a></li>
      <li><a href="#operators"><span class="step">3</span> Learn the marks</a></li>
      <li><a href="#ways"><span class="step">4</span> Take it home</a></li>
    </ol>
  </nav>
</section>
${lensBarHtml(lens)}
${startersSection(escapeHtml, {
  editHref: (line) => `/build?script=${encodeURIComponent(line)}#build`,
  exampleHref: (id) => `/?example=${encodeURIComponent(id)}#try`,
  canvasHref: (line) => factshiftScriptHref(line),
  tabOf: (id) => (EXAMPLES.find((item) => item.id === id) || { tab: id }).tab,
  paintLine: paintOneLine,
  sayLine: (line) => spokenLine(line).text,
})}
${walkSection()}
${fileWorkspace(example, at)}

<section id="operators" class="band" aria-labelledby="operators-title">
  <h2 id="operators-title">Marks and braces${selfLink("operators", "operators-title")}</h2>
  <p>Twelve marks, each on its own card with its spatial axis, elemental valence, partner, and a live specimen line you can copy, edit, or open on <code>factshift.center</code>. Click <strong>Find on page</strong> on any card (or click any colored mark inside an expression) to trace where it appears.</p>
  <nav class="sigil-key" aria-label="The twelve marks">
    <ol>
      ${keyMarks}
    </ol>
  </nav>
  <ul class="sigils">
    ${sigils}
  </ul>
  <ul class="braces" id="braces" aria-label="Brace pairs">
    ${braces}
  </ul>
  <h3 id="together-title">Marks together</h3>
  <ul class="compositions" aria-labelledby="together-title">
    ${compositions}
  </ul>
  <p class="note"><a href="/forms/">Forms, side by side</a>: compare every mark, brace, join, and composition against its neighbors.</p>
</section>
</div>
<aside class="interpret-dock" data-interpret-dock role="region" aria-label="Selected Spw mark" hidden>
  <div class="interpret-dock-head">
    <span class="interpret-dock-sigil" data-dock-sigil></span>
    <strong data-dock-name></strong>
    <span class="interpret-dock-meta" data-dock-meta></span>
    <button type="button" class="copy-expr interpret-dock-close" data-dock-close aria-label="Clear highlight">×</button>
  </div>
  <p class="interpret-dock-reads" data-dock-reads></p>
  <p class="interpret-dock-forms" data-dock-forms hidden></p>
  <div class="interpret-dock-actions">
    <button type="button" data-dock-prev aria-label="Previous match" title="Previous match ([)">↑ Prev</button>
    <button type="button" data-dock-next aria-label="Next match" title="Next match (])">↓ Next</button>
    <span class="interpret-dock-count" data-dock-count></span>
    <button type="button" data-dock-copy>Copy line</button>
    <a data-dock-def href="#operators">Definition</a>
    <a data-dock-partner href="#operators" title="Switch to symmetry partner (p)" hidden></a>
    <a data-dock-canvas href="https://factshift.center" target="_blank" rel="noopener" hidden>Canvas ↗</a>
    <span class="interpret-dock-keys" aria-hidden="true">[ ] cycle · Esc</span>
  </div>
</aside>

<section id="ways" class="band" aria-labelledby="ways-title">
  <h2 id="ways-title">Tools${selfLink("ways", "ways-title")}</h2>
  <div class="doors">
    <article class="door"><h3><a href="/forms/">Forms, side by side</a></h3><p>Compare lines that differ in one slot.</p></article>
    <article class="door"><h3><a href="/build">Take one line apart</a></h3><p>Edit one slot. The reading updates.</p><p><code>${escapeHtml(assemble(BUILD_DEFAULTS))}</code></p></article>
    <article class="door"><h3><a href="/learn">Learn it a mark at a time</a></h3><p>Seven panels. Each panel is one line.</p></article>
    <article class="door"><h3><a href="https://factshift.center" target="_blank" rel="noopener">Canvas on factshift.center</a></h3><p>Spatial canvas: lay any Spw line or script out as movable connected nodes.</p></article>
    <article class="door"><h3><a href="/install#phone">Keep it on your phone</a></h3><p>Install the guide. It opens in its own window.</p></article>
    <article class="door"><h3><a href="/install#repository">Keep it in a repository</a></h3><p>Parser, CLI, and editor tooling at <code>.spw/_workbench</code>.</p></article>
    <article class="door" id="embed"><h3><a href="/embed#line=garden%5Bcare%5D%7Bseed%2C%20water%2C%20sun%7D%3Cspring%3E">Put a line on your page</a></h3><p>One line, painted, with a way to take it apart and a way to see it move. Any page can frame it; the line rides in the address after #.</p><p class="expr-row"><code>&lt;iframe src=&quot;https://spw.quest/embed#line=garden%5Bcare%5D%7Bseed%2C%20water%2C%20sun%7D%3Cspring%3E&quot; title=&quot;A line of Spw&quot; width=&quot;100%&quot; height=&quot;170&quot; style=&quot;border:0&quot; loading=&quot;lazy&quot;&gt;&lt;/iframe&gt;</code><button type="button" class="copy-expr" data-copy-line="&lt;iframe src=&quot;https://spw.quest/embed#line=garden%5Bcare%5D%7Bseed%2C%20water%2C%20sun%7D%3Cspring%3E&quot; title=&quot;A line of Spw&quot; width=&quot;100%&quot; height=&quot;170&quot; style=&quot;border:0&quot; loading=&quot;lazy&quot;&gt;&lt;/iframe&gt;" aria-label="Copy the embed snippet">Copy</button></p></article>
    <article class="door"><h3><a href="/parser/">Read it on your own page</a></h3><p>Dated parser builds. Each build has an integrity hash.</p></article>
  </div>
</section>

<details id="origin" class="band origin" open aria-labelledby="origin-title">
  <summary><h2 id="origin-title">About${selfLink("origin", "origin-title")}</h2></summary>
  <p>Spw started while I was exploring <a href="https://github.com/spwashi/factshift">factshift</a>, before it became factshift.com and then <a href="https://factshift.center">factshift.center</a>.</p>
  <p>It was first meant as a tagging system for pivoting across higher dimensions. Then I learned more about cognition and epistemology. Now Spw is a language for navigating the metamaterial properties of linguistics.</p>
  <p>In practice, a mark says what a word is doing and a brace says which slot it fills. Hold two readings on the <a href="/specimens">shelf</a> and name the slot where they part, or change one slot in the <a href="/build">editor</a>. Joins stay distinct, so a comparison can say which relation moved.</p>
  <ul class="join-list" aria-label="Joins">
    <li><code data-t="ground">.</code> <span>A dot makes one name.</span></li>
    <li><code>,</code> <span>A comma holds a company.</span></li>
    <li><code>;</code> <span>A semicolon keeps an order.</span></li>
    <li><code data-t="stream">~&gt;</code> <span>A path.</span></li>
  </ul>
  <p>The fuller statement is <a href="https://spwashi.com/spw/voice/#expressiveness-goals">what Spw should let you say</a>.</p>
</details>
<p class="note" data-release-notice hidden>Release <code data-release-name></code> is published. This page keeps <code>reader.min.js</code> of ${PINNED_RELEASE}. <a href="/">Read the guide with the published release</a>; that loads the release's full build and does not change what this page keeps.</p>
<p class="also"><a href="/init">Recipe for agents</a> · <a href="/quest.json">quest.json</a> · <a href="${QUEST.repository}">Source</a> · <a href="https://autonomous.feedback/spw.quest?at=/">What was hard to follow</a></p>
${liveFileScript(SHELF, parser ? switchLoader(parser.from) : undefined, { note: true, modulePath: PINNED_READER, shelfInPage: true })}
${displayScript()}`,
  });
}

/** The file area: a tab per example, the file as an editor with the line in hand under it, and what a tool reads from it. `at` names the line to land on. */
function fileWorkspace(example, at = "") {
  const variation = SHELF.find(item => item.id === example.id)?.variation;
  const reading = readFile(example.script);
  // The files open together: a path from one to another is a way between them.
  const shelf = { self: example.file, docs: SHELF };
  const display = displayMenu();
  const link = (item) => `<a href="/?example=${escapeHtml(item.id)}#try" data-example="${escapeHtml(item.id)}"${item === example ? ' aria-current="page"' : ""}><span class="tab">${escapeHtml(item.tab)}</span><span class="file">${escapeHtml(item.file)}</span></a>`;
  // Each group of examples has its own row.
  const tabs = EXAMPLE_GROUPS.map((group) => `<div class="examples-row" role="group" aria-label="${escapeHtml(group)}"><span class="examples-group" aria-hidden="true">${escapeHtml(group)}</span><div class="examples-files">${EXAMPLES.filter((item) => item.group === group).map(link).join("")}</div></div>`).join("\n    ");
  const themeAttr = reading.theme ? ` data-theme="${escapeHtml(reading.theme)}"` : "";
  return `<section id="try" class="try" aria-labelledby="try-title">
  <h2 id="try-title" class="eyebrow">Try an example</h2>
  <p class="examples-lede">Change a line and watch the reading. Your edits stay in this browser as a note.</p>
  <div class="example-steps" data-example-steps hidden>
    <button type="button" class="quiet-button" data-previous>Previous</button>
    <span data-example-position aria-live="polite"></span>
    <button type="button" class="quiet-button" data-next>Next</button>
  </div>
  <details class="example-picker" data-example-picker>
  <summary>Browse ${EXAMPLES.length} files</summary>
  <div class="examples-search" data-example-search>
    <label class="sr-only" for="example-filter">Filter example files</label>
    <input id="example-filter" type="search" placeholder="Filter ${EXAMPLES.length} files by name, topic, or sigil (e.g. ?, @, stokes, handoff)…" autocomplete="off" spellcheck="false" data-example-filter>
    <button type="button" class="quiet-button" data-example-filter-clear hidden>Clear</button>
    <span class="examples-count" data-example-count aria-live="polite">${EXAMPLES.length} files</span>
  </div>
  <nav class="examples" aria-label="Files">
    ${tabs}
  </nav>
  </details>
  <div class="workspace">
    ${shelfBlock(SHELF)}
    <form class="file" data-file${themeAttr} method="post" action="/build#build">
      <div class="file-head">
        <p class="file-name"><code data-file-name>${escapeHtml(example.file)}</code></p>
        <div class="file-actions">
          ${display.toggle}
          <button type="button" data-tool="reset" hidden>Reset</button>
          <button type="button" data-tool="copy">Copy</button>
          <button type="submit" name="tool" value="download" formaction="/script.spw" data-tool="download">Download</button>
          <a class="file-canvas" href="${escapeHtml(factshiftScriptHref(snippetCanvasSource(example, example.script)))}" data-tool="factshift" title="Open on factshift.center" target="_blank" rel="noopener">${example.canvasSnippet ? "Canvas snippet ↗" : "Canvas ↗"}</a>
          <a class="file-site" href="https://spwashi.com/tools/spw-parser/?spw_source=${encodeURIComponent(example.script)}#literal-parser" data-tool="site" title="Read this file in spwashi.com's parser" target="_blank" rel="noopener">Parser ↗</a>
        </div>
      </div>
      ${display.panel}
      <p class="note-choice" data-note-choice-line hidden><span>A note on this device differs from this template.</span> <span class="note-choice-actions"><button type="button" class="quiet-button" data-note-keep>Keep this note</button> <button type="button" class="quiet-button" data-note-use>Use this template</button></span></p>
      <p class="note-state" data-note-state role="status" hidden></p>
      <noscript><p class="note-state">Scripts are off, so this field is a template. A note kept in this browser is not shown. Nothing is sent unless you use Download or Open in the editor.</p></noscript>
      <p class="says" data-file-says>${escapeHtml(example.says)}</p>
      <p class="says" data-file-asks${example.asks ? "" : " hidden"}>${escapeHtml(example.asks || "")}</p>
      <input type="hidden" name="filename" value="${escapeHtml(example.file)}">
      <div class="example-task" data-example-task>
        <p class="try-this" id="file-try"><span class="label">Try</span> <span data-file-try>${escapeHtml(example.try)}</span></p>
        <a data-variation${variation ? ` href="${escapeHtml(variation)}"` : " hidden"}>See the sample edit in Build →</a>
      </div>
      ${editorField({ id: "script", value: example.script, label: "The file", describedBy: "file-try" })}
      ${handBar(example.script, { line: landingLine(example.script, at) })}
      <div class="file-foot">
        <button type="submit" name="tool" value="read" data-tool="read" class="quiet-button">Open in the editor →</button>
      </div>
    </form>
    ${noteBootScript(SHELF_FROM_PAGE, FILE_LIMIT)}
    <aside class="reading-card" aria-labelledby="reading-title">
      <h2 id="reading-title">What a tool reads</h2>
      <div id="reading">${outlineFile(reading, shelf)}</div>
    </aside>
  </div>
</section>`;
}

/**
 * On /learn with scripts on: the word of the line last held in an editor here
 * (the hand keeps it in this browser) is offered in the field, and named with
 * the file it came from. The field works without it; nothing is carried until
 * the reader sends it.
 */
function offerHeldWord(carried) {
  const field = document.querySelector("[data-carry-word]");
  const said = document.querySelector("[data-carry-said]");
  if (!field || !said) return;
  let held = null;
  try {
    held = JSON.parse(localStorage.getItem("spw.quest.hand/1") || "null");
  } catch {
    // Nothing kept, nothing to offer.
  }
  const word = held && /^[a-z][a-z0-9_]{0,23}$/.test(held.word || "") ? held.word : "";
  if (!word || word === carried) return;
  if (!field.value) field.value = word;
  said.textContent = `${word} is the word of the line you last held${held.file ? `, in ${held.file}` : ""}. Carry it to read these panels with it.`;
}

/**
 * /learn is a file (carry-rooms.mjs), so a word in its address is carried here:
 * every panel's line is written with it and read again. A page the worker drew
 * with the word already in it is left alone.
 */
function carryAddressWord(questWord) {
  const word = (new URLSearchParams(location.search).get("word") || "").trim().toLowerCase();
  const field = document.querySelector("[data-carry-word]");
  if (!field || !/^[a-z][a-z0-9_]{0,23}$/.test(word) || word === questWord || field.defaultValue === word) return;
  // In an address the mark before the word may be %3F, so an escape counts as an edge.
  const swap = (text) => text.replace(new RegExp(`(^|[^A-Za-z_]|%[0-9A-F]{2})${questWord}(?![A-Za-z0-9_])`, "g"), `$1${word}`);
  field.value = word;
  for (const link of document.querySelectorAll(".quest a[href]")) link.setAttribute("href", swap(link.getAttribute("href")));
  for (const link of document.querySelectorAll(".quest a[data-then], .quest .try")) {
    const walk = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) walk.currentNode.data = swap(walk.currentNode.data);
  }
  for (const form of document.querySelectorAll("form.line")) {
    form.elements.line.value = swap(form.elements.line.value);
    form.elements.line.dispatchEvent(new Event("input"));
  }
  const back = document.createElement("a");
  back.href = "/learn";
  back.textContent = `Back to ${questWord}`;
  document.querySelector("[data-carry-said]")?.replaceChildren(`The panels read with ${word}. `, back);
}

/** The seven panels from the workbench's quest, walked as a path; each line is read as it changes. `word` is a word of the reader's, carried through the panels where the quest says door. */
function renderLearn(word = "") {
  const steps = STEPS.map((step, index) => `<li>${stepSurface(withWord(step, word), { index, word })}</li>`).join("\n  ");
  return questLayout({
    title: "spw.quest — learn Spw a mark at a time",
    description: "Seven panels, one line each, from plain words to a question that carries its own probe.",
    canonical: "https://spw.quest/learn",
    head: QUEST_HEAD,
    themeCss: `${PANEL_CSS}
    ${PATH_CSS}
    .opening { margin: 0 0 1.2rem; }
    .opening h1 { margin: 0; }
    .opening .lede { margin: 0; color: var(--ink-soft); }
    html:not(.js) .carry { display: none; }
    .learn .opening { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr)); gap: 0 2.5rem; align-items: end; }
    .learn .opening h1 { grid-column: 1 / -1; }
    .learn .opening .lede { align-self: start; margin-top: .9rem; }
    /* A page of panels: two to a tier, each tier ending on one line, and the last one the width of the page. */
    .quest { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 27rem), 1fr)); gap: 1.4rem; }
    .quest > li { display: grid; margin: 0; }
    /* A shorter panel gives the spare height to its picture. */
    .quest .step { align-content: stretch; grid-template-rows: 1fr; grid-auto-rows: auto; }
    .quest form.line { display: grid; grid-template-rows: 1fr auto; }
    @media (min-width: 58rem) { .quest > li:last-child { grid-column: 1 / -1; } }`,
    body: `${masthead("/learn")}
<div class="learn">
<section class="opening" aria-labelledby="learn-title">
  <h1 id="learn-title">Learn it a mark at a time</h1>
  <p class="lede">Seven panels, one line each. Change a line and it is read again.</p>
  <form class="carry" method="get" action="/learn">
    <label for="carry-word">A word of yours, through every panel</label>
    <div class="carry-row"><input id="carry-word" name="word" type="text" value="${escapeHtml(word)}" maxlength="24" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${QUEST_WORD}" aria-describedby="carry-said" data-carry-word><button type="submit">Carry it</button></div>
    <p class="note" id="carry-said" data-carry-said>${word ? `The panels read with <code>${escapeHtml(word)}</code> where the quest says <code>${QUEST_WORD}</code>. <a href="/learn">Back to ${QUEST_WORD}</a>` : `The panels follow one word, <code>${QUEST_WORD}</code>. Give them one of yours and each line is written with it.`}</p>
  </form>
</section>
${pathNav()}
<ol class="quest" role="list" aria-label="Seven panels">
  ${steps}
</ol>
<p class="also"><a href="/">Back to the guide</a> · <a href="/build">Take one line apart</a> · <a href="/specimens">Specimens</a> · <a href="/constructs">Constructs</a> · <a href="/pivot">Pivot a line</a> · <a href="/install">Install the workbench</a></p>
</div>
${liveScript()}
<script>(${offerHeldWord.toString()})(new URLSearchParams(location.search).get("word") || "");</script>
<script type="module">(${carryAddressWord.toString()})(${JSON.stringify(QUEST_WORD)});</script>
${displayScript()}`,
  });
}

function renderBuild(slots, script = assemble(slots), filename = `${slots.word || "line"}.spw`, focus = {}, lens = null) {
  const scopeAttr = lens ? ` data-server-lens="true" ${lensHtmlAttrs(lens)}` : "";
  return questLayout({
    title: "spw.quest — take one line apart",
    description: "Start from a song, a picture brief or a scene: edit the file, see what a tool reads from it, and take any line apart, each slot offering the words the rest of the file already uses.",
    canonical: "https://spw.quest/build",
    head: QUEST_HEAD,
    script: `const selection = (${selectionKit.toString()})();\n(${readSpw64.toString()})(selection);\n(${toolActions.toString()})(selection, ${JSON.stringify(SPW_PARSER_BUILD.release || SPW_PARSER_BUILD.commit)});\n(${clientLensInit.toString()})(${JSON.stringify(clientLensPayload())});`,
    themeCss: `${FILE_CSS}
    ${BUILD_CSS}
    ${lensCss()}
    .opening { margin: 0 0 1.2rem; }
    .opening h1 { margin: 0 0 .5rem; font-size: clamp(1.8rem, 5vw, 2.4rem); }
    .opening .lede { max-width: 42rem; margin: 0; color: var(--ink-soft); }`,
    body: `${masthead("/build")}
<div class="lens-scope"${scopeAttr}>
<section class="opening" aria-labelledby="build-title">
  <h1 id="build-title">Take one line apart</h1>
  <p class="lede">Start from a song, a picture or a scene. Edit the file and the reading follows; any line can be taken apart, and each slot offers the words the rest of the file already uses. <a href="/forms/">Forms, side by side</a> shows what each change does.</p>
</section>
${lensBarHtml(lens)}
<section id="build" aria-labelledby="build-title">
  ${buildSurface(slots, script, filename, focus)}
</section>
</div>
<p class="also"><a href="/">Back to the guide</a> · <a href="/learn">Learn it a mark at a time</a> · <a href="/specimens">Specimens</a> · <a href="/constructs">Constructs</a> · <a href="/pivot">Pivot a line</a> · <a href="/install">Install the workbench</a></p>
${liveFileScript()}
${displayScript()}`,
  });
}

/** The shelf of specimens, a search by slot, and two lines side by side; all of it in the address, all of it with scripts off. */
function renderSpecimens(state) {
  return questLayout({
    title: "spw.quest — specimens",
    description: "Lines of Spw from spwashi.com, read with scripts off: find them by slot, and hold two side by side.",
    canonical: "https://spw.quest/specimens",
    head: QUEST_HEAD,
    themeCss: `${SPECIMENS_CSS}`,
    body: `${masthead("/specimens")}
${specimensBody(state)}
<p class="also"><a href="/">Back to the guide</a> · <a href="/constructs">Constructs</a> · <a href="/pivot">Pivot a line</a> · <a href="/build">Take one line apart</a> · <a href="/learn">Learn it a mark at a time</a></p>`,
  });
}

function renderRead(step, line, { cut = false, word = "" } = {}) {
  const index = STEPS.indexOf(step);
  const next = STEPS[index + 1];
  const wordQuery = word ? `&word=${encodeURIComponent(word)}` : "";
  const learnBack = `/learn${word ? `?word=${encodeURIComponent(word)}` : ""}#${escapeHtml(step.id)}`;
  const onward = next
    ? `<a class="chip" href="/read?step=${escapeHtml(next.id)}${wordQuery}">Next: ${escapeHtml(next.id)}</a>`
    : `<a class="chip" href="/install">Install the workbench</a>`;
  return questLayout({
    title: `spw.quest — ${step.id}, panel ${index + 1} of ${STEPS.length}`,
    description: step.reads,
    canonical: `https://spw.quest/learn#${step.id}`,
    head: QUEST_HEAD,
    themeCss: `${PANEL_CSS}
    ${PATH_CSS}
    main > :not(.masthead) { max-width: 46rem; }
    .path { margin: .4rem 0 1.1rem; }
    .step-nav { display: flex; flex-wrap: wrap; gap: .5rem; margin: 1.2rem 0 0; }
    .step-nav .chip { margin: 0; }`,
    body: `${masthead("/learn")}
<p class="kicker">Panel ${index + 1} of ${STEPS.length}</p>
${pathNav(index, word)}
${stepSurface(step, { index, line, heading: "h1", word })}
${cut ? `<p class="note">Only the first ${LINE_LIMIT} characters were read.</p>` : ""}
<nav class="step-nav" aria-label="Panels">
  <a class="chip" href="${learnBack}">Back to the panel</a>
  ${onward}
</nav>`,
  });
}

function renderNoStep(asked) {
  const list = STEPS.map((step, index) => `<li><a href="/read?step=${escapeHtml(step.id)}">${index + 1}. ${escapeHtml(step.id)}</a></li>`).join("\n  ");
  return questLayout({
    title: "spw.quest — no such panel",
    description: "The panels spw.quest can read a line for.",
    canonical: "https://spw.quest/",
    head: QUEST_HEAD,
    themeCss: "",
    body: `${masthead("/learn")}
<h1>No panel named ${asked ? `“${escapeHtml(asked)}”` : "in this link"}.</h1>
<p>These are the panels:</p>
<ol>
  ${list}
</ol>`,
  });
}

function handleRead(url) {
  const asked = url.searchParams.get("step") || "";
  const step = STEPS.find((s) => s.id === asked);
  if (!step) return page(renderNoStep(asked), { status: 404 });
  const word = carriedWord(url.searchParams.get("word"));
  const fallback = withWord(step, word).try;
  const given = url.searchParams.has("line") ? url.searchParams.get("line") : fallback;
  return page(renderRead(step, given.slice(0, LINE_LIMIT), { cut: given.length > LINE_LIMIT, word }), { cache: "public, max-age=300" });
}

function scriptFile(body, filename) {
  const text = body && !body.endsWith("\n") ? `${body}\n` : body;
  return new Response(text, {
    headers: {
      ...BASE_SECURITY,
      "Content-Type": "text/plain; charset=UTF-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

async function handleTool(request, url) {
  let form;
  try {
    form = await request.formData();
  } catch {
    return new Response("Bad request", { status: 400, headers: BASE_SECURITY });
  }
  const script = String(form.get("script") ?? "").slice(0, MAX_SCRIPT);
  const filename = safeName(form.get("filename") || "line.spw");
  if (url.pathname === "/script.spw" || form.get("tool") === "download") return scriptFile(script, filename);
  const formatted = form.get("tool") === "format" ? formatScript(script) : script;
  // `at` is the line in hand (1-based, the hand's field): Read takes that line apart when the page can, the first otherwise.
  const at = Number.parseInt(String(form.get("at") ?? ""), 10);
  const asked = Number.isInteger(at) ? focusLines(script).indexOf(at - 1) : -1;
  const nth = asked >= 0 && focusSlots(formatted, asked) ? asked : 0;
  const slots = focusSlots(formatted, nth) || { ...BUILD_DEFAULTS };
  return page(renderBuild(slots, formatted, filename, { base: slots, nth }), { cache: "no-store" }, LIVE_CSP);
}

async function handleQuest(request, url) {
  if (request.method === "POST" && (url.pathname === "/build" || url.pathname === "/script.spw")) return handleTool(request, url);
  if (!["GET", "HEAD"].includes(request.method)) {
    return new Response("Method not allowed", { status: 405, headers: { ...BASE_SECURITY, Allow: "GET, HEAD" } });
  }
  let response;
  const lens = resolveLens({ params: url.searchParams, referer: request.headers.get("Referer") || "" });
  if (url.pathname === "/git.txt") {
    response = new Response(GIT_GUIDE, { headers: { ...BASE_SECURITY,
      "Content-Type": "text/plain; charset=UTF-8", "Cache-Control": "public, max-age=300" } });
  } else if (url.pathname === "/git.md") {
    response = new Response(GIT_MARKDOWN, { headers: { ...BASE_SECURITY,
      "Content-Type": "text/markdown; charset=UTF-8", "Cache-Control": "public, max-age=300" } });
  } else if (url.pathname === "/llms.txt") {
    response = new Response(ADDRESS_INDEX, { headers: { ...BASE_SECURITY,
      "Content-Type": "text/plain; charset=UTF-8", "Cache-Control": "public, max-age=300" } });
  } else if (url.pathname === "/llms-full.txt") {
    response = new Response(FULL_INDEX, { headers: { ...BASE_SECURITY,
      "Content-Type": "text/plain; charset=UTF-8", "Cache-Control": "public, max-age=300" } });
  } else if (url.pathname === "/" && wantsText(request)) {
    // A reader handed this address is most likely asked to answer in Spw; the index leads to the recipe.
    response = new Response(ADDRESS_INDEX, { headers: { ...BASE_SECURITY,
      "Content-Type": "text/plain; charset=UTF-8", "Cache-Control": "public, max-age=300" } });
  } else if (["/init", "/init.md"].includes(url.pathname)) {
    response = new Response(QUEST_TEXT, { headers: { ...BASE_SECURITY,
      "Content-Type": "text/plain; charset=UTF-8", "Cache-Control": "public, max-age=300" } });
  } else if (url.pathname === "/quest.json" || (url.pathname === "/" && wantsJson(request))) {
    response = jsonResponse({ version: VERSION, schema: "quest.v2", ...QUEST, prompts: QUEST_PROMPTS }, "public, max-age=300");
  } else if (url.pathname === "/prompts.json") {
    response = jsonResponse({ version: VERSION, schema: "prompts.v1", prompts: QUEST_PROMPTS }, "public, max-age=300");
  } else if (url.pathname === "/specimens.json") {
    // The shelf in one file, so a crawler reads the corpus in one request instead of walking its views (src/crawl.js).
    const specimens = SPECIMENS.map(({ id, source, name, file, group, line, note }) => ({ id, source, name, file, group, line, note }));
    response = jsonResponse({ version: VERSION, schema: "specimens.v1", count: specimens.length, specimens }, "public, max-age=300");
  } else if (url.pathname === "/install") {
    // A phone link lands here first, so /install registers the shell too (worker-src 'self' only).
    response = page(renderInstall(), { shell: true });
  } else if (url.pathname === "/offline") {
    response = page(renderOffline());
  } else if (url.pathname === "/") {
    // ?parser= tries another build in the page; an invalid value is ignored, and the page is the default.
    // ?example= opens one of the files; an unknown one opens the first (or lens signature file).
    const value = parserSwitch(url.searchParams);
    const lensDefault = lens && !url.searchParams.has("example") ? exampleById(lens.lens.examples[0]) : null;
    const example = exampleById(url.searchParams.get("example")) || lensDefault || EXAMPLES[0];
    // ?at= names a line of that file (a #>frame, a ^"block", a field): the hand lands on it.
    response = page(renderGuide(value && { value, from: switchModulePath(value) }, example, String(url.searchParams.get("at") || "").slice(0, 80), lens), {}, LIVE_CSP);
  } else if (url.pathname === "/learn") {
    // ?word= carries one word of the reader's through the panels; anything but a plain name is ignored.
    response = page(renderLearn(carriedWord(url.searchParams.get("word"))), {}, LIVE_CSP);
  } else if (url.pathname === "/build") {
    // Learn submits its text as "line". In Build that key normally selects a line number.
    const params = url.searchParams;
    const lesson = params.has("step") && params.has("line") && !params.has("script");
    const asked = buildFrom(lesson ? new URLSearchParams({ script: params.get("line") }) : params);
    response = page(renderBuild(asked.slots, asked.script, asked.filename, asked, lens), { cache: "public, max-age=300" }, LIVE_CSP);
  } else if (url.pathname === "/script.spw") {
    const asked = buildFrom(url.searchParams);
    response = scriptFile(asked.script, asked.filename);
  } else if (url.pathname === "/read") {
    response = handleRead(url);
  } else if (url.pathname === "/specimens") {
    response = page(renderSpecimens(specimenState(url.searchParams)), { cache: "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" });
  } else if (url.pathname === "/constructs") {
    response = page(renderConstructs(), { cache: "public, max-age=300" });
  } else if (url.pathname === "/pivot") {
    response = page(renderPivot(pivotState(url.searchParams), lens), { cache: "public, max-age=300" }, SCRIPT_CSP);
  } else if (url.pathname === "/pivot.txt" || url.pathname === "/specimens.txt") {
    // The two rooms that compute from the shelf, as text for an assistant fetching for someone. The rooms
    // themselves are files that open the same page for every query; these addresses read theirs.
    const text = url.pathname === "/pivot.txt" ? pivotText(pivotState(url.searchParams)) : specimensText(specimenState(url.searchParams));
    response = new Response(text, { headers: { ...BASE_SECURITY, "Content-Type": "text/plain; charset=UTF-8", "Cache-Control": "public, max-age=300, s-maxage=3600" } });
  } else if (EXAMPLE_FILE.test(url.pathname)) {
    // An example file whole, as carry-answers writes it into assets/files/; this answers when that file is missing.
    const example = exampleById(EXAMPLE_FILE.exec(url.pathname)[1]);
    response = example
      ? new Response(example.script, { headers: { ...BASE_SECURITY, ...EXAMPLE_FILE_HEADERS } })
      : new Response(notFoundText(url.pathname), { status: 404, headers: { ...BASE_SECURITY, "Content-Type": "text/plain; charset=UTF-8" } });
  } else if (url.pathname === "/physics") {
    // A line at rest: the worker reads it and draws it still; the page's hand reads with /parser.js.
    response = page(renderPhysics(physicsState(url.searchParams)), { cache: "public, max-age=300" }, LIVE_CSP);
  } else if (url.pathname === "/embed") {
    // The card another page frames (embed.js): the only page a frame may hold. Carried as a file (carry-rooms.mjs).
    response = embedResponse();
  } else if (url.pathname === "/card.txt" || url.pathname === "/card" || lineFromPath(url.pathname)) {
    // A line as a card. A path may be the line itself: spw.quest/rpgwednesday<card>.
    const reading = cardReading(lineFromPath(url.pathname) || url.searchParams.get("line"));
    response = url.pathname === "/card.txt" || wantsText(request)
      ? new Response(cardText(reading), { headers: { ...BASE_SECURITY, "Content-Type": "text/plain; charset=UTF-8", "Cache-Control": "public, max-age=300" } })
      : page(renderCard(reading), { cache: "public, max-age=300" });
  } else if (url.pathname === "/canvas") {
    // One short address for a line's canvas: a shelf specimen by id, or any line, opened on factshift.center.
    const line = specimenById(url.searchParams.get("s"))?.line || url.searchParams.get("line") || "";
    response = line && line.length <= FACTSHIFT_LIMIT
      ? new Response(null, { status: 302, headers: { ...BASE_SECURITY, Location: factshiftHref(line), "Cache-Control": "public, max-age=300" } })
      : new Response(canvasRefusal(line), { status: line ? 400 : 404, headers: { ...BASE_SECURITY, "Content-Type": "text/plain; charset=UTF-8" } });
  } else if (url.pathname === MANIFEST_PATH) {
    return serveManifest(request);
  } else if (url.pathname === "/.well-known/autonomous-feedback.json") {
    response = jsonResponse(FEEDBACK_CONFIG, "public, max-age=300");
  } else if (url.pathname === "/robots.txt") {
    response = new Response(ROBOTS, { headers: { ...BASE_SECURITY, "Content-Type": "text/plain; charset=UTF-8" } });
  } else if (url.pathname === "/sitemap.xml") {
    response = new Response(sitemap(), { headers: { ...BASE_SECURITY, "Content-Type": "application/xml; charset=UTF-8", "Cache-Control": "public, max-age=3600" } });
  } else if (url.pathname === "/health" || url.pathname === "/ready") {
    response = jsonResponse({ ok: true, worker: "spw-quest", surface: "quest", version: VERSION }, "no-store");
  } else {
    response = new Response(notFoundText(url.pathname), { status: 404, headers: { ...BASE_SECURITY, "Content-Type": "text/plain; charset=UTF-8" } });
  }
  if (url.pathname === "/" || url.pathname === "/card" || lineFromPath(url.pathname)) response.headers.set("Vary", "Accept, User-Agent");
  if (request.method === "HEAD") return new Response(null, { status: response.status, headers: response.headers });
  return response;
}

/** What the shell shows when a page was not saved and the network is gone. It does not register the shell itself. */
function renderOffline() {
  return questLayout({
    title: "spw.quest — offline",
    description: "This page was not saved for reading without a connection.",
    canonical: "https://spw.quest/",
    head: QUEST_HEAD,
    themeCss: `main > :not(.masthead) { max-width: 40rem; }
    .offline-card { margin: 1.5rem 0 1.8rem; padding: 1.15rem 1.25rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
    .offline-card h2 { font-size: 1.15rem; margin-bottom: .4rem; }
    .offline-links { display: flex; flex-wrap: wrap; gap: .5rem; margin: .8rem 0 0; }
    .offline-links a { display: inline-flex; align-items: center; min-height: 40px; padding: .3rem .9rem; border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--line)); border-radius: var(--pill); background: color-mix(in srgb, var(--accent) 10%, var(--surface)); color: var(--accent); font-weight: 600; text-decoration: none; }
    .offline-links a:hover { background: color-mix(in srgb, var(--accent) 18%, var(--surface)); border-color: var(--accent); }
    .offline-retry { margin-top: 1.2rem; }`,
    body: `${masthead("")}
<h1>Offline, and this page was not saved.</h1>
<p class="lede">Pages you have opened here with a connection open again without one. Anything this browser kept, a note or your walk, is still on this device.</p>
<p><a class="chip" href="/">Open the guide</a></p>
<section class="offline-card" aria-labelledby="offline-saved-title">
  <h2 id="offline-saved-title">Saved offline surfaces</h2>
  <p>The service worker keeps your guide and your walk ready for instant pocket access even without a signal.</p>
  <div class="offline-links">
    <a href="/#walk">Your Walk</a>
    <a href="/parser/${PINNED_RELEASE}/">Pinned Parser</a>
  </div>
  <p class="offline-retry"><button type="button" class="quiet-button" onclick="location.reload()">Check connection again</button></p>
</section>`,
  });
}

/** The rooms' shared stylesheet (page.js QUEST_SHEET), with the headers assets/_headers gives the file. */
function serveQuestSheet(request, url) {
  const headers = { "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin", "Content-Type": "text/css; charset=UTF-8" };
  if (!["GET", "HEAD"].includes(request.method)) return new Response("Method not allowed", { status: 405, headers: { ...headers, Allow: "GET, HEAD" } });
  const current = url.pathname === QUEST_SHEET;
  return new Response(request.method === "HEAD" ? null : QUEST_SHEET_CSS, {
    headers: { ...headers, "Cache-Control": current ? "public, max-age=31536000, immutable" : "public, max-age=300" },
  });
}

async function servePicture(request, env) {
  const file = await env.ASSETS.fetch(new Request(request.url));
  if (!file.ok) return new Response("Not found", { status: 404, headers: BASE_SECURITY });
  return new Response(file.body, { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin" } });
}

/** GET /sw.js: the shell script from assets, with no Content-Security-Policy (a policy on a worker script would become the worker's own). */
async function serveShellScript(request, url, env) {
  if (!["GET", "HEAD"].includes(request.method)) return new Response("Method not allowed", { status: 405, headers: { "X-Content-Type-Options": "nosniff", Allow: "GET, HEAD" } });
  const asset = await env?.ASSETS?.fetch(new Request(new URL("/sw.js", url.origin), { method: "GET" }));
  if (!asset || !asset.ok) return new Response("Not found", { status: 404, headers: { "X-Content-Type-Options": "nosniff" } });
  return new Response(request.method === "HEAD" ? null : asset.body, {
    headers: {
      "Content-Type": "text/javascript; charset=UTF-8",
      "Cache-Control": "public, max-age=60",
      "X-Content-Type-Options": "nosniff",
      "X-Spw-Shell": SHELL_VERSION,
    },
  });
}

/** The static shelf pages the worker serves from assets, with the page's own headers. */
const SHELF_PATHS = new Set(["/shelf/", "/shelf/plans/", "/forms/", "/arcs/", "/bench/"]);
async function serveShelf(request, url, env) {
  const asset = await env?.ASSETS?.fetch(new Request(new URL(url.pathname, url.origin)));
  if (!asset || !asset.ok) return new Response("Not found", { status: 404, headers: BASE_SECURITY });
  const response = page(await asset.text(), { cache: "public, max-age=300" });
  if (request.method === "HEAD") return new Response(null, { status: response.status, headers: response.headers });
  return response;
}

export default {
  async fetch(request, env) {
    return withRobots(await route(request, env), new URL(request.url));
  },
};

/** Every address the worker answers; the default export adds each page's robots value (src/crawl.js). */
async function route(request, env) {
  const url = new URL(request.url);
  if (url.hostname === "www.spw.quest") {
    return Response.redirect(`https://spw.quest${url.pathname}${url.search}`, 302);
  }
  // Dated parser releases come from static assets (src/parser-releases.js); /parser.js is not one of them.
  if (isParserPath(url.pathname)) return handleParser(request, url, env);
  // The site's faces and script modules, carried by scripts/build-peer-kit.mjs into assets/fonts/ and assets/peer/.
  if (isPeerAssetPath(url.pathname)) return servePeerAsset(request, url, env);
  // The guide's pictures (src/acorn.js, src/pictures.js, src/panel.js), committed under assets/pictures/. The assets
  // layer answers them first; this answers where that layer is not in front, as in the tests.
  if (/^\/pictures\/(?:learn\/|read\/)?[a-z]+\.webp$/.test(url.pathname)) return servePicture(request, env);
  // The app icons, committed under assets/icons/ (src/quest-manifest.js).
  if (isAppIconPath(url.pathname)) return serveAppIcon(request, url, env);
  // The shell (assets/sw.js), which keeps the guide for reading offline.
  if (url.pathname === "/sw.js") return serveShellScript(request, url, env);
  // The rooms' shared stylesheet. The assets layer answers it first; this answers when the file is
  // missing, and answers an earlier deploy's name with today's rules for a few minutes, not a year.
  if (QUEST_SHEET_PATH.test(url.pathname)) return serveQuestSheet(request, url);
  // The shelf's landing and indexes are static pages, written by carry-shelf.mjs into assets/shelf/.
  // So are /bench/ (src/bench.js) and /arcs/, written by carry-arcs.mjs from the site's history.
  if (["/shelf", "/shelf/plans", "/forms", "/arcs", "/bench"].includes(url.pathname)) return Response.redirect(`${url.origin}${url.pathname}/`, 301);
  if (SHELF_PATHS.has(url.pathname)) return serveShelf(request, url, env);
  if (["/learn/", "/read/", "/build/", "/install/", "/specimens/", "/constructs/", "/pivot/", "/physics/", "/card/"].includes(url.pathname) && ["GET", "HEAD"].includes(request.method)) {
    return Response.redirect(`${url.origin}${url.pathname.slice(0, -1)}${url.search}`, 301);
  }
  return handleQuest(request, url);
}
