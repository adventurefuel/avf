/* The Book forms: business listing claims and reader signups. Kept separate on purpose. */
(function () {
  var EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  function val(f, n) { var el = f.elements[n]; return el ? String(el.value || '').trim() : ''; }
  function done(f, title, text) {
    var box = document.createElement('div');
    box.className = 'done'; box.setAttribute('role', 'status'); box.tabIndex = -1;
    box.innerHTML = '<h3></h3><p></p>';
    box.querySelector('h3').textContent = title; box.querySelector('p').textContent = text;
    f.replaceWith(box); box.focus({ preventScroll: false });
  }
  function wire(f) {
    var kind = f.getAttribute('data-book'), msg = f.querySelector('.msg'), btn = f.querySelector('button[type=submit]'), label = btn.textContent;
    f.addEventListener('submit', function (e) {
      e.preventDefault(); msg.textContent = '';
      var email = val(f, 'email');
      if (!EMAIL.test(email)) { msg.textContent = 'Add a valid email so we can reach you.'; f.elements.email.focus(); return; }
      if (!window.AF) { msg.textContent = 'Still loading. Try again in a second.'; return; }
      var lead;
      if (kind === 'claim') {
        var biz = val(f, 'business'), owner = val(f, 'owner'), cat = val(f, 'category'), city = val(f, 'city'), phone = val(f, 'phone');
        if (f.elements.business && !biz) { msg.textContent = 'Add your business name.'; f.elements.business.focus(); return; }
        if (phone && phone.replace(/\D/g, '').length < 10) { msg.textContent = 'Phone is optional, but it needs 10 digits.'; f.elements.phone.focus(); return; }
        lead = { lead_type: 'listing_claim', email: email, business: biz, name: owner, phone: phone, category: cat, city: city,
          goal: ['Claimed free listing', cat && 'Category: ' + cat, city && 'City: ' + city].filter(Boolean).join(' · ') };
      } else {
        lead = { lead_type: 'reader', email: email, name: val(f, 'first_name'), goal: 'Be In The Know signup' };
      }
      lead.company_site = val(f, 'company_site'); // honeypot
      btn.disabled = true; btn.textContent = 'Sending…';
      window.afTrack && afTrack('form_submit', kind);
      AF.sendLead(lead).then(function () {
        if (kind === 'claim') done(f, 'You’re claimed — welcome to The Book.', 'Your free listing is reserved. We’ll be in touch soon to confirm your details and show you how locals find you.');
        else done(f, 'You’re in the know.', 'Watch your inbox for new Hidden Jewels, local deals and what’s happening around town.');
      }).catch(function (err) {
        msg.textContent = (err && err.message) || 'That didn’t go through. Try again.';
        btn.disabled = false; btn.textContent = label;
      });
    });
  }
  document.querySelectorAll('form[data-book]').forEach(wire);
})();
