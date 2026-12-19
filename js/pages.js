// What each page does. Runs after data.js, store.js, site.js and guilds.js; every block only acts on its own page.
STORE.ready.then(function () {
  const { classes, jobs, dungeons } = CONQUER;
  const byId = Object.fromEntries(classes.map((c) => [c.id, c]));
  const esc = WAR.esc, { busy } = UI;
  const an = (w) => (/^[AEIOU]/.test(w) ? 'an ' : 'a ') + w;
  const params = new URLSearchParams(location.search);

  const { fig, icon } = VIEWS; // the class art and the small class icons (js/views.js)
  const fitN = (m) => m.name.length + String(m.level).length + 1; // letters a card heading has to fit on one line: the styles make a long one smaller
  const fitNames = UI.fit; // and the exact fit, for names made of the widest letters or of another alphabet
  const face = (m, lazy = true) => (m.photo ? `<img class="own" src="${esc(m.photo)}" alt="Character picture of ${esc(m.name || 'this player')}"${lazy ? ' loading="lazy"' : ''}>` : fig(m.job, lazy)); // their own picture, or the class art
  const jobName = (m) => (jobs[m.job] || jobs.vagrant).name;
  const swap = (panel, id) => { // the new character cuts in over the old one
    const figs = $$('.fig', panel), old = figs[figs.length - 1]; if (old && old.dataset.id === id) return;
    $$('.fig', panel).slice(0, -1).forEach((n) => n.remove());
    panel.className = panel.className.replace(/\b(deep|violet|orchid)\b/g, '').trim() + ' ' + jobs[id].color;
    panel.insertAdjacentHTML('beforeend', fig(id, false)); const now = panel.lastElementChild; now.dataset.id = id;
    const plate = $('.plate', panel); if (plate) panel.append(plate);
    gsap.fromTo(now, { clipPath: 'polygon(0% 0%, 0% 0%, -40% 100%, -40% 100%)', x: -50 }, { clipPath: 'polygon(0% 0%, 140% 0%, 100% 100%, -40% 100%)', x: 0, duration: 0.55, ease: 'expo.out', clearProps: 'clipPath,x' });
    if (old) gsap.to(old, { opacity: 0, x: 60, duration: 0.25, ease: 'power2.in', onComplete: () => old.remove() });
  };

  const page = document.body.dataset.page;

  /* ───────── guild war announcement: front page, pop-up and events page ───────── */
  const { name, warCard, crest, todo } = UI;
  const link = (w) => `match?w=${w.id}`, n = (w, g) => WAR.players(w, g.id).length;
  // a war's result for the news: who won, and the MVP each side named (MVP: Midknightsnack for CONQUER, Esil for DEFIANT)
  const mvp = (w) => { const l = [w.A, w.B].filter((g) => WAR.mvpOf(w, g.id)).map((g) => `${esc(WAR.mvpOf(w, g.id))} for ${esc(g.name)}`); return l.length ? `MVP: ${l.join(', ')}` : ''; };
  const last = (r) => `Latest result: ${esc(r.title)}, ${esc(WAR.told(r))}.${mvp(r) ? ` ${mvp(r)}.` : ''}`;
  // w: the next war that is not over yet (on: it has started); r: the newest result, shown until a newer one replaces it. Once a war's result is in, it is news, not "on".
  const VIEW = {
    hero: (w, on, r) => (w ? `<span>${on ? 'Guild war today' : 'Next guild war in'}</span>${on ? '<b>It has started</b>' : '<b role="timer" data-count="all">00:00:00:00</b>'}<a class="vsl" href="${link(w)}">${esc(w.title)}</a><span>${WAR.when(w.at)}</span>`
      : r ? `<span>Latest guild war, ${WAR.date(r.at)}</span><b>${esc(WAR.told(r))}</b><a class="vsl" href="${link(r)}">${esc(r.title)}</a>${mvp(r) ? `<span>${mvp(r)}</span>` : ''}` : '<span>Guild war</span><b>No date yet</b><span>Is your guild up for it?</span>'),
    front: (w, on, r) => (w ? `<div class="vs">${name(w.A.name)}<i class="tall">vs</i>${name(w.B.name)}</div><p class="on">${WAR.date(w.at)}</p>${UI.brief(w)}<a class="whos" href="${link(w)}">${w.B.foe ? `${n(w, w.A)} from ${esc(w.A.name)} so far` : `${n(w, w.A)} against ${n(w, w.B)} so far`}. See who plays</a>`
      : r ? `<div class="vs">${name(r.A.name)}<i class="tall">vs</i>${name(r.B.name)}</div><p class="on">${esc(WAR.told(r))}, ${WAR.date(r.at)}</p><dl class="brief">${[r.A, r.B].map((g) => `<div><dt>MVP of ${esc(g.name)}</dt><dd>${esc(WAR.mvpOf(r, g.id) || 'Not named')}</dd></div>`).join('')}</dl><a class="whos" href="${link(r)}">See the war</a>` : '<p class="on">No guild war on the calendar right now.</p>'),
    also: (w, on, r) => { const l = WAR.others().slice(0, 3); return (w && r ? `<p class="alsot">Latest result</p><ul><li><a href="${link(r)}"><b>${esc(r.title)}</b>${esc(WAR.told(r))}${mvp(r) ? `. ${mvp(r)}` : ''}</a></li></ul>` : '') + (l.length ? `<p class="alsot">Also coming up</p><ul>${l.map((x) => `<li><a href="${link(x)}"><b>${esc(x.title)}</b>${WAR.date(x.at, { weekday: 'short', month: 'short', day: 'numeric' })}, ${WAR.clock(x.at)}</a></li>`).join('')}</ul>` : ''); },
    pop: (w, on, r) => (w ? `<img src="img/logo-l.webp" alt="CONQUER" width="625" height="640"><p class="up">${on ? 'Guild war today' : 'Upcoming guild war'}</p>${w.home ? '<i class="tall">vs</i>' : ''}<div class="foe">${name(w.home ? w.B.name : w.title)}</div><p class="on">${WAR.when(w.at)}</p>${r ? `<p class="on last">${last(r)}</p>` : ''}`
      : r ? `<img src="img/logo-l.webp" alt="CONQUER" width="625" height="640"><p class="up">Guild war result</p>${r.home ? '<i class="tall">vs</i>' : ''}<div class="foe">${name(r.home ? r.B.name : r.title)}</div><p class="on">${esc(WAR.told(r))}, ${WAR.date(r.at)}.${mvp(r) ? `<br>${mvp(r)}.` : ''}</p>`
      : '<img src="img/logo-l.webp" alt="CONQUER" width="625" height="640"><p class="up">No guild war yet</p><i class="tall">vs</i><div class="foe"><b class="tall" style="--n:10">Your guild</b></div><p class="on">Want to be the next one?</p>'),
    big: (w, on, r) => (w ? `<div class="units">${['days', 'hours', 'minutes', 'seconds'].map((u, i) => `<div><b data-count="${i}">00</b><span>${u}</span></div>`).join('')}</div><p class="say">${on ? 'The guild war is today:' : 'until the next guild war:'} ${esc(w.title)}, ${WAR.when(w.at)}.${r ? `<span class="last">${last(r)} <a class="textlink" href="${link(r)}">See the war</a></span>` : ''}</p>`
      : r ? `<div class="res"><h2 class="tall" style="--n:${Math.max(7, WAR.told(r).length)}">${esc(WAR.told(r))}</h2></div><p class="say">${esc(r.title)}, ${WAR.date(r.at)}.${mvp(r) ? `<br>${mvp(r)}.` : ''}<br><a class="cta dark" href="${link(r)}">See the war</a></p>`
      : '<h2 class="tall">No war yet</h2><p class="say">Is your guild up for it?<br><a class="cta dark" href="war">Schedule a guild war</a></p>'),
  };
  const paintWars = () => { const w = WAR.next(), on = w && w.at <= Date.now(), r = WAR.latest(); $$('[data-war]').forEach((el) => { el.innerHTML = VIEW[el.dataset.war](w, on, r); }); if (!on) tick(); };
  paintWars(); document.addEventListener('store', paintWars);

  /* ───────── home ───────── */
  if (page === 'home') {
    const sec = $('.crew'), crew = $('[data-crew]'), TINT = ['deep', 'orchid', 'violet'];
    const officers = () => { // our leader and officers, once they have their own card; the section waits until then
      const l = TEAM.officers(), all = TEAM.list().length, rest = all - l.length, was = sec.hidden; sec.hidden = !l.length;
      crew.innerHTML = l.map((m, i) => `<a class="mate${m.role === 'leader' && !i ? ' boss' : ''}" href="members?m=${m.id}"><div class="panel ${i ? TINT[i % 3] : 'violet'}">${face(m)}<span class="rank">${m.rank}</span></div><h3 class="tall" style="--n:${fitN(m)}">${esc(m.name)} <span>${m.level}</span></h3><p>${jobName(m)}</p></a>`).join('') + `<div class="rest">${rest ? `<p class="tall">And ${rest} more</p>` : ''}<a class="cta" href="members">See all members</a></div>`;
      fitNames();
      $('[data-total]').textContent = all ? `${all} ${all === 1 ? 'member' : 'members'}, every class welcome` : 'Every class welcome';
      if (was !== sec.hidden) ScrollTrigger.refresh();
    };
    officers(); document.addEventListener('store', officers);
    if (!sec.hidden) gsap.from('.crewg > *', { y: 90, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: crew, start: 'top 85%' } });

    // latest news: opens by itself once per visit, after the first sign of life (never on top of a page nobody touched yet)
    const news = $('#news'); let seen = false; try { seen = sessionStorage.getItem('conquer-news'); } catch { /* fine */ }
    const show = () => { popOpen(news); const box = $('.pop', news); box.tabIndex = -1; box.focus({ preventScroll: true }); gsap.from($$('.bout > *, .more > *', news), { y: 36, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.07, delay: 0.15, clearProps: 'transform,opacity' }); };
    $('[data-news]').addEventListener('click', show);
    if (!seen && !STORE.justIn) {
      const born = performance.now(), kinds = ['pointermove', 'wheel', 'touchend', 'keydown', 'scroll']; let due = false;
      const wake = () => {
        if (due) return; due = true; kinds.forEach((k) => window.removeEventListener(k, wake));
        setTimeout(() => { if ($('.veil.on') || $('.sheet.on') || !$('.gate.open') || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) return; try { sessionStorage.setItem('conquer-news', '1'); } catch { /* fine */ } show(); }, Math.max(500, 2600 - (performance.now() - born)));
      };
      kinds.forEach((k) => window.addEventListener(k, wake, { passive: true }));
    }
  }

  /* ───────── members: CONQUER's Members page, and the Members tab of every other guild's page (the same parts, since 19 December 2026) ───────── */
  // o: root (where the parts are), gid ('' for CONQUER), who() (the guild's name), list() (its member cards, ranked), me() (the visitor's own card in it),
  // helps() (its leader or an officer: answers applications, takes members off), lead() (its leader), waiting() / waitTo (applications waiting for them)
  const line = (j) => (jobs[j].tier === 3 ? jobs[j].from : j); // a Templar counts under Knight
  const TINT = ['deep', 'violet', 'orchid']; let unmount = null;
  const roster = (o) => {
    if (unmount) unmount(); const ac = new AbortController(), L = { signal: ac.signal }; unmount = () => ac.abort(); // a guild page builds its tab again when the guild changes: the old listeners go with it
    const R = o.root, bar = $('.filter', R), set = $('.filter .set', R), list = $('.roster', R), find = $('.filter input', R), pop = $('#mate'); if (!bar || !list || !pop) return;
    let cls = '', shown = [], drawn = '';
    const joinTo = (c) => (o.gid ? `apply?g=${o.gid}${c ? `&amp;class=${c.id}` : ''}` : c ? `apply?class=${c.id}` : 'apply'); // the Apply page, with this guild and that class picked
    set.innerHTML = '<button type="button" data-c="" class="on">Everyone</button>' + classes.map((c) => `<button type="button" data-c="${c.id}" title="${c.name} and ${c.nextName}">${icon(c.id)}${c.name}</button>`).join('');
    const draw = (still) => {
      const all = o.list(), q = find.value.trim().toLowerCase(); bar.hidden = !all.length;
      const got = shown = all.filter((m) => (!cls || line(m.job) === cls) && (!q || [m.name, jobName(m), m.rank].join(' ').toLowerCase().includes(q)));
      const html = !all.length ? (o.gid ? `<div class="none"><p>Nobody is on the list yet. Players show up here once the leader of ${esc(o.who())} or one of their officers accepts them.</p>${o.helps() ? '' : `<a class="cta" href="${joinTo()}">Apply to ${esc(o.who())}</a>`}</div>` : '<div class="none"><p>Nobody is on the list yet. Members show up here as soon as our leader accepts them.</p><a class="cta" href="apply">Apply to CONQUER</a></div>')
        : got.length ? got.map((m, i) => `<button type="button" class="mate" data-m="${m.id}" data-col="${TINT[i % 3]}"><div class="panel ${TINT[i % 3]}">${face(m)}<span class="rank">${m.rank}</span></div><h2 class="tall" style="--n:${fitN(m)}">${esc(m.name)} <span>${m.level}</span></h2><p>${jobName(m)}</p></button>`).join('') : '<p class="none">No member matches that. Clear the search or pick another class.</p>';
      if (still && html === drawn) return; drawn = html; list.innerHTML = html;
      fitNames();
      if (!still && got.length) gsap.fromTo($$('.mate', list), { y: 46, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'expo.out', stagger: 0.035, clearProps: 'transform,opacity' });
      ScrollTrigger.refresh();
    };
    set.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; cls = b.dataset.c; $$('button', set).forEach((x) => x.classList.toggle('on', x === b)); draw(); }, L);
    find.addEventListener('input', () => draw(), L);
    // another guild's leader and officers take a member off the list: officers only plain members, and nobody the leader
    const kick = (m) => !!o.gid && o.helps() && !m.mine && m.role !== 'leader' && (o.lead() || m.role !== 'officer');
    let open = null; // open: the card on show, drawn again when the server sends newer details (a member can change their name, level and class)
    const sigOf = (m) => [m.id, m.name, m.level, m.job, m.rank, m.photo, m.mine, kick(m)].join();
    const paint = (m, col) => {
      open = { id: m.id, col, sig: sigOf(m) };
      const c = byId[line(m.job)]; // a first-job player has no class page yet
      const acts = m.mine ? '<div class="acts"><button class="cta" type="button" data-mine>Change my picture</button><a class="cta bone" href="apply?details">Change my details</a></div>'
        : kick(m) ? `<div class="kick" data-acts><button class="cta bone" type="button" data-kick>Take ${esc(m.name)} off the list</button></div>`
        : o.gid && o.helps() ? '' : c ? `<a class="cta" href="${joinTo(c)}">Join as ${an(c.name)}</a>` : `<a class="cta" href="${joinTo()}">Apply to ${esc(o.who())}</a>`;
      $('.pop', pop).innerHTML = `<div class="panel ${col}">${face(m, false)}</div><div class="info"><button class="x" type="button" aria-label="Close">&times;</button><h2 class="tall" style="--n:${Math.max(7, m.name.length)}">${esc(m.name)}</h2><dl><div><dt>Rank</dt><dd>${m.rank}</dd></div><div><dt>Class</dt><dd>${jobName(m)}</dd></div><div><dt>Level</dt><dd>${m.level}</dd></div>${c ? `<div><dt>Role</dt><dd>${c.role}</dd></div><div><dt>Weapon</dt><dd>${c.weapon}</dd></div>` : ''}</dl>${acts}</div>`;
    };
    const card = (m, col) => { paint(m, col); popOpen(pop); };
    list.addEventListener('click', (e) => { const b = e.target.closest('.mate'), m = b && shown.find((x) => x.id === b.dataset.m); if (m) card(m, b.dataset.col); }, L);
    pop.addEventListener('click', (e) => {
      if (e.target.closest('[data-mine]')) { popClose(pop); lenis.scrollTo($('.mine', R), { offset: -100 }); return; }
      const m = open && o.list().find((x) => x.id === open.id), box = $('[data-acts]', pop); if (!m || !box) return;
      if (e.target.closest('[data-kick]')) { box.innerHTML = `<p class="sure">Take ${esc(m.name)} off the list of ${esc(o.who())}? Their card goes away. They can apply again later.</p><div class="acts"><button class="cta" type="button" data-sure>Yes, take them off</button><button class="cta quiet" type="button" data-back>Cancel</button></div><span class="err" role="alert"></span>`; $('[data-back]', box).focus({ preventScroll: true }); }
      if (e.target.closest('[data-back]')) { paint(m, open.col); const k = $('[data-kick]', pop); k && k.focus({ preventScroll: true }); }
      const sure = e.target.closest('[data-sure]');
      if (sure) busy(sure, async () => { const bad = await GUILD.take(o.gid, m.id, false); if (bad) { const er = $('.err', box); if (er) er.textContent = bad; return; } popClose(pop); UI.toast(`${m.name} is off the list. Tell them on Discord.`); });
    }, L);
    draw(); document.addEventListener('store', () => {
      draw(true); if (!open || !pop.classList.contains('on')) return; const m = o.list().find((x) => x.id === open.id);
      if (!m) { popClose(pop); return; } if (sigOf(m) === open.sig || $('.sure', pop)) return; // someone took them off; or wait while a leader is deciding
      const inside = pop.contains(document.activeElement); paint(m, open.col); if (inside) { const x = $('.x', pop); x && x.focus({ preventScroll: true }); } // the open card follows what the server says now
    }, L);
    // the leader and officers: the new players waiting for them (ours on the leader page, another guild's on its Apply tab)
    const wnote = $('.waitnote', R), wp = wnote && $('[data-w="players"]', wnote);
    const waiting = () => {
      if (!wnote || !wp) return; // a members page cached from before this version: leave it as it is
      const n = o.waiting();
      wnote.hidden = !n; wp.hidden = !n;
      if (n) wp.textContent = `${n} ${n === 1 ? 'player' : 'players'} waiting for approval`;
    };
    waiting(); document.addEventListener('store', waiting, L);
    if (params.get('m')) setTimeout(() => { const from = o.list().find((m) => m.id === params.get('m')); if (from && !ac.signal.aborted) card(from, 'violet'); }, 900); // came from the front page or "See my card": looked up as it opens, so it shows what the server said last

    /* your own card: choose a picture, drag and zoom it inside the card, save. Another guild's leader and officers first put themselves on the list */
    const mine = $('.mine', R), W = 720, HH = 864; let sig = '', cut = null;
    const self = () => { if (!o.gid || !o.helps() || o.me()) return false; const p = ME.player() || ME.card(); return !(p && p.status === 'accepted'); }; // not when they are in another guild: one player, one guild
    const own = () => {
      const p = o.me(), me = self(), now = p ? [p.id, p.status, p.photo, p.name].join() : me ? 'self:' + o.who() + o.lead() : ''; if (now === sig) return; sig = now; cut = null; mine.hidden = !p && !me;
      if (me) { mine.innerHTML = `<div class="mtxt"><h2 class="tall">Put yourself on the list</h2><p>${o.lead() ? `You lead ${esc(o.who())}` : `You are an officer of ${esc(o.who())}`}, so your card goes on the list straight away. Then you can put your own character picture on it.</p><form class="f line" data-self novalidate><div><label class="q" for="s1">Your in-game name</label><input id="s1" type="text" maxlength="32" autocomplete="off"></div><div><label class="q" for="s2">Class</label><select id="s2">${UI.jobList}</select></div><div><label class="q" for="s3">Level</label><input id="s3" type="number" min="1" max="190" value="100"></div><button class="cta" type="submit">Add my card</button></form><span class="err" role="alert"></span></div>`; ScrollTrigger.refresh(); return; }
      if (!p) return;
      mine.innerHTML = p.status !== 'accepted' ? `<div class="mtxt"><h2 class="tall">Thanks, ${esc(p.name)}</h2><p>Your application is waiting for an answer. Once you are accepted, you can put your own character picture here.</p></div>`
        : `<div class="frame panel violet" tabindex="-1">${face(p, false)}</div><div class="mtxt"><h2 class="tall">This is your card, ${esc(p.name)}</h2><p>Put your own character on it. A screenshot from the game works well.</p><label class="q" for="pic">${p.photo ? 'Choose another picture' : 'Choose a picture'}</label><input id="pic" type="file" accept="image/*"><span class="err" role="alert"></span><div class="adj" hidden><p class="hint">Drag the picture to move it.</p><label class="q" for="zoom">Zoom</label><input id="zoom" type="range" min="1" max="5" step="0.01" value="1"><div class="acts"><button class="cta" type="button" data-save>Save my picture</button><button class="cta quiet" type="button" data-cancel>Cancel</button></div></div>${p.photo ? '<button class="textlink" type="button" data-default>Use the class picture again</button>' : ''}<div class="mdet"><p>Levelled up, changed class or renamed in the game?</p><a class="cta bone" href="apply?details">Change my details</a></div></div>`;
      ScrollTrigger.refresh();
    };
    mine.addEventListener('submit', (e) => {
      if (!e.target.matches('[data-self]')) return; e.preventDefault(); const f = e.target, er = $('.err', mine), nm = $('#s1', f).value.trim();
      if (!nm) { er.textContent = 'Type your in-game name.'; $('#s1', f).focus(); return; }
      busy($('[type=submit]', f), async () => { const bad = await GUILD.apply(o.gid, { name: nm, job: $('#s2', f).value, level: Math.min(190, Math.max(1, Math.round(+$('#s3', f).value) || 1)) }); if (bad) { if (er.isConnected) er.textContent = bad; else UI.toast(bad, true); } else UI.toast('Your card is on the list.'); });
    }, L);
    const place = () => { // keeps the picture covering the whole card
      const box = $('.frame', mine), k = Math.max(W / cut.im.naturalWidth, HH / cut.im.naturalHeight) * cut.z; cut.w = cut.im.naturalWidth * k; cut.h = cut.im.naturalHeight * k;
      cut.x = Math.min(0, Math.max(W - cut.w, cut.x)); cut.y = Math.min(0, Math.max(HH - cut.h, cut.y)); const s = box.clientWidth / W;
      Object.assign(cut.im.style, { width: cut.w * s + 'px', height: cut.h * s + 'px', transform: `translate(${cut.x * s}px, ${cut.y * s}px)` }); $('#zoom', mine).style.setProperty('--f', ((cut.z - 1) / 4) * 100);
    };
    mine.addEventListener('change', (e) => {
      if (e.target.id !== 'pic' || !e.target.files[0]) return; const er = $('.err', mine), im = new Image(); er.textContent = '';
      im.onerror = () => { er.textContent = 'This browser cannot open that picture. Try a JPG or PNG.'; e.target.value = ''; };
      im.onload = () => { if (!im.naturalWidth) return im.onerror(); im.className = 'raw'; im.alt = ''; im.draggable = false; const box = $('.frame', mine); $$('.raw', box).forEach((x) => x.remove()); box.append(im); box.classList.add('live'); box.tabIndex = 0; cut = { im, z: 1, x: 0, y: 0 }; const k = Math.max(W / im.naturalWidth, HH / im.naturalHeight); cut.x = (W - im.naturalWidth * k) / 2; cut.y = (HH - im.naturalHeight * k) / 2; $('#zoom', mine).value = 1; $('.adj', mine).hidden = false; place(); ScrollTrigger.refresh(); };
      im.src = URL.createObjectURL(e.target.files[0]);
    }, L);
    mine.addEventListener('input', (e) => { if (e.target.id !== 'zoom' || !cut) return; const z = +e.target.value, r = z / cut.z; cut.x = W / 2 - (W / 2 - cut.x) * r; cut.y = HH / 2 - (HH / 2 - cut.y) * r; cut.z = z; place(); }, L); // zooms around the middle
    let grab = null; const step = () => W / $('.frame', mine).clientWidth;
    mine.addEventListener('pointerdown', (e) => { if (!cut || !e.target.closest('.frame')) return; e.preventDefault(); grab = { x: e.clientX, y: e.clientY }; }, L);
    window.addEventListener('pointermove', (e) => { if (!grab || !cut) return; cut.x += (e.clientX - grab.x) * step(); cut.y += (e.clientY - grab.y) * step(); grab = { x: e.clientX, y: e.clientY }; place(); }, L);
    ['pointerup', 'pointercancel'].forEach((k) => window.addEventListener(k, () => { grab = null; }, L));
    mine.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]; if (!d || !cut || !e.target.closest('.frame')) return; e.preventDefault(); cut.x += d[0]; cut.y += d[1]; place(); }, L);
    window.addEventListener('resize', () => cut && $('.frame', mine) && place(), L);
    mine.addEventListener('click', (e) => {
      const b = e.target.closest('button'), p = o.me(); if (!b || !p) return; const er = $('.err', mine), tell = (bad) => { if (bad && er && er.isConnected) er.textContent = bad; else if (bad) UI.toast(bad, true); };
      if ('cancel' in b.dataset) { sig = ''; own(); }
      if ('default' in b.dataset) busy(b, async () => tell(await TEAM.photo(p.id, '')));
      if ('save' in b.dataset && cut) busy(b, async () => { const c = document.createElement('canvas'); c.width = W; c.height = HH; const x = c.getContext('2d'); x.fillStyle = '#160a28'; x.fillRect(0, 0, W, HH); x.drawImage(cut.im, cut.x, cut.y, cut.w, cut.h); const file = await UI.pack(c, false); tell(file ? await TEAM.photo(p.id, file) : 'That picture could not be saved. Try another one.'); });
    }, L);
    own(); document.addEventListener('store', own, L);
  };
  if (page === 'members') roster({ root: document, gid: '', who: () => 'CONQUER', list: TEAM.list, me: ME.player, helps: ME.boss, lead: ME.lead, waiting: () => (ME.boss() ? TEAM.waiting().length : 0) });
  if (page === 'guild') { // the Members tab of another guild: mounted again each time js/guilds.js builds the tab again
    const gid = params.get('g') || '', G = () => GUILD.get(gid) || { name: 'this guild', people: [] };
    const mount = () => { const root = $('.gbody [data-roster]'); if (!root || root.dataset.on) return; root.dataset.on = '1';
      roster({ root, gid, who: () => G().name, list: () => GUILD.team(gid), me: () => { const c = ME.card(); return c && c.team === gid ? c : null; }, helps: () => !!(G().mine || G().helps), lead: () => !!G().mine, waiting: () => (G().people || []).length }); };
    mount(); document.addEventListener('gbuilt', mount);
  }

  /* ───────── the guild wars coming up: on News and events, and at the top of the Guild wars page ───────── */
  if (page === 'events' || page === 'rankings') {
    const D = { timeZone: 'Asia/Manila' };
    const rows = () => {
      const wars = WAR.ahead();
      $('.rows').innerHTML = wars.length ? wars.map((w) => {
        const d = new Date(w.at);
        return `<li class="row${w.home ? ' hot' : ''}"><time datetime="${d.toISOString()}">${d.toLocaleDateString('en-US', { ...D, weekday: 'long' })}, ${WAR.clock(w.at)}<small>${d.toLocaleDateString('en-US', { ...D, month: 'long', day: 'numeric' })}</small></time><h3 class="tall">Guild war</h3><p>${esc(w.title)}</p><span class="tag"><a class="textlink" href="${link(w)}">See who plays</a></span></li>`;
      }).join('') : '<li class="none">No guild war on the calendar yet. Once two guild leaders agree on a day, it shows up here. <a class="textlink" href="war">Schedule a guild war</a></li>';
    };
    rows(); document.addEventListener('store', rows);
    if ($('.row')) gsap.from('.row', { x: -70, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.07, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.rows', start: 'top 88%' } });
  }

  /* ───────── gallery ───────── */
  if (page === 'gallery') {
    // the photos come from the database: our accepted members and our staff add them, only our leader and officers remove them
    const wall = $('.wall'), none = $('.wallnone'), share = $('.share'), input = $('#gp'), said = $('.gsaid'), pop = $('#light'), img = $('img', pop), cap = $('.ctl span', pop), rm = $('.rm', pop);
    let list = [], i = 0, sig = '', first = true, tell = 0;
    const say = (t, bad, stay) => { clearTimeout(tell); said.hidden = !t; said.textContent = t; said.classList.toggle('bad', !!bad); if (t && !bad && !stay) tell = setTimeout(() => { said.hidden = true; }, 6000); };
    const sure = (on) => { $('[data-rm]', rm).hidden = on; $('[data-sure]', rm).hidden = !on; $('[data-keep]', rm).hidden = !on; };
    const show = (k) => {
      if (!list.length) return popClose(pop);
      i = (k + list.length) % list.length; const p = list[i];
      img.src = p.bigUrl; img.alt = `Photo shared by ${p.by || 'a member'}`; cap.textContent = `Shared by ${p.by || 'a member'}, ${i + 1} of ${list.length}`;
      rm.hidden = !ME.boss(); sure(false); img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
      return undefined;
    };
    const draw = () => {
      const can = ME.shares(), now = GALLERY.list(), s2 = JSON.stringify([now.map((p) => [p.id, p.by]), can, ME.boss()]);
      share.hidden = !can;
      if (s2 === sig) return; sig = s2;
      const open = pop.classList.contains('on') && list[i] ? list[i].id : null; list = now;
      wall.innerHTML = list.map((p, k) => `<button type="button" data-k="${k}" aria-label="Open the photo shared by ${esc(p.by || 'a member')}"><img src="${esc(p.smallUrl)}"${p.w && p.h ? ` width="${p.w}" height="${p.h}"` : ''} alt="Photo shared by ${esc(p.by || 'a member')}" loading="lazy"></button>`).join('');
      none.hidden = !!list.length; wall.classList.add('on');
      none.innerHTML = can ? 'No photos yet. Share the first one with <b>Add photos</b>.' : 'No photos yet. Our members will share them here.';
      if (open) { const k = list.findIndex((p) => p.id === open); if (k < 0) popClose(pop); else show(k); } // someone removed it, or the list moved
      if (first && list.length) { first = false; gsap.from($$('button', wall), { y: 60, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.04, delay: 0.3, clearProps: 'transform,opacity' }); }
      ScrollTrigger.refresh();
    };
    wall.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) { show(+b.dataset.k); popOpen(pop); } });
    $('[data-prev]', pop).addEventListener('click', () => show(i - 1)); $('[data-next]', pop).addEventListener('click', () => show(i + 1));
    window.addEventListener('keydown', (e) => { if (!pop.classList.contains('on')) return; if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
    $('[data-rm]', rm).addEventListener('click', () => { sure(true); $('[data-keep]', rm).focus(); });
    $('[data-keep]', rm).addEventListener('click', () => { sure(false); $('[data-rm]', rm).focus(); });
    $('[data-sure]', rm).addEventListener('click', (e) => busy(e.currentTarget, async () => {
      const p = list[i]; if (!p) return; const bad = await GALLERY.drop(p.id);
      if (bad) { sure(false); cap.textContent = bad; return; }
      say('Photo removed.'); if (pop.classList.contains('on') && list[i] && list[i].id === p.id) popClose(pop);
    }));
    // a picture from a phone or the game can be very big: each one is made smaller here first, a photo and a small copy for the wall
    const size = (file) => new Promise((ok) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { ok([im.naturalWidth, im.naturalHeight]); URL.revokeObjectURL(u); }; im.onerror = () => { ok([0, 0]); URL.revokeObjectURL(u); }; im.src = u; });
    input.addEventListener('change', async () => {
      const files = [...input.files]; if (!files.length) return; input.disabled = true; share.classList.add('wait');
      let bad = '', good = 0, at = 0;
      for (const f of files) {
        at++; say(files.length === 1 ? 'Saving your photo...' : `Saving photo ${at} of ${files.length}...`, false, true);
        let made; try { const [w, h] = await size(f), k = Math.min(1, 1600 / Math.max(w, h, 1)); made = [await UI.shrink(f, 1600, false), await UI.shrink(f, 640, false), Math.round(w * k), Math.round(h * k)]; } catch (e) { bad = e.message; continue; } // a file this browser can not open: the others still go
        let no; try { no = await GALLERY.add(...made); } catch (e) { no = e.message; }
        if (no) { bad = no; break; } // the site said no (full, too fast, no connection): it would say the same to the rest
        good++;
      }
      input.disabled = false; share.classList.remove('wait'); input.value = '';
      say(bad ? (good ? `${good} of ${files.length} saved. ${bad}` : bad) : good === 1 ? 'Photo added.' : `${good} photos added.`, !!bad);
      if (good) lenis.scrollTo(0, { duration: 0.6 });
    });
    draw(); document.addEventListener('store', draw);
  }

  /* ───────── guides: tools/build.js already wrote them into the page with js/views.js, so here they only move ───────── */
  if (page === 'guide-classes') {
    const st = $('.stats'); if (!st.childElementCount) st.innerHTML = VIEWS.classCards();
    $$('.stat').forEach((s) => gsap.from($$('.meters i', s), { scaleX: 0, transformOrigin: '0 50%', duration: 0.9, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: s, start: 'top 85%' } }));
  }
  if (page === 'guide-jobs') {
    const tr = $('.tree'); if (!tr.childElementCount) tr.innerHTML = VIEWS.tree();
    gsap.utils.toArray('.branch').forEach((b) => gsap.from($$('.node', b), { x: -60, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: b, start: 'top 90%' } }));
  }
  if (page === 'guide-dungeons') {
    const r = $('#lvl'), out = $('.lvl output'), found = $('.found');
    const draw = () => { const l = +r.value; out.textContent = l; r.style.setProperty('--f', ((l - 1) / 189) * 100); found.innerHTML = VIEWS.dungeonList(l); };
    r.addEventListener('input', draw);
    if (+r.value !== +r.defaultValue || !found.childElementCount) draw(); // the list for the starting level is in the page already; a browser can bring back another level on Back
  }

  /* ───────── apply ───────── */
  if (page === 'apply') {
    const sec = $('.apply'), gate = $('.dcfirst', sec), f = $('form', sec), done = $('.done', sec), range = $('#lv'), num = $('#lvn'), box = $('.jobs'), panel = $('.card .panel'), mnote = $('.mnote', f), sendb = $('[type=submit]', f);
    const state = { job: byId[params.get('class')] ? params.get('class') : 'knight', level: 60, play: [], want: [] }; let edit = false, mine = null, part = null, saved = false;
    // which guild: CONQUER, or another guild on this site whose full page is open. That guild's leader or one of their officers answers on Discord.
    // A CONQUER member, or someone whose CONQUER application is in, uses this form for CONQUER only (another guild's Apply tab still works for them).
    const gp = $('.gpick', f), gopts = gp && $('.gopts', gp), mh = $('#h-msg'), MH = mh ? mh.textContent : ''; let to = params.get('g') || 'conquer', sentG = null, optSig = '';
    const options = () => [GUILD.HOME, ...GUILD.list().filter((g) => g.full === 'yes' && !g.mine && !g.helps)];
    const card = () => { const c = ME.card(); return c && GUILD.list().some((g) => g.id === c.team) ? c : null; }; // their application or card in another guild on this site
    const own = () => ME.player() || card() || mine, home = (p) => !p || !p.team || p.team === 'conquer'; // whose it is: CONQUER's, or that guild's
    const teamOf = (p) => (home(p) ? GUILD.HOME : GUILD.get(p.team) || GUILD.HOME), member = (p) => !!p && p.status === 'accepted';
    const target = () => { const p = own(); if (member(p)) return teamOf(p); return gp && !gp.hidden ? options().find((g) => g.id === to) || null : teamOf(p); };
    const picker = () => {
      if (!gp) return; // an Apply page cached from before this version: CONQUER only
      const all = options(), p = own(); gp.hidden = all.length < 2 || member(p);
      const s = all.map((g) => [g.id, g.name, g.logo, g.color].join('|')).join() + '/' + to;
      if (s !== optSig) { optSig = s; gopts.innerHTML = all.map((g) => `<button type="button" data-to="${g.id}" class="${g.id === to ? 'on' : ''}" aria-pressed="${g.id === to}">${crest(g).replace(/ alt="[^"]*"/, ' alt=""')}<span>${esc(g.name)}</span></button>`).join(''); }
      const t = target(); if (mh) mh.textContent = !t || t.home ? MH : `Past guilds, friends already in ${t.name}, or why you picked it.`;
    };
    if (gp) gopts.addEventListener('click', (e) => { const b = e.target.closest('[data-to]'); if (!b) return; to = b.dataset.to; $('#e-gpick').textContent = ''; picker(); });
    const tierOf = (l) => (l >= 165 ? 3 : l >= 60 ? 2 : l >= 15 ? 1 : 0);
    const fit = (job, tier) => { // keep the same family when the level moves someone up or down a job
      while (jobs[job].tier > tier) job = jobs[job].from;
      while (jobs[job].tier < tier) job = jobs[job].next || (job === 'vagrant' ? (state.family || 'mercenary') : job);
      return job;
    };
    const show = () => {
      const t = tierOf(state.level), want = fit(state.keep || state.job, t); state.job = want;
      const opts = Object.keys(jobs).filter((j) => jobs[j].tier === t);
      if (box.dataset.t !== String(t)) { box.dataset.t = t; box.innerHTML = opts.map((j) => `<button type="button" data-j="${j}">${icon(j)}${jobs[j].name}</button>`).join(''); gsap.from($$('button', box), { y: 18, opacity: 0, duration: 0.4, ease: 'power3.out', stagger: 0.03, clearProps: 'all' }); }
      $$('button', box).forEach((b) => { b.classList.toggle('on', b.dataset.j === state.job); b.setAttribute('aria-pressed', b.dataset.j === state.job); });
      range.value = state.level; range.style.setProperty('--f', ((state.level - 1) / 189) * 100); if (document.activeElement !== num) num.value = state.level;
      { const nm = f.ign.value.trim() || 'Your name', pb = $('.plate b'); pb.textContent = nm; pb.style.setProperty('--n', Math.max(8, [...nm].length)); } // a long name gets smaller letters, so the whole name shows
      $('.plate span').textContent = `Level ${state.level} ${jobs[state.job].name}`;
      swap(panel, state.job);
    };
    const pick = (j) => { state.job = j; state.keep = j; let k = j; while (jobs[k].tier > 1) k = jobs[k].from; if (jobs[k].tier === 1) state.family = k; show(); };
    const level = (v) => { state.level = Math.min(190, Math.max(1, Math.round(+v) || 1)); show(); };
    const chips = () => $$('.chips').forEach((c) => $$('button', c).forEach((b) => { const on = state[c.dataset.k].includes(b.textContent); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
    const fill = (p) => { f.ign.value = p.name; f.msg.value = p.msg || ''; f.gnow.value = p.guild || ''; state.play = [...(p.play || [])]; state.want = [...(p.want || [])]; chips(); state.level = p.level; pick(jobs[p.job] ? p.job : 'vagrant'); }; // their own answers, back in the form
    const sum = (p, to = 'CONQUER') => [`Application to ${to}`, '', `Name: ${p.name}`, `Level: ${p.level}`, `Class: ${jobName(p)}`, `Discord: ${p.discord || ''}`, ...(p.guild ? [`Guild now: ${p.guild}`] : []), `Plays: ${(p.play || []).join(', ')}`, ...((p.want || []).length ? [`Wants to: ${p.want.join(', ')}`] : []), ...(p.msg ? [`Message: ${p.msg}`] : [])].join('\n');
    const role = () => { // which part this visitor gets: the sign-in notice, the form, "sent", or "you are in" (a member can open the form again to change their details)
      picker(); const u = ME.user(), p = own(), t = teamOf(p), member = !!p && p.status === 'accepted', now = !u ? gate : (p || sentG) && !edit ? done : f, key = [now === gate ? 0 : now === f ? 1 : 2, p ? [p.status, p.name, p.level, p.job, p.msg, p.guild, (p.play || []).join(), (p.want || []).join()] : '', ME.boss(), saved, sentG ? JSON.stringify(sentG) : '', t.id, t.name].join();
      [gate, f, done].forEach((el) => { el.hidden = el !== now; }); sec.classList.toggle('nodc', !u); if (u) f.dc.value = u.discord;
      mnote.hidden = !member; mnote.textContent = `You are already in ${t.name}. Saving updates your card straight away, with no new approval.`; sendb.textContent = member ? 'Save my details' : 'Send my application';
      const gq = $('.gnow', f); if (gq) gq.hidden = member; // a member is in that guild now: the question about another guild is only for applying
      if (key === part) return; part = key;
      if (now === done) done.innerHTML = sentG && !p ? `<h2 class="tall">Application sent</h2><p>It went to ${esc(sentG.g.name)}. Their leader or one of their officers reads it and messages you on Discord.</p><pre>${esc(sum(sentG.d, sentG.g.name))}</pre><div class="acts"><button class="cta bone" type="button" data-edit>Change my answers</button><a class="textlink" href="guild?g=${esc(sentG.g.id)}">See the page of ${esc(sentG.g.name)}</a></div>`
        : member && !home(p) ? `<h2 class="tall">You are in</h2>${saved ? '<p class="said">Saved. Your card shows your new details.</p>' : ''}<p>Welcome to ${esc(t.name)}, ${esc(p.name)}. Your card is on the Members tab of its page, and you can put your own character picture on it. Levelled up, changed class or renamed in the game? Change your details here, with no new approval. Moving to another guild? Ask the leader of ${esc(t.name)} to take you off their list first.</p><div class="acts"><a class="cta" href="guild?g=${esc(t.id)}&amp;tab=members&amp;m=${esc(p.id)}">See my card</a><button class="cta bone" type="button" data-edit>Change my details</button></div>`
        : p && !home(p) ? `<h2 class="tall">Application sent</h2><p>It went to ${esc(t.name)}. Their leader or one of their officers reads it and messages you on Discord. Sign in here again on any device to see where it stands.</p><pre>${esc(sum(p, t.name))}</pre><div class="acts"><button class="cta bone" type="button" data-edit>Change my answers</button><a class="textlink" href="guild?g=${esc(t.id)}">See the page of ${esc(t.name)}</a></div>`
        : member ? `<h2 class="tall">You are in</h2>${saved ? '<p class="said">Saved. Your card shows your new details.</p>' : ''}<p>Welcome to CONQUER, ${esc(p.name)}. Your card is on the Members page, and you can put your own character picture on it. Levelled up, changed class or renamed in the game? Change your details here, with no new approval.</p><div class="acts"><a class="cta" href="members?m=${p.id}">See my card</a><button class="cta bone" type="button" data-edit>Change my details</button></div>`
        : `<h2 class="tall">Application sent</h2><p>An officer reads it and messages you on Discord. Sign in here again on any device to see where it stands.</p><pre>${esc(sum(p))}</pre><div class="acts"><button class="cta bone" type="button" data-edit>Change my answers</button><a class="textlink" href="members">See the Members page</a></div>${ME.boss() ? '<p class="hint">You are CONQUER staff: accept yourself on <a class="textlink" href="leader">the leader page</a> to get your own card.</p>' : ''}`;
      lenis.resize(); ScrollTrigger.refresh();
    };
    range.addEventListener('input', () => level(range.value));
    num.addEventListener('input', () => num.value && level(num.value)); num.addEventListener('blur', () => { num.value = state.level; });
    box.addEventListener('click', (e) => { const b = e.target.closest('button'); b && pick(b.dataset.j); });
    f.ign.addEventListener('input', () => { if (f.ign.value.trim()) $('#e-ign').textContent = ''; show(); });
    $$('.chips').forEach((c) => c.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const a = state[c.dataset.k], i = a.indexOf(b.textContent); i < 0 ? a.push(b.textContent) : a.splice(i, 1); b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', i < 0); if (state.play.length) $('#e-play').textContent = ''; }));
    pick(state.job);
    const err = (id, msg) => { $('#e-' + id).textContent = msg; return !msg; };
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const nm = f.ign.value.trim();
      const ok = [err('ign', !nm ? 'Type your in-game name so we know who to invite.' : [...nm].length > 32 ? 'In-game names can be up to 32 characters.' : ''), err('play', state.play.length ? '' : 'Pick at least one time you usually play.')];
      if (ok.includes(false)) { const first = [f.ign, $('[data-k="play"] button')][ok.indexOf(false)]; first.focus({ preventScroll: true }); lenis.scrollTo(first, { offset: -180 }); return; }
      busy($('[type=submit]', f), async () => {
        const was = own(), member = !!was && was.status === 'accepted'; // a member changes their card; anyone else sends (or sends again) an application
        const t = target(); if (!t) { err('gpick', 'Pick the guild you are joining.'); lenis.scrollTo(gp, { offset: -180 }); return; }
        if (!t.home && !member) { // to another guild on this site: it waits on that guild's Apply tab. Sending again replaces the earlier one
          const d = { name: f.ign.value.trim(), level: state.level, job: state.job, play: [...state.play], want: [...state.want], msg: f.msg.value.trim(), guild: f.gnow.value.trim() }, bad = await GUILD.apply(t.id, d);
          if (bad) { const at = /guild/i.test(bad) ? 'gpick' : 'ign'; err(at, bad); lenis.scrollTo(at === 'gpick' ? gp : f.ign, { offset: -180 }); return; }
          sentG = { g: { id: t.id, name: t.name }, d: { ...d, discord: (ME.user() || {}).discord || '' } }; edit = false; role(); lenis.scrollTo('.apply', { offset: -110 });
          gsap.fromTo(done, { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: 'expo.out' }); return;
        }
        const d = { name: f.ign.value.trim(), level: state.level, job: state.job, play: [...state.play], want: [...state.want], msg: f.msg.value.trim(), ...(member ? {} : { guild: f.gnow.value.trim() }) }, bad = await (member ? TEAM.edit(d) : TEAM.apply(d));
        if (bad) { err('ign', bad); lenis.scrollTo(f.ign, { offset: -180 }); return; }
        mine = member ? { ...was, ...d } : { ...d, id: '', status: 'waiting', discord: (ME.user() || {}).discord || '' }; saved = member; edit = false; role(); lenis.scrollTo('.apply', { offset: -110 }); // really saved: the server said so
        gsap.fromTo(done, { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: 'expo.out' });
      });
    });
    done.addEventListener('click', (e) => { if (!e.target.closest('[data-edit]')) return; const p = own() || (sentG && sentG.d); if (p) fill(p); if (p && p.team && !member(p) && !params.get('g')) to = p.team; edit = true; saved = false; role(); lenis.scrollTo('.apply', { offset: -110 }); });
    if (params.has('details')) { const p = ME.player() || card(); if (p && p.status === 'accepted') { fill(p); edit = true; setTimeout(() => lenis.scrollTo(sec, { offset: -110 }), 900); } } // "Change my details" on a Members page
    role(); document.addEventListener('store', role);
    if (STORE.justIn && ME.user()) setTimeout(() => { lenis.scrollTo(sec, { offset: -110 }); if (!f.hidden) f.ign.focus({ preventScroll: true }); }, 1300); // back from Discord: straight to the form
  }

  /* ───────── schedule a guild war ───────── */
  if (page === 'war') {
    const f = $('.war form'), need = $('.war .need'), grid = $('.days'), done = $('.war .done'); let day = '', sent = false, needs = '';
    $('[data-rules]', f).innerHTML = WAR.RULES.map(([k, t]) => `<label class="tick"><input type="checkbox" name="rl" value="${k}" checked><i></i><span>${t}</span></label>`).join(''); // every rule starts ticked: a guild unticks what the two leaders did not agree on
    const me = () => ME.guild(), foes = () => [...(ME.boss() ? [] : [GUILD.HOME]), ...GUILD.list().filter((g) => g.id !== ME.id())];
    const to = () => f.to.value || 'conquer', foe = (w, id) => esc((w.A.id === id ? w.B : w.A).name);
    let want = params.get('vs'); // came from another guild's page
    const role = () => { // who may ask, and whom
      const g = me(), l = foes(), was = want || f.to.value, opts = l.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('');
      if (f.to.dataset.o !== opts) { f.to.dataset.o = opts; f.to.innerHTML = opts; }
      if (l.some((x) => x.id === was)) f.to.value = was; if (g) want = null;
      const free = ME.can() && l.length; f.hidden = sent || !free; need.hidden = sent || !!free; done.hidden = !sent;
      if (free) { $('[data-asking]').textContent = g.name; return; }
      const html = !g ? `<h2 class="tall">Add your guild first</h2><p>Only guilds on this site can schedule a war. CONQUER's leader checks each one, so both sides know the war is real.</p><a class="cta" href="add-guild">Add your guild</a>${ME.user() ? '' : '<p class="hint">Already added yours? <button class="textlink" type="button" data-signin>Sign in with Discord</button></p>'}` : g.home ? '<h2 class="tall">No guild to fight yet</h2><p>Once a guild is approved, you can pick a day with them here.</p><a class="cta" href="leader">See who is waiting</a>' : `<h2 class="tall">Almost there</h2><p>CONQUER's leader is checking ${esc(g.name)}. Once your guild is approved, you can pick a day here.</p><a class="cta" href="guild?g=${g.id}">See your guild page</a>`;
      if (html !== needs) { needs = html; need.innerHTML = html; }
    };
    const today = WAR.dayOf(Date.now()), first = today.slice(0, 7), LAST = 3; let step = 0; // this month and the next three
    const month = (k) => { const [y, m] = first.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + k, 1)); };
    const iso = (d) => d.toISOString().slice(0, 10), U = { timeZone: 'UTC' };
    const label = (d, o) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { ...U, ...o });
    const draw = (dir) => {
      const m = month(step), y = m.getUTCFullYear(), mo = m.getUTCMonth(), len = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
      const a = ME.id(), b = to(), map = (l) => Object.fromEntries(l.map((w) => [WAR.dayOf(w.at), w]));
      const taken = map(WAR.confirmed().filter((w) => WAR.has(w, a) || WAR.has(w, b))), asked = map([...WAR.sent(a), ...WAR.waiting(a)].filter((w) => WAR.has(w, b)));
      $('.mo h2').textContent = m.toLocaleDateString('en-US', { ...U, month: 'long', year: 'numeric' });
      grid.innerHTML = [...Array(len)].map((_, i) => {
        const d = iso(new Date(Date.UTC(y, mo, i + 1))), w = taken[d], q = asked[d], past = d <= today, full = label(d, { weekday: 'long', month: 'long', day: 'numeric' });
        return `<button type="button" data-d="${d}" style="${i ? '' : `grid-column:${m.getUTCDay() + 1}`}" class="${w ? 'taken' : q ? 'asked' : ''}${d === day ? ' on' : ''}" ${past || w ? 'disabled' : ''} aria-pressed="${d === day}" aria-label="${full}${w ? ', ' + esc(w.title) + ' confirmed' : q ? ', a request is waiting' : ''}"><b>${i + 1}</b>${w ? `<small>${WAR.has(w, a) ? 'You vs ' + foe(w, a) : 'vs ' + foe(w, b)}</small>` : q ? '<small>Waiting</small>' : ''}</button>`;
      }).join('');
      $('[data-step="-1"]').disabled = step === 0; $('[data-step="1"]').disabled = step === LAST;
      if (dir) gsap.from($$('button', grid), { x: 46 * dir, opacity: 0, duration: 0.45, ease: 'expo.out', stagger: 0.008, clearProps: 'transform,opacity' });
    };
    $$('[data-step]').forEach((b) => b.addEventListener('click', () => { const d = +b.dataset.step; step = Math.min(LAST, Math.max(0, step + d)); draw(d); }));
    const say = () => { $('.picked b').textContent = day ? label(day, { weekday: 'short', month: 'short', day: 'numeric' }) : 'Pick one'; $('.picked').classList.toggle('set', !!day); };
    grid.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      day = b.dataset.d; $$('button', grid).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); $('#e-day').textContent = ''; say();
      gsap.fromTo('.picked b', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'expo.out' });
      if (matchMedia('(max-width: 767px)').matches) lenis.scrollTo('.picked', { offset: -90 });
    });
    f.to.addEventListener('change', () => { day = ''; say(); draw(); });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!day) { $('#e-day').textContent = 'Pick a day on the calendar first.'; lenis.scrollTo('.cal', { offset: -150 }); return; }
      const place = f.pl.value.trim(), spawn = f.sp.value; $('#e-pl').textContent = place ? '' : 'Type where the war happens, for example Flaris, Channel 2.'; $('#e-sp').textContent = spawn ? '' : 'Pick where your guild respawns.';
      if (!place || !spawn) { lenis.scrollTo(place ? '#sp-q' : '#pl', { offset: -200 }); return; }
      busy($('[type=submit]', f), async () => {
        const g = GUILD.get(to()), mine = me(), w = { to: to(), note: f.gm.value.trim(), at: WAR.time(day, +f.hr.value), mins: +f.ln.value, regroup: +f.rg.value, place, spawn, rules: $$('[name=rl]:checked', f).map((x) => x.value) }, bad = !g || !mine ? 'Pick a guild to fight.' : await WAR.ask(w);
        $('#e-day').textContent = bad; if (bad) { lenis.scrollTo('.picked', { offset: -150 }); return; }
        const s = WAR.sent(mine.id).find((x) => x.at === w.at && WAR.has(x, g.id)); // as the server kept it
        const tail = [...(mine.home ? [] : [`Guild leader: ${mine.leader}`, `Discord: ${mine.discord}`]), ...(w.note ? [`Message: ${w.note}`] : [])];
        $('pre', done).textContent = ['Guild war request', '', `${mine.name} vs ${g.name}`, WAR.date(w.at), ...(s ? UI.facts(s).map(([k, v]) => `${k}: ${v}`) : []), ...(s && WAR.rules(s).length ? ['', 'Rules:', ...WAR.rules(s).map((t) => `- ${t}`)] : []), ...(tail.length ? ['', ...tail] : [])].join('\n');
        $('[data-them]', done).textContent = g.home ? "CONQUER's leader" : `The leader of ${g.name}`; const look = $('[data-look]', done); look.hidden = !!mine.home; look.href = mine.home ? 'war' : `guild?g=${mine.id}`;
        sent = true; day = ''; say(); role(); draw(); lenis.resize(); lenis.scrollTo('.war', { offset: -100 }); // really sent: the server said so
        gsap.fromTo(done, { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: 'expo.out' });
      });
    });
    $('[data-again]').addEventListener('click', () => { sent = false; f.gm.value = ''; role(); lenis.resize(); });
    role(); draw(); say(); document.addEventListener('store', () => { role(); draw(); });
    gsap.from($$('button', grid), { y: 40, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.014, delay: 0.5, clearProps: 'transform,opacity' });
  }

  /* ───────── the leader's page: only our leader and officers get in, by their Discord sign-in ───────── */
  if (page === 'leader') {
    const said = $('.said'), desk = $('.desk'), door = $('.lead .need'), NONE = { report: 'No guild war is waiting for its result.', team: 'No members yet. Accepted players show up here.', players: 'No applications waiting.', guilds: 'No new guilds waiting.', waiting: 'No guild war requests waiting.', full: 'Nobody is asking for the full page.', confirmed: 'No guild war is announced right now.', all: 'No other guilds yet.' }; let doors = '';
    const btn = (what, id, label, quiet, gid) => `<button class="cta${quiet ? ' quiet' : ''}" type="button" data-do="${what}" data-id="${id}"${gid ? ` data-g="${esc(gid)}"` : ''}>${label}</button>`;
    const gcard = (g, b) => `<article class="req"><div class="d">${crest(g)}</div><div class="g">${name(g.name)}<p>Leader ${esc(g.leader)}, Discord ${esc(g.discord)}</p>${g.about ? `<p class="nt">${esc(g.about)}</p>` : ''}<a class="textlink" href="guild?g=${g.id}">See the page</a></div><div class="b">${b}</div></article>`;
    const pcard = (p) => `<article class="req"><div class="d"><span class="mini panel ${(jobs[p.job] || jobs.vagrant).color}">${face(p)}</span></div><div class="g">${name(p.name)}<p>Level ${p.level} ${jobName(p)}, Discord ${esc(p.discord || '')}</p>${p.guild ? `<p>Guild now: ${esc(p.guild)}</p>` : ''}<p>Plays: ${esc((p.play || []).join(', '))}${(p.want || []).length ? `. Wants: ${esc(p.want.join(', '))}` : ''}</p>${p.msg ? `<p class="nt">${esc(p.msg)}</p>` : ''}</div><div class="b">${btn('accept', p.id, 'Accept')}${btn('turndown', p.id, 'Decline', 1)}</div></article>`;
    // a member, with the one button only our guild leader gets: officer or plain member
    const mcard = (p) => `<article class="req"><div class="d"><span class="mini panel ${(jobs[p.job] || jobs.vagrant).color}">${face(p)}</span></div><div class="g">${name(p.name)}<p>Level ${p.level} ${jobName(p)}, Discord ${esc(p.discord || '')}</p><p class="nt">${p.rank}${p.mine ? ' (you)' : ''}</p></div><div class="b">${!ME.lead() || p.mine || p.role === 'leader' ? '' : p.role === 'officer' ? btn('demote', p.id, 'Make member again', 1) : btn('promote', p.id, 'Make officer')}</div></article>`;
    const LIST = {
      players: () => TEAM.waiting().map(pcard),
      report: () => WAR.due('conquer').map((w) => warCard(w, `<a class="cta" href="${link(w)}#result">Who won?</a>`)),
      team: () => TEAM.list().map(mcard),
      guilds: () => GUILD.waiting().map((g) => gcard(g, btn('approve', g.id, 'Approve') + btn('refuse', g.id, 'Decline', 1))),
      waiting: () => WAR.waiting('conquer').map((w) => warCard(w, btn('confirmed', w.id, 'Confirm') + btn('declined', w.id, 'Decline', 1))),
      full: () => GUILD.asking().map((g) => gcard(g, btn('unlock', g.id, 'Unlock full page') + btn('lock', g.id, 'Not now', 1))),
      confirmed: () => WAR.confirmed().map((w) => warCard(w, `<a class="cta quiet" href="${link(w)}">Player lists</a>${btn('takedown', w.id, 'Take it down', 1)}`)),
      all: () => GUILD.list().map((g) => gcard(g, (g.full === 'yes' ? btn('lock', g.id, 'Lock full page', 1) : btn('unlock', g.id, 'Unlock full page', 1)) + btn('remove', g.id, 'Remove', 1))),
    };
    const tlist = $('[data-todo]'); let jumped = false;
    const jump = (el, quick) => lenis.scrollTo(el, { offset: -110, immediate: !!quick });
    const draw = () => {
      const ok = ME.boss(), u = ME.user(); desk.hidden = !ok; door.hidden = ok;
      if (!ok) {
        said.hidden = true;
        const html = u ? `<h2 class="tall">Leader only</h2><p>You are signed in as ${esc(u.discord)}. This page opens only for CONQUER's leader and officers.</p><a class="cta" href="./">Back to the front page</a>` : '<h2 class="tall">Leader only</h2><p>This page opens for CONQUER\'s leader and officers, once they sign in with Discord.</p><button class="cta" type="button" data-signin>Sign in with Discord</button>';
        if (html !== doors) { doors = html; door.innerHTML = html; }
      }
      $$('[data-list]').forEach((el) => { const html = (ok ? LIST[el.dataset.list]() : []).join('') || `<p class="none">${NONE[el.dataset.list]}</p>`; if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; } });
      // at the top: what waits, each a button to its part of the page
      const t = ok ? todo() : [], th = t.length ? t.map(([k, n, one, many]) => `<a class="cta small" href="#d-${k}">${n} ${n === 1 ? one : many}</a>`).join('') : '<p class="none">Nothing is waiting for you right now.</p>';
      if (tlist.dataset.h !== th) { tlist.dataset.h = th; tlist.innerHTML = th; }
      ScrollTrigger.refresh();
      // came from a button elsewhere (leader#d-players): the parts open only once we know who is looking, so go there now
      if (ok && !jumped) { jumped = true; const to = location.hash.startsWith('#d-') && document.getElementById(location.hash.slice(1)); if (to) setTimeout(() => jump(to), 250); }
    };
    $('.lead').addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#d-"]'), aim = a && document.getElementById(a.getAttribute('href').slice(1));
      if (aim) { e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); jump(aim); return; }
      const b = e.target.closest('[data-do]'); if (!b) return; const k = b.dataset.do, id = b.dataset.id;
      if (k === 'remove' && b.dataset.sure && Date.now() - b.dataset.sure < 800) return;
      if (k === 'remove' && !b.dataset.sure) { b.dataset.sure = Date.now(); b.textContent = 'Remove for good?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Remove'; } }, 4000); return; }
      const w = [...WAR.waiting('conquer'), ...WAR.confirmed()].find((x) => x.id === id), g = GUILD.get(id), pl = [...TEAM.waiting(), ...TEAM.list()].find((x) => x.id === id), who = esc(w ? w.title : pl ? pl.name : g ? g.name : '');
      busy(b, async () => {
        const bad = await { promote: () => TEAM.role(id, 'officer'), demote: () => TEAM.role(id, ''), accept: () => TEAM.answer(id, 'accepted'), turndown: () => TEAM.answer(id, 'declined'), approve: () => GUILD.answer(id, 'approved'), refuse: () => GUILD.answer(id, 'declined'), remove: () => GUILD.answer(id, 'removed'), unlock: () => GUILD.unlock(id, true), lock: () => GUILD.unlock(id, false), confirmed: () => WAR.answer(id, 'confirmed'), declined: () => WAR.answer(id, 'declined'), takedown: () => WAR.answer(id, 'declined') }[k]();
        const good = { promote: `${who} is an officer now: shown next to the leader on the front page, and able to answer the requests on this page.`, demote: `${who} is a member again.`, accept: `Accepted. ${who} is on the members page and can add a picture now. <a class="textlink" href="members">See all members</a>`, turndown: `Declined. ${who} is not on the site.`, approve: `Approved. ${who} is on the site and can schedule guild wars. <a class="textlink" href="guilds">See all guilds</a>`, refuse: `Declined. ${who} was never shown to anyone.`, remove: `Removed. ${who} and its guild wars are off the site.`, unlock: `Unlocked. ${who} has the full page now.`, lock: `${who} has the small page.`, confirmed: `Confirmed. ${who} is on the front page. <a class="textlink" href="./">See it</a>`, declined: `Declined. ${who} was never announced.`, takedown: `Taken down. ${who} is off the front page.` }[k];
        said.hidden = false; said.classList.toggle('bad', !!bad); said.innerHTML = bad ? esc(bad) : good;
        gsap.fromTo(said, { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: 'expo.out' }); lenis.scrollTo('.lead', { offset: -110 });
      });
    });
    draw(); document.addEventListener('store', draw);
  }

  /* ───────── guild war rankings: the leaderboard and the latest results ───────── */
  if (page === 'rankings') {
    const tb = $('[data-table]'), rs = $('[data-results]');
    // who may still report or change a result (the server checks the same): against a guild that is not on this site, CONQUER's leader and
    // officers, at any time; between two guilds on the site, each of the two leaders, until both said the same
    const fix = (w) => { const me = ME.id(); if (!ME.can() || !WAR.has(w, me) || (w.B.foe ? me !== w.A.id : !!WAR.winner(w))) return ''; return `<a class="cta" href="${link(w)}#result">${WAR.said(w, me) ? 'Change the result' : 'Report the result'}</a>`; };
    const same = (a, b) => a.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') === b.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    const link2 = (w) => { // our staff: a war against a guild that was not on the site yet can count for that guild's page now
      if (!w.B.foe || !ME.boss()) return ''; const l = GUILD.list(); if (!l.length) return ''; const m = l.find((g) => same(g.name, w.B.name));
      return `<div class="lnk" data-lnk="${w.id}"><p>${m ? `${esc(m.name)} is on the site now. Count this war for its page, so it shows on the leaderboard for both guilds.` : `Is ${esc(w.B.name)} on the site now? Pick its page to count this war for it, so it shows on the leaderboard for both guilds.`}</p><div class="lkr"><label class="q" for="lk-${w.id}">Guild</label><select id="lk-${w.id}">${m ? '' : '<option value="">Pick the guild</option>'}${[...(m ? [m] : []), ...l.filter((g) => g !== m)].map((g) => `<option value="${g.id}">${esc(g.name)}</option>`).join('')}</select><button class="cta small" type="button" data-lk>Count it for this guild</button></div><div class="sure" hidden></div><span class="err" role="alert"></span></div>`;
    };
    const res = (w) => {
      const win = WAR.winner(w), m = [w.A, w.B].filter((g) => WAR.mvpOf(w, g.id)).map((g) => `${esc(WAR.mvpOf(w, g.id))} (${esc(g.name)})`).join(', ');
      return `<article class="req"><div class="d"><b class="tall">${WAR.date(w.at, { month: 'short', day: 'numeric' })}</b><span>${WAR.date(w.at, { weekday: 'long' })}</span></div><div class="g">${name(w.title)}<p class="nt">${win ? (win === 'draw' ? 'Draw' : `${esc((w.A.id === win ? w.A : w.B).name)} won`) : w.B.foe ? `Waiting for ${esc(w.A.name)} to report the result` : 'Waiting for both leaders to report the result'}</p>${m ? `<p>MVP: ${m}</p>` : ''}${link2(w)}</div><div class="b">${fix(w)}<a class="cta quiet" href="${link(w)}">See the war</a></div></article>`;
    };
    const draw = () => {
      let n = 0; const rows = WAR.table().map((r) => { const played = r.w + r.d + r.l; return `<tr${played && !n ? ' class="ace"' : ''}><td class="tall">${played ? ++n : '-'}</td><th scope="row"><a href="${UI.page(r.g)}">${crest(r.g)}<span>${esc(r.g.name)}</span></a></th><td>${played}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td></tr>`; }).join('');
      const t = `<table class="lb"><thead><tr><th scope="col">Rank</th><th scope="col">Guild</th><th scope="col">Wars</th><th scope="col">Won</th><th scope="col">Draw</th><th scope="col">Lost</th></tr></thead><tbody>${rows}</tbody></table>`;
      if (tb.dataset.h !== t) { tb.dataset.h = t; tb.innerHTML = t; }
      const h = [...WAR.confirmed().filter(WAR.started), ...WAR.past()].map(res).join('') || '<p class="none">No guild war has been played yet. The first result shows up here.</p>';
      if (rs.dataset.h !== h) { rs.dataset.h = h; rs.innerHTML = h; }
      tb.parentNode.classList.add('on'); // the lines under the leaderboard show from now on (css/guilds.css keeps their room until then)
      ScrollTrigger.refresh();
    };
    draw(); document.addEventListener('store', draw);
    // count it: first a plain question with what happens, then the change
    rs.addEventListener('click', (e) => {
      const box = e.target.closest('[data-lnk]'); if (!box) return; const sel = $('select', box), er = $('.err', box), sure = $('.sure', box), w = WAR.get(box.dataset.lnk), g = GUILD.get(sel.value);
      if (e.target.closest('[data-lk]')) { er.textContent = ''; if (!g) { er.textContent = 'Pick the guild first.'; return; } const r = w ? WAR.told(w) : ''; sure.innerHTML = `<p>The war moves to the page of ${esc(g.name)}.${r ? ` The result (${esc(r.replace(w.B.name, g.name))}) and the MVPs come along, and it counts on the leaderboard for both guilds.` : ' Its result counts for both guilds once it is reported.'}</p><button class="cta small" type="button" data-yes>Yes, count it</button><button class="cta small quiet" type="button" data-no>Cancel</button>`; sure.hidden = false; $('.lkr', box).hidden = true; $('[data-yes]', sure).focus(); }
      if (e.target.closest('[data-no]')) { sure.hidden = true; $('.lkr', box).hidden = false; $('[data-lk]', box).focus(); }
      if (e.target.closest('[data-yes]')) busy(e.target.closest('[data-yes]'), async () => { const bad = await WAR.link(box.dataset.lnk, sel.value); if (bad) { if (er.isConnected) er.textContent = bad; else UI.toast(bad, true); } else UI.toast(`Counted. The war is on the page of ${g ? g.name : 'that guild'} now, and on the leaderboard for both guilds.`); });
    });
  }

  begin();
  if (location.hash) setTimeout(() => { let t = null; try { t = document.querySelector(location.hash); } catch { /* not a place on this page */ } t && lenis.scrollTo(t, { offset: -70 }); }, 700);
});
