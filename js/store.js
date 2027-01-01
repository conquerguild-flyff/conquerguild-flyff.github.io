// Everything the site remembers: our players, guilds, guild wars, the chat, and who is looking.
// It all lives in the guild's own database. This file is the only one that talks to it:
//   * it signs people in, with Discord or with a username and a password, and keeps them signed in on this device,
//   * it keeps one copy of what this visitor may see, so the pages can read it instantly,
//   * it sends every change to the server, which decides whether that person may make it.
// Every change is a promise for '' when it worked, or for a sentence to show when it did not.
// Loaded before every other script, so the first answer is already on its way while the rest loads.
const { STORE, WAR, GUILD, CHAT, TEAM, ME, GALLERY, NOTE, NEWS, MARKET, SPONSOR } = (() => {
  const API = 'https://opegmfknzprpukrltjjd.supabase.co';
  // the site's public key: it opens nothing by itself, the database checks every request against the signed-in person
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wZWdtZmtuenBycHVrcmx0ampkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1MjkxNzMsImV4cCI6MjExMzEwNTE3M30.ZCSOOMnM5ds9-tYiM7wC5aywWfhS6aCkLjsJcHlQnQQ';
  const PICS = `${API}/storage/v1/object/public/pics/`;
  const H = 36e5, M = { timeZone: 'Asia/Manila' };
  const HUGOT = 5; // players a guild may pull in from outside, per war
  const OFF = 'No connection to the guild site right now. Check your internet and try again.';
  const OOPS = 'That did not work. Try again in a moment.';
  const SIGN = 'Sign in first.';
  const SKEY = 'conquer-session', CKEY = 'conquer-snap', AKEY = 'conquer-as';
  const ASBAD = 'You are looking at the site as someone else, so nothing can be changed. Press "Back to me" first.';
  const ls = {
    get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* a private window: nothing is remembered, the site still works */ } },
  };
  try { localStorage.removeItem('conquer-site'); sessionStorage.removeItem('conquer-dc'); } catch { /* what the preview version left on this device */ }
  const ask = (url, o = {}, ms = 15000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(url, { ...o, signal: c.signal }).finally(() => clearTimeout(t)); };

  /* ───────── the Discord sign-in, kept on this device ───────── */
  let ses = ls.get(SKEY), note = null, justIn = false;
  if (!ses || !ses.access_token || !ses.uid) ses = null;
  const uidOf = (tok) => { try { return JSON.parse(atob(tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || ''; } catch { return ''; } };
  const keep = (d) => { ses = { access_token: d.access_token, refresh_token: d.refresh_token || '', until: Date.now() + (+d.expires_in || 3600) * 1000, uid: (d.user && d.user.id) || uidOf(d.access_token) }; ls.set(SKEY, ses); };
  const out = () => { ses = null; ls.set(SKEY, null); ls.set(CKEY, null); };
  // coming back from Discord: the address carries the sign-in, or the reason it did not happen. Read it, then tidy the address
  (() => {
    const h = new URLSearchParams(location.hash.slice(1)), q = new URLSearchParams(location.search);
    const tok = h.get('access_token'), why = h.get('error_description') || q.get('error_description') || h.get('error') || q.get('error');
    if (!tok && !why) return;
    if (tok && uidOf(tok)) { keep({ access_token: tok, refresh_token: h.get('refresh_token'), expires_in: h.get('expires_in') }); justIn = true; }
    else note = /denied|cancel/i.test(why || '') ? 'You cancelled the Discord sign-in. Nothing was shared.' : /email/i.test(why || '') ? 'Discord did not share a verified email address. Verify your email in Discord, then sign in again.' : 'The Discord sign-in did not work. Please try it again.';
    ['error', 'error_code', 'error_description'].forEach((k) => q.delete(k));
    const rest = q.toString(); try { history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '')); } catch { location.hash = ''; }
  })();
  // one renewal at a time, also across tabs: a second one would be refused, because each renewal can be used once
  const lock = (fn) => (navigator.locks && navigator.locks.request ? navigator.locks.request('conquer-auth', fn) : fn());
  const renew = () => lock(async () => { // true: signed in. false: the sign-in has ended. null: could not ask
    const cur = ls.get(SKEY); if (cur && cur.access_token && (!ses || cur.refresh_token !== ses.refresh_token) && cur.until - Date.now() > 90e3) { ses = cur; return true; } // another tab just did it
    if (!ses || !ses.refresh_token) { out(); return false; }
    let r; try { r = await ask(`${API}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: ses.refresh_token }) }); } catch { return null; }
    if (r.ok) { try { keep(await r.json()); return true; } catch { return null; } }
    if (r.status >= 500 || r.status === 429) return null;
    out(); return false;
  });
  // the developer (Alfred, 20 December 2026) may look at the site as another person sees it, in this tab only: { id } ('' = a visitor
  // who is not signed in), or null. Only the database decides whether they may (public.snapshot_as); while it is on, nothing is sent
  let AS = null; try { const a = JSON.parse(sessionStorage.getItem(AKEY)); AS = a && typeof a.id === 'string' && ses ? a : null; if (!AS) sessionStorage.removeItem(AKEY); } catch { AS = null; }
  const LOOK = new Set(['snapshot_as', 'rev', 'dev_people', 'market_ratings']); // what may still be asked while looking as someone else: reading only
  const token = async () => { if (ses && ses.until - Date.now() < 90e3) await renew(); return ses ? ses.access_token : ''; };

  /* ───────── talking to the database ───────── */
  // one question. Answers { v } with what the server said, or { bad } with a sentence when it could not be asked
  const rpc = async (fn, args, plain, keep) => { // keep: it still arrives when the page changes right after (keepalive)
    if (AS && !LOOK.has(fn)) return { bad: ASBAD };
    for (let i = 0; i < 2; i++) {
      const tok = plain ? '' : await token(); let r;
      try { r = await ask(`${API}/rest/v1/rpc/${fn}`, { method: 'POST', keepalive: !!keep, headers: { apikey: KEY, authorization: 'Bearer ' + (tok || KEY), 'content-type': 'application/json' }, body: JSON.stringify(args || {}) }); } catch { return { bad: OFF }; }
      if (r.ok) { try { return { v: await r.json() }; } catch { return { bad: OOPS }; } }
      if (r.status === 401 && tok && !i) { if ((await renew()) === null) return { bad: OFF }; continue; } // the sign-in ran out early: renew it and ask once more (as a visitor if it has ended)
      return { bad: r.status >= 500 ? OFF : OOPS };
    }
    return { bad: OOPS };
  };
  // a picture into this person's own folder. name: 'logo', 'banner', 'me', or '' for one more photo. Answers { url } or { bad }
  const EXT = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png', 'image/gif': 'gif' };
  const upload = async (name, file) => {
    if (AS) return { bad: ASBAD };
    const tok = await token(), ext = file && EXT[file.type]; if (!tok) return { bad: SIGN };
    if (!ext || file.size > (name === 'banner' || name === 'logo' ? 1550000 : 690000)) // a logo or a banner may be a moving picture
      return { bad: 'That picture could not be saved. Try another one.' };
    const path = `${ses.uid}/${name || 'p-' + Math.random().toString(36).slice(2, 10)}.${ext}`; let r;
    try { r = await ask(`${API}/storage/v1/object/pics/${path}`, { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + tok, 'content-type': file.type, 'x-upsert': 'true', 'cache-control': 'max-age=31536000' }, body: file }, 60000); } catch { return { bad: OFF }; }
    if (!r.ok) return { bad: r.status >= 500 ? OFF : 'That picture could not be saved. If you already have many pictures here, remove one first.' };
    return { url: `${PICS}${path}?v=${Date.now().toString(36)}` };
  };
  const unload = async (url) => { // takes a picture out of the storage again. Nothing depends on it working: a miss only leaves an unused file
    if (AS) return;
    const path = String(url || '').startsWith(PICS) ? url.slice(PICS.length).split('?')[0] : '', tok = path && (await token()); if (!tok) return;
    try { await ask(`${API}/storage/v1/object/pics/${path}`, { method: 'DELETE', headers: { apikey: KEY, authorization: 'Bearer ' + tok } }, 10000); } catch { /* fine */ }
  };

  /* ───────── the copy this visitor may see ───────── */
  // on a guild's page its long lists come along; on our News and events page the comments under our posts ('conquer', 20 December 2026)
  // (a guild's own page, /sirius, says which guild it is in data-g: 21 December 2026)
  const GID = document.body.dataset.g || (/\/guild(\.html)?$/.test(location.pathname) ? new URLSearchParams(location.search).get('g') || null : /\/events(\.html)?$/.test(location.pathname) ? 'conquer' : /\/(market|my-listings)(\.html)?$/.test(location.pathname) ? 'market' : /\/(support|sponsors)(\.html)?$/.test(location.pathname) ? 'sponsors' : null); // the Market comes along on its own two pages only
  const WID = /\/match(\.html)?$/.test(location.pathname) ? new URLSearchParams(location.search).get('w') || null : null; // on a war's page the line-ups of an older war come along
  const blank = () => ({ me: 'visitor', lead: false, rev: -1, user: null, guilds: [], wars: [], past: [], table: [], chat: [], players: [], gallery: [], card: null, notes: [], news: [], market: null, sponsors: null });
  const sigOf = (s) => JSON.stringify({ ...s, now: 0 });
  let snap = blank(), fresh = false, cur = null, next = null;
  // notes marked read on this device: id -> { at: the note's time, done: when the server had it (Infinity until then). An answer that
  // left before that was made without it, and would bring the bell's number back (20 December 2026)
  const readNow = new Map();
  // likes pressed on this device: post or photo id -> { on, done } (done: when the server had it, Infinity until then). An answer that
  // left before that was made without it, and would take the like back for a moment (20 December 2026; photos 21 December 2026)
  const likeNow = new Map();
  const liked = (t0) => (p) => { const k = likeNow.get(p.id); return k && t0 < k.done && !!p.liked !== k.on ? { ...p, liked: k.on, likes: Math.max(0, (p.likes || 0) + (k.on ? 1 : -1)) } : p; };
  const withLikes = (v, t0) => (!likeNow.size ? v : { ...v, news: (v.news || []).map(liked(t0)), gallery: (v.gallery || []).map(liked(t0)),
    guilds: (v.guilds || []).map((g) => ((g.posts && g.posts.length) || (g.photos && g.photos.length) ? { ...g, ...(g.posts ? { posts: g.posts.map(liked(t0)) } : {}), ...(g.photos ? { photos: g.photos.map(liked(t0)) } : {}) } : g)) });
  const ping = () => document.dispatchEvent(new Event('store'));
  const uidNow = () => (ses ? ses.uid : '');
  // the person on this device changed and the site did not answer: nothing of the last person stays on the screen or in the copy
  const forget = () => { snap = blank(); fresh = false; ls.set(CKEY, null); ping(); loop(); }; // and it asks again within seconds
  const unAs = () => { AS = null; try { sessionStorage.removeItem(AKEY); } catch { /* fine */ } };
  const fetchAll = async () => {
    if (AS && !ses) unAs(); // signed out (in another tab): back to an ordinary visitor
    const wh = { ...(GID ? { p_guild: GID } : {}), ...(WID ? { p_war: WID } : {}) }, who = uidNow(), t0 = Date.now();
    let r; try { r = await rpc(AS ? 'snapshot_as' : 'snapshot', AS ? { p_as: AS.id || null, ...wh } : wh); } catch { return OOPS; }
    if (uidNow() !== who) return fetchAll(); // signed out, or in as someone else, while it was on its way: that answer was for the last person
    if (AS && !r.bad && typeof r.v === 'string') { note = r.v; unAs(); return fetchAll(); } // the database said no: their own view again, and why
    if (r.bad || !r.v || typeof r.v !== 'object') return r.bad || OOPS;
    const notes = (r.v.notes || []).map((n) => { const k = readNow.get(n.id); return !n.read && k && k.at === n.at && t0 < k.done ? { ...n, read: true } : n; });
    readNow.forEach((k, id) => { if (k.done < t0) readNow.delete(id); }); // answers from now on know those
    const v = withLikes(r.v, t0); likeNow.forEach((k, id) => { if (k.done < t0) likeNow.delete(id); });
    const was = sigOf(snap); snap = { ...blank(), ...v, notes }; fresh = true; if (!AS) ls.set(CKEY, { uid: ses ? ses.uid : '', guild: GID, war: WID, at: Date.now(), data: snap });
    if (sigOf(snap) !== was) ping(); return '';
  };
  // looks again. One at a time: whoever asks while one is on its way gets the one after it, so it is never older than their change
  const load = () => {
    if (!cur) { cur = fetchAll().finally(() => { cur = null; }); return cur; }
    if (!next) next = cur.then(() => { next = null; return load(); });
    return next;
  };
  // the page may draw as soon as there is something to show: the copy from a moment ago, or the server's first answer
  // a copy made on another page has no long lists of this guild, and no line-ups of an older war: those pages wait for the server instead
  const saved = AS ? null : ls.get(CKEY), mine = saved && saved.data && saved.uid === (ses ? ses.uid : '') && (!GID || saved.guild === GID || GID === 'conquer') && (!WID || saved.war === WID || (saved.data.wars || []).some((w) => w.id === WID)) ? saved : null;
  let ready, synced;
  if (mine && Date.now() - mine.at < 10 * 60e3 && !justIn) { snap = { ...blank(), ...mine.data }; synced = load(); ready = Promise.resolve(); }
  else { synced = load(); ready = Promise.race([synced, new Promise((r) => setTimeout(r, 4000))]).catch(() => {}).then(() => { if (!fresh && mine) snap = { ...blank(), ...mine.data }; }); } // no answer in 4 seconds: an old copy is better than an empty page

  // open pages look again when something changed: the server keeps one number that goes up with every change
  let fast = false, seen = Date.now(), timer = 0;
  const pace = () => (document.hidden ? 0 : !fresh ? 8e3 : fast ? 6e3 : Date.now() - seen > 3 * 60e3 ? 60e3 : 20e3);
  const look = async () => { if (!fresh) return load(); const r = await rpc('rev', {}, true); if (!r.bad && r.v !== snap.rev) await load(); return ''; };
  const loop = () => { clearTimeout(timer); const ms = pace(); if (ms) timer = setTimeout(() => look().then(loop, loop), ms); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); loop(); });
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((k) => window.addEventListener(k, () => { const slept = Date.now() - seen > 3 * 60e3; seen = Date.now(); if (slept) { look(); loop(); } }, { passive: true }));
  // the sign-in kept on this device again: someone signed in or out in another tab, or on another page before Back brought this one back
  // as it was (20 December 2026: it went on as the person who had signed out)
  const reread = () => {
    const s = ls.get(SKEY), was = uidNow(); ses = s && s.access_token && s.uid ? s : null;
    if (uidNow() === was) return look();
    return load().then((bad) => { if (bad) forget(); });
  };
  window.addEventListener('pageshow', (e) => { if (e.persisted) { reread(); loop(); } });
  window.addEventListener('storage', (e) => { if (e.key === SKEY) reread(); });
  synced.then(loop, loop);

  // sends a change, then looks again, so the page shows what the server really has
  const change = async (fn, args) => { const r = await rpc(fn, args); if (r.bad) return r.bad; if (r.v) { load(); return String(r.v).replace('change their card.', 'change their Madrigal hero.'); } await load(); return ''; }; // (one sentence of the database's own words says card: we say Madrigal hero, 21 December 2026)
  const STORE = {
    ready, synced: () => synced, fresh: () => fresh, load, justIn, PICS,
    watch: (on) => { fast = !!on; if (fast) look(); loop(); },
    // the developer's switch: dev() may use it; as() is who the page shows now ({ id, name, dc, what }), or null for their own view
    dev: () => !!snap.dev, as: () => (AS && snap.as) || null, asking: () => !!AS,
    people: async () => { const r = await rpc('dev_people', {}); return r.bad ? { bad: r.bad } : Array.isArray(r.v) ? { list: r.v } : { bad: typeof r.v === 'string' ? r.v : OOPS }; },
    seeAs: (id) => { try { if (id === null) sessionStorage.removeItem(AKEY); else sessionStorage.setItem(AKEY, JSON.stringify({ id })); } catch { return 'This browser does not let the site remember that. Try a normal window.'; } location.reload(); return ''; },
    note: () => { const n = note; note = null; return n; },
  };

  /* ───────── time: '2026-12-26' and 20 is 8 PM that day in the Philippines ───────── */
  const time = (day, hour) => { const [y, m, d] = day.split('-').map(Number); return Date.UTC(y, m - 1, d, hour) - 8 * H; };
  const dayOf = (at) => new Date(at + 8 * H).toISOString().slice(0, 10);
  const hourText = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
  const date = (at, o) => new Date(at).toLocaleDateString('en-US', { ...M, ...(o || { weekday: 'long', month: 'long', day: 'numeric' }) });
  const clock = (at) => { const d = new Date(at + 8 * H), m = d.getUTCMinutes(); return m ? hourText(d.getUTCHours()).replace(' ', ':' + String(m).padStart(2, '0') + ' ') : hourText(d.getUTCHours()); }; // 9 PM, 8:30 PM
  const when = (at) => `${date(at)}, ${clock(at)} Philippine time`;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ───────── who is looking: a visitor, our staff ('conquer'), the leader of a guild, or one of our players ───────── */
  const HOME = { id: 'conquer', name: 'CONQUER', home: true, status: 'approved', full: 'yes', color: 'violet', logo: 'img/logo-l.webp', // it moves
     leader: '', discord: '', about: 'The guild that runs this site.' };
  const find = (gid) => (gid === 'conquer' ? HOME : snap.guilds.find((g) => g.id === gid) || null);
  const myGuild = () => (snap.me === 'conquer' ? HOME : snap.guilds.find((g) => g.mine && (g.status === 'waiting' || g.status === 'approved')) || null);
  const signIn = async () => { // off to Discord, and back to this same page
    if (AS) return ASBAD;
    let on = null; try { const r = await ask(`${API}/auth/v1/settings`, { headers: { apikey: KEY } }, 8000); if (r.ok) on = !!((await r.json()).external || {}).discord; } catch { /* no connection */ }
    if (on === null) return OFF; if (!on) return 'Discord sign-in is not switched on yet. Please try again a little later.';
    location.href = `${API}/auth/v1/authorize?provider=discord&redirect_to=${encodeURIComponent(location.origin + location.pathname + location.search)}`; return '';
  };
  /* ───────── an account made here: a username and a password (30 December 2026) ───────── */
  // the address it signs in with is made from the username. The email address they type is never checked, so it is only kept with the
  // account as a private note: it opens nothing (why: app.door_guard in db/schema.sql)
  const doorOf = (username) => `${username.toLowerCase()}@conquerguild-flyff.github.io`;
  const auth = async (path, body) => { // { v } or { bad, at }
    if (AS) return { bad: ASBAD };
    let r; try { r = await ask(`${API}/auth/v1/${path}`, { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify(body) }, 30000); } catch { return { bad: OFF }; }
    let v = {}; try { v = await r.json(); } catch { /* an empty answer */ }
    if (r.ok) return { v: v || {} };
    const code = String(v.error_code || v.code || v.error || '');
    if (code === 'user_already_exists' || code === 'email_exists') return { bad: 'That username is taken. Try another one.', at: 'name' };
    return { bad: code === 'invalid_credentials' || code === 'invalid_grant' ? 'That username and password do not match an account here. If you joined with Discord, use the Discord button.'
      : code === 'weak_password' ? 'That password is too easy to guess. Make it longer, or mix letters and numbers.'
      : r.status === 429 ? 'Too many tries. Wait a few minutes and try again.' : r.status >= 500 ? OFF : OOPS };
  };
  const enter = async (r) => { if (r.bad) return r; if (!r.v.access_token) return { bad: 'New accounts are not switched on yet. Please use Discord, or try again later.' }; keep(r.v); if (await load()) forget(); return { bad: '' }; }; // signed in: the page shows it
  const DOOR = {
    in: async (username, password) => enter(await auth('token?grant_type=password', { email: doorOf(username), password })),
    up: async (username, contact, password) => {
      if (AS) return { bad: ASBAD };
      const c = await rpc('name_check', { p_name: username }, true); if (c.bad) return c; if (c.v) return { bad: String(c.v), at: 'name' };
      return enter(await auth('signup', { email: doorOf(username), password, data: { username, contact } }));
    },
    merchant: (on) => change('merchant_set', { p_on: !!on }),
    name: (n) => change('name_take', { p_name: n }),
    fresh: (pw) => change('pass_new', { p_password: pw }),                      // their own password, after a temporary one
    people: async () => { const r = await rpc('pass_people', {}); return r.bad ? r : Array.isArray(r.v) ? { list: r.v } : { bad: String(r.v || OOPS) }; }, // our leader: the accounts made here
    reset: async (id) => { const r = await rpc('pass_reset', { p_id: id }); return r.bad ? r : r.v && r.v.pw ? { pw: r.v.pw } : { bad: String(r.v || OOPS) }; },
  };
  // the database keeps the username of an account made here as "name (site)", so it is never taken for somebody's Discord name
  const MARK = / \(site\)$/, isSite = (d) => MARK.test(d || ''), plain = (d) => String(d || '').replace(MARK, '');
  const signOut = async () => {
    if (AS) return ASBAD;
    const tok = ses && ses.access_token; out();
    if (tok) { try { await ask(`${API}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + tok } }, 6000); } catch { /* signed out on this device either way */ } }
    if (await load()) forget(); // the site did not answer: their things leave the screen now, and the page fills in when it answers
    return '';
  };
  const ME = {
    id: () => snap.me, boss: () => snap.me === 'conquer', lead: () => !!snap.lead, guild: myGuild, // lead: our guild leader, who alone hands out the officer role
    can: () => { const g = myGuild(); return !!g && g.status === 'approved'; }, // may ask for wars
    talks: () => !!snap.chatas || ME.can(),                                     // may write in the FFA Chat: anyone signed in with a Discord username
    shares: () => snap.me === 'conquer' || (ME.player() || {}).status === 'accepted', // may add photos to the Gallery page
    player: () => snap.players.find((p) => p.mine) || null,                     // their own application or member card
    card: () => snap.card || null,                                              // the same in another guild on this site: { team, status, ... } (one player, one guild)
    user: () => snap.user && { ...snap.user, discord: plain(snap.user.discord), site: isSite(snap.user.discord) }, // { discord, shown, avatar, site } once signed in. site: an account made here, and discord is its username
    pick: () => !!snap.pick,                                                    // an account made here that still has to choose a username
    newpw: () => !!snap.newpw,                                                  // signed in with a temporary password: must choose their own
    resets: () => !!snap.resets,                                                // may give out temporary passwords
    raw: () => (snap.user || {}).discord || '',
    plain, isSite, tag: (d) => (isSite(d) ? `site username ${plain(d)}` : `Discord ${d || ''}`), // how staff and leaders read who somebody is
    reach: () => (isSite((snap.user || {}).discord) ? 'and the answer shows here and on the bell at the top of the page' : 'and messages you on Discord'),
    DOOR,
    chatAs: () => snap.chatas || '',
    cname: () => snap.cname || '',                                              // the name they like and comment on news under ([CONQ]derf); '' if they may only read
    helps: () => snap.guilds.filter((g) => g.helps && !g.mine && g.status === 'approved'), // the other guilds whose leader named them an officer: they answer its applications                                            // how their chat lines are signed, [CONQ]derf, if they may write
    // gets the bell: our staff and members, a guild's leader, officers and members, anyone with an application, anyone with a notification
    hears: () => !!snap.user && (snap.me !== 'visitor' || !!snap.card || snap.guilds.some((g) => g.mine || g.helps) || NOTE.list().length > 0),
    signIn, signOut,
  };

  /* ───────── guilds ───────── */
  const urls = (p) => ({ ...p, bigUrl: PICS + p.big, smallUrl: PICS + p.small }); // a photo on a wall: the photo and its small copy
  const GUILD = {
    HOME, HUGOT, get: find,
    list: () => snap.guilds.filter((g) => g.status === 'approved'),
    waiting: () => snap.guilds.filter((g) => g.status === 'waiting'),
    asking: () => snap.guilds.filter((g) => g.status === 'approved' && g.full === 'asked'),
    team: (gid) => { const g = find(gid); return ((g && g.members) || []).map((m) => ({ ...m, rank: RANK[m.role] || 'Member' })).sort((a, b) => order(a) - order(b) || b.level - a.level || a.name.localeCompare(b.name)); }, // its member cards, ranked like ours
    add: async (d) => { // the signed-in Discord account becomes that guild's leader. Answers { id } or { bad }
      let logo = ''; if (d.logo) { const up = await upload('logo', d.logo); if (up.bad) return { bad: up.bad }; logo = up.url; }
      const r = await rpc('guild_add', { p_name: d.name, p_leader: d.leader, p_about: d.about, p_logo: logo }); if (r.bad) return { bad: r.bad }; if (!r.v || r.v.bad) return { bad: (r.v && r.v.bad) || OOPS };
      await load(); return { id: r.v.id };
    },
    answer: (gid, status) => change('guild_answer', { p_gid: gid, p_status: status }),
    unlock: (gid, yes) => change('guild_unlock', { p_gid: gid, p_yes: !!yes }),
    ask: (gid) => change('guild_ask', { p_gid: gid }),
    save: async (gid, d) => { let logo = ''; if (d.logo) { const up = await upload('logo', d.logo); if (up.bad) return up.bad; logo = up.url; } return change('guild_save', { p_gid: gid, p_leader: d.leader, p_about: d.about, p_logo: logo }); },
    look: async (gid, d) => { let banner = d.banner || ''; if (banner && typeof banner !== 'string') { const up = await upload('banner', banner); if (up.bad) return up.bad; banner = up.url; } return change('guild_look', { p_gid: gid, p_color: d.color || '', p_banner: banner }); },
    // its Photos tab (part 3, 19 December 2026): a photo wall like our Gallery page. Its accepted members, its leader and the officers its
    // leader named add photos (GALLERY.add with its id); only its leader and those officers remove them (GALLERY.drop)
    photos: (gid) => { const g = find(gid); return ((g && g.photos) || []).filter((p) => p.big && p.small).map(urls); },
    shares: (gid) => { const g = find(gid), c = ME.card(); return !!g && g.status === 'approved' && g.full === 'yes' && (!!g.helps || (!!c && c.team === gid && c.status === 'accepted')); },
    apply: (gid, d) => change('guild_apply', { p_gid: gid, p_item: d }),
    // applications to a guild: its leader and the officers its leader named answer them (the server sends them to those people only)
    take: (gid, iid, ok) => change('guild_take', { p_gid: gid, p_iid: iid, p_ok: !!ok }),       // accepted: onto that guild's Members tab
    officer: (gid, pid, add) => change('guild_officer', { p_gid: gid, p_pid: pid, p_add: !!add }), // the leader makes one of its accepted members an officer, or a member again
    // The address of a guild's page (21 December 2026, Alfred: "put there /guildname instead of those numbers and letters"): its name
    // (sirius), with a tab (sirius?tab=news) and more (sirius?tab=members&m=...). A guild that is not on the site (yet) keeps
    // guild?g=its code; CONQUER is the front page. Plain text: in HTML it still needs esc()
    url: (g, tab, more) => {
      const id = typeof g === 'string' ? g : g && g.id; if (!id) return 'guilds'; if (id === 'conquer') return './';
      const s = slugs().get(id), q = new URLSearchParams(s ? {} : { g: id }); if (tab) q.set('tab', tab); Object.entries(more || {}).forEach(([k, v]) => q.set(k, v));
      const t = q.toString(); return (s || 'guild') + (t ? '?' + t : '');
    },
    // the guild whose page has this address (sirius), or null
    bySlug: (s) => { s = String(s || '').toLowerCase(); for (const [id, x] of slugs()) if (x === s) return find(id); return null; },
  };
  let slugsOf = null, slugMap = new Map();
  const slugs = () => { if (slugsOf !== snap) { slugsOf = snap; slugMap = window.SLUG ? SLUG.all(snap.guilds) : new Map(); } return slugMap; };   // worked out again only when new data came

  /* ───────── CONQUER's own players: apply, get accepted, then put up your own picture (TEAM.edit and TEAM.photo also work on a card in another guild) ───────── */
  const RANK = { leader: 'Guild leader', officer: 'Officer' }, order = (m) => (m.role === 'leader' ? 0 : m.role === 'officer' ? 1 : 2);
  const TEAM = {
    list: () => snap.players.filter((p) => p.status === 'accepted').map((p) => ({ ...p, rank: RANK[p.role] || 'Member' })).sort((a, b) => order(a) - order(b) || b.level - a.level || a.name.localeCompare(b.name)),
    officers: () => TEAM.list().filter((m) => m.role),
    waiting: () => snap.players.filter((p) => p.status === 'waiting'),
    apply: (d) => change('team_apply', { p_item: { name: d.name, level: d.level, job: d.job, play: d.play, want: d.want, msg: d.msg, guild: d.guild || '' } }), // the Discord name comes from the sign-in, not from the form
    edit: (d) => change('team_edit', { p_item: { name: d.name, level: d.level, job: d.job, play: d.play, want: d.want, msg: d.msg } }), // an accepted member's own card: they stay accepted
    answer: (pid, status) => change('team_answer', { p_pid: pid, p_status: status }),
    role: (pid, role) => change('team_role', { p_pid: pid, p_role: role }), // 'officer', or '' for a plain member; the server lets only our guild leader do it
    photo: async (pid, file) => { // file: their new picture, or '' to go back to the class art
      const old = (snap.players.find((p) => p.id === pid) || (snap.card && snap.card.id === pid && snap.card) || {}).photo; let url = '';
      if (file) { const up = await upload('me', file); if (up.bad) return up.bad; url = up.url; }
      const bad = await change('team_photo', { p_pid: pid, p_url: url }); if (!bad && !url && old) unload(old); return bad;
    },
  };

  /* ───────── guild wars ───────── */
  const alive = (w) => w.at > Date.now() || dayOf(w.at) === dayOf(Date.now()); // up until the end of its day
  const dress = (w) => { const A = find(w.a), B = w.foe ? { id: w.b, name: w.foe, status: 'approved', color: 'violet', logo: '', foe: true } : find(w.b); if (!A || !B || A.status !== 'approved' || B.status !== 'approved') return null; const [L, R] = B.home ? [B, A] : [A, B]; const star = w.spawn === 'lodestar' ? A : w.spawn === 'lodelight' ? B : null; return { ...w, A: L, B: R, title: `${L.name} vs ${R.name}`, home: !!(A.home || B.home), star, light: star && (star === A ? B : A) }; }; // star, light: who respawns at the Lodestar and who at the Lodelight (the asking guild chose)
  const pick = (status) => snap.wars.filter((w) => w.status === status && alive(w)).map(dress).filter(Boolean).sort((x, y) => x.at - y.at);
  const confirmed = () => pick('confirmed');
  const has = (w, gid) => w.a === gid || w.b === gid;
  // the rules a guild can tick when it asks for a war, in the guild leaders' own words
  const RULES = [['raid', 'No base raid.'], ['buffers', 'All base buffers and alts must surrender immediately to avoid a mass-killing raid.'], ['giveup', 'Give up RM are not allowed on their battlefield.'], ['glhunt', 'No GL hunt.'], ['fly', 'No fly.'], ['trashtalk', 'Strictly no trashtalk (emoticons are allowed).'], ['heal', 'No outsider resu/heal.'], ['buffs', 'Allowed outsider buffs.']];
  const past = () => (snap.past || []).map(dress).filter(Boolean).sort((x, y) => y.at - x.at); // wars of earlier days, newest first
  // the leaderboard: every guild on the site. Guilds with a result first, by wins, then fewer losses, then more draws
  const table = () => { const t = Object.fromEntries((snap.table || []).map((r) => [r.g, r])); return [HOME, ...snap.guilds.filter((g) => g.status === 'approved')].map((g) => { const r = t[g.id] || {}; return { g, w: r.w || 0, d: r.d || 0, l: r.l || 0 }; }).sort((x, y) => (y.w + y.d + y.l ? 1 : 0) - (x.w + x.d + x.l ? 1 : 0) || y.w - x.w || x.l - y.l || y.d - x.d || (y.g.home ? 1 : 0) - (x.g.home ? 1 : 0) || x.g.name.localeCompare(y.g.name)); };
  // A war against a guild that is not on this site (w.foe holds its name) is in the database like any other: its B side is made here,
  // with foe: true, and CONQUER's leader and officers report its result alone (db/schema.sql, war_result)
  const ahead = () => confirmed().filter((w) => !WAR.winner(w)); // every war still to come today or later, or under way: once its result is in, a war is over
  const upNext = () => { const all = ahead(); return all.find((w) => w.home) || all[0] || null; }; // ours first
  const WAR = {
    time, dayOf, hourText, date, clock, when, confirmed, ahead, next: upNext, has, esc,
    get: (wid) => confirmed().find((w) => w.id === wid) || past().find((w) => w.id === wid) || null,
    RULES, past, table,
    rules: (w) => RULES.filter(([k]) => (w.rules || []).includes(k)).map(([, t]) => t),
    span: (w) => (w.mins ? `${clock(w.at)} to ${clock(w.at + w.mins * 60000)}` : clock(w.at)), // 9 PM to 10 PM (a war put in by hand without its length only says when it starts)
    regroup: (w) => (w.regroup ? clock(w.at - w.regroup * 60000) : ''),                          // 8:30 PM
    started: (w) => w.at <= Date.now(),
    due: (gid) => [...confirmed(), ...past()].filter((w) => has(w, gid) && w.at <= Date.now() && w.at > Date.now() - 14 * 24 * H && !WAR.winner(w) && !WAR.said(w, gid)), // played, and this guild has not said who won yet
    said: (w, gid) => (w.won || {})[gid] || '',                                                   // what that guild's leader reported: a guild id, 'draw' or nothing yet
    winner: (w) => { const x = (w.won || {})[w.a]; return x && (x === (w.won || {})[w.b] || w.foe) ? x : ''; }, // counts once both leaders say the same (against a guild not on this site, CONQUER's word counts)
    mvpOf: (w, gid) => (w.mvp || {})[gid] || '',
    result: (wid, won) => change('war_result', { p_wid: wid, p_won: won }),
    link: (wid, gid) => change('war_link', { p_wid: wid, p_gid: gid }), // a war against a guild that was not on the site yet: it counts for that guild's page from now on (our staff)
    mvp: (wid, name, gid) => change('war_mvp', { p_wid: wid, p_name: name, ...(gid ? { p_gid: gid } : {}) }), // gid: the other side, only against a guild that is not on this site
    others: () => { const t = upNext(); return ahead().filter((w) => !t || w.id !== t.id); },
    // the newest guild war result, ours first: the news on the front page and on News and events. It stays there until a newer result
    // replaces it (Alfred, 2026-12-18: "it should always be like that after the war the result should be shown in news and front page")
    latest: () => { const l = [...confirmed(), ...past()].filter((w) => WAR.winner(w)).sort((x, y) => y.at - x.at); return l.find((w) => w.home) || l[0] || null; },
    told: (w) => { const x = WAR.winner(w); return !x ? '' : x === 'draw' ? 'Draw' : `${(w.A.id === x ? w.A : w.B).name} won`; }, // DEFIANT won
    waiting: (gid) => pick('waiting').filter((w) => w.b === gid), // they have to answer these
    sent: (gid) => pick('waiting').filter((w) => w.a === gid),
    ask: (d) => change('war_ask', { p_to: d.to, p_at: d.at, p_note: d.note || '', p_mins: d.mins || 60, p_regroup: d.regroup || 0, p_place: d.place || '', p_spawn: d.spawn || '', p_rules: d.rules || [] }),
    answer: (wid, status) => change('war_answer', { p_wid: wid, p_status: status }), // our staff's Delete war is 'declined'
    // Edit war (21 December 2026): our leader and officers change an announced war's day and hour, length, regroup, place, respawns and rules
    edit: (wid, d) => change('war_edit', { p_wid: wid, p_at: d.at, p_mins: d.mins, p_regroup: d.regroup, p_place: d.place, p_spawn: d.spawn, p_rules: d.rules }),
    players: (w, gid) => (w.players && w.players[gid]) || [],
    join: (wid, gid, names, hugot) => change('war_join', { p_wid: wid, p_gid: gid, p_names: names.map((x) => String(x).trim()).filter(Boolean), p_hugot: !!hugot }),
    leave: (wid, gid, name) => change('war_leave', { p_wid: wid, p_gid: gid, p_name: name }),
  };

  /* ───────── chat: everyone reads, approved guilds write, our staff can delete ───────── */
  /* ───────── photo walls: the Gallery page (our accepted members and our staff add photos, only our leader and officers remove them)
     and each guild's Photos tab (the same with that guild's own members, leader and officers) ───────── */
  const pathOf = (url) => url.slice(PICS.length).split('?')[0];
  const gname = () => 'g-' + [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const gfull = (r) => (r.bad === OFF || r.bad === SIGN || r.bad === ASBAD ? r.bad : 'That photo could not be saved. If you have shared a lot of photos already, ask an officer to remove an old one first.');
  // Like: on, or the like taken back. Shown at once, then told to the server (fn: news_like for a post, gallery_like for a photo, 21
  // December 2026). Answers '' or a sentence
  const likeIt = (fn) => async (id, on) => {
    if (AS) return ASBAD;
    const k = { on: !!on, done: Infinity }; likeNow.set(id, k); snap = withLikes(snap, -Infinity); ping();
    const r = await rpc(fn, { p_id: id, p_on: k.on }), bad = r.bad || (r.v ? String(r.v) : '');
    if (likeNow.get(id) === k) {
      if (!bad) k.done = Date.now();
      else { likeNow.set(id, { on: !k.on, done: Infinity }); snap = withLikes(snap, -Infinity); likeNow.delete(id); ping(); }   // not sent (no connection): back as it was, also when the look below fails too
    }
    load(); return bad;
  };
  const GALLERY = {
    list: () => snap.gallery.map(urls),
    // Like a photo (21 December 2026, Alfred: "allow people to like the photos in gallery"): as Like on a post
    like: likeIt('gallery_like'),
    // big and small: the photo and a small copy for the wall, both already made small enough to keep. title: what it shows (48
    // characters at most, 20 December 2026). team: another guild's id for its Photos tab (none: our Gallery page). Answers '' or a sentence
    add: async (big, small, w, h, title, team) => {
      const a = await upload(gname(), big); if (a.bad) return gfull(a);
      const b = await upload(gname(), small); if (b.bad) { unload(a.url); return gfull(b); }
      const bad = await change('gallery_add', { p_big: pathOf(a.url), p_small: pathOf(b.url), p_w: w, p_h: h, p_title: title || '', ...(team && team !== 'conquer' ? { p_team: team } : {}) });
      if (bad) { unload(a.url); unload(b.url); } return bad;
    },
    // Edit photo (20 December 2026): the member who shared it changes its title and, with pic ({ big, small, w, h }, made small enough
    // already), its picture. The new files go up first; once the site has them, the old two are deleted. Answers '' or a sentence
    edit: async (id, title, pic) => {
      if (!pic) return change('gallery_edit', { p_id: id, p_title: title });
      const p = [...snap.gallery, ...snap.guilds.flatMap((g) => g.photos || [])].find((x) => x.id === id && x.big);
      const a = await upload(gname(), pic.big); if (a.bad) return gfull(a);
      const b = await upload(gname(), pic.small); if (b.bad) { unload(a.url); return gfull(b); }
      const bad = await change('gallery_edit', { p_id: id, p_title: title, p_big: pathOf(a.url), p_small: pathOf(b.url), p_w: pic.w, p_h: pic.h });
      if (bad) { unload(a.url); unload(b.url); return bad; }
      if (p) { unload(PICS + p.big); unload(PICS + p.small); } return '';
    },
    // takes it off the page, then its two files out of the storage (the server lets our staff delete them once it is off the page)
    // (looked up fresh first: its sharer may just have put another picture in its place with Edit photo)
    drop: async (id) => { await load(); const p = [...snap.gallery, ...snap.guilds.flatMap((g) => g.photos || [])].find((x) => x.id === id && x.big); const bad = await change('gallery_drop', { p_id: id }); if (!bad && p) { unload(PICS + p.big); unload(PICS + p.small); } return bad; },
  };

  /* ───────── news posts (19 December 2026): CONQUER's News and events page ('conquer') and each guild's News and events tab (its id).
     Its leader and officers post them, with a title, some text and, if they want, a picture of their own; everyone reads them, and its
     members get a notification (the database makes it) ───────── */
  const NEWS = {
    // the pinned post first (20 December 2026: "pinned post will be on top of every post"), then the newest first
    list: (team) => { const l = ((!team || team === 'conquer' ? snap.news : (find(team) || {}).posts) || []).map((p) => (p.big && p.small ? urls(p) : p)); return [...l.filter((p) => p.pinned), ...l.filter((p) => !p.pinned)]; },
    can: (team) => { if (!team || team === 'conquer') return ME.boss(); const g = find(team); return !!g && !!g.helps && g.status === 'approved' && g.full === 'yes'; }, // may post and remove
    // d: { title, text } and, for a picture, big and small (already made small enough to keep) with the big one's w and h. Answers '' or a sentence
    add: async (team, d) => {
      const nm = () => 'n-' + [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('');
      const full = (r) => (r.bad === OFF || r.bad === SIGN || r.bad === ASBAD ? r.bad : 'That picture could not be saved. If you already have many pictures here, remove one first.');
      let big = '', small = '';
      if (d.big && d.small) {
        const a = await upload(nm(), d.big); if (a.bad) return full(a);
        const b = await upload(nm(), d.small); if (b.bad) { unload(a.url); return full(b); }
        big = pathOf(a.url); small = pathOf(b.url);
      }
      const bad = await change('news_add', { p_team: team || 'conquer', p_title: d.title, p_text: d.text, p_big: big, p_small: small, p_w: big ? d.w || 0 : 0, p_h: big ? d.h || 0 : 0 });
      if (bad && big) { unload(PICS + big); unload(PICS + small); } return bad;
    },
    // takes it off the page, then its picture out of the storage (the server lets whoever removed it delete the files once it is off)
    drop: async (id) => { const p = [...(snap.news || []), ...snap.guilds.flatMap((g) => g.posts || [])].find((x) => x.id === id && x.big); const bad = await change('news_drop', { p_id: id }); if (!bad && p) { unload(PICS + p.big); unload(PICS + p.small); } return bad; },
    // corrects its title and text (20 December 2026: the three dots, Edit post); the picture stays. Answers '' or a sentence
    edit: (id, title, text) => change('news_edit', { p_id: id, p_title: title, p_text: text }),
    // Pin post (on) or Unpin post. One pinned post a guild: the server unpins the one before. Answers '' or a sentence
    pin: (id, on) => change('news_pin', { p_id: id, p_on: !!on }),
    // Like (20 December 2026): on, or the like taken back. Shown at once, then told to the server. Answers '' or a sentence
    like: likeIt('news_like'),
    // comments under a post: write one, correct your own, delete your own (its guild's leader and officers delete any). '' or a sentence
    comment: (id, text) => change('news_comment', { p_id: id, p_text: text }),
    fixComment: (cid, text) => change('comment_edit', { p_cid: cid, p_text: text }),
    dropComment: (cid) => change('comment_drop', { p_cid: cid }),
  };

  /* ───────── notifications: what happened that this person should hear about (the database makes them, db/schema.sql section 5) ───────── */
  const NOTE = {
    list: () => (snap.notes || []).filter((n) => n.at <= Date.now()),   // a war's "report who won" comes a day early and shows from the war's start
    // read at once on this device (also in the copy the next page starts from), then told to the server
    read: async (ids) => {
      if (AS) return '';
      const set = new Set(ids); let hit = false;
      snap.notes = (snap.notes || []).map((n) => { if (!set.has(n.id) || n.read) return n; hit = true; readNow.set(n.id, { at: n.at, done: Infinity }); return { ...n, read: true }; }); if (!hit) return '';
      const kept = ls.get(CKEY); if (kept && kept.data) { kept.data.notes = snap.notes; ls.set(CKEY, kept); } ping();
      const r = await rpc('note_read', { p_ids: [...set] }, false, true), bad = r.bad || (r.v ? String(r.v) : '');
      set.forEach((id) => { const k = readNow.get(id); if (k) { if (bad) readNow.delete(id); else k.done = Date.now(); } });
      if (bad) load(); // not saved: the bell shows what the server has
      return bad;
    },
  };

  /* ───────── the Market (31 December 2026): what players sell in the game. Everyone signed in sells and buys; js/market.js shows it ───────── */
  const goods = (k) => (((snap.market || {})[k]) || []).map((m) => (m.big && m.small ? urls(m) : m));
  const MARKET = {
    merch: () => (snap.market || {}).merch || '',   // the signed-in person: 'yes' has the Merchant badge, 'no' may have it, 'guild' is in a guild
    merchant: (on) => change('merchant_set', { p_on: !!on }),
    list: () => goods('list').filter((m) => m.ends > Date.now()), own: () => goods('own'),   // own: with who wants each item, for its seller only
    get: (id) => MARKET.list().find((m) => m.id === id) || null,
    // id: '' for a new item. d: { item, price, start, days, ign, dc, fb, about } and, for a picture, big and small (made small enough already), w, h. Answers '' or a sentence
    put: async (id, d) => {
      const nm = () => 'm-' + gname().slice(2), full = (r) => (r.bad === OFF || r.bad === SIGN || r.bad === ASBAD ? r.bad : 'That picture could not be saved. Try another one, or leave it out.');
      let big = '', small = ''; const old = id && d.big ? (((snap.market || {}).own) || []).find((m) => m.id === id) : null;
      if (d.big && d.small) {
        const a = await upload(nm(), d.big); if (a.bad) return full(a);
        const b = await upload(nm(), d.small); if (b.bad) { unload(a.url); return full(b); }
        big = pathOf(a.url); small = pathOf(b.url);
      }
      const bad = await change('market_put', { p_id: id || '', p_item: d.item, p_price: d.price, p_start: d.start || 0, p_days: d.days, p_ign: d.ign, p_dc: d.dc || '', p_fb: d.fb || '', p_about: d.about || '', p_big: big, p_small: small, p_w: d.w || 0, p_h: d.h || 0 });
      if (bad) { if (big) { unload(PICS + big); unload(PICS + small); } } else if (old && old.big) { unload(PICS + old.big); unload(PICS + old.small); }
      return bad;
    },
    offer: (id, kind, amount, ign, dc) => change('market_offer', { p_id: id, p_kind: kind, p_amount: amount, p_ign: ign, p_dc: dc || '' }),   // kind: 'buy' or 'bid'
    // ratings (1 January 2027): only the one the seller sold to rates, one for each sale. rate: the signed-in person's own stars. bought: what they may rate
    rate: () => (snap.market || {}).rate || { avg: 0, n: 0 }, bought: () => (snap.market || {}).bought || [],
    give: (id, stars, text) => change('market_rate', { p_id: id, p_stars: stars, p_text: text || '' }), ungive: (id) => change('market_unrate', { p_id: id }),
    ratings: async (id) => { const r = await rpc('market_ratings', { p_id: id || '' }); return Array.isArray(r.v) ? r.v : null; },   // the seller of this item, newest first; null: could not be read
    unoffer: (oid) => change('market_unoffer', { p_id: oid }),
    // sold, or taken off: it leaves the Market, then its two picture files leave the storage
    sold: (id, offer) => away('market_sold', id, { p_offer: offer || '' }), off: (id) => away('market_off', id),
  };
  const away = async (fn, id, more) => { const k = snap.market || {}, m = [...(k.own || []), ...(k.list || [])].find((x) => x.id === id), bad = await change(fn, { p_id: id, ...more }); if (!bad && m && m.big) { unload(PICS + m.big); unload(PICS + m.small); } return bad; };

  /* ───────── sponsors (1 January 2027): js/sponsors.js shows them ───────── */
  const SPONSOR = {
    list: () => (snap.sponsors || {}).list || [], asks: () => (snap.sponsors || {}).asks || [], mine: () => (snap.sponsors || {}).mine || null,   // asks: for our leader and officers only
    ask: (name, via, msg) => change('sponsor_ask', { p_name: name, p_via: via, p_msg: msg || '' }),   // via: 'penya' or 'gcash'
    yes: (id) => change('sponsor_yes', { p_id: id }), off: (id) => change('sponsor_off', { p_id: id }),
  };

  const CHAT = {
    list: () => snap.chat.map((m) => ({ ...m, guild: find(m.from) })),
    say: (text) => change('chat_say', { p_text: text }),
    drop: (cid) => change('chat_drop', { p_cid: cid }),
  };
  return { STORE, WAR, GUILD, CHAT, TEAM, ME, GALLERY, NOTE, NEWS, MARKET, SPONSOR };
})();
