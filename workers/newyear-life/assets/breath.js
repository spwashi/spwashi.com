// One breath, drawn as one day: the sun comes up while you breathe in, waits at
// noon for as long as you hold, and sets when you let go.
//
// A day here is a number from 0 (sunrise) through 0.5 (noon) to 1 (sunset). It
// only goes forward. Let go early and the sun carries on over the top from
// wherever it was, at the speed it had, so a short breath has no jolt in it.

/** Milliseconds of breath for each hour of daylight: about six seconds in December, ten and a half in June. */
export const PACE = 700;
/** A press shorter than this is a tap, and a tap is one whole breath at the day's own pace. */
export const TAP = 300;

/** How long a day of this many minutes takes to breathe, in milliseconds. Out is longer than in. */
export const breathOf = (minutes) => ({ rise: (minutes / 60) * PACE * 0.42, set: (minutes / 60) * PACE * 0.58 });

/** How high the sun is, 0 to 1. */
export const heightOf = (day) => Math.sin(Math.PI * Math.min(1, Math.max(0, day)));

const part = (s) => Math.min(1, Math.max(0, s));
/** Sunrise to noon, still at both ends. */
export const rising = (s) => { const t = part(s); return 0.5 * t * t * (3 - 2 * t); };
/** The speed of that climb, per unit of s. */
export const climb = (s) => { const t = part(s); return 3 * t * (1 - t); };
/** From wherever the sun was, at the speed it had, down to sunset. */
export const setting = (from, speed, s) => {
  const t = part(s);
  const start = Math.min(Math.max(0, speed), 3 * (1 - from));
  return (2 * t ** 3 - 3 * t ** 2 + 1) * from + (t ** 3 - 2 * t ** 2 + t) * start + (3 * t ** 2 - 2 * t ** 3);
};

/** The twelve months behind someone, oldest first. A month counts once it is half over. */
export function monthsBehind(now = new Date()) {
  const last = now.getMonth() - (now.getDate() > 15 ? 0 : 1);
  return Array.from({ length: 12 }, (_, i) => (last + 1 + i + 12) % 12);
}

/**
 * The breath itself. Nothing runs between breaths.
 * `draw(day, phase)` is called while the sun moves; `turn(phase)` when it changes:
 * in, noon, out, rest. A breath that was only a scroll ends in `gone`.
 */
export function makeBreath({ minutes, draw, turn }) {
  let phase = 'rest';
  let since = 0;
  let from = 0;
  let speed = 0;
  let held = false;
  let day = 0;
  const now = () => performance.now();
  const enter = (next) => { phase = next; since = now(); turn(next); };

  const letGo = () => {
    const { rise, set } = breathOf(minutes());
    from = day;
    speed = phase === 'in' ? climb((now() - since) / rise) * (set / rise) : 0;
    enter('out');
    requestAnimationFrame(step);
  };

  function step() {
    const { rise, set } = breathOf(minutes());
    if (phase === 'in') {
      const s = (now() - since) / rise;
      day = rising(s);
      draw(day, phase);
      if (s < 1) requestAnimationFrame(step);
      else if (held) enter('noon');
      else letGo();
    } else if (phase === 'out') {
      const s = (now() - since) / set;
      day = setting(from, speed, s);
      draw(day, phase);
      if (s < 1) requestAnimationFrame(step);
      else enter('rest');
    }
  }

  return {
    get phase() { return phase; },
    press() {
      if (phase !== 'rest') return false;
      held = true;
      day = 0;
      enter('in');
      requestAnimationFrame(step);
      return true;
    },
    release() {
      if (!held) return;
      held = false;
      if (phase === 'noon' || (phase === 'in' && now() - since >= TAP)) letGo();
    },
    /** The press turned out to be a scroll: take it back. */
    cancel() {
      if (!held) return;
      if (phase === 'in' && now() - since < TAP) { held = false; day = 0; enter('gone'); phase = 'rest'; } else this.release();
    },
  };
}

/** Lets a button, and anything else named, be held: by finger, mouse, key, or a screen reader's click. */
export function holdable(button, breath, places = []) {
  let key = null;
  const down = (event) => {
    if (event.button || !event.isPrimary) return;
    if (breath.press()) event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  for (const place of [button, ...places]) {
    place.addEventListener('pointerdown', down);
    place.addEventListener('pointerup', () => breath.release());
    place.addEventListener('pointercancel', () => breath.cancel());
    place.addEventListener('contextmenu', (event) => { if (breath.phase !== 'rest') event.preventDefault(); });
  }
  button.addEventListener('keydown', (event) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (!event.repeat && breath.press()) key = event.key;
  });
  button.addEventListener('keyup', (event) => {
    if (event.key === ' ') event.preventDefault();
    if (event.key === key) { key = null; breath.release(); }
  });
  button.addEventListener('blur', () => { key = null; breath.release(); });
  // A click with no press behind it comes from assistive software. It gets a whole breath.
  button.addEventListener('click', (event) => { if (event.detail === 0 && breath.press()) breath.release(); });
}
