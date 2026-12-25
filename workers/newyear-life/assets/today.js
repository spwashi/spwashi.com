// Marks the month it is, wherever the page lists the months.
const now = new Date().getMonth() + 1;
for (const place of document.querySelectorAll(`[data-month="${now}"]`)) place.setAttribute('aria-current', 'date');
