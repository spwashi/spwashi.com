/** offer-card.js — draw the same print for an on-screen still, PNG and native share. */
import { markPath } from './catalog-icons.js';
import { offerQr } from './offer-qr.js';
import { cardLink, offerText } from './cart-spw.js';
import { copySeed } from '../../interface/seed-exits.js';

const paper = '#fff6df';
const palettes = [
  ['#152d54', '#ff704d', '#ffdb69'],
  ['#083e38', '#a5e879', '#ffbd96'],
  ['#37184d', '#f58dcb', '#ffdd62'],
];

function caption(skills) {
  if (skills.length === 1 && skills[0].id === 'caption' && skills[0].qty > 1) return skills[0].qty + ' versions of a post';
  if (skills.length === 1) return skills[0].label;
  const has = (id) => skills.some((s) => s.id === id);
  if (has('clip') && skills.some((s) => s.platform)) return 'Edit, promote & report';
  if (has('clip') && has('caption')) return 'Video & post text';
  if (has('caption') && has('preview')) return 'Words & image for a post';
  if (has('page-check') && has('trace')) return 'Trace a page';
  if (has('page-check') && has('handoff')) return 'Hand off a site';
  if (has('ai-check') && has('half-hour')) return 'Check an AI draft';
  if (has('epub') && has('share-images')) return 'Publish a sample';
  if (has('signup') && has('single-page')) return 'Promote an offer';
  return skills[0].label + ' + more';
}

// A family of curves shares the same center. The item spelling sets the tilt.
function rosette(ctx, x, y, radius, seed, ink, accent, light, id) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-.32);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, 0, radius * .8, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.1;
  for (let i = 0; i < 54; i++) {
    const a = i * Math.PI / 27;
    ctx.beginPath();
    ctx.ellipse(radius * .44 * Math.cos(a), radius * .35 * Math.sin(a),
      radius * .78, radius * .31, a + seed * .09, 0, Math.PI * 2);
    ctx.strokeStyle = i % 3 ? light : paper;
    ctx.stroke();
  }
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(0, 0, radius * .26, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(.32);
  const scale = radius * .38 / 24;
  ctx.scale(scale, scale);
  ctx.translate(-12, -12);
  ctx.strokeStyle = paper;
  ctx.lineWidth = 1.8;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.stroke(new Path2D(markPath(id)));
  ctx.restore();
}

function wrap(ctx, text, maxWidth, size, maxLines, font) {
  let lines;
  do {
    ctx.font = font(size);
    lines = [''];
    for (const word of text.split(/\s+/)) {
      const line = (lines.at(-1) + ' ' + word).trim();
      if (lines.at(-1) && ctx.measureText(line).width > maxWidth) lines.push(word);
      else lines[lines.length - 1] = line;
    }
    if (lines.length <= maxLines && lines.every((line) => ctx.measureText(line).width <= maxWidth)) break;
    size -= 2;
  } while (size > 24);
  return { size, lines };
}

function drawQr(ctx, matrix, left, top, unit) {
  const side = (matrix.length + 8) * unit;
  ctx.fillStyle = '#fff';
  ctx.fillRect(left, top, side, side);
  ctx.fillStyle = '#000';
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) ctx.fillRect(left + (x + 4) * unit, top + (y + 4) * unit, unit, unit);
  }));
}

export function comparisonText(offer, title = offer.goal) {
  const lines = offer.tiers.map((t) => t.tier + ' ' + t.price + ' · ' + t.label);
  return [title, ...lines, 'Compare & remix · USD estimates', offer.url].join('\n');
}

export function drawComparison(canvas, offer, { vertical, palette, title, logo }) {
  const [ink, accent, light] = palettes[palette];
  const tall = Boolean(vertical);
  canvas.width = 1080;
  canvas.height = tall ? 1920 : 1080;
  canvas.setAttribute('aria-label', comparisonText(offer, title) + '. ' + offer.tiers.map(t => t.detail).join('. '));
  const ctx = canvas.getContext('2d');
  const mono = (size) => `600 ${size}px "JetBrains Mono", monospace`;
  const serif = (size) => `600 ${size}px Newsreader, Georgia, serif`;
  const text = (str, x, y, font, color, width = 940) => {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.fillText(str, x, y, width);
  };
  const fill = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const seed = [...offer.id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 29;
  const top = tall ? 155 : 38;
  const start = tall ? 510 : 289;
  const rowHeight = tall ? 240 : 167;
  const end = start + 3 * rowHeight;
  const right = tall ? 921 : 1018;
  fill(0, 0, 1080, canvas.height, ink);
  for (let y = 12; y < canvas.height; y += 29) {
    for (let x = 12; x < 1080; x += 29) fill(x, y, 2, 2, '#ffffff26');
  }
  if (logo) {
    fill(62, top, 58, 60, paper);
    ctx.drawImage(logo, 68, top + 4, 46, 52);
  }
  text('Spwashi', logo ? 140 : 62, top + 46, serif(53), paper);
  text('STUDIO  /  USD ESTIMATES', 370, top + 36, mono(23), light, 356);
  const heading = wrap(ctx, title, 650, tall ? 84 : 78, 2, serif);
  heading.lines.forEach((line, i) => text(line, 59,
    start - (tall ? 64 : 34) - (heading.lines.length - i - 1) * heading.size, serif(heading.size), paper, 650));
  rosette(ctx, 876, tall ? 314 : 145, tall ? 115 : 108, seed,
    ink, accent, light, offer.tiers[1].icon);
  fill(0, start, 1080, end - start, paper);
  offer.tiers.forEach(({ tier, price, detail, label, icon }, i) => {
    const y = start + i * rowHeight;
    const color = ['#a9e2cb', light, accent][i];
    if (i) fill(62, y - 1, right - 62, 2, ink + '4d');
    const middle = y + rowHeight / 2;
    ctx.save();
    ctx.translate(108, middle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, 2 * Math.PI);
    ctx.fill();
    ctx.scale(2.3, 2.3);
    ctx.translate(-12, -12);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.stroke(new Path2D(markPath(icon)));
    ctx.restore();
    const x = 187;
    text('0' + (i + 1) + '  /  ' + tier.toUpperCase(), x, middle - (tall ? 64 : 42), mono(tall ? 31 : 26), ink);
    text(label, x - 2, middle + (tall ? 8 : 13), serif(tall ? 57 : 49), ink, right - x - 265);
    ctx.textAlign = 'right';
    text(price, right, middle + (tall ? 8 : 13), serif(tall ? 76 : 70), ink, 224);
    ctx.textAlign = 'left';
    text((i ? '+ ' : '') + detail, x, middle + (tall ? 69 : 56), '500 ' + (tall ? 38 : 33) + 'px system-ui, sans-serif', ink, right - x);
  });
  const qr = offerQr(offer.url);
  const unit = tall ? 6 : 5;
  const side = (qr.length + 8) * unit;
  const base = end + (tall ? 52 : 23);
  drawQr(ctx, qr, 62, base, unit);
  const x = 62 + side + 42;
  text('^compare[' + offer.id + ']', x, base + 46, mono(30), light);
  text('Scan to remix', x - 2, base + (tall ? 135 : 123), serif(68), paper, right - x);
  text('Choose your own budget.', x, base + (tall ? 189 : 167), '500 34px system-ui, sans-serif', paper, right - x);
  text(offer.url.split('#')[0].replace('https://', ''), x, base + (tall ? 255 : 220), mono(31), light, right - x);
  if (tall) {
    for (let i = 0; i < 36; i++) fill(i * 30, 1830 + (i * 19 + seed) % 50, 11, 96, accent);
  }
}

export function drawOfferCard(canvas, offer, { vertical, palette, title, logo }) {
  const { skills, range } = offer;
  const { code, url } = cardLink(skills);
  const matrix = offerQr(url);
  const [ink, accent, light] = palettes[palette];
  const tall = Boolean(vertical);
  canvas.width = 1080;
  canvas.height = tall ? 1920 : 1080;
  canvas.setAttribute('aria-label', `${title}. ${range}. ${code}. Scan or enter at spwashi.com/shop.`);
  const ctx = canvas.getContext('2d');
  const mono = (size) => `600 ${size}px "JetBrains Mono", monospace`;
  const serif = (size) => `600 ${size}px Newsreader, Georgia, serif`;
  const line = (text, x, y, color, font, width = 940) => {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.fillText(text, x, y, width);
  };
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const split = tall ? 1220 : 685;
  const top = tall ? 168 : 58;
  const seed = [...code].reduce((v, c) => (v * 31 + c.charCodeAt(0)) % 29, 0);
  rect(0, 0, 1080, canvas.height, ink);
  for (let y = 12; y < split; y += 27) {
    for (let x = 12; x < 1080; x += 27) rect(x, y, 2, 2, '#ffffff25');
  }
  if (tall) {
    for (let i = 0; i < 36; i++) rect(30 * i, 0, 11, 40 + (i * 19 + seed) % 57, accent);
  }
  rect(65, top - 14, 73, 76, paper);
  if (logo) ctx.drawImage(logo, 72, top - 10, 59, 67);
  line('Spwashi', 161, top + 43, paper, serif(61));
  line(skills.length === 1 ? 'STUDIO   /   TOKEN' : 'STUDIO   /   BUNDLE', 628, top + 32, light, mono(28));
  rect(65, top + 91, 944, 2, '#ffffff77');
  const heading = wrap(ctx, title, tall ? 920 : 550, tall ? 108 : 100, 2, serif);
  heading.lines.forEach((row, i) => line(row, 62, top + 124 + heading.size * (.85 + i), paper, serif(heading.size), tall ? 920 : 550));
  rosette(ctx, tall ? 665 : 830, tall ? 765 : 340, tall ? 202 : 151, seed, ink, accent, light, skills.length === 1 ? skills[0].id : 'bundle');
  const detail = skills.length === 1 && skills[0].qty === 1 && skills[0].description
    ? skills[0].description
    : skills.slice(0, 4).map((s) => (s.qty > 1 ? s.qty + ' × ' : '') + s.label).join('  +  ')
      + (skills.length > 4 ? `  +  ${skills.length - 4} more` : '');
  const description = detail.charAt(0).toUpperCase() + detail.slice(1);
  const details = wrap(ctx, description, 930, tall ? 51 : 42, 2, serif);
  details.lines.forEach((row, i) => line(row, 66, split - 64 - (details.lines.length - 1 - i) * (details.size + 7), paper, serif(details.size), 930));
  // Tear line between the poster and the reusable expression.
  rect(0, split, 1080, canvas.height - split, paper);
  for (let x = 0; x < 1080; x += 30) {
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.arc(x, split, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  const summary = range.replace(/ \(includes .*? promotion\)/, '');
  const price = wrap(ctx, summary, 596, 79, 1, serif);
  const base = split + (tall ? 86 : 64);
  line('USD   /   ESTIMATE', 65, base, ink, mono(26));
  price.lines.forEach((text, i) => line(text, 62, base + price.size * (1.1 + i), ink, serif(price.size), 596));
  const amount = skills.filter((s) => s.platform).reduce((sum, s) => sum + s.min * s.qty, 0);
  if (amount) line(`Includes $${amount} in ad spend + report`, 66, base + 124, ink, mono(26), 588);
  const printable = wrap(ctx, code, 596, 34, 3, mono);
  const rows = printable.lines.length > 3 ? [`${skills.length} catalog items`, 'Scan for the full expression'] : printable.lines;
  rows.forEach((row, i) => line(row, 65, base + 177 + 36 * i, ink, mono(printable.size), 595));
  const module = Math.floor(330 / (matrix.length + 8));
  const side = (matrix.length + 8) * module;
  const left = Math.round(836 - side / 2), start = Math.round(split + (tall ? 211 : 187) - side / 2);
  drawQr(ctx, matrix, left, start, module);
  line('spwashi.com/shop', 65, base + 303, ink, mono(34));
  line('SCAN TO EDIT', 728, start + side + 33, ink, mono(26));
  if (tall) {
    rect(64, 1668, 941, 2, ink);
    line('Scan or paste the Spw to build your cart.', 65, 1740, ink, serif(43));
    for (let i = 0; i < 36; i++) rect(i * 30, 1830 + (i * 19 + seed) % 50, 11, 96, ink);
  }
}

// Mount only when requested. A card contains catalog data, never a pasted
// estimate's metadata, private notes, or the visitor's browsing parameters.
export async function showOfferCard(offer) {
  const comparison = !!offer.tiers;
  const dialog = document.createElement('dialog');
  dialog.className = 'offer-print';
  dialog.setAttribute('aria-label', comparison ? 'Share a comparison' : 'Share an offer card');
  dialog.innerHTML = `
    <div class="offer-layout">
      <canvas role="img"></canvas>
      <div class="offer-settings">
        <div class="offer-header">
          <h3>${comparison ? 'Comparison card' : 'Offer card'}</h3>
          <button class="offer-close" type="button">Close ×</button>
        </div>
        <div class="offer-format" role="group" aria-label="Format">
          <button type="button" aria-pressed="true">Square · X</button>
          <button type="button" aria-pressed="false">Tall · TikTok</button>
        </div>
        <details class="offer-style">
          <summary>Headline &amp; colors</summary>
          <label>Headline<input maxlength="42"></label>
          <div class="offer-palette" role="group" aria-label="Ink">
            <button type="button" aria-pressed="true">Midnight</button>
            <button type="button" aria-pressed="false">Pine</button>
            <button type="button" aria-pressed="false">Plum</button>
          </div>
        </details>
        <p>${comparison ? 'All three list prices. The link opens this goal without your cart or budget.' : 'Scan to edit the draft at spwashi.com. Prices refresh when you open it.'}</p>
        <div class="offer-actions">
          <button type="button" class="offer-save" disabled>Download PNG</button>
          <button type="button" class="offer-share" hidden>Share image</button>
          <button type="button" class="offer-copy">Copy caption &amp; link</button>
          <button type="button" class="offer-link">Copy link</button>
        </div>
        <button type="button" class="offer-still">Just the card</button>
        <small>Tap the card to return to these controls.</small>
        <small role="status"></small>
      </div>
    </div>`;
  document.body.append(dialog);
  const find = (selector) => dialog.querySelector(selector);
  const canvas = find('canvas');
  const title = find('input');
  const format = find('.offer-format');
  const palette = find('.offer-palette');
  const save = find('.offer-save');
  const share = find('.offer-share');
  const message = find('[role="status"]');
  const original = comparison ? offer.goal : caption(offer.skills);
  title.value = original;
  const headline = () => title.value.trim() || original;
  const logo = new Image();
  logo.src = '/public/images/logo/spw-mark-sm.svg';
  find('.offer-close').onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  find('.offer-still').onclick = () => {
    dialog.classList.add('offer-only');
    canvas.tabIndex = 0;
    canvas.focus({ preventScroll: true });
  };
  const restore = () => {
    dialog.classList.remove('offer-only');
    canvas.removeAttribute('tabindex');
    find('.offer-still').focus({ preventScroll: true });
  };
  dialog.onclick = (event) => {
    if (dialog.classList.contains('offer-only') && (event.target === canvas || event.target === dialog)) restore();
  };
  dialog.oncancel = (event) => {
    if (!dialog.classList.contains('offer-only')) return;
    event.preventDefault();
    restore();
  };
  canvas.onkeydown = (event) => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      restore();
    }
  };
  dialog.showModal();
  let file, revision = 0;
  const redraw = () => {
    const generation = ++revision;
    save.disabled = share.disabled = true;
    message.textContent = '';
    try {
      const selected = (group) => [...group.children].findIndex(button => button.getAttribute('aria-pressed') === 'true');
      const draw = comparison ? drawComparison : drawOfferCard;
      draw(canvas, offer, {
        title: headline(), vertical: selected(format), palette: selected(palette),
        logo: logo.naturalWidth ? logo : null,
      });
      canvas.toBlob((blob) => {
        if (!dialog.open || generation !== revision) return;
        if (!blob) {
          message.textContent = 'PNG unavailable. Choose Just the card to take a screenshot.';
          return;
        }
        file = new File([blob], `spwashi-${comparison ? offer.id + '-tiers' : offer.skills[0].id}-${canvas.height}.png`, { type: 'image/png' });
        save.disabled = share.disabled = false;
        share.hidden = !navigator.canShare?.({ files: [file] });
      });
    } catch (error) {
      message.textContent = error.message;
    }
  };
  for (const group of [format, palette]) group.onclick = (event) => {
    if (!event.target.matches('button')) return;
    for (const option of group.children) option.setAttribute('aria-pressed', String(option === event.target));
    redraw();
  };
  const url = comparison ? offer.url : cardLink(offer.skills).url;
  find('.offer-link').onclick = (event) => void copySeed(url, event.currentTarget);
  const text = () => comparison ? comparisonText(offer, headline()) : headline() + '\n' + offerText(offer.skills, offer.range);
  find('.offer-copy').onclick = (event) => void copySeed(text(), event.currentTarget);
  save.onclick = () => {
    const link = document.createElement('a');
    link.download = file.name;
    link.href = URL.createObjectURL(file);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  };
  share.onclick = async () => {
    try { await navigator.share({ files: [file], text: text(), title: headline() }); }
    catch (error) { if (error.name !== 'AbortError') message.textContent = 'Download the PNG and copy the caption to share.'; }
  };
  await Promise.allSettled([logo.decode(), document.fonts.load('600 64px Newsreader'), document.fonts.load('600 32px "JetBrains Mono"')]);
  if (!dialog.open) return;
  dialog.oninput = redraw;
  redraw();
}
