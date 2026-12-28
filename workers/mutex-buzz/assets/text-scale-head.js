// Before the page paints: restore kept text scale and control-fit density on <html>, so nothing shifts when scripts arrive.
(() => {
  try {
    const step = localStorage.getItem("set.text-scale/1");
    if (["70", "80", "90", "110", "120"].includes(step)) document.documentElement.setAttribute("data-text-scale", step);
    const fit = localStorage.getItem("set.ui-fit/1");
    if (fit === "compact" || fit === "roomy") document.documentElement.setAttribute("data-ui-fit", fit);
  } catch {
    // Storage refused: the page opens at 100% / auto fit.
  }
})();
