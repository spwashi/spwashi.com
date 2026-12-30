import { cartToken, parseSelection } from '/public/js/modules/services/cart-store.js';
import { trial } from './trial.mjs';

const find = (id) => document.getElementById(id);
const dollars = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
const menu = find('bundle');
let items = [];
function el(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function render() {
  const valid = [...document.querySelectorAll('input:not(#order)')].every((input) => input.validity.valid);
  find('outcome').hidden = !valid;
  if (!valid) {
    find('quote').textContent = 'Check inputs';
    return;
  }
  const value = (key) => find(key).valueAsNumber;
  const minutes = items.reduce((sum, item) => sum + (item.input?.valueAsNumber || 0), value('admin'));
  const priced = items.map((item) => item.rate ? { ...item, cost: item.qty * item.rate.valueAsNumber } : item);
  const catalogPrice = items.reduce((sum, item) => sum + item.cost, 0);
  const result = trial(priced, minutes, value('expenses'), value('hourly'), value('discount'));
  find('quote').textContent = dollars(result.price);
  find('rows').replaceChildren();
  const row = (name, text) => {
    const line = el('div', name);
    line.className = 'row';
    line.append(el('strong', text));
    find('rows').append(line);
  };
  row('Catalog total', dollars(catalogPrice));
  row('Trial before discount', dollars(result.list));
  row('Discount', dollars(result.saving));
  row('Studio work after direct costs', dollars(result.available));
  row('Time allowed at target pay', Math.max(0, Math.floor(60 * result.available / value('hourly'))) + ' min');
  row('Time entered', minutes + ' min');
  row('Effective hourly pay', minutes ? dollars(result.available * 60 / minutes) : 'Enter time');
  row('Price to cover target pay', dollars(result.target));
  find('result').textContent = result.gap >= 0
    ? dollars(result.gap) + ' above the target for this scope.'
    : dollars(-result.gap) + ' short. Try a smaller discount, a higher fee or a narrower scope.';
  find('split').replaceChildren();
  find('key').replaceChildren();
  for (const [label, amount, color] of [
    ['Studio fee', result.price - result.ads, '#a9e2cb'],
    ['Ads', result.ads, '#ffac91'],
    ['Discount', result.saving, '#ffdb69'],
  ]) {
    if (!amount) continue;
    const part = el('span', '');
    part.style.flex = String(amount);
    part.style.background = color;
    find('split').append(part);
    const key = el('span', label + ' ' + dollars(amount));
    key.style.color = color;
    find('key').append(key);
  }
  find('orders').textContent = find('order').validity.valid && value('order')
    ? Math.ceil(result.price / value('order')) + ' additional orders would cover this price. Actual sales are uncertain.'
    : 'Enter what remains from one order after its variable costs to see how many additional orders would cover the total.';
}

function show(offer) {
  items = offer.items.map((item) => ({ ...item }));
  find('lines').replaceChildren();
  for (const item of items) {
    const label = el('div', '');
    label.className = 'line';
    const name = el('span', item.qty + ' × ' + item.label);
    name.append(el('small', cartToken(item.id) + ' · ' + dollars(item.cost)));
    label.append(name);
    if (item.platform) label.append(el('span', dollars(item.cost)), 'Reserved');
    else {
      const rate = document.createElement('input');
      rate.type = 'number';
      rate.min = 0;
      rate.step = '.01';
      rate.required = true;
      rate.value = item.cost / item.qty;
      rate.setAttribute('aria-label', item.label + ' unit price');
      label.append(rate);
      item.rate = rate;
      const input = document.createElement('input');
      input.type = 'number';
      input.min = 0;
      input.required = true;
      input.value = item.qty * ({ caption: 30, preview: 45, clip: 90 }[item.id] ?? 60);
      input.setAttribute('aria-label', item.label + ' total minutes');
      label.append(input);
      item.input = input;
    }
    find('lines').append(label);
  }
  render();
}

async function start() {
  const response = await fetch('/shop/');
  if (!response.ok) throw new Error('Shop unavailable');
  const page = new DOMParser().parseFromString(await response.text(), 'text/html');
  const catalog = new Map([...page.querySelectorAll('input[name="skill"]')].map(({ value, dataset }) => [value, dataset]));
  const offers = [];
  for (const button of page.querySelectorAll('.shop-gallery :is([data-cart-add], [data-bundle-preset])')) {
    const picks = parseSelection(button.dataset.cartAdd || button.dataset.bundlePreset);
    const items = [...picks].map(([id, qty]) => {
      const { min, max, quoted, open, unit, platform, label } = catalog.get(id);
      if (!min || (max && max !== min) || quoted || open || unit) return null;
      return { id, label, qty, cost: qty * Number(min), platform };
    });
    if (!items.length || items.includes(null)) continue;
    const heading = button.closest('article').querySelector('h4').textContent.split(' · ')[0];
    const platform = items.find((item) => item.platform)?.platform;
    const title = platform ? heading + ' · ' + platform : heading;
    menu.add(new Option(title, offers.length, false, platform === 'TikTok' && picks.size === 3));
    offers.push({ items });
  }
  const select = () => show(offers[menu.selectedIndex]);
  menu.addEventListener('change', select);
  document.addEventListener('input', (event) => { if (event.target instanceof HTMLInputElement) render(); });
  for (const button of document.querySelectorAll('button')) button.addEventListener('click', () => {
    find('discount').value = button.value;
    render();
  });
  select();
}
start().catch(() => { find('quote').textContent = 'Open through the local site server.'; });
