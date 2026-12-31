/* Produktkarten auf Drop 01: Farbe per Punkt, Vorne/Hinten per Knopf, Tippen oder Wischen. */
(function () {
    'use strict';

    const COLOURS = {
        black: { file: 'schwarz', bg: '#050506' },
        stone: { file: 'stone', bg: '#3B372D' },
        khaki: { file: 'khaki', bg: '#2E2D20' },
        dust: { file: 'dust', bg: '#43392C' },
        ecru: { file: 'ecru', bg: '#45402F' },
        cypress: { file: 'cypress', bg: '#252D1D' }
    };

    document.querySelectorAll('[data-product]').forEach(product => {
        const kind = product.dataset.product;
        const img = product.querySelector('.photo img');
        const card = img.parentElement;
        const sides = Array.from(product.querySelectorAll('[data-side]'));
        const tints = Array.from(product.querySelectorAll('[data-tint]'));
        const link = product.querySelector('.btn-glass');
        const src = (c, s) => '/img/' + kind + '-' + COLOURS[c].file + (s === 'back' ? '-back' : '') + '.webp';
        let colour = 'black', side = 'front', startX = null;
        tints.forEach(b => (sides.length ? ['front', 'back'] : ['front']).forEach(s => { new Image().src = src(b.dataset.tint, s); }));

        function render() {
            img.src = src(colour, side);
            card.style.setProperty('--tint', COLOURS[colour].bg);
            sides.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.side === side)));
            tints.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tint === colour)));
            if (link) link.href = '/' + kind + '.html#' + colour; // Beanie hat keine Farbseite
        }
        const flip = () => { if (!sides.length) return; side = side === 'front' ? 'back' : 'front'; render(); };

        sides.forEach(b => b.addEventListener('click', () => { side = b.dataset.side; render(); }));
        tints.forEach(b => b.addEventListener('click', () => { colour = b.dataset.tint; render(); }));
        img.style.touchAction = 'pan-y';
        img.draggable = false;
        img.addEventListener('pointerdown', e => { startX = e.clientX; });
        img.addEventListener('pointercancel', () => { startX = null; });
        img.addEventListener('pointerup', e => {
            if (startX === null) return;
            const dx = Math.abs(e.clientX - startX);
            startX = null;
            if (dx < 8 || dx > 40) flip();
        });
        render();
    });
})();
