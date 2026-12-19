/**
 * Touch intent: a finger's pointerdown is a guess, not a press.
 *
 * On a phone most touches start a scroll. The browser follows the
 * pointerdown with pointercancel when the touch becomes a scroll, or with
 * pointerup when it was a tap. Feedback written on contact (a primed sigil, a
 * root phase, a pulse) restyles the page for a press that never happened, then
 * restyles it again to take the feedback back, on every swipe.
 *
 * deferTouchPress(onPress) wraps a pointerdown handler. Mouse and pen press at
 * once; a touch is held, replayed at pointerup with its original pointerdown
 * event (so handlers keep reading the same target), and dropped at
 * pointercancel.
 *
 *   listenForPress(document, onPointerDown, { signal });
 *
 * Feedback that has to show while a finger is still down (a hold being armed)
 * needs a timer instead; brace-gestures shows a touch press after a short beat
 * for that reason.
 */

export function deferTouchPress(onPress) {
  let pending = null;
  return {
    down(event) {
      if (event.pointerType !== 'touch') {
        onPress(event);
        return;
      }
      pending = event;
    },
    end(event) {
      if (!pending || pending.pointerId !== event.pointerId) return;
      const down = pending;
      pending = null;
      if (event.type === 'pointerup') onPress(down);
    },
    clear() {
      pending = null;
    },
  };
}

export function listenForPress(target, onPress, { signal, capture = true } = {}) {
  const press = deferTouchPress(onPress);
  target.addEventListener('pointerdown', press.down, { capture, signal });
  target.addEventListener('pointerup', press.end, { capture, passive: true, signal });
  target.addEventListener('pointercancel', press.end, { capture, passive: true, signal });
  return press;
}
