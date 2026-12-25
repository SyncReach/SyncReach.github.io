/* /pricing calculator UI. Builds the three steps from SR_PRICING and
   totals them with SR_CALC, so it can never disagree with the price lists. */
(function () {
  var P = window.SR_PRICING, C = window.SR_CALC;
  if (!P || !C) return;
  var fmt = C.fmt;
  var state = { plan: null, items: {} };

  function money(n, it) { return (it && it.from ? 'from ' : '') + fmt(n); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  function priceText(it, monthly) {
    if (it.monthly) return fmt(it.price) + ' + ' + fmt(it.monthly) + '/mo';
    var per = monthly ? '/mo' : '';
    if (it.unit === 'per pack of four') return fmt(it.price) + '/mo per pack';
    if (it.unit === 'per page') return money(it.price, it) + ' per page';
    if (it.unit === 'each') return fmt(it.price) + per + ' each';
    return money(it.price, it) + per;
  }

  /* Why is an item switched off? */
  var OPEN = { 'Content and local growth': 1, 'Social media': 1, 'Websites': 1 };
  var NAMES = {}; P.plans.forEach(function (p) { NAMES[p.id] = p.name; });
  function offReason(it) {
    var chosen = {}; if (state.plan) chosen[state.plan] = true; Object.keys(state.items).forEach(function (k) { chosen[k] = true; });
    if (it.hiddenWith) {
      var hit = it.hiddenWith.filter(function (x) { return chosen[x]; })[0];
      if (hit) return it.id === 'audit' ? 'Included in plan onboarding' : 'Included in ' + (NAMES[hit] || 'your selection');
    }
    if (it.requires && !it.requires.some(function (x) { return chosen[x]; })) {
      if (it.id === 'extraArticle') return 'Needs Growth, Scale or Blog content';
      if (it.id === 'outreach') return 'Needs Visibility or Growth';
      return 'Needs a monthly plan';
    }
    return '';
  }

  /* ---------- step 1 ---------- */
  var planBox = document.getElementById('opts-plan');
  var planOpts = [{ id: '', name: 'No monthly plan', price: null }].concat(P.plans);
  planOpts.forEach(function (p) {
    var lab = el('label', 'opt');
    var extra = p.price == null ? 'Buy services on their own' : money(p.price, p) + '/month' + (p.onboarding ? ' + ' + fmt(P.onboarding) + ' onboarding' : ', consultation required');
    lab.innerHTML = '<input type="radio" name="plan" value="' + p.id + '"' + (p.id === '' ? ' checked' : '') + '><span><b>' + esc(p.name) + '</b><em>' + esc(extra) + '</em></span>';
    planBox.appendChild(lab);
  });
  planBox.addEventListener('change', function (e) { state.plan = e.target.value || null; update(); });

  /* ---------- steps 2 and 3 ---------- */
  function buildSection(sec, box, monthly) {
    var g = el('details', 'cgroup');
    if (OPEN[sec.section]) g.open = true;
    g.appendChild(el('summary', null, esc(sec.section) + '<span class="cgroup__n" aria-hidden="true"></span>'));
    var opts = el('div', 'opts');
    var name = 'g-' + (sec.group || sec.section.replace(/\W+/g, ''));
    if (sec.group) {
      var none = el('label', 'opt');
      none.innerHTML = '<input type="radio" name="' + name + '" value="" checked><span><b>None</b></span>';
      opts.appendChild(none);
    }
    sec.items.forEach(function (it) {
      var lab = el('label', 'opt'); lab.dataset.id = it.id;
      var type = sec.group ? 'radio' : 'checkbox';
      lab.innerHTML = '<input type="' + type + '" name="' + name + '" value="' + it.id + '"><span><b>' + esc(it.name) + '</b><em>' + esc(priceText(it, monthly)) + '</em><span class="opt__why" hidden></span>' +
        (it.qty ? '<span class="qty" hidden><button type="button" data-d="-1" aria-label="Fewer ' + esc(it.name) + '">−</button><output aria-live="polite">1</output><button type="button" data-d="1" aria-label="More ' + esc(it.name) + '">+</button></span>' : '') + '</span>';
      opts.appendChild(lab);
    });
    opts.addEventListener('change', function (e) {
      var t = e.target;
      if (sec.group) { sec.items.forEach(function (it) { delete state.items[it.id]; }); if (t.value) state.items[t.value] = 1; }
      else if (t.checked) state.items[t.value] = state.items[t.value] || 1;
      else delete state.items[t.value];
      update();
    });
    opts.addEventListener('click', function (e) {
      var b = e.target.closest('.qty button'); if (!b) return;
      e.preventDefault();
      var id = b.closest('.opt').dataset.id;
      var q = Math.max(1, Math.min(20, (state.items[id] || 1) + Number(b.dataset.d)));
      state.items[id] = q; update();
    });
    g.appendChild(opts); box.appendChild(g);
  }
  P.monthly.forEach(function (s) { buildSection(s, document.getElementById('opts-monthly'), true); });
  P.oneTime.forEach(function (s) { buildSection(s, document.getElementById('opts-onetime'), false); });

  /* ---------- render ---------- */
  function update() {
    var e = C.estimate(state);
    state = { plan: e.selection.plan, items: e.selection.items };   // drop anything that became unavailable

    document.querySelectorAll('.opt').forEach(function (lab) {
      var input = lab.querySelector('input');
      lab.classList.toggle('is-on', input.checked && input.value !== '');
      var id = lab.dataset.id; if (!id) return;
      var it = C.find(id).item, why = offReason(it), w = lab.querySelector('.opt__why');
      input.checked = !!state.items[id];
      input.disabled = !!why;
      lab.classList.toggle('is-off', !!why);
      lab.classList.toggle('is-on', input.checked);
      w.hidden = !why; w.textContent = why;
      var q = lab.querySelector('.qty');
      if (q) { q.hidden = !input.checked; q.querySelector('output').textContent = state.items[id] || 1; q.querySelector('[data-d="-1"]').disabled = (state.items[id] || 1) <= 1; }
    });
    document.querySelectorAll('details.cgroup').forEach(function (d) {
      var n = d.querySelectorAll('.opt[data-id] input:checked').length;
      d.querySelector('.cgroup__n').textContent = n ? n + ' selected' : '';
    });
    // a radio group whose choice was dropped falls back to None
    document.querySelectorAll('.opts').forEach(function (o) {
      var radios = o.querySelectorAll('input[type=radio]');
      if (radios.length && !o.querySelector('input[type=radio]:checked')) radios[0].checked = true;
    });

    var linesEl = document.getElementById('summary-lines');
    linesEl.innerHTML = e.lines.length ? e.lines.map(function (l) {
      var parts = []; if (l.oneTime) parts.push((l.from ? 'from ' : '') + fmt(l.oneTime / 100)); if (l.monthly) parts.push((l.from && !l.oneTime ? 'from ' : '') + fmt(l.monthly / 100) + '/mo');
      return '<div class="sline"><b>' + esc(l.label) + (l.qty > 1 ? ' × ' + l.qty : '') + '</b><span>' + parts.join(' + ') + '</span></div>';
    }).join('') : '<div class="summary__empty">Nothing selected yet. Start with step 1.</div>';

    var pre = e.hasFrom ? 'from ' : '';
    document.getElementById('tot-onetime').textContent = fmt(e.oneTimeSubtotal);
    document.getElementById('tot-monthly-sub').textContent = fmt(e.monthlySubtotal);
    document.getElementById('tot-monthly').textContent = fmt(e.monthlyTotal);
    document.getElementById('tot-first').textContent = pre + fmt(e.dueToStart);
    var dr = document.getElementById('tot-discount-row'); dr.hidden = !e.discountRate;
    if (e.discountRate) { document.getElementById('tot-discount-label').textContent = 'Bundle discount (' + Math.round(e.discountRate * 100) + '%)'; document.getElementById('tot-discount').textContent = '−' + fmt(e.discount); }
    var ob = document.getElementById('tot-onb-row'); ob.hidden = !e.onboarding; document.getElementById('tot-onb').textContent = fmt(e.onboarding);
    document.getElementById('sum-est').style.display = e.hasFrom ? 'block' : 'none';
    var mb = document.getElementById('mbar');
    if (mb) { mb.hidden = !e.lines.length || calcVisible === false; document.getElementById('mbar-amt').textContent = pre + fmt(e.dueToStart); }
    window.__currentEstimate = e;
  }

  /* "Start with Growth" buttons on the plan cards pick that plan */
  document.querySelectorAll('[data-pick-plan]').forEach(function (a) {
    a.addEventListener('click', function () {
      var r = planBox.querySelector('input[value="' + a.dataset.pickPlan + '"]');
      if (r) { r.checked = true; state.plan = r.value; update(); }
    });
  });

  /* Mobile total bar shows only while the calculator steps are on screen */
  var calcVisible = false;
  if ('IntersectionObserver' in window) {
    var form = document.getElementById('calc-form'), sum = document.querySelector('.summary'), seen = { f: false, s: false };
    new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.target === form) seen.f = x.isIntersecting; else seen.s = x.isIntersecting; });
      calcVisible = seen.f && !seen.s; update();
    }).observe(form);
    new IntersectionObserver(function (es) { es.forEach(function (x) { seen.s = x.isIntersecting; }); calcVisible = seen.f && !seen.s; update(); }).observe(sum);
  }
  update();
})();
