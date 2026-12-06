/* THE RIVER: example reader feed. Content below is SAMPLE (real business names and public details from the
   directory; deals, events, stories and photos are samples for the owners to react to). Built so the FEED array
   can later come from the database without changing the page.
   Photos: drop files into /assets/img/river/ with the names below; until then a designed stand-in shows. */
(function () {
  var IMG = '/assets/img/river/';
  var FEED = [
    { type: 'spotlight', name: 'Lino Realty', alt: 'AI-generated poster of a brick suburban house at golden hour',  kind: 'Real estate · Clinton Township', video: IMG + 'lino-spotlight.mp4', img: IMG + 'lino-spotlight.jpg',
      line: 'Clinton Township homes, from first look to keys in hand.', phone: '+15862635111', web: 'https://linorealty.com',
      addr: '42822 Garfield Rd Ste 101a, Clinton Township', q: 'Lino Realty' },
    { type: 'biz', name: 'Andiamo Pasta + Chops', alt: 'AI-generated illustration of pasta and a grilled chop',  kind: 'Italian steakhouse · Clinton Township', img: IMG + 'andiamo.jpg',
      line: 'Pasta and chops on Hall Rd.', phone: '+15865328800', addr: '17430 Hall Rd, Clinton Township', q: 'Andiamo Pasta' },
    { type: 'deal', name: 'Bellacino’s Pizza & Grinders', alt: 'AI-generated illustration of pizza and a toasted grinder',  kind: 'Pizza · Clinton Township', img: IMG + 'bellacinos.jpg',
      offer: 'Free garlic bread', terms: 'With any large pizza. Sample offer for the preview.', code: 'BOOK-SAMPLE', phone: '+15867897932',
      addr: '39771 Garfield Rd, Clinton Township', q: 'Bellacino' },
    { type: 'biz', name: 'Bad Brad’s BBQ', alt: 'AI-generated illustration of smoked brisket and ribs',  kind: 'Barbecue · Clinton Township', img: IMG + 'bad-brads.jpg',
      line: 'Smoke on Groesbeck.', phone: '+15867897320', addr: '36845 Groesbeck Hwy, Clinton Township', q: 'Bad Brads' },
    { type: 'know' },
    { type: 'jewel', name: 'Bigtime Eatz', alt: 'AI-generated illustration of a stacked deli sandwich',  kind: 'Deli · 15 Mile Rd, Clinton Township', img: IMG + 'bigtime-eatz.jpg',
      story: ['SAMPLE STORY. The kind of place you only hear about from a neighbor: a deli counter on 15 Mile where the sandwiches come out bigger than you planned for.',
        'This is where the real Hidden Jewel story goes: who runs it, the order regulars swear by, and why it’s worth the drive. We write it after we visit.'],
      phone: '+15864222292', addr: '18645 15 Mile Rd, Clinton Township', q: 'Bigtime Eatz' },
    { type: 'event', name: 'Big D’s Tavern', alt: 'AI-generated illustration of a guitar and microphone on a tavern stage',  title: 'Friday Night Live', day: 'FRI', date: '11', kind: 'Bar & grill · Clinton Township', img: IMG + 'big-ds.jpg',
      line: 'Sample event: live local music, burgers and a full bar.', phone: '+15864666140', addr: '37235 S Groesbeck Hwy, Clinton Township', q: 'Big D' },
    { type: 'sbj' },
    { type: 'biz', name: 'Morley’s Candy Factory', alt: 'AI-generated illustration of assorted chocolate truffles',  kind: 'Candy & chocolate · Clinton Township', img: IMG + 'morleys.jpg',
      line: 'Chocolate on Hall Rd.', addr: '23770 Hall Rd, Clinton Township', q: 'Morley' }
  ];

  var feed = document.getElementById('feed'), toast = document.getElementById('tapped'), tt;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function link(text, href, cls, ext) { var a = el('a', cls || null, text); a.href = href; if (ext) { a.target = '_blank'; a.rel = 'noopener'; } return a; }
  function maps(r) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(r.name + ' ' + r.addr + ' MI'); }

  /* Every tap is logged per business for the proof dashboard. Until the `track` function is deployed this only
     shows a confirmation on screen (UNTESTED end to end). */
  function tap(r, event) {
    var C = window.TBK_CONFIG;
    if (C && C.trackFn && r.listing_id) {
      try { navigator.sendBeacon(C.trackFn, new Blob([JSON.stringify({ event_type: event, listing_id: r.listing_id, referrer: document.referrer })], { type: 'text/plain' })); } catch (e) {}
    }
    toast.textContent = 'Logged for ' + r.name + ': ' + event.replace(/_/g, ' ');
    toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('on'); }, 1600);
  }
  function photo(r, wide) {
    var m = el('div', 'media' + (wide ? ' wide' : ''));
    var ph = el('div', 'ph'); ph.appendChild(el('b', null, r.name)); ph.appendChild(el('i', null, 'Photo coming')); m.appendChild(ph);
    if (r.img) {
      var i = new Image(); i.alt = r.alt || ''; i.loading = 'lazy'; i.decoding = 'async';
      i.onload = function () { ph.remove(); if (r.alt && /^AI-generated/.test(r.alt)) m.appendChild(el('span', 'ailabel', 'AI-generated illustration')); };
      i.onerror = function () { i.remove(); }; i.src = r.img; m.appendChild(i);
    }
    m.appendChild(el('div', 'shade'));
    return m;
  }
  function over(m, kick, kickCls, title, sub) {
    var o = el('div', 'over'); o.appendChild(el('span', 'kick ' + (kickCls || ''), kick)); o.appendChild(el('h2', null, title));
    if (sub) o.appendChild(el('p', null, sub)); m.appendChild(o);
  }
  function actions(r, list) {
    var d = el('div', 'acts');
    list.forEach(function (a) {
      var b;
      if (a === 'call' && r.phone) { b = link('Call', 'tel:' + r.phone); b.onclick = function () { tap(r, 'click_call'); }; }
      if (a === 'go') { b = link('Directions', maps(r), 'alt', true); b.onclick = function () { tap(r, 'click_directions'); }; }
      if (a === 'web' && r.web) { b = link('Website', r.web, 'alt', true); b.onclick = function () { tap(r, 'click_website'); }; }
      if (a === 'more') { b = link('See listing', '/site/directory/?q=' + encodeURIComponent(r.q), 'alt'); b.onclick = function () { tap(r, 'listing_view'); }; }
      if (b) d.appendChild(b);
    });
    return d;
  }

  var R = {
    spotlight: function (r) {
      var c = el('article', 'c spot'), m = el('div', 'media');
      var ph = el('div', 'ph'); ph.appendChild(el('b', null, r.name)); m.appendChild(ph);
      var soon = el('span', 'ailabel soon', 'Video coming');   // stays until a real video loads
      var v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'metadata';
      var hasVideo = false, posterLabel = el('span', 'ailabel', 'AI-generated video poster');
      var still = new Image(); still.alt = r.alt || ''; still.className = 'still';
      still.onload = function () { m.insertBefore(still, ph); ph.remove(); if (!hasVideo) m.appendChild(posterLabel); };
      still.src = r.img;   // shown only once it exists, so a missing file never shows a broken-image icon
      v.addEventListener('loadeddata', function () { hasVideo = true; soon.remove(); posterLabel.remove(); still.remove(); ph.remove(); });
      v.addEventListener('error', function () { v.remove(); }, true);
      v.src = r.video;
      m.appendChild(v);
      var live = el('div', 'live'); live.appendChild(el('span', 'kick gold', '★ Video Spotlight')); m.appendChild(live);
      m.appendChild(soon);
      var play = el('button', 'play'); play.type = 'button'; play.setAttribute('aria-label', 'Play ' + r.name + ' video'); play.appendChild(el('span'));
      play.onclick = function () {
        tap(r, 'listing_view');
        if (hasVideo) { v.muted = false; v.play().catch(function () {}); play.remove(); return; }
        toast.textContent = 'Video coming soon'; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('on'); }, 1600);
      };
      m.appendChild(play);
      m.appendChild(el('div', 'shade')); over(m, r.kind, 'gold', r.name, r.line);
      // autoplay muted when the card is on screen (saves data on phones)
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (!hasVideo || !v.isConnected) return; if (e.isIntersecting) v.play().catch(function () {}); else v.pause(); }); }, { threshold: .5 }).observe(m);
      c.appendChild(m);
      var b = el('div', 'body'); b.appendChild(el('p', null, r.addr)); b.appendChild(actions(r, ['call', 'go', 'web'])); c.appendChild(b);
      return c;
    },
    biz: function (r) {
      var c = el('article', 'c'), m = photo(r); over(m, r.kind, '', r.name, r.line); c.appendChild(m);
      var b = el('div', 'body'); b.appendChild(el('p', null, r.addr)); b.appendChild(actions(r, ['call', 'go', 'more'])); c.appendChild(b);
      return c;
    },
    deal: function (r) {
      var c = el('article', 'c deal'); c.id = 'deals'; var m = photo(r, true); over(m, 'Deal', 'gold', r.name, r.kind); c.appendChild(m);
      var t = el('div', 'ticket'); t.appendChild(el('span', 'kick ink', 'Local deal')); t.appendChild(el('b', null, r.offer)); t.appendChild(el('p', null, r.terms));
      var code = el('div', 'code', r.code); t.appendChild(code);
      var a = el('div', 'acts'), show = el('button', 'hot', 'Show coupon'); show.type = 'button';
      show.onclick = function () { c.classList.add('open'); show.textContent = 'Show this at the counter'; tap(r, 'coupon_claim'); };
      a.appendChild(show); a.appendChild(actions(r, ['call']).firstChild || el('span')); t.appendChild(a);
      c.appendChild(t);
      tapView(c, r, 'coupon_view');
      return c;
    },
    event: function (r) {
      var c = el('article', 'c event'); c.id = 'events'; var m = photo(r, true);
      var w = el('div', 'when'); w.appendChild(el('small', null, r.day)); w.appendChild(el('b', null, r.date)); m.appendChild(w);
      over(m, 'This week', '', r.title, r.name); c.appendChild(m);
      var b = el('div', 'body'); b.appendChild(el('p', null, r.line)); b.appendChild(el('p', null, r.addr)); b.appendChild(actions(r, ['go', 'call', 'more'])); c.appendChild(b);
      return c;
    },
    jewel: function (r) {
      var c = el('article', 'c jewel'); c.id = 'jewel'; var m = photo(r); over(m, r.kind, 'gold', 'Hidden Jewel', null); c.appendChild(m);
      var b = el('div', 'body'); b.appendChild(el('span', 'kick gold', 'This week’s Hidden Jewel')); b.appendChild(el('h2', null, r.name));
      r.story.forEach(function (p) { b.appendChild(el('p', null, p)); });
      b.appendChild(actions(r, ['go', 'call', 'more'])); c.appendChild(b);
      return c;
    },
    sbj: function () {
      var r = { name: 'Sum-Bourbon Joe', img: IMG + 'sbj.jpg', alt: 'AI-generated illustration of a podcast microphone and bourbon glass' };
      var c = el('article', 'c sbj'), m = photo(r, true); over(m, 'Podcast', 'gold', 'Sum-Bourbon Joe', 'Bourbon + Macomb County'); c.appendChild(m);
      var b = el('div', 'body'); b.appendChild(el('p', null, 'New episodes on the people and places behind Macomb’s bourbon scene. Got a story? Joe will come to you.'));
      var a = el('div', 'acts'); a.appendChild(link('Listen on Instagram', 'https://www.instagram.com/sumbourbonjoe/', '', true));
      a.appendChild(link('Tell us your story', 'https://sbjmacomb.com/tell-your-story.html', 'alt', true)); b.appendChild(a); c.appendChild(b);
      return c;
    },
    know: function () { return document.getElementById('knowTpl').content.cloneNode(true); }
  };
  function tapView(node, r, ev) {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); var C = window.TBK_CONFIG; if (C && C.trackFn && r.listing_id) tap(r, ev); } }, { threshold: .6 });
    io.observe(node);
  }

  FEED.forEach(function (r) { feed.appendChild(R[r.type](r)); });
  // second signup in the footer (ids made unique)
  var f2 = document.getElementById('knowTpl').content.cloneNode(true);
  f2.querySelectorAll('[id]').forEach(function (n) { n.id = n.id + '2'; }); f2.querySelectorAll('label[for]').forEach(function (l) { l.htmlFor = l.htmlFor + '2'; });
  document.getElementById('footKnow').appendChild(f2);
})();
