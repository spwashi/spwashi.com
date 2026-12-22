// A cut changes who gets through. The lamp is a separate pass over the print.
const archive = {
    honk: ['Honk mixing board', 'honk-mixing-board', '02'],
    seed: ['Character seed', 'character-seed-lore-land', '1020-12'],
    pie: ['Pie on a legal pad', 'honk-about-a-pie-legal-pad', '0927-16'],
    arrow: ['Teal stripes', 'boon-land-arrows-teal-stripes', '0927-03'],
    graph: ['Honk Bazongas', 'honk-bazongas-graph-paper', '1020-15'],
    stars: ['Lavender asterisks', 'lavender-asterisks-arrows', '1022-01']
};
const cuts = {
    resin: ['ember-market', 'Force', 'Hold two torn sheets just apart. Shine a lamp through the split. How little light will still show the repair?'],
    wing: ['lantern-roof', 'Figure', 'Cut a round hole in a spare sheet. Slide a drawing behind it until you recognize the person from a single mark.'],
    paper: ['notice-desk', 'Faction', 'Interleave two notices in strips. Ask a second reader which order they would follow.'],
    wax: ['baize-canopy', 'Pattern', 'Leave one space in a grid of counters. Move the lamp until a shadow occupies the empty seat.']
};
const width = 1280, height = 1000;
function cover(ctx, img, x, y, w, h) {
    const ratio = Math.max(w / img.width, h / img.height);
    const sw = w / ratio, sh = h / ratio;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

// Work in print coordinates so a bookmarked mix and a PNG have the same cut.
function stencil(kind, t) {
    const path = new Path2D();
    if (t === 1) path.rect(0, 0, width, height);
    else if (!t) return path;
    else if (kind === 'resin') {
        path.moveTo(width, 0);
        for (let i = 0; i <= 50; i++) {
            const tooth = Math.sin(i * 2.4) * 13 + Math.sin(i * .47) * 42 + (i - 25) * 5;
            path.lineTo(width * (1 - t) + tooth * Math.sin(Math.PI * t), i * 20);
        }
        path.lineTo(width, height);
        path.closePath();
    } else if (kind === 'wing') {
        path.arc(670, 458, 885 * t, 0, 2 * Math.PI);
    } else if (kind === 'paper') {
        for (let i = 0; i < 12; i++) {
            const y = height / 12;
            path.rect(0, y * (i + (i % 2 ? 1 - t : 0)), width, y * t);
        }
    } else {
        for (let row = -1; row < 7; row++) {
            for (let col = -1; col < 9; col++) {
                if (row === 3 && col === 3 && t <= .8) continue;
                const radius = 116 * Math.sqrt(row === 3 && col === 3 ? (t - .8) * 5 : t);
                for (let k = 0; k < 6; k++) {
                    const x = 174 * col + 85 + radius * Math.cos(k * Math.PI / 3);
                    const y = 201 * row + (col % 2) * 100.5 + radius * Math.sin(k * Math.PI / 3);
                    if (k) path.lineTo(x, y);
                    else path.moveTo(x, y);
                }
                path.closePath();
            }
        }
    }
    return path;
}

function printMix(ctx, a, b, ground, kind, t, light) {
    ctx.fillStyle = '#302f35';
    ctx.fillRect(0, 0, width, height);
    if (ground) cover(ctx, ground, 0, 0, width, height);
    const gap = ground ? 80 : 0;
    const face = img => cover(ctx, img, gap, gap, width - gap * 2, height - gap * 2);
    ctx.save();
    ctx.shadowColor = '#130a1fcc';
    ctx.shadowBlur = 27;
    ctx.shadowOffsetX = -light * 24;
    ctx.shadowOffsetY = 16;
    face(a);
    ctx.restore();
    const cut = stencil(kind, t);
    ctx.save();
    ctx.clip(cut);
    face(b);
    ctx.restore();
    if (t > 0 && t < 1) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(gap, gap, width - 2 * gap, height - 2 * gap);
        ctx.clip();
        if (ground) {
            // Let the room come through the join. Keep ink and lamp separate.
            const grain = ctx.createPattern(ground, 'repeat');
            grain.setTransform(new DOMMatrix().scale(width / ground.width, height / ground.height));
            ctx.lineWidth = kind === 'paper' ? 18 : 40;
            ctx.strokeStyle = grain;
            ctx.stroke(cut);
        }
        ctx.strokeStyle = '#5c2b288c';
        ctx.lineWidth = 8;
        ctx.stroke(cut);
        ctx.strokeStyle = '#ffe2a2';
        ctx.lineWidth = 3;
        ctx.stroke(cut);
        ctx.restore();
    }
    if (ground && light) {
        // Backlight the paper through the ground. Flat light keeps the scans opaque.
        ctx.save();
        ctx.beginPath();
        ctx.rect(gap, gap, width - gap * 2, height - gap * 2);
        ctx.clip();
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = Math.abs(light) * .57;
        cover(ctx, ground, 0, 0, width, height);
        ctx.restore();
    }
    if (!light) return;
    const x = width * (.5 + .43 * light);
    const lamp = ctx.createRadialGradient(x, 330, 0, x, 330, 1120);
    lamp.addColorStop(0, light < 0 ? '#ffce79ab' : '#9be8ffad');
    lamp.addColorStop(.48, '#ffc77900');
    lamp.addColorStop(1, '#1b1032ed');
    ctx.save();
    ctx.globalAlpha = Math.sqrt(Math.abs(light));
    ctx.globalCompositeOperation = 'hard-light';
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
}

function mount(root) {
    const get = name => root.querySelector('#dj-' + name);
    const canvas = root.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const a = get('a'), b = get('b'), cut = get('cut'), ground = get('ground');
    const fade = get('fade'), light = get('light'), file = get('file');
    const link = get('link'), status = get('status'), save = get('save');
    const params = new URLSearchParams(location.search);
    for (const deck of [a, b]) {
        for (const [id, [title]] of Object.entries(archive)) deck.add(new Option(title, id));
    }
    const valid = (key, table, fallback) => Object.hasOwn(table, params.get(key)) ? params.get(key) : fallback;
    a.value = valid('a', archive, 'honk');
    b.value = valid('b', archive, 'seed');
    cut.value = valid('cut', cuts, 'resin');
    ground.checked = params.get('ground') !== 'off';
    fade.value = params.get('fade') || '43';
    light.value = params.get('light') || '-32';
    root.querySelector('fieldset').hidden = false;
    const cache = new Map();
    let revision = 0;
    let local;
    function image(url) {
        if (!cache.has(url)) {
            const img = new Image();
            img.src = url;
            cache.set(url, img.decode().then(() => img).catch(error => { cache.delete(url); throw error; }));
        }
        return cache.get(url);
    }
    const scan = id => id === 'local' ? local : image('/public/images/assets/folios/folio-' + archive[id][1] + '-hero.webp');
    function source(id) {
        if (id === 'local') return 'Local scan';
        const [title, , key] = archive[id];
        const anchor = document.createElement('a');
        anchor.textContent = title;
        anchor.href = '/design/folios/' + (key.startsWith('10') ? 'october-2026/' : '') + '#folio-' + key;
        return anchor;
    }
    async function render() {
        const n = ++revision;
        const kind = cut.value, t = Number(fade.value), lamp = Number(light.value);
        const [scene, trope, test] = cuts[kind];
        const useGround = ground.checked;
        const blend = (100 - t) + ' A / ' + t + ' B';
        const lighting = lamp ? (lamp < 0 ? 'Amber left ' : 'Blue right ') + Math.abs(lamp) : 'Flat';
        for (const [input, label] of [[fade, blend], [light, lighting]]) {
            input.previousElementSibling.textContent = label;
            input.setAttribute('aria-valuetext', label);
        }
        save.disabled = true;
        link.hidden = true;
        link.removeAttribute('href');
        try {
            const [left, right, edge] = await Promise.all([scan(a.value), scan(b.value),
                useGround ? image('/public/images/play/rpg-wednesday/rpg-' + scene + '.webp') : null]);
            if (n !== revision) return;
            printMix(ctx, left, right, edge, kind, t / 100, lamp / 100);
            canvas.hidden = false;
            root.querySelector('.dj-print img').hidden = true;
            canvas.setAttribute('aria-label', [a.selectedOptions[0].text, b.selectedOptions[0].text,
                cut.selectedOptions[0].text, blend, lighting].join(', '));
            root.querySelector('.dj-actions').hidden = false;
            status.textContent = '';
            save.disabled = false;
            if (b.value !== 'local') {
                link.href = '/topics/craft/?' + new URLSearchParams({a:a.value, b:b.value, cut:kind,
                    fade:fade.value, light:light.value, ground:useGround ? 'on' : 'off'}) + '#visual-dj';
                link.hidden = false;
            }
            get('sources').replaceChildren('A · ', source(a.value), '   /   B · ', source(b.value),
                useGround ? '   /   Midjourney · ' + scene.replace('-', ' ') : '   /   Scans only');
            const sceneLink = document.createElement('a');
            sceneLink.href = '/play/rpg-wednesday/#prop-' + kind;
            sceneLink.textContent = 'Try the scene';
            get('test').replaceChildren(trope + ' · ' + test + ' ', sceneLink);
        } catch {
            if (n === revision) status.textContent = 'Could not read that layer. Choose another scan or reset the mix.';
        }
    }
    for (const control of [a, b, light, fade, ground, cut]) control.addEventListener('input', render);
    file.addEventListener('change', () => {
        const picked = file.files[0];
        if (!picked) return;
        if (local) local.then(bitmap => bitmap.close(), () => {});
        local = createImageBitmap(picked, {resizeWidth: 1600});
        if (!b.querySelector('[value="local"]')) b.add(new Option('Local scan', 'local'));
        b.value = 'local';
        void render();
    });
    save.addEventListener('click', () => {
        const download = document.createElement('a');
        download.download = 'spwashi-' + a.value + '-' + b.value + '-' + cut.value + '.png';
        download.href = canvas.toDataURL('image/png');
        download.click();
    });
    get('reset').addEventListener('click', () => {
        a.value = 'honk'; b.value = 'seed'; cut.value = 'resin';
        light.value = '-32'; fade.value = '43'; ground.checked = true;
        file.value = '';
        b.querySelector('[value="local"]')?.remove();
        local?.then(bitmap => bitmap.close(), () => {});
        local = null;
        void render();
    });
    void render();
}

const desk = document.getElementById('visual-dj');
if (desk && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(events => {
        if (events.some(event => event.isIntersecting)) {
            observer.disconnect();
            mount(desk);
        }
    }, { rootMargin: '180px' });
    observer.observe(desk);
} else if (desk) mount(desk);
