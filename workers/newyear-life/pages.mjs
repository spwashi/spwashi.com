// Prints newyear.life's pages from the words in year.mjs. The front page is
// written by hand; everything else here is a plain file a reader without
// JavaScript, or a crawler, gets whole.
import { SOCIAL_IMAGE_VERSION } from '../lib/http.js';
import { icsLine, icsText } from './assets/card.js';
import { lightOn, sayLight } from './light.mjs';
import { BETWEEN, BOON, CHECKED, MONTHS, NEW_YEARS, REASONS, SUMMARY, TABLE, YEAR } from './year.mjs';

export const ORIGIN = 'https://newyear.life';
const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const link = ([href, words]) => `<a href="${esc(href)}">${esc(words)}</a>`;
const list = (items, tag = 'ul') => `<${tag}>${items.map((item) => `<li>${item}</li>`).join('')}</${tag}>`;
const sources = (pairs) => (pairs?.length ? `<details class="sources"><summary>Where this comes from</summary>${list(pairs.map(link))}</details>` : '');

export const DOORS = [
  ['/', 'Twelve breaths'],
  ['/#card', 'Fold the year'],
  ['/year/', 'The year'],
  ['/boon/', 'Pass one on'],
  ['/table/', 'Set a table'],
  ['/summary/', 'Twelve lines'],
  ['/reasons/', 'Reasons'],
  ['/between/', 'Between places'],
];
export const doors = (here) => `<nav class="doors" aria-label="newyear.life">${DOORS.map(([href, words]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ''}>${words}</a>`).join('')}</nav>`;

/** The month doors on the front page: each month with its habit. */
export const monthDoors = () => `<ol class="months">${MONTHS.map((month, i) => `<li><a href="/${month.slug}/" data-month="${i + 1}"><b>${month.name}</b> ${esc(month.practice)}</a></li>`).join('')}</ol>`;

const page = ({ address, title, description, picture = `/share.jpg?v=${SOCIAL_IMAGE_VERSION}`, pictureAlt = 'A paper card open at its fold, with rows of small gold marks lined up between its two faces.', name, body, scripts = [], kind = 'room' }) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#0d1f22">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="canonical" href="${ORIGIN}${address}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="newyear.life">
  <meta property="og:title" content="${esc(name)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${ORIGIN}${address}">
  <meta property="og:image" content="${ORIGIN}${picture}">
  <meta property="og:image:alt" content="${esc(pictureAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="stylesheet" href="/fold.css">
  <link rel="stylesheet" href="/rooms.css">
${scripts.map((src) => `  <script type="module" src="${src}"></script>\n`).join('')}</head>
<body>
  <main class="${kind}">
    <p class="home"><a href="/">newyear.life</a></p>
${body}
    ${doors(address)}
    <footer>
      <a href="https://spwashi.com/newyear/">The year this came from</a>
      <a href="https://spwashi.com/">Made by Spwashi</a>
    </footer>
  </main>
</body>
</html>
`;

// --- the light ---------------------------------------------------------------

const DAY = 21;
const lights = MONTHS.map((_, i) => lightOn(YEAR, i + 1, DAY));
/** The sun's path over Chicago on the 21st of each month, this month's drawn dark. Width is hours of light; height is how high the sun stands at noon. */
export const arcs = (index) => {
  const path = ({ minutes, noon }, name) => {
    const half = Math.round((minutes / 1440) * 190 * 10) / 10;
    return `<path class="${name}"${name === 'now' ? ' pathLength="1"' : ''} d="M${200 - half} 118A${half} ${Math.round(noon * 1.45)} 0 0 1 ${200 + half} 118"/>`;
  };
  const now = lights[index];
  return `<svg viewBox="60 0 280 128" role="img" aria-label="The sun’s path on ${MONTHS[index].name} ${DAY}, among the paths of the other eleven months.">${lights.map((light, i) => (i === index ? '' : path(light, 'other'))).join('')}<path class="ground" d="M64 118H336"/>${path(now, 'now')}<circle class="sun" cx="200" cy="${118 - Math.round(now.noon * 1.45)}" r="8" data-half="${Math.round((now.minutes / 1440) * 1900) / 10}" data-high="${Math.round(now.noon * 1.45)}" data-minutes="${now.minutes}"/></svg>`;
};

/** The window on the front page: every month's path in one sky, a sun, and the dark it lifts. walk.js moves them. */
export const sky = () => {
  const path = ({ minutes, noon }) => {
    const [half, high] = [Math.round((minutes / 1440) * 1900) / 10, Math.round(noon * 1.45)];
    return `<path pathLength="1" stroke-dashoffset="1" data-half="${half}" data-high="${high}" d="M${200 - half} 118A${half} ${high} 0 0 1 ${200 + half} 118"/>`;
  };
  const round = (id, color, stops) => `<radialGradient id="${id}" gradientUnits="${id === 'light' ? 'userSpaceOnUse' : 'objectBoundingBox'}">${stops.map(([at, opacity]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}</radialGradient>`;
  return `<div id="sky" class="sky ${MONTHS[0].slug}" aria-hidden="true"><div class="window"><svg viewBox="60 -36 280 190" preserveAspectRatio="xMidYMid slice"><defs>${round('light', '#061417', [[0, 0.94], [1, 0.95]])}${round('glow', '#ffd98f', [[0, 0.75], [1, 0]])}</defs><rect x="-60" y="-120" width="520" height="360" fill="url(#light)"/><g id="paths">${lights.map(path).join('')}</g><circle id="halo" cx="100" cy="118" r="34" fill="url(#glow)" opacity="0.35"/><circle id="sun" cx="100" cy="118" r="8"/><rect x="-60" y="118" width="520" height="120" fill="#061417"/></svg></div></div>`;
};
/** What walk.js reads, and what anyone can read without it. */
export const questions = () => `<ol id="questions">${MONTHS.map((m, i) => `<li data-slug="${m.slug}" data-minutes="${lights[i].minutes}"><b>${m.name}</b> <span>${esc(m.look)}</span></li>`).join('')}</ol>`;

// --- the rooms ---------------------------------------------------------------

/** Whole sentences that fit in a search result. */
const brief = (...sentences) => {
  let text = '';
  for (const sentence of sentences.flatMap((words) => words.match(/[^.?!]+[.?!]+/g) ?? [])) {
    if (`${text} ${sentence.trim()}`.trim().length > 158) break;
    text = `${text} ${sentence.trim()}`.trim();
  }
  return text;
};
const around = (i) => MONTHS[(i + 12) % 12];

const month = (m, i) => page({
  address: `/${m.slug}/`,
  title: `${m.name}: what to notice, plant, share and write · newyear.life`,
  name: `${m.name}. ${m.wish}`,
  description: brief(m.wish, m.notice, m.share),
  picture: `/share/${m.slug}.jpg?v=${SOCIAL_IMAGE_VERSION}`,
  pictureAlt: `A paper card for ${m.name}. ${m.wish}`,
  scripts: ['/day.js'],
  body: `    <article>
      <header class="opened ${m.slug}">
        <div class="window" aria-hidden="true"></div>
        <div class="hinge" aria-hidden="true"></div>
        <div class="wish">
          <p class="practice">${esc(m.practice)}</p>
          <h1>${m.name}</h1>
          <p class="boon">${esc(m.wish)}</p>
          <figure>${arcs(i)}<figcaption>${m.name} ${DAY}: ${sayLight(lights[i].minutes)} of light in Chicago.</figcaption></figure>
          <button type="button" id="breath">Hold to breathe in</button>
        </div>
      </header>
      <div class="parts">
        <section><h2>Notice</h2><p>${esc(m.notice)}</p></section>
        <section><h2>Tend</h2><p>${esc(m.tend)}</p><p><b>On a windowsill.</b> ${esc(m.sill)}</p></section>
        <section><h2>Share</h2><p>${esc(m.share)}</p><p>${link(['/table/', 'Set a table'])} or ${link([`/boon/#${m.slug}`, 'pass this wish on'])}</p></section>
        <section><h2>Write</h2><p>${esc(m.write)}</p><p>${link([`/summary/#${m.slug}`, `Write ${m.name}’s line`])}</p></section>
      </div>
      <section class="slip">
        <p class="practice">${esc(m.day.kind ?? 'Someone’s new year')}</p>
        <h2>${esc(m.day.name)}</h2>
        <p>${esc(m.day.text)}</p>${m.day.link ? `\n        <p>${link(m.day.link)}</p>` : ''}
      </section>
      ${sources(m.sources)}
    </article>
    <nav class="turn" aria-label="Other months">
      <a rel="prev" href="/${around(i - 1).slug}/"><span>Before</span> ${around(i - 1).name}</a>
      <a rel="next" href="/${around(i + 1).slug}/"><span>After</span> ${around(i + 1).name}</a>
      <p>These are northern gardens. South of the equator, this season is on the page for ${link([`/${around(i + 6).slug}/`, around(i + 6).name])}.</p>
    </nav>`,
});

const year = () => page({
  address: '/year/',
  title: `Thirteen new years in ${YEAR}, and a wish for every month · newyear.life`,
  name: 'Thirteen new years',
  description: 'If January didn’t take, there are twelve more. When each new year falls in 2027, and a wish, a garden job and a question for every month.',
  scripts: ['/today.js'],
  body: `    <header>
      <h1>Thirteen new years</h1>
      <p>If January didn’t take, there are twelve more.</p>
    </header>
    <ol class="pleats">${MONTHS.map((m, i) => `
      <li><a href="/${m.slug}/" data-month="${i + 1}"><span class="swatch ${m.slug}" aria-hidden="true"></span><b>${m.name}</b><span>${esc(m.wish)}</span></a></li>`).join('')}
    </ol>
    <section class="words words--one">
      <h2>When each one falls in ${YEAR}</h2>
      <table>
        <tbody>${NEW_YEARS.map(([when, name, slug]) => `
          <tr><th scope="row">${esc(when)}</th><td>${slug ? link([`/${slug}/`, name]) : esc(name)}</td></tr>`).join('')}
        </tbody>
      </table>
    </section>
    <section class="words words--one">
      <h2>One wish a month, on your calendar</h2>
      <p>A note arrives on the first of each month with the wish, something to tend and something to share. It repeats every year.</p>
      <p><a href="webcal://newyear.life/year.ics">Subscribe</a> or <a href="/year.ics" download>save the file</a>.</p>
    </section>`,
});

const reasons = () => page({
  address: '/reasons/',
  title: 'Reasons to notice a day, give thanks, write and share · newyear.life',
  name: 'Reasons',
  description: 'Reasons to notice a day, say thank you, write it down and share it. The first time, it’s dinner. The second time, it’s a tradition.',
  body: `    <header>
      <h1>Reasons</h1>
      <p>Take one. It’s enough to start.</p>
    </header>
    <div class="reasons">${REASONS.map((group) => `
      <section id="${group.id}"><h2>${esc(group.title)}</h2>${list(group.lines.map(esc))}<p>${link(group.door)}</p>${sources(group.sources)}</section>`).join('')}
    </div>`,
});

const between = () => page({
  address: '/between/',
  title: 'Between places: a wish for the time between homes · newyear.life',
  name: `${BETWEEN.title}. ${BETWEEN.wish}`,
  description: `${BETWEEN.lede} ${BETWEEN.wish} A first meal, a day to keep, and a fire that was carried.`,
  body: `    <header class="slip">
      <h1>${esc(BETWEEN.title)}</h1>
      <p class="boon">${esc(BETWEEN.wish)}</p>
      <p>${esc(BETWEEN.lede)}</p>
    </header>
    <div class="parts">${BETWEEN.parts.map(([id, title, words, door]) => `
      <section id="${id}"><h2>${esc(title)}</h2><p>${esc(words)}</p>${door ? `<p>${link(door)}</p>` : ''}</section>`).join('')}
    </div>
    <section class="slip" id="fire">
      <h2>${esc(BETWEEN.fire[0])}</h2>
      <p>${esc(BETWEEN.fire[1])}</p>
    </section>
    ${sources(BETWEEN.sources)}`,
});

const boon = () => page({
  address: '/boon/',
  title: 'Pass one on: say thanks and send a wish in a link · newyear.life',
  name: BOON.title,
  description: 'Write down something that reached you and wish something onward. Whoever gets it can pass one on too. Nothing is stored.',
  scripts: ['/boon.js'],
  body: `    <header>
      <h1 id="heading">${esc(BOON.title)}</h1>
      <p id="lede">${esc(BOON.lede)}</p>
    </header>
    <form id="boon" class="maker" data-state="writing" autocomplete="off">
      <div id="asks" class="asks">
        <label for="thanks">What reached you <input id="thanks" required maxlength="140"></label>
        <label for="wish">What you wish onward <textarea id="wish" rows="2" required maxlength="140"></textarea></label>
        <details>
          <summary>Take a month’s wish</summary>
          <ul id="wishes" class="found">${MONTHS.map((m) => `<li><button type="button">${esc(m.wish)}</button></li>`).join('')}</ul>
        </details>
        <label for="from">From <input id="from" maxlength="140"></label>
      </div>
      <div class="sheet" aria-label="The wish" role="group">
        <svg id="rings" class="rings" aria-hidden="true"></svg>
        <h2 id="shown-wish">${esc(MONTHS[0].wish)}</h2>
        <p data-part hidden>What reached me first: <i id="shown-thanks"></i></p>
        <p data-part hidden>From <span id="shown-from"></span></p>
        <p data-part hidden><span id="shown-hands"></span></p>
      </div>
      <div class="acts" id="send">
        <button class="main" type="submit">Copy the link</button>
        <button type="button" id="return">Bring it back in a year</button>
      </div>
      <div class="acts" id="answer" hidden>
        <button class="main" type="button" id="onward">Pass one on</button>
        <button type="button" id="keep">Bring it back in a year</button>
      </div>
      <p id="said" class="said" role="status"></p>
      <noscript><p>This page needs JavaScript to make a link. Paper doesn’t: write what reached you, write the wish, and hand it to someone.</p></noscript>
    </form>
    <section class="words words--one">
      <p>${esc(BOON.note)}</p>
    </section>`,
});

const table = () => page({
  address: '/table/',
  title: 'Set a table: a dinner invitation in a link · newyear.life',
  name: TABLE.title,
  description: 'Pick a dish, a day and a question for the table. You get a link to send and a calendar note. Nothing is stored.',
  scripts: ['/table.js'],
  body: `    <header>
      <h1 id="heading">${esc(TABLE.title)}</h1>
      <p id="lede">${esc(TABLE.lede)}</p>
    </header>
    <form id="table" class="maker" data-state="writing" autocomplete="off">
      <div id="asks" class="asks">
        <label for="dish">What we’re eating <input id="dish" required maxlength="140"></label>
        <div class="pair">
          <label for="day">Day <input type="date" id="day" required></label>
          <label for="time">Time <input type="time" id="time" value="18:00"></label>
        </div>
        <label for="bring">Please bring <input id="bring" maxlength="140" value="a chair"></label>
        <label for="ask">A question for the table <input id="ask" maxlength="140" list="questions"></label>
        <datalist id="questions">${MONTHS.map((m) => `<option value="${esc(m.write)}">`).join('')}</datalist>
        <label for="from">From <input id="from" maxlength="140"></label>
      </div>
      <div class="sheet" aria-label="The invitation" role="group">
        <p class="practice">Come and eat</p>
        <h2 id="shown-dish">Something warm</h2>
        <p id="shown-when"></p>
        <p data-part hidden>Please bring <span id="shown-bring"></span></p>
        <p data-part hidden><i id="shown-ask"></i></p>
        <p data-part hidden>From <span id="shown-from"></span></p>
      </div>
      <div class="acts" id="send">
        <button class="main" type="submit">Copy the invitation</button>
        <button type="button" id="calendar">Put it on my calendar</button>
      </div>
      <div class="acts" id="answer" hidden>
        <button class="main" type="button" id="keep">Put it on my calendar</button>
        <button type="button" id="own">Set a table of your own</button>
      </div>
      <p id="said" class="said" role="status"></p>
      <noscript><p>This page needs JavaScript to make a link. Paper doesn’t: write the dish, the day and the question, and hand it over.</p></noscript>
    </form>
    <section class="words words--one">
      <p>${esc(TABLE.note)}</p>
    </section>`,
});

const summary = () => page({
  address: '/summary/',
  title: 'Write a year-end summary in twelve lines · newyear.life',
  name: SUMMARY.title,
  description: 'One line for each month, with a question to start it. Paste old notes and they sort themselves by month. Print it, save it or fold it into a link.',
  scripts: ['/summary.js'],
  body: `    <header>
      <h1>${esc(SUMMARY.title)}</h1>
      <p>${esc(SUMMARY.lede)}</p>
    </header>
    <form id="lines" class="maker" autocomplete="off">
      <div class="asks">
        <label for="which" class="which">The year <input type="number" id="which" min="1900" max="2200" value="${YEAR - 1}"></label>
        <details>
          <summary>Start from notes you already have</summary>
          <label for="notes">Paste anything with dates in it: a journal, a list, photo captions, commit messages. <textarea id="notes" rows="6" spellcheck="false"></textarea></label>
          <button type="button" id="sort">Sort it by month</button>
        </details>
        <ol class="lines">${MONTHS.map((m) => `
          <li id="${m.slug}"><label for="line-${m.slug}"><b>${m.name}</b> ${esc(m.look)}</label><textarea id="line-${m.slug}" rows="2" maxlength="140"></textarea><ul class="found" aria-label="From your notes"></ul></li>`).join('')}
        </ol>
      </div>
      <div class="sheet sheet--year" aria-label="The year so far" role="group">
        <h2 id="shown-year">${YEAR - 1}</h2>
        <dl>${MONTHS.map((m) => `<div data-empty><dt>${m.name}</dt><dd id="shown-${m.slug}"></dd></div>`).join('')}</dl>
      </div>
      <div class="acts">
        <button class="main" type="button" id="copy">Copy the words</button>
        <button type="button" id="file">Save a text file</button>
        <button type="button" id="print">Print it</button>
        <button type="button" id="link">Copy the link</button>
      </div>
      <p id="said" class="said" role="status"></p>
      <noscript><p>This page needs JavaScript to keep your lines. Paper doesn’t: write the twelve months down the side and one line beside each.</p></noscript>
    </form>
    <section class="words words--one">
      <p>${esc(SUMMARY.note)}</p>
      <p>When it’s done, ${link(['/#card', 'fold the year'])}, or read it out loud at ${link(['/table/', 'a table'])}.</p>
    </section>`,
});

// --- the files around them ---------------------------------------------------

/** Twelve notes that come back every year, one on the first of each month. */
export const calendar = () => [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//newyear.life//year//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:newyear.life',
  ...MONTHS.flatMap((m, i) => {
    const mm = String(i + 1).padStart(2, '0');
    return [
      'BEGIN:VEVENT', `UID:${m.slug}@newyear.life`, `DTSTAMP:${CHECKED.replaceAll('-', '')}T000000Z`,
      `DTSTART;VALUE=DATE:${YEAR}${mm}01`, `DTEND;VALUE=DATE:${YEAR}${mm}02`, 'RRULE:FREQ=YEARLY', 'TRANSP:TRANSPARENT',
      `SUMMARY:${icsText(m.wish)}`,
      `DESCRIPTION:${icsText([m.tend, m.share, m.write, `${ORIGIN}/${m.slug}/`].join('\n\n'))}`,
      `URL:${ORIGIN}/${m.slug}/`, 'END:VEVENT',
    ];
  }),
  'END:VCALENDAR',
].map(icsLine).join('\r\n') + '\r\n';

export const ADDRESSES = ['/', '/year/', ...MONTHS.map((m) => `/${m.slug}/`), '/boon/', '/table/', '/summary/', '/reasons/', '/between/'];

export const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ADDRESSES.map((address) => `  <url><loc>${ORIGIN}${address}</loc><lastmod>${CHECKED}</lastmod></url>`).join('\n')}
</urlset>
`;

export const llms = () => `# newyear.life

> A wish for every month, things to tend and share, and five small tools. The words people write stay in their own links: nothing is stored.

## Tools
- [The year in twelve breaths](${ORIGIN}/): one breath for each month behind you, as long as its daylight, each with one question
- [Fold the year](${ORIGIN}/#card): write what you're leaving and what you're carrying, and open it on a day you choose
- [Pass one on](${ORIGIN}/boon/): write down something that reached you and wish something onward
- [Set a table](${ORIGIN}/table/): a dinner invitation that travels in a link
- [The year in twelve lines](${ORIGIN}/summary/): a year-end summary, one line a month; dated notes sort themselves

## Reading
- [The year](${ORIGIN}/year/): thirteen new years in ${YEAR}, with dates
- [Reasons](${ORIGIN}/reasons/): to notice a day, to say thank you, to write it down, to share it
- [Between places](${ORIGIN}/between/): a wish for anyone between one home and the next
- [Calendar](${ORIGIN}/year.ics): one note a month, every year

## Months
${MONTHS.map((m) => `- [${m.name}](${ORIGIN}/${m.slug}/): ${m.wish}`).join('\n')}
`;

/** Every printed page as [file, text]. */
export const pages = () => [
  ...MONTHS.map((m, i) => [`${m.slug}/index.html`, month(m, i)]),
  ['year/index.html', year()], ['reasons/index.html', reasons()], ['between/index.html', between()], ['boon/index.html', boon()],
  ['table/index.html', table()], ['summary/index.html', summary()],
];
