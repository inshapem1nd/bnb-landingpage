/* Produktkarten auf Drop 01: Farbe per Punkt, Vorne/Hinten per Knopf, Tippen oder Wischen. */
(function () {
    'use strict';

    const img = document.getElementById('drop-hoodie');
    const card = img.parentElement;
    const sides = Array.from(document.querySelectorAll('[data-side]'));
    const tints = Array.from(document.querySelectorAll('[data-tint]'));
    const link = document.getElementById('view-colours');
    const BG = { black: '#050506', stone: '#3B372D' };
    const SRC = {
        black: { front: '/img/hoodie-schwarz.webp', back: '/img/hoodie-schwarz-back.webp' },
        stone: { front: '/img/hoodie-stone.webp', back: '/img/hoodie-stone-back.webp' }
    };
    let colour = 'black', side = 'front', startX = null;
    Object.values(SRC).forEach(s => Object.values(s).forEach(u => { new Image().src = u; }));

    function render() {
        img.src = SRC[colour][side];
        card.style.setProperty('--tint', BG[colour]);
        sides.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.side === side)));
        tints.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tint === colour)));
        link.href = '/hoodie.html#' + colour;
    }
    const flip = () => { side = side === 'front' ? 'back' : 'front'; render(); };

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
})();
