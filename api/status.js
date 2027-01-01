// Selbsttest der Kasse, nur außerhalb der Live-Seite. Zeigt nie Schlüssel oder Kundendaten.
const { CATALOG, SIZES, testKey, stripe, storeVariants, findVariant } = require('./_shop');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (process.env.VERCEL_ENV === 'production') return res.status(404).end();
  const out = { stripe: 'missing_or_not_test_key', printful: 'missing_token' };
  try {
    if (testKey()) {
      const r = await stripe('checkout/sessions?limit=1');
      out.stripe = r.status === 200 ? 'ok' : 'error_' + r.status;
    }
    if (process.env.PRINTFUL_API_TOKEN) {
      const variants = await storeVariants();
      out.printful = 'ok';
      out.variants = variants.length;
      out.missing = [];
      for (const [kind, item] of Object.entries(CATALOG)) {
        for (const colour of Object.keys(item.colours)) {
          const miss = (kind === 'beanie' ? ['OS'] : SIZES).filter(s => !findVariant(variants, kind, colour, s));
          if (miss.length) out.missing.push(kind + ' ' + colour + ': ' + miss.join(','));
        }
      }
    }
  } catch (err) {
    out.printful = err.message;
  }
  return res.status(200).json(out);
};
