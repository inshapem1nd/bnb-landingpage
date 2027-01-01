// Gemeinsame Teile der Kasse (Datei mit "_" wird von Vercel nicht als eigene Adresse veröffentlicht).
// Benötigte Environment Variables: STRIPE_SECRET_KEY (nur Testschlüssel), PRINTFUL_API_TOKEN.

const CATALOG = {
  hoodie: { name: 'INSHAPE MIND Hoodie', cents: 8900, model: 'SASU057', colours: { black: 'Black', stone: 'Stone' } },
  tshirt: { name: 'INSHAPE MIND T-Shirt', cents: 3500, model: 'STTU169', colours: { black: 'Black', khaki: 'Khaki', dust: 'Desert Dust' } },
  beanie: { name: 'INSHAPE MIND Beanie', cents: 2900, model: '1120', colours: { black: 'Black', ecru: 'Ecru', cypress: 'Cypress' } },
};
const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];
const SHIPPING_CENTS = 699; // vorläufige Versandpauschale, vor dem Start festlegen
const COUNTRIES = ['DE', 'AT', 'BE', 'BG', 'CY', 'CZ', 'DK', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK'];

// Solange Rechtstexte und Steuerfrage offen sind, laufen nur Testschlüssel.
const testKey = () => {
  const key = process.env.STRIPE_SECRET_KEY || '';
  return /^(sk|rk)_test_/.test(key) ? key : null;
};

async function stripe(path, form) {
  const r = await fetch('https://api.stripe.com/v1/' + path, {
    method: form ? 'POST' : 'GET',
    headers: Object.assign({ authorization: 'Bearer ' + testKey() }, form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}),
    body: form ? new URLSearchParams(form).toString() : undefined,
  });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}

async function printful(path, body) {
  const r = await fetch('https://api.printful.com/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: 'Bearer ' + process.env.PRINTFUL_API_TOKEN, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}

// Alle Varianten, die im Printful-Shop veröffentlicht sind
async function storeVariants() {
  const list = await printful('store/products?limit=100');
  if (list.status !== 200) throw new Error('printful_products_' + list.status);
  const all = [];
  for (const p of list.data.result || []) {
    const one = await printful('store/products/' + p.id);
    if (one.status !== 200) throw new Error('printful_product_' + one.status);
    all.push(...((one.data.result || {}).sync_variants || []));
  }
  return all;
}

// Variante anhand Modellnummer, Farbe und Größe finden
function findVariant(variants, kind, colour, size) {
  const item = CATALOG[kind];
  const wanted = item.colours[colour].toLowerCase();
  const model = new RegExp('(^|[^A-Z0-9])' + item.model + '([^A-Z0-9]|$)', 'i');
  return variants.find(v => {
    const name = (v.product && v.product.name) || v.name || '';
    if (!model.test(name)) return false;
    const inBrackets = ((name.match(/\(([^()]*)\)\s*$/) || [])[1] || '').split('/').map(s => s.trim());
    const c = String(v.color || inBrackets[0] || '').toLowerCase();
    const s = String(v.size || inBrackets[1] || '').toUpperCase();
    return c === wanted && (kind === 'beanie' || s === size);
  });
}

module.exports = { CATALOG, SIZES, SHIPPING_CENTS, COUNTRIES, testKey, stripe, printful, storeVariants, findVariant };
