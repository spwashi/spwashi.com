// Tilt: on a held device the lamp follows how it is tipped, as a drag across
// the picture moves it, and pressing the button again keeps the light there.
// Shared by texture.website and attention.productions; each carries this file
// into its assets byte for byte (scripts/check-workers.mjs holds it so).

/**
 * Where a held device points the lamp: tipping it left or right swings the
 * light across (gamma), tipping it toward or away from the reader moves it up
 * and down (beta), around a comfortable reading tilt of 45°. Both come back in
 * -1..1, as a drag's place across the picture would.
 */
export function tiltVector(beta, gamma, rest = 45) {
  const clamp = (n) => Math.max(-1, Math.min(1, n));
  return { x: clamp((Number(gamma) || 0) / 40), y: clamp(((Number(beta) || rest) - rest) / 35) };
}

/** Whether tilting means anything here: a sensor, and a finger rather than a mouse. */
export const canTilt = (win = globalThis) =>
  Boolean(win?.DeviceOrientationEvent) && Boolean(win.matchMedia?.("(pointer: coarse)").matches);

/**
 * Wires a tilt button. Where tilt can work the button shows; pressed, it asks
 * the reader first where the browser asks, then calls aim(x, y) at most once a
 * frame as the device turns; pressed again it calls keep(); when the page is
 * hidden it calls stop(). say(text, sticky) tells the reader what is
 * happening. Returns { stop } so the page can end it, or null without a button.
 */
export function mountTilt(button, { aim, keep, stop = () => {}, say = () => {} }) {
  if (!button) return null;
  if (canTilt(window)) button.hidden = false;
  let on = null;
  const onTilt = (event) => {
    if (!on || (event.beta == null && event.gamma == null)) return;
    on.at = tiltVector(event.beta, event.gamma);
    if (on.frame) return;
    on.frame = requestAnimationFrame(() => {
      if (!on) return;
      on.frame = 0;
      aim(on.at.x, on.at.y);
    });
  };
  const end = (kept) => {
    if (!on) return;
    window.removeEventListener("deviceorientation", onTilt);
    cancelAnimationFrame(on.frame);
    const moved = Boolean(on.at);
    on = null;
    button.setAttribute("aria-pressed", "false");
    if (kept && moved) keep();
    else stop();
  };
  button.addEventListener("click", async () => {
    if (on) { end(true); return; }
    // Some browsers ask the reader first, and only from a press like this one.
    const ask = window.DeviceOrientationEvent?.requestPermission;
    if (typeof ask === "function") {
      let answer = "denied";
      try { answer = await ask.call(window.DeviceOrientationEvent); } catch { /* treated as a no */ }
      if (answer !== "granted") { say("tilt was not allowed; drag the lamp instead"); return; }
    }
    on = { frame: 0, at: null };
    button.setAttribute("aria-pressed", "true");
    say("tilt to move the lamp · press tilt to keep it", true);
    window.addEventListener("deviceorientation", onTilt);
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) end(false); });
  return { stop: () => end(false) };
}
