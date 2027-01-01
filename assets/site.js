// Shared behaviour for every CodeNook page. Pages still work as plain links if this fails to load.
{
  const CALENDLY = 'https://calendly.com/travis-codenook/codenook-coffee-chat';
  const FORMSPREE_ID = 'xblzkpdl';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const CHECK = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>';

  for (const y of $$('[data-year]')) y.textContent = new Date().getFullYear();

  // Header pop-ups (menu, display settings): close after picking a link, on Escape, or when leaving
  const menu = $('.menu');
  for (const pop of $$('.pop')) {
    const shut = () => { pop.open = false; };
    pop.addEventListener('click', e => { if (e.target.closest('a')) shut(); });
    pop.addEventListener('focusout', e => { if (e.relatedTarget && !pop.contains(e.relatedTarget)) shut(); });
    pop.addEventListener('keydown', e => { if (e.key === 'Escape') { shut(); $('summary', pop).focus(); } });
    document.addEventListener('click', e => { if (!pop.contains(e.target)) shut(); });
  }

  // Calendly loads only when someone asks to book
  let loading;
  const loadCalendly = () => loading ??= new Promise((ok, no) => {
    const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'https://assets.calendly.com/assets/external/widget.css' });
    const js = Object.assign(document.createElement('script'), { src: 'https://assets.calendly.com/assets/external/widget.js', onload: ok, onerror: no });
    document.head.append(css, js);
  });
  // Keep keyboard and screen reader users inside the pop-up, and put them back when it closes
  const holdFocus = link => {
    const box = $('.calendly-overlay');
    if (!box) return;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Book a call');
    const behind = [...document.body.children].filter(el => !el.contains(box) && !el.inert);
    for (const el of behind) el.inert = true;
    const close = $('.calendly-popup-close', box);
    if (close) {
      close.setAttribute('role', 'button');
      close.setAttribute('aria-label', 'Close booking window');
      close.tabIndex = 0;
      close.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); close.click(); } });
      close.focus();
    }
    const nameFrame = () => { const f = $('iframe', box); if (f && !f.title) f.title = 'Choose a time for your call'; };
    nameFrame();
    const onKey = e => { if (e.key === 'Escape') Calendly.closePopupWidget(); };
    document.addEventListener('keydown', onKey);
    const watch = new MutationObserver(() => {
      nameFrame();
      if (box.isConnected) return;
      watch.disconnect();
      document.removeEventListener('keydown', onKey);
      for (const el of behind) el.inert = false;
      (menu?.contains(link) ? $('summary', menu) : link).focus();
    });
    watch.observe(document.body, { childList: true, subtree: true });
  };
  for (const a of $$('a[data-book]')) a.addEventListener('click', async e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    try { await loadCalendly(); Calendly.initPopupWidget({ url: CALENDLY }); holdFocus(a); }
    catch { location.href = CALENDLY; }
  });

  // Display settings: theme and spacing, remembered on this device
  const prefs = $('.prefs');
  if (prefs) {
    prefs.hidden = false;
    const root = document.documentElement;
    for (const r of $$('input', prefs)) {
      r.checked = r.value === (root.dataset[r.name] ?? '');
      r.addEventListener('change', () => {
        const apply = () => { if (r.value) root.dataset[r.name] = r.value; else delete root.dataset[r.name]; };
        // A quick second change skips the first fade, which is fine, so that rejection is ignored
        if (document.startViewTransition && !calm.matches) document.startViewTransition(apply).ready.catch(() => {});
        else apply();
        try { r.value ? localStorage.setItem('codenook-' + r.name, r.value) : localStorage.removeItem('codenook-' + r.name); } catch {}
      });
    }
  }

  // Role presets in the hero, with a thumb that slides to the chosen role
  const bar = $('.presets'), presets = $$('.presets button');
  let place = () => {};
  if (bar) {
    const thumb = document.createElement('span');
    thumb.className = 'thumb';
    bar.prepend(thumb);
    bar.classList.add('slides');
    place = () => {
      const on = $('[aria-pressed=true]', bar);
      thumb.style.setProperty('--x', on.offsetLeft + 'px');
      thumb.style.setProperty('--w', on.offsetWidth + 'px');
      thumb.style.top = on.offsetTop + 'px';
      thumb.style.bottom = bar.clientHeight - on.offsetTop - on.offsetHeight + 'px';
    };
    new ResizeObserver(place).observe(bar);
    document.fonts?.ready.then(place);
  }
  for (const b of presets) b.addEventListener('click', () => {
    for (const p of presets) {
      p.setAttribute('aria-pressed', p === b);
      const ws = document.getElementById(p.getAttribute('aria-controls'));
      ws.hidden = p !== b;
      ws.classList.toggle('enter', p === b);
    }
    place();
  });

  // Agent panel states: waiting -> working -> done, or waiting -> declined. Undo returns to waiting.
  for (const ws of $$('.workspace')) {
    const agent = $('.agent', ws), cell = $('[data-status]', ws);
    const go = (state, focus) => {
      agent.dataset.state = state;
      for (const el of $$('[data-when]', agent)) el.hidden = el.dataset.when !== state;
      cell.textContent = state === 'done' ? cell.dataset.after : cell.dataset.before;
      cell.parentElement.classList.toggle('changed', state === 'done');
      $('.log .new', agent)?.remove();
      if (state === 'done') $('.log', agent).insertAdjacentHTML('beforeend', `<li class="new">${CHECK}<span>You approved it<small>Just now</small></span></li>`);
      if (focus) $(`[data-when=${state}] button`, agent)?.focus({ preventScroll: true });
    };
    agent.tabIndex = -1;
    agent.addEventListener('click', e => {
      const act = e.target.closest('[data-do]')?.dataset.do;
      if (act) ws.style.minHeight = act === 'undo' ? '' : ws.offsetHeight + 'px'; // keeps the page below from jumping
      if (act === 'approve') { go('working'); agent.focus({ preventScroll: true }); setTimeout(() => go('done', agent.contains(document.activeElement)), 900); }
      if (act === 'decline') go('declined', true);
      if (act === 'undo') go('waiting', true);
    });
  }

  // YouTube loads only when someone presses play
  $('.video a')?.addEventListener('click', e => {
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/8P22CMESvwA?rel=0&autoplay=1';
    f.title = 'OpenHouseIQ Demo';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    e.currentTarget.replaceWith(f);
    f.focus();
  });

  // Contact form
  const form = $('#contactForm');
  if (form) {
    const status = $('#formStatus'), send = $('button', form);
    const say = (msg, ok) => { status.textContent = msg; status.classList.toggle('ok', !!ok); if (ok) status.insertAdjacentHTML('afterbegin', CHECK); };
    const check = el => {
      const box = document.getElementById(el.id + '-err');
      if (!box) return true;
      const v = el.validity;
      box.textContent = v.valid ? '' : v.valueMissing ? box.dataset.empty : 'Enter an email like name@company.com.';
      el.setAttribute('aria-invalid', !v.valid);
      return v.valid;
    };
    const fields = $$('[required]', form);
    form.noValidate = true;
    for (const f of fields) f.addEventListener('blur', () => f.classList.toggle('valid', f.value.trim() !== '' && f.validity.valid));
    for (const f of fields) f.addEventListener('input', () => { f.classList.remove('valid'); if (f.getAttribute('aria-invalid') === 'true') check(f); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (send.getAttribute('aria-disabled') === 'true') return;
      const bad = fields.filter(f => !check(f));
      if (bad.length) { say(''); return bad[0].focus(); }
      send.setAttribute('aria-disabled', 'true'); say('Sending…');
      try {
        const res = await fetch(`https://formspree.io/f/${FORMSPREE_ID}`, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw 0;
        form.reset();
        for (const f of fields) f.classList.remove('valid');
        say("Thanks! We'll get back to you shortly.", true);
      } catch {
        say("That didn't send. Please try again, or email travis@codenook.io.");
      }
      send.removeAttribute('aria-disabled');
    });
  }

  // Buttons: a soft highlight that follows the pointer
  document.addEventListener('pointermove', e => {
    const b = e.target.closest?.('.btn');
    if (!b) return;
    const box = b.getBoundingClientRect();
    b.style.setProperty('--mx', e.clientX - box.left + 'px');
    b.style.setProperty('--my', e.clientY - box.top + 'px');
  }, { passive: true });

  // Liquid glass: bends what is behind the edge of a glass control, like a lens.
  // Only Chromium can do this in CSS. Other browsers keep the frosted version.
  const canBend = navigator.userAgentData?.brands.some(b => b.brand === 'Chromium')
    && matchMedia('(min-width: 701px) and (hover: hover)').matches
    && !matchMedia('(prefers-reduced-transparency: reduce)').matches;
  if (canBend) {
    const NS = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(NS, 'svg');
    defs.setAttribute('aria-hidden', 'true');
    defs.style.cssText = 'position:absolute;width:0;height:0';
    document.body.append(defs);
    const EDGE = 18, PULL = 46;
    const lens = (el, id) => {
      const w = el.offsetWidth, h = el.offsetHeight;
      if (!w || !h) return;
      const r = Math.min(parseFloat(getComputedStyle(el).borderRadius) || 0, h / 2);
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        // Distance to the rounded edge, and the direction that points out of it
        const qx = Math.abs(x + .5 - w / 2) - (w / 2 - r), qy = Math.abs(y + .5 - h / 2) - (h / 2 - r);
        const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy);
        const inside = -(len + Math.min(Math.max(qx, qy), 0) - r);
        let nx = 0, ny = 0;
        if (len) { nx = ox / len; ny = oy / len; } else if (qx > qy) nx = 1; else ny = 1;
        const t = Math.max(0, 1 - inside / EDGE), bend = t * t * (x < w / 2 ? -1 : 1), bendY = t * t * (y < h / 2 ? -1 : 1);
        const i = (y * w + x) * 4;
        d[i] = 127.5 - nx * bend * 127; d[i + 1] = 127.5 - ny * bendY * 127; d[i + 2] = 127; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      document.getElementById(id)?.remove();
      defs.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="map"/><feGaussianBlur in="SourceGraphic" stdDeviation="7" result="soft"/><feDisplacementMap in="soft" in2="map" scale="${PULL}" xChannelSelector="R" yChannelSelector="G"/></filter>`);
      el.style.setProperty('--lens', `url(#${id})`);
    };
    $$('.top>.glass, .presets.glass, .note.glass, .video .glass').forEach((el, i) => {
      let wait;
      new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(lens, 120, el, 'lens-' + i); }).observe(el);
    });
  }
}
