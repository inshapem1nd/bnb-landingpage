// Vercel Serverless Function: prüft nach der Zahlung die Stripe-Sitzung und legt bei Printful
// einen ENTWURF an (ohne confirm: keine Produktion, keine Kosten).
// Vor dem Livegang zusätzlich ein Stripe-Webhook nötig, falls Käufer die Seite vorher schließen.
const crypto = require('crypto');
const { CATALOG, testKey, stripe, printful, storeVariants, findVariant } = require('./_shop');

async function draft(session) {
  const externalId = crypto.createHash('sha256').update(session.id).digest('hex').slice(0, 32);
  const known = await printful('orders/@' + externalId);
  if (known.status === 200) return { draft: 'exists' };
  if (known.status !== 404) return { draft: 'failed', detail: 'lookup_' + known.status };

  const variants = await storeVariants();
  const items = [], missing = [];
  for (const line of String(session.metadata.items || '').split(';')) {
    const [kind, colour, size, qty] = line.split(':');
    if (!Object.hasOwn(CATALOG, kind)) continue;
    const v = findVariant(variants, kind, colour, size);
    if (v) items.push({ sync_variant_id: v.id, quantity: Number(qty) });
    else missing.push(kind + ' ' + colour + ' ' + size);
  }
  // Nie eine unvollständige Bestellung anlegen
  if (missing.length || !items.length) return { draft: 'missing', missing };

  const ship = (session.collected_information && session.collected_information.shipping_details) || session.shipping_details || {};
  const a = ship.address || {};
  const made = await printful('orders', {
    external_id: externalId,
    recipient: {
      name: ship.name, address1: a.line1, address2: a.line2 || '', city: a.city, state_code: a.state || '',
      country_code: a.country, zip: a.postal_code, email: session.customer_details && session.customer_details.email,
    },
    items,
  });
  if (made.status === 200) return { draft: 'created' };
  console.error('order: printful error', made.status, JSON.stringify(made.data.error || made.data.result || '').slice(0, 300));
  return { draft: 'failed', detail: 'create_' + made.status };
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!testKey()) return res.status(503).json({ ok: false, error: 'not_configured' });
  const id = String((req.query && req.query.session_id) || '');
  if (!/^cs_test_[A-Za-z0-9]{10,200}$/.test(id)) return res.status(400).json({ ok: false, error: 'invalid_session' });

  try {
    const r = await stripe('checkout/sessions/' + id);
    if (r.status !== 200 || !r.data.metadata || r.data.metadata.shop !== 'inshape') {
      return res.status(404).json({ ok: false, error: 'unknown_session' });
    }
    if (r.data.payment_status !== 'paid') return res.status(200).json({ ok: true, paid: false });
    const result = process.env.PRINTFUL_API_TOKEN
      ? await draft(r.data).catch(err => ({ draft: 'failed', detail: err.message }))
      : { draft: 'failed', detail: 'no_token' };
    return res.status(200).json(Object.assign({ ok: true, paid: true }, result));
  } catch (err) {
    console.error('order: request failed', err && err.message);
    return res.status(502).json({ ok: false, error: 'upstream' });
  }
};
