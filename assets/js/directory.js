/* The Book directory: search + filters + listing page + "Claim this listing".
   Reads only the public published_listings view with the publishable key. All text is inserted with
   textContent (never innerHTML) because listing data comes from outside sources. */
(function () {
  var C = window.TBK_CONFIG, PAGE = 24;
  var CATS = ['Restaurants & Food', 'Bars & Nightlife', 'Coffee & Sweets', 'Beauty, Hair & Barber', 'Health & Wellness', 'Fitness',
    'Home Services', 'Auto', 'Retail & Shopping', 'Professional Services', 'Family & Kids', 'Church & Community', 'Entertainment', 'Other'];
  var LIST_COLS = 'id,name,category,subcategory,city,street_address,is_claimed,is_featured';
  var $ = function (id) { return document.getElementById(id); };
  var els = { q: $('q'), city: $('city'), sort: $('sort'), cats: $('cats'), count: $('count'), results: $('results'),
    more: $('more'), browse: $('browse'), detail: $('detail') };
  var state = { q: '', city: '', cat: '', sort: 'name', offset: 0, total: 0 }, ctrl = null, timer = null;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function api(path, opts) {
    opts = opts || {};
    return fetch(C.url + '/rest/v1/' + path, { signal: opts.signal,
      headers: Object.assign({ apikey: C.key, Accept: 'application/json' }, opts.headers || {}) })
      .then(function (r) {
        if (!r.ok) throw new Error('Directory is unavailable right now (' + r.status + ').');
        return r.json().then(function (rows) { return { rows: rows, range: r.headers.get('content-range') }; });
      });
  }
  // PostgREST filter values: drop characters that have meaning in its syntax.
  function clean(s) { return String(s || '').replace(/[,()*"\\:%]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); }
  function fmtPhone(e164) { var d = String(e164 || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''); return d.length === 10 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : e164; }
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : null; }
  function host(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } }
  // Never show source/pipeline labels publicly (e.g. "unclassified-by-source (name keyword)").
  function typeLabel(r) { var t = r.subcategory || ''; return (!t || /unclassified|by-source|\(|_/i.test(t)) ? r.category : t; }
  // One clean address format: "20727 E 12 Mile Rd". The database view does this too; this is the backstop.
  var ABBR = { road: 'Rd', street: 'St', avenue: 'Ave', drive: 'Dr', highway: 'Hwy', boulevard: 'Blvd', lane: 'Ln', court: 'Ct', parkway: 'Pkwy', suite: 'Ste', east: 'E', west: 'W', north: 'N', south: 'S' };
  function cleanStreet(a) {
    if (!a) return '';
    a = String(a).split(',')[0].replace(/\s+(in|at) the .*$/i, '').replace(/\s*@\s*/g, ' & ').replace(/\.(?=\s|$)/g, '').replace(/\s+/g, ' ').trim();
    return a.split(' ').map(function (w) {
      var k = w.toLowerCase(); if (ABBR[k]) return ABBR[k];
      if (/^\d/.test(w)) return w.toLowerCase();
      if (/^[NSEW]$/i.test(w)) return w.toUpperCase();
      return w === w.toUpperCase() || w === w.toLowerCase() ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w;
    }).join(' ');
  }

  /* ---------- tracking (off until the track function is deployed) ---------- */
  function track(type, listingId) {
    if (!C.trackFn || !listingId) return;
    var body = JSON.stringify({ event_type: type, listing_id: listingId, referrer: document.referrer,
      device: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop' });
    try { navigator.sendBeacon(C.trackFn, new Blob([body], { type: 'text/plain' })); } catch (e) {}
  }

  /* ---------- URL state ---------- */
  function readUrl() {
    var p = new URLSearchParams(location.search);
    state.q = p.get('q') || ''; state.city = p.get('city') || ''; state.cat = p.get('cat') || ''; state.sort = p.get('sort') === 'city' ? 'city' : 'name';
    els.q.value = state.q; els.city.value = state.city; els.sort.value = state.sort;
  }
  function writeUrl() {
    var p = new URLSearchParams();
    if (state.q) p.set('q', state.q); if (state.city) p.set('city', state.city); if (state.cat) p.set('cat', state.cat);
    if (state.sort !== 'name') p.set('sort', state.sort);
    var s = p.toString();
    history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
  }

  /* ---------- browse ---------- */
  function query(offset) {
    var parts = ['select=' + LIST_COLS,
      'order=is_featured.desc,' + (state.sort === 'city' ? 'city.asc,name.asc' : 'name.asc') + ',id.asc',
      'limit=' + PAGE, 'offset=' + offset];
    return 'published_listings?' + parts.concat(filters(state.q, state.city, state.cat)).join('&');
  }
  // search_text = name + type + website host + name without spaces (all lowercase), so "lino realty",
  // "linorealty" and "linorealty.com" all match. Quoted so periods don't break PostgREST's or=() syntax.
  function filters(qRaw, city, cat) {
    var out = [], q = clean(String(qRaw || '').toLowerCase().replace(/^\s*(https?:\/\/)?(www\.)?/, '').replace(/\/.*$/, ''));
    if (q) {
      var terms = [q, q.replace(/ /g, '')].filter(function (t, i, a) { return t && a.indexOf(t) === i; });
      out.push('or=(' + terms.map(function (t) { return 'search_text.like.' + encodeURIComponent('"*' + t + '*"'); }).join(',') + ')');
    }
    if (city) out.push('city=eq.' + encodeURIComponent(city));
    if (cat) out.push('category=eq.' + encodeURIComponent(cat));
    return out;
  }
  // When a search finds nothing because a city/category filter is on, say how many it finds without them.
  function offerWiderSearch(box) {
    if (!state.q || (!state.cat && !state.city)) return;
    api('published_listings?select=id&limit=1&' + filters(state.q, '', '').join('&'), { headers: { Prefer: 'count=exact' } }).then(function (res) {
      var m = /\/(\d+)$/.exec(res.range || ''), n = m ? +m[1] : 0;
      if (!n) return;
      var b = el('button', 'btn', 'Show ' + n.toLocaleString() + (n === 1 ? ' match' : ' matches') + ' in all ' + (state.cat && state.city ? 'categories and cities' : state.cat ? 'categories' : 'cities'));
      b.type = 'button'; b.style.display = 'flex'; b.style.margin = '6px auto 16px'; b.onclick = clearFilters;
      box.insertBefore(b, box.firstChild.nextSibling);
    }).catch(function () {});
  }
  function clearFilters() { state.cat = ''; state.city = ''; els.city.value = ''; paintCats(); changed(); }
  function card(r) {
    var li = el('li'), a = el('a', 'biz' + (r.is_featured ? ' spot' : ''));
    a.href = '#listing=' + r.id;
    if (r.is_featured) a.appendChild(el('span', 'spotflag', '★ Video Spotlight'));
    a.appendChild(el('span', 'k', typeLabel(r)));
    a.appendChild(el('h2', null, r.name));
    a.appendChild(el('p', null, [cleanStreet(r.street_address), r.city].filter(Boolean).join(', ')));
    if (r.is_claimed) a.appendChild(el('span', 'badge', 'Owner verified'));
    li.appendChild(a); return li;
  }
  function load(append) {
    if (ctrl) ctrl.abort();
    ctrl = new AbortController();
    if (!append) {
      state.offset = 0; els.results.textContent = '';
      for (var i = 0; i < 6; i++) els.results.appendChild(el('li', 'skel'));
      els.more.hidden = true;
    }
    els.more.disabled = true;
    return api(query(state.offset), { signal: ctrl.signal, headers: { Prefer: 'count=exact' } }).then(function (res) {
      if (!append) els.results.textContent = '';
      var m = /\/(\d+)$/.exec(res.range || ''); state.total = m ? +m[1] : res.rows.length;
      res.rows.forEach(function (r) { els.results.appendChild(card(r)); });
      state.offset += res.rows.length;
      els.count.textContent = state.total.toLocaleString() + (state.total === 1 ? ' business' : ' businesses') +
        (state.cat ? ' · ' + state.cat : '') + (state.city ? ' · ' + state.city : '');
      if (state.cat || state.city) {
        var clr = el('button', 'clear', 'Clear filters ×'); clr.type = 'button'; clr.onclick = clearFilters; els.count.appendChild(clr);
      }
      if (!state.total) {
        var li = el('li', 'empty'); li.style.gridColumn = '1/-1';
        li.appendChild(el('p', null, 'Nothing matches that' + (state.cat || state.city ? ' with these filters.' : ' yet. Try a shorter search.')));
        var a = el('a', null, 'Own a business that’s missing? Add it free.'); a.href = '/site/#claim';
        li.appendChild(a); els.results.appendChild(li);
        offerWiderSearch(li);
      }
      els.more.hidden = state.offset >= state.total; els.more.disabled = false;
    }).catch(function (e) {
      if (e.name === 'AbortError') return;
      els.results.textContent = ''; els.count.textContent = '';
      var li = el('li', 'empty', e.message); li.style.gridColumn = '1/-1'; els.results.appendChild(li);
    });
  }
  function changed() { writeUrl(); load(false); }

  CATS.forEach(function (c) {
    var b = el('button', 'chip', c); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.dataset.cat = c;
    b.onclick = function () { state.cat = state.cat === c ? '' : c; paintCats(); changed(); };
    els.cats.appendChild(b);
  });
  function paintCats() {
    els.cats.querySelectorAll('.chip').forEach(function (b) {
      var on = b.dataset.cat === state.cat; b.setAttribute('aria-pressed', String(on));
      if (on) els.cats.scrollLeft = Math.max(0, b.offsetLeft - els.cats.offsetLeft - 8);   // keep the selected chip in view
    });
  }
  els.q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { state.q = els.q.value.trim(); changed(); }, 250); });
  els.city.addEventListener('change', function () { state.city = els.city.value; changed(); });
  els.sort.addEventListener('change', function () { state.sort = els.sort.value; changed(); });
  els.more.addEventListener('click', function () { load(true); });

  /* ---------- listing page ---------- */
  function fact(label, node) { var d = el('div', 'fact'); d.appendChild(el('small', null, label)); d.appendChild(node); return d; }
  function link(text, href, ext) { var a = el('a', null, text); a.href = href; if (ext) { a.target = '_blank'; a.rel = 'nofollow noopener'; } return a; }

  function showListing(id) {
    els.browse.hidden = true; els.detail.hidden = false; els.detail.textContent = '';
    els.detail.appendChild(el('div', 'skel'));
    window.scrollTo(0, 0);
    api('published_listings?select=*&id=eq.' + encodeURIComponent(id) + '&limit=1').then(function (res) {
      var r = res.rows[0]; els.detail.textContent = '';
      var back = link('← Back to the directory', location.pathname + location.search); back.className = 'back';
      back.onclick = function (e) { e.preventDefault(); history.pushState(null, '', location.pathname + location.search); route(); };
      els.detail.appendChild(back);
      if (!r) { els.detail.appendChild(el('p', 'empty', 'This listing isn’t available.')); return; }
      document.title = r.name + ' · ' + r.city + ' | The Book';
      track('listing_view', r.id);

      var tags = el('div'); tags.appendChild(el('span', 'tag o', r.category));
      if (r.is_claimed) { var b = el('span', 'tag g', 'Owner verified'); b.style.marginLeft = '8px'; tags.appendChild(b); }
      els.detail.appendChild(tags);
      els.detail.appendChild(el('h1', null, r.name));
      var tl = typeLabel(r); els.detail.appendChild(el('p', 'lead', tl.charAt(0).toUpperCase() + tl.slice(1) + ' in ' + r.city));
      if (r.description) els.detail.appendChild(el('p', 'lead', r.description));

      var maps = safeUrl(r.maps_url) || 'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent([r.name, r.street_address, r.city, 'MI', r.zip].filter(Boolean).join(' '));
      var web = safeUrl(r.website);
      var acts = el('div', 'actions');
      if (r.phone) { var c = link('Call', 'tel:' + r.phone); c.className = 'btn'; c.onclick = function () { track('click_call', r.id); }; acts.appendChild(c); }
      var d = link('Directions', maps, true); d.className = 'btn alt'; d.onclick = function () { track('click_directions', r.id); }; acts.appendChild(d);
      if (web) { var w = link('Website', web, true); w.className = 'btn alt'; w.onclick = function () { track('click_website', r.id); }; acts.appendChild(w); }
      els.detail.appendChild(acts);

      var facts = el('div', 'facts');
      facts.appendChild(fact('Address', el('span', null, [cleanStreet(r.street_address), r.city + ', MI ' + (r.zip || '')].filter(Boolean).join(', ').trim())));
      if (r.phone) facts.appendChild(fact('Phone', link(fmtPhone(r.phone), 'tel:' + r.phone)));
      if (web) facts.appendChild(fact('Website', link(host(web), web, true)));
      if (r.hours) facts.appendChild(fact('Hours', el('span', null, r.hours)));
      els.detail.appendChild(facts);
      els.detail.appendChild(el('p', 'fine', 'Something wrong? If this is your business, claim it below to fix it.'));

      if (!r.is_claimed) mountClaim(r);
    }).catch(function (e) { els.detail.textContent = ''; els.detail.appendChild(el('p', 'empty', e.message)); });
  }

  /* ---------- claim this listing ---------- */
  var EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  function post(body) {
    return fetch(C.claimFn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.key }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'That didn’t go through. Try again.'); return j; }); });
  }
  function doneBox(f, title, text) {
    var box = el('div', 'done'); box.setAttribute('role', 'status'); box.tabIndex = -1;
    box.appendChild(el('h3', null, title)); box.appendChild(el('p', null, text));
    f.replaceWith(box); box.focus(); return box;
  }
  function verifyStep(box, claimId) {
    var p = el('p', null, 'Get a 6-digit code to finish:'); p.style.marginTop = '14px'; box.appendChild(p);
    var row = el('div', 'actions'), msg = el('p', 'msg'); msg.setAttribute('role', 'alert');
    [['phone_code', 'Text the business phone'], ['email_code', 'Email my business address']].forEach(function (m) {
      var b = el('button', 'btn alt', m[1]); b.type = 'button';
      b.onclick = function () {
        msg.textContent = ''; b.disabled = true;
        post({ action: 'send_code', claim_id: claimId, method: m[0] }).then(function (j) {
          row.textContent = ''; p.textContent = 'Code sent to ' + j.sent_to + '. Enter it here:';
          var f = el('form', 'actions'), i = el('input'); i.inputMode = 'numeric'; i.autocomplete = 'one-time-code'; i.maxLength = 6; i.setAttribute('aria-label', '6-digit code'); i.style.maxWidth = '200px';
          var go = el('button', 'btn', 'Verify'); go.type = 'submit'; f.appendChild(i); f.appendChild(go); row.appendChild(f); i.focus();
          f.onsubmit = function (e) {
            e.preventDefault(); msg.textContent = '';
            if (!/^\d{6}$/.test(i.value.trim())) { msg.textContent = 'Enter the 6 digits from the code.'; return; }
            go.disabled = true;
            post({ action: 'confirm_code', claim_id: claimId, code: i.value.trim() }).then(function () {
              row.textContent = ''; p.textContent = 'Verified. Check your email for a sign-in link to manage your listing.';
            }).catch(function (err) { msg.textContent = err.message; go.disabled = false; });
          };
        }).catch(function (err) { msg.textContent = err.message; b.disabled = false; });
      };
      row.appendChild(b);
    });
    box.appendChild(row); box.appendChild(msg);
  }
  function mountClaim(r) {
    var node = document.getElementById('claimTpl').content.cloneNode(true), f = node.querySelector('form');
    f.elements.listing_id.value = r.id; f.elements.business.value = r.name; f.elements.street.value = cleanStreet(r.street_address);
    f.elements.city.value = r.city || ''; f.elements.category.value = r.category || '';
    els.detail.appendChild(node);
    var msg = f.querySelector('.msg'), btn = f.querySelector('button[type=submit]');
    f.addEventListener('submit', function (e) {
      e.preventDefault(); msg.textContent = '';
      var v = function (n) { return String(f.elements[n].value || '').trim(); };
      if (!v('business')) { msg.textContent = 'Add the business name.'; f.elements.business.focus(); return; }
      if (!EMAIL.test(v('email'))) { msg.textContent = 'Add a valid email so we can reach you.'; f.elements.email.focus(); return; }
      if (v('phone') && v('phone').replace(/\D/g, '').length < 10) { msg.textContent = 'Phone is optional, but it needs 10 digits.'; f.elements.phone.focus(); return; }
      btn.disabled = true; btn.textContent = 'Sending…';
      var body = { action: 'submit', listing_id: v('listing_id'), business: v('business'), owner: v('owner'), email: v('email'), phone: v('phone'),
        street: v('street'), city: v('city'), category: v('category'), company_site: v('company_site') };
      var p = new URLSearchParams(location.search); ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) { if (p.get(k)) body[k] = p.get(k); });

      var send = C.claimFn ? post(body) : (window.AF ? AF.sendLead({ lead_type: 'listing_claim', email: body.email, business: body.business, name: body.owner,
        phone: body.phone, category: body.category, city: body.city, company_site: body.company_site,
        goal: 'Claim this listing · ' + body.business + ' · ' + body.street + ', ' + body.city + ' · listing ' + body.listing_id }) : Promise.reject(new Error('Still loading. Try again in a second.')));
      send.then(function (j) {
        var box = doneBox(f, 'Claim received.', C.claimFn && j && j.can_verify
          ? 'One more step to prove it’s your business.'
          : 'Our team will confirm it’s you and get back to you by email, usually within one business day.');
        if (C.claimFn && j && j.can_verify) verifyStep(box, j.claim_id);
      }).catch(function (err) { msg.textContent = err.message; btn.disabled = false; btn.textContent = 'Claim This Listing'; });
    });
  }

  /* ---------- router ---------- */
  var browsed = false;
  function route() {
    var m = /^#listing=([0-9a-f-]{36})$/.exec(location.hash);
    if (m) return showListing(m[1]);
    els.detail.hidden = true; els.browse.hidden = false; document.title = 'Directory | The Book, Rebuilt Digital';
    if (!browsed) { browsed = true; load(false); }
  }
  readUrl(); paintCats();
  window.addEventListener('hashchange', route);
  window.addEventListener('popstate', route);
  route();
})();
