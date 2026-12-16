// Invitations, not a fixed mapping between a profession and a material.
// Both links are projections of the same choices.
import { DEFAULTS, lineOf } from "../assets/daily.js";
import { MATERIALS, slug } from "./vocabulary.js";

const seeds = [
  { name: "Bookbinder", question: "How does a cover feel after many readings?", materials: ["vellum", "linen"], scene: "page", light: "lamplight", wear: "handled" },
  { name: "Filmmaker", question: "What does light reveal through a surface?", materials: ["frosted glass", "patinated copper"], scene: "table", light: "raking dawn", wear: "weathered" },
  { name: "Ceramicist", question: "Where does the glaze meet the clay?", materials: ["terracotta", "kintsugi"], scene: "table", light: "overcast", wear: "handled" },
  { name: "Illustrator", question: "What does an image leave in the paper?", materials: ["mulberry paper", "ink bloom"], scene: "page", light: "noon", wear: "pristine" },
];

export const PRACTICES = seeds.map(({ materials, ...seed }) => {
  const layers = materials.map((word, i) => ({ material: MATERIALS.find((item) => item.word === word), mark: i ? "~" : "" }));
  if (layers.some(({ material }) => !material)) throw new Error(`Unknown material in ${seed.name}`);
  const ladders = { ...DEFAULTS, scene: seed.scene, light: seed.light, wear: seed.wear };
  const query = new URLSearchParams({ scene: slug(seed.scene), light: slug(seed.light), wear: slug(seed.wear), format: ladders.format });
  const texture = `/${layers.map(({ material, mark }) => `${mark}${material.slug}`).join("/")}?${query}`;
  const line = lineOf({ layers, ladders, view: "" });
  return { ...seed, texture, line, quest: `https://spw.quest/pivot?line=${encodeURIComponent(line)}` };
});
