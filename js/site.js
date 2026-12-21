// Shared by every page: menu, page-change cut, smooth scroll, entrances, the sword trail and the sliced titles.
// Starts once store.js has something to show (the saved copy, or the server's first answer).
STORE.ready.then(function () {
  const root = document.documentElement;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  gsap.registerPlugin(ScrollTrigger);

  /* smooth scroll; the menu bar stays put and goes solid once you leave the top */
  const lenis = new Lenis({ duration: 1.05 });
  const nav = $('.nav');
  lenis.on('scroll', (e) => { ScrollTrigger.update(); nav.classList.toggle('solid', e.scroll > 50); });
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  if (document.readyState === 'complete') ScrollTrigger.refresh(); else window.addEventListener('load', () => ScrollTrigger.refresh());
  if (window.scrollY > 50) nav.classList.add('solid');
  // a place further down the page: the moving headline (below) sits above the menu, so every page's "scroll to it" stops that much lower.
  // Not for a place with its own scroll-margin (the leader page's sections): Lenis adds that margin itself, and it already counts the headline.
  const tkH = () => parseFloat(getComputedStyle(document.body).getPropertyValue('--tk')) || 0, scrollTo = lenis.scrollTo.bind(lenis);
  const margined = (t) => { try { const el = typeof t === 'string' ? document.querySelector(t) : t; return el instanceof Element && parseFloat(getComputedStyle(el).scrollMarginTop) > 0; } catch { return false; } };
  lenis.scrollTo = (t, o) => scrollTo(t, o && typeof o.offset === 'number' && o.offset < 0 && !margined(t) ? { ...o, offset: o.offset - tkH() } : o);

  /* phone menu */
  const burger = $('.burger'), sheet = $('.sheet');
  const menu = (on) => { burger.setAttribute('aria-expanded', on); sheet.classList.toggle('on', on); on ? lenis.stop() : lenis.start(); };
  burger.addEventListener('click', () => menu(!sheet.classList.contains('on')));
  window.addEventListener('keydown', (e) => e.key === 'Escape' && sheet.classList.contains('on') && menu(false));
  matchMedia('(min-width: 1000px)').addEventListener('change', (e) => { if (e.matches && sheet.classList.contains('on')) menu(false); });

  /* the moving headline above the menu (21 December 2026, Alfred: "a moving head line like in snl when someone register their guild it will
     appear there but keep a duration of 1 day only after that remove it and change it to default", "make it slower"). A guild shows from
     when it is approved (before that nobody else sees it) until a day after it registered; the rest of the time the welcome that
     tools/build.js wrote. Two equal halves, each at least as wide as the bar, make the loop seamless; the speed stays the same however
     long the words are. Not on a guild's own page (no .tk there). */
  const tk = $('.tk');
  if (tk) {
    const DAY = 864e5, SPEED = 24; // pixels a second (the SNL shop's headline runs at 40)
    const tag = $('.tk-tag', tk), say = $('.tk-say', tk), run = $('.tk-run', tk), track = $('.tk-track', tk), hello = say.innerHTML;
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let key = '';
    const fill = () => {
      const now = Date.now(), fresh = GUILD.list().filter((g) => g.at && now - g.at < DAY).sort((a, b) => b.at - a.at);
      const lines = fresh.length ? fresh.map((g) => `<b class="tk-g">${esc(g.name)}</b> just registered on our site. <a href="${esc(GUILD.url(g))}">Visit their page</a>`) : [hello];
      const one = lines.map((l) => `<span class="tk-i">${l.replace(/<a /g, '<a tabindex="-1" ')}</span>`).join(''), k = one + '|' + run.clientWidth;
      if (k === key) return; key = k;
      tag.textContent = fresh.length > 1 ? 'New guilds' : fresh.length ? 'New guild' : 'News';
      say.innerHTML = lines.join(' / ');
      track.innerHTML = `<span class="tk-h">${one}</span>`;
      const w = track.firstChild.offsetWidth || 1, n = Math.max(1, Math.ceil(run.clientWidth / w)), half = `<span class="tk-h">${one.repeat(n)}</span>`;
      track.innerHTML = half + half;
      track.style.animationDuration = ((w * n) / SPEED).toFixed(2) + 's';
    };
    fill();
    document.addEventListener('store', fill);                       // new data: a guild was approved
    setInterval(fill, 60e3);                                         // a guild's day is over
    let rt = 0; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fill, 250); });
    if (document.fonts) document.fonts.ready.then(() => { key = ''; fill(); }); // the guild's own letters are wider than the stand-in ones
  }

  /* page change: the two halves slide apart on arrival and slam shut when you leave */
  const gate = $('.gate'), [g1, g2] = $$('.gate i');
  const open = () => {
    gate.style.animation = 'none'; gate.classList.remove('open');
    gsap.timeline({ onComplete: () => gate.classList.add('open') })
      .fromTo(g1, { xPercent: 0, yPercent: 0 }, { xPercent: 9, yPercent: -70, duration: 0.85, ease: 'expo.inOut' }, 0.05)
      .fromTo(g2, { xPercent: 0, yPercent: 0 }, { xPercent: -9, yPercent: 70, duration: 0.85, ease: 'expo.inOut' }, 0.05);
  };
  open();
  window.addEventListener('pageshow', (e) => { if (e.persisted) { open(); menu(false); } });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    // only for a link to another page of this site: not a new tab, not another website, not a jump to a place further down this same page
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.origin !== location.origin || a.hasAttribute('download') || (a.hash && a.pathname === location.pathname && a.search === location.search)) return;
    e.preventDefault();
    gate.classList.remove('open');
    gsap.killTweensOf([g1, g2]);
    gsap.fromTo(g1, { xPercent: 9, yPercent: -70 }, { xPercent: 0, yPercent: 0, duration: 0.42, ease: 'expo.in' });
    gsap.fromTo(g2, { xPercent: -9, yPercent: 70 }, { xPercent: 0, yPercent: 0, duration: 0.42, ease: 'expo.in', onComplete: () => { location.href = a.href; } });
  });

  /* the sliced title: a blade line runs through the word and follows the cursor */
  // o.zone: where the cursor is followed (a pop-up's own top part); o.delay: seconds before the cut. Gives back a function that cuts again.
  window.cutTitle = (s, o = {}) => {
    const st = { c: 0.56, a: -5.2, gap: 0, len: 0 }, wait = o.delay == null ? 0.75 : o.delay;
    const draw = () => {
      const w = s.offsetWidth, h = s.offsetHeight, d = Math.tan((st.a * Math.PI) / 180) * w * 0.56;
      s.style.setProperty('--yl', st.c * h - d + 'px'); s.style.setProperty('--yr', st.c * h + d + 'px');
      s.style.setProperty('--gap', st.gap + 'px'); s.style.setProperty('--rot', st.a + 'deg'); s.style.setProperty('--len', st.len);
    };
    draw();
    const wide = () => Math.max(5, s.offsetWidth * 0.0105);
    const cut = () => gsap.timeline({ delay: wait, onUpdate: draw }).to(st, { len: 1, duration: 0.28, ease: 'power4.in' }).to(st, { gap: () => wide() * 2.3, duration: 0.16, ease: 'power3.out' }).to(st, { gap: wide, duration: 0.9, ease: 'elastic.out(1, 0.45)' });
    let tl = cut();
    const toC = gsap.quickTo(st, 'c', { duration: 0.6, ease: 'power3.out', onUpdate: draw });
    const toA = gsap.quickTo(st, 'a', { duration: 0.8, ease: 'power3.out' });
    const zone = o.zone || s.closest('.hero, .head');
    let last = 0;
    if (zone && matchMedia('(hover: hover)').matches) zone.addEventListener('pointermove', function move(e) {
      if (!s.isConnected) { zone.removeEventListener('pointermove', move); return; }   // a word that was drawn anew: the new one listens now
      if (tl.isActive()) return;
      const r = s.getBoundingClientRect();
      const y = (e.clientY - r.top) / r.height, x = (e.clientX - r.left) / r.width;
      toC(gsap.utils.clamp(0.2, 0.84, y)); toA(gsap.utils.clamp(-8, 3, -8 + x * 9));
      const speed = Math.hypot(e.movementX, e.movementY), now = performance.now();
      if (speed > 55 && y > -0.1 && now - last > 500) { last = now; gsap.timeline({ onUpdate: draw }).to(st, { gap: wide() * 2.6, duration: 0.1 }).to(st, { gap: wide(), duration: 0.8, ease: 'elastic.out(1, 0.4)' }); }
    });
    window.addEventListener('resize', function size() { if (!s.isConnected) { window.removeEventListener('resize', size); return; } st.gap = wide(); draw(); });
    document.fonts && document.fonts.ready.then(draw);
    return () => { tl.kill(); st.gap = 0; st.len = 0; draw(); tl = cut(); };
  };
  $$('.slice').forEach((s) => window.cutTitle(s));

  /* the torch over the hero picture */
  const pic = $('.pic');
  if (pic) { const dim = $('.dim', pic); pic.parentNode.addEventListener('pointermove', (e) => { const r = pic.getBoundingClientRect(); gsap.to(dim, { '--mx': e.clientX - r.left + 'px', '--my': e.clientY - r.top + 'px', duration: 0.7, ease: 'power3.out', overwrite: true }); }); }

  /* sword trail: swing the mouse across a picture */
  const cv = $('#blade');
  if (matchMedia('(hover: hover)').matches) {
    const cx = cv.getContext('2d'); let pts = [], live = false;
    const size = () => { const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); };
    size(); window.addEventListener('resize', size);
    const LIFE = 260;
    const paint = () => {
      const now = performance.now(); pts = pts.filter((p) => now - p.t < LIFE);
      cx.clearRect(0, 0, innerWidth, innerHeight);
      if (!pts.length) { live = false; return; }
      if (pts.length < 2) { requestAnimationFrame(paint); return; }
      for (const [col, wide, blur] of [['rgba(140,50,255,.6)', 26, 22], ['rgba(224,190,255,.95)', 11, 8], ['#fff', 4, 0]]) {
        const up = [], dn = [];
        pts.forEach((p, i) => {
          const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          const k = i / (pts.length - 1), fade = 1 - (now - p.t) / LIFE, w = wide * 0.5 * Math.sin(Math.PI * Math.min(1, k * 0.94 + 0.03)) * fade * p.v;
          const nx = (-(b.y - a.y) / l) * w, ny = ((b.x - a.x) / l) * w; up.push([p.x + nx, p.y + ny]); dn.unshift([p.x - nx, p.y - ny]);
        });
        cx.beginPath(); [...up, ...dn].forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y))); cx.closePath();
        cx.fillStyle = col; cx.shadowColor = '#a24dff'; cx.shadowBlur = blur; cx.fill();
      }
      requestAnimationFrame(paint);
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !e.target.closest || !e.target.closest('[data-slash]')) return;
      const speed = Math.hypot(e.movementX, e.movementY); if (speed < 9 && !live) return;
      pts.push({ x: e.clientX, y: e.clientY, t: performance.now(), v: Math.min(1.5, 0.25 + speed / 55) });
      if (!live) { live = true; requestAnimationFrame(paint); }
    }, { passive: true });
  }

  /* entrances */
  const WAIT = 0.45, onScreen = (el) => el.getBoundingClientRect().top < innerHeight;
  const CUT0 = 'polygon(0% 0%, 0% 0%, -40% 100%, -40% 100%)', CUT1 = 'polygon(0% 0%, 140% 0%, 100% 100%, -40% 100%)';
  window.enter = (scope = document) => {
    $$('.mask', scope).forEach((m) => { const i = [...m.parentNode.children].filter((c) => c.classList.contains('mask')).indexOf(m); gsap.from(m.firstElementChild, { yPercent: 118, duration: 1.1, ease: 'expo.out', delay: (onScreen(m) ? WAIT : 0) + i * 0.1, scrollTrigger: { trigger: m, start: 'top 96%' } }); });
    $$('[data-rise]', scope).forEach((el) => gsap.from(el, { y: 34, opacity: 0, duration: 1, ease: 'expo.out', delay: (onScreen(el) ? WAIT : 0) + Number(el.dataset.rise || 0), scrollTrigger: { trigger: el, start: 'top 95%' } }));
    $$('[data-cut]', scope).forEach((el) => gsap.fromTo(el, { clipPath: CUT0 }, { clipPath: CUT1, duration: 1.15, ease: 'expo.inOut', delay: (onScreen(el) ? WAIT : 0) + Number(el.dataset.cut || 0), clearProps: 'clipPath', scrollTrigger: { trigger: el, start: 'top 88%' } }));
  };
  // call after the page's own script has filled its lists
  window.begin = () => {
    window.enter();
    const bg = $('.pic .bg, .head .bg');
    if (bg) { gsap.from(bg, { scale: 1.18, duration: 2, ease: 'expo.out', transformOrigin: '50% 30%' }); gsap.to(bg, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: bg.parentNode, start: 'top top', end: 'bottom top', scrub: true } }); }
    const champ = $('.champ'); if (champ) gsap.from(champ, { x: 220, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: champ.parentNode, start: 'top 55%' } });
    root.classList.add('ready');
  };

  /* pop-outs: Escape, backdrop and the X all close; focus goes back to what opened it */
  let opener = null;
  window.popOpen = (v) => { opener = document.activeElement; v.classList.add('on'); lenis.stop(); const f = $('.x', v); f && f.focus({ preventScroll: true }); };
  window.popClose = (v) => { v.classList.remove('on'); lenis.start(); if (window.UI) UI.stopVids(v); /* (a video in it stops) */ const b = opener && opener.isConnected ? opener : v.dataset.back && document.querySelector(v.dataset.back); if (b) b.focus({ preventScroll: true }); };
  // the dark part closes it only when the press began there too: text selected with the mouse and let go outside the card used to close
  // the pop-up and lose what was typed (20 December 2026). A click made by code, or by the keyboard, has no press and counts as before
  let pressed = null;
  document.addEventListener('pointerdown', (e) => { pressed = e.target; }, true);
  document.addEventListener('click', () => { pressed = null; });
  window.veilHit = (e, v) => e.target === v && (!pressed || pressed === v);
  $$('.veil').forEach((v) => v.addEventListener('click', (e) => { if (window.veilHit(e, v) || e.target.closest('.x')) window.popClose(v); }));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') $$('.veil.on').forEach(window.popClose);
    if (e.key !== 'Tab') return; const v = $$('.veil.on').pop(); if (!v) return; // Tab goes round inside the open pop-out, not to the page behind it
    const f = $$('a[href], button, input, select, textarea', v).filter((x) => !x.disabled && x.tabIndex >= 0 && x.getClientRects().length); if (!f.length) return;
    const a = document.activeElement, first = f[0], last = f[f.length - 1];
    if (!v.contains(a) || (e.shiftKey ? a === first : a === last)) { e.preventDefault(); (e.shiftKey ? last : first).focus({ preventScroll: true }); }
  });

  const two = (n) => String(n).padStart(2, '0');
  /* countdown to the next confirmed guild war, or to the time in the nearest data-at */
  let started = '';
  window.tick = () => {
    const n = WAR.next();
    $$('[data-count]').forEach((c) => {
      const box = c.closest('[data-at]'), at = box ? +box.dataset.at : n && n.at; if (!at) return;
      const s = Math.max(0, Math.floor((at - Date.now()) / 1000)), v = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60].map(two);
      c.textContent = c.dataset.count === 'all' ? v.join(':') : v[+c.dataset.count];
    });
    if (n && n.at <= Date.now() && started !== n.id) { started = n.id; document.dispatchEvent(new Event('store')); } // it just started
  };
  setInterval(window.tick, 1000);

  window.$ = $; window.$$ = $$; window.lenis = lenis;
});
