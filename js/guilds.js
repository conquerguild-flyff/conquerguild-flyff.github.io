// The community part: guild pages, player lists, the chat, and the preview's "you are" box.
// Runs after store.js and site.js, before pages.js. Every block only acts on its own page.
window.UI = (() => {
  const esc = WAR.esc, { jobs } = CONQUER;
  const COLORS = { violet: ['#8427f0', '#fff', 'Violet'], crimson: ['#cf1f3f', '#fff', 'Crimson'], ember: ['#f0702a', '#0a0414', 'Ember'], gold: ['#e5ad1b', '#0a0414', 'Gold'], jade: ['#1fae6e', '#0a0414', 'Jade'], teal: ['#1ba7b8', '#0a0414', 'Teal'], blue: ['#2b63ee', '#fff', 'Blue'], pink: ['#f05aa8', '#0a0414', 'Pink'] };
  const SCENES = { siege: ['Charge', 800, 1500], dragon: ['Meteonyker', 700, 1500], tower: ['Phoenix', 600, 1400], darkon: ['Darkon', 700, 1600], ankou: ['Ankou', 600, 1400], lykanos: ['Lykanos', 600, 1024] };
  const tint = (g) => { const c = COLORS[g.color] || COLORS.violet; return `--gc:${c[0]};--gi:${c[1]}`; };
  const initials = (t) => { const w = t.replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).filter(Boolean); return ((w.length > 1 ? [...w[0]][0] + [...w[1]][0] : [...(w[0] || t)].slice(0, 2).join('')) || '?').toUpperCase(); };
  const crest = (g) => (g.logo ? `<img class="cr" src="${esc(g.logo)}" alt="${esc(g.name)} logo">` : `<span class="cr sh" style="${tint(g)}" aria-hidden="true"><b class="tall">${esc(initials(g.name || '?'))}</b></span>`);
  const name = (t, tag = 'b') => `<${tag} class="tall" style="--n:${Math.max(7, t.length)}">${esc(t)}</${tag}>`;
  const page = (g) => (g.home ? 'index.html' : `guild.html?g=${g.id}`);
  const lock = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 11V7.5a4 4 0 0 1 8 0V11" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M4 10.5h16V22H4zM12 14a1.7 1.7 0 0 0-.9 3.1V19h1.8v-1.9A1.7 1.7 0 0 0 12 14z" fill="currentColor" fill-rule="evenodd"/></svg>';
  const scene = (b) => (b && !SCENES[b] ? { src: b } : { src: `img/${b || 'siege'}-${SCENES[b || 'siege'][2]}.webp`, set: `img/${b || 'siege'}-${SCENES[b || 'siege'][1]}.webp ${SCENES[b || 'siege'][1]}w, img/${b || 'siege'}-${SCENES[b || 'siege'][2]}.webp ${SCENES[b || 'siege'][2]}w` });
  // makes a chosen picture small enough to keep, whatever the camera gave us
  const shrink = (file, max, clear) => new Promise((ok, no) => {
    const u = URL.createObjectURL(file), im = new Image(); const end = (f, v) => { URL.revokeObjectURL(u); f(v); };
    im.onerror = () => end(no, new Error('This browser cannot open that picture. Try a JPG or PNG.'));
    im.onload = () => {
      if (!im.naturalWidth) return im.onerror();
      const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); end(ok, clear ? c.toDataURL('image/webp', 0.86) : c.toDataURL('image/jpeg', 0.78));
    };
    im.src = u;
  });
  const jobList = ['First job', 'Second job', 'Third job'].map((l, i) => `<optgroup label="${l}">${Object.keys(jobs).filter((j) => jobs[j].tier === i + 1).map((j) => `<option value="${j}">${jobs[j].name}</option>`).join('')}</optgroup>`).join('');
  // one guild war request or announced war, for whoever may answer it
  const warCard = (w, btns) => `<article class="req"><div class="d"><b class="tall">${WAR.date(w.at, { month: 'short', day: 'numeric' })}</b><span>${WAR.date(w.at, { weekday: 'long' })}, ${WAR.clock(w.at)}</span></div><div class="g">${name(w.title)}<p>${w.example ? 'An example, so you can see how it looks.' : w.status === 'waiting' ? `Asked by ${esc(GUILD.get(w.a).name)}${GUILD.get(w.a).discord ? `. Leader ${esc(GUILD.get(w.a).leader)}, Discord ${esc(GUILD.get(w.a).discord)}` : ''}` : `${WAR.players(w, w.A.id).length} against ${WAR.players(w, w.B.id).length} players on the lists`}</p>${w.note ? `<p class="nt">${esc(w.note)}</p>` : ''}</div><div class="b">${btns}</div></article>`;
  const NOT = 'This is the preview site, so it was saved on this device only.';
  return { COLORS, SCENES, tint, crest, name, page, lock, scene, shrink, jobList, warCard, esc, NOT };
})();

(function () {
  const { COLORS, SCENES, tint, crest, name, page, lock, scene, shrink, jobList, warCard, esc } = UI, { jobs } = CONQUER;
  const here = document.body.dataset.page, q = new URLSearchParams(location.search);
  /* sign in with Discord first (apply, add your guild). Preview: the button only opens the form. The real site sends you to Discord and comes back knowing who you are */
  const signedIn = (set) => { let on = false; try { if (set) sessionStorage.setItem('conquer-dc', '1'); on = sessionStorage.getItem('conquer-dc') === '1'; } catch { on = !!set; } return on || ME.id() !== 'visitor'; };
  UI.dcGate = (sec, form, first) => {
    const box = sec.querySelector('.dcfirst'), open = (move) => { box.hidden = true; form.hidden = false; sec.classList.remove('nodc'); lenis.resize(); ScrollTrigger.refresh(); if (!move) return; lenis.scrollTo(sec, { offset: -110 }); gsap.fromTo(form, { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: 'expo.out', clearProps: 'all' }); first.focus({ preventScroll: true }); };
    if (signedIn()) open(false); box.querySelector('[data-signin]').addEventListener('click', () => { signedIn(true); open(true); });
  };
  const on = (fn) => document.addEventListener('store', fn);
  const clock = (at) => new Date(at).toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit' });
  const rise = (els) => gsap.from(els, { y: 40, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05, delay: 0.4, clearProps: 'transform,opacity' });
  const copy = async (b, text) => { const was = b.textContent; try { await navigator.clipboard.writeText(text); } catch { const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } b.textContent = 'Copied'; setTimeout(() => { b.textContent = was; }, 2000); };

  /* ───────── preview only: try the site as someone else. The real site uses your Discord sign-in ───────── */
  document.body.insertAdjacentHTML('beforeend', '<label class="as"><span>Preview: you are</span><select aria-label="Preview the site as"></select></label>');
  const as = $('.as select');
  const who = () => { as.innerHTML = `<option value="visitor">a visitor</option><option value="conquer">CONQUER's leader</option>${ME.choices().map((g) => `<option value="${g.id}">${esc(g.name)}'s leader</option>`).join('')}${ME.players().map((p) => `<option value="${p.id}">${esc(p.name)}, ${p.status === 'accepted' ? 'our member' : 'applied'}</option>`).join('')}`; as.value = ME.id(); };
  as.addEventListener('change', () => ME.set(as.value)); who(); on(who);

  /* ───────── chat, on every page ───────── */
  document.body.insertAdjacentHTML('beforeend', `<button class="chatb" type="button" aria-expanded="false" aria-controls="chat">Guild chat</button>
    <section class="chat" id="chat" aria-label="Guild chat" data-lenis-prevent hidden><header><h2 class="tall">Guild chat</h2><button class="x" type="button" aria-label="Close chat">&times;</button></header><ol aria-live="polite"></ol><form novalidate><label class="vh" for="cm">Message</label><input id="cm" type="text" maxlength="200" autocomplete="off"><button class="cta small" type="submit">Send</button></form><p class="why"></p></section>`);
  const chat = $('#chat'), cb = $('.chatb'), list = $('ol', chat), cf = $('form', chat), cm = $('#cm'), why = $('.why', chat); let last = null;
  const keep = (v) => { try { v === undefined ? (v = sessionStorage.getItem('conquer-chat')) : sessionStorage.setItem('conquer-chat', v); } catch { /* fine */ } return v === '1'; };
  const chatter = () => {
    const all = CHAT.list(), boss = ME.boss(), me = ME.guild(), can = ME.can(), today = WAR.dayOf(Date.now());
    list.innerHTML = all.length ? all.map((m) => `<li>${m.guild ? crest(m.guild) : ''}<div><p class="by">${esc(m.by)}${m.example ? ' (example)' : ''} <time>${WAR.dayOf(m.at) === today ? '' : WAR.date(m.at, { month: 'short', day: 'numeric' }) + ', '}${clock(m.at)}</time></p><p>${esc(m.text)}</p></div>${boss && !m.example ? `<button type="button" data-del="${m.id}" aria-label="Delete this message">&times;</button>` : ''}</li>`).join('') : '<li class="none">No messages yet.</li>';
    cf.hidden = !can; cm.placeholder = can ? `Write as ${me.home ? 'CONQUER' : me.name}` : '';
    why.innerHTML = can ? 'Preview: your messages stay on this device for now.' : me ? "You can write here once CONQUER's leader approves your guild." : 'Everyone can read. To write, <a class="textlink" href="add-guild.html">add your guild</a> first.';
    const end = all.length ? all[all.length - 1].id : ''; if (end !== last) { last = end; list.scrollTop = list.scrollHeight; }
  };
  const toggle = (v, quiet) => { chat.hidden = !v; cb.setAttribute('aria-expanded', v); cb.classList.toggle('off', v); keep(v ? '1' : '0'); if (!v) return quiet || cb.focus({ preventScroll: true }); list.scrollTop = list.scrollHeight; if (!quiet) { gsap.fromTo(chat, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'expo.out', clearProps: 'transform,opacity' }); (cf.hidden ? $('.x', chat) : cm).focus({ preventScroll: true }); } };
  cb.addEventListener('click', () => toggle(true)); $('.x', chat).addEventListener('click', () => toggle(false));
  chat.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
  list.addEventListener('click', (e) => { const b = e.target.closest('[data-del]'); if (b) CHAT.drop(b.dataset.del); });
  cf.addEventListener('submit', (e) => { e.preventDefault(); const bad = CHAT.say(cm.value); if (bad) { why.textContent = bad; return; } cm.value = ''; });
  chatter(); on(chatter); if (keep() && innerWidth > 767) toggle(true, true);

  /* ───────── shared: pictures chosen by the visitor ───────── */
  const chooser = (input, err, max, clear, done) => input.addEventListener('change', async () => { const f = input.files[0]; if (!f) return; err.textContent = ''; try { done(await shrink(f, max, clear)); } catch (e) { err.textContent = e.message; input.value = ''; } });
  const roll = (g) => { const w = WAR.confirmed().find((x) => WAR.has(x, g.id)); return w ? `${WAR.date(w.at, { weekday: 'short', month: 'short', day: 'numeric' })}, vs ${esc((w.A.id === g.id ? w.B : w.A).name)}` : 'No guild war planned'; };

  /* ───────── front page: the other guilds ───────── */
  const strip = $('[data-guilds]');
  if (strip) { const draw = () => { const l = GUILD.list(); strip.innerHTML = l.slice(0, 6).map((g) => `<a href="${page(g)}">${crest(g)}<span><b>${esc(g.name)}</b>${g.example ? 'Example' : roll(g)}</span></a>`).join(''); strip.hidden = !l.length; }; draw(); on(draw); }

  /* ───────── all guilds ───────── */
  if (here === 'guilds') {
    const box = $('.glds');
    const tile = (g) => `<a class="gld" href="${page(g)}" style="${tint(g)}"><span class="gtop">${crest(g)}</span><span class="gbot">${name(g.name, 'h2')}<span>${g.home ? 'The home guild' : `Leader: ${esc(g.leader)}`}</span><span>${roll(g)}</span></span>${g.example ? '<span class="sampletag">Example</span>' : ''}</a>`;
    const draw = () => { box.innerHTML = [GUILD.HOME, ...GUILD.list()].map(tile).join('') + '<a class="gld add" href="add-guild.html"><span class="gtop"><i class="tall">+</i></span><span class="gbot"><h2 class="tall" style="--n:11">Yours next?</h2><span>Add your guild and get your own page.</span></span></a>'; };
    draw(); on(draw); rise('.gld');
  }

  /* ───────── add your guild ───────── */
  if (here === 'add-guild') {
    const f = $('.addg form'), done = $('.addg .done'), card = $('.gprev'); let logo = '';
    const v = (k) => f[k].value.trim(), err = (id, m) => { $('#e-' + id).textContent = m; return !m; };
    const show = () => { const g = { name: v('gn') || 'Your guild', color: 'violet', logo }; card.innerHTML = `<span class="gtop">${crest(g)}</span><span class="gbot">${name(g.name, 'h2')}<span>Leader: ${esc(v('gl') || 'your name')}</span><span class="ab">${esc(v('ga') || 'A few words about your guild.')}</span></span>`; };
    ['gn', 'gl', 'gd', 'ga'].forEach((k) => f[k].addEventListener('input', () => { if (v(k) && $('#e-' + k)) err(k, ''); show(); }));
    chooser($('#gp'), $('#e-gp'), 320, true, (u) => { logo = u; $('[data-nologo]').hidden = false; show(); });
    $('[data-nologo]').addEventListener('click', (e) => { logo = ''; $('#gp').value = ''; e.currentTarget.hidden = true; show(); });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = [err('gn', v('gn') ? '' : 'Type the name of your guild.'), err('gl', v('gl') ? '' : 'Type the in-game name of your guild leader.'), err('gd', v('gd') ? '' : "Type a Discord name so CONQUER's leader can check with you.")];
      const stop = (k) => { f[k].focus({ preventScroll: true }); lenis.scrollTo(f[k], { offset: -150 }); };
      if (ok.includes(false)) return stop(['gn', 'gl', 'gd'][ok.indexOf(false)]);
      const r = GUILD.add({ name: v('gn'), leader: v('gl'), discord: v('gd'), about: v('ga'), logo }); if (r.bad) { err('gn', r.bad); return stop('gn'); }
      $('[data-who]', done).textContent = GUILD.get(r.id).name; $('[data-mine]', done).href = `guild.html?g=${r.id}`;
      f.hidden = true; done.hidden = false; lenis.resize(); lenis.scrollTo('.addg', { offset: -100 }); gsap.fromTo(done, { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: 'expo.out' });
    });
    show(); UI.dcGate($('.addg'), f, f.gn);
  }

  /* ───────── a guild's own page ───────── */
  if (here === 'guild') {
    const gid = q.get('g') || '', TABS = [['', 'Home'], ['members', 'Members'], ['news', 'News'], ['photos', 'Photos'], ['apply', 'Apply']], tab = TABS.some(([t]) => t === q.get('tab')) ? q.get('tab') : '';
    if (gid === 'conquer') { location.replace('index.html'); return; }
    const head = $('.ghead'), nav = $('.gtabs'), box = $('.gbody'), msg = $('.gsay');
    const WHAT = { members: ['Members', 'A list of everyone in the guild, with class and level.'], news: ['News', 'Posts from the guild leader, newest first.'], photos: ['Photos', 'A gallery for up to eight screenshots.'], apply: ['Apply', 'A form for new members, sent to this guild and not to CONQUER.'], look: ['Own look', 'Your own colour and banner picture.'] };
    const say = (t, bad) => { msg.hidden = !t; msg.textContent = t; msg.classList.toggle('bad', !!bad); if (t) gsap.fromTo(msg, { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: 'expo.out' }); };
    const did = (bad, good = '') => { say(bad || good, bad); return !bad; };
    const seen = () => { const g = GUILD.get(gid); return g && (g.status === 'approved' || (g.status === 'waiting' && (ME.id() === gid || ME.boss()))) ? g : null; };
    let sig = '';

    const top = (g) => {
      const s = scene(g.full === 'yes' ? g.banner : ''); head.style.cssText = tint(g) + `;--n:${Math.max(6, g.name.length)}`;
      head.innerHTML = `<img class="bg" src="${esc(s.src)}"${s.set ? ` srcset="${s.set}" sizes="100vw"` : ''} alt=""><div class="shade"></div><div class="id">${crest(g)}<h1 class="tall slice" aria-label="${esc(g.name)}"><span class="up" aria-hidden="true">${esc(g.name)}</span><span class="lo" aria-hidden="true">${esc(g.name)}</span><i class="edge" aria-hidden="true"></i></h1></div>${g.example ? '<span class="sampletag">Example guild</span>' : ''}`;
      cutTitle($('.slice', head)); document.title = `${g.name}${tab ? ', ' + WHAT[tab][0].toLowerCase() : ''} | CONQUER`;
    };
    const tabs = (g) => { nav.style.cssText = tint(g); nav.innerHTML = TABS.map(([t, l]) => { const shut = t && g.full !== 'yes'; return `<a href="guild.html?g=${gid}${t ? '&tab=' + t : ''}" class="${t === tab ? 'on' : ''}${shut ? ' shut' : ''}"${t === tab ? ' aria-current="page"' : ''}${shut ? ` aria-label="${l}, locked"` : ''}>${shut ? lock : ''}${l}</a>`; }).join(''); const cur = $('.on', nav); if (cur) nav.scrollLeft = cur.offsetLeft - 18; };

    const locked = (g, own) => { const [l, what] = WHAT[tab] || WHAT.look; return `<div class="locked">${lock}<div><h2 class="tall">${l} ${tab === 'photos' || tab === 'members' ? 'are' : 'is'} locked</h2><p>${what} It is part of the full guild page.</p>${unlock(g, own)}</div></div>`; };
    const unlock = (g, own) => (g.full === 'asked' ? `<p class="asked">${own ? "You asked to unlock it. CONQUER's leader will answer you on Discord." : "This guild asked for it. CONQUER's leader has not answered yet."}</p>` : own ? '<button class="cta" type="button" data-unlock>Ask CONQUER to unlock</button>' : `<p class="asked">The leader of ${esc(g.name)} can ask CONQUER to unlock it.</p>`);
    const full = (g) => `<section class="more1"><h2 class="tall gh">Full guild page</h2><p class="lead2">Your guild has the small page. The full one adds these, and CONQUER's leader opens it for you.</p><ul class="lockl">${Object.values(WHAT).map(([l, t]) => `<li>${lock}<b>${l}</b><span>${t}</span></li>`).join('')}</ul>${unlock(g, true)}</section>`;
    const field = (id, label, value, max, extra = '') => `<div><label class="q" for="${id}">${label}</label><input id="${id}" type="text" maxlength="${max}" autocomplete="off" value="${esc(value)}" ${extra}></div>`;

    // what stays put while you type (built once) and what follows every change (filled again)
    const VIEW = {
      '': {
        build: (g, own) => `<div class="gcols"><div class="abt"><p class="lead2">${esc(g.about || 'This guild has not written anything yet.')}</p><dl><div><dt>Leader</dt><dd>${esc(g.leader)}</dd></div><div><dt>Discord</dt><dd>${esc(g.discord)}</dd></div></dl>${own ? (g.status === 'approved' ? '<a class="cta" href="war.html">Schedule a guild war</a>' : '') : g.example ? '' : `<a class="cta" href="war.html?vs=${gid}">Schedule a war with this guild</a>`}</div><div><h2 class="tall gh">Guild wars</h2><div data-fill="wars"></div></div></div>${own ? `<div data-fill="asks"></div><section class="more1"><h2 class="tall gh">Edit my page</h2><form class="f" data-form="edit" novalidate><div class="pairf">${field('e1', 'Guild leader', g.leader, 16)}${field('e2', 'Discord', g.discord, 40)}</div><div><label class="q" for="e3">About the guild</label><textarea id="e3" rows="3" maxlength="240">${esc(g.about)}</textarea></div><div><label class="q" for="e4">New logo</label><input id="e4" type="file" accept="image/*"><span class="err" data-err></span></div><button class="cta" type="submit">Save my page</button></form></section>${g.full === 'yes' ? `<section class="more1"><h2 class="tall gh">Own look</h2><p class="q">Colour</p><div class="cols8">${Object.entries(COLORS).map(([k, [c, , l]]) => `<button type="button" data-color="${k}" style="background:${c}" class="${k === g.color ? 'on' : ''}" aria-pressed="${k === g.color}" aria-label="${l}"></button>`).join('')}</div><p class="q">Banner</p><div class="scn">${Object.entries(SCENES).map(([k, [l, s]]) => `<button type="button" data-banner="${k}" class="${k === (g.banner || 'siege') ? 'on' : ''}" aria-pressed="${k === (g.banner || 'siege')}" aria-label="${l}"><img src="img/${k}-${s}.webp" alt="" loading="lazy"></button>`).join('')}</div><label class="q" for="e5">Or use your own picture</label><input id="e5" type="file" accept="image/*"><span class="err" data-err2></span></section>` : g.status === 'approved' ? full(g) : ''}` : ''}`,
        wars: (g) => { const l = WAR.confirmed().filter((w) => WAR.has(w, gid)); return l.length ? `<ul class="wl">${l.map((w) => `<li><a href="match.html?w=${w.id}"><b class="tall">${WAR.date(w.at, { month: 'short', day: 'numeric' })}</b><span>${esc(w.title)}<small>${WAR.date(w.at, { weekday: 'long' })}, ${WAR.clock(w.at)} Philippine time</small></span></a></li>`).join('')}</ul>` : '<p class="none">No guild war planned.</p>'; },
        asks: () => { const a = WAR.waiting(gid), s = WAR.sent(gid); return (a.length ? `<h2 class="tall gh">Waiting for your answer</h2><div class="reqs">${a.map((w) => warCard(w, `<button class="cta" type="button" data-war-a="confirmed" data-id="${w.id}">Confirm</button><button class="cta quiet" type="button" data-war-a="declined" data-id="${w.id}">Decline</button>`)).join('')}</div>` : '') + (s.length ? `<h2 class="tall gh">You asked for</h2><div class="reqs">${s.map((w) => warCard(w, `<button class="cta quiet" type="button" data-war-a="cancelled" data-id="${w.id}">Cancel it</button>`)).join('')}</div>` : ''); },
      },
      members: {
        build: (g, own) => `${own ? `<form class="f line" data-form="members" novalidate>${field('m1', 'Name', '', 16)}<div><label class="q" for="m2">Class</label><select id="m2">${jobList}</select></div><div><label class="q" for="m3">Level</label><input id="m3" type="number" min="1" max="190" value="100"></div><button class="cta" type="submit">Add member</button></form>` : ''}<div data-fill="list"></div>`,
        list: (g, own) => (g.members.length ? `<ul class="mem">${[...g.members].sort((a, b) => b.level - a.level).map((m) => `<li><img src="img/i/${m.job}.png" width="64" height="64" alt=""><div><b class="tall">${esc(m.name)}</b><span>Level ${m.level} ${jobs[m.job].name}</span></div>${own ? `<button type="button" data-drop="members" data-id="${m.id}" aria-label="Remove ${esc(m.name)}">&times;</button>` : ''}</li>`).join('')}</ul>` : `<p class="none">${own ? 'Add your first member above.' : 'No members listed yet.'}</p>`),
      },
      news: {
        build: (g, own) => `${own ? `<form class="f" data-form="posts" novalidate>${field('n1', 'Title', '', 60)}<div><label class="q" for="n2">Text</label><textarea id="n2" rows="3" maxlength="800"></textarea></div><button class="cta" type="submit">Post it</button></form>` : ''}<div data-fill="list"></div>`,
        list: (g, own) => (g.posts.length ? `<div class="posts">${g.posts.map((p) => `<article class="post"><time>${WAR.date(p.at, { month: 'long', day: 'numeric', year: 'numeric' })}</time><h3 class="tall">${esc(p.title)}</h3><p>${esc(p.text)}</p>${own ? `<button class="textlink" type="button" data-drop="posts" data-id="${p.id}">Remove this post</button>` : ''}</article>`).join('')}</div>` : `<p class="none">${own ? 'Write your first post above.' : 'No news yet.'}</p>`),
      },
      photos: {
        build: (g, own) => `${own ? '<form class="f line" novalidate><div><label class="q" for="h1">Add screenshots</label><input id="h1" type="file" accept="image/*" multiple></div></form>' : ''}<div data-fill="list"></div>`,
        list: (g, own) => (g.photos.length ? `<div class="pho">${g.photos.map((p) => `<figure><button type="button" data-big aria-label="Open picture"><img src="${esc(p.src)}" alt="${esc(p.alt || `Screenshot from ${g.name}`)}"></button>${own ? `<button class="x" type="button" data-drop="photos" data-id="${p.id}" aria-label="Remove this picture">&times;</button>` : ''}</figure>`).join('')}</div>` : `<p class="none">${own ? 'Add your first screenshot above.' : 'No photos yet.'}</p>`),
      },
      apply: {
        build: (g, own) => (own ? '<div data-fill="list"></div>' : `<form class="f" data-form="apply" novalidate><div class="pairf">${field('a1', 'Your in-game name', '', 16)}${field('a2', 'Your Discord name', '', 40)}</div><div class="pairf"><div><label class="q" for="a3">Class</label><select id="a3">${jobList}</select></div><div><label class="q" for="a4">Level</label><input id="a4" type="number" min="1" max="190" value="60"></div></div><div><label class="q" for="a5">Anything else?</label><textarea id="a5" rows="3" maxlength="300"></textarea></div><button class="cta" type="submit">Apply to ${esc(g.name)}</button></form>`),
        list: (g) => (g.people.length ? `<div class="reqs">${g.people.map((p) => `<article class="req"><div class="d"><b class="tall">${WAR.date(p.at, { month: 'short', day: 'numeric' })}</b></div><div class="g">${name(p.name)}<p>Level ${p.level} ${jobs[p.job].name}, Discord ${esc(p.discord)}</p>${p.msg ? `<p class="nt">${esc(p.msg)}</p>` : ''}</div><div class="b"><button class="cta quiet" type="button" data-drop="people" data-id="${p.id}">Done with this one</button></div></article>`).join('')}</div>` : '<p class="none">Nobody has applied yet. Applications from this page land here.</p>'),
      },
    };

    const draw = () => {
      const g = seen(), own = ME.id() === gid;
      if (!g) { head.hidden = nav.hidden = true; sig = 'gone'; box.innerHTML = '<div class="locked"><div><h2 class="tall">No guild here</h2><p>This guild is not on the site, or it is still waiting for approval.</p><a class="cta" href="guilds.html">See all guilds</a></div></div>'; return; }
      const now = JSON.stringify([own, g.status, g.full, g.name, g.logo.length, g.color, (g.banner || '').length, g.banner && g.banner.slice(0, 12), g.leader, g.discord, g.about]);
      if (now !== sig) {
        sig = now; head.hidden = nav.hidden = false; top(g); tabs(g); box.style.cssText = tint(g);
        box.innerHTML = (g.status === 'waiting' ? `<p class="said">${own ? "CONQUER's leader is checking your guild. Until it is approved, only you can see this page." : 'This guild is waiting for your approval. <a class="textlink" href="leader.html">Answer it</a>'}</p>` : '') + (tab && g.full !== 'yes' ? locked(g, own) : VIEW[tab].build(g, own));
        wire(g);
      }
      $$('[data-fill]', box).forEach((el) => { el.innerHTML = VIEW[tab][el.dataset.fill](g, own); }); ScrollTrigger.refresh();
    };
    const wire = () => {
      const e4 = $('#e4'), e5 = $('#e5'), h1 = $('#h1');
      if (e4) chooser(e4, $('[data-err]'), 320, true, (u) => { e4.dataset.url = u; });
      if (e5) chooser(e5, $('[data-err2]'), 1400, false, (u) => did(GUILD.look(gid, { banner: u }), 'Banner changed.'));
      if (h1) h1.addEventListener('change', async () => { let bad = '', good = 0; for (const f of h1.files) { try { bad = GUILD.put(gid, 'photos', { src: await shrink(f, 1000, false) }); } catch (e) { bad = e.message; } if (bad) break; good++; } h1.value = ''; did(bad, good === 1 ? 'Picture added.' : `${good} pictures added.`); });
    };
    box.addEventListener('submit', (e) => {
      e.preventDefault(); const k = e.target.dataset.form, v = (id) => $('#' + id).value.trim(), lv = (id) => Math.min(190, Math.max(1, Math.round(+v(id)) || 1)), clear = (...ids) => ids.forEach((id) => { $('#' + id).value = ''; });
      if (k === 'edit') did(GUILD.save(gid, { leader: v('e1'), discord: v('e2'), about: v('e3'), logo: $('#e4').dataset.url }), 'Your page is saved.');
      if (k === 'members') { if (!v('m1')) return did('Type a name first.'); if (did(GUILD.put(gid, 'members', { name: v('m1'), job: v('m2'), level: lv('m3') }))) { clear('m1'); $('#m1').focus(); } }
      if (k === 'posts') { if (!v('n1') || !v('n2')) return did('A post needs a title and some text.'); if (did(GUILD.put(gid, 'posts', { title: v('n1'), text: v('n2') }), 'Posted.')) clear('n1', 'n2'); }
      if (k === 'apply') { if (!v('a1') || !v('a2')) return did('Type your in-game name and your Discord name.'); if (did(GUILD.apply(gid, { name: v('a1'), discord: v('a2'), job: v('a3'), level: lv('a4'), msg: v('a5') }), `Not sent yet. ${UI.NOT} On the real site it goes to the leader of ${GUILD.get(gid).name}.`)) clear('a1', 'a2', 'a5'); lenis.scrollTo(nav, { offset: -100 }); }
    });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if ('unlock' in d) did(GUILD.ask(gid), "Asked. CONQUER's leader sees it on the leader page.");
      if (d.drop) did(GUILD.drop(gid, d.drop, d.id)); if (d.color) did(GUILD.look(gid, { color: d.color }), 'Colour changed.'); if (d.banner) did(GUILD.look(gid, { banner: d.banner }), 'Banner changed.');
      if (d.warA) { const w = [...WAR.waiting(gid), ...WAR.sent(gid)].find((x) => x.id === d.id); did(WAR.answer(d.id, d.warA), d.warA === 'confirmed' ? `Confirmed. ${w.title} is on the front page.` : d.warA === 'declined' ? 'Declined. It was never announced.' : 'Cancelled.'); }
      if ('big' in d) { const im = $('img', b), v = $('#shot'); $('img', v).src = im.src; $('img', v).alt = im.alt; popOpen(v); }
    });
    draw(); on(draw); rise($$('.gbody > *')); if (tab) lenis.scrollTo(0, { immediate: true });
  }

  /* ───────── one guild war: who plays ───────── */
  if (here === 'match') {
    const wid = q.get('w') || '', box = $('.match'); let sig = '';
    const side = (w, g) => {
      const l = WAR.players(w, g.id), h = l.filter((p) => p.hugot).length, own = ME.id() === g.id && !w.example;
      return `<div class="cnt"><p><b class="tall">${l.length}</b> ${l.length === 1 ? 'player' : 'players'}</p><p class="hg"><span class="pips" aria-hidden="true">${[...Array(GUILD.HUGOT)].map((_, i) => `<i class="${i < h ? 'in' : ''}"></i>`).join('')}</span>Hugot ${h} of ${GUILD.HUGOT}</p></div>${l.length ? `<ul class="pl">${l.map((p) => `<li>${esc(p.name)}${p.hugot ? '<em>Hugot</em>' : ''}${own ? `<button type="button" data-out="${esc(p.name)}" aria-label="Take ${esc(p.name)} off the list">&times;</button>` : ''}</li>`).join('')}</ul>` : '<p class="none">Nobody on the list yet.</p>'}`;
    };
    const form = (g) => `<form class="f" novalidate><div><label class="q" for="pn">Add your players</label><input id="pn" type="text" autocomplete="off" placeholder="Kidlat, Amihan, Tala"><p class="hint">Several at once is fine, with a comma between names.</p></div><label class="tick"><input type="checkbox" id="ph"><i></i><span>They are hugot, from outside ${esc(g.name)}</span></label><button class="cta" type="submit">Add to the list</button><span class="err" role="alert"></span></form>`;
    const half = (g) => `<a class="nm" href="${page(g)}">${crest(g)}${name(g.name)}</a>`;
    const draw = () => {
      const w = WAR.get(wid);
      if (!w) { sig = 'gone'; box.innerHTML = '<div class="locked"><div><h2 class="tall">No war here</h2><p>It is over, it was taken down, or it was never confirmed.</p><a class="cta" href="events.html">See what is coming up</a></div></div>'; return; }
      const today = w.at <= Date.now(), now = [w.title, ME.id(), today].join(), same = (w.A.color || 'violet') === (w.B.color || 'violet');
      if (now !== sig) {
        sig = now; document.title = `${w.title} | CONQUER`;
        box.innerHTML = `<section class="versus" style="--a:${COLORS[w.A.color][0]};--ai:${COLORS[w.A.color][1]};--b:${same ? '#2c0f5e' : COLORS[w.B.color][0]};--bi:${same ? '#fff' : COLORS[w.B.color][1]}" data-at="${w.at}"><h1 class="vh">${esc(w.title)}</h1><i class="ha"></i><i class="hb"></i>${half(w.A)}<span class="tall vsx" aria-hidden="true">vs</span>${half(w.B)}</section>
          <section class="wh" data-at="${w.at}"><div><p class="lead2">${WAR.when(w.at)}</p>${w.example ? '<span class="sampletag">Example war</span>' : ''}</div><p class="cd">${today ? '<b class="tall">Today</b>' : '<b class="tall" role="timer" data-count="all">00:00:00:00</b>'}</p></section>
          <section class="sides">${[w.A, w.B].map((g) => `<div class="side"><h2 class="tall">${esc(g.name)}</h2><div data-side="${g.id}"></div>${ME.id() === g.id && !w.example ? form(g) : ''}</div>`).join('')}</section>
          <section class="mfoot"><p>Hugot means a player pulled in from outside the guild. Each side can bring ${GUILD.HUGOT} at most.</p><button class="cta" type="button" data-discord>Copy for Discord</button></section>`;
        tick();
      }
      $$('[data-side]', box).forEach((el) => { el.innerHTML = side(w, el.dataset.side === w.A.id ? w.A : w.B); }); ScrollTrigger.refresh();
    };
    box.addEventListener('submit', (e) => { e.preventDefault(); const bad = WAR.join(wid, ME.id(), $('#pn').value.split(/[,\n]/), $('#ph').checked); $('.sides .err').textContent = bad; if (!bad) $('#pn').value = ''; $('#pn').focus({ preventScroll: true }); });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.out !== undefined) { $('.sides .err').textContent = WAR.leave(wid, ME.id(), b.dataset.out); }
      // the hidden character after @ stops a name like @everyone from pinging the whole Discord
      if ('discord' in b.dataset) { const w = WAR.get(wid), l = (g) => { const p = WAR.players(w, g.id); return `**${g.name}** (${p.length} ${p.length === 1 ? 'player' : 'players'}, ${p.filter((x) => x.hugot).length} hugot)\n${p.map((x) => x.name + (x.hugot ? ' (hugot)' : '')).join(', ') || 'List coming soon'}`; }; copy(b, `**GUILD WAR: ${w.title}**\n${WAR.when(w.at)}\n\n${l(w.A)}\n\n${l(w.B)}`.replace(/@/g, '@\u200b')); }
    });
    draw(); on(draw);
    if ($('.versus')) { gsap.from('.ha', { xPercent: -100, duration: 0.9, ease: 'expo.out', delay: 0.35 }); gsap.from('.hb', { xPercent: 100, duration: 0.9, ease: 'expo.out', delay: 0.35 }); gsap.from('.vsx', { scale: 3, opacity: 0, duration: 0.5, ease: 'expo.in', delay: 0.55 }); gsap.from('.versus .nm', { y: 60, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.12, delay: 0.7 }); rise('.pl li'); }
  }
})();
