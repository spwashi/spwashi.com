/**
 * modules/home/wonder-door.js — "Come wonder with me" opens a different door each day.
 *
 * The hero's wonder chip links to /topics/ when nothing runs. The page lists
 * the doors it may open in a <template data-home-wonder-doors>, one <a> each,
 * so the rotation is edited in the HTML, not here. kernel/day-seed.js picks
 * one per local day, the same for every reader, each door once before any
 * returns. A door with data-door-days leads while those days last. The chip
 * keeps its words; the door's name shows beside them.
 */

import { dayKey, orderForDay } from '../../kernel/day-seed.js';

const CHIP_SELECTOR = '[data-home-wonder]';
const DOORS_SELECTOR = 'template[data-home-wonder-doors]';
const TOPIC_SELECTOR = '[data-home-wonder-topic]';
const SALT = 'home-wonder';

function readDoors(template) {
  if (!(template instanceof HTMLTemplateElement)) return [];
  return Array.from(template.content.querySelectorAll('a[href]'))
    .map((link) => ({ href: link.getAttribute('href'), name: link.textContent.trim(), days: link.dataset.doorDays }))
    .filter((door) => door.href && door.name);
}

export function initHomeWonderDoor() {
  const chip = document.querySelector(CHIP_SELECTOR);
  if (!(chip instanceof HTMLAnchorElement)) return () => {};
  const doors = readDoors(document.querySelector(DOORS_SELECTOR));
  const topic = chip.querySelector(TOPIC_SELECTOR);
  const today = new Date();
  const [door] = orderForDay(doors, today, { salt: SALT });
  if (!door) return () => {};

  const before = {
    href: chip.getAttribute('href'),
    label: chip.getAttribute('aria-label'),
    topic: topic?.textContent ?? null,
  };
  const words = (chip.dataset.homeWonderWords || 'Come wonder with me').trim();

  chip.setAttribute('href', door.href);
  chip.setAttribute('aria-label', `${words}: ${door.name}`);
  if (topic) topic.textContent = door.name;
  chip.dataset.homeWonderKey = dayKey(today);

  return () => {
    if (before.href == null) chip.removeAttribute('href');
    else chip.setAttribute('href', before.href);
    if (before.label == null) chip.removeAttribute('aria-label');
    else chip.setAttribute('aria-label', before.label);
    if (topic && before.topic != null) topic.textContent = before.topic;
    delete chip.dataset.homeWonderKey;
  };
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'home-wonder-door',
  mount: () => initHomeWonderDoor(),
  describes: 'home[wonder]{date.pick}<door> the hero chip opens one topic or room a day, chosen from the doors the page lists',
});
