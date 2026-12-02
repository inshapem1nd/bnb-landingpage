// Vercel Serverless Function: Newsletter-Anmeldung (Brevo Double-Opt-In)
// Der API-Key liegt NUR als Environment Variable in Vercel (BREVO_API_KEY), nie im Code.
//
// Benötigte Environment Variables (Vercel -> Project -> Settings -> Environment Variables):
//   BREVO_API_KEY      geheimer API-Key (v3) aus Brevo
//   BREVO_LIST_ID      Zahl, ID der Kontaktliste (z. B. "Drop 01")
//   BREVO_TEMPLATE_ID  Zahl, ID der Double-Opt-In-Mail-Vorlage
//   BREVO_REDIRECT_URL Seite nach Klick auf den Bestätigungslink (z. B. https://inshapemind.de/confirmed.html)

const ALLOWED_ORIGINS = [
  'https://inshapemind.de',
  'https://www.inshapemind.de',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  }

  // Nur Anfragen von der eigenen Seite (und Vercel-Previews dieses Projekts) zulassen
  const origin = req.headers.origin || '';
  const okOrigin =
    ALLOWED_ORIGINS.includes(origin) ||
    /^https:\/\/bnb-landingpage[a-z0-9-]*\.vercel\.app$/.test(origin) ||
    /^https?:\/\/localhost(:\d+)?$/.test(origin);
  if (origin && !okOrigin) {
    return res.status(403).json({ ok: false, error: 'forbidden' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  // Honeypot: Bots füllen das versteckte Feld aus -> still "erfolgreich" antworten
  if (body.website) return res.status(200).json({ ok: true });

  const email = String(body.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return res.status(400).json({ ok: false, error: 'invalid_email' });
  }

  const { BREVO_API_KEY, BREVO_LIST_ID, BREVO_TEMPLATE_ID, BREVO_REDIRECT_URL } = process.env;
  if (!BREVO_API_KEY || !BREVO_LIST_ID || !BREVO_TEMPLATE_ID || !BREVO_REDIRECT_URL) {
    console.error('subscribe: missing environment variables');
    return res.status(500).json({ ok: false, error: 'not_configured' });
  }

  try {
    const r = await fetch('https://api.brevo.com/v3/contacts/doubleOptinConfirmation', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'content-type': 'application/json',
        'api-key': BREVO_API_KEY,
      },
      body: JSON.stringify({
        email,
        includeListIds: [Number(BREVO_LIST_ID)],
        templateId: Number(BREVO_TEMPLATE_ID),
        redirectionUrl: BREVO_REDIRECT_URL,
      }),
    });

    // 201 = Bestätigungs-Mail wird verschickt. 204 = Kontakt aktualisiert.
    if (r.status === 201 || r.status === 204) {
      return res.status(200).json({ ok: true });
    }

    const text = await r.text();
    console.error('subscribe: brevo error', r.status, text.slice(0, 300));
    // Bereits bestätigter Kontakt: dem Besucher nichts verraten, wie Erfolg behandeln
    if (r.status === 400 && /already/i.test(text)) {
      return res.status(200).json({ ok: true });
    }
    return res.status(502).json({ ok: false, error: 'upstream' });
  } catch (err) {
    console.error('subscribe: request failed', err && err.message);
    return res.status(502).json({ ok: false, error: 'upstream' });
  }
};
