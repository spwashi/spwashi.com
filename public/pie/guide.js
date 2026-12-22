import { loadMechanics, mechanics, standingWords, unlockWords } from './shelf.js';

const query = new URLSearchParams(location.search);
const entries = document.getElementById('entries');
const heading = document.querySelector('h1');
const chapterLink = n => '/play/pie/guide/?chapter=' + n;
const add = (tag, text, fields = {}, parent = entries) => {
    const node = Object.assign(document.createElement(tag), { textContent: text }, fields);
    parent.append(node);
    return node;
};
async function content(name) {
    const res = await fetch('/public/pie/content/' + name + '.json');
    if (!res.ok) throw new Error(name);
    return res.json();
}

async function showChapter(n) {
    const number = String(n).padStart(2, '0');
    const chapter = await content('chapters/' + number);
    heading.textContent = chapter.title;
    add('img', '', { id: 'plate', alt: '', src: '/public/pie/images/cutouts/' + number + '.webp' });
    add('a', 'Carry the pie from chapter ' + n, { href: '/play/pie/?chapter=' + n });
    for (const section of chapter.sections) {
        if (section.title) add('h2', section.title, {
            id: section.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')
        });
        for (const block of section.content || []) {
            if (block.spw) add('code', block.spw);
            const line = block.text || block.gloss;
            if (line) add('p', line.replace(/\{\{([^}]+)\}\}/g, (_, key) => block.slots?.[key]?.variants?.[0] ?? key));
        }
    }
    const nav = add('nav', '', { ariaLabel: 'Chapter' });
    if (n > 1) add('a', 'Previous chapter', { href: chapterLink(n - 1) }, nav);
    if (n < 26) add('a', 'Next chapter', { href: chapterLink(n + 1) }, nav);
}

async function showGuide() {
    const n = Number(query.get('chapter'));
    if (Number.isInteger(n) && n >= 1 && n <= 26) return showChapter(n);
    if (query.get('shelf') === 'unlocks') {
        heading.textContent = 'Unlocks';
        await loadMechanics();
        for (const item of Object.values(mechanics())) {
            add('h2', item.name, { id: item.page });
            add('p', item.says);
            add('p', unlockWords(item) + '. ' + standingWords(item.id));
            add('a', 'Try ' + item.name, { href: '/play/pie/?try=' + item.page });
        }
    } else if (query.get('shelf') === 'almanac') {
        heading.textContent = 'Your almanac';
        const { wonders } = await content('world/almanac');
        let kept = {};
        try { kept = JSON.parse(localStorage.getItem('lore.almanac.v1')) || {}; } catch { /* storage unavailable */ }
        add('p', wonders.filter(w => kept[w.id]).length + ' kept in this browser. Step into a wonder to keep it.');
        for (const w of wonders) {
            add('h2', w.name, { id: 'wonder-' + w.id });
            add('p', kept[w.id] ? 'Kept · ' + w.note : w.hint || w.region);
        }
    } else {
        heading.textContent = 'Chapters';
        const { chapters } = await content('catalog');
        const list = add('ol', '');
        for (const c of chapters) add('a', c.title, { href: chapterLink(c.number) }, add('li', '', {}, list));
    }
}

showGuide().then(() => {
    document.title = heading.textContent + ' · Pie field guide';
    document.getElementById(query.get('entry') || location.hash.slice(1))?.scrollIntoView();
}).catch(() => add('p', 'This page could not load. Try reopening the guide.'));
