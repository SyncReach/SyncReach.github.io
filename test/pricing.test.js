// Run with: npm test   (uses Node's built-in test runner, no dependencies)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../assets/pricing-calc.js');
const P = require('../assets/pricing-data.js');
const { render } = require('../scripts/render-pricing.js');

const est = (plan, items) => C.estimate({ plan: plan || null, items: items || {} });

test('spec example: Growth alone', () => {
  const e = est('growth');
  assert.equal(e.monthlyTotal, 799);
  assert.equal(e.onboarding, 249);
  assert.equal(e.dueToStart, 1048);
  assert.equal(C.fmt(e.dueToStart), '$1,048');
});

test('spec example: Growth + Instagram + newsletter gets 5%', () => {
  const e = est('growth', { instagram: 1, newsletter: 1 });
  assert.equal(e.monthlySubtotal, 1597);
  assert.equal(e.discountRate, 0.05);
  assert.equal(e.discount, 79.85);
  assert.equal(e.monthlyTotal, 1517.15);
  assert.equal(e.dueToStart, 1766.15);
  assert.equal(C.fmt(e.dueToStart), '$1,766.15');
});

test('spec example: Landing Page + Basic Lead Capture, no plan', () => {
  const e = est(null, { landing: 1, basicLead: 1 });
  assert.equal(e.oneTimeSubtotal, 698);
  assert.equal(e.monthlyTotal, 0);
  assert.equal(e.onboarding, 0);
  assert.equal(e.dueToStart, 698);
});

test('spec example: Visibility + LinkedIn + Essential Care', () => {
  const e = est('visibility', { linkedin: 1, careEssential: 1 });
  assert.equal(e.monthlySubtotal, 587);
  assert.equal(e.discount, 29.35);
  assert.equal(e.monthlyTotal, 557.65);
  assert.equal(e.dueToStart, 806.65);
});

test('bundle: two monthly items get no discount, five get 8%', () => {
  assert.equal(est('growth', { linkedin: 1 }).discountRate, 0);
  const e = est('growth', { linkedin: 1, youtube: 1, newsletter: 1, careEssential: 1 });
  assert.equal(e.monthlyLineCount, 5);
  assert.equal(e.discountRate, 0.08);
  assert.equal(e.monthlySubtotal, 799 + 209 + 249 + 249 + 129);
  assert.equal(e.discount, Math.round((799 + 209 + 249 + 249 + 129) * 8) / 100);
});

test('bundle: a quantity item counts once whatever the quantity', () => {
  const e = est('growth', { extraArticle: 4 });
  assert.equal(e.monthlyLineCount, 2);
  assert.equal(e.monthlySubtotal, 799 + 4 * 199);
  assert.equal(e.discountRate, 0);
});

test('bundle: never applies to one-time projects or onboarding', () => {
  const e = est('growth', { instagram: 1, newsletter: 1, starter: 1 });
  assert.equal(e.oneTimeSubtotal, 1799);
  assert.equal(e.discount, 79.85);
  assert.equal(e.dueToStart, 1799 + 249 + 1517.15);
});

test('onboarding: none without a plan, none for Custom', () => {
  assert.equal(est(null, { linkedin: 1 }).onboarding, 0);
  const c = est('custom');
  assert.equal(c.onboarding, 0);
  assert.equal(c.hasFrom, true);
  assert.equal(c.monthlyTotal, 2499);
});

test('website packages are mutually exclusive', () => {
  assert.throws(() => est(null, { starter: 1, authority: 1 }), /Only one choice/);
  assert.throws(() => est(null, { careEssential: 1, carePriority: 1 }), /Only one choice/);
  assert.throws(() => est(null, { newLogo: 1, identity: 1 }), /Only one choice/);
});

test('website add-ons work with or without a package', () => {
  assert.equal(est(null, { a11y: 1 }).oneTimeSubtotal, 299);
  assert.equal(est(null, { starter: 1, extraPage: 3 }).oneTimeSubtotal, 1799 + 3 * 129);
});

test('double counting: standalone blog content is dropped with Growth or Scale', () => {
  assert.equal(est('growth', { blog: 1 }).monthlySubtotal, 799);
  assert.equal(est('scale', { blog: 1 }).monthlySubtotal, 1599);
  assert.equal(est('visibility', { blog: 1 }).monthlySubtotal, 249 + 349);
  assert.equal(C.isAvailable('blog', { growth: true }), false);
});

test('double counting: outreach is dropped with Scale', () => {
  assert.equal(est('scale', { outreach: 1 }).monthlySubtotal, 1599);
  assert.equal(est('growth', { outreach: 1 }).monthlySubtotal, 799 + 399);
});

test('double counting: initial audit is dropped when a plan with onboarding is chosen', () => {
  assert.equal(est('growth', { audit: 1 }).oneTimeSubtotal, 0);
  assert.equal(est(null, { audit: 1 }).oneTimeSubtotal, 399);
});

test('dependencies: additional articles need content to add to', () => {
  assert.equal(est(null, { extraArticle: 2 }).monthlySubtotal, 0);
  assert.equal(est(null, { blog: 1, extraArticle: 2 }).monthlySubtotal, 349 + 398);
  assert.equal(est('growth', { extraArticle: 2 }).monthlySubtotal, 799 + 398);
});

test('dependencies: additional locations need a plan and count by quantity', () => {
  assert.equal(est(null, { extraLocation: 2 }).monthlySubtotal, 0);
  assert.equal(est('visibility', { extraLocation: 2 }).monthlySubtotal, 249 + 398);
});

test('SMS workflow adds a setup fee and a monthly line', () => {
  const e = est(null, { smsWorkflow: 1 });
  assert.equal(e.oneTimeSubtotal, 199);
  assert.equal(e.monthlySubtotal, 99);
  assert.equal(e.monthlyLineCount, 1);
});

test('every price in the data is a positive whole dollar and every id is unique', () => {
  const ids = new Set();
  const all = [...P.plans, ...P.monthly.flatMap(s => s.items), ...P.oneTime.flatMap(s => s.items)];
  for (const it of all) {
    assert.ok(Number.isInteger(it.price) && it.price > 0, it.id);
    assert.ok(!ids.has(it.id), 'duplicate id ' + it.id);
    ids.add(it.id);
  }
});

test('pricing.html is in sync with pricing-data.js (run npm run pricing)', () => {
  const file = path.join(__dirname, '..', 'pricing.html');
  const html = fs.readFileSync(file, 'utf8');
  assert.equal(render(html), html);
});

test('site-wide starting prices match the pricing data', () => {
  const root = path.join(__dirname, '..');
  const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const offers = fs.readFileSync(path.join(root, 'services.html'), 'utf8');
  const price = id => C.find(id).item.price;
  for (const html of [home, offers]) {
    assert.ok(html.includes('$' + price('landing')), 'landing');
    assert.ok(html.includes('$' + price('careEssential')), 'care');
    assert.ok(html.includes('$' + price('visibility')), 'visibility');
    assert.ok(html.includes('$' + price('linkedin')), 'linkedin');
    assert.ok(html.includes('$' + price('basicLead')), 'lead capture');
    assert.ok(!html.includes('$139'), 'stale care price');
    assert.ok(!/Get found[^$]{0,400}\$209/.test(html), 'stale local search price');
  }
});
