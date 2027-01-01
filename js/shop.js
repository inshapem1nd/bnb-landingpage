/* Shop-Entwurf für Drop 01: Größenwahl, Warenkorb-Symbol und Warenkorb.
   Bezahlen über Stripe (Testmodus), siehe api/checkout.js. */
(function () {
    'use strict';

    const PRICE = { hoodie: 89, tshirt: 35, beanie: 29 };               // in Euro, Endpreis (Kleinunternehmer)
    const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL']; // vor dem Verkauf mit Printful abgleichen
    const FILE = { black: 'schwarz', stone: 'stone', khaki: 'khaki', dust: 'dust', ecru: 'ecru', cypress: 'cypress' };
    const ONE = 'OS';                                        // Einheitsgröße (Beanie)
    const sizesOf = kind => kind === 'beanie' ? [ONE] : SIZES;
    const sizeName = size => size === ONE ? t('one_size') : size;
    const KEY = 'cart';
    const t = key => window.SITE.t(key);
    const $ = (sel, root) => (root || document).querySelector(sel);
    const el = html => { const x = document.createElement('template'); x.innerHTML = html.trim(); return x.content.firstChild; };
    const english = () => document.documentElement.lang === 'en';
    const money = v => english() ? '€' + v.toFixed(2) : v.toFixed(2).replace('.', ',') + ' €';

    const valid = i => i && i.kind in PRICE && i.colour in FILE && sizesOf(i.kind).includes(i.size) && i.qty > 0 && i.qty < 100;
    let cart = [];
    function load() {
        try { const c = JSON.parse(localStorage.getItem(KEY) || '[]'); cart = Array.isArray(c) ? c.filter(valid) : []; }
        catch (e) { cart = []; }
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* privater Modus */ } }

    /* ---------- Größentabelle ---------- */
    // Herstellermaße in cm, flach gemessen: halbe Brustweite, Länge, Ärmel (mit Muster prüfen)
    const CHART = {
        hoodie: [[59.1, 59.7, 50.8], [61, 64.1, 55.2], [64.8, 67.3, 57.2], [69.2, 69.9, 59.1], [74.3, 73, 59.7], [78.7, 75.6, 59.7], [83.8, 78.1, 59.7]],
        tshirt: [[47.5, 65, 21], [49.5, 69, 22.5], [53.5, 73, 24], [56.5, 75, 24.5], [59.5, 77, 25], [63.5, 79, 25.5], [67.5, 81, 26]]
    };
    function sizeChart(kind, parent) {
        const box = el('<details class="chart"><summary></summary><table><thead><tr><th></th><th></th><th></th><th></th></tr></thead><tbody></tbody></table><p></p></details>');
        CHART[kind].forEach((row, n) => {
            const tr = $('tbody', box).insertRow();
            [SIZES[n], ...row].forEach(v => { tr.insertCell().textContent = v; });
        });
        parent.appendChild(box);
        return () => {
            $('summary', box).textContent = t('size_chart');
            ['size', 'chest', 'length', 'sleeve'].forEach((k, n) => { box.querySelectorAll('th')[n].textContent = t(k); });
            $('p', box).textContent = t('chart_note');
            CHART[kind].forEach((row, n) => row.forEach((v, c) => {
                $('tbody', box).rows[n].cells[c + 1].textContent = english() ? String(v) : String(v).replace('.', ',');
            }));
        };
    }

    /* ---------- Aufklappbare Größenwahl ---------- */
    const pickers = [];
    function picker(empty) {
        const box = el('<div class="size"><button type="button" class="size-btn" aria-expanded="false"><span></span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="size-list" role="group" hidden></div></div>');
        const btn = $('.size-btn', box), label = $('span', btn), list = $('.size-list', box);
        const p = {
            box: box, value: null,
            open(on) {
                if (on) pickers.forEach(o => o !== p && o.open(false));
                list.hidden = !on;
                btn.setAttribute('aria-expanded', String(on));
            },
            render() {
                label.textContent = p.value ? t('size') + ': ' + p.value : t(empty);
                list.setAttribute('aria-label', t('size'));
                Array.from(list.children).forEach(b => b.setAttribute('aria-pressed', String(b.textContent === p.value)));
            },
            focus() { btn.focus(); }
        };
        SIZES.forEach(s => {
            const b = el('<button type="button" aria-pressed="false"></button>');
            b.textContent = s;
            b.addEventListener('click', () => { p.value = s; p.open(false); p.render(); btn.focus(); });
            list.appendChild(b);
        });
        btn.addEventListener('click', () => p.open(list.hidden));
        box.addEventListener('keydown', e => { if (e.key === 'Escape' && !list.hidden) { e.stopPropagation(); p.open(false); btn.focus(); } });
        pickers.push(p);
        return p;
    }
    document.addEventListener('click', e => pickers.forEach(p => { if (!p.box.contains(e.target)) p.open(false); }));

    /* ---------- Warenkorb-Symbol in der Leiste ---------- */
    const icon = el('<button type="button" class="nav-cart" aria-haspopup="dialog"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg><span class="nav-count" hidden></span></button>');
    $('.nav-actions').prepend(icon);

    /* ---------- Warenkorb ---------- */
    const back = el('<div class="cart-backdrop" hidden></div>');
    const sheet = el('<div class="cart" role="dialog" aria-modal="true" aria-labelledby="cart-title" hidden><div class="cart-top"><h2 id="cart-title"></h2><button type="button" class="nl-close cart-close">×</button></div><p class="cart-empty"></p><ul class="cart-items"></ul><div class="cart-sum"><span></span><span></span></div><button type="button" class="btn cart-pay"></button><p class="cart-note" role="status" hidden></p></div>');
    document.body.append(back, sheet);
    let isOpen = false, locked = [];

    function openCart(on) {
        if (on === isOpen) return;
        isOpen = on;
        sheet.hidden = back.hidden = !on;
        $('.cart-note', sheet).hidden = true;
        document.documentElement.classList.toggle('no-scroll', on);
        if (on) {
            locked = Array.from(document.body.children).filter(c => c !== sheet && c !== back && !c.inert);
            locked.forEach(c => { c.inert = true; });
            $('.cart-close', sheet).focus({ preventScroll: true });
        } else {
            locked.forEach(c => { c.inert = false; });
            icon.focus({ preventScroll: true });
        }
    }
    icon.addEventListener('click', () => {
        const menu = $('#menu');
        if (menu && !menu.hidden) $('#menu-btn').click();
        openCart(true);
    });
    back.addEventListener('click', () => openCart(false));
    $('.cart-close', sheet).addEventListener('click', () => openCart(false));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') openCart(false); });
    const pay = $('.cart-pay', sheet), note = $('.cart-note', sheet);
    pay.addEventListener('click', () => {
        pay.disabled = true;
        note.hidden = true;
        fetch('/api/checkout', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ lang: document.documentElement.lang, items: cart })
        }).then(r => r.json()).then(data => {
            if (!data.ok || !data.url) throw new Error(data.error);
            location.assign(data.url);
        }).catch(() => { pay.disabled = false; note.hidden = false; });
    });

    function change(index, by) {
        const item = cart[index];
        item.qty = Math.min(99, item.qty + by);
        if (item.qty < 1) cart.splice(index, 1);
        save(); render();
        const next = $('.cart-items [data-index="' + index + '"][data-by="' + by + '"]', sheet);
        (next || $('.cart-close', sheet)).focus({ preventScroll: true });
    }

    function render() {
        const count = cart.reduce((n, i) => n + i.qty, 0);
        const badge = $('.nav-count', icon);
        badge.textContent = count;
        badge.hidden = !count;
        icon.setAttribute('aria-label', t('cart') + ' (' + count + ')');
        $('#cart-title', sheet).textContent = t('cart');
        $('.cart-close', sheet).setAttribute('aria-label', t('close'));
        $('.cart-empty', sheet).textContent = t('cart_empty');
        $('.cart-empty', sheet).hidden = !!count;
        const list = $('.cart-items', sheet);
        list.textContent = '';
        cart.forEach((item, n) => {
            const li = el('<li><img alt="" width="76" height="86"><div><b></b><span></span><div class="cart-qty"><button type="button" data-by="-1">−</button><em></em><button type="button" data-by="1">+</button></div></div><strong></strong></li>');
            $('img', li).src = '/img/' + item.kind + '-' + FILE[item.colour] + '.webp';
            $('b', li).textContent = t(item.kind);
            $('span', li).textContent = t(item.colour) + ' · ' + sizeName(item.size);
            $('em', li).textContent = item.qty;
            $('strong', li).textContent = money(PRICE[item.kind] * item.qty);
            li.querySelectorAll('[data-by]').forEach(b => {
                const by = Number(b.dataset.by);
                b.dataset.index = n;
                b.setAttribute('aria-label', t(by > 0 ? 'qty_more' : 'qty_less'));
                b.addEventListener('click', () => change(n, by));
            });
            list.appendChild(li);
        });
        const sum = $('.cart-sum', sheet);
        sum.hidden = !count;
        sum.children[0].textContent = t('subtotal');
        sum.children[1].textContent = money(cart.reduce((s, i) => s + PRICE[i.kind] * i.qty, 0));
        pay.hidden = !count;
        pay.textContent = t('checkout');
        $('.cart-note', sheet).textContent = t('pay_error');
    }

    /* ---------- Kaufen auf der Produktkarte und der Farbseite ---------- */
    const buyers = [];
    function buyer(kind, colour, wrap, withPrice) {
        const one = sizesOf(kind)[0] === ONE;
        const size = one
            ? { value: ONE, box: el('<p class="one-size"></p>'), render() { this.box.textContent = t('one_size'); } }
            : picker(withPrice ? 'size' : 'choose_size');
        const add = el('<button type="button" class="btn shop-add"></button>');
        add.addEventListener('click', () => {
            if (!size.value) { setTimeout(() => { size.open(true); size.focus(); }); return; }
            const item = { kind: kind, colour: colour(), size: size.value };
            const same = cart.find(i => i.kind === item.kind && i.colour === item.colour && i.size === item.size);
            if (same) same.qty = Math.min(99, same.qty + 1);
            else cart.push(Object.assign(item, { qty: 1 }));
            save(); render(); openCart(true);
        });
        wrap.append(size.box, add);
        buyers.push(() => {
            size.render();
            add.textContent = t('add_cart');
            if (withPrice) add.appendChild(document.createElement('small')).textContent = money(PRICE[kind]);
        });
    }

    // Produktkarten auf Drop 01
    document.querySelectorAll('.product[data-product]').forEach(product => {
        const kind = product.dataset.product;
        const wrap = el('<div class="shop"><div class="shop-price"><strong></strong><span></span></div></div>');
        product.appendChild(wrap);
        buyer(kind, () => $('[data-tint][aria-pressed="true"]', product).dataset.tint, wrap, false);
        if (CHART[kind]) buyers.push(sizeChart(kind, wrap));
        buyers.push(() => { $('strong', wrap).textContent = money(PRICE[kind]); $('.shop-price span', wrap).textContent = t('price_note'); });
    });

    // Farbseite: Größe und Warenkorb ersetzen den Listen-Knopf
    const stage = $('.stage');
    if (stage) {
        const panel = $('.stage-panel', stage);
        const wrap = el('<div class="shop-row"></div>');
        const join = $('[data-join]', panel);
        if (join) join.hidden = true;
        panel.appendChild(wrap);
        buyer(stage.dataset.product || 'hoodie', () => $('[data-colour][aria-pressed="true"]', stage).dataset.colour, wrap, true);
        const kind = stage.dataset.product || 'hoodie';
        if (CHART[kind]) {
            const holder = el('<div class="wrap chart-wrap"></div>');
            $('.more').before(holder);
            buyers.push(sizeChart(kind, holder));
        }
    }

    const all = () => { buyers.forEach(f => f()); render(); };
    document.addEventListener('langchange', all);
    addEventListener('pageshow', e => { if (e.persisted) { pay.disabled = false; load(); render(); } });
    load();
    all();
})();
