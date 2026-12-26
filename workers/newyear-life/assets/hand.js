// Handing something over: to the clipboard, or to a file on this device.
export async function copy(text, said, done) {
  try {
    await navigator.clipboard.writeText(text);
    said.textContent = done;
  } catch {
    said.textContent = 'This browser would not copy. The link is in the address bar.';
  }
}

export function save(name, type, text) {
  const file = URL.createObjectURL(new Blob([text], { type }));
  Object.assign(document.createElement('a'), { href: file, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(file), 4000);
}
