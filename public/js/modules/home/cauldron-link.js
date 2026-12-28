// The cover link can be pressed before the idle cauldron mounts.
// Once enhanced, the shared dialog handler owns subsequent clicks.
const link = document.querySelector('.home-cauldron');
link?.addEventListener('click', async function openCoverCauldron(event) {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  link.removeEventListener('click', openCoverCauldron);
  if (link.hasAttribute('aria-haspopup')) return;
  event.preventDefault();
  try {
    const { initCauldron } = await import('../../interface/composition.js');
    initCauldron();
    const { openCauldronDialog } = await import('../../interface/cauldron/chrome.js');
    openCauldronDialog(link);
  } catch {
    window.location.hash = link.hash;
  }
});
