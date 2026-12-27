/* Hoodie-Karte auf Drop 01: Vorne/Hinten per Knopf, Tippen oder Wischen. */
(function () {
    'use strict';

    const img = document.getElementById('drop-hoodie');
    const buttons = Array.from(document.querySelectorAll('[data-side]'));
    const SRC = { front: '/img/drop01-hoodie.jpg', back: '/img/drop01-hoodie-back.jpg' };
    let side = 'front', startX = null;
    new Image().src = SRC.back;

    function turn(next) {
        side = next;
        img.src = SRC[side];
        buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.side === side)));
    }
    const flip = () => turn(side === 'front' ? 'back' : 'front');

    buttons.forEach(b => b.addEventListener('click', () => turn(b.dataset.side)));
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
})();
