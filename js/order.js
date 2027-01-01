/* Seite nach der Bezahlung: Zahlung serverseitig prüfen, dann Warenkorb leeren. */
(function () {
    'use strict';
    const title = document.getElementById('order-title');
    const sub = document.getElementById('order-sub');
    const test = document.getElementById('order-test');
    const show = (key, subKey) => {
        title.dataset.i18n = key;
        title.textContent = window.SITE.t(key);
        sub.dataset.i18n = subKey;
        sub.textContent = window.SITE.t(subKey);
    };
    const id = new URLSearchParams(location.search).get('session_id') || '';
    fetch('/api/order?session_id=' + encodeURIComponent(id))
        .then(r => r.json())
        .then(data => {
            if (!data.ok || !data.paid) { show('order_open', 'order_open_sub'); return; }
            show('order_ok', 'order_ok_sub');
            try { localStorage.removeItem('cart'); } catch (e) { /* privater Modus */ }
            // Nur für die Testphase, vor dem Livegang entfernen
            test.textContent = 'Test · Printful: ' + data.draft + (data.missing ? ' (' + data.missing.join(', ') + ')' : '') + (data.detail ? ' (' + data.detail + ')' : '');
        })
        .catch(() => show('order_open', 'order_open_sub'));
})();
