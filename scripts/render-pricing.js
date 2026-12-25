#!/usr/bin/env node
/* Writes the static price lists in pricing.html from assets/pricing-data.js,
   so search engines and visitors without JavaScript see the same prices as the
   calculator. Each generated block sits between <!-- pricing:NAME --> and
   <!-- /pricing:NAME --> markers. Usage: npm run pricing */
const fs = require('node:fs');
const path = require('node:path');
const P = require('../assets/pricing-data.js');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = n => '$' + n.toLocaleString('en-CA');
const priceLabel = (it, per) => (it.from ? 'from ' : '') + money(it.price) + (per || '');

function unitText(it, monthly) {
  if (it.monthly) return ' setup, then ' + money(it.monthly) + '/month';
  if (it.unit === 'per pack of four') return ' per pack of four, per month';
  if (it.unit === 'per page') return ' per page';
  if (it.unit === 'each') return monthly ? '/month each' : ' each';
  return monthly ? '/month' : '';
}

function plans() {
  return P.plans.map(p => {
    const inc = p.includes.map(x => `<li>${esc(x)}</li>`).join('');
    const exc = p.excludes ? `<p class="plan__h">Not included</p><ul class="plan__list plan__list--no">${p.excludes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    return `<article class="plan${p.popular ? ' plan--pop' : ''}" aria-labelledby="plan-${p.id}">
  ${p.popular ? '<p class="plan__badge">Most popular</p>' : ''}<h3 id="plan-${p.id}">${esc(p.name)}</h3>
  <p class="plan__price">${p.from ? '<span>from</span> ' : ''}${money(p.price)}<small>per month</small></p>
  <p class="plan__best">${esc(p.best)}</p>
  <p class="plan__term">${esc(p.term)}${p.onboarding ? ', plus ' + money(P.onboarding) + ' onboarding' : ''}</p>
  ${p.inherits ? `<p class="plan__h">${esc(p.inherits)}</p>` : '<p class="plan__h">' + (p.id === 'custom' ? 'Best for' : 'Includes') + '</p>'}
  <ul class="plan__list">${inc}</ul>${exc}
  ${p.note ? `<p class="plan__note">${esc(p.note)}</p>` : ''}
  <a class="btn ${p.popular ? 'btn--primary' : 'btn--secondary'}" href="${p.id === 'custom' ? '/contact?offer=bigger' : '#calc'}" ${p.id === 'custom' ? '' : `data-pick-plan="${p.id}"`}>${p.id === 'custom' ? 'Talk to us about Custom' : 'Start with ' + esc(p.name)}</a>
</article>`;
  }).join('\n');
}

function specList(spec, labels) {
  return '<dl class="spec">' + labels.map(([k, l]) => `<div><dt>${l}</dt><dd>${esc(spec[k])}</dd></div>`).join('') + '</dl>';
}

const CARE_LABELS = [['updates', 'Updates'], ['backups', 'Backups'], ['monitoring', 'Monitoring'], ['response', 'Support response'], ['changes', 'Content changes'], ['hosting', 'Hosting']];
const SITE_LABELS = [['pages', 'Pages'], ['design', 'Design'], ['copy', 'Copy'], ['revisions', 'Revisions'], ['integrations', 'Included']];

function rows(items, monthly) {
  return '<ul class="rows">' + items.map(it => `<li><span class="rows__n">${esc(it.name)}${it.desc ? `<small>${esc(it.desc)}</small>` : ''}</span><span class="rows__p">${priceLabel(it)}${esc(unitText(it, monthly))}</span></li>`).join('') + '</ul>';
}

function tierCards(sec, labels, per) {
  return '<div class="tiers">' + sec.items.map(it => `<article class="tier"><h4>${esc(it.name)}</h4><p class="tier__p">${money(it.price)}<small>${per}</small></p><p class="tier__d">${esc(it.desc)}</p>${specList(it.spec, labels)}</article>`).join('') + '</div>';
}

function monthly() {
  return P.monthly.map(sec => {
    const body = sec.group === 'care' ? tierCards(sec, CARE_LABELS, 'per month') : rows(sec.items, true);
    return `<div class="pgroup${sec.group === 'care' ? ' pgroup--wide' : ''}"><h3>${esc(sec.section)}</h3>${body}</div>`;
  }).join('\n');
}

function oneTime() {
  return P.oneTime.map(sec => {
    const body = sec.group === 'website' ? tierCards(sec, SITE_LABELS, 'one time') : rows(sec.items, false);
    return `<div class="pgroup${sec.group === 'website' ? ' pgroup--wide' : ''}"><h3>${esc(sec.section)}</h3>${body}</div>`;
  }).join('\n');
}

function jsonld() {
  const offer = (it, monthlyItem) => ({
    '@type': 'Offer', name: it.name, priceCurrency: 'CAD', price: String(it.price),
    ...(monthlyItem ? { priceSpecification: { '@type': 'UnitPriceSpecification', price: String(it.price), priceCurrency: 'CAD', unitCode: 'MON', ...(it.from ? { minPrice: String(it.price) } : {}) } } : {})
  });
  const data = {
    '@context': 'https://schema.org', '@type': 'OfferCatalog', '@id': 'https://www.syncreach.io/pricing#catalog',
    name: 'SyncReach pricing (CAD, before tax)',
    provider: { '@id': 'https://www.syncreach.io/#organization' },
    itemListElement: [
      { '@type': 'OfferCatalog', name: 'Monthly growth plans', itemListElement: P.plans.map(p => offer(p, true)) },
      ...P.monthly.map(s => ({ '@type': 'OfferCatalog', name: s.section, itemListElement: s.items.map(i => offer(i, true)) })),
      ...P.oneTime.map(s => ({ '@type': 'OfferCatalog', name: s.section, itemListElement: s.items.map(i => offer(i, false)) }))
    ]
  };
  return '<script type="application/ld+json">\n' + JSON.stringify(data) + '\n</script>';
}

const BLOCKS = { plans, monthly, onetime: oneTime, jsonld, onboarding: () => money(P.onboarding) };

function render(html) {
  for (const [name, fn] of Object.entries(BLOCKS)) {
    const re = new RegExp(`(<!-- pricing:${name} -->)[\\s\\S]*?(<!-- /pricing:${name} -->)`, 'g');
    if (!re.test(html)) throw new Error('Missing marker pricing:' + name);
    html = html.replace(re, (m, a, b) => a + '\n' + fn() + '\n' + b);
  }
  return html;
}

module.exports = { render };

if (require.main === module) {
  const file = path.join(__dirname, '..', 'pricing.html');
  const before = fs.readFileSync(file, 'utf8');
  const after = render(before);
  if (process.argv.includes('--check')) {
    if (after !== before) { console.error('pricing.html is out of date. Run: npm run pricing'); process.exit(1); }
    console.log('pricing.html matches pricing-data.js');
  } else {
    fs.writeFileSync(file, after);
    console.log(after === before ? 'pricing.html already up to date' : 'pricing.html updated');
  }
}
