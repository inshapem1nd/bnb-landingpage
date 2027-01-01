// Vercel Serverless Function: erstellt eine Stripe-Bezahlseite (Testmodus).
// Preise kommen ausschließlich vom Server, nie aus dem Browser.
const { CATALOG, SIZES, SHIPPING_CENTS, COUNTRIES, testKey, stripe } = require('./_shop');

const LOCALES = ['en', 'de', 'fr', 'es'];

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  }
  const host = req.headers.host || '';
  const origin = (/^localhost(:\d+)?$/.test(host) ? 'http://' : 'https://') + host;
  if (req.headers.origin && req.headers.origin !== origin) return res.status(403).json({ ok: false, error: 'forbidden' });
  if (!testKey()) return res.status(503).json({ ok: false, error: 'not_configured' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const items = body && Array.isArray(body.items) ? body.items : [];
  const valid = i => i && Object.hasOwn(CATALOG, i.kind) && Object.hasOwn(CATALOG[i.kind].colours, i.colour) &&
    (i.kind === 'beanie' ? i.size === 'OS' : SIZES.includes(i.size)) && Number.isInteger(i.qty) && i.qty >= 1 && i.qty <= 10;
  if (!items.length || items.length > 15 || !items.every(valid)) return res.status(400).json({ ok: false, error: 'invalid_cart' });

  const form = {
    mode: 'payment',
    locale: LOCALES.includes(body.lang) ? body.lang : 'auto',
    success_url: origin + '/order.html?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: origin + '/drop-01.html',
    'metadata[shop]': 'inshape',
    'metadata[items]': items.map(i => [i.kind, i.colour, i.size, i.qty].join(':')).join(';'),
    'shipping_options[0][shipping_rate_data][type]': 'fixed_amount',
    'shipping_options[0][shipping_rate_data][display_name]': 'Shipping',
    'shipping_options[0][shipping_rate_data][fixed_amount][amount]': SHIPPING_CENTS,
    'shipping_options[0][shipping_rate_data][fixed_amount][currency]': 'eur',
  };
  COUNTRIES.forEach((c, n) => { form['shipping_address_collection[allowed_countries][' + n + ']'] = c; });
  items.forEach((i, n) => {
    const p = 'line_items[' + n + ']';
    const item = CATALOG[i.kind];
    form[p + '[quantity]'] = i.qty;
    form[p + '[price_data][currency]'] = 'eur';
    form[p + '[price_data][unit_amount]'] = item.cents;
    form[p + '[price_data][product_data][name]'] = item.name;
    form[p + '[price_data][product_data][description]'] = item.colours[i.colour] + (i.size === 'OS' ? '' : ' · ' + i.size);
  });

  try {
    const r = await stripe('checkout/sessions', form);
    if (r.status === 200 && r.data.url) return res.status(200).json({ ok: true, url: r.data.url });
    console.error('checkout: stripe error', r.status, r.data.error && r.data.error.message);
  } catch (err) {
    console.error('checkout: request failed', err && err.message);
  }
  return res.status(502).json({ ok: false, error: 'upstream' });
};
