/* Sprache, Menü, Newsletter-Pop-up und Einblendungen. Läuft auf jeder Seite. */
(function () {
    'use strict';

    const { langs, texts } = window.I18N;
    const store = {
        get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
        set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* privater Modus */ } }
    };
    const $ = (sel, root) => (root || document).querySelector(sel);
    const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

    // Alte Links der früheren One-Page-Seite weiterleiten
    const onHome = document.body.dataset.page === 'home';
    if (onHome && (location.hash === '#impressum' || location.hash === '#datenschutz')) {
        location.replace('/' + location.hash.slice(1) + '.html');
        return;
    }

    /* ---------- Sprache ---------- */
    let lang = 'en';
    const t = key => texts[key][langs.indexOf(lang)];

    function applyLang(next) {
        lang = next;
        document.documentElement.lang = lang;
        $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
        $$('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
        ['alt', 'aria-label', 'placeholder'].forEach(attr => {
            $$('[data-i18n-' + attr + ']').forEach(el => el.setAttribute(attr, t(el.getAttribute('data-i18n-' + attr))));
        });
        $$('[data-lang-block]').forEach(el => { el.hidden = el.dataset.langBlock !== lang; });
        $$('[data-lang-code]').forEach(el => { el.textContent = lang.toUpperCase(); });
        $$('[data-set-lang]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.setLang === lang)));
        const title = document.body.dataset.title;
        if (title) document.title = t(title).replace(/<br>/g, ' ') + ' – INSHAPE MIND';
        document.dispatchEvent(new CustomEvent('langchange'));
    }
    window.SITE = { t: t };

    /* ---------- Vorübergehend: Kollektionsbild vergleichen mit /?kollektion=a oder b ---------- */
    const pick = new URLSearchParams(location.search).get('kollektion');
    if (onHome && (pick === 'a' || pick === 'b')) {
        const teaser = $('.teaser');
        teaser.classList.add('teaser-photo', 'teaser-' + pick);
        teaser.insertAdjacentHTML('afterbegin', `<img src="/img/kollektion-${pick}.jpg" alt="" width="1024" height="688">`);
        teaser.insertAdjacentHTML('beforeend', '<span class="design-note" data-i18n="design_preview"></span>');
    }

    /* ---------- Menü und Pop-up ins Dokument setzen ---------- */
    const links = [['home', '/'], ['drop', '/drop-01.html'], ['blueprint', '/blueprint.html'], ['about', '/about.html'], ['picks', '/picks.html']];
    document.body.insertAdjacentHTML('beforeend', `
        <div class="menu" id="menu" role="dialog" aria-modal="true" data-i18n-aria-label="menu" hidden>
            <div class="wrap">
                <nav class="menu-list card glass">
                    ${links.map(([k, href]) => `<a href="${href}"${document.body.dataset.page === k ? ' aria-current="page"' : ''}><span data-i18n="nav_${k}"></span><span aria-hidden="true">→</span></a>`).join('')}
                </nav>
                <div class="menu-langs card glass" role="group" data-i18n-aria-label="change_lang">
                    ${langs.map(l => `<button type="button" data-set-lang="${l}" lang="${l}">${l.toUpperCase()}</button>`).join('')}
                </div>
            </div>
        </div>
        <div class="nl-backdrop" id="nl-backdrop" hidden></div>
        <div class="nl" id="nl" role="dialog" aria-modal="true" aria-labelledby="nl-title" hidden>
            <div class="nl-top"><span>DROP 01</span><button type="button" class="nl-close" id="nl-close" data-i18n-aria-label="close">×</button></div>
            <form id="nl-form" novalidate>
                <h2 id="nl-title" data-i18n="nl_title"></h2>
                <p class="nl-sub" data-i18n="nl_sub"></p>
                <label for="nl-email" data-i18n="nl_email"></label>
                <input type="email" id="nl-email" name="email" autocomplete="email" inputmode="email" required aria-describedby="nl-error" data-i18n-placeholder="nl_placeholder">
                <input type="text" id="nl-hp" name="website" class="nl-hp" tabindex="-1" autocomplete="off" aria-hidden="true">
                <p class="nl-error" id="nl-error" role="alert" hidden></p>
                <button type="submit" class="btn" id="nl-submit" data-i18n="nl_button"></button>
                <p class="nl-consent"><span data-i18n="nl_consent"></span> <a href="/datenschutz.html" data-i18n="nl_privacy"></a></p>
            </form>
            <div id="nl-ok" role="status" tabindex="-1" hidden>
                <h2 data-i18n="nl_ok_title"></h2>
                <p class="nl-sub" data-i18n="nl_ok_sub"></p>
            </div>
        </div>`);

    const saved = store.get('lang');
    const browser = (navigator.language || 'en').slice(0, 2).toLowerCase();
    applyLang(langs.includes(saved) ? saved : langs.includes(browser) ? browser : 'en');
    $$('[data-set-lang]').forEach(b => b.addEventListener('click', () => { store.set('lang', b.dataset.setLang); applyLang(b.dataset.setLang); updateMenuLabel(); }));

    // Alles außer den genannten Elementen für Tastatur und Screenreader sperren
    function isolate(keep) {
        Array.from(document.body.children).forEach(el => { el.inert = keep ? !keep.includes(el) : false; });
        document.documentElement.classList.toggle('no-scroll', !!keep);
    }

    /* ---------- Menü ---------- */
    const header = $('.site-header'), menu = $('#menu'), menuBtn = $('#menu-btn'), langBtn = $('#lang-btn');
    function updateMenuLabel() {
        menuBtn.textContent = t(menu.hidden ? 'menu' : 'close');
        menuBtn.setAttribute('aria-expanded', String(!menu.hidden));
    }
    function toggleMenu(open, focusEl) {
        menu.hidden = !open;
        isolate(open ? [header, menu] : null);
        updateMenuLabel();
        if (focusEl) focusEl.focus();
    }
    menuBtn.addEventListener('click', () => toggleMenu(menu.hidden));
    langBtn.addEventListener('click', () => toggleMenu(true, $('[aria-pressed="true"]', menu)));
    updateMenuLabel();

    /* ---------- Newsletter-Pop-up ---------- */
    const KEY_DISMISS = 'nl_dismissed_at', KEY_DONE = 'nl_done', SNOOZE = 14 * 24 * 60 * 60 * 1000;
    const nl = $('#nl'), backdrop = $('#nl-backdrop'), form = $('#nl-form'), email = $('#nl-email'), hp = $('#nl-hp'),
        err = $('#nl-error'), submit = $('#nl-submit'), ok = $('#nl-ok');
    let nlOpen = false, lastFocus = null, errKey = null;

    if (document.body.dataset.page === 'confirmed') store.set(KEY_DONE, '1');

    function openNl() {
        if (nlOpen) return;
        nlOpen = true;
        lastFocus = document.activeElement;
        nl.hidden = backdrop.hidden = false;
        isolate([nl, backdrop]);
        requestAnimationFrame(() => { nl.classList.add('show'); backdrop.classList.add('show'); });
        // Auf Touch-Geräten nicht ins Feld springen, sonst klappt sofort die Tastatur auf
        (matchMedia('(pointer: coarse)').matches || form.hidden ? $('#nl-close') : email).focus({ preventScroll: true });
    }
    function closeNl() {
        if (!nlOpen) return;
        nlOpen = false;
        nl.classList.remove('show'); backdrop.classList.remove('show');
        isolate(null);
        setTimeout(() => { if (!nlOpen) nl.hidden = backdrop.hidden = true; }, 250);
        if (ok.hidden) store.set(KEY_DISMISS, String(Date.now()));
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    function setError(key) {
        errKey = key;
        err.hidden = !key;
        err.textContent = key ? t(key) : '';
        email.setAttribute('aria-invalid', String(key === 'nl_err_invalid'));
        if (key === 'nl_err_invalid') email.focus();
    }
    function setLoading(on) {
        submit.disabled = on;
        submit.classList.toggle('loading', on);
        submit.textContent = t(on ? 'nl_loading' : 'nl_button');
    }
    document.addEventListener('langchange', () => { if (errKey) err.textContent = t(errKey); });

    $$('[data-join]').forEach(b => b.addEventListener('click', openNl));
    $('#nl-close').addEventListener('click', closeNl);
    backdrop.addEventListener('click', closeNl);
    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        if (nlOpen) closeNl();
        else if (!menu.hidden) toggleMenu(false, menuBtn);
    });

    form.addEventListener('submit', async e => {
        e.preventDefault();
        setError(null);
        const value = email.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) { setError('nl_err_invalid'); return; }
        setLoading(true);
        try {
            const res = await fetch('/api/subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: value, website: hp.value, lang: lang })
            });
            if (res.status === 400) { setError('nl_err_invalid'); return; }
            if (!res.ok) throw new Error('http ' + res.status);
            form.hidden = true; ok.hidden = false;
            nl.setAttribute('aria-label', t('nl_ok_title')); nl.removeAttribute('aria-labelledby');
            ok.focus({ preventScroll: true });
            store.set(KEY_DONE, '1');
        } catch (e2) {
            setError('nl_err_generic');
        } finally {
            setLoading(false);
        }
    });

    // Automatisch einmal bei ca. 35 % Scroll, 14 Tage Ruhe nach dem Schließen (wie bisher)
    const dismissed = parseInt(store.get(KEY_DISMISS) || '0', 10);
    const quiet = store.get(KEY_DONE) || (dismissed && Date.now() - dismissed < SNOOZE);
    if (!quiet && !document.body.hasAttribute('data-no-popup')) {
        const onScroll = () => {
            const max = document.documentElement.scrollHeight - innerHeight;
            if (max < 200 || scrollY / max <= 0.35 || !menu.hidden) return;
            removeEventListener('scroll', onScroll);
            if (!store.get(KEY_DISMISS) || dismissed) openNl();
        };
        addEventListener('scroll', onScroll, { passive: true });
    }
    // Alte Links: /?nl=1 und /#drop öffnen das Pop-up
    if (onHome && (/[?&]nl=1\b/.test(location.search) || location.hash === '#drop')) openNl();

    /* ---------- Zurück-Pfeil: vorherige Seite, bei direktem Einstieg die Startseite (href) ---------- */
    const back = $('.nav-back');
    if (back) back.addEventListener('click', e => {
        if (history.length > 1 && document.referrer.startsWith(location.origin + '/')) {
            e.preventDefault();
            history.back();
        }
    });

    /* ---------- Videos: TikTok und Instagram erst nach dem Antippen laden ---------- */
    const videos = $$('.video');
    const closeVideo = box => {
        const frame = $('iframe', box);
        if (!frame) return;
        frame.remove(); // beendet auch Wiedergabe und Ton
        box.classList.remove('playing');
    };
    videos.forEach(box => {
        const play = $('.video-play', box);
        const close = $('.video-close', box);
        play.addEventListener('click', () => {
            videos.forEach(closeVideo); // nie zwei Videos gleichzeitig
            const frame = document.createElement('iframe');
            frame.src = box.dataset.embed;
            frame.title = play.getAttribute('aria-label');
            frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
            frame.referrerPolicy = 'strict-origin-when-cross-origin';
            box.classList.add('playing');
            play.after(frame);
            close.focus({ preventScroll: true });
            box.scrollIntoView({ block: 'start' }); // Schließen-Knopf immer sichtbar
        });
        close.addEventListener('click', () => {
            closeVideo(box);
            play.focus({ preventScroll: true });
            box.scrollIntoView({ block: 'nearest' });
        });
    });

    /* ---------- Dezente Einblendungen (nur unterhalb des sichtbaren Bereichs) ---------- */
    if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const io = new IntersectionObserver(entries => entries.forEach(en => {
            if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
        }), { rootMargin: '0px 0px -40px' });
        $$('[data-reveal]').forEach(el => {
            if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('reveal'); io.observe(el); }
        });
    }
})();
