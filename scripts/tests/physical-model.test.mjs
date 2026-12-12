// The page's physics, read and never written: what a snapshot says of the page
// it is given, what a page that says nothing reads as, and how the region
// profiler ladders a region from what it holds.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { invalidateViewportBox } from "../../public/js/kernel/viewport.js";

import {
  snapshotPhysicalModel,
  describePhysicalModelSummary,
  SPW_PHYSICAL_MODEL_CONTRACT,
} from "../../public/js/runtime/physics/physical-model.js";

import {
  buildRegionProfile,
  describeRegionProfile,
  inferSpaceMotion,
  SPW_REGION_PROFILER_CONTRACT,
} from "../../public/js/runtime/regions/region-profiler.js";

import {
  describeRegionKin,
  kinIds,
  SPW_REGION_KIN_CONTRACT,
  nextKinRelation,
  pickKinLabel,
  pickRegionKin,
  prevKinRelation,
} from "../../public/js/runtime/regions/region-kin.js";
import { getOperatorDefinition } from "../../public/js/kernel/operator-detection.js";
import { parse } from "../../public/js/semantic/spw-workbench-reader.js";

import {
  describeChargeFieldState,
  SPW_CHARGE_FIELD_CONTRACT,
} from "../../public/js/runtime/physics/charge-field.js";

import {
  describePulseBeatTunerState,
  SPW_PULSE_BEAT_TUNER_CONTRACT,
} from "../../public/js/runtime/physics/pulse-beat-tuner.js";

import {
  describeDevelopmentalClimate,
  SPW_DEVELOPMENTAL_CLIMATE_CONTRACT,
} from "../../public/js/runtime/physics/developmental-climate.js";

import {
  describeWonderMemorySnapshot,
  SPW_WONDER_MEMORY_CONTRACT,
} from "../../public/js/runtime/memory/wonder-memory.js";

import {
  describeCanvasAccentInstance,
  SPW_CANVAS_ACCENTS_CONTRACT,
} from "../../public/js/media/canvas-accents.js";

import {
  initSpwHeroKineticStage,
  SPW_HERO_KINETIC_STAGE_CONTRACT,
} from "../../public/js/runtime/labs/spw-hero-kinetic-stage.js";

import {
  ATTENTION_ARCHITECTURE_CONTRACT,
  SPW_ATTENTION_ARCHITECTURE_CONTRACT,
  describeAttentionArchitecture,
} from "../../public/js/runtime/attention/attention-architecture.js";

const pageOf = (html = {}, body = {}) => ({
  nodeType: 9,
  documentElement: { dataset: html },
  body: { dataset: body },
  querySelector: () => null,
  querySelectorAll: () => [],
});

// A page whose every dataset and style refuses a write.
const untouchable = () => {
  const refuse = (what) => () => { throw new Error(`wrote ${what}`); };
  const dataset = () => new Proxy({}, { set: refuse("a data attribute"), deleteProperty: refuse("a data attribute") });
  const style = { setProperty: refuse("a style"), removeProperty: refuse("a style"), getPropertyValue: () => "" };
  return {
    nodeType: 9,
    documentElement: { dataset: dataset(), style, setAttribute: refuse("an attribute"), removeAttribute: refuse("an attribute") },
    body: { dataset: dataset(), style },
    querySelector: () => null,
    querySelectorAll: () => [],
  };
};

test("a snapshot reads the page it is given, through any element in it, and a page that says nothing reads as at rest", (t) => {
  const hadStyle = "getComputedStyle" in globalThis;
  const keptStyle = globalThis.getComputedStyle;
  globalThis.getComputedStyle = () => ({ getPropertyValue: (name) => ({ "--spw-room-above": " 24px", "--spw-room-below": "auto" })[name] ?? "" });
  t.after(() => (hadStyle ? (globalThis.getComputedStyle = keptStyle) : delete globalThis.getComputedStyle));

  const page = pageOf(
    { spwEdgeGravity: "top", spwVerticalGravity: "rising", spwExtent: "overtall", spwMeasureBand: "wide", spwSpaceVariant: "wide-overtall-rising", spwPageArrival: "arriving", spwPagePresence: "away", spwPageAttention: "focused" },
    { spwLiminality: "threshold" },
  );
  const snapshot = snapshotPhysicalModel(page);
  assert.deepEqual(
    [snapshot.spatial.edgeGravity, snapshot.spatial.verticalGravity, snapshot.spatial.extent, snapshot.spatial.measureBand, snapshot.spatial.spaceVariant],
    ["top", "rising", "overtall", "wide", "wide-overtall-rising"],
  );
  assert.deepEqual([snapshot.spatial.roomAbove, snapshot.spatial.roomBelow], [24, 0], "a length reads as its number, and a word as nothing");
  assert.deepEqual(snapshot.attention, { arrival: "arriving", presence: "away", attention: "focused", liminality: "threshold", climateId: "orient" });
  assert.deepEqual(snapshotPhysicalModel({ ownerDocument: page }).spatial, snapshot.spatial, "an element reads as its page");

  const bare = snapshotPhysicalModel(pageOf());
  assert.deepEqual(
    [bare.spatial.edgeGravity, bare.spatial.verticalGravity, bare.spatial.horizontalGravity, bare.spatial.extent, bare.spatial.measureBand, bare.spatial.spaceVariant, bare.spatial.salienceRank],
    ["none", "balanced", "balanced", "contained", "balanced", "balanced-contained-balanced", "ambient"],
  );
  assert.deepEqual(bare.attention, { arrival: "settled", presence: "present", attention: "ambient", liminality: "settled", climateId: "orient" });
  assert.deepEqual([bare.charge.field, bare.charge.intensity, bare.rhythm.currentBeat, bare.wonder.state, bare.wonder.familiarity], ["quiet", 0, 0, "dormant", "fresh"]);
});

test("the physical model and the attention architecture describe a page without writing to it", () => {
  assert.doesNotThrow(() => snapshotPhysicalModel(untouchable()));
  assert.equal(describeAttentionArchitecture(untouchable()).ready, true);
  assert.equal(SPW_PHYSICAL_MODEL_CONTRACT.writable, false);
  assert.equal(ATTENTION_ARCHITECTURE_CONTRACT.writable, false);
});

test("the summary says the snapshot it is given, in one line", () => {
  const snapshot = {
    spatial: { measureBand: "wide", extent: "overtall", verticalGravity: "rising" },
    charge: { field: "charged", intensity: 0.456, carrier: "probe" },
    rhythm: { currentBeat: 5, isPrime: true },
    wonder: { wonder: "curiosity", familiarity: "familiar", liminality: "threshold" },
    climate: { id: "orient", authorLabel: "find the page" },
  };
  assert.equal(
    describePhysicalModelSummary(snapshot),
    "Physics [spatial: wide-overtall-rising | charge: charged (0.46) via probe | rhythm: beat 5 (prime) | wonder: curiosity [familiar/threshold] | climate: orient (find the page)]",
  );
  assert.equal(
    describePhysicalModelSummary(snapshotPhysicalModel(pageOf())),
    "Physics [spatial: balanced-contained-balanced | charge: quiet (0.00) | rhythm: beat 0 | wonder: latent [fresh/settled] | climate: orient (find the page)]",
  );
});

test("each layer the physical model names is a module it reads, with its contract", () => {
  const source = readFileSync(new URL("../../public/js/runtime/physics/physical-model.js", import.meta.url), "utf8");
  for (const [key, layer] of Object.entries(SPW_PHYSICAL_MODEL_CONTRACT.layers)) {
    assert.match(source, new RegExp(`from ["'][^"']*\\b${layer}\\.js["']`), `${layer} is imported`);
    assert.ok(SPW_PHYSICAL_MODEL_CONTRACT.contracts[key], `${key} carries its contract`);
  }
});

function fakeRegionEl(overrides = {}) {
  const dataset = { ...(overrides.dataset || {}) };
  return {
    id: overrides.id || "hero-frame",
    dataset,
    classList: { contains: (cls) => cls === (overrides.heroClass || "site-hero") },
    getAttribute: (name) => dataset[name] || null,
    querySelector: () => null,
    querySelectorAll: () => overrides.slotNodes || [],
    matches: (sel) => sel === "section",
    closest: () => null,
    ...overrides,
    dataset,
  };
}

test("region profiler describes seats without a personality attribute family", () => {
  const fakeEl = fakeRegionEl();

  const profile = buildRegionProfile(fakeEl, 0);
  assert.equal(profile.personality, undefined);
  assert.equal(profile.voice, undefined);
  assert.equal(profile.gravityAxis, undefined);

  const desc = describeRegionProfile(profile);
  assert.equal(desc.key, "hero-frame");
  assert.ok(desc.kind);
  assert.equal(desc.personality, undefined);
  assert.equal(SPW_REGION_PROFILER_CONTRACT.personalityAttributes, undefined);
});

test("region profiler writes packing density and occupancy ladders", () => {
  const hero = buildRegionProfile(fakeRegionEl(), 0);
  assert.equal(hero.density, "balanced");
  assert.equal(hero.packOccupancy, "sparse");
  assert.ok(SPW_REGION_PROFILER_CONTRACT.densityTiers.includes(hero.density));
  assert.ok(SPW_REGION_PROFILER_CONTRACT.occupancyTiers.includes(hero.packOccupancy));
  assert.ok(SPW_REGION_PROFILER_CONTRACT.harmonyValues.includes(hero.harmony));

  const denseAlias = buildRegionProfile(fakeRegionEl({
    dataset: { spwDensity: "reading", spwPackOccupancy: "compact" },
  }), 1);
  assert.equal(denseAlias.density, "roomy");
  assert.equal(denseAlias.packOccupancy, "sparse");

  const card = buildRegionProfile(fakeRegionEl({
    id: "card-frame",
    dataset: { spwKind: "card", spwRole: "routing" },
    heroClass: "",
  }), 2);
  assert.equal(card.kind, "card");
  assert.equal(card.density, "balanced");
  assert.equal(card.packOccupancy, "balanced");
  assert.notEqual(card.packOccupancy, "compact");
});

test("the region profiler ladders a region from what it holds, and its space from the viewport", (t) => {
  const region = (dataset = {}, { id = "", slots = [], occupants = 0 } = {}) => ({
    id,
    dataset,
    classList: { contains: () => false },
    getAttribute: (name) => dataset[name] ?? null,
    querySelector: () => null,
    querySelectorAll: (selector) => (selector.includes("data-spw-slot") ? slots : Array.from({ length: occupants }, () => ({}))),
    matches: (selector) => selector === "section",
    closest: () => null,
  });
  const profile = (...args) => buildRegionProfile(region(...args), 0);
  const anchored = { spwKind: "card", spwRole: "reference", spwContext: "learning", spwSurface: "topic" };

  // Named from above, then held from below, then linked onward; a hook stays volatile.
  assert.deepEqual(
    [profile(anchored), profile({ ...anchored, spwFeature: "x" }), profile({ ...anchored, spwFeature: "x" }, { id: "here" }), profile({ ...anchored, spwKind: "hook", spwFeature: "x" }, { id: "here" })].map((p) => p.compositionStability),
    ["implicit", "stable", "anchored", "volatile"],
  );
  // Occupancy is the share of declared slots that hold something.
  const slots = (filled) => ["a", "b", "c"].map((name, at) => ({ dataset: { spwSlot: name }, textContent: at < filled ? "words" : " " }));
  assert.deepEqual([0, 1, 2, 3].map((filled) => profile({ spwKind: "section" }, { slots: slots(filled) }).packOccupancy), ["sparse", "sparse", "balanced", "full"]);
  // The canopy closes as cards gather, at the stylesheet's six and ten.
  assert.deepEqual([5, 6, 10].map((occupants) => profile({}, { occupants }).canopy), ["clearing", "dappled", "closed"]);
  // A rail held to an edge answers the edge before its role.
  assert.equal(profile({ spwKind: "rail", spwRole: "routing", spwEdgeGravity: "top" }).harmony, "responsive");
  assert.equal(profile({ spwKind: "rail", spwRole: "routing" }).harmony, "indexed");
  assert.equal(profile({ spwRole: "orientation" }).attentionalWeight, "1.1");
  assert.deepEqual(describeRegionProfile(null), { ready: false });

  const width = globalThis.innerWidth;
  t.after(() => {
    globalThis.innerWidth = width;
    invalidateViewportBox();
  });
  const motionAt = (inline) => {
    globalThis.innerWidth = inline;
    invalidateViewportBox();
    return inferSpaceMotion();
  };
  assert.deepEqual([400, 700, 1000, 1400].map(motionAt), ["fold", "condense", "balance", "expand"]);
});

test("region kin picks a neighbour, and each kin move wears its operator's sigil and reads whole at every width", () => {
  // The same seat is similar; a complementary seat and operator contrast; a shared wonder resonates.
  const a = { id: "a", seat: "hook", operator: "frame", wonder: "tide" };
  const b = { id: "b", seat: "hook", operator: "probe", wonder: "" };
  const c = { id: "c", seat: "read", operator: "state", wonder: "tide moon" };
  assert.deepEqual(kinIds(pickRegionKin(a, [a, b, c])), { similar: "b", contrast: "c", resonate: "c" });
  assert.deepEqual(kinIds(pickRegionKin(c, [a, b, c])), { similar: "", contrast: "a", resonate: "a" }, "the last region's kin wraps to the first");
  assert.equal(describeRegionKin(pickRegionKin(a, [a, b])).hasKin, true);
  assert.deepEqual(describeRegionKin(pickRegionKin(a, [a])), { similarId: null, contrastId: null, resonateId: null, hasKin: false }, "a region alone has no kin, not even itself");
  assert.deepEqual(describeRegionKin(pickRegionKin(a, [])), { similarId: null, contrastId: null, resonateId: null, hasKin: false });

  assert.deepEqual(SPW_REGION_KIN_CONTRACT.cycle.map(nextKinRelation), ["contrast", "resonate", "similar"]);
  for (const [relation, move] of Object.entries(SPW_REGION_KIN_CONTRACT.moves)) {
    assert.equal(getOperatorDefinition(move.operator).prefix, move.sigil, `${relation} wears the ${move.operator} sigil, as the operator table gives it`);
    assert.equal(nextKinRelation(prevKinRelation(relation)), relation);
    move.ladder.forEach((rung, at) => {
      assert.equal(pickKinLabel(relation, rung.min), rung.expression);
      if (at) assert.equal(pickKinLabel(relation, rung.min - 1), move.ladder[at - 1].expression, "one short of a rung is the rung below");
      const read = parse(rung.expression, { eventPolicy: "none" });
      assert.ok(read.success && !read.completeness?.proseFallback && read.errors.length === 0, `${rung.expression} reads whole`);
    });
  }
});

test("every climate describes as itself, and one it does not know as the default", () => {
  for (const { id, label } of SPW_DEVELOPMENTAL_CLIMATE_CONTRACT.climates) {
    assert.deepEqual([describeDevelopmentalClimate(id).id, describeDevelopmentalClimate(id).label], [id, label]);
  }
  assert.equal(describeDevelopmentalClimate("nowhere").id, SPW_DEVELOPMENTAL_CLIMATE_CONTRACT.defaultClimate);
  assert.equal(describeDevelopmentalClimate().id, SPW_DEVELOPMENTAL_CLIMATE_CONTRACT.defaultClimate);
  assert.deepEqual([describeDevelopmentalClimate("orient").label, describeDevelopmentalClimate("orient").learningMode], ["kindle", "entry"]);
});

test("canvas accents instance descriptor and contract are well-formed", () => {
  const desc = describeCanvasAccentInstance({
    destroyed: false,
    type: "lattice",
    points: [{ x: 0, y: 0 }],
    particles: [],
    resolvedPalette: ["teal"],
    visible: true,
    charge: 0,
    brushMode: false,
  });
  assert.equal(desc.active, true);
  assert.equal(desc.type, "lattice");
  assert.equal(desc.pointsCount, 1);
  assert.ok(SPW_CANVAS_ACCENTS_CONTRACT.archetypes.includes("lattice"));
});

test("the attention architecture schedules each of its organs, and nothing else", () => {
  assert.deepEqual(Object.keys(ATTENTION_ARCHITECTURE_CONTRACT.children).sort(), [...SPW_ATTENTION_ARCHITECTURE_CONTRACT.organs].sort());
  assert.equal(describeAttentionArchitecture(pageOf()).flourish, "pending", "a page at rest has not flourished");
});

test("hero kinetic stage supports teardown", () => {
  const teardown = initSpwHeroKineticStage(document);
  assert.equal(typeof teardown, "function");
  teardown();
  assert.equal(SPW_HERO_KINETIC_STAGE_CONTRACT.featureId, "spw-hero-kinetic-stage");
});
