/* Farbansicht für Hoodie und T-Shirt. Neues Foto pro Farbe: nur die Datei unter img/ austauschen. */
(function () {
    'use strict';

    const stage = document.querySelector('.stage');
    const kind = stage.dataset.product || 'hoodie';
    const ALL = {
        black: { file: 'schwarz', bg: '#050506' },
        stone: { file: 'stone', bg: '#3B372D' },
        khaki: { file: 'khaki', bg: '#2E2D20' },
        dust: { file: 'dust', bg: '#43392C' },
        ecru: { file: 'ecru', bg: '#45402F' },
        cypress: { file: 'cypress', bg: '#252D1D' }
    };
    // Welche Farben es gibt, steht als Farbknöpfe in der Seite
    const COLOURS = Array.from(document.querySelectorAll('[data-colour]')).map(b => {
        const c = ALL[b.dataset.colour], base = '/img/' + kind + '-' + c.file;
        return { key: b.dataset.colour, bg: c.bg, img: base + '.webp', back: base + (kind === 'beanie' ? '-3d.webp' : '-back.webp') };
    });
    const main = document.getElementById('hoodie-main');
    const prev = document.getElementById('hoodie-prev');
    const name = document.getElementById('hoodie-name');
    const buttons = Array.from(document.querySelectorAll('[data-colour]'));
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let current = 0;
    let side = 'front';
    const sides = Array.from(document.querySelectorAll('[data-side]'));
    const src = i => side === 'back' ? COLOURS[i].back : COLOURS[i].img;

    COLOURS.forEach(c => { new Image().src = c.img; if (sides.length) new Image().src = c.back; }); // Beanie: zweite Ansicht ist 3D statt Rückseite

    function turn(next) {
        if (next === side || !sides.length) return;
        side = next;
        main.src = src(current);
        prev.src = src((current + 1) % COLOURS.length);
        sides.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.side === side)));
        if (!calm.matches && main.animate) main.animate([{ transform: 'scaleX(.05)' }, { transform: 'none' }], { duration: 350, easing: 'ease-out' });
    }
    sides.forEach(b => b.addEventListener('click', () => turn(b.dataset.side)));

    function label() {
        const text = window.SITE.t(COLOURS[current].key);
        name.textContent = text;
        main.alt = window.SITE.t(kind) + ', ' + text;
        buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === current)));
    }

    function show(next) {
        if (next === current) return;
        const from = main.getBoundingClientRect(), to = prev.getBoundingClientRect();
        prev.src = src(current);
        main.src = src(next);
        current = next;
        document.body.style.setProperty('--drop-bg', COLOURS[next].bg);
        label();
        if (calm.matches || !main.animate) return;

        [main, prev].forEach(el => el.getAnimations().forEach(a => a.cancel()));
        const opts = { duration: 800, easing: 'cubic-bezier(.2,.8,.2,1)' };
        // Neuer Hoodie fliegt von oben leicht gedreht in die Mitte
        main.animate([{ transform: 'translate(-90px, -' + Math.round(from.height + 80) + 'px) scale(.7) rotate(-12deg)' }, { transform: 'none' }], opts);
        // Vorheriger schrumpft aus der Mitte in die kleine Karte
        const dx = from.left + from.width / 2 - (to.left + to.width / 2);
        const dy = from.top + from.height / 2 - (to.top + to.height / 2);
        prev.animate([{ transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + from.height / to.height + ')' }, { transform: 'none' }], opts);
    }

    buttons.forEach((b, i) => b.addEventListener('click', () => show(i)));

    // Wischen: nach links = nächste Farbe, nach rechts = vorherige
    let startX = null, startY = 0;
    stage.addEventListener('pointerdown', e => { startX = e.isPrimary ? e.clientX : null; startY = e.clientY; });
    addEventListener('pointercancel', () => { startX = null; });
    addEventListener('pointerup', e => {
        if (startX === null) return;
        const dx = e.clientX - startX, dy = e.clientY - startY;
        startX = null;
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && e.target === main) turn(side === 'front' ? 'back' : 'front');
        else if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show((current + (dx < 0 ? 1 : COLOURS.length - 1)) % COLOURS.length);
    });

    document.addEventListener('langchange', label);
    label();
    // Farbe aus der Produktkarte übernehmen (/hoodie.html#stone)
    show(Math.max(0, COLOURS.findIndex(c => '#' + c.key === location.hash)));
})();
