// The community part: who is signed in, guild pages, player lists and the chat.
// Runs after store.js and site.js, before pages.js. Every block only acts on its own page.
window.UI = (() => {
  const esc = WAR.esc, { jobs } = CONQUER;
  const COLORS = { violet: ['#8427f0', '#fff', 'Violet'], crimson: ['#cf1f3f', '#fff', 'Crimson'], ember: ['#f0702a', '#0a0414', 'Ember'], gold: ['#e5ad1b', '#0a0414', 'Gold'], jade: ['#1fae6e', '#0a0414', 'Jade'], teal: ['#1ba7b8', '#0a0414', 'Teal'], blue: ['#2b63ee', '#fff', 'Blue'], pink: ['#f05aa8', '#0a0414', 'Pink'] };
  const SCENES = { siege: ['Charge', 800, 1500], dragon: ['Meteonyker', 700, 1500], tower: ['Phoenix', 600, 1400], darkon: ['Darkon', 700, 1600], ankou: ['Ankou', 600, 1400], lykanos: ['Lykanos', 600, 1024] };
  // a guild's colour (Alfred, 22 December 2026: "no option for custom color, you know the rgb custom?"): one of the 8 above, or any colour
  // its leader picked, saved as a code like #ff2a6d. A picked colour stays readable by itself: one too dark to see on the site's
  // near-black is shown lighter (same hue), and the writing on it is white or near-black, whichever reads better
  const HEX = /^#[0-9a-f]{6}$/, NIGHT = '#0a0414', isHex = (k) => HEX.test(k || '');
  const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const lum = (h) => rgbOf(h).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const toHex = (...v) => '#' + v.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0')).join('');
  const lift = (h) => {   // lighter in small steps, same hue and strength, until it stands out from the near-black at least 3 to 1
    if (!isHex(h) || ratio(h, NIGHT) >= 3) return h;
    const [r, g, b] = rgbOf(h), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let l = (mx + mn) / 2;
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, k = !d ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    const at = (L) => { const C = (1 - Math.abs(2 * L - 1)) * s, X = C * (1 - Math.abs((k % 2) - 1)), m = L - C / 2; return toHex(...[[C, X, 0], [X, C, 0], [0, C, X], [0, X, C], [X, 0, C], [C, 0, X]][Math.floor(k) % 6].map((v) => (v + m) * 255)); };
    let out = h; while (l < 1 && ratio(out, NIGHT) < 3) { l = Math.min(1, l + 0.01); out = at(l); } return out;
  };
  const hue = (k) => { if (Object.hasOwn(COLORS, k || '')) return COLORS[k]; if (!isHex(k)) return COLORS.violet; const c = lift(k); return [c, ratio(c, '#ffffff') >= ratio(c, NIGHT) ? '#fff' : NIGHT, 'Custom']; };
  // what a leader types in the colour code box: #ff2a6d, ff2a6d, #f26, or three numbers from 0 to 255 (255, 42, 109 or rgb(255 42 109)); '' = not a colour
  const readHue = (t) => { t = String(t || '').trim().toLowerCase(); let m = t.match(/^#?([0-9a-f]{6})$/); if (m) return '#' + m[1]; m = t.match(/^#?([0-9a-f]{3})$/); if (m) return '#' + [...m[1]].map((x) => x + x).join('');
    const n = t.replace(/^rgba?\s*\(|\)$/g, '').split(/[\s,]+/).filter(Boolean); return n.length === 3 && n.every((v) => /^\d{1,3}$/.test(v) && +v <= 255) ? toHex(...n.map(Number)) : ''; };
  const tint = (g) => { const c = hue(g.color); return `--gc:${c[0]};--gi:${c[1]}`; };
  const initials = (t) => { const w = t.replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).filter(Boolean); return ((w.length > 1 ? [...w[0]][0] + [...w[1]][0] : [...(w[0] || t)].slice(0, 2).join('')) || '?').toUpperCase(); };
  const crest = (g) => (g.logo ? `<img class="cr" src="${esc(g.logo)}" alt="${esc(g.name)} logo">` : `<span class="cr sh" style="${tint(g)}" aria-hidden="true"><b class="tall">${esc(initials(g.name || '?'))}</b></span>`);
  const name = (t, tag = 'b') => `<${tag} class="tall" style="--n:${Math.max(7, t.length)}">${esc(t)}</${tag}>`;
  // a guild's page by its name, /sirius (21 December 2026); gu: the same, ready to stand in HTML
  const page = (g) => (g.home ? './' : GUILD.url(g)), gu = (g, tab, more) => esc(GUILD.url(g, tab, more));
  // A name that has to stay on one line. The styles already make a long name smaller by counting its letters; this measures the real letters
  // (W and M are wide, other alphabets wider still), and when one line would get too small to read it lets the name take two lines.
  const FIT = '.mate > .tall, .vs b, .foe b, .req .g > b, .gld h2, .versus .nm > b, .pop .info h2, .ghead .id h1';
  const fit = () => {
    const els = [...document.querySelectorAll(FIT)];
    els.forEach((h) => { if (h.style.fontSize) h.style.fontSize = ''; h.classList.toggle('two', false); }); // back to what the styles say, then measure all, then set all
    els.map((h) => {
      const box = h.offsetParent, need = h.scrollWidth, room = h.classList.contains('slice') && box ? box.clientWidth - h.offsetLeft : h.clientWidth; // a sliced title is as wide as its word: its room is what is left of its row
      if (!room) return null; const cs = getComputedStyle(h), size = parseFloat(cs.fontSize), gap = parseFloat(cs.columnGap) || 0, fits = need <= room;
      if (fits && size >= 13) return null; // fine as the styles drew it
      return [h, Math.floor(size * (room - gap) / (need - gap) * 9.9) / 10, fits];
    }).forEach((m) => {
      if (!m) return; const [h, one, fits] = m; // one: the size at which the name exactly fills one line
      if (one >= 13) h.style.fontSize = (fits ? Math.min(one, 16) : one) + 'px'; // fits: the letter count had made it smaller than it needed to be
      else { h.classList.toggle('two', true); h.style.fontSize = Math.max(13, Math.floor(one * 1.8)) + 'px'; }
    });
  };
  { let t = 0; const soon = () => { cancelAnimationFrame(t); t = requestAnimationFrame(fit); };
    window.addEventListener('resize', soon); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    new MutationObserver((l) => { if (l.some((m) => (m.target.nodeType === 1 && m.target.closest(FIT)) || [...m.addedNodes].some((n) => n.nodeType === 1 && (n.matches(FIT) || n.querySelector(FIT))))) fit(); }).observe(document.body, { childList: true, subtree: true }); // whenever a list is drawn
    document.addEventListener('click', () => setTimeout(fit, 120)); } // and for a pop-up that has just opened
  const lock = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 11V7.5a4 4 0 0 1 8 0V11" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M4 10.5h16V22H4zM12 14a1.7 1.7 0 0 0-.9 3.1V19h1.8v-1.9A1.7 1.7 0 0 0 12 14z" fill="currentColor" fill-rule="evenodd"/></svg>';
  const scene = (b) => (b && !SCENES[b] ? { src: b } : { src: `img/${b || 'siege'}-${SCENES[b || 'siege'][2]}.webp`, set: `img/${b || 'siege'}-${SCENES[b || 'siege'][1]}.webp ${SCENES[b || 'siege'][1]}w, img/${b || 'siege'}-${SCENES[b || 'siege'][2]}.webp ${SCENES[b || 'siege'][2]}w` });
  // a drawn picture as a file small enough to keep: a logo keeps its see-through parts, a photo becomes a JPG
  const pack = async (c, clear) => {
    const as = (type, q) => new Promise((r) => c.toBlob(r, type, q)); let f = null;
    for (const [type, q] of clear ? [['image/webp', 0.86], ['image/jpeg', 0.8]] : [['image/jpeg', 0.78], ['image/jpeg', 0.6], ['image/jpeg', 0.42]]) { f = await as(type, q); if (f && f.size < 650000) return f; }
    return f;
  };
  // makes a chosen picture small enough to keep, whatever the camera gave us
  const shrink = (file, max, clear) => new Promise((ok, no) => {
    const u = URL.createObjectURL(file), im = new Image(); const end = (f, v) => { URL.revokeObjectURL(u); f(v); }, bad = () => end(no, new Error('This browser cannot open that picture. Try a JPG or PNG.'));
    im.onerror = bad;
    im.onload = async () => {
      if (!im.naturalWidth) return bad();
      const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const f = await pack(c, clear); f ? end(ok, f) : bad();
    };
    im.src = u;
  });
  /* Moving pictures (Alfred, 30 December 2026: the other guilds asked for a GIF as their logo and banner). A GIF off the internet is often many
     MB, so the browser takes it apart, makes every frame smaller and puts them back together as one moving WebP: the same picture, a
     fraction of the size, and the glow keeps its soft edges. A browser that can not do that (older iPhones) sends the GIF as it is, if it
     is small enough. Answers null when the picture does not move: then it goes the ordinary way. */
  const CAP = { logo: 400000, banner: 1500000 };
  const isMoving = (b) => {
    const at = (i, t) => [...t].every((c, k) => b[i + k] === c.charCodeAt(0));
    if (at(0, 'RIFF') && at(8, 'WEBP')) return at(12, 'VP8X') && !!(b[20] & 2);
    if (!at(0, 'GIF8')) return false;
    let i = 13 + (b[10] & 128 ? 3 << ((b[10] & 7) + 1) : 0), n = 0; // walks the blocks of the GIF and counts its frames
    const skip = () => { while (i < b.length && b[i]) i += b[i] + 1; i++; };
    while (i < b.length) { if (b[i] === 0x21) { i += 2; skip(); } else if (b[i] === 0x2c) { if (++n > 1) return true; const p = b[i + 9]; i += 10 + (p & 128 ? 3 << ((p & 7) + 1) : 0) + 1; skip(); } else break; }
    return false;
  };
  const webpOf = (frames, w, h) => { // frames: [the bytes of one WebP picture, how long it shows]
    const u24 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255], u32 = (n) => [...u24(n), (n >>> 24) & 255], tag = (t) => [...t].map((c) => c.charCodeAt(0));
    const parts = [], add = (t, len, ...d) => { parts.push(new Uint8Array([...tag(t), ...u32(len)]), ...d); if (len & 1) parts.push(new Uint8Array(1)); };
    add('VP8X', 10, new Uint8Array([0x12, 0, 0, 0, ...u24(w - 1), ...u24(h - 1)])); add('ANIM', 6, new Uint8Array(6)); // 0x12: it moves and may be see-through. Six zeros: it plays for ever
    for (const [b, ms] of frames) {
      const keep = []; let i = 12, len = 16;
      while (i + 8 <= b.length) { const t = String.fromCharCode(...b.subarray(i, i + 4)), n = b[i + 4] | (b[i + 5] << 8) | (b[i + 6] << 16) | (b[i + 7] << 24), end = Math.min(b.length, i + 8 + n + (n & 1)); if (/^(ALPH|VP8 |VP8L)$/.test(t)) { keep.push(b.subarray(i, end)); len += end - i; } i = end; }
      add('ANMF', len, new Uint8Array([...u24(0), ...u24(0), ...u24(w - 1), ...u24(h - 1), ...u24(ms), 2]), ...keep); // 2: each frame replaces the one before it
    }
    const size = parts.reduce((n, p) => n + p.length, 4); return new Blob([new Uint8Array([...tag('RIFF'), ...u32(size), ...tag('WEBP')]), ...parts], { type: 'image/webp' });
  };
  const moving = async (file, max, what, busyNow) => {
    if (!/^image\/(gif|webp)$/.test(file.type)) return null;
    const cap = CAP[what], mb = (n) => (n / 1e6).toFixed(1) + ' MB'; if (file.size > 40e6) throw new Error('That GIF is too big. Use one under 40 MB.');
    const buf = await file.arrayBuffer(); if (!isMoving(new Uint8Array(buf))) return null;
    busyNow();
    const c = document.createElement('canvas'); c.width = c.height = 2; const can = 'ImageDecoder' in window && (await new Promise((r) => c.toBlob(r, 'image/webp'))).type === 'image/webp' && (await ImageDecoder.isTypeSupported(file.type));
    if (!can) { if (file.size <= cap) return file; throw new Error(`This browser can only take a GIF up to ${mb(cap)}, and yours is ${mb(file.size)}. Try it in Chrome on a computer: there it is made smaller for you.`); }
    const dec = new ImageDecoder({ data: buf, type: file.type });
    try {
      await dec.tracks.ready; await dec.completed; const n = dec.tracks.selectedTrack.frameCount, at = []; let total = 0;
      const frame = async (i) => (await dec.decode({ frameIndex: i })).image;
      for (let i = 0; i < n; i++) { const f = await frame(i), ms = Math.round((f.duration || 0) / 1000); at.push(total); total += ms < 20 ? 100 : ms; f.close(); }
      for (const [size, q, most] of [[1, 0.74, 75], [0.85, 0.62, 60], [0.7, 0.5, 48], [0.55, 0.42, 36], [0.4, 0.36, 24]]) {
        const gap = Math.max(60, total / most) - 5, pick = []; for (let i = 0; i < n; i++) if (!pick.length || at[i] - at[pick[pick.length - 1]] >= gap) pick.push(i);
        const out = []; let sum = 0, x = null;
        for (let k = 0; k < pick.length && sum <= cap; k++) {
          const f = await frame(pick[k]);
          if (!x) { const z = Math.min(1, (max * size) / Math.max(f.displayWidth, f.displayHeight)); c.width = Math.max(1, Math.round(f.displayWidth * z)); c.height = Math.max(1, Math.round(f.displayHeight * z)); x = c.getContext('2d'); }
          x.clearRect(0, 0, c.width, c.height); x.drawImage(f, 0, 0, c.width, c.height); f.close();
          const b = new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/webp', q))).arrayBuffer()); sum += b.length + 24;
          out.push([b, (k + 1 < pick.length ? at[pick[k + 1]] : total) - at[pick[k]]]);
        }
        if (sum <= cap) return webpOf(out, c.width, c.height);
      }
    } catch (e) { console.warn('GIF:', e); throw new Error('This browser cannot open that GIF. Try another one.'); } finally { dec.close(); }
    throw new Error('That GIF is too long to keep. Use a shorter one.');
  };
  const jobList = ['First job', 'Second job', 'Third job'].map((l, i) => `<optgroup label="${l}">${Object.keys(jobs).filter((j) => jobs[j].tier === i + 1).map((j) => `<option value="${j}">${jobs[j].name}</option>`).join('')}</optgroup>`).join('');
  // one guild war request or announced war, for whoever may answer it
  // the whole announcement of a war: the time, where to gather, who respawns where, and the rules both leaders agreed to
  const facts = (w) => [['Time', `${WAR.span(w)} Philippine time`], ...(WAR.regroup(w) ? [['Regroup', WAR.regroup(w)]] : []), ...(w.place ? [['Location', w.place]] : []), ...(w.star ? [['Lodestar', w.star.name], ['Lodelight', w.light.name]] : [])];
  // part: 'facts' leaves the rules out. tag: the heading the word Rules is written in (h2 where the page has no h2 above it)
  const brief = (w, part, tag = 'h3') => `<dl class="brief">${facts(w).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${part !== 'facts' && WAR.rules(w).length ? `<div class="rl"><${tag} class="tall">Rules</${tag}><ul>${WAR.rules(w).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}`;
  const warCard = (w, btns) => `<article class="req"><div class="d"><b class="tall">${WAR.date(w.at, { month: 'short', day: 'numeric' })}</b><span>${WAR.date(w.at, { weekday: 'long' })}, ${WAR.clock(w.at)}</span></div><div class="g">${name(w.title)}<p>${w.status === 'waiting' ? `Asked by ${esc(GUILD.get(w.a).name)}${GUILD.get(w.a).discord ? `. Leader ${esc(GUILD.get(w.a).leader)}, ${esc(ME.tag(GUILD.get(w.a).discord))}` : ''}` : WAR.dayOf(w.at) < WAR.dayOf(Date.now()) ? 'Played. Its result is not in yet.' : w.B.foe ? `${WAR.players(w, w.A.id).length} on the ${esc(w.A.name)} list` : `${WAR.players(w, w.A.id).length} against ${WAR.players(w, w.B.id).length} players on the lists`}</p>${WAR.started(w) ? '' : brief(w, w.status === 'waiting' ? '' : 'facts')}${w.note ? `<p class="nt">${esc(w.note)}</p>` : ''}</div><div class="b">${btns}</div></article>`;
  // a short message over the page, for things that happen away from where you are looking
  let tip = null, tipT = 0;
  const toast = (text, bad, html) => { if (!tip) { tip = document.createElement('p'); tip.className = 'toast'; tip.setAttribute('role', 'status'); document.body.append(tip); } if (html) tip.innerHTML = html; else tip.textContent = text; tip.classList.toggle('bad', !!bad); void tip.offsetWidth; tip.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove('on'), bad ? 9000 : 5500); };
  // while a change is on its way to the server, its button waits and can not be pressed twice
  // a field or button again after its part of the page is drawn anew: by its id, its name, or its data-* marks (none: it can not be found)
  const keyOf = (el) => {
    const tick = el.type === 'checkbox' || el.type === 'radio';
    if (el.id) return '#' + CSS.escape(el.id);
    if (el.name) return `${el.tagName.toLowerCase()}[name="${CSS.escape(el.name)}"]` + (tick ? `[value="${CSS.escape(el.value)}"]` : '');
    const d = [...el.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
    return d ? el.tagName.toLowerCase() + d : null;
  };
  // the keyboard keeps its place when that part of the page is redrawn (20 December 2026: it fell back to the top of the page, and what
  // was typed next went nowhere)
  const holdFocus = (root, write) => {
    const a = document.activeElement, k = a && a !== root && root.contains(a) ? keyOf(a) : null;
    let at = null; if (k) try { if (typeof a.selectionStart === 'number') at = [a.selectionStart, a.selectionEnd]; } catch { /* not a text field */ }
    keepVids(root, write);   // (a video that plays goes on playing)
    if (!k || document.activeElement === a) return;
    const b = root.querySelector(k); if (!b) return;
    b.focus({ preventScroll: true }); if (at) try { b.setSelectionRange(at[0], at[1]); } catch { /* not a text field */ }
  };
  // what someone typed, ticked or picked and has not saved yet stays when that part of the page is redrawn (the page redraws itself when
  // anybody changes something). A picked picture too, since 20 December 2026: it used to be dropped without a word
  const keepTyped = (root, write) => {
    const was = $$('input, textarea, select', root).filter((el) => el.id || el.name).map((el) => {
      const tick = el.type === 'checkbox' || el.type === 'radio', key = keyOf(el);
      if (el.type === 'file') return el.files && el.files.length ? { key, files: el.files } : null;
      if (tick ? el.checked === el.defaultChecked : el.tagName === 'SELECT' ? [...el.options].every((o) => o.selected === o.defaultSelected) : el.value === el.defaultValue) return null;
      return { key, tick, v: tick ? el.checked : el.value };
    }).filter(Boolean);
    holdFocus(root, () => {
      write();
      was.forEach((x) => { const el = root.querySelector(x.key); if (!el) return; if (x.files) { try { el.files = x.files; } catch { /* an old browser: picked again by hand */ } } else if (x.tick) el.checked = x.v; else el.value = x.v; });
    });
  };
  const busy = async (b, fn) => { if (!b) return fn(); if (b.disabled) return undefined; b.disabled = true; b.classList.add('wait'); try { return await fn(); } finally { b.disabled = false; b.classList.remove('wait'); } };
  // what waits for CONQUER's leader and officers, part by part: [part of the leader page, how many, one, more than one]
  // the read-only field with the name from the sign-in: their Discord name, or the username of an account made here
  const lockName = (el, label) => { const u = ME.user() || {}, l = document.querySelector(`label[for="${el.id}"]`), h = document.getElementById('h-' + el.id); el.value = u.discord || ''; if (l) l.textContent = u.site ? 'Your username' : label; if (h) h.textContent = u.site ? 'From your account on this site.' : 'From your Discord sign-in.'; };
  const todo = () => (!ME.boss() ? [] : [['players', TEAM.waiting().length, 'new player', 'new players'], ['guilds', GUILD.waiting().length, 'new guild', 'new guilds'],
    ['waiting', WAR.waiting('conquer').length, 'guild war request', 'guild war requests'],
    ['report', WAR.due('conquer').length, 'result to report', 'results to report'], ['full', GUILD.asking().length, 'guild asking for the full page', 'guilds asking for the full page']].filter((t) => t[1]));
  // a member on a front page (CONQUER's, and every other guild's): their own picture or the art of their class, their rank, name, level and class
  const fitN = (m) => m.name.length + String(m.level).length + 1; // letters a card heading has to fit on one line: the styles make a long one smaller
  const face = (m, lazy = true) => (m.photo ? `<img class="own" src="${esc(m.photo)}" alt="Character picture of ${esc(m.name || 'this player')}"${lazy ? ' loading="lazy"' : ''}>` : VIEWS.fig(m.job, lazy)); // their own picture, or the class art
  const jobName = (m) => (jobs[m.job] || jobs.vagrant).name;
  const TINT = ['deep', 'orchid', 'violet'];
  const mate = (m, i, href) => `<a class="mate${m.role === 'leader' && !i ? ' boss' : ''}" href="${href}"><div class="panel ${i ? TINT[i % 3] : 'violet'}">${face(m)}<span class="rank">${m.rank}</span></div><h3 class="tall" style="--n:${fitN(m)}">${esc(m.name)} <span>${m.level}</span></h3><p>${jobName(m)}</p></a>`;
  const link = (w) => `match?w=${w.id}`, n = (w, g) => WAR.players(w, g.id).length;
  // a war's result for the news: who won, and the MVP each side named (MVP: Midknightsnack for CONQUER, Esil for DEFIANT)
  const mvp = (w) => { const l = [w.A, w.B].filter((g) => WAR.mvpOf(w, g.id)).map((g) => `${esc(WAR.mvpOf(w, g.id))} for ${esc(g.name)}`); return l.length ? `MVP: ${l.join(', ')}` : ''; };
  const last = (r) => `Latest result: ${esc(r.title)}, ${esc(WAR.told(r))}.${mvp(r) ? ` ${mvp(r)}.` : ''}`;
  // The guild war news of one guild, the same on CONQUER's front page, pop-up and events page as on every other guild's front page.
  // us: whose news it is; logo(): their logo for the pop-up; others(): their other wars coming up.
  // Each view gets w: their next war that is not over yet (on: it has started) and r: their newest result, shown until a newer one replaces it (once a war's result is in, it is news, not on).
  const warViews = ({ us, logo, others }) => { const vs = (w) => (WAR.has(w, us) ? (w.A.id === us ? w.B : w.A) : null); return {
      hero: (w, on, r) => (w ? `<span>${on ? 'Guild war today' : 'Next guild war in'}</span>${on ? '<b>It has started</b>' : '<b role="timer" data-count="all">00:00:00:00</b>'}<a class="vsl" href="${link(w)}">${esc(w.title)}</a><span>${WAR.when(w.at)}</span>`
        : r ? `<span>Latest guild war, ${WAR.date(r.at)}</span><b>${esc(WAR.told(r))}</b><a class="vsl" href="${link(r)}">${esc(r.title)}</a>${mvp(r) ? `<span>${mvp(r)}</span>` : ''}` : '<span>Guild war</span><b>No date yet</b><span>Is your guild up for it?</span>'),
      front: (w, on, r) => (w ? `<div class="vs">${name(w.A.name)}<i class="tall">vs</i>${name(w.B.name)}</div><p class="on">${WAR.date(w.at)}</p>${brief(w)}<a class="whos" href="${link(w)}">${w.B.foe ? `${n(w, w.A)} from ${esc(w.A.name)} so far` : `${n(w, w.A)} against ${n(w, w.B)} so far`}. See who plays</a>`
        : r ? `<div class="vs">${name(r.A.name)}<i class="tall">vs</i>${name(r.B.name)}</div><p class="on">${esc(WAR.told(r))}, ${WAR.date(r.at)}</p><dl class="brief">${[r.A, r.B].map((g) => `<div><dt>MVP of ${esc(g.name)}</dt><dd>${esc(WAR.mvpOf(r, g.id) || 'Not named')}</dd></div>`).join('')}</dl><a class="whos" href="${link(r)}">See the war</a>` : '<p class="on">No guild war on the calendar right now.</p>'),
      also: (w, on, r) => { const l = others().slice(0, 3); return (w && r ? `<p class="alsot">Latest result</p><ul><li><a href="${link(r)}"><b>${esc(r.title)}</b>${esc(WAR.told(r))}${mvp(r) ? `. ${mvp(r)}` : ''}</a></li></ul>` : '') + (l.length ? `<p class="alsot">Also coming up</p><ul>${l.map((x) => `<li><a href="${link(x)}"><b>${esc(x.title)}</b>${WAR.date(x.at, { weekday: 'short', month: 'short', day: 'numeric' })}, ${WAR.clock(x.at)}</a></li>`).join('')}</ul>` : ''); },
      pop: (w, on, r) => (w ? `<p class="up">${on ? 'Guild war today' : 'Upcoming guild war'}</p>${vs(w) ? '<i class="tall">vs</i>' : ''}<div class="foe">${name(vs(w) ? vs(w).name : w.title)}</div><p class="on">${WAR.when(w.at)}</p>${on ? '' : '<p class="cd"><b class="tall" role="timer" data-count="all">00:00:00:00</b><span>to go</span></p>'}${r ? `<p class="on last">${last(r)}</p>` : ''}`
        : r ? `<p class="up">Guild war result</p>${vs(r) ? '<i class="tall">vs</i>' : ''}<div class="foe">${name(vs(r) ? vs(r).name : r.title)}</div><p class="on">${esc(WAR.told(r))}, ${WAR.date(r.at)}.${mvp(r) ? `<br>${mvp(r)}.` : ''}</p>`
        : `<p class="up">No guild war yet</p><i class="tall">vs</i><div class="foe"><b class="tall" style="--n:10">Your guild</b></div><p class="on">Want to be the next one?</p>`),
      big: (w, on, r) => (w ? `<div class="units">${['days', 'hours', 'minutes', 'seconds'].map((u, i) => `<div><b data-count="${i}">00</b><span>${u}</span></div>`).join('')}</div><p class="say">${on ? 'The guild war is today:' : 'until the next guild war:'} ${esc(w.title)}, ${WAR.when(w.at)}.${r ? `<span class="last">${last(r)} <a class="textlink" href="${link(r)}">See the war</a></span>` : ''}</p>`
        : r ? `<div class="res"><h2 class="tall" style="--n:${Math.max(7, WAR.told(r).length)}">${esc(WAR.told(r))}</h2></div><p class="say">${esc(r.title)}, ${WAR.date(r.at)}.${mvp(r) ? `<br>${mvp(r)}.` : ''}<br><a class="cta dark" href="${link(r)}">See the war</a></p>`
        : '<h2 class="tall">No war yet</h2><p class="say">Is your guild up for it?<br><a class="cta dark" href="war">Schedule a guild war</a></p>'),
  }; };
  // a pop-up that opens by itself waits for the first sign of life on the page (never on top of a page nobody touched yet), and at least 2.6 seconds
  const soon = (fn) => { const born = performance.now(), kinds = ['pointermove', 'wheel', 'touchend', 'keydown', 'scroll']; let due = false;
    const wake = () => { if (due) return; due = true; kinds.forEach((k) => window.removeEventListener(k, wake)); setTimeout(fn, Math.max(500, 2600 - (performance.now() - born))); };
    kinds.forEach((k) => window.addEventListener(k, wake, { passive: true })); };
  // and only when nothing else is open and nobody is typing
  const free = () => !$('.veil.on') && !$('.sheet.on') && !!$('.gate.open') && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
  // The welcome pop-up of a front page, CONQUER's and every other guild's (Alfred, 2026-12-20: "change the pop up in front page ... to a
  // welcome msg instead ... make it interesting ... put there recent announcement and event ... if there is pinned event you display
  // that instead"). On top the welcome: a greeting by the clock of whoever reads it (by name once they are signed in), the guild's name
  // cut by the blade (the cut follows the cursor), one line of a few that changes from visit to visit, and the guild's numbers. Under
  // it the pinned post (else the newest), the guild war, and how to join.
  let turn = 0; try { turn = (+localStorage.getItem('conquer-hello') || 0) + 1; localStorage.setItem('conquer-hello', turn); } catch { /* private window: the first line */ }
  const LINES = {
    us: ['We fly for fun, and we fight for fun too. Have a look around.', 'A casual Flyff Universe guild. Every class is welcome, and guild wars are always your choice.', 'Boss fights, friendly guild wars and good company. That is why we are here.'],
    ours: ['Good to have you back. Here is what is new in the guild.', 'Glad you are here. Catch up on the news before you fly off.', 'Welcome home. Here is what is happening in the guild.'],
    them: (g) => [`${g} is one of the guilds on the CONQUER site. Have a look around.`, `Meet the members of ${g}, read its news, or ask it for a guild war.`],
    theirs: (g) => [`Good to have you back. Here is what is new in ${g}.`, `Glad you are here. Catch up on the news of ${g}.`],
  };
  const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
  // el: the top part of the pop-up. o: { title: the guild's name, us: it is CONQUER, logo: its logo or shield, bg: its picture, mine: the reader belongs to it, nums: [[16, 'members'], ...] }
  const hello = (el, o) => {
    if (!el) return;
    const u = ME.user(), who = (ME.player() || ME.card() || {}).name || (u && (u.shown || u.discord)) || 'adventurer', l = LINES[o.us ? (o.mine ? 'ours' : 'us') : (o.mine ? 'theirs' : 'them')], lines = typeof l === 'function' ? l(o.title) : l;
    const say = `Welcome ${o.mine ? 'back ' : ''}to`, t = esc(o.title), nums = o.nums.filter(([n]) => n > 0), late = new Date().getHours() < 5;
    const h = `<img class="bg" src="${esc(o.bg.src)}"${o.bg.set ? ` srcset="${o.bg.set}" sizes="100vw"` : ''} alt=""><div class="em">${o.logo}</div><div class="tx"><p class="hey">${greet()}, ${esc(who)}${late ? '?' : ''}</p>`
      + `<h2 class="hw" id="news-t" aria-label="${say} ${t}"><span class="wt tall" aria-hidden="true">${say}</span><span class="tall slice" style="--n:${Math.max(7, [...o.title].length)}" aria-hidden="true"><span class="up">${t}</span><span class="lo">${t}</span><i class="edge"></i></span></h2>`
      + `<p class="line">${esc(lines[turn % lines.length])}</p>${nums.length ? `<ul class="nums">${nums.map(([n, one, many]) => `<li><b class="tall" data-n="${n}">${n}</b>${n === 1 ? one : many}</li>`).join('')}</ul>` : ''}</div>`;
    if (el._h === h) return; el._h = h; el.innerHTML = h;
    el._cut = window.cutTitle($('.slice', el), { zone: el, delay: 0.45 });   // (drawn while the pop-up is open: the cut plays at once; else when it opens)
  };
  // the post in a welcome pop-up: the pinned one, else the newest (NEWS.list puts the pinned one first), with its own picture if it has one
  // (a post with a YouTube link and no picture of its own: its video in the picture's place, and it plays right there)
  const popPost = (team) => { const p = NEWS.list(team)[0]; if (!p) return ''; const t = String(p.text || ''), v = p.bigUrl ? null : videoOf(t);
    return `<div class="ask${p.bigUrl || v ? ' wpic' : ''}">${p.bigUrl ? `<div class="ph">${postPic(p, '', false)}</div>` : v ? `<div class="ph vph">${vbox(v, p.id, p.title)}</div>` : ''}<div class="tx"><div class="mt"><span class="lab">${p.pinned ? `${ICON.pin}Pinned announcement` : 'Latest announcement'}</span>${postWhen(p.at, p.by)}</div><h3 class="tall">${esc(p.title)}</h3><p>${linked(short(t, 180))}</p><a class="cta bone" href="${team === 'conquer' ? 'events' : gu(team, 'news')}#p-${esc(p.id)}">Read the post</a></div></div>`; };
  const bulletin = (v) => {
    popOpen(v); const box = $('.pop', v), hi = $('.hi', v); box.tabIndex = -1; box.focus({ preventScroll: true }); box.scrollTop = 0;
    if (hi) {   // the welcome: the picture settles, the logo lands, the words rise, the blade cuts the name, the numbers count up
      if (hi._cut) hi._cut();
      gsap.from($$('.bg', hi), { scale: 1.16, duration: 1.8, ease: 'expo.out', clearProps: 'transform' });
      gsap.from($$('.em > *', hi), { scale: 0.5, opacity: 0, duration: 0.8, ease: 'back.out(1.7)', delay: 0.12, clearProps: 'transform,opacity' });
      gsap.from($$('.hey, .wt, .line, .nums > li', hi), { y: 26, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.07, delay: 0.2, clearProps: 'transform,opacity' });
      $$('.nums b', hi).forEach((b) => { const n = +b.dataset.n, at = { v: 0 }; if (n > 1) gsap.to(at, { v: n, duration: 1.1, delay: 0.55, ease: 'power2.out', onUpdate: () => { b.textContent = Math.round(at.v); }, onComplete: () => { b.textContent = n; } }); });
    }
    gsap.from($$('.more > *', v), { y: 36, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.08, delay: hi ? 0.4 : 0.15, clearProps: 'transform,opacity' });
  };
  // how big a chosen picture is ([0, 0] when this browser can not tell)
  const size = (file) => new Promise((ok) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { ok([im.naturalWidth, im.naturalHeight]); URL.revokeObjectURL(u); }; im.onerror = () => { ok([0, 0]); URL.revokeObjectURL(u); }; im.src = u; });
  // A photo wall with its pop-up: CONQUER's Gallery page and the Photos tab of every other guild (part 3, 19 December 2026). Whoever may
  // add photos gets the Add photos button; only the leader and officers get Remove in the pop-up. o: { root (holds .share with its file
  // input, .gsaid, .wall and .wallnone), pop (#light), list(), can(), boss(), add(big, small, w, h), drop(id), none(can), back (where the
  // page scrolls to after adding: 0 is the top) }. Answers draw(), to call whenever the site data may have changed. The pop-up's own
  // buttons are wired once and work for the newest wall (a guild page rebuilds its tab when the guild changes).
  // A photo wall: CONQUER's Gallery page and the Photos tab of every other guild. Each photo has a title (Alfred, 2026-12-20: "put a title
  // on each photo ... just limit the characters allowed. maybe 48 chars"), under it on the wall and under it when it is open. Picking
  // photos opens Add photos, the pop-up of Create post with a title box for each one; Add stays grey until each has its title. The one who
  // shared a photo gets Edit photo when it is open, for its title or another picture ("edit ... for title editing and changing photo").
  // Only the wall's leader and officers remove photos, as before.
  // Like (21 December 2026, Alfred: "allow people to like the photos in gallery? basically build a like button here"): under each photo,
  // next to its title, a Like button with how many like it, and the same under the photo when it is open. The same people as on posts.
  // o: { root, pop (#light), list(), can() (may add), boss() (may remove), add(big, small, w, h, title), edit(id, title, pic), drop(id), like(id, on), back, none(can) }
  const TMAX = 48;
  const tbox = (id, label) => `<div class="tl"><label class="vh" for="${id}">${label}</label><input id="${id}" type="text" maxlength="${TMAX * 2}" autocomplete="off" placeholder="Title"><span class="n" aria-hidden="true">0/${TMAX}</span></div>`;
  // (the box itself lets through twice as many, since a browser counts an emoji or a fancy letter as two: the cut is made here, by real letters)
  const count = (el) => { let c = [...el.value]; if (c.length > TMAX) { c = c.slice(0, TMAX); el.value = c.join(''); } const n = $('.n', el.parentElement); if (n) n.textContent = `${c.length}/${TMAX}`; };
  // a picked file made small enough to keep: the photo and a small copy for the wall, and its size after shrinking
  const made = async (f) => { const [w, h] = await size(f), k = Math.min(1, 1600 / Math.max(w, h, 1)); return { big: await shrink(f, 1600, false), small: await shrink(f, 640, false), w: Math.round(w * k), h: Math.round(h * k) }; };
  const wall = (o) => {
    const { root, pop } = o, img = $('img', pop), tt = $('.lt', pop), cap = $('.ctl span', pop), rm = $('.rm', pop), lk = $('.lkc', pop), lkb = lk && $('[data-plike]', lk), lkn = lk && $('.lkn', lk);
    const wl = $('.wall', root), none = $('.wallnone', root), share = $('.share', root), input = $('input[type=file]', share), said = $('.gsaid', root);
    let list = [], i = 0, sig = '', first = true, tell = 0; const going = new Set();
    const say = (t, bad, stay) => { clearTimeout(tell); said.hidden = !t; said.textContent = t; said.classList.toggle('bad', !!bad); if (t && !bad && !stay) tell = setTimeout(() => { said.hidden = true; }, 6000); };
    // the buttons under an open photo: Edit photo for the one who shared it, Remove this photo (asks first) for the leader and officers
    const sure = (on) => { const p = list[i] || {}; $('[data-ed]', rm).hidden = on || !p.mine; $('[data-rm]', rm).hidden = on || !o.boss(); $('[data-sure]', rm).hidden = !on; $('[data-keep]', rm).hidden = !on; if (lk) lk.hidden = on || typeof p.likes !== 'number'; };
    // Like under the open photo, and how many like it (as under a post)
    const lkShow = () => {
      const p = list[i]; if (!lk || !p || typeof p.likes !== 'number') return;
      lkb.classList.toggle('on', !!p.liked); lkb.setAttribute('aria-pressed', String(!!p.liked));
      lkn.innerHTML = p.likes ? `${ICON.like}${p.likes} ${p.likes === 1 ? 'like' : 'likes'}` : '';
    };
    // the Like buttons on the wall, changed in place when only the likes changed (the keyboard stays on the one just pressed)
    const lkSay = (p) => `Like ${p.title ? `"${p.title}"` : 'this photo'}${p.likes ? `, ${p.likes} ${p.likes === 1 ? 'like' : 'likes'}` : ''}`;
    const marks = () => {
      const at = new Map(list.map((p) => [p.id, p]));
      $$('[data-like]', wl).forEach((b) => {
        const p = at.get(b.dataset.like), s = p ? `${p.likes}|${!!p.liked}|${p.title}` : ''; if (!p || b._s === s) return; b._s = s;
        b.classList.toggle('on', !!p.liked); b.setAttribute('aria-pressed', String(!!p.liked)); b.setAttribute('aria-label', lkSay(p)); $('b', b).textContent = p.likes || '';
      });
      if (pop.classList.contains('on') && pop._wall === me) lkShow();
    };
    // Like: someone who may only look is told who can (a visitor gets a Sign in button, as under a post); the like shows at once
    const tap = (id, b) => {
      const p = list.find((x) => x.id === id); if (!p) return;
      if (!ME.cname() && !p.liked) {   // (someone who has left their guild since may still take their like back)
        if (ME.user()) toast('Only members of the guilds on this site can like photos.');
        else toast('Sign in to like photos.', false, 'Sign in to like photos. <button class="textlink" type="button" data-signin>Sign in</button>');
        return;
      }
      if (going.has(id)) return; going.add(id); const on = !p.liked;
      o.like(id, on).then((bad) => { going.delete(id); if (bad) toast(bad, true); });   // shown at once: the button is already marked
      if (on && b && b.isConnected) gsap.fromTo($('svg', b), { scale: 0.4, rotation: -18 }, { scale: 1, rotation: 0, duration: 0.7, ease: 'back.out(4)' });
    };
    const by = (p) => p.by || 'a member';
    const alt = (p) => p.title || `Photo shared by ${by(p)}`;
    const show = (k, same) => {   // same: the open photo again, because the wall changed behind it
      if (!list.length) return popClose(pop);
      i = (k + list.length) % list.length; const p = list[i];
      img.src = p.bigUrl; img.alt = alt(p); tt.textContent = p.title || ''; tt.hidden = !p.title; cap.textContent = `Shared by ${by(p)}, ${i + 1} of ${list.length}`;
      rm.hidden = !(o.boss() || p.mine || typeof p.likes === 'number'); lkShow();
      if (same) { sure(!$('[data-sure]', rm).hidden && o.boss()); return undefined; }   // an officer deciding "Yes, remove it" is not sent back to the start
      sure(false); img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
      return undefined;
    };
    // Edit photo: the pop-up of Edit post, with its title and its picture (pick another one to put in its place)
    const editPop = (p) => {
      const v = newsPop(), box = $('.npb', v); let nf = null, nu = '';
      $('#npop-t', v).textContent = 'Edit photo';
      box.innerHTML = `<form class="f mkf" novalidate>${who(by(p), esc(WAR.date(p.at, { month: 'long', day: 'numeric', year: 'numeric' })))}${tbox('pe1', 'Title')}`
        + `<div class="pick"><img src="${esc(p.smallUrl)}" alt="${esc(alt(p))}"></div>`
        + `<div class="addto"><span>Change photo</span><input id="pe2" class="vh" type="file" accept="image/*"><label class="picb" for="pe2" title="Pick another photo">${ICON.photo}<span class="vh">Pick another photo</span></label></div>`
        + '<button class="cta" type="submit">Save changes</button><p class="said" role="status" hidden></p></form>';
      const f = $('form', box), t = $('#pe1', f), fi = $('#pe2', f), pk = $('.pick img', f);
      t.value = p.title || ''; count(t);
      t.addEventListener('input', () => count(t));
      fi.addEventListener('change', () => { const k = fi.files[0]; fi.value = ''; if (!k) return; if (nu) URL.revokeObjectURL(nu); nf = k; nu = URL.createObjectURL(k); pk.src = nu; pk.alt = 'The photo you picked'; });
      const job = { kind: 'photo', save: (ff, sayp) => {
        const tv = t.value.trim(); if (!tv) { sayp('A photo needs a title.'); t.focus(); return; }
        busy($('[type=submit]', ff), async () => {
          let pic = null;
          if (nf) { sayp('Saving your photo...', true); try { pic = await made(nf); } catch (er) { sayp(er.message); return; } }
          const bad = await o.edit(p.id, tv, pic);
          if (bad) { sayp(bad); return; }
          if (nu) URL.revokeObjectURL(nu);
          if (v._post === job) { popClose(v); toast('Photo saved.'); }
        });
      } };
      v._post = job; v.dataset.back = `.wall [data-id="${CSS.escape(p.id)}"]`;
      popOpen(v); t.focus({ preventScroll: true });
    };
    // Add photos: a row for each picked photo with a title box (an X leaves one out), then Add. Each saved one leaves the list, so when
    // the site says no (full, too fast, no connection) or a file can not be opened, the rest stay with their titles and it says why
    const addPop = (files) => {
      const v = newsPop(), box = $('.npb', v), u = ME.user() || {};
      const rows = files.map((f) => ({ f, url: URL.createObjectURL(f), t: '' }));
      box.innerHTML = `<form class="f mkf" novalidate>${who(myName(), rows.length === 1 ? 'Everyone can see it.' : 'Everyone can see them.', u.avatar)}<div class="prows"></div><p class="hint"></p><button class="cta" type="submit" disabled></button><p class="said" role="status" hidden></p></form>`;
      const f = $('form', box), pr = $('.prows', f), go = $('[type=submit]', f);
      const fill = () => { go.disabled = !rows.length || rows.some((r) => !r.t.trim()); go.textContent = rows.length === 1 ? 'Add photo' : `Add ${rows.length} photos`; };
      const lay = () => {
        $('#npop-t', v).textContent = rows.length === 1 ? 'Add photo' : 'Add photos';
        $('.hint', f).textContent = rows.length === 1 ? 'Give the photo a title: what it shows.' : 'Give each photo a title: what it shows.';
        pr.innerHTML = rows.map((r, k) => `<div class="prow"><img src="${r.url}" alt="${rows.length === 1 ? 'The photo you picked' : `Photo ${k + 1} you picked`}">${tbox('pt' + k, rows.length === 1 ? 'Title' : `Title of photo ${k + 1}`)}${rows.length > 1 ? `<button class="unpick" type="button" data-r="${k}" aria-label="Leave out photo ${k + 1}">&times;</button>` : ''}</div>`).join('');
        rows.forEach((r, k) => { const el = $('#pt' + k, pr); el.value = r.t; count(el); }); fill();
      };
      lay();
      pr.addEventListener('input', (e) => { const m = /^pt(\d+)$/.exec(e.target.id || ''); if (!m || !rows[+m[1]]) return; count(e.target); rows[+m[1]].t = e.target.value; fill(); });
      pr.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (!b) return; const k = +b.dataset.r, [r] = rows.splice(k, 1); if (r) URL.revokeObjectURL(r.url); lay(); const nx = $('#pt' + Math.min(k, rows.length - 1), pr); if (nx) nx.focus(); });
      const job = { kind: 'photos', save: (ff, sayp) => {
        const empty = rows.findIndex((r) => !r.t.trim()); if (empty >= 0) { sayp(rows.length === 1 ? 'A photo needs a title.' : 'Each photo needs a title.'); $('#pt' + empty, pr).focus(); return; }
        busy(go, async () => {
          const all = rows.length; let bad = '', good = 0, at = 0; pr.inert = true;
          for (const r of [...rows]) {
            at++; sayp(all === 1 ? 'Saving your photo...' : `Saving photo ${at} of ${all}...`, true);
            let pic; try { pic = await made(r.f); } catch (er) { bad = er.message; continue; } // a file this browser can not open: the others still go
            let no; try { no = await o.add(pic.big, pic.small, pic.w, pic.h, r.t.trim()); } catch (er) { no = er.message; }
            if (no) { bad = no; break; } // the site said no (full, too fast, no connection): it would say the same to the rest
            good++; URL.revokeObjectURL(r.url); rows.splice(rows.indexOf(r), 1);   // saved: off the list
          }
          pr.inert = false;
          if (!rows.length) {
            if (v._post === job) popClose(v);
            say(good === 1 ? 'Photo added.' : `${good} photos added.`); lenis.scrollTo(o.back || 0, { duration: 0.6, offset: o.back ? -110 : 0 }); return;
          }
          if (v._post !== job) { say(good ? `${good} of ${all} saved. ${bad}` : bad, true); return; }   // the pop-up was closed meanwhile
          lay(); sayp(good ? `${good} of ${all} saved. ${bad}` : bad);
        });
      } };
      v._post = job; v.dataset.back = input.id ? '#' + CSS.escape(input.id) : '';
      popOpen(v); const t0 = $('#pt0', pr); if (t0) t0.focus({ preventScroll: true });
    };
    const me = {
      go: (d) => show(i + d), sure,
      like: (b) => { const p = list[i]; if (p) tap(p.id, b); },
      edit: () => { const p = list[i]; if (!p || !p.mine) return; popClose(pop); editPop(p); },
      remove: (b) => busy(b, async () => {
        const p = list[i]; if (!p) return; const bad = await o.drop(p.id);
        if (bad) { sure(false); cap.textContent = bad; return; }
        say('Photo removed.'); if (pop.classList.contains('on') && pop._wall === me && list[i] && list[i].id === p.id) popClose(pop);
      }),
    };
    if (!pop._wall) { // once for the page
      $('[data-prev]', pop).addEventListener('click', () => pop._wall.go(-1)); $('[data-next]', pop).addEventListener('click', () => pop._wall.go(1));
      window.addEventListener('keydown', (e) => { if (!pop.classList.contains('on')) return; if (e.key === 'ArrowLeft') pop._wall.go(-1); if (e.key === 'ArrowRight') pop._wall.go(1); });
      $('[data-ed]', rm).addEventListener('click', () => pop._wall.edit());
      $('[data-rm]', rm).addEventListener('click', () => { pop._wall.sure(true); $('[data-keep]', rm).focus(); });
      $('[data-keep]', rm).addEventListener('click', () => { pop._wall.sure(false); $('[data-rm]', rm).focus(); });
      $('[data-sure]', rm).addEventListener('click', (e) => pop._wall.remove(e.currentTarget));
      if (lkb) { lkb.insertAdjacentHTML('afterbegin', ICON.like); lkb.addEventListener('click', (e) => pop._wall.like(e.currentTarget)); }
    }
    pop._wall = me;
    const draw = () => {
      if (!root.isConnected) return;
      const can = o.can(), now = o.list(), s2 = JSON.stringify([now.map((p) => [p.id, p.by, p.title, p.small, p.mine, typeof p.likes]), can, o.boss()]);
      share.hidden = !can;
      if (s2 === sig) { list = now; marks(); return; }   // nothing changed but the likes: only the Like buttons
      sig = s2;
      const open = pop.classList.contains('on') && pop._wall === me && list[i] ? list[i].id : null; list = now;
      // each photo: the photo itself (it opens big), and under it its title and Like with how many like it
      holdFocus(wl, () => { wl.innerHTML = list.map((p, k) => `<div class="ph"><button class="po" type="button" data-k="${k}" data-id="${esc(p.id)}" aria-label="Open ${p.title ? `&quot;${esc(p.title)}&quot;,` : 'the photo'} shared by ${esc(by(p))}"><img src="${esc(p.smallUrl)}"${p.w && p.h ? ` width="${p.w}" height="${p.h}"` : ''} alt="${esc(alt(p))}" loading="lazy"></button>`
        + `<div class="pf">${p.title ? `<span class="cap" aria-hidden="true">${esc(p.title)}</span>` : ''}${typeof p.likes === 'number' ? `<button class="plk" type="button" data-like="${esc(p.id)}" aria-pressed="false">${ICON.like}<b></b></button>` : ''}</div></div>`).join(''); });
      marks();
      none.hidden = !!list.length; wl.classList.add('on');
      none.innerHTML = o.none(can);
      if (open) { const k = list.findIndex((p) => p.id === open); if (k < 0) popClose(pop); else show(k, true); } // someone removed it, or the list moved
      if (first && list.length) { first = false; gsap.from($$('.ph', wl), { y: 60, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.04, delay: 0.3, clearProps: 'transform,opacity' }); }
      ScrollTrigger.refresh();
    };
    // a press on a photo or on its title opens it big; Like likes it, or takes the like back
    wl.addEventListener('click', (e) => {
      const l = e.target.closest('[data-like]'); if (l) { tap(l.dataset.like, l); return; }
      const t = e.target.closest('.ph'), b = t && $('[data-k]', t); if (!b) return;
      if (document.activeElement !== b) b.focus({ preventScroll: true });   // (so the photo has the keyboard again when it closes)
      pop._wall = me; show(+b.dataset.k); popOpen(pop);
    });
    // a picture from a phone or the game can be very big: each one is made smaller when it is added, a photo and a small copy for the wall
    input.addEventListener('change', () => { const files = [...input.files]; input.value = ''; if (files.length && o.can()) addPop(files); });
    draw(); return draw;
  };
  // The news of a guild (19 December 2026): CONQUER's News and events page and the News and events tab of every other guild, the same
  // parts in both. Its leader and officers get the form (a title, some text and, if they want, a picture of their own) and Remove under
  // each post; everyone reads them. After the posts come the notes that are always there. Two to a row: a big one and one at the side.
  // A post without a picture of its own is text only, with a bar in the guild's colour (Alfred, 2026-12-20: "if it is only text dont
  // automatically upload a photo, its a simple text post/announcement"); before, it got a picture from the game.
  // o: { root (the Guild news section), team ('conquer' or the guild's id), lead() (the sentence over the form), notes() (the two notes
  // that are always there: [{ at, t, x, a: [href, label] }]) }. The notes' pictures come from newsArt. Answers draw(), to call whenever the
  // site data may have changed.
  const ALT = { siege: 'Five fighters charge out of a castle courtyard', lykanos: 'A swordsman faces a horned dragon', dragon: 'Meteonyker, a horned dragon, over a river of lava', tower: 'The phoenix guardian of the Forsaken Tower', darkon: 'A golden fortress above the red fields of Darkon', ankou: 'Ankou roaring over a field of fire' };
  const sizes = (big) => (big ? '(max-width: 767px) 100vw, 58vw' : '(max-width: 767px) 100vw, 38vw');
  // the game's pictures of a guild's news: the first two go to the two notes that are always there.
  // CONQUER: its own order (the Events heading has the dragon). Another guild: never its banner, starting where its place on the site says
  const newsArt = (team) => {
    if (!team || team === 'conquer') return ['siege', 'lykanos', 'tower', 'darkon', 'ankou'];
    const g = GUILD.get(team), l = Object.keys(SCENES).filter((k) => k !== ((g && g.banner) || 'siege')), n = Math.max(0, GUILD.list().findIndex((x) => x.id === team));
    return l.map((k, i) => l[(i + n) % l.length]);
  };
  // a picture: a post's own (the whole of it, over a blurred copy that fills the frame), or one from the game for a note
  const postPic = (p, k, big) => {
    if (!p || !p.bigUrl) { const sc = scene(k); return `<img loading="lazy" sizes="${sizes(big)}" src="${sc.src}" srcset="${sc.set}" alt="${ALT[k] || ''}">`; }
    const w = p.w || 1600, h = p.h || 900, sw = Math.max(1, Math.round(w * Math.min(1, 640 / Math.max(w, h))));
    return `<img class="blur" src="${esc(p.smallUrl)}" alt="" aria-hidden="true" loading="lazy"><img loading="lazy" sizes="${sizes(big)}" src="${esc(p.smallUrl)}" srcset="${esc(p.smallUrl)} ${sw}w, ${esc(p.bigUrl)} ${w}w" width="${w}" height="${h}" alt="${esc(p.title)}">`;
  };
  const postWhen = (at, by) => `<time datetime="${new Date(at).toISOString()}">${WAR.date(at, { month: 'long', day: 'numeric', year: 'numeric' })}${by ? `, by ${esc(by)}` : ''}</time>`;
  // Videos and links in posts (Alfred, 2026-12-21: "they can post utube link but the preview and thumbnail doesnt show"). A YouTube link in
  // a post's text shows the video: its own picture, its title and channel (YouTube gives both, no key) and a play button; pressed, it plays
  // right there, in YouTube's player without cookies, loaded only then. A post without a picture of its own shows it where the picture goes,
  // a post with one under its text; the first YouTube link of a post only. Every link in a post can be pressed (it opens in a new tab)
  const URLS = /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi;
  const CLOSE = { ')': '(', ']': '[', '}': '{' };
  // the end of a sentence is not part of the address: "see https://x.com/a." or "(https://x.com/a)"
  const tidyUrl = (u) => { while (u.length > 4) { const c = u[u.length - 1]; if ('.,!?;:*'.includes(c) || (CLOSE[c] && u.split(c).length > u.split(CLOSE[c]).length)) u = u.slice(0, -1); else break; } return u; };
  const linkText = (u) => { const s = [...u.replace(/^https?:\/\//i, '').replace(/^www\./i, '')]; return s.length > 48 ? s.slice(0, 45).join('') + '...' : s.join(''); };
  const linked = (t) => { t = String(t || ''); let h = '', i = 0;
    for (const m of t.matchAll(URLS)) { const u = tidyUrl(m[0]); h += esc(t.slice(i, m.index)) + `<a class="plink" href="${esc(/^www\./i.test(u) ? 'https://' + u : u)}" target="_blank" rel="noopener noreferrer nofollow ugc">${esc(linkText(u))}</a>`; i = m.index + u.length; }
    return h + esc(t.slice(i)); };
  // a text cut for a preview, never in the middle of an address
  const short = (t, n) => { if (t.length <= n) return t; let c = n - 3;
    for (const m of t.matchAll(URLS)) { const e = m.index + tidyUrl(m[0]).length; if (m.index < c && e > c) { c = m.index > 20 ? m.index : e; break; } }
    return t.slice(0, c).trimEnd() + '...'; };
  // a YouTube address: youtube.com/watch?v=, youtu.be/, /shorts/, /live/, /embed/ (m. and music. too), and where it starts (t=90, t=1m30s)
  const secs = (t) => { const m = String(t || '').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };
  const ytOf = (u) => {
    let x; try { x = new URL(/^www\./i.test(u) ? 'https://' + u : u); } catch { return null; }
    const host = x.hostname.toLowerCase().replace(/^(www|m|music)\./, ''), p = x.pathname;
    const id = host === 'youtu.be' ? p.split('/')[1] : host === 'youtube.com' || host === 'youtube-nocookie.com' ? (p === '/watch' ? x.searchParams.get('v') : (p.match(/^\/(?:shorts|live|embed|v)\/([^/]+)/) || [])[1]) : '';
    return /^[\w-]{11}$/.test(id || '') ? { id, at: secs(x.searchParams.get('t') || x.searchParams.get('start')) } : null;
  };
  const videoOf = (t) => { for (const m of String(t || '').matchAll(URLS)) { const v = ytOf(tidyUrl(m[0])); if (v) return v; } return null; };
  // its title and channel, asked of YouTube once a visit (kept for the visit): '' while asked, null when YouTube did not say
  const YTP = 'https://www.youtube-nocookie.com';
  const VINFO = new Map(); try { Object.entries(JSON.parse(sessionStorage.getItem('conquer-yt') || '{}')).forEach(([k, v]) => VINFO.set(k, v)); } catch { /* none yet */ }
  const vcap = (i) => `<span class="vcap">${i ? `<small>YouTube${i.a ? ` &middot; ${esc(i.a)}` : ''}</small><b>${esc(i.t)}</b>` : ''}</span>`;
  const vlabel = (i, title) => `Play the video${i || title ? `: ${esc(i ? i.t : title)}` : ''}`;
  const vinfo = (id) => {
    if (VINFO.has(id)) return VINFO.get(id);
    VINFO.set(id, '');
    fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => {
      const i = j && j.title ? { t: String(j.title).slice(0, 200), a: String(j.author_name || '').slice(0, 100) } : null; VINFO.set(id, i);
      if (i) try { sessionStorage.setItem('conquer-yt', JSON.stringify(Object.fromEntries([...VINFO].filter(([, v]) => v).slice(-60)))); } catch { /* full: asked again next visit */ }
      $$(`.vid[data-yt="${id}"]:not(.on) .vplay`).forEach((b) => { b.setAttribute('aria-label', vlabel(i, b.closest('.vid').dataset.vt)); $('.vcap', b).outerHTML = vcap(i); });
    });
    return '';
  };
  const vthumb = (id, title) => { const i = vinfo(id); return `<button class="vplay" type="button" aria-label="${vlabel(i, title)}"><img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" width="480" height="360" loading="lazy"><span class="vgo" aria-hidden="true">${ICON.play}</span>${vcap(i)}</button>`; };
  // the video of post pid (below: under the text, the post has a picture of its own)
  const vbox = (v, pid, title, below) => `<div class="vid${below ? ' vbelow' : ''}" data-yt="${v.id}" data-vk="${esc(pid)}" data-vt="${esc(title)}"${v.at ? ` data-ys="${v.at}"` : ''}>${vthumb(v.id, title)}</div>`;
  // Play: YouTube's player takes the place of the picture (at, go: where to start and whether it plays at once, for a player started again)
  const vplay = (box, at, go = true) => {
    const id = box.dataset.yt, s = Math.floor((at != null ? at : +box.dataset.ys) || 0), i = VINFO.get(id), f = document.createElement('iframe');
    f.src = `${YTP}/embed/${id}?${go ? 'autoplay=1&' : ''}rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}${s ? `&start=${s}` : ''}`;
    f.title = i ? i.t : box.dataset.vt || 'YouTube video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen; web-share'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    // the player says how far it is (so a player that has to be started again goes on from there)
    const hey = () => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), YTP); } catch { /* gone */ } };
    f.addEventListener('load', () => { hey(); setTimeout(hey, 1000); setTimeout(hey, 3000); });
    box._t = s; box._s = go ? 1 : 2; box.classList.add('on'); box.replaceChildren(f); return f;
  };
  // Stop: back to the picture (a pop-up that closes stops its video)
  const stopVids = (root) => $$('.vid.on', root).forEach((box) => { box.classList.remove('on'); box.innerHTML = vthumb(box.dataset.yt, box.dataset.vt); });
  addEventListener('message', (e) => {
    if (e.origin !== YTP || typeof e.data !== 'string') return; let d; try { d = JSON.parse(e.data); } catch { return; }
    const f = $$('.vid.on iframe').find((x) => x.contentWindow === e.source); if (!f || !d || !d.info) return;
    const box = f.parentElement; if (typeof d.info.currentTime === 'number') box._t = d.info.currentTime; if (typeof d.info.playerState === 'number') box._s = d.info.playerState;
  });
  document.addEventListener('click', (e) => { const b = e.target.closest('.vid:not(.on) .vplay'); if (!b) return; e.preventDefault(); vplay(b.parentElement).focus({ preventScroll: true }); });
  // a video's picture YouTube does not have (a removed video): a dark box with the play button
  document.addEventListener('load', (e) => { const i = e.target; if (i.tagName === 'IMG' && i.naturalWidth <= 120 && i.closest('.vplay')) i.closest('.vid').classList.add('nopic'); }, true);
  document.addEventListener('error', (e) => { const i = e.target; if (i.tagName === 'IMG' && i.closest('.vplay')) i.closest('.vid').classList.add('nopic'); }, true);
  // A video that plays goes on playing when its part of the page is drawn anew (somebody posts, likes, edits): the player is moved to the
  // new drawing of its post (a browser that can move it keeps it running; another starts it again where it was). Its post is gone: it stops
  const MOVE = 'moveBefore' in Element.prototype; let park = null;
  const vkey = (el) => el.dataset.vk + ' ' + el.dataset.yt;
  const keepVids = (root, write) => {
    const on = $$('.vid.on', root); if (!on.length) { write(); return; }
    if (MOVE && !park) { park = document.createElement('div'); park.hidden = true; document.body.append(park); }
    const was = on.map((el) => { const k = { el, key: vkey(el), t: el._t || 0, go: el._s !== 2, spot: null };
      if (MOVE) { const s = document.createComment(''); el.before(s); try { park.moveBefore(el, null); k.spot = s; } catch { s.remove(); } }
      return k; });
    write();
    was.forEach((k) => {
      try {
        if (k.spot && k.spot.isConnected) { k.spot.parentNode.moveBefore(k.el, k.spot); k.spot.remove(); return; }   // that part was not drawn anew
        if (!k.spot && k.el.isConnected) return;
        const to = $$('.vid:not(.on)', root).find((x) => vkey(x) === k.key);
        if (k.spot) { if (to) { k.el.className = to.className; k.el.classList.add('on'); to.parentNode.moveBefore(k.el, to); to.remove(); } else k.el.remove(); return; }
        if (to) vplay(to, k.t, k.go);
      } catch { k.el.remove(); }
    });
  };
  // The newest posts of a guild on its front page, under the strip (Alfred, 2026-12-20: "just the most recent one ... below this part
  // ... Most Recent Post/Announcement"; later "at least 3 post should be posted in front page so 1 pinned and 2 recent post"): the
  // pinned post (else the newest) big, the next two under it, each with a link to it on News and events. Nothing when there is no post.
  const recent = (team) => {
    const l = NEWS.list(team).slice(0, 3); if (!l.length) return '';   // the pinned one first (NEWS.list). Text only when it has no picture of its own
    const to = (p) => `${team === 'conquer' ? 'events' : gu(team, 'news')}#p-${esc(p.id)}`;
    const head = l.length === 1 ? [l[0].pinned ? 'Pinned' : 'Most recent', 'post/<wbr>announcement'] : [l[0].pinned ? 'Pinned and recent' : 'Most recent', 'posts/<wbr>announcements'];   // <wbr>: a phone may break the long word after the slash
    const card = (p, big) => { const v = videoOf(p.text);   // a YouTube link: the video where the picture goes, or under the text when the post has a picture
      return `<article class="post${p.bigUrl || v ? '' : ' words'}">${p.bigUrl ? `<div class="ph own" data-cut>${postPic(p, '', big)}</div>` : v ? `<div class="ph vph" data-cut>${vbox(v, p.id, p.title)}</div>` : ''}<div class="txt">${p.pinned ? pinTag() : ''}${postWhen(p.at, p.by)}<h3 class="tall">${esc(p.title)}</h3><p>${linked(p.text)}</p>${v && p.bigUrl ? vbox(v, p.id, p.title, true) : ''}<a class="textlink" href="${to(p)}">${big ? 'All news and events' : 'Read the post'}</a></div></article>`; };
    return `<section class="recent"><h2 class="tall">${head.map((t) => `<span class="mask"><span>${t}</span></span>`).join(' ')}</h2>${card(l[0], true)}${l.length > 1 ? `<div class="recent2">${l.slice(1).map((p) => card(p, false)).join('')}</div>` : ''}</section>`;
  };
  const pinTag = () => `<span class="pinned">${ICON.pin}Pinned</span>`;
  // the little drawings on a post's buttons (lines, no emoji)
  // Share (a post, a guild war): a phone opens its own list (Messenger, Discord, ...); a computer copies the link, and the button says so for a moment
  const shareUrl = async (b, title, url) => {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title, url }); } catch { /* closed without sharing */ } return; }
    let ok = true; try { await navigator.clipboard.writeText(url); } catch { const t = document.createElement('textarea'); t.value = url; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); }
    const s = $('span', b); if (!s) return; s.textContent = ok ? 'Link copied' : 'Could not copy the link'; clearTimeout(b._t); b._t = setTimeout(() => { s.textContent = 'Share'; }, 2000);
  };
  const ICON = {
    dots: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg>',
    pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    bin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/></svg>',
    photo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17v5"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/></svg>',
    like: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>',
    talk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.2v15.6L19.5 12Z"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  };
  // a person at the top of a pop-up: their Discord picture or their first letter, their name, and a line under it (sub is HTML)
  const av = (name, img) => (img ? `<img class="av" src="${esc(img)}" alt="" referrerpolicy="no-referrer">` : `<span class="av" aria-hidden="true">${esc(([...String(name || '?')][0] || '?').toUpperCase())}</span>`);
  // the name of the one signed in, the way the site shows it: their accepted member card, else the name Discord shows
  const myName = () => { const u = ME.user() || {}, c = [ME.player(), ME.card()].find((x) => x && x.status === 'accepted'); return (c && c.name) || u.shown || u.discord || ''; };
  const who = (name, sub, img) => `<div class="who">${av(name, img)}<div><b>${esc(name || '')}</b><small>${sub}</small></div></div>`;
  const drafts = {};   // Create post: what was typed and picked, per guild, until it is posted
  // the pop-up of a post's three dots (20 December 2026): Edit post (its title and text) or Delete post (asks first), and Create post and a
  // comment's Delete comment (asks first). One for the page,
  // made when it is first needed; it works on whichever post opened it (_post)
  let npop = null;
  const newsPop = () => {
    if (npop) return npop;
    const v = document.createElement('div'); v.className = 'veil'; v.id = 'npop';
    v.innerHTML = '<div class="pop npop" role="dialog" aria-modal="true" aria-labelledby="npop-t" data-lenis-prevent><button class="x" type="button" aria-label="Close">&times;</button><h2 class="tall" id="npop-t">Edit post</h2><div class="npb"></div></div>';
    document.body.append(v); npop = v;
    const say = (t, ok) => { const s = $('.said', v); if (s) { s.hidden = !t; s.textContent = t; s.classList.toggle('bad', !ok); } };   // ok: a step on the way (Saving your picture...)
    v.addEventListener('click', (e) => {
      if (veilHit(e, v) || e.target.closest('.x, [data-close]')) { popClose(v); return; }
      const y = e.target.closest('[data-yes]'), x = v._post; if (!y || !x) return;
      const here = () => v._post === x && v.classList.contains('on');   // still this pop-up (closed meanwhile, or open for something else: its answer goes to a toast)
      busy(y, async () => {
        if (x.kind === 'kdel') { const bad = await NEWS.dropComment(x.cid); if (bad) { if (here()) say(bad); else toast(bad, true); return; } if (here()) popClose(v); toast('Comment deleted.'); return; }
        const bad = await NEWS.drop(x.id); if (bad) { if (here()) say(bad); else toast(bad, true); return; } if (here()) { v.dataset.back = '.nlist'; popClose(v); } toast('Post deleted.');
      });
    });
    v.addEventListener('submit', (e) => {
      e.preventDefault(); const f = e.target, x = v._post; if (!x) return;
      if (x.save) { x.save(f, say); return; }   // Create post: the page that opened it posts it (its guild, the picture)
      const t = $('#ne1', f).value.trim(), b = $('#ne2', f).value.trim();
      if (!t || !b) { say('A post needs a title and some text.'); $(t ? '#ne2' : '#ne1', f).focus(); return; }
      const here = () => v._post === x && v.classList.contains('on');
      busy($('[type=submit]', f), async () => { const bad = await NEWS.edit(x.id, t, b); if (bad) { if (here()) say(bad); else toast(bad, true); return; } if (here()) popClose(v); toast('Post updated.'); });
    });
    return v;
  };
  // the bar that opens Create post, for a page that writes it into its own HTML (a guild's tab). Its leader and officers see it
  const newsForm = '<div class="mkbar" hidden></div>';
  // how long ago, for the bell and the comments under posts: Just now, 5 min ago, 2 hours ago, Yesterday, 9:30 PM, Dec 18, 9:30 PM
  const ago = (at) => {
    const s = (Date.now() - at) / 1000, today = WAR.dayOf(Date.now()) === WAR.dayOf(at);
    return s < 60 ? 'Just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : today ? `${Math.floor(s / 3600)} hour${s < 7200 ? '' : 's'} ago` : WAR.dayOf(at) === WAR.dayOf(Date.now() - 864e5) ? `Yesterday, ${WAR.clock(at)}` : `${WAR.date(at, { month: 'short', day: 'numeric' })}, ${WAR.clock(at)}`;
  };
  const news = (o) => {
    const { root } = o;
    let list = $('.nlist', root); if (!list) { list = document.createElement('div'); list.className = 'nlist'; root.append(list); }
    if (!$('.mkbar', root)) list.insertAdjacentHTML('beforebegin', newsForm);
    const bar = $('.mkbar', root), born = performance.now();
    // kept for the guild, not for this drawing of it: a guild's tab is built anew when its leader changes its name, colour or logo
    const keep = drafts[o.team] || (drafts[o.team] = { t: '', x: '', f: null, url: '' });
    let sig = '', seen = null, jumped = !!keep.jumped, menuAt = '';   // menuAt: the id of the open menu (a post's three dots or a comment's)
    let editing = keep.editing || '', told = { id: '' }, toldT = 0, heard = null;      // the comment being corrected; a sentence under one post; the comments already there
    const open = keep.open || (keep.open = new Set()), going = new Set();                         // posts with all their comments shown; a like or a comment on its way
    list.tabIndex = -1;   // where the keyboard goes after a post is deleted
    // Older posts (21 December 2026): what is searched, the month picked, how many rows show, and the rows opened to their whole post
    const TOP = 4, ROWS = 10, arch = keep.arch || (keep.arch = { q: '', m: '', n: ROWS, open: new Set() }), tid = String(o.team).replace(/[^\w-]/g, '');
    // a post without a picture of its own is text only; the two notes keep their game pictures. Beside a post's date its leader and officers
    // get three dots with Edit post and Delete post (Alfred, 2026-12-20: "make a 3 dot button for edit delete just like how facebook post
    // are made"). Under it come its likes and comments (foot). Each button has an id, so the keyboard keeps its place when posts are drawn again
    // Pin post (20 December 2026: "pin and unpin button should also appear here"): the pinned post comes first here and on the front page
    const dots = (id, pinned) => `<div class="pmore"><button class="dots" type="button" id="pm-${id}" data-dots aria-haspopup="true" aria-expanded="false" aria-controls="pmenu-${id}" aria-label="Post options">${ICON.dots}</button>`
      + `<div class="menu" id="pmenu-${id}" role="menu" aria-label="Post options" hidden><button type="button" role="menuitem" id="pp-${id}" data-pin>${ICON.pin}${pinned ? 'Unpin post' : 'Pin post'}</button><button type="button" role="menuitem" id="pe-${id}" data-edit>${ICON.pen}Edit post</button><button type="button" role="menuitem" id="pd-${id}" data-del>${ICON.bin}Delete post</button></div></div>`;
    // a YouTube link in a post (21 December 2026): the video where the picture goes, or under the text when the post has a picture of its own
    const art = (it, big, can) => { const v = it.id ? videoOf(it.x) : null;
      return `<article class="post${it.p || !it.id || v ? '' : ' words'}"${it.id ? ` id="p-${esc(it.id)}"` : ''}>${it.p || !it.id ? `<div class="ph${it.p ? ' own' : ''}" data-cut${big ? '' : '="0.1"'}>${postPic(it.p, it.k, big)}</div>` : v ? `<div class="ph vph" data-cut${big ? '' : '="0.1"'}>${vbox(v, it.id, it.t)}</div>` : ''}`
      + (it.at ? `<div class="phead">${it.pin ? pinTag() : ''}${postWhen(it.at, it.by)}${it.ed ? '<span class="edt">Edited</span>' : ''}${it.id && can ? dots(esc(it.id), it.pin) : ''}</div>` : '')
      + `<h3 class="tall">${esc(it.t)}</h3><p>${it.id ? linked(it.x) : esc(it.x)}</p>${v && it.p ? vbox(v, it.id, it.t, true) : ''}${it.a ? `<a class="textlink" href="${it.a[0]}">${esc(it.a[1])}</a>` : ''}`
      + (it.id ? '<div class="pfoot"></div>' : '') + '</article>'; };
    // Under a post (Alfred, 2026-12-20: "comment section like button and share just like facebook"): how many liked it and how many
    // comments, then Like, Comment and Share, then the comments (the last three, all of them once asked) and the box to write one.
    // Members of the guilds on this site like and comment, under their guild tag ([CONQ]derf); everyone reads them. A comment's writer
    // corrects or deletes it with its three dots; the leader and officers of the post's guild delete any comment on it
    const LAST = 3;
    const kdots = (c, mine) => `<div class="pmore"><button class="dots" type="button" id="km-${c}" data-dots aria-haspopup="true" aria-expanded="false" aria-controls="kmenu-${c}" aria-label="Comment options">${ICON.dots}</button>`
      + `<div class="menu" id="kmenu-${c}" role="menu" aria-label="Comment options" hidden>${mine ? `<button type="button" role="menuitem" id="ke-${c}" data-kedit>${ICON.pen}Edit comment</button>` : ''}<button type="button" role="menuitem" id="kd-${c}" data-kdel>${ICON.bin}Delete comment</button></div></div>`;
    const cmt = (k, staff) => {
      const c = esc(k.id);
      if (editing === k.id) return `<div class="cmt ed" id="k-${c}"><form class="ce" data-ce novalidate><label class="vh" for="ce-${c}">Correct your comment</label><textarea id="ce-${c}" rows="2" maxlength="500">${esc(k.text)}</textarea><div class="acts"><button class="textlink" type="submit">Save</button><button class="textlink" type="button" data-kcancel>Cancel</button></div><p class="said bad" role="alert" hidden></p></form></div>`;
      return `<div class="cmt" id="k-${c}"><div class="cb"><b>${esc(k.by)}</b><p>${esc(k.text)}</p></div>${k.mine || staff ? kdots(c, k.mine) : ''}<div class="cmeta"><time datetime="${new Date(k.at).toISOString()}" data-ago="${k.at}">${ago(k.at)}</time>${k.edited ? '<span>Edited</span>' : ''}</div></div>`;
    };
    const line = (p, at) => (told.id === p.id && (told.at || '') === at ? `<p class="said ptell${told.bad ? ' bad' : ''}" role="${told.bad ? 'alert' : 'status'}">${told.h}</p>` : '');
    const foot = (p) => {
      const id = esc(p.id), me = ME.cname(), staff = NEWS.can(o.team), lk = p.likes || 0, n = p.ncom || 0, l = p.talk || [], ei = l.findIndex((k) => k.id === editing), cut = open.has(p.id) ? 0 : Math.min(Math.max(0, l.length - LAST), ei < 0 ? Infinity : ei);   // (never cut past a comment being corrected)
      return (lk || n ? `<div class="pcount"><span>${lk ? `${ICON.like}${lk} ${lk === 1 ? 'like' : 'likes'}` : ''}</span>${n ? `<button type="button" id="pn-${id}" data-more>${n} ${n === 1 ? 'comment' : 'comments'}</button>` : ''}</div>` : '')
        + `<div class="pbar"><button class="pact${p.liked ? ' on' : ''}" type="button" id="pl-${id}" data-like aria-pressed="${p.liked ? 'true' : 'false'}">${ICON.like}<span>Like</span></button>`
        + `<button class="pact" type="button" id="pc-${id}" data-talk>${ICON.talk}<span>Comment</span></button><button class="pact" type="button" id="ps-${id}" data-share>${ICON.share}<span>Share</span></button></div>`
        + line(p, '')
        + `<div class="talk">${cut ? `<button class="vmore" type="button" id="pv-${id}" data-more>View ${cut} more ${cut === 1 ? 'comment' : 'comments'}</button>` : ''}${l.slice(cut).map((k) => cmt(k, staff)).join('')}`
        + (me ? `<form class="cw" data-cw novalidate><label class="vh" for="cw-${id}">Write a comment</label><textarea id="cw-${id}" rows="1" maxlength="500" placeholder="Comment as ${esc(me)}"></textarea><button class="cta small" type="submit">Post</button></form>${line(p, 'box')}` : '') + '</div>';
    };
    const fsig = (p) => JSON.stringify([p.likes || 0, !!p.liked, p.ncom || 0, p.talk || null, ME.cname(), NEWS.can(o.team), open.has(p.id), (p.talk || []).some((k) => k.id === editing) ? editing : '', told.id === p.id ? told : '']);
    const menuOf = (mid) => { const m = mid && document.getElementById(mid); return m && list.contains(m) ? m : null; };
    const show = (m, on) => { m.hidden = !on; const d = $('[data-dots]', m.parentElement); if (d) d.setAttribute('aria-expanded', String(on)); };
    const shut = (back) => { const m = menuOf(menuAt); menuAt = ''; if (!m) return; show(m, false); if (back) $('[data-dots]', m.parentElement).focus({ preventScroll: true }); };
    // the likes and comments of each post, drawn anew only where something changed (what someone is typing stays, and an open menu)
    // drawn again around the box someone is typing in: that box stays the very same one, with the keyboard in it (20 December 2026: a
    // phone closes its keyboard, and drops the word being typed, when the box under it is replaced). Its neighbours are replaced level
    // by level, from the post's foot down to the box's own form; no such box in the new drawing: everything is replaced, as before
    const redraw = (f, html) => {
      const a = document.activeElement, live = a && a.tagName === 'TEXTAREA' && f.contains(a) ? a.closest('form') : null;
      const t = document.createElement('div'); if (live) t.innerHTML = html;
      const twin = !live ? null : live.matches('.cw') ? $('form.cw', t) : live.parentElement.id ? $(`#${CSS.escape(live.parentElement.id)} > form.ce`, t) : null;
      const up = (el, top) => { const l = []; for (let n = el; n && n !== top; n = n.parentElement) l.unshift(n); return l; };
      const A = twin ? up(live, f) : [], B = twin ? up(twin, t) : [];
      if (!twin || A.length !== B.length || A.some((n, k) => n.tagName !== B[k].tagName || n.className !== B[k].className)) { f.innerHTML = html; return; }
      let L = f, M = t;
      A.forEach((l, k) => {
        const m = B[k]; let before = true;
        [...L.childNodes].forEach((n) => { if (n !== l) n.remove(); });
        [...M.childNodes].forEach((n) => { if (n === m) before = false; else if (before) L.insertBefore(n, l); else L.append(n); });
        L = l; M = m;
      });
    };
    const grow = (t) => { if (!t.value) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };   // the box is as tall as what is typed in it
    const feet = (all) => {
      let moved = false; const posts = NEWS.list(o.team);
      posts.forEach((p) => {
        const a = document.getElementById('p-' + p.id), f = a && list.contains(a) ? $('.pfoot', a) : null; if (!f) return;
        const s = fsig(p); if (!all && f._s === s) return; f._s = s; moved = true;
        keepTyped(f, () => { redraw(f, foot(p)); const m = menuOf(menuAt); if (m && f.contains(m)) show(m, true); });
        $$('.cw textarea', f).forEach(grow);
      });
      // a comment that just came slides in (not the ones there when the page opened, nor older ones shown with View more)
      if (heard && moved) $$('.cmt[id]', list).forEach((c) => { if (!heard.has(c.id)) gsap.from(c, { y: 16, opacity: 0, duration: 0.6, ease: 'expo.out', clearProps: 'transform,opacity' }); });
      if (posts.some((p) => p.talk)) heard = new Set(posts.flatMap((p) => (p.talk || []).map((k) => 'k-' + k.id)));
      return moved;
    };
    // a sentence under one post's buttons (at 'box': under the comment box) for 8 seconds. h is HTML
    const tellOn = (id, h, bad, at) => { told = { id, h, bad: !!bad, at: at || '' }; clearTimeout(toldT); toldT = setTimeout(() => { told = { id: '' }; feet(); }, 8000); feet(); };
    // someone who may only read pressed Like or Comment: what to do instead
    const nope = (id) => tellOn(id, ME.user() ? 'Only members of the guilds on this site can like and comment.' : 'Sign in to like and comment. <button class="textlink" type="button" data-signin>Sign in</button>');
    const like = (id) => {
      const p = NEWS.list(o.team).find((x) => x.id === id);
      if (!ME.cname() && !(p && p.liked)) { nope(id); return; }   // (someone who has left their guild since may still take their like back)
      if (!p || going.has('l' + id)) return;
      going.add('l' + id); const on = !p.liked;
      NEWS.like(id, on).then((bad) => { going.delete('l' + id); if (bad) tellOn(id, esc(bad), true); });   // shown at once: the button is already drawn anew
      const b = document.getElementById('pl-' + id); if (on && b) gsap.fromTo($('svg', b), { scale: 0.4, rotation: -18 }, { scale: 1, rotation: 0, duration: 0.7, ease: 'back.out(4)' });
    };
    const unedit = (cid) => { editing = keep.editing = ''; feet(); const d = document.getElementById('km-' + cid); if (d) d.focus({ preventScroll: true }); };
    // Edit post: the pop-up with its title and text, as on Facebook. Delete post and Delete comment: the same pop-up asks first
    const pop = (id, kind, cid) => {
      const p = NEWS.list(o.team).find((x) => x.id === id); if (!p) return;
      const k = kind === 'kdel' ? (p.talk || []).find((x) => x.id === cid) : null; if (kind === 'kdel' && !k) return;
      const v = newsPop(), box = $('.npb', v);
      $('#npop-t', v).textContent = kind === 'edit' ? 'Edit post' : kind === 'kdel' ? 'Delete comment?' : 'Delete post?';
      const ask = (t, yes) => `<div class="f"><p class="lead2">${t} This can not be undone.</p><div class="acts"><button class="cta" type="button" data-yes>${yes}</button><button class="textlink" type="button" data-close>Cancel</button></div><p class="said bad" role="alert" hidden></p></div>`;
      box.innerHTML = kind === 'edit'
        ? `<form class="f mkf" novalidate>${who(p.by, esc(WAR.date(p.at, { month: 'long', day: 'numeric', year: 'numeric' })))}<label class="vh" for="ne1">Title</label><input id="ne1" type="text" maxlength="60" autocomplete="off" placeholder="Title"><label class="vh" for="ne2">Text</label><textarea id="ne2" rows="8" maxlength="1000" placeholder="What the post says"></textarea>${p.bigUrl ? `<div class="pick"><img src="${esc(p.smallUrl)}" alt=""></div><p class="hint">The picture stays as it is. To change the picture, delete the post and post it again.</p>` : ''}<button class="cta" type="submit">Save changes</button><p class="said bad" role="alert" hidden></p></form>`
        : kind === 'kdel' ? ask(`${k.mine ? 'Your comment' : `The comment by ${esc(k.by)}`} comes off "${esc(p.title)}" for everyone.`, 'Delete comment')
          : ask(`"${esc(p.title)}" comes off the page for everyone${p.bigUrl ? ', with its picture' : ''}.`, 'Delete post');
      if (kind === 'edit') { $('#ne1', box).value = p.title; $('#ne2', box).value = p.text; }
      v._post = { id, kind, cid }; v.dataset.back = (kind === 'kdel' ? '#pc-' : '#pm-') + CSS.escape(id);   // (a deleted comment's dots are gone: its post's Comment)
      popOpen(v); $(kind === 'edit' ? '#ne1' : '[data-close]', box).focus({ preventScroll: true });
    };
    // Pin post / Unpin post: one pinned post a guild, so pinning one unpins the one before. It moves to the top, and the page goes there
    const pinIt = async (id) => {
      const p = NEWS.list(o.team).find((x) => x.id === id); if (!p) return;
      const bad = await NEWS.pin(id, !p.pinned);
      if (bad) { toast(bad, true); return; }
      toast(p.pinned ? 'Post unpinned.' : 'Post pinned. It shows first here and on the front page.');
      const a = document.getElementById('p-' + id); if (a && !p.pinned) lenis.scrollTo(a, { offset: -110, duration: 0.8 });
    };
    // Share: the post's own link (shareUrl, above)
    const share = (b, id) => {
      const p = NEWS.list(o.team).find((x) => x.id === id); if (!p) return;
      shareUrl(b, p.title, new URL(`${o.team === 'conquer' ? 'events' : GUILD.url(o.team, 'news')}#p-${id}`, location.href).href);
    };
    // Older posts: everything after the newest four, as short rows, newest first. A row: its day, its title, the start of its text, who
    // wrote it, its likes and comments, its picture small; pressed, the whole post opens under it (and closes again)
    const monthOf = (at) => WAR.dayOf(at).slice(0, 7), monthName = (at) => WAR.date(at, { month: 'long', year: 'numeric' });
    const fold = (t) => String(t || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const olds = () => NEWS.list(o.team).slice(TOP);
    const found = (l) => { const q = fold(arch.q).trim().split(/\s+/).filter(Boolean); return l.filter((p) => (!arch.m || monthOf(p.at) === arch.m) && q.every((w) => fold(`${p.title} ${p.text} ${p.by}`).includes(w))); };
    const item = (p) => ({ id: p.id, at: p.at, by: p.by, t: p.title, x: p.text, p: p.bigUrl ? p : null, ed: !!p.edited, pin: !!p.pinned });
    const orow = (p, can) => {
      const id = esc(p.id), on = arch.open.has(p.id), lk = p.likes || 0, n = p.ncom || 0, cut = String(p.text || '').replace(/\s+/g, ' ').trim();
      return `<li class="orow${on ? ' on' : ''}"><button class="ohit" type="button" id="oh-${id}" data-orow="${id}" aria-expanded="${on}"><span class="od"><b class="tall">${WAR.date(p.at, { day: 'numeric' })}</b><small>${WAR.date(p.at, { month: 'short', year: 'numeric' })}</small></span>`
        + `<span class="ot"><b>${esc(p.title)}</b><small class="ox">${esc(cut.length > 140 ? cut.slice(0, 137) + '...' : cut)}</small><small class="om">${p.by ? `By ${esc(p.by)}` : ''}${lk ? `<span>${ICON.like}${lk}</span>` : ''}${n ? `<span>${ICON.talk}${n}</span>` : ''}${p.edited ? '<span>Edited</span>' : ''}</small></span>`
        + `${p.smallUrl ? `<img src="${esc(p.smallUrl)}" alt="" loading="lazy">` : ''}<i class="oa">${ICON.down}</i></button>${on ? art(item(p), false, can) : ''}</li>`;
    };
    const orows = (can) => {
      const all = olds(), l = found(all), vis = l.slice(0, arch.n), mm = arch.m && all.find((p) => monthOf(p.at) === arch.m);
      if (!l.length) return `<li class="onone"><p>${arch.q.trim() ? `No older post has "${esc(arch.q.trim())}"${mm ? ` in ${esc(monthName(mm.at))}` : ''}.` : 'No older post in that month.'}</p><button class="textlink" type="button" id="oclear-${tid}" data-oclear>Show every older post</button></li>`;
      return vis.map((p) => orow(p, can)).join('') + (l.length > vis.length ? `<li class="omore"><button class="cta small" type="button" id="omore-${tid}" data-omore>Show ${Math.min(ROWS, l.length - vis.length)} more</button><span>${vis.length} of ${l.length}</span></li>` : '');
    };
    const older = (can) => {
      const all = olds(); if (!all.length) return '';
      const months = []; all.forEach((p) => { const k = monthOf(p.at), m = months.find((x) => x[0] === k); if (m) m[2]++; else months.push([k, monthName(p.at), 1]); });
      if (arch.m && !months.some((m) => m[0] === arch.m)) arch.m = '';
      return `<section class="older" aria-labelledby="ot-${tid}"><div class="ohead"><h3 class="tall" id="ot-${tid}">Older posts</h3><span>${all.length} ${all.length === 1 ? 'post' : 'posts'}</span></div>`
        + `<div class="ofind" role="search"><label class="vh" for="oq-${tid}">Search older posts</label><input id="oq-${tid}" type="search" placeholder="Search older posts" autocomplete="off" maxlength="60" value="${esc(arch.q)}">`
        + `<label class="vh" for="om-${tid}">Month</label><select id="om-${tid}"><option value="">Every month</option>${months.map(([k, l, c]) => `<option value="${k}"${arch.m === k ? ' selected' : ''}>${l} (${c})</option>`).join('')}</select></div>`
        + `<ol class="orows" aria-live="polite">${orows(can)}</ol></section>`;
    };
    // the rows alone drawn anew (a search, a month, Show more, a row opened): the search box keeps its place, a comment being written stays
    const redrawRows = () => { const ol = $('.orows', list); if (!ol) return; keepTyped(ol, () => { ol.innerHTML = orows(NEWS.can(o.team)); feet(); const m = menuOf(menuAt); if (m) show(m, true); else menuAt = ''; }); $$('.cw textarea', ol).forEach(grow); ScrollTrigger.refresh(); };
    const draw = () => {
      if (!root.isConnected) return;
      const can = NEWS.can(o.team), posts = NEWS.list(o.team), notes = o.notes(), now = JSON.stringify([posts.map((p) => [p.id, p.big, p.by, p.title, p.text, p.edited || 0, !!p.pinned]), can, notes]);
      bar.hidden = !can; if (can) { const h = barHtml(); if (bar._h !== h) { bar._h = h; holdFocus(bar, () => { bar.innerHTML = h; }); } }
      if (now === sig) { if (feet()) ScrollTrigger.refresh(); return; }   // only likes or comments changed
      sig = now;
      const pics = newsArt(o.team);
      // came from a link to an older post (a notification, Share): it opens among Older posts, with nothing searched or picked
      if (!jumped && /^#p-/.test(location.hash) && performance.now() - born < 9000) {
        let hid = location.hash.slice(3); try { hid = decodeURIComponent(hid); } catch { /* a damaged link: as it is */ }
        const i = posts.slice(TOP).findIndex((p) => p.id === hid); if (i >= 0) { arch.open.add(hid); arch.q = ''; arch.m = ''; arch.n = Math.max(arch.n, Math.ceil((i + 1) / ROWS) * ROWS); }
      }
      const items = [...posts.slice(0, TOP).map(item), ...notes.map((x, i) => ({ ...x, k: pics[i] }))];
      let h = ''; for (let i = 0; i < items.length; i += 2) h += `<div class="grid">${art(items[i], true, can)}${items[i + 1] ? `<div class="side">${art(items[i + 1], false, can)}</div>` : ''}</div>`;
      h = items.length ? h + older(can) : `<p class="none nnone">No posts yet.${can ? ' Write the first one in the bar above.' : ''}</p>`;
      keepTyped(list, () => { list.innerHTML = h; feet(true); const m = menuOf(menuAt); if (m) show(m, true); else menuAt = ''; });   // a comment being written and an open menu stay
      $$('.cw textarea', list).forEach(grow);
      if (seen) $$('.post[id]', list).forEach((a) => { if (!seen.has(a.id)) gsap.from(a, { y: 50, opacity: 0, duration: 0.9, ease: 'expo.out', clearProps: 'transform,opacity' }); }); // a post that just came
      seen = new Set(posts.map((p) => 'p-' + p.id));
      // came from a notification: to that post, once it is there (only right after the page opened)
      if (!jumped && /^#p-/.test(location.hash) && performance.now() - born < 9000) { let hid = location.hash.slice(1); try { hid = decodeURIComponent(hid); } catch { /* a damaged link: as it is */ } const el = document.getElementById(hid); if (el) { jumped = keep.jumped = true; setTimeout(() => lenis.scrollTo(el, { offset: -110, duration: 1 }), 700); } }
      ScrollTrigger.refresh();
    };
    list.addEventListener('click', (e) => {
      const ob = e.target.closest('[data-orow], [data-omore], [data-oclear]');
      if (ob) {
        if (ob.dataset.orow) { const id = ob.dataset.orow; if (arch.open.has(id)) arch.open.delete(id); else arch.open.add(id); redrawRows(); return; }
        if ('omore' in ob.dataset) { const was = arch.n; arch.n += ROWS; redrawRows(); const r = $$('.orows .ohit', list)[was]; if (r) r.focus({ preventScroll: true }); return; }
        arch.q = ''; arch.m = ''; arch.n = ROWS; const q = document.getElementById('oq-' + tid), m = document.getElementById('om-' + tid); if (q) q.value = ''; if (m) m.value = ''; redrawRows(); if (q) q.focus({ preventScroll: true }); return;   // Show every older post
      }
      const b = e.target.closest('button'), a = b && b.closest('.post[id]'); if (!a) return;
      const id = a.id.slice(2), k = b.closest('.cmt[id]'), cid = k ? k.id.slice(2) : '';
      if ('dots' in b.dataset) { const mid = b.getAttribute('aria-controls'), was = menuAt === mid; shut(); const m = !was && menuOf(mid); if (m) { show(m, true); menuAt = mid; $('button', m).focus({ preventScroll: true }); } return; }
      if ('edit' in b.dataset || 'del' in b.dataset) { shut(true); pop(id, 'edit' in b.dataset ? 'edit' : 'del'); return; }   // (the keyboard is back on the dots first: the pop-up returns there)
      if ('pin' in b.dataset) { shut(true); pinIt(id); return; }
      if ('kdel' in b.dataset) { shut(true); pop(id, 'kdel', cid); return; }
      if ('kedit' in b.dataset) { shut(); editing = keep.editing = cid; feet(); const t = document.getElementById('ce-' + cid); if (t) { t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length); } return; }
      if ('kcancel' in b.dataset) { unedit(cid); return; }
      if ('like' in b.dataset) { like(id); return; }
      if ('talk' in b.dataset) { const t = document.getElementById('cw-' + id); if (t) t.focus(); else nope(id); return; }
      if ('more' in b.dataset) { const was = open.has(id); open.add(id); feet(); const t = document.getElementById(was ? 'cw-' + id : 'pn-' + id); if (t) t.focus({ preventScroll: was }); return; }
      if ('share' in b.dataset) share(b, id);
    });
    const away = (e) => { if (!root.isConnected) { document.removeEventListener('click', away); return; } if (menuAt && !e.target.closest('.pmore')) shut(); };
    document.addEventListener('click', away);   // a click anywhere else closes the menu (a guild's tab built anew lets go of the old one)
    list.addEventListener('keydown', (e) => {
      const t = e.target;
      if (t.tagName === 'TEXTAREA' && t.closest('.cw, .ce')) {   // Enter sends (Shift+Enter: a new line; on a phone Enter is always a new line); Escape leaves a correction
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !matchMedia('(pointer: coarse)').matches) { e.preventDefault(); const s = $('[type=submit]', t.form); if (s) s.click(); }
        else if (e.key === 'Escape' && t.closest('.ce')) { e.stopPropagation(); unedit(t.closest('.cmt').id.slice(2)); }
        return;
      }
      const m = menuOf(menuAt); if (!m) return;   // a menu: Escape closes it, the arrow keys go up and down it, Tab leaves it
      if (e.key === 'Escape') { e.stopPropagation(); shut(true); return; }
      if (!m.contains(t)) return;
      if (e.key === 'Tab') { shut(); return; }
      const l = $$('button', m), i = l.indexOf(t), j = { ArrowDown: i + 1, ArrowUp: i - 1 + l.length, Home: 0, End: l.length - 1 }[e.key];
      if (j !== undefined) { e.preventDefault(); l[j % l.length].focus(); }
    });
    list.addEventListener('input', (e) => { if (e.target.id === 'oq-' + tid) { arch.q = e.target.value; arch.n = ROWS; redrawRows(); } });
    list.addEventListener('change', (e) => { if (e.target.id === 'om-' + tid) { arch.m = e.target.value; arch.n = ROWS; redrawRows(); } });
    list.addEventListener('input', (e) => { const t = e.target; if (t.tagName === 'TEXTAREA' && t.closest('.cw')) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; } });   // (also when emptied: back to one line)   // the box grows with what is typed
    list.addEventListener('submit', (e) => {
      e.preventDefault(); const f = e.target, a = f.closest('.post[id]'); if (!a) return; const id = a.id.slice(2), t = $('textarea', f), x = t.value.trim();
      if ('cw' in f.dataset) {   // a new comment
        if (!x) { t.focus(); return; }
        if (going.has('c' + id)) return; going.add('c' + id);
        busy($('[type=submit]', f), async () => {
          let bad; try { bad = await NEWS.comment(id, x); } finally { going.delete('c' + id); }
          if (bad) { tellOn(id, esc(bad), true, 'box'); return; }
          if (told.id === id) { told = { id: '' }; feet(); }
          const n = document.getElementById('cw-' + id); if (n) { n.value = ''; n.style.height = ''; }
        });
        return;
      }
      const k = f.closest('.cmt[id]'), cid = k ? k.id.slice(2) : ''; if (!cid) return;   // a correction
      const no = (s) => { const l = $('.said', document.getElementById('k-' + cid) || f); if (l) { l.hidden = false; l.textContent = s; } };
      if (!x) { no('A comment needs some text. To take it away, delete it.'); t.focus(); return; }
      busy($('[type=submit]', f), async () => { const bad = await NEWS.fixComment(cid, x); if (bad) { no(bad); return; } unedit(cid); });
    });
    // the times under the comments move on by themselves (Just now, 1 min ago, ...)
    const tick = setInterval(() => { if (!root.isConnected) { clearInterval(tick); return; } $$('time[data-ago]', list).forEach((t) => { t.textContent = ago(+t.dataset.ago); }); }, 60e3);
    // Create post (Alfred, 2026-12-20: "the guild news where you will type the event design has to be changed, I wanted it to be like
    // this, a pop up", with Facebook's Create post): the bar opens the pop-up; Post wakes up once it has a title and some text. What was
    // typed and picked stays until it is posted, also when the pop-up is closed or the tab is built anew
    const draft = keep;
    const barHtml = () => { const n = myName(); return `${av(n, (ME.user() || {}).avatar)}<button class="mkb" type="button" id="mkopen" data-compose><span class="vh">Create post. </span>What's on your mind, ${esc(n)}?</button><button class="mkp" type="button" id="mkpic" data-compose="pic">${ICON.photo}<span>Photo</span></button>`; };
    const unpick = () => { if (draft.url) URL.revokeObjectURL(draft.url); draft.f = null; draft.url = ''; };
    const post = (f, say) => {
      const t = $('#nc1', f).value.trim(), x = $('#nc2', f).value.trim(), k = draft.f;
      if (!t || !x) { say('A post needs a title and some text.'); $(t ? '#nc2' : '#nc1', f).focus(); return; }
      if (draft.busy) return;   // it is on its way already: the pop-up was closed and opened again meanwhile (20 December 2026: that posted it twice)
      const here = () => { const v = newsPop(); return !!v._post && v._post.save === post && v.classList.contains('on'); };   // Create post is (still, or again) what the pop-up shows
      const tell = (s, ok) => { if (here()) say(s, ok); else if (!ok) toast(s, true); };
      draft.busy = true;
      busy($('[type=submit]', f), async () => {
        try {
          let pic = {};
          if (k) { tell('Saving your picture...', true); try { pic = await made(k); } catch (er) { tell(er.message); return; } }
          const bad = await NEWS.add(o.team, { title: t, text: x, ...pic });
          if (bad) { tell(bad); return; }
          unpick(); draft.t = ''; draft.x = '';
          if (here()) popClose(newsPop()); toast('Posted. Members get a notification.');
        } finally { draft.busy = false; if (draft.fill) draft.fill(); }
      });
    };
    const compose = (pic) => {
      if (!NEWS.can(o.team)) return;
      const v = newsPop(), box = $('.npb', v), n = myName();
      $('#npop-t', v).textContent = 'Create post';
      box.innerHTML = `<form class="f mkf" novalidate>${who(n, esc(o.lead()), (ME.user() || {}).avatar)}<label class="vh" for="nc1">Title</label><input id="nc1" type="text" maxlength="60" autocomplete="off" placeholder="Title">`
        + `<label class="vh" for="nc2">Text</label><textarea id="nc2" rows="7" maxlength="1000" placeholder="What's on your mind, ${esc(n)}?"></textarea>`
        + '<div class="pick" hidden><img alt="The picture you picked"><button class="unpick" type="button" aria-label="Remove the picture">&times;</button></div>'
        + `<div class="addto"><span>Add to your post</span><input id="nc3" class="vh" type="file" accept="image/*"><label class="picb" for="nc3" title="Add a picture">${ICON.photo}<span class="vh">Add a picture</span></label></div>`
        + '<button class="cta" type="submit" disabled>Post</button><p class="said" role="status" hidden></p></form>';
      const f = $('form', box), t = $('#nc1', f), x = $('#nc2', f), fi = $('#nc3', f), pk = $('.pick', f), go = $('[type=submit]', f);
      const fill = () => { go.disabled = !!draft.busy || !t.value.trim() || !x.value.trim(); };
      const shown = () => { const i = $('img', pk); pk.hidden = !draft.f; if (draft.f) i.src = draft.url; else i.removeAttribute('src'); };
      t.value = draft.t; x.value = draft.x; shown(); fill(); draft.fill = fill;
      if (draft.busy) { const s = $('.said', f); s.hidden = false; s.textContent = 'Your post is on its way...'; }   // opened again while it is being sent
      f.addEventListener('input', (e) => { if (e.target === fi) return; draft.t = t.value; draft.x = x.value; fill(); });
      fi.addEventListener('change', () => { const k = fi.files[0]; if (!k) return; unpick(); draft.f = k; draft.url = URL.createObjectURL(k); fi.value = ''; shown(); });
      $('.unpick', pk).addEventListener('click', () => { unpick(); shown(); fi.focus(); });
      v._post = { kind: 'create', save: post }; v.dataset.back = '#mkopen';
      popOpen(v);
      if (pic) fi.click(); else t.focus({ preventScroll: true });
    };
    bar.addEventListener('click', (e) => { const b = e.target.closest('[data-compose]'); if (b) compose(b.dataset.compose === 'pic'); });
    draw(); return draw;
  };
  return { ICON, lockName, shareUrl, COLORS, SCENES, hue, isHex, lift, readHue, tint, initials, crest, name, fit, page, gu, lock, scene, shrink, moving, pack, jobList, warCard, brief, facts, esc, toast, busy, keepTyped, holdFocus, keepVids, stopVids, videoOf, linked, short, todo, fitN, face, jobName, mate, mvp, last, warViews, soon, free, bulletin, hello, popPost, wall, news, newsForm, recent, ago };
})();

STORE.ready.then(function () {
  const { ICON, lockName, shareUrl, COLORS, SCENES, hue, isHex, lift, readHue, tint, initials, crest, name, page, gu, lock, scene, shrink, moving, jobList, warCard, brief, esc, toast, busy, keepTyped, holdFocus, todo, mate, warViews, ago } = UI, { jobs } = CONQUER;
  const here = document.body.dataset.page, q = new URLSearchParams(location.search);
  const on = (fn) => document.addEventListener('store', fn);
  const clock = (at) => new Date(at).toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit' });
  const rise = (els) => { const list = typeof els === 'string' ? $$(els) : els; if (list.length) gsap.from(list, { y: 40, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05, delay: 0.4, clearProps: 'transform,opacity' }); }; // an empty list (no players yet, a page still loading) has nothing to move
  const copy = async (b, text) => { const was = b.textContent; try { await navigator.clipboard.writeText(text); } catch { const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } b.textContent = 'Copied'; setTimeout(() => { b.textContent = was; }, 2000); };

  /* ───────── who is signed in: in the menu bar, in the phone menu, and behind every "Sign in with Discord" button ───────── */
  const spots = $$('[data-acct]'); let shownAs = null;
  const acct = () => {
    const u = ME.user(), g = ME.guild(), p = ME.player();
    const to = !u ? null : ME.boss() ? ['leader', 'Open the leader page'] : g ? [gu(g), 'Open my guild page'] : p ? (p.status === 'accepted' ? [`members?m=${p.id}`, 'Open my Madrigal hero'] : ['apply', 'See my application']) : null;
    const boss = !!u && ME.boss(), n = boss ? todo().reduce((s, t) => s + t[1], 0) : 0; // our leader and officers get a clear way to their page, with how many things wait there
    // the leader of another guild gets the same for their own guild page (applications, war requests, results to report), and its officers for the applications
    const og = u && !boss && g && g.status === 'approved' ? g : null, hg = u && !boss && !og ? ME.helps().filter((x) => x.full === 'yes') : [], n0 = (x) => (x.people || []).length, hp = hg.find(n0) || hg[0];
    const gn = og ? n0(og) + WAR.waiting(og.id).length + WAR.due(og.id).length : hg.reduce((s, x) => s + n0(x), 0);
    const go = (href, label, k) => `<a class="lpage" href="${href}"${k ? ` aria-label="${label}, ${k} waiting"` : ''}>${label}${k ? `<b class="cnt" aria-hidden="true">${k}</b>` : ''}</a>`;
    const lp = boss ? go('leader', 'Leader page', n) : og ? go(gu(og), 'My guild', gn) : hp ? go(gu(hp, 'apply'), 'Applications', gn) : '';
    document.body.classList.toggle('staff', boss); document.body.classList.toggle('lp', !!lp);
    const html = u ? `${lp}<span class="pre">Signed in as </span>${to ? `<a class="me" href="${to[0]}" title="${to[1]}">${esc(u.discord)}</a>` : `<b class="me">${esc(u.discord)}</b>`}<button class="textlink" type="button" data-signout>Sign out</button>` : ME.newpw() ? '<button class="textlink" type="button" data-signin="fresh">Choose your new password</button><button class="textlink" type="button" data-signout>Sign out</button>' : ME.pick() ? '<button class="textlink" type="button" data-signin="name">Choose your username</button><button class="textlink" type="button" data-signout>Sign out</button>' : '<button class="textlink" type="button" data-signin>Sign in</button>';
    if (html !== shownAs) { shownAs = html; spots.forEach((el) => { el.innerHTML = html; }); document.body.classList.toggle('signed', !!u); }
  };
  acct(); on(acct);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-signin], [data-signout]'); if (!b) return; e.preventDefault();
    busy(b, async () => { if ('signout' in b.dataset) { const bad = await ME.signOut(); toast(bad || 'You are signed out.', !!bad); } else if (b.dataset.signin === 'discord' || STORE.asking()) { const bad = await ME.signIn(); if (bad) toast(bad, true); } else door(ME.newpw() ? 'fresh' : ME.pick() ? 'name' : b.dataset.signin || 'in'); });
  });

  /* ───────── the sign-in pop-up: Discord, or an account made here (30 December 2026, Alfred: "manual registration instead of
     discord only", "let them put their gmail but no verification") ───────── */
  const DISCORD = '<button class="cta" type="button" data-signin="discord">Continue with Discord</button><p class="or"><span>or with a username</span></p>';
  const inp = (id, label, type, auto, more = '', hint = '') => `<div><label class="q" for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" autocomplete="${auto}" autocapitalize="none" spellcheck="false" ${more}${hint ? ` aria-describedby="h-${id}"` : ''}>${hint ? `<p class="hint" id="h-${id}">${hint}</p>` : ''}</div>`;
  const mailIn = (v) => inp('dm', 'Email', 'email', 'email', `maxlength="200" value="${esc(v || '')}"`, 'We do not send you anything, and it is never shown on this site.'), LEN = 8;
  const pwIn = (label, auto, hint) => inp('dp', label, 'password', auto, 'maxlength="72"', hint) + '<button class="textlink eye" type="button" data-eye>Show password</button>';
  const link = (to, t) => `<button class="textlink" type="button" data-door="${to}">${t}</button>`;
  const nameIn = (v, old) => inp('du', 'Username', 'text', 'username', `maxlength="20" value="${esc(v || '')}"`, old ? '' : 'The name people see, and you sign in with it. 3 to 20 letters and numbers.');
  const form = (html, btn) => `<form class="f" novalidate>${html}<p class="said bad" role="alert" hidden></p><button class="cta" type="submit">${btn}</button></form>`;
  const DOOR = {
    in: ['Sign in', (d) => DISCORD + form(nameIn(d.name, 1) + pwIn('Password', 'current-password'), 'Sign in') + `<div class="acts">${link('up', 'Create an account')}${link('forgot', 'Forgot your password?')}</div>`],
    forgot: ['Forgot your password?', () => `<p>Message CONQUER's leader, in the game or on Discord, and tell them your username. They give you a temporary password.</p><p>Sign in with it here, and you choose a new password of your own right away.</p><div class="acts">${link('in', 'Back to sign in')}</div>`],
    fresh: ['Choose a new password', () => '<p>You signed in with a temporary password. Choose your own to go on.</p>' + form(pwIn('New password', 'new-password', `At least ${LEN} characters.`), 'Save my new password')],
    up: ['Create an account', (d) => DISCORD + form(nameIn(d.name) + mailIn(d.email) + pwIn('Password', 'new-password', `At least ${LEN} characters.`) + '<label class="tick"><input id="dt" type="checkbox"><i></i><span>I am a merchant without a guild. Show a Merchant badge on the items I sell.</span></label>', 'Create my account')
      + `<div class="acts">${link('in', 'I have an account already')}</div>`],
    name: ['Choose your username', () => '<p>Somebody else took the username you wanted. Choose another one. This is the name people see.</p>' + form(nameIn(''), 'Use this username')],
  };
  let dpop = null; const dd = { view: '', email: '', name: '' };
  const door = (view) => {
    if (!dpop) {
      dpop = document.createElement('div'); dpop.className = 'veil'; dpop.id = 'door'; dpop.dataset.back = '[data-acct] button';
      dpop.innerHTML = '<div class="pop npop door1" role="dialog" aria-modal="true" aria-labelledby="door-t" data-lenis-prevent><button class="x" type="button" aria-label="Close">&times;</button><h2 class="tall" id="door-t"></h2><div class="npb"></div></div>'; document.body.append(dpop);
      const say = (t, ok) => { const s = $('.said', dpop); if (!s) { if (t) toast(t, !ok); return; } s.hidden = !t; s.textContent = t; s.classList.toggle('bad', !ok); };
      const v = (id) => { const e = $('#' + id, dpop); return e ? (id === 'dp' ? e.value : e.value.trim()) : ''; };
      const shut = (t) => { if (dpop.classList.contains('on')) popClose(dpop); if (t) toast(t); };
      const inside = () => { const u = ME.user(); if (ME.newpw()) door('fresh'); else if (ME.pick()) door('name'); else shut(u ? `Signed in as ${u.discord}.` : 'You are signed in.'); }; // signed in now
      dpop.addEventListener('click', (e) => {
        if (veilHit(e, dpop) || e.target.closest('.x')) { popClose(dpop); return; }
        const to = e.target.closest('[data-door]'); if (to) { dd.email = v('dm') || dd.email; dd.name = v('du') || dd.name; door(to.dataset.door); return; }
        const eye = e.target.closest('[data-eye]'); if (eye) { const p = $('#dp', dpop), on = p.type === 'password'; p.type = on ? 'text' : 'password'; eye.textContent = on ? 'Hide password' : 'Show password'; return; }
      });
      dpop.addEventListener('submit', (e) => {
        e.preventDefault(); const f = e.target, view1 = dd.view, email = v('dm'), pw = v('dp'), nm = v('du'), M = ME.DOOR;
        const stop = (id, t) => { say(t); const el = $('#' + id, dpop); if (el) el.focus({ preventScroll: true }); };
        if ($('#du', f) && !/^[a-z0-9][a-z0-9_]{2,19}$/i.test(nm)) return stop('du', 'A username is 3 to 20 letters and numbers. An underscore is fine too, but not at the start.');
        if ($('#dm', f) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return stop('dm', 'Type your email address, like name@gmail.com.');
        if ($('#dp', f) && !pw) return stop('dp', 'Type a password.');
        if ((view1 === 'up' || view1 === 'fresh') && pw.length < LEN) return stop('dp', `Your password needs at least ${LEN} characters.`);
        say(''); if (email) dd.email = email; if (nm) dd.name = nm;
        return busy($('[type=submit]', f), async () => {
          if (view1 === 'in') { const r = await M.in(nm, pw); if (r.bad) say(r.bad); else inside(); }
          else if (view1 === 'up') { const tr = $('#dt', f).checked, r = await M.up(nm, email, pw); if (r.bad) stop(r.at === 'name' ? 'du' : 'dp', r.bad); else { const no = tr && !ME.pick() ? await M.merchant(true) : ''; inside(); if (no) toast('Your account is ready, but the Merchant badge was not saved. You can tick it when you sell an item.', true); } }
          else if (view1 === 'fresh') { const bad = await M.fresh(pw); if (bad) stop('dp', bad); else shut('Your new password is saved. You are signed in.'); }
          else if (view1 === 'name') { const bad = await M.name(nm); if (bad) say(bad); else inside(); }
        });
      });
    }
    dd.view = view; $('#door-t', dpop).textContent = DOOR[view][0]; $('.npb', dpop).innerHTML = DOOR[view][1](dd); $('.pop', dpop).scrollTop = 0;
    if (!dpop.classList.contains('on')) { $$('.veil.on').forEach(popClose); popOpen(dpop); }
    const first = $('.npb input', dpop) || $('.npb .cta', dpop); if (first && !(matchMedia('(pointer: coarse)').matches && first.tagName === 'INPUT')) first.focus({ preventScroll: true }); // a phone does not throw its keyboard over the choices
    else $('.x', dpop).focus({ preventScroll: true });
  };
  /* ───────── the developer: see the site as someone else (Alfred, 20 December 2026) ───────── */
  // Only on the account the database lists as the site's developer. The pages then show exactly what the chosen person sees, and
  // nothing can be changed while they do (js/store.js sends no change). In this tab only: a new tab opens as the developer again.
  let dev = null;
  const devBar = () => {
    const as = STORE.as(), show = STORE.dev() || STORE.asking();
    document.body.classList.toggle('devas', !!as);
    if (!show) { if (dev) { dev.remove(); dev = null; } return; }
    if (!dev) {
      document.body.insertAdjacentHTML('beforeend', '<aside class="devb" aria-label="Developer view"><section class="devp" id="devp" hidden><h2 class="tall">See the site as</h2>'
        + '<p>The pages show exactly what this person sees: their menu, buttons, notifications and guild pages. Nothing can be changed while you look, and nothing is marked as read for them.</p>'
        + '<label for="devs">Person</label><select id="devs"><option value="">Loading the list</option></select>'
        + '<button class="cta small" type="button" data-devgo>Show the site as them</button><p class="said" role="status"></p></section>'
        + '<div class="devline"><button class="devt" type="button" aria-expanded="false" aria-controls="devp"></button><button class="devme" type="button" data-devme hidden>Back to me</button></div></aside>');
      dev = $('.devb');
      const panel = $('.devp', dev), tog = $('.devt', dev), sel = $('#devs', dev), said = $('.said', dev);
      let filled = false;
      const fill = async () => {
        const r = await STORE.people(); if (r.bad) { sel.innerHTML = '<option value="">The list did not load</option>'; said.textContent = r.bad; return; }
        filled = true; said.textContent = '';
        const cnt = {}; r.list.forEach((p) => { cnt[p.name] = (cnt[p.name] || 0) + 1; });
        const groups = [['Not signed in', [{ id: 'v', label: 'A visitor (not signed in)' }]]];
        r.list.forEach((p) => { const g = p.g || 'Signed in, not in a guild', o = { id: p.id, label: `${p.name}${cnt[p.name] > 1 && p.dc ? ` (${p.dc})` : ''}, ${p.what}` }, k = groups.find((x) => x[0] === g); if (k) k[1].push(o); else groups.push([g, [o]]); });
        const cur = STORE.as(), now = cur ? cur.id || 'v' : '';
        sel.innerHTML = '<option value="">Choose a person</option>' + groups.map(([g, l]) => `<optgroup label="${esc(g)}">${l.map((o) => `<option value="${esc(o.id)}"${o.id === now ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</optgroup>`).join('');
      };
      const shut = (back) => { panel.hidden = true; tog.setAttribute('aria-expanded', 'false'); if (back) tog.focus({ preventScroll: true }); };
      tog.addEventListener('click', () => { if (!panel.hidden) { shut(); return; } panel.hidden = false; tog.setAttribute('aria-expanded', 'true'); if (!filled) fill(); sel.focus({ preventScroll: true }); });
      document.addEventListener('click', (e) => { if (dev && !panel.hidden && !dev.contains(e.target)) shut(); });
      dev.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { e.stopPropagation(); shut(true); } });
      $('[data-devgo]', dev).addEventListener('click', () => { const v = sel.value; if (!v) { said.textContent = 'Choose a person first.'; return; } const bad = STORE.seeAs(v === 'v' ? '' : v); if (bad) said.textContent = bad; });
      $('[data-devme]', dev).addEventListener('click', () => { const bad = STORE.seeAs(null); if (bad) toast(bad, true); });
    }
    const tog = $('.devt', dev), back = $('.devme', dev);
    const html = as ? `<span class="dvl">Seeing the site as </span><span class="dvs" aria-hidden="true">As </span><b>${esc(as.name)}</b><span class="vh">, </span><small>${esc(as.what)}<span class="dvn">. Nothing can be changed.</span></small>` : STORE.asking() ? 'Loading their view' : 'See the site as someone else';
    if (tog.innerHTML !== html) tog.innerHTML = html;
    back.hidden = !STORE.asking();
  };
  devBar(); on(devBar);

  // what the visitor should hear once the page is up: how the sign-in went, or that the server did not answer
  setTimeout(() => { const n = STORE.note(), u = ME.user(); if (n) toast(n, true); else if (STORE.justIn && u) toast(`Signed in as ${u.discord}.`); else if (STORE.justIn && STORE.fresh() && !ME.pick() && !ME.newpw()) toast('You are signed in, but Discord did not tell us your username. Sign out and try once more.', true); }, 1200);
  STORE.synced().then(() => { if (!STORE.fresh()) setTimeout(() => toast('The guild site did not answer just now. This page fills in as soon as it does.', true), 1300); });

  /* ───────── the FFA Chat, on every page (21 December 2026, Alfred: "lets call this FFA Chat not guild chat, this is the chat where everyone
     can go and chat even the other guild should be able to chat here"). Everyone reads; anyone signed in with Discord writes: CONQUER as
     [CONQ]Name, another guild's members as [TAG]Name, someone in no guild under their Discord username, with a plain shield ───────── */
  document.body.insertAdjacentHTML('beforeend', `<button class="chatb" type="button" aria-expanded="false" aria-controls="chat">FFA Chat</button>
    <section class="chat" id="chat" aria-label="FFA Chat" data-lenis-prevent hidden><header><h2 class="tall">FFA Chat</h2><button class="x" type="button" aria-label="Close chat">&times;</button></header><ol aria-live="polite"></ol><form novalidate><label class="vh" for="cm">Message</label><input id="cm" type="text" maxlength="200" autocomplete="off"><button class="cta small" type="submit">Send</button></form><p class="why"></p></section>`);
  const chat = $('#chat'), cb = $('.chatb'), list = $('ol', chat), cf = $('form', chat), cm = $('#cm'), why = $('.why', chat); let last = null, listH = '', whyH = '', oops = '';   // oops: what went wrong with the last message, shown until they type or send again
  const keep = (v) => { try { v === undefined ? (v = sessionStorage.getItem('conquer-chat')) : sessionStorage.setItem('conquer-chat', v); } catch { /* fine */ } return v === '1'; };
  const chatter = () => {
    const all = CHAT.list(), boss = ME.boss(), me = ME.guild(), can = ME.talks(), u = ME.user(), today = WAR.dayOf(Date.now());
    const lh = all.length ? all.map((m) => `<li>${m.guild ? crest(m.guild) : `<span class="cr sh free" aria-hidden="true"><b class="tall">${esc(initials(m.by || '?'))}</b></span>`}<div><p class="by">${esc(m.by)} <time>${WAR.dayOf(m.at) === today ? '' : WAR.date(m.at, { month: 'short', day: 'numeric' }) + ', '}${clock(m.at)}</time></p><p>${esc(m.text)}</p></div>${boss ? `<button type="button" data-del="${m.id}" aria-label="Delete this message">&times;</button>` : ''}</li>`).join('') : '<li class="none">No messages yet.</li>';
    if (lh !== listH) { listH = lh; holdFocus(list, () => { list.innerHTML = lh; }); }   // drawn again only when it changed, and the keyboard keeps its place
    cf.hidden = !can; cm.placeholder = can ? `Write as ${ME.chatAs() || (me && !me.home ? me.name : 'CONQUER')}` : '';
    const wh = oops ? esc(oops) : can ? 'Everyone who visits the site can read this chat.'
      : u && !u.discord ? 'Everyone can read. Discord did not tell us your username, so you cannot write yet: sign out and sign in once more.'
      : u ? 'Everyone can read this chat.' : 'Everyone can read. To write, <button class="textlink" type="button" data-signin>sign in</button>.';
    if (wh !== whyH) { whyH = wh; holdFocus(why, () => { why.innerHTML = wh; }); }
    const end = all.length ? all[all.length - 1].id : ''; if (end !== last) { last = end; list.scrollTop = list.scrollHeight; }
  };
  const tell = (t) => { oops = t; chatter(); };
  const toggle = (v, quiet) => { chat.hidden = !v; cb.setAttribute('aria-expanded', v); cb.classList.toggle('off', v); keep(v ? '1' : '0'); STORE.watch(v); if (!v) return quiet || cb.focus({ preventScroll: true }); list.scrollTop = list.scrollHeight; if (!quiet) { gsap.fromTo(chat, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'expo.out', clearProps: 'transform,opacity' }); (cf.hidden ? $('.x', chat) : cm).focus({ preventScroll: true }); } };
  cb.addEventListener('click', () => toggle(true)); $('.x', chat).addEventListener('click', () => toggle(false));
  chat.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
  list.addEventListener('click', (e) => { const b = e.target.closest('[data-del]'); if (b) busy(b, async () => { const bad = await CHAT.drop(b.dataset.del); if (bad) tell(bad); }); });
  cf.addEventListener('submit', (e) => { e.preventDefault(); const text = cm.value; if (!text.trim()) { tell('Type a message first.'); return; } const sb = $('button', cf); if (sb.disabled) return; cm.value = ''; // emptied at once: what is typed while the message travels stays, and a message that was refused comes back
    busy(sb, async () => { tell(''); const bad = await CHAT.say(text); if (bad) { tell(bad); cm.value = cm.value ? `${text} ${cm.value}` : text; return; } cm.focus({ preventScroll: true }); }); });
  cm.addEventListener('input', () => { if (oops) tell(''); });
  chatter(); on(chatter); if (keep() && innerWidth > 767) toggle(true, true);

  /* ───────── notifications, on every page: a bell in the menu bar for whoever has something to hear (store.js ME.hears) ───────── */
  const nbar = $('.nav .r'), bell = document.createElement('div'); bell.className = 'bell'; bell.hidden = true;
  bell.innerHTML = '<button class="bellb" type="button" aria-expanded="false" aria-controls="notes" aria-label="Notifications"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><b class="cnt" hidden></b></button>'
    + '<section class="notes" id="notes" aria-label="Notifications" data-lenis-prevent hidden><header><p class="tall">Notifications</p><button class="textlink" type="button" data-allread hidden>Mark all as read</button></header><ol></ol></section>';
  nbar.insertBefore(bell, nbar.firstChild);
  const nb = $('.bellb', bell), ncnt = $('.cnt', bell), panel = $('.notes', bell), nlist = $('ol', bell), allRead = $('[data-allread]', bell);
  const tname = (t) => (GUILD.get(t) || {}).name || 'your guild';
  const at2 = (at) => `${WAR.date(at)}, ${WAR.clock(at)}`;
  // what each kind of note says (the database keeps the names and times; the sentence is written here)
  const SAY = {
    apply: (d, n) => `${d.name} applied to join ${tname(n.team)}.`,
    guild: (d) => `${d.name} wants to join the site as a guild.`,
    full: (d) => `${d.name} asked for its full guild page.`,
    guild_ok: (d) => `CONQUER approved ${d.name}. Your guild page is on the site.`,
    guild_no: (d) => `CONQUER did not approve ${d.name}.`,
    full_yes: () => 'Your full guild page is open: members, news, photos and applications.',
    full_no: () => 'CONQUER closed your full guild page for now.',
    war_ask: (d) => `${d.vs} asked for a guild war on ${at2(d.at)}.`,
    war_on: (d) => `Guild war confirmed: ${d.title}, ${at2(d.at)}.`,
    war_no: (d) => `${d.by || d.vs} declined your guild war request for ${WAR.date(d.at)}.`,
    war_off: (d) => `${d.by || d.vs} cancelled the guild war request for ${WAR.date(d.at)}.`,
    war_down: (d) => `${d.title} on ${WAR.date(d.at)} is called off${d.by ? ` by ${d.by}` : ''}.`,
    war_edit: (d) => `${d.title} was changed${d.by ? ` by ${d.by}` : ''}. It is on ${at2(d.at)}.`,
    report: (d) => `${d.title} has started. Report who won.`,
    result: (d) => `${d.vs} reported who won ${d.title}. Report it too, so it counts.`,
    clash: (d) => `${d.vs} reported a different winner for ${d.title}. Agree on Discord, then one of you changes it.`,
    war_link: (d, n) => `${d.title} on ${WAR.date(d.at)} now counts for ${tname(n.team)} on the rankings.`,
    post: (d) => `News from ${d.name}: ${d.title}`,
    comment: (d) => `${d.name} commented on your post: ${d.title}`,
    mk_buy: (d) => `${d.name} wants to buy your ${d.item} for ${Number(d.n).toLocaleString('en-US')} Penya.`,
    mk_bid: (d) => `${d.name} bid ${Number(d.n).toLocaleString('en-US')} Penya on your ${d.item}.`,
    mk_sold: (d) => `You bought ${d.item} from ${d.name}. Rate the seller.`,
    mk_rated: (d) => `${d.name} gave you ${d.n} ${d.n === 1 ? 'star' : 'stars'} for ${d.item}.`,
    sponsor: (d) => `${d.name} says they sent support (${d.via === 'gcash' ? 'GCash' : 'Penya'}). Check it, then answer.`,
    sponsor_yes: () => 'Thank you for your support! Your name is on the Sponsors page.',
    sponsor_no: () => 'We could not find your support yet. Check it, then send it again on the Support us page.',
    in: (d) => `${d.name} accepted you. Welcome to the guild!`,
    no: (d) => `${d.name} did not accept your application this time.`,
    out: (d) => `You are no longer on the member list of ${d.name}.`,
    officer: (d) => (d.g === 'conquer' ? 'You are an officer of CONQUER now. The Leader page is open to you.' : `You are an officer of ${d.name} now. You answer its applications and post its news.`),
    officer_off: (d) => `You are no longer an officer of ${d.name}.`,
  };
  const noteText = (n) => (SAY[n.kind] ? SAY[n.kind](n.data || {}, n) : '');
  // where each one leads: the place on the site where you act on it
  const noteLink = (n) => {
    const d = n.data || {}, home = n.team === 'conquer', G = (tab, more) => GUILD.url(n.team, tab, more), T = d.g === 'conquer' ? null : (tab, more) => GUILD.url(d.g, tab, more);   // (a guild's page by its name)
    switch (n.kind) {
      case 'apply': return home ? 'leader#d-players' : G('apply');
      case 'guild': return 'leader#d-guilds';
      case 'full': return 'leader#d-full';
      case 'war_ask': return home ? 'leader#d-waiting' : `${G()}#asks`;
      case 'war_no': return d.g ? `war?vs=${d.g}` : 'war';
      case 'war_off': case 'war_down': return home ? './' : G();
      case 'report': case 'result': case 'clash': return `match?w=${n.ref}#result`;
      case 'war_on': case 'war_link': case 'war_edit': return `match?w=${n.ref}`;
      case 'post': return home ? `events#p-${n.ref}` : `${G('news')}#p-${n.ref}`;
      case 'comment': return d.g === 'conquer' ? `events#p-${n.ref}` : `${GUILD.url(d.g, 'news')}#p-${n.ref}`;   // (its team is the writer's own: u:...)
      case 'in': return T ? T('members', { m: n.ref }) : `members?m=${n.ref}`;
      case 'no': case 'out': return 'apply';
      case 'mk_buy': case 'mk_bid': return `my-listings#m-${d.l}`;
      case 'mk_sold': return `my-listings#b-${d.l}`;
      case 'mk_rated': return 'my-listings';
      case 'sponsor': case 'sponsor_yes': return 'sponsors';
      case 'sponsor_no': return 'support#sponsor';
      case 'officer': return T ? T('apply') : 'leader';
      case 'officer_off': return T ? T() : 'members';
      default: return home ? './' : G(); // guild_ok, guild_no, full_yes, full_no
    }
  };
  const face = (n) => { const d = n.data || {}, g = d.g && GUILD.get(d.g); return crest(g || { name: d.vs || d.name || d.title || '?', color: 'violet' }); }; // the other guild, or the player's initials
  let known = null, nsig = '';   // (ago: in UI, the comments under posts use it too)
  const ring = () => gsap.fromTo($('svg', nb), { rotation: -22 }, { rotation: 0, duration: 1.1, ease: 'elastic.out(1.1, 0.25)', transformOrigin: '50% 8%' });
  // on a computer the list hangs under the bell and runs to the right, moved left only as far as it must to stay on the screen (a phone: across the whole width)
  const place = () => { panel.style.left = ''; if (innerWidth < 768 || panel.hidden) return; const b = bell.getBoundingClientRect().left; const mk = $('.nav .mark img, .nav .mark .cr'), clear = mk ? mk.getBoundingClientRect().right + 6 - b : -12; panel.style.left = Math.min(Math.max(-12, clear), innerWidth - 14 - b - panel.offsetWidth) + 'px'; }; // (and never over the logo)
  window.addEventListener('resize', place);
  const shut = (back) => { panel.hidden = true; nb.setAttribute('aria-expanded', 'false'); document.body.classList.remove('bellopen'); if (back) nb.focus({ preventScroll: true }); };
  const bells = () => {
    const on = ME.hears(), l = on ? NOTE.list().filter((n) => SAY[n.kind]) : [], fresh = l.filter((n) => !n.read);
    bell.hidden = !on; document.body.classList.toggle('belled', on);
    if (!on) { if (!panel.hidden) shut(); known = null; return; }
    // new since this page opened: a short message, and the bell rings
    // by its id and time: a note raised again (the same war asked about again) is news again
    if (known === null) known = new Set(l.map((n) => n.id + '@' + n.at));
    else { const now = fresh.filter((n) => !known.has(n.id + '@' + n.at)); l.forEach((n) => known.add(n.id + '@' + n.at)); if (now.length) { toast(now.length === 1 ? noteText(now[0]) : `${now.length} new notifications. Open the bell to see them.`); ring(); } }
    const html = l.length ? l.map((n) => `<li${n.read ? '' : ' class="new"'}><a href="${esc(noteLink(n))}" data-note="${esc(n.id)}">${face(n)}<span class="w"><span class="t">${esc(noteText(n))}</span><time>${ago(n.at)}</time></span>${n.read ? '' : '<i class="dot"></i><span class="vh">, new</span>'}</a></li>`).join('')
      : '<li class="none">Nothing yet. Applications, guild wars and news for you show up here.</li>';
    if (html !== nsig) { nsig = html; holdFocus(nlist, () => { nlist.innerHTML = html; }); }   // "2 min ago" changes it every minute
    ncnt.hidden = !fresh.length; ncnt.textContent = fresh.length > 9 ? '9+' : String(fresh.length);
    nb.setAttribute('aria-label', fresh.length ? `Notifications, ${fresh.length} new` : 'Notifications');
    allRead.hidden = !fresh.length;
  };
  nb.addEventListener('click', () => {
    if (!panel.hidden) { shut(); return; }
    panel.hidden = false; nb.setAttribute('aria-expanded', 'true'); document.body.classList.add('bellopen'); place();
    gsap.fromTo(panel, { y: -14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'expo.out', clearProps: 'transform,opacity' });
  });
  document.addEventListener('click', (e) => { if (!panel.hidden && !bell.contains(e.target)) shut(); });
  bell.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { e.stopPropagation(); shut(true); } });
  allRead.addEventListener('click', () => busy(allRead, async () => { const bad = await NOTE.read(NOTE.list().filter((n) => !n.read).map((n) => n.id)); if (bad) toast(bad, true); else nb.focus({ preventScroll: true }); }));
  nlist.addEventListener('click', (e) => {
    const a = e.target.closest('[data-note]'); if (!a) return;
    const n = NOTE.list().find((x) => x.id === a.dataset.note); if (n && !n.read) NOTE.read([n.id]); // the link itself goes on like any other link
    if (a.hash && a.pathname === location.pathname && a.search === location.search) { // a place on this same page: close the list and go there
      e.preventDefault(); shut(); history.replaceState(null, '', a.getAttribute('href')); const t = document.getElementById(a.hash.slice(1)); if (t) lenis.scrollTo(t, { offset: -110 });
    }
  });
  bells(); on(bells); setInterval(bells, 30e3); // the times ("5 min ago") move on, and a war's "report who won" shows once the war starts

  /* ───────── shared: pictures chosen by the visitor ───────── */
  // done(file), or done(null) when the picture could not be used or the choice was emptied: an earlier one must not be saved instead
  // what: 'logo' or 'banner', which may move. While a GIF is made ready its form can not be sent, or it would be saved without it
  const chooser = (input, err, max, clear, done, what) => input.addEventListener('change', async () => {
    const f = input.files[0], send = input.form && $('[type=submit]', input.form); err.textContent = ''; if (!f) { done(null); return; }
    const wait = (on) => { input.disabled = on; if (send) send.disabled = on; err.classList.toggle('calm', on); err.textContent = on ? 'Getting your GIF ready. This can take a few seconds.' : ''; }; let got = null, bad = '';
    try { got = (what && (await moving(f, max, what, () => wait(true)))) || (await shrink(f, max, clear)); } catch (e) { bad = e.message; }
    wait(false); if (bad) { err.textContent = bad; input.value = ''; } done(got);
  });
  const roll = (g) => { const w = WAR.ahead().find((x) => WAR.has(x, g.id)); return w ? `${WAR.date(w.at, { weekday: 'short', month: 'short', day: 'numeric' })}, vs ${esc((w.A.id === g.id ? w.B : w.A).name)}` : 'No guild war planned'; };

  /* ───────── front page: the other guilds, and room for the next one ───────── */
  const strip = $('[data-guilds]');
  if (strip) { const draw = () => { strip.innerHTML = GUILD.list().slice(0, 5).map((g) => `<a href="${page(g)}">${crest(g)}<span><b>${esc(g.name)}</b>${roll(g)}</span></a>`).join('') + '<a class="slot" href="add-guild"><span class="cr sh" aria-hidden="true"><b class="tall">+</b></span><span><b>Yours next?</b>Add your guild and get your own page.</span></a>'; }; draw(); on(draw); }

  /* ───────── all guilds ───────── */
  if (here === 'guilds') {
    const box = $('.glds');
    const tile = (g) => `<a class="gld" href="${page(g)}" style="${tint(g)}"><span class="gtop">${crest(g)}</span><span class="gbot">${name(g.name, 'h2')}<span>${g.home ? 'The home guild' : `Leader: ${esc(g.leader)}`}</span><span>${roll(g)}</span></span></a>`;
    const draw = () => { box.innerHTML = [GUILD.HOME, ...GUILD.list()].map(tile).join('') + '<a class="gld add" href="add-guild"><span class="gtop"><i class="tall">+</i></span><span class="gbot"><h2 class="tall" style="--n:11">Yours next?</h2><span>Add your guild and get your own page.</span></span></a>'; };
    draw(); on(draw); rise('.gld');
  }

  /* ───────── add your guild ───────── */
  if (here === 'add-guild') {
    const sec = $('.addg'), gate = $('.dcfirst', sec), f = $('form', sec), done = $('.done', sec), need = $('.need', sec), card = $('.gprev'); let logo = null, pic = '', sent = '';
    const v = (k) => f[k].value.trim(), err = (id, m) => { $('#e-' + id).textContent = m; return !m; };
    const show = () => { const g = { name: v('gn') || 'Your guild', color: 'violet', logo: pic }; card.innerHTML = `<span class="gtop">${crest(g)}</span><span class="gbot">${name(g.name, 'h2')}<span>Leader: ${esc(v('gl') || 'your name')}</span><span class="ab">${esc(v('ga') || 'A few words about your guild.')}</span></span>`; };
    const role = () => { // which part of the page this visitor gets: the sign-in notice, the form, "you already have one", or "sent"
      const u = ME.user(), g = ME.guild(), part = sent ? done : !u ? gate : g ? need : f;
      [gate, f, done, need].forEach((el) => { el.hidden = el !== part; }); sec.classList.toggle('nodc', !u); if (u) lockName(f.gd, 'Discord');
      if (part === need) need.innerHTML = g.home ? '<h2 class="tall">You run CONQUER</h2><p>CONQUER is the home guild here, so there is nothing to add. New guilds wait for your answer on the leader page.</p><a class="cta" href="leader">Open the leader page</a>' : `<h2 class="tall">Your guild is here</h2><p>${esc(g.name)} is on the site already${g.status === 'waiting' ? ", waiting for CONQUER's leader to approve it" : ''}. One account leads one guild.</p><a class="cta" href="${gu(g)}">See my guild page</a>`;
      lenis.resize();
    };
    ['gn', 'gl', 'ga'].forEach((k) => f[k].addEventListener('input', () => { if (v(k) && $('#e-' + k)) err(k, ''); show(); }));
    chooser($('#gp'), $('#e-gp'), 320, true, (file) => { logo = file; if (pic) URL.revokeObjectURL(pic); pic = file ? URL.createObjectURL(file) : ''; $('[data-nologo]').hidden = !file; show(); }, 'logo');
    $('[data-nologo]').addEventListener('click', (e) => { logo = null; if (pic) URL.revokeObjectURL(pic); pic = ''; $('#gp').value = ''; e.currentTarget.hidden = true; show(); });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = [err('gn', v('gn') ? '' : 'Type the name of your guild.'), err('gl', !v('gl') ? 'Type the in-game name of your guild leader.' : [...v('gl')].length > 32 ? 'In-game names can be up to 32 characters.' : '')];
      const stop = (k) => { f[k].focus({ preventScroll: true }); lenis.scrollTo(f[k], { offset: -150 }); };
      if (ok.includes(false)) return stop(['gn', 'gl'][ok.indexOf(false)]);
      busy($('[type=submit]', f), async () => {
        const r = await GUILD.add({ name: v('gn'), leader: v('gl'), about: v('ga'), logo });
        if (r.bad) { if (/picture/i.test(r.bad)) return err('gp', r.bad); const at = /in-game/i.test(r.bad) ? 'gl' : 'gn'; err(at, r.bad); return stop(at); }
        sent = r.id; $('[data-who]', done).textContent = (GUILD.get(r.id) || { name: v('gn') }).name; $('[data-mine]', done).href = GUILD.url(r.id); role();
        lenis.scrollTo('.addg', { offset: -100 }); gsap.fromTo(done, { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: 'expo.out' });
      });
    });
    show(); role(); on(role);
    if (STORE.justIn && ME.user()) setTimeout(() => { lenis.scrollTo(sec, { offset: -110 }); if (!f.hidden) f.gn.focus({ preventScroll: true }); }, 1300); // back from Discord: straight to the form
  }

  /* ───────── a guild's own page ───────── */
  if (here === 'guild') {
    const gid = document.body.dataset.g || q.get('g') || '' /* a guild's own page, /sirius, says which guild it is in data-g */, TABS = [['', 'Home'], ['members', 'Members'], ['news', 'News and events'], ['photos', 'Photos'], ['apply', 'Apply']], tab = TABS.some(([t]) => t === q.get('tab')) ? q.get('tab') : '';
    if (gid === 'conquer') { location.replace('./'); return; }
    if (gid) document.body.dataset.g = gid;   // for js/pages.js (the Apply and Members tabs): the address loses ?g= once it shows the guild's name
    const head = $('.ghead'), nav = $('.gtabs'), box = $('.gbody'), msg = $('.gsay');
    // the logo in the middle of the menu bar is this guild's own here, and leads to its page; CONQUER's comes back when there is no guild to show
    const mk = $('.nav .mark'), was = mk && [mk.innerHTML, mk.getAttribute('href'), mk.getAttribute('aria-label')];
    const mark = (g) => { $$('.nav, .sheet').forEach((el) => el.classList.toggle('gnav', !!g)); if (!mk) return; if (g) { mk.innerHTML = crest(g); mk.style.cssText = tint(g); mk.setAttribute('href', GUILD.url(gid)); mk.setAttribute('aria-label', `${g.name}, guild page`); } else if (mk.style.cssText) { mk.innerHTML = was[0]; mk.style.cssText = ''; mk.setAttribute('href', was[1]); mk.setAttribute('aria-label', was[2]); } mk.classList.remove('gwait'); };
    const WHAT = { members: ['Members', 'A Madrigal hero for everyone in the guild, with class, level and their own character picture.'], news: ['News and events', 'Its guild wars coming up, with a countdown to the next one, and posts from its leader and officers.'], photos: ['Photos', 'A photo wall the members add to. Only the leader and officers remove photos.'], apply: ['Apply', 'A form for new members. The leader of this guild and the officers they name answer each one.'], look: ['Own look', 'Your own colour and banner picture.'] };
    const ed = $('#gedit'), edb = ed && $('.gedb', ed), edOpen = () => !!ed && ed.classList.contains('on');
    const say = (t, bad) => { if (edOpen()) { if (t) toast(t, !!bad); return; } msg.hidden = !t; msg.textContent = t; msg.classList.toggle('bad', !!bad); if (t) gsap.fromTo(msg, { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: 'expo.out' }); };
    const did = (bad, good = '') => { say(bad || good, bad); return !bad; };
    const seen = () => { const g = GUILD.get(gid); return g && (g.status === 'approved' || (g.status === 'waiting' && (g.mine || ME.boss()))) ? g : null; };
    const myRow = () => { const p = ME.player(); return p ? { ...p, team: 'conquer' } : ME.card(); };
    let sig = '', newLogo = null, pics = null, posts = null; // pics: the Photos tab's wall, posts: the News and events tab's news, to draw again when the data changes

    const top = (g) => {
      mark(g);
      const s = scene(g.full === 'yes' ? g.banner : ''), big = isFront(g); head.classList.toggle('short', !big); head.classList.toggle('big', big); head.style.cssText = tint(g) + `;--n:${Math.max(6, g.name.length)}`;
      head.innerHTML = `<img class="bg" src="${esc(s.src)}"${s.set ? ` srcset="${s.set}" sizes="100vw"` : ''} ${big ? ' fetchpriority="high"' : ''} alt="">${big ? '<div class="dim"></div>' : ''}<div class="shade"></div>${big ? '<div class="count" data-rise="0.5"><div data-fill="count"></div><button class="textlink" type="button" data-news hidden>Latest news</button></div>' : ''}<div class="id">${crest(g)}<h1 class="tall slice" aria-label="${esc(g.name)}"><span class="up" aria-hidden="true">${esc(g.name)}</span><span class="lo" aria-hidden="true">${esc(g.name)}</span><i class="edge" aria-hidden="true"></i></h1></div>`;
      cutTitle($('.slice', head)); document.title = `${g.name}${tab ? ', ' + WHAT[tab][0].toLowerCase() : ''} | CONQUER`;
    };
    const tabs = (g, own) => { nav.style.cssText = tint(g); nav.innerHTML = TABS.map(([t, l]) => { const shut = t && g.full !== 'yes'; return `<a href="${gu(gid, t)}" class="${t === tab ? 'on' : ''}${shut ? ' shut' : ''}"${t === tab ? ' aria-current="page"' : ''}${shut ? ` aria-label="${l}, locked"` : ''}>${shut ? lock : ''}${l}</a>`; }).join('') + (own ? '<button class="gedit-b" type="button" data-gedit aria-haspopup="dialog" aria-controls="gedit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>Edit my page</button>' : ''); const cur = $('.on', nav); if (cur) nav.scrollLeft = cur.offsetLeft - 18; };

    const locked = (g, own) => { const [l, what] = WHAT[tab] || WHAT.look; return `<div class="locked">${lock}<div><h2 class="tall">${l} ${tab === 'apply' ? 'is' : 'are'} locked</h2><p>${what} It is part of the full guild page.</p>${unlock(g, own)}</div></div>`; };
    const unlock = (g, own) => (g.full === 'asked' ? `<p class="asked">${own ? "You asked to unlock it. The answer shows on the bell at the top of the page." : "This guild asked for it. CONQUER's leader has not answered yet."}</p>` : own ? '<button class="cta" type="button" data-unlock>Ask CONQUER to unlock</button>' : `<p class="asked">The leader of ${esc(g.name)} can ask CONQUER to unlock it.</p>`);
    const full = (g) => `<section class="more1"><h3 class="tall gh">Full guild page</h3><p class="lead2">Your guild has the small page. The full one adds these, and CONQUER's leader opens it for you.</p><ul class="lockl">${Object.values(WHAT).map(([l, t]) => `<li>${lock}<b>${l}</b><span>${t}</span></li>`).join('')}</ul>${unlock(g, true)}</section>`;
    const field = (id, label, value, max, extra = '', hint = '') => `<div><label class="q" for="${id}">${label}</label><input id="${id}" type="text" maxlength="${max}" autocomplete="off" value="${esc(value)}" ${extra}>${hint ? `<p class="hint">${hint}</p>` : ''}</div>`;
    const mask = (...l) => l.map((t) => `<span class="mask"><span>${t}</span></span>`).join('');
    // the front page of a guild with the full page (part 2, 19 December 2026): CONQUER's front page in the guild's own colour and banner.
    // A guild with the small page keeps the plain Home tab.
    const isFront = (g) => !tab && g.full === 'yes' && g.status === 'approved';
    // its wars: the next one that is not over yet (on: it has started), its newest result, and the others coming up
    const wars = () => { const all = WAR.ahead().filter((w) => WAR.has(w, gid)), w = all[0] || null; return { w, on: !!w && w.at <= Date.now(), r: [...WAR.confirmed(), ...WAR.past()].filter((x) => WAR.has(x, gid) && WAR.winner(x)).sort((a, b) => b.at - a.at)[0] || null, more: all.slice(1) }; };
    const GV = warViews({ us: gid, logo: () => crest(GUILD.get(gid) || { name: '?' }), others: () => wars().more });
    const post = () => NEWS.list(gid)[0] || null;   // its pinned news post, else its newest (as on its front page and in CONQUER's pop-up)
    const hasNews = (g) => { const x = wars(); return !!(x.w || x.r || post(g)); };      // anything for the news pop-up
    // the fighter on How to join: the guild leader's own class once they have a card, otherwise one picked for this guild (never CONQUER's Templar).
    // Only the slim pictures: a wide one would cover the steps.
    const CHAMPS = { seraph: 409, slayer: 453, forcemaster: 413, mentalist: 433, harlequin: 381, crackshooter: 350, mercenary: 442, arcanist: 602, magician: 541, billposter: 506, psykeeper: 526 };
    const nth = () => { const i = GUILD.list().findIndex((x) => x.id === gid); return i < 0 ? 0 : i; }; // this guild's place on the site: the next guild gets the next fighter and the next picture
    const champ = () => { const l = GUILD.team(gid).find((m) => m.role === 'leader'), k = Object.keys(CHAMPS); return l && CHAMPS[l.job] ? l.job : k[nth() % k.length]; };
    const warPic = (g) => { const l = ['dragon', 'darkon', 'ankou', 'tower', 'lykanos'].filter((k) => k !== (g.banner || 'siege')); return scene(l[nth() % l.length]); }; // the Guild war panel: another picture than the banner
    // what only the guild's own leader sees, in the Edit my page pop-up (Alfred, 20 December 2026: a small button at the top, the rest in a pop-up):
    // the page details, Officers and Own look (or what the full page would add)
    // Own look, Custom (Alfred, 22 December 2026: "no option for custom color, you know the rgb custom?"): a 9th button opens a colour
    // wheel, a box for a colour code (#FF2A6D or 255, 42, 109) and a small preview. A colour too dark for the site shows lighter in the
    // preview first, with a line that says so, and that lighter one is what is saved: what the leader sees is what the page gets
    const HINT = 'Type a code like #FF2A6D, or three numbers from 0 to 255 like 255, 42, 109.';
    let hueOpen = false;
    const custBtn = (g) => { const on = isHex(g.color), c = hue(g.color); return `<button type="button" class="cust${on ? ' on' : ''}" data-cust aria-expanded="${hueOpen}" aria-controls="ehue" aria-label="Custom colour${on ? ', in use' : ''}" style="--hc:${c[0]};--hi:${c[1]}"><span>Custom</span></button>`; };
    const huePanel = (g) => { const [c, i] = hue(g.color); return `<div class="hue" id="ehue"${hueOpen ? '' : ' hidden'}><div class="huer"><label class="hwheel"><input type="color" id="e6" value="${c}"><span>Colour wheel</span></label><div class="hcode"><label class="q" for="e7">Colour code</label><input id="e7" type="text" value="${c.toUpperCase()}" maxlength="24" autocomplete="off" spellcheck="false" placeholder="#FF2A6D" aria-describedby="ehn"></div><div class="hprev" aria-hidden="true" style="--gc:${c};--gi:${i}"><span class="cr sh"><b class="tall">${esc(initials(g.name || '?'))}</b></span><span class="htab">Home</span></div></div><p class="hnote" id="ehn" data-hnote>${HINT}</p><button class="cta small" type="button" data-hsave>Use this colour</button></div>`; };
    const huePrev = () => { const t = $('#e7', edb), w = $('#e6', edb), pv = $('.hprev', edb), note = $('[data-hnote]', edb), hex = readHue(t && t.value); if (!hex || !pv) return;
      const [c, i] = hue(hex); pv.style.cssText = `--gc:${c};--gi:${i}`; if (w && w.value !== hex) w.value = hex;
      if (note) { note.classList.remove('bad'); note.textContent = c !== hex ? `That one is too dark to stand out on the site's black background, so your page will use a lighter shade of it: ${c.toUpperCase()}.` : HINT; } };
    const hueToggle = (b) => { const p = $('#ehue', edb); if (!p) return; hueOpen = p.hidden; p.hidden = !hueOpen; b.setAttribute('aria-expanded', String(hueOpen)); if (hueOpen) { huePrev(); p.scrollIntoView({ block: 'nearest' }); } };
    const hueSave = async () => { const t = $('#e7', edb), note = $('[data-hnote]', edb), hex = readHue(t && t.value);
      if (!hex) { if (note) { note.textContent = `That is not a colour code. ${HINT}`; note.classList.add('bad'); } if (t) t.focus(); return; }
      const c = hue(hex)[0]; did(await GUILD.look(gid, { color: c }), c !== hex ? 'Colour changed. It was too dark for the site, so a lighter shade of it is used.' : 'Colour changed.'); };
    const mine = (g) => `<section class="more1"><h3 class="tall gh">Your page</h3><form class="f" data-form="edit" novalidate><div class="pairf">${field('e1', 'Guild leader', g.leader, 64)}${ME.isSite(g.discord) ? field('e2', 'Username', ME.plain(g.discord), 40, 'readonly', 'From your account on this site.') : field('e2', 'Discord', g.discord, 40, 'readonly', 'From your Discord sign-in.')}</div><div><label class="q" for="e3">About the guild</label><textarea id="e3" rows="3" maxlength="240">${esc(g.about)}</textarea></div><div><label class="q" for="e4">New logo (a picture or a GIF)</label><input id="e4" type="file" accept="image/*"><span class="err" data-err></span></div><button class="cta" type="submit">Save my page</button></form></section>${g.full === 'yes' ? `<section class="more1"><h3 class="tall gh" id="officers">Officers</h3><p class="lead2">Officers answer the applications to ${esc(g.name)} with you, can take a member off the list, post news and remove posts and photos. The page itself and the guild wars stay with you. Pick up to 5 from your members.</p><div data-efill="officers"></div></section><section class="more1"><h3 class="tall gh">Own look</h3><p class="q">Colour</p><div class="cols8">${Object.entries(COLORS).map(([k, [c, , l]]) => `<button type="button" data-color="${k}" style="background:${c}" class="${k === g.color ? 'on' : ''}" aria-pressed="${k === g.color}" aria-label="${l}"></button>`).join('')}${custBtn(g)}</div>${huePanel(g)}<p class="q">Banner</p><div class="scn">${Object.entries(SCENES).map(([k, [l, s]]) => `<button type="button" data-banner="${k}" class="${k === (g.banner || 'siege') ? 'on' : ''}" aria-pressed="${k === (g.banner || 'siege')}" aria-label="${l}"><img src="img/${k}-${s}.webp" alt="" loading="lazy"></button>`).join('')}</div><label class="q" for="e5">Or use your own picture or GIF</label><input id="e5" type="file" accept="image/*"><span class="err" data-err2></span></section>` : g.status === 'approved' ? full(g) : ''}`;
    const offs = (g) => { const l = (g.members || []).filter((m) => m.role !== 'leader');
      if (!l.length) return '<p class="none">No members yet. Players join the Members tab once you or an officer accept their application on the Apply tab. Then you can pick officers here.</p>';
      return `<ul class="oflist">${l.map((m) => { const o = m.role === 'officer'; return `<li${o ? ' class="off"' : ''}><span><b>${esc(m.name)}</b><small>Level ${m.level} ${(jobs[m.job] || jobs.vagrant).name}${o ? ', officer' : ''}</small></span><button class="cta small${o ? ' quiet' : ''}" type="button" data-off="${esc(m.id)}" data-on="${o ? '' : '1'}" data-who="${esc(m.name)}">${o ? 'Make member again' : 'Make officer'}</button></li>`; }).join('')}</ul>`; };
    const front = (g, own) => { const ap = gu(gid, 'apply'), wp = warPic(g), j = champ();
      return `${own || g.helps ? '<div class="gpad" data-fill="asks" id="asks"></div>' : ''}<div class="strip" data-fill="strip"></div><div data-fill="recent"></div>`
        + (g.about || own ? `<section class="about"><h2 class="tall h2">${mask('Who', 'we are')}</h2><div data-rise><p>${g.about ? esc(g.about) : `Tell everyone what ${esc(g.name)} is about: press Edit my page, next to the tabs.`}</p></div></section>` : '')
        + `<section class="crew" hidden><div class="top"><h2 class="tall h2">${mask('Leader', 'and officers')}</h2>${own ? '<p>Put your own Madrigal hero on the Members tab to show up here, with the officers you pick.</p>' : ''}</div><div class="crewg" data-fill="crew"></div></section>`
        + `<section class="flood"><div class="shot" data-cut data-slash><img loading="lazy" sizes="(max-width: 767px) 100vw, 56vw" src="${wp.src}" srcset="${wp.set}" alt=""></div><div class="say"><h2 class="tall">${mask('Guild', 'war')}</h2><div class="fight" data-fill="fight" data-rise></div><p data-rise>${own ? 'Pick a guild and a day on the calendar. Once their leader confirms it, the war is announced right here.' : `Both guild leaders agree on the day first. Pick one on the calendar. Once the leader of ${esc(g.name)} confirms it, the war is announced right here.`}</p><a class="cta dark" href="${own ? 'war' : `war?vs=${gid}`}" data-rise>${own ? 'Schedule a guild war' : 'Schedule a war with this guild'}</a><div class="also" data-fill="also"></div></div></section>`
        + `<section class="join"><div><h2 class="tall h2">${mask('How to join')}</h2><ol><li data-rise><b>Sign in and fill in the form</b>With Discord or a username, then your character, your level, and a few words about you.</li><li data-rise="0.08"><b>The leader or an officer reads it</b>The leader of ${esc(g.name)} or one of their officers answers you.</li><li data-rise="0.16"><b>Get invited in game</b>Log in, accept the guild invite, and say hi.</li></ol><a class="cta" href="${ap}" data-rise>Apply to ${esc(g.name)}</a></div><img class="champ" data-j="${j}" src="img/c/${j}.webp" width="${CHAMPS[j]}" height="1100" loading="lazy" alt="${/^[AEIOU]/.test(jobs[j].name) ? 'An' : 'A'} ${jobs[j].name}"></section>`; };
    // the news pop-up under its war part: the newest post (or, without one, the calendar), and the Apply tab
    const more = (g, own) => { const x = wars();
      return (UI.popPost(gid)
        || `<div class="ask"><h3 class="tall">${own ? 'Schedule a guild war' : `Schedule a guild war with ${esc(g.name)}`}</h3><p>${own ? 'Pick a guild and a day on the calendar. Their leader confirms it with you.' : `Guild leaders: pick a day on the calendar. The leader of ${esc(g.name)} confirms it with you.`}</p><a class="cta bone" href="${own ? 'war' : `war?vs=${gid}`}">Open the calendar</a></div>`)
        + `<div class="bout"${x.w && !x.on ? ` data-at="${x.w.at}"` : ''}>${GV.pop(x.w, x.on, x.r)}</div>`
        + `<div class="hire"><h3 class="tall">Applications are open</h3><p>Players apply to ${esc(g.name)} right here, on its Apply tab.</p><a class="textlink" href="${gu(gid, 'apply')}">Apply to ${esc(g.name)}</a></div>`; };
    const warBg = (g) => { const c = hue(g.color); return `;--gw:${c[1] === '#fff' ? c[0] : `color-mix(in srgb, ${c[0]} 36%, #12071f)`}`; }; // the Guild war panel: the guild's colour, darker when it is a light one
    const put = (el, h) => { if (el._h !== h) { el._h = h; holdFocus(el, () => { el.innerHTML = h; }); } }; // only when it changed: a part that did not change is left alone

    // what stays put while you type (built once) and what follows every change (filled again)
    const VIEW = {
      '': {
        build: (g, own) => (isFront(g) ? front(g, own) : `<div class="gcols"><div class="abt"><p class="lead2">${esc(g.about || 'This guild has not written anything yet.')}</p><dl><div><dt>Leader</dt><dd>${esc(g.leader)}</dd></div><div><dt>${ME.isSite(g.discord) ? 'Username' : 'Discord'}</dt><dd>${esc(ME.plain(g.discord))}</dd></div></dl>${g.status !== 'approved' ? '' : own ? '<a class="cta" href="war">Schedule a guild war</a>' : `<a class="cta" href="war?vs=${gid}">Schedule a war with this guild</a>`}</div><div><h2 class="tall gh">Guild wars</h2><div data-fill="wars"></div></div></div>${own || g.helps ? '<div data-fill="asks" id="asks"></div>' : ''}`),
        wars: () => { const l = WAR.ahead().filter((w) => WAR.has(w, gid)); return l.length ? `<ul class="wl">${l.map((w) => `<li><a href="match?w=${w.id}"><b class="tall">${WAR.date(w.at, { month: 'short', day: 'numeric' })}</b><span>${esc(w.title)}<small>${WAR.date(w.at, { weekday: 'long' })}, ${WAR.clock(w.at)} Philippine time</small></span></a></li>`).join('')}</ul>` : '<p class="none">No guild war planned.</p>'; },
        asks: (g, own) => { const a = own ? WAR.waiting(gid) : [], s = own ? WAR.sent(gid) : [], due = own ? WAR.due(gid) : [], n = g.full === 'yes' ? g.people.length : 0; return (n ? `<h2 class="tall gh">New applications</h2><p class="lead2">${n === 1 ? 'One player wants' : `${n} players want`} to join ${esc(g.name)}.</p><a class="cta" href="${gu(gid, 'apply')}">Answer ${n === 1 ? 'it' : 'them'}</a>` : !own && g.full === 'yes' ? `<p class="said">You are an officer of ${esc(g.name)}. New applications show up on the <a class="textlink" href="${gu(gid, 'apply')}">Apply tab</a>.</p>` : '') + (due.length ? `<h2 class="tall gh">Report the result</h2><div class="reqs">${due.map((w) => warCard(w, `<a class="cta" href="match?w=${w.id}#result">Who won?</a>`)).join('')}</div>` : '') + (a.length ? `<h2 class="tall gh">Waiting for your answer</h2><div class="reqs">${a.map((w) => warCard(w, `<button class="cta" type="button" data-war-a="confirmed" data-id="${w.id}">Confirm</button><button class="cta quiet" type="button" data-war-a="declined" data-id="${w.id}">Decline</button>`)).join('')}</div>` : '') + (s.length ? `<h2 class="tall gh">You asked for</h2><div class="reqs">${s.map((w) => warCard(w, `<button class="cta quiet" type="button" data-war-a="cancelled" data-id="${w.id}">Cancel it</button>`)).join('')}</div>` : ''); },
        // the front page parts that follow every change (a guild with the full page)
        count: () => { const x = wars(), h = GV.hero(x.w, x.on, x.r); return x.w && !x.on ? `<div data-at="${x.w.at}">${h}</div>` : h; },
        strip: (g) => { const n = GUILD.team(gid).length, t = WAR.table().find((r) => r.g.id === gid) || { w: 0, d: 0, l: 0 }, k = (v, one, many) => `${v} ${v === 1 ? one : many}`;
          const rec = t.w + t.d + t.l ? [t.w ? k(t.w, 'win', 'wins') : '', t.l ? k(t.l, 'loss', 'losses') : '', t.d ? k(t.d, 'draw', 'draws') : ''].filter(Boolean).join(', ') : 'No result yet';
          return `<div><b>${esc(g.leader)}</b>guild leader</div><div><b>${esc(ME.plain(g.discord))}</b>the leader's ${ME.isSite(g.discord) ? 'username here' : 'Discord'}</div><div><b>${n ? k(n, 'member', 'members') : 'No Madrigal heroes yet'}</b>${n ? 'on the Members tab' : 'players add theirs on the Members tab'}</div><div><b>${rec}</b>guild war record</div>`; },
        crew: (g, own) => { const all = GUILD.team(gid), l = all.filter((m) => m.role), rest = all.length - l.length, to = gu(gid, 'members');
          return l.map((m, i) => mate(m, i, `${to}&amp;m=${m.id}`)).join('') + (own && !all.some((m) => m.role === 'leader') ? `<div class="rest"><p class="tall">Your Madrigal hero here</p><a class="cta" href="${to}">Put yourself on the list</a></div>` : '')
            + (l.length ? `<div class="rest">${rest ? `<p class="tall">And ${rest} more</p>` : ''}<a class="cta" href="${to}">See all members</a></div>` : ''); },
        recent: () => UI.recent(gid),   // its newest post, under the strip
        fight: () => { const x = wars(); return GV.front(x.w, x.on, x.r); },
        also: () => { const x = wars(); return GV.also(x.w, x.on, x.r); },

      },
      members: {
        // the same parts as CONQUER's Members page: your card, a class filter, the cards, and a pop-up card. js/pages.js fills them (roster)
        build: (g) => `<div class="groster" data-roster><div class="intro"><p>The people in ${esc(g.name)}. Filter by class, or tap anyone to see their Madrigal hero.</p><div class="waitnote" hidden><a class="cta" data-w="players" href="${gu(gid, 'apply')}" hidden>Players waiting for approval</a></div></div><section class="mine" aria-label="Your Madrigal hero" hidden></section><div class="filter" hidden><div class="set" role="group" aria-label="Filter by class"></div><input type="search" placeholder="Search a name" aria-label="Search members"></div><section class="roster" aria-live="polite"></section></div>`,
      },
      news: {
        // CONQUER's News and events page in the guild's own colour (part 4, 19 December 2026): the countdown to its next guild war (or its
        // newest result), its guild wars coming up, and its news: its leader and officers post it (UI.news, wired in wire())
        build: (g) => `<div class="gevents"><section class="news"><h2 class="tall h2">${mask('Guild news')}</h2>${g.helps ? UI.newsForm : ''}<div class="nlist"></div></section><section class="bigcount" data-fill="big"></section><section class="wk"><h2 class="tall h2">${mask('Coming up')}</h2><p class="tz" data-rise>All times are Philippine time.</p><ul class="rows" data-fill="rows"></ul></section></div>`,
        big: (g, own) => { const x = wars(); return x.w || x.r ? GV.big(x.w, x.on, x.r) : `<h2 class="tall">No war yet</h2><p class="say">${own ? 'Pick a guild and a day on the calendar.' : `Is your guild up for a war with ${esc(g.name)}?`}<br><a class="cta dark" href="${own ? 'war' : `war?vs=${gid}`}">Schedule a guild war</a></p>`; },
        rows: (g, own) => { const l = WAR.ahead().filter((w) => WAR.has(w, gid));
          return l.length ? l.map((w) => `<li class="row"><time datetime="${new Date(w.at).toISOString()}">${WAR.date(w.at, { weekday: 'long' })}, ${WAR.clock(w.at)}<small>${WAR.date(w.at, { month: 'long', day: 'numeric' })}</small></time><h3 class="tall">Guild war</h3><p>${esc(w.title)}</p><span class="tag"><a class="textlink" href="match?w=${w.id}">See who plays</a></span></li>`).join('')
            : `<li class="none">No guild war on the calendar for ${esc(g.name)} yet. Once two guild leaders agree on a day, it shows up here. <a class="textlink" href="${own ? 'war' : `war?vs=${gid}`}">${own ? 'Schedule a guild war' : 'Schedule a war with this guild'}</a></li>`; },
      },
      photos: {
        // the same wall as CONQUER's Gallery page (UI.wall, wired in wire()): its members, its leader and its officers add photos, only its
        // leader and the officers its leader named remove them
        build: (g) => `<div class="gwall"><div class="intro"><p>Photos from the members of ${esc(g.name)}: guild wars, boss fights and good times. Tap a photo to open it.</p><div class="share" hidden><input id="gp" class="vh" type="file" accept="image/*" multiple><label class="cta" for="gp">Add photos</label></div></div><p class="said gsaid" role="status" hidden></p><section class="wall" aria-label="Photos"></section><p class="wallnone" hidden></p></div>`,
      },
      apply: {
        // CONQUER's own Apply form, for this guild (part 4, 19 December 2026): js/pages.js runs it from the template in guild.html, with this
        // guild picked. Its leader and officers get the applications instead. A player who is in another guild on this site leaves it first
        build: (g, own) => { if (own || g.helps) return '<div data-fill="list"></div>';
          const c = ME.user() ? myRow() : null, at = c && c.team !== gid && c.status === 'accepted' && (c.team === 'conquer' || GUILD.list().some((x) => x.id === c.team)) ? GUILD.get(c.team) : null;
          if (at) return `<div class="gapply"><section class="apply gnot"><div class="dcfirst"><h2 class="tall">You are in ${esc(at.name)}</h2><p>A player is in one guild on this site. To join ${esc(g.name)}, ask the leader of ${esc(at.name)} to take you off their list first.</p></div></section></div>`;
          const t = $('#applyT'); return t ? `<div class="gapply">${t.innerHTML.replace(/<span data-gn(="")?>this guild<\/span>/g, esc(g.name))}</div>` : '<p class="none">Reload the page to apply.</p>'; },
        // the leader and the officers answer each application: accepted puts the player on the Members tab, declined takes it off
        list: (g, own) => `<p class="lead2">${own ? '' : `You are an officer of ${esc(g.name)}. `}Accept or decline each application. An accepted player goes onto the Members tab. They get a notification here either way.</p>` + (g.people.length ? `<div class="reqs">${g.people.map((p) => { const more = [p.guild ? `Guild now: ${esc(p.guild)}` : '', (p.play || []).length ? `Plays: ${esc(p.play.join(', '))}` : '', (p.want || []).length ? `Wants: ${esc(p.want.join(', '))}` : ''].filter(Boolean).join('. '); return `<article class="req"><div class="d"><b class="tall">${WAR.date(p.at, { month: 'short', day: 'numeric' })}</b></div><div class="g">${name(p.name)}<p>Level ${p.level} ${(jobs[p.job] || jobs.vagrant).name}, ${esc(ME.tag(p.discord))}</p>${more ? `<p>${more}</p>` : ''}${p.msg ? `<p class="nt">${esc(p.msg)}</p>` : ''}</div><div class="b"><button class="cta" type="button" data-take="1" data-id="${p.id}" data-who="${esc(p.name)}">Accept</button><button class="cta quiet" type="button" data-take="0" data-id="${p.id}" data-who="${esc(p.name)}">Decline</button></div></article>`; }).join('')}</div>` : '<p class="none">Nobody has applied yet. Applications from this tab and from the Apply page of this site land here.</p>'),
      },
    };

    let esig = '';
    const edWire = () => { const e4 = $('#e4', edb), e5 = $('#e5', edb), e6 = $('#e6', edb), e7 = $('#e7', edb);
      if (e6 && e7) { e6.addEventListener('input', () => { e7.value = e6.value.toUpperCase(); huePrev(); }); e7.addEventListener('input', huePrev); e7.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const s = $('[data-hsave]', edb); if (s) s.click(); } }); huePrev(); } if (!e4 || !e4.files.length) newLogo = null;   // keepTyped carried a picked logo over: it stays picked
      if (e4) chooser(e4, $('[data-err]', edb), 320, true, (file) => { newLogo = file; }, 'logo');
      if (e5) chooser(e5, $('[data-err2]', edb), 1400, false, async (file) => { if (!file) return; e5.disabled = true; say('Saving your banner...'); did(await GUILD.look(gid, { banner: file }), 'Banner changed.'); e5.disabled = false; e5.value = ''; }, 'banner'); };
    const edDraw = (g, own) => {
      if (!edb) return;
      if (!own) { if (edOpen()) popClose(ed); if (esig) { esig = ''; edb.innerHTML = ''; } return; }
      const s = JSON.stringify([g.name, g.leader, g.discord, g.about, g.full, g.status]);
      edb.style.cssText = tint(g);   // the pop-up sits outside the page body: the chosen banner's outline and the officers' bar need the guild's colour here too
      if (s !== esig) { esig = s; keepTyped(edb, () => { edb.innerHTML = mine(g); }); edWire(); }
      // a new colour or banner only moves the mark: building the pop-up again would drop a logo that was picked but not saved yet
      $$('[data-color]', edb).forEach((b) => { const on = b.dataset.color === g.color; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      { const b = $('[data-cust]', edb); if (b) { const on = isHex(g.color), c = hue(g.color); b.classList.toggle('on', on); b.setAttribute('aria-label', 'Custom colour' + (on ? ', in use' : '')); b.style.cssText = `--hc:${c[0]};--hi:${c[1]}`; } }
      $$('[data-banner]', edb).forEach((b) => { const on = b.dataset.banner === (g.banner || 'siege'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      $$('[data-efill]', edb).forEach((el) => put(el, offs(g)));
    };
    const draw = () => {
      const g = seen(), own = !!g && g.mine;
      if (!g) {
        const no = GUILD.get(gid); head.hidden = nav.hidden = true; sig = 'gone'; mark(null);
        edDraw(null, false);
        box.innerHTML = no && no.mine && no.status === 'declined' ? `<div class="locked"><div><h2 class="tall">Not approved</h2><p>CONQUER's leader did not approve ${esc(no.name)}. If a detail was wrong, you can add your guild again.</p><a class="cta" href="add-guild">Add your guild again</a></div></div>` : '<div class="locked"><div><h2 class="tall">No guild here</h2><p>This guild is not on the site, or it is still waiting for approval.</p><a class="cta" href="guilds">See all guilds</a></div></div>'; return;
      }
      // the address shows the guild's name (sirius?tab=news), also when the page was opened by its code (guild?g=...) or the guild was
      // renamed meanwhile (21 December 2026). Only for a guild on the site: one that waits for approval has no page of its own yet
      if (g.status === 'approved') {
        const more = Object.fromEntries([...new URLSearchParams(location.search)].filter(([k]) => k !== 'g' && k !== 'tab')), want = new URL(GUILD.url(g, tab, more), location.href);
        if (!/\/guild(\.html)?$/.test(want.pathname) && want.pathname + want.search !== location.pathname + location.search) history.replaceState(history.state, '', want.pathname + want.search + location.hash);
      }
      const c = myRow(), now = JSON.stringify([c ? [c.team, c.status, c.id].join() : '', own, !!g.helps, g.status, g.full, g.name, g.logo, g.color, g.banner, g.leader, g.discord, g.about, !!ME.user()]);
      if (now !== sig) {
        sig = now; head.hidden = nav.hidden = false; top(g); tabs(g, own); box.style.cssText = tint(g) + warBg(g); box.classList.toggle('gfront', isFront(g));
        keepTyped(box, () => { box.innerHTML = (g.status === 'waiting' ? `<p class="said">${own ? "CONQUER's leader is checking your guild. Until it is approved, only you can see this page." : 'This guild is waiting for your approval. <a class="textlink" href="leader">Answer it</a>'}</p>` : '') + (tab && g.full !== 'yes' ? locked(g, own) : VIEW[tab].build(g, own)); wire(); });   // (wired inside: a comment being typed on the News and events tab is put back)
        document.dispatchEvent(new Event('gbuilt'));
      }
      [...$$('[data-fill]', head), ...$$('[data-fill]', box)].forEach((el) => put(el, VIEW[tab][el.dataset.fill](g, own)));
      edDraw(g, own);
      if (pics) pics();
      if (posts) posts();
      if (tab === 'news' && g.full === 'yes') { const bc = $('.gevents .bigcount', box), x = wars(); if (bc) { if (x.w) bc.dataset.at = x.w.at; else delete bc.dataset.at; } if (x.w && !x.on) tick(); }
      if (isFront(g)) { // the parts that are not in the page body: the war in the opening picture, the news pop-up, who shows under Leader and officers
        const cr = $('.crew', box); if (cr) cr.hidden = !own && !GUILD.team(gid).some((m) => m.role);
        const nb = $('[data-news]', head); if (nb) nb.hidden = !hasNews(g);
        const x = wars(), nv = $('#news'), mo = $('[data-gmore]'); if (nv) nv.style.cssText = tint(g) + warBg(g); if (mo) put(mo, more(g, own));
        if (nv) { const c = ME.card(), mine = !!(g.mine || g.helps || (c && c.team === gid && c.status === 'accepted')), fought = [...WAR.confirmed(), ...WAR.past()].filter((w) => WAR.has(w, gid) && WAR.winner(w)).length;   // its welcome
          UI.hello($('[data-hello]', nv), { title: g.name, logo: crest(g), bg: scene(g.banner), mine, nums: [[GUILD.team(gid).length, 'member', 'members'], [fought, 'guild war fought', 'guild wars fought']] }); }
        const ch = $('.join .champ', box), j = champ(); if (ch && ch.dataset.j !== j) { ch.dataset.j = j; ch.src = `img/c/${j}.webp`; ch.width = CHAMPS[j]; ch.alt = `${/^[AEIOU]/.test(jobs[j].name) ? 'An' : 'A'} ${jobs[j].name}`; }
        if (!x.on) tick();
      }
      ScrollTrigger.refresh();
    };
    const wire = () => {
      const gw = $('.gwall', box);
      const nw = $('.gevents .news', box);
      posts = nw ? UI.news({ root: nw, team: gid,
        lead: () => `Everyone can read it. Members of ${(GUILD.get(gid) || {}).name || 'this guild'} get a notification.`,
        notes: () => { const g = GUILD.get(gid) || { name: '', at: 0 }, own = !!g.mine;
          return [{ at: g.at, t: own ? 'Schedule a guild war' : `Schedule a guild war with ${g.name}`, x: own ? 'Pick a guild and a day on the calendar. Once their leader confirms it, the war shows up here and on your Home tab for everyone to see.' : `Guild leaders can pick a day on the calendar. The leader of ${g.name} confirms it with you first, then the war goes up on this page for everyone to see.`, a: [own ? 'war' : `war?vs=${gid}`, 'Open the calendar'] },
            { at: g.at, t: 'Applications are open', x: `${g.name} takes new members of every class. Sign in, fill in the form, and its leader or one of their officers answers you. Still leveling? Apply anyway.`, a: [gu(gid, 'apply'), `Apply to ${g.name}`] }]; } }) : null;
      pics = gw ? UI.wall({ root: gw, pop: $('#light'), list: () => GUILD.photos(gid), can: () => GUILD.shares(gid), boss: () => !!(GUILD.get(gid) || {}).helps, add: (...a) => GALLERY.add(...a, gid), edit: GALLERY.edit, drop: GALLERY.drop, like: GALLERY.like, back: gw,
        none: (can) => { const g = GUILD.get(gid); return can ? 'No photos yet. Share the first one with <b>Add photos</b>.' : `No photos yet. The members of ${esc(g ? g.name : 'this guild')} will share them here.`; } }) : null;
    };
    const onSubmit = (e) => {
      e.preventDefault(); const k = e.target.dataset.form, v = (id) => $('#' + id).value.trim(), lv = (id) => Math.min(190, Math.max(1, Math.round(+v(id)) || 1)), clear = (...ids) => ids.forEach((id) => { const el = $('#' + id); if (el) el.value = ''; });
      if (!k) return;
      busy($('[type=submit]', e.target), async () => {
        if (k === 'edit') {   // a name the server would refuse is refused here first: the logo keeps one file name, so it would be changed even so
          if ([...v('e1')].length > 32) { did('In-game names can be up to 32 characters.'); return undefined; }
          if (did(await GUILD.save(gid, { leader: v('e1'), about: v('e3'), logo: newLogo }), 'Your page is saved.')) { newLogo = null; const e4 = $('#e4', edb); if (e4) e4.value = ''; }
        }

        return undefined;
      });
    };
    const onClick = (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if ('cust' in d) { hueToggle(b); return; }
      if (!('unlock' in d) && !d.color && !d.banner && !d.warA && !d.take && !d.off && !('hsave' in d)) return;
      busy(b, async () => {
        if ('unlock' in d) did(await GUILD.ask(gid), "Asked. CONQUER's leader sees it on the leader page.");
        if (d.take) did(await GUILD.take(gid, d.id, d.take === '1'), d.take === '1' ? `Accepted. ${d.who} is on the Members tab now, and gets a notification.` : `Declined. ${d.who}'s application is off the list. They get a notification.`);
        if (d.off) did(await GUILD.officer(gid, d.off, d.on === '1'), d.on === '1' ? `${d.who} is an officer now: they answer the applications, post news and remove posts and photos.` : `${d.who} is a member again.`);
        if (d.color) did(await GUILD.look(gid, { color: d.color }), 'Colour changed.');
        if ('hsave' in d) await hueSave();
        if (d.banner) did(await GUILD.look(gid, { banner: d.banner }), 'Banner changed.');
        if (d.warA) { const w = [...WAR.waiting(gid), ...WAR.sent(gid)].find((x) => x.id === d.id), t = w ? w.title : 'It'; did(await WAR.answer(d.id, d.warA), d.warA === 'confirmed' ? `Confirmed. ${t} is on ${w && WAR.has(w, 'conquer') ? 'the front page' : 'the Guild wars page'}.` : d.warA === 'declined' ? 'Declined. It was never announced.' : 'Cancelled.'); }
      });
    };
    [box, edb].forEach((el) => { if (el) { el.addEventListener('submit', onSubmit); el.addEventListener('click', onClick); } });
    nav.addEventListener('click', (e) => { if (e.target.closest('[data-gedit]') && ed) popOpen(ed); });
    // the opening picture of a front page: the light follows the mouse (as on CONQUER's), and Latest news opens the pop-up
    head.addEventListener('pointermove', (e) => { const d = $('.dim', head); if (!d) return; const r = head.getBoundingClientRect(); gsap.to(d, { '--mx': e.clientX - r.left + 'px', '--my': e.clientY - r.top + 'px', duration: 0.7, ease: 'power3.out', overwrite: true }); });
    head.addEventListener('click', (e) => { if (e.target.closest('[data-news]')) UI.bulletin($('#news')); });
    draw(); on(draw); if (location.hash === '#edit' && ed) STORE.synced().then(() => { const g = seen(); if (g && g.mine) popOpen(ed); });
    rise($$(box.classList.contains('gfront') ? '.gbody > .gpad > *' : '.gbody > *')); if (tab) lenis.scrollTo(0, { immediate: true });
    if ($('.gevents .row')) gsap.from('.gevents .row', { x: -70, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.07, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.gevents .rows', start: 'top 88%' } });
    { const g = seen(), key = 'conquer-news-' + gid; let was = false; try { was = sessionStorage.getItem(key); } catch { /* fine */ } // its news opens by itself once per visit, when there is news
      if (g && isFront(g) && hasNews(g) && !was && !STORE.justIn) UI.soon(() => { if (!UI.free() || !$('[data-news]:not([hidden])', head)) return; try { sessionStorage.setItem(key, '1'); } catch { /* fine */ } UI.bulletin($('#news')); }); }
  }

  /* ───────── one guild war: who plays ───────── */
  if (here === 'match') {
    const wid = q.get('w') || '', box = $('.match'); let sig = '', toResult = location.hash === '#result'; // came from a "Who won?" or "Change the result" button
    const side = (w, g) => {
      if (g.foe) return `<p class="none">${esc(g.name)} is not on this site, so their players are not listed here.</p>`;
      const l = WAR.players(w, g.id), h = l.filter((p) => p.hugot).length, own = ME.id() === g.id;
      return `<div class="cnt"><p><b class="tall">${l.length}</b> ${l.length === 1 ? 'player' : 'players'}</p><p class="hg"><span class="pips" aria-hidden="true">${[...Array(GUILD.HUGOT)].map((_, i) => `<i class="${i < h ? 'in' : ''}"></i>`).join('')}</span>Hugot ${h} of ${GUILD.HUGOT}</p></div>${l.length ? `<ul class="pl">${l.map((p) => `<li>${esc(p.name)}${p.hugot ? '<em>Hugot</em>' : ''}${own ? `<button type="button" data-out="${esc(p.name)}" aria-label="Take ${esc(p.name)} off the list">&times;</button>` : ''}</li>`).join('')}</ul>` : `<p class="none">${WAR.dayOf(w.at) < WAR.dayOf(Date.now()) ? 'Nobody was listed.' : 'Nobody on the list yet.'}</p>`}`;
    };
    const form = (g) => `<form class="f" novalidate><div><label class="q" for="pn">Add your players</label><input id="pn" type="text" autocomplete="off" placeholder="Kidlat, Amihan, Tala"><p class="hint">Several at once is fine, with a comma between names.</p></div><label class="tick"><input type="checkbox" id="ph"><i></i><span>They are hugot, from outside ${esc(g.name)}</span></label><button class="cta" type="submit">Add to the list</button><span class="err" role="alert"></span></form>`;
    const half = (g) => (g.foe ? `<span class="nm">${crest(g)}${name(g.name)}</span>` : `<a class="nm" href="${page(g)}">${crest(g)}${name(g.name)}</a>`); // a guild that is not on this site has no page to go to
    // once the war has started: who won (it counts when both leaders say the same) and each side's MVP; the two leaders get the form
    // Against a guild that is not on this site (w.B.foe), CONQUER's leader and officers report alone, can still change it, and name both MVPs.
    const after = (w) => {
      if (!WAR.started(w)) return '';
      const win = WAR.winner(w), foe = !!w.B.foe, mine = ME.can() && WAR.has(w, ME.id()) ? ME.id() : '', g = (id) => (w.A.id === id ? w.A : w.B), sa = WAR.said(w, w.A.id), sb = WAR.said(w, w.B.id), told = (x) => (x === 'draw' ? 'a draw' : `${g(x).name} won`);
      const head = win ? (win === 'draw' ? 'Draw' : `${g(win).name} won`) : 'Result';
      const line = foe ? (win ? `Reported by ${w.A.name}'s leader or an officer. ${w.B.name} is not on this site, so this result counts on the rankings as it is.` : `No result yet. ${w.A.name}'s leader or an officer reports it here, because ${w.B.name} is not on this site.`) : win ? 'Both guild leaders reported this result. It counts on the rankings.' : sa && sb ? `The two leaders reported different results. ${w.A.name} says ${told(sa)}, ${w.B.name} says ${told(sb)}. It counts once both say the same.` : sa || sb ? `${(sa ? w.A : w.B).name} says ${told(sa || sb)}. It counts once ${(sa ? w.B : w.A).name} says the same.` : 'No result yet. It counts on the leaderboard once both guild leaders report the same winner.';
      const mvps = [w.A, w.B].map((x) => `<div><dt>MVP of ${esc(x.name)}</dt><dd>${esc(WAR.mvpOf(w, x.id) || 'Not named yet')}</dd></div>`).join('');
      const form = !mine ? '' : `<form class="f" data-report novalidate>${win && !foe ? '' : `<fieldset class="duo"><legend class="q">Who won?</legend>${[[w.A.id, w.A.name], [w.B.id, w.B.name], ['draw', 'Draw']].map(([v, t]) => `<label class="tick"><input type="radio" name="won" value="${v}"${WAR.said(w, mine) === v ? ' checked' : ''}><i></i><span>${esc(t)}</span></label>`).join('')}</fieldset>`}<div><label class="q" for="mv">MVP of ${esc(g(mine).name)}</label><input id="mv" type="text" maxlength="64" autocomplete="off" list="mvl" value="${esc(WAR.mvpOf(w, mine))}"><datalist id="mvl">${WAR.players(w, mine).map((x) => `<option value="${esc(x.name)}"></option>`).join('')}</datalist><p class="hint">Type the name, or pick one from your player list.</p></div>${foe && mine === w.A.id ? `<div><label class="q" for="mv2">MVP of ${esc(w.B.name)}</label><input id="mv2" type="text" maxlength="64" autocomplete="off" value="${esc(WAR.mvpOf(w, w.B.id))}"><p class="hint">Type the name their leader gives you, or leave it empty.</p></div>` : ''}<button class="cta" type="submit">Save</button><span class="err" role="alert"></span></form>`;
      return `<div><h2 class="tall">${esc(head)}</h2><p class="lead2">${esc(line)}</p><dl class="brief">${mvps}</dl><a class="textlink" href="rankings">See the guild war rankings</a></div>${form}`;
    };
    const col = (g) => hue(g.color);
    // Share for everyone; Edit war and Delete war for CONQUER's leader and officers while the war has no result (21 December 2026,
    // Alfred: "can you build also an edit or delete guild war? coz some mistake can happen", "also a share button"). Edit opens the
    // pop-up below; Delete asks first, then takes the war down the way the leader page does (both guilds hear it is called off)
    const acts = (w) => `<div class="wacts"><button class="wact" type="button" data-wshare>${ICON.share}<span>Share</span></button>${ME.boss() && !WAR.winner(w) ? `<button class="wact" type="button" data-wedit aria-haspopup="dialog" aria-controls="wedit">${ICON.pen}<span>Edit war</span></button><button class="wact" type="button" data-wdel>${ICON.bin}<span>Delete war</span></button>` : ''}</div>`
      + (ME.boss() && !WAR.winner(w) ? '<div class="wsure" hidden><p>Delete this war? It goes off the site, and everyone in both guilds gets a notification that it is called off.</p><button class="cta small" type="button" data-wyes>Yes, delete it</button><button class="cta small quiet" type="button" data-wno>Cancel</button><span class="err" role="alert"></span></div>' : '');
    const ev = $('#wedit'), ef = ev && $('form', ev), eb = ef && { l: $('#we-l', ef).innerHTML, r: $('#we-r', ef).innerHTML };   // the choices as built, before a war's own odd length is added
    const span = (m) => { const h = Math.floor(m / 60), r = m % 60; return [h ? `${h} ${h === 1 ? 'hour' : 'hours'}` : '', r ? `${r} minutes` : ''].filter(Boolean).join(' '); };
    const fillEdit = (w) => {   // the pop-up, filled with the war as it is now
      const day = WAR.dayOf(w.at), mid = WAR.time(day, 0), cur = Math.round((w.at - mid) / 60000), sel = (id, base, v, label) => { const s = $(id, ef); s.innerHTML = base + (base.includes(`value="${v}"`) ? '' : `<option value="${v}">${esc(label)}</option>`); s.value = String(v); };   // (checked against the choices as built: opened again, the odd one comes back)
      $('[data-wtitle]', ef).textContent = w.title; $('.err', ef).textContent = '';
      const d = $('#we-d', ef); d.value = day; d.min = WAR.dayOf(Date.now()); d.max = WAR.dayOf(Date.now() + 400 * 864e5);
      $('#we-h', ef).innerHTML = [...Array(24)].map((_, h) => `<option value="${h * 60}">${WAR.hourText(h)}</option>`).join('') + (cur % 60 ? `<option value="cur">${WAR.clock(w.at)}</option>` : ''); $('#we-h', ef).value = cur % 60 ? 'cur' : String(cur);   // (a war put in by hand may start at 8:30)
      sel('#we-l', eb.l, w.mins || 60, span(w.mins || 60)); sel('#we-r', eb.r, w.regroup || 0, `${span(w.regroup)} before`);
      $('#we-p', ef).value = w.place || '';
      $('[data-wstar]', ef).innerHTML = [w.A, w.B].map((g) => `<label class="tick"><input type="radio" name="st" value="${esc(g.id)}"${w.star && w.star.id === g.id ? ' checked' : ''}><i></i><span>${esc(g.name)}</span></label>`).join('');
      $('[data-rules]', ef).innerHTML = WAR.RULES.map(([k, t]) => `<label class="tick"><input type="checkbox" name="rl" value="${k}"${(w.rules || []).includes(k) ? ' checked' : ''}><i></i><span>${t}</span></label>`).join('');
    };
    if (ef) ef.addEventListener('submit', (e) => {
      e.preventDefault(); const w = WAR.get(wid), er = $('.err', ef), say = (t, el) => { er.textContent = t; if (el) el.focus({ preventScroll: true }); }; er.textContent = '';
      if (!w) return say('That war is gone. Reload the page.');
      const day = $('#we-d', ef).value, hv = $('#we-h', ef).value, place = $('#we-p', ef).value.trim(), st = ($('[name=st]:checked', ef) || {}).value || '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return say('Pick the day.', $('#we-d', ef));
      if (!place) return say('Type where the war happens, for example Flaris, Channel 2.', $('#we-p', ef));
      if (!st) return say('Pick who respawns at the Lodestar.', $('[name=st]', ef));
      const keep = hv === 'cur' && day === WAR.dayOf(w.at), at = keep ? w.at : WAR.time(day, 0) + (hv === 'cur' ? Math.round((w.at - WAR.time(WAR.dayOf(w.at), 0)) / 60000) : +hv) * 60000;
      const d = { at, mins: +$('#we-l', ef).value, regroup: +$('#we-r', ef).value, place, spawn: st === w.a ? 'lodestar' : 'lodelight', rules: $$('[name=rl]:checked', ef).map((x) => x.value) };
      const ks = (l) => WAR.RULES.map(([k]) => k).filter((k) => (l || []).includes(k)).join();
      if (d.at === w.at && d.mins === (w.mins || 60) && d.regroup === (w.regroup || 0) && d.place === (w.place || '') && d.spawn === w.spawn && ks(d.rules) === ks(w.rules)) { popClose(ev); toast('Nothing changed.'); return; }   // nobody is told about a change that is not one
      busy($('[type=submit]', ef), async () => { const bad = await WAR.edit(wid, d); if (bad) { if (ev.classList.contains('on')) say(bad); else toast(bad, true); return; } if (ev.classList.contains('on')) popClose(ev); toast('War updated. Everyone in both guilds gets a notification.'); });
    });
    const draw = () => {
      const w = WAR.get(wid);
      if (!w && ev && ev.classList.contains('on')) popClose(ev);   // deleted meanwhile
      if (!w) { sig = 'gone'; box.innerHTML = '<div class="locked"><div><h2 class="tall">No war here</h2><p>It is over, it was taken down, or it was never confirmed.</p><a class="cta" href="events">See what is coming up</a></div></div>'; return; }
      const today = w.at <= Date.now(), now = [w.title, ME.id(), today, w.A.color, w.B.color, w.A.logo, w.B.logo, w.mins, w.regroup, w.place, w.spawn, (w.rules || []).join('+'), WAR.dayOf(w.at) === WAR.dayOf(Date.now()), w.at, WAR.winner(w)].join(), same = (w.A.color || 'violet') === (w.B.color || 'violet');
      if (now !== sig) {
        sig = now; document.title = `${w.title} | CONQUER`;
        keepTyped(box, () => { box.innerHTML = `<section class="versus" style="--a:${col(w.A)[0]};--ai:${col(w.A)[1]};--b:${same ? '#2c0f5e' : col(w.B)[0]};--bi:${same ? '#fff' : col(w.B)[1]}" data-at="${w.at}"><h1 class="vh">${esc(w.title)}</h1><i class="ha"></i><i class="hb"></i>${half(w.A)}<span class="tall vsx" aria-hidden="true">vs</span>${half(w.B)}</section>
          <section class="wh" data-at="${w.at}"><div><p class="lead2">${WAR.date(w.at)}</p>${acts(w)}</div><p class="cd">${today ? `<b class="tall">${WAR.dayOf(w.at) === WAR.dayOf(Date.now()) ? 'Today' : 'Played'}</b>` : '<b class="tall" role="timer" data-count="all">00:00:00:00</b>'}</p></section>
          <section class="after" id="result" data-after hidden></section>
          <section class="ann">${brief(w, '', 'h2')}</section>
          <section class="sides">${[w.A, w.B].map((g) => `<div class="side"><h2 class="tall">${esc(g.name)}</h2><div data-side="${g.id}"></div>${ME.id() === g.id ? form(g) : ''}</div>`).join('')}</section>
          <section class="mfoot"><p>Hugot means a player pulled in from outside the guild. Each side can bring ${GUILD.HUGOT} at most.</p><button class="cta" type="button" data-discord>Copy for Discord</button></section>`;
          const a2 = $('[data-after]', box), h2 = after(w); if (a2) { a2.dataset.h = h2; a2.innerHTML = h2; a2.hidden = !h2; } });   // the result part too, so what was typed there stays
        tick();
      }
      $$('[data-side]', box).forEach((el) => { const h = side(w, el.dataset.side === w.A.id ? w.A : w.B); if (el._h !== h) { el._h = h; holdFocus(el, () => { el.innerHTML = h; }); } });
      const aft = $('[data-after]', box), html = after(w); if (aft && !aft.dataset.busy && aft.dataset.h !== html) { aft.dataset.h = html; keepTyped(aft, () => { aft.innerHTML = html; }); aft.hidden = !html; } // not redrawn while a leader is typing, unless something changed
      if (toResult && aft && html) { toResult = false; setTimeout(() => lenis.scrollTo(aft, { offset: -110 }), 300); } // the result part opens only once the war is known: go there now
      ScrollTrigger.refresh();
    };
    box.addEventListener('submit', (e) => {
      if (!e.target.matches('[data-report]')) return; e.preventDefault(); e.stopImmediatePropagation(); const f = e.target, er = $('.err', f);
      busy($('[type=submit]', f), async () => { // the result first, then the MVP: each only when it changed. The block is drawn again once, after both answers
        const aft = f.closest('[data-after]'), w = WAR.get(wid), me = ME.id(), won = f.won ? f.won.value : '', mv = $('#mv', f).value.trim(), m2 = $('#mv2', f), mv2 = m2 ? m2.value.trim() : null; let bad = !w ? 'That war is gone. Reload the page.' : '';
        if (!bad && f.won && !won && !mv && !mv2) bad = 'Pick who won, or type your MVP.';
        aft.dataset.busy = '1';
        try {
          if (!bad && won && won !== WAR.said(w, me)) bad = await WAR.result(wid, won);
          if (!bad && mv !== WAR.mvpOf(w, me)) bad = await WAR.mvp(wid, mv);
          if (!bad && mv2 !== null && mv2 !== WAR.mvpOf(w, w.B.id)) bad = await WAR.mvp(wid, mv2, w.B.id); // the other side's MVP, against a guild that is not on this site
        } finally { delete aft.dataset.busy; draw(); }
        if (bad) { if (er.isConnected) er.textContent = bad; else toast(bad, true); } else toast('Saved.');
      });
    });
    box.addEventListener('submit', (e) => { e.preventDefault(); busy($('[type=submit]', e.target), async () => { const bad = await WAR.join(wid, ME.id(), $('#pn').value.split(/[,\n]/), $('#ph').checked), er = $('.sides .err'), pn = $('#pn'); if (er) er.textContent = bad; if (pn) { if (!bad) pn.value = ''; pn.focus({ preventScroll: true }); } }); });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.out !== undefined) busy(b, async () => { const bad = await WAR.leave(wid, ME.id(), b.dataset.out), er = $('.sides .err'); if (er) er.textContent = bad; });
      if ('wshare' in b.dataset) { const w = WAR.get(wid); shareUrl(b, w ? `${w.title}, ${WAR.date(w.at)}` : document.title, new URL(`match?w=${encodeURIComponent(wid)}`, document.baseURI).href); }
      if ('wedit' in b.dataset && ef) { const w = WAR.get(wid); if (w) { fillEdit(w); popOpen(ev); } }
      const ws = $('.wsure', box), wa = $('.wacts', box);
      if ('wdel' in b.dataset && ws) { ws.hidden = false; wa.hidden = true; $('[data-wyes]', ws).focus({ preventScroll: true }); }
      if ('wno' in b.dataset && ws) { ws.hidden = true; $('.err', ws).textContent = ''; wa.hidden = false; $('[data-wdel]', wa).focus({ preventScroll: true }); }
      if ('wyes' in b.dataset) busy(b, async () => { const bad = await WAR.answer(wid, 'declined'), er = $('.wsure .err', box); if (bad) { if (er) er.textContent = bad; else toast(bad, true); return; } toast('War deleted. Everyone in both guilds gets a notification that it is called off.'); });
      // the hidden character after @ stops a name like @everyone from pinging the whole Discord
      if ('discord' in b.dataset) { const w = WAR.get(wid); if (!w) return; const l = (g) => { if (g.foe) return `**${g.name}**`; const p = WAR.players(w, g.id); return `**${g.name}** (${p.length} ${p.length === 1 ? 'player' : 'players'}, ${p.filter((x) => x.hugot).length} hugot)\n${p.map((x) => x.name + (x.hugot ? ' (hugot)' : '')).join(', ') || 'List coming soon'}`; }; const G = '\u{1F94A}', N = '\u{1F6AB}', K = '\u{1F4AF}'; // the signs the guild leaders use in their own Discord announcements
        const top = [`${G}Friendly Guild War Alert${G}`, '', `**${w.title}**`, `ON ${WAR.date(w.at).toUpperCase()}`, '', `${K}${WAR.span(w).replace(' to ', ' - ')} (Philippine time)`, ...(WAR.regroup(w) || w.place ? [''] : []), ...(WAR.regroup(w) ? [`${K}Regroup ${WAR.regroup(w)}`] : []), ...(w.place ? [`Location: ${w.place}`] : []), ...(w.star ? ['', `${G}Lodestar: ${w.star.name}`, `${G}Lodelight: ${w.light.name}`] : []), ...(WAR.rules(w).length ? ['', `${N}RULES${N}`, ...WAR.rules(w).map((t) => `${K}- ${t}`)] : [])].join('\n');
        copy(b, `${top}\n\n${l(w.A)}\n\n${l(w.B)}`.replace(/@/g, '@\u200b')); }
    });
    draw(); on(draw);
    if ($('.versus')) { gsap.from('.ha', { xPercent: -100, duration: 0.9, ease: 'expo.out', delay: 0.35 }); gsap.from('.hb', { xPercent: 100, duration: 0.9, ease: 'expo.out', delay: 0.35 }); gsap.from('.vsx', { scale: 3, opacity: 0, duration: 0.5, ease: 'expo.in', delay: 0.55 }); gsap.from('.versus .nm', { y: 60, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.12, delay: 0.7 }); rise('.pl li'); }
  }
});
