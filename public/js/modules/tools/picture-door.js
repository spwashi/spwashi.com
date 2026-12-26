/**
 * picture-door.js — a way from any scan or render on the site into a packet.
 *
 * Point at one of the creator's pictures, reach it by keyboard, or tap it, and a
 * small tag offers to make a picture from it. The tag opens the packet on
 * /tools/midjourney/ with that picture already in its box: a scan is drawn from,
 * a ground is taken for its surface.
 *
 * One tag serves the whole page. It lies over the picture's corner and is out of
 * the flow, so nothing moves when it comes or goes, and nothing is written into
 * a page, or loaded for it, until someone asks. The bench drops a name its shelf does not know; the
 * test holds every picture this file can offer to that shelf.
 */

const SHELVES = Object.freeze(['folios', 'primes', 'pads', 'cutouts', 'panels', 'grounds', 'scraps']);
const TIER = /-(?:thumb|display|hero|scan|large|square|full)$/;
const SMALLEST = 140;

export const PICTURE_SELECTOR = SHELVES.map((shelf) => `figure img[src*="/images/assets/${shelf}/"]`).join(', ');

/** '/public/images/assets/cutouts/cutout-boat-display.webp?v=2' → { id: 'cutout-boat', seat: 'like' } */
export function readPicture(src = '') {
  const found = String(src).match(/\/images\/assets\/([a-z]+)\/([^/?#]+)\.[a-z0-9]+(?:[?#]|$)/i);
  if (!found || !SHELVES.includes(found[1])) return null;
  return { id: found[2].replace(TIER, ''), seat: found[1] === 'grounds' ? 'of' : 'like' };
}

export const doorAddress = ({ id, seat }) => `/tools/midjourney/?${seat}=${encodeURIComponent(id)}#packet`;

/** Where the picture itself lies, inside its frame's padding and any room `contain` leaves around it. */
function paintedBox(image) {
  const box = image.getBoundingClientRect();
  const style = getComputedStyle(image);
  const inset = (side) => (parseFloat(style[`padding${side}`]) || 0) + (parseFloat(style[`border${side}Width`]) || 0);
  let right = inset('Right');
  let bottom = inset('Bottom');
  let width = box.width - right - inset('Left');
  let height = box.height - bottom - inset('Top');
  if (image.naturalWidth && image.naturalHeight && style.objectFit === 'contain') {
    const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    right += (width - image.naturalWidth * scale) / 2;
    bottom += (height - image.naturalHeight * scale) / 2;
    width = image.naturalWidth * scale;
    height = image.naturalHeight * scale;
  }
  return { width, height, right: box.right - right, bottom: box.bottom - bottom };
}

export function initPictureDoor(doc = document, first = null) {
  const leaving = new AbortController();
  const { signal } = leaving;
  const door = doc.createElement('a');
  door.className = 'picture-door';
  door.dataset.spwOverlay = 'door';
  door.textContent = 'Make a picture from this';
  // The figure takes a press as the start of a hold and captures the pointer, which would swallow this link's click.
  door.addEventListener('pointerdown', (event) => event.stopPropagation(), { signal });
  let at = null;

  const leave = () => { door.remove(); at = null; };

  function offer(target) {
    const figure = target?.closest?.('figure');
    if (!figure || figure === at) return;
    const image = target.closest('img') || figure.querySelector('img');
    const picture = image?.matches(PICTURE_SELECTOR) ? readPicture(image.getAttribute('src')) : null;
    if (!picture || image.closest('button, [data-reference-tray]')) return;
    const drawn = paintedBox(image);
    if (drawn.width < SMALLEST || drawn.height < SMALLEST / 2) return;
    const frame = figure.getBoundingClientRect();
    door.href = doorAddress(picture);
    door.style.setProperty('--door-right', `${Math.round(frame.right - drawn.right)}px`);
    door.style.setProperty('--door-bottom', `${Math.round(frame.bottom - drawn.bottom)}px`);
    figure.append(door);
    at = figure;
  }

  doc.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch') return;
    if (at && !at.contains(event.target)) leave();
    offer(event.target);
  }, { signal, passive: true });
  doc.addEventListener('focusin', (event) => {
    if (at && !at.contains(event.target)) leave();
    offer(event.target);
  }, { signal });
  // A tap brings the tag; a tap elsewhere puts it away. A tap that only scrolled never becomes a click.
  doc.addEventListener('click', (event) => {
    if (event.target === door) return;
    if (at && !at.contains(event.target)) leave();
    offer(event.target);
  }, { signal, passive: true });
  signal.addEventListener('abort', leave, { once: true });
  offer(first || doc.querySelector('figure:hover'));

  return () => leaving.abort();
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'picture-door',
  // The figure someone reached for is what woke this, so it is answered first.
  mount: (ctx) => {
    const host = ctx?.engagements?.get?.('picture-door')?.host;
    ctx?.engagements?.delete?.('picture-door');
    return initPictureDoor(document, host?.isConnected ? host : null);
  },
  describes: 'picture[scan|ground]{offer}<packet> point at a picture of the creator’s to carry it into a packet',
});
