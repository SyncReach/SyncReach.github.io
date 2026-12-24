/* ============================================================
   SyncReach estimate maths. Pure functions, no DOM.
   Used by /pricing in the browser and by test/pricing.test.js in Node.
   All money is handled in whole cents to avoid floating-point drift.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./pricing-data.js'));
  else root.SR_CALC = factory(root.SR_PRICING);
})(typeof self !== 'undefined' ? self : this, function (P) {

  /* Index every item by id, remembering its section, group and kind. */
  var index = {};
  P.plans.forEach(function (p) { index[p.id] = { item: p, kind: 'plan', group: 'plan' }; });
  P.monthly.forEach(function (sec) { sec.items.forEach(function (it) { index[it.id] = { item: it, kind: 'monthly', group: sec.group || null, section: sec.section }; }); });
  P.oneTime.forEach(function (sec) { sec.items.forEach(function (it) { index[it.id] = { item: it, kind: 'oneTime', group: sec.group || null, section: sec.section }; }); });

  function find(id) { return index[id] || null; }

  /* Is an item on offer, given the chosen plan and the other selections?
     requires: at least one of these ids must be selected.
     hiddenWith: none of these ids may be selected. */
  function isAvailable(id, chosen) {
    var e = index[id]; if (!e) return false;
    var it = e.item;
    if (it.hiddenWith && it.hiddenWith.some(function (x) { return chosen[x]; })) return false;
    if (it.requires && !it.requires.some(function (x) { return chosen[x]; })) return false;
    return true;
  }

  /* Remove anything the current selection makes unavailable. Repeats until
     stable, so dropping one item can drop the items that depended on it. */
  function normalize(sel) {
    var out = { plan: sel.plan || null, items: {} };
    Object.keys(sel.items || {}).forEach(function (k) { var q = sel.items[k]; if (q > 0 && index[k] && index[k].kind !== 'plan') out.items[k] = Math.floor(q); });
    var groups = {};
    Object.keys(out.items).forEach(function (k) {
      var g = index[k].group; if (!g) return;
      if (groups[g]) throw new Error('Only one choice allowed in group "' + g + '": ' + groups[g] + ' and ' + k);
      groups[g] = k;
    });
    var changed = true;
    while (changed) {
      changed = false;
      var chosen = chosenMap(out);
      Object.keys(out.items).forEach(function (k) {
        if (!isAvailable(k, chosen)) { delete out.items[k]; changed = true; }
      });
    }
    return out;
  }

  function chosenMap(sel) {
    var m = {}; if (sel.plan) m[sel.plan] = true;
    Object.keys(sel.items).forEach(function (k) { m[k] = true; }); return m;
  }

  function cents(d) { return Math.round(d * 100); }

  /* sel = { plan: 'growth' | null, items: { id: quantity } } */
  function estimate(sel) {
    if (sel.plan && (!index[sel.plan] || index[sel.plan].kind !== 'plan')) throw new Error('Unknown plan: ' + sel.plan);
    var s = normalize(sel);
    var lines = [], monthlyC = 0, oneTimeC = 0, monthlyCount = 0, hasFrom = false, onboardingC = 0;

    if (s.plan) {
      var p = index[s.plan].item;
      lines.push({ id: p.id, label: p.name + ' plan', qty: 1, monthly: cents(p.price), oneTime: 0, from: !!p.from });
      monthlyC += cents(p.price); monthlyCount += 1;
      if (p.from) hasFrom = true;
      if (p.onboarding) onboardingC = cents(P.onboarding);
    }
    Object.keys(s.items).forEach(function (k) {
      var e = index[k], it = e.item, q = it.qty ? s.items[k] : 1;
      var line = { id: k, label: it.name, qty: q, monthly: 0, oneTime: 0, from: !!it.from };
      if (e.kind === 'monthly') { line.monthly = cents(it.price) * q; }
      else { line.oneTime = cents(it.price) * q; if (it.monthly) line.monthly = cents(it.monthly) * q; }
      if (line.monthly) monthlyCount += 1;   // a quantity item counts once
      monthlyC += line.monthly; oneTimeC += line.oneTime;
      if (it.from) hasFrom = true;
      lines.push(line);
    });

    var rate = 0;
    for (var i = 0; i < P.bundle.length; i++) { if (monthlyCount >= P.bundle[i].min) { rate = P.bundle[i].rate; break; } }
    var discountC = Math.round(monthlyC * rate);
    var monthlyTotalC = monthlyC - discountC;
    var dueC = oneTimeC + onboardingC + monthlyTotalC;

    return {
      lines: lines,
      monthlyLineCount: monthlyCount,
      oneTimeSubtotal: oneTimeC / 100,
      monthlySubtotal: monthlyC / 100,
      discountRate: rate,
      discount: discountC / 100,
      monthlyTotal: monthlyTotalC / 100,
      onboarding: onboardingC / 100,
      dueToStart: dueC / 100,
      hasFrom: hasFrom,
      selection: s
    };
  }

  /* Whole dollars unless cents exist: $1,048 or $1,517.15 */
  function fmt(d) {
    var c = Math.round(d * 100), whole = c % 100 === 0;
    return '$' + (c / 100).toLocaleString('en-CA', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 });
  }

  return { find: find, isAvailable: isAvailable, normalize: normalize, estimate: estimate, fmt: fmt, data: P };
});
