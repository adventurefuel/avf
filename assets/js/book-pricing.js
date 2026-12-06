/* The Book: tiers + prices from the admin-editable book_pricing table (Adventure Fuel project).
   Nothing about price lives in this file. Text is inserted with textContent only. */
(function () {
  var box = document.getElementById('tiers'); if (!box || !window.AF_CONFIG) return;
  var C = window.AF_CONFIG;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function money(r) {
    if (r.price_cents == null || r.billing === 'custom') return { big: 'Talk to us', small: '' };
    if (r.price_cents === 0) return { big: 'Free', small: r.billing === 'forever' ? 'forever' : '' };
    var d = r.price_cents / 100, big = '$' + (d % 1 ? d.toFixed(2) : d.toLocaleString());
    return { big: big, small: r.billing === 'month' ? '/month' : r.billing === 'one_time' ? 'one-time' : '' };
  }
  var CTA = { Free: 'Claim it free', Spotlight: 'Claim, then go video', Service: 'Ask about it', Sponsor: 'Start the conversation' };
  var TAG = { Free: 'Free', Spotlight: 'Upgrade', Service: 'Service', Sponsor: 'Big dogs' };

  fetch(C.supabaseUrl + '/rest/v1/book_pricing?select=key,tier,name,price_cents,billing,blurb,features,is_addon,sort&active=eq.true&order=sort.asc',
    { headers: { apikey: C.supabaseKey } })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (rows) {
      if (!rows.length) throw new Error('empty');
      box.textContent = '';
      var addons = rows.filter(function (r) { return r.is_addon; });
      rows.filter(function (r) { return !r.is_addon; }).forEach(function (r) {
        var a = el('article', 'card tier' + (r.tier === 'Spotlight' ? ' spot' : r.tier === 'Sponsor' ? ' sponsor' : ''));
        a.appendChild(el('span', 'tag' + (r.tier === 'Free' ? ' g' : ''), TAG[r.tier] || r.tier));
        a.appendChild(el('h3', null, r.name));
        if (r.blurb) a.appendChild(el('p', null, r.blurb));
        if (r.features && r.features.length) { var ul = el('ul'); r.features.forEach(function (f) { ul.appendChild(el('li', null, f)); }); a.appendChild(ul); }
        var m = money(r), p = el('div', 'price', m.big); if (m.small) p.appendChild(el('small', null, m.small)); a.appendChild(p);
        addons.filter(function (x) { return x.tier === r.tier; }).forEach(function (x) {
          var d = el('div', 'addon'); d.appendChild(el('span', 'tag o', 'Add-on')); d.appendChild(el('b', null, x.name));
          if (x.features && x.features.length) d.appendChild(el('p', null, x.features.join('. ') + '.'));
          var mm = money(x), pp = el('div', 'p', mm.big); if (mm.small) pp.appendChild(el('small', null, ' ' + mm.small)); d.appendChild(pp);
          a.appendChild(d);
        });
        if (r.tier === 'Spotlight') a.appendChild(el('p', 'note', 'We never promise a number of views. You see your real ones, live.'));
        var b = el('a', 'btn', CTA[r.tier] || 'Talk to us'); b.href = '#claim'; a.appendChild(b);
        box.appendChild(a);
      });
    })
    .catch(function () { box.textContent = ''; box.appendChild(el('p', 'lead', 'Every business gets a free listing. Claim yours below and we’ll walk you through the upgrades.')); });
})();
