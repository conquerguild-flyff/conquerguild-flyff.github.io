// Everything the site remembers: our players, guilds, guild wars, the chat, and who is looking.
// PREVIEW: it is all kept in this browser only. When the site gets its database, only this file changes.
// Every change returns '' when it worked, or a sentence to show when it did not.
const { WAR, GUILD, CHAT, TEAM, ME } = (() => {
  const KEY = 'conquer-site', H = 36e5, DAY = 24 * H, M = { timeZone: 'Asia/Manila' };
  const HUGOT = 5; // players a guild may pull in from outside, per war
  const FULL = 'This device has no room left for more pictures. Remove one first.';
  const blank = () => ({ guilds: [], wars: [], chat: [], players: [], me: 'visitor', hide: false });
  let mem = null, now = null; // mem: used when the browser blocks storage. now: the copy in use, read again after another tab changes it
  const load = () => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return mem || blank(); } };
  const read = () => now || (now = load());
  const ping = () => document.dispatchEvent(new Event('store'));
  const write = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { if (/quota/i.test(e.name)) { now = null; return FULL; } mem = s; } now = s; ping(); return ''; };
  const again = () => { now = null; ping(); };
  window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) again(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) again(); });
  let n = 0; const id = (p) => p + Date.now().toString(36) + (n++).toString(36);
  const cut = (t, l) => String(t || '').trim().slice(0, l);

  /* ───────── time: '2026-12-26' and 20 is 8 PM that day in the Philippines ───────── */
  const time = (day, hour) => { const [y, m, d] = day.split('-').map(Number); return Date.UTC(y, m - 1, d, hour) - 8 * H; };
  const dayOf = (at) => new Date(at + 8 * H).toISOString().slice(0, 10);
  const hourText = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
  const date = (at, o) => new Date(at).toLocaleDateString('en-US', { ...M, ...(o || { weekday: 'long', month: 'long', day: 'numeric' }) });
  const clock = (at) => hourText(new Date(at + 8 * H).getUTCHours());
  const when = (at) => `${date(at)}, ${clock(at)} Philippine time`;

  /* ───────── examples: shown until the first real guild is approved ───────── */
  const HOME = { id: 'conquer', name: 'CONQUER', home: true, status: 'approved', full: 'yes', color: 'violet', logo: 'img/logo-l.webp', leader: '', about: 'The guild that runs this site.' };
  const EX = [
    { id: 'ex-rival', example: true, status: 'approved', full: '', name: 'Rival Guild', leader: 'Their leader', discord: 'example', color: 'violet', logo: '', about: 'An example of the page every guild starts with: a name, a logo, the leader, a few words, and their guild wars.' },
    { id: 'ex-full', example: true, status: 'approved', full: 'yes', name: 'Sample Guild', leader: 'Their leader', discord: 'example', color: 'ember', banner: 'dragon', logo: '', about: 'An example of the full page, after CONQUER unlocks it: own colour and banner, members, news, photos and an apply form.',
      members: [['Player one', 'templar', 186], ['Player two', 'seraph', 181], ['Player three', 'arcanist', 174], ['Player four', 'ranger', 148], ['Player five', 'jester', 131], ['Player six', 'blade', 96]].map(([name, job, level], i) => ({ id: 'm' + i, name, job, level })),
      posts: [{ id: 'p1', title: 'We are looking for a war', text: 'Any guild on this site can pick a day with us on the calendar.', at: Date.now() - 2 * DAY }],
      photos: [['arena', 'Arena fight'], ['colosseum', 'Colosseum'], ['ankou_2', 'Ankou']].map(([f, t]) => ({ id: f, src: `img/g/${f}-s.webp`, alt: t })) },
  ];
  const exWars = () => {
    const p = new Date(Date.now() + 8 * H); let add = (6 - p.getUTCDay() + 7) % 7; if (add < 2) add += 7;
    const at = (d, h) => time(dayOf(Date.now() + d * DAY), h), side = (names, hug) => names.map((name, i) => ({ name, hugot: i >= names.length - hug }));
    return [
      { id: 'ex-war', example: true, status: 'confirmed', a: 'ex-rival', b: 'conquer', note: '', at: at(add, 20), players: { conquer: side(['Habagat', 'Mayari', 'Lakan', 'Sinag', 'Kidlat', 'Tala', 'Silakbo', 'Hiraya'], 2), 'ex-rival': side(['Player one', 'Player two', 'Player three', 'Player four', 'Player five', 'Player six', 'Player seven'], 3) } },
      { id: 'ex-war2', example: true, status: 'confirmed', a: 'ex-rival', b: 'ex-full', note: '', at: at(add + 1, 21), players: { 'ex-full': side(['Player one', 'Player two', 'Player three', 'Player four'], 1), 'ex-rival': side(['Player one', 'Player two', 'Player three', 'Player five', 'Player six'], 2) } },
    ];
  };
  const showEx = (s) => !s.hide && !s.guilds.some((g) => g.status === 'approved');

  /* ───────── who is looking: 'visitor', 'conquer' (our leader), the id of a guild (its leader) or of a player ───────── */
  const find = (s, gid) => (gid === 'conquer' ? HOME : s.guilds.find((g) => g.id === gid && g.status !== 'removed') || EX.find((g) => g.id === gid) || null);
  const meId = (s = read()) => (s.me === 'conquer' || s.guilds.some((g) => g.id === s.me && g.status !== 'removed' && g.status !== 'declined') || s.players.some((p) => p.id === s.me && p.status !== 'declined') ? s.me : 'visitor');
  const can = (s = read()) => { const g = find(s, meId(s)); return !!g && g.status === 'approved'; };
  const boss = (s = read()) => meId(s) === 'conquer';
  const ONLY = "Only CONQUER's leader can do that.", OWN = 'Only the leader of that guild can do that.';
  const ME = {
    id: () => meId(), boss: () => boss(), can: () => can(), guild: () => find(read(), meId()),
    set: (v) => write({ ...read(), me: v }),
    choices: () => read().guilds.filter((g) => g.status === 'approved' || g.status === 'waiting'),
    player: () => { const s = read(); return s.players.find((p) => p.id === meId(s)) || null; }, players: () => read().players.filter((p) => p.status !== 'declined'),
  };

  /* ───────── guilds ───────── */
  const KINDS = { members: 200, posts: 50, photos: 8, people: 200 };
  const edit = (gid, free, fn) => { // only that guild's leader, and only once the full page is unlocked unless the change is free
    const s = read(), g = s.guilds.find((x) => x.id === gid); if (!g || g.status === 'removed') return 'That guild is not on the site any more.';
    if (meId(s) !== gid) return OWN; if (!free && g.full !== 'yes') return 'That part is still locked.';
    const bad = fn(g, s); return bad || write(s);
  };
  const GUILD = {
    HOME, HUGOT,
    get: (gid) => find(read(), gid),
    list: () => { const s = read(); return showEx(s) ? EX : s.guilds.filter((g) => g.status === 'approved'); },
    waiting: () => read().guilds.filter((g) => g.status === 'waiting'),
    asking: () => read().guilds.filter((g) => g.status === 'approved' && g.full === 'asked'),
    add: (d) => { // real site: only a signed-in Discord account may add a guild, and it becomes that guild's leader
      const s = read(), name = cut(d.name, 24).replace(/\s+/g, ' '), same = (x) => x.toLowerCase() === name.toLowerCase();
      if (!name) return { bad: 'Type the name of your guild.' };
      if (same('CONQUER') || s.guilds.some((g) => same(g.name) && (g.status === 'approved' || g.status === 'waiting'))) return { bad: 'A guild with that name is already here.' };
      const g = { id: id('g'), name, leader: cut(d.leader, 16), discord: cut(d.discord, 40), about: cut(d.about, 240), logo: d.logo || '', status: 'waiting', full: '', color: 'violet', banner: '', members: [], posts: [], photos: [], people: [], at: Date.now() };
      s.guilds.push(g); s.me = g.id; const bad = write(s); return bad ? { bad } : { id: g.id };
    },
    answer: (gid, status) => { const s = read(); if (!boss(s)) return ONLY; const g = s.guilds.find((x) => x.id === gid); if (gid.startsWith('ex-')) { s.hide = true; return write(s); } if (!g) return 'That guild is gone. Reload the page.'; g.status = status; return write(s); },
    unlock: (gid, yes) => { const s = read(); if (!boss(s)) return ONLY; const g = s.guilds.find((x) => x.id === gid); if (!g) return 'That guild is gone. Reload the page.'; g.full = yes ? 'yes' : ''; return write(s); },
    ask: (gid) => edit(gid, true, (g) => { if (g.status !== 'approved') return "CONQUER's leader has to approve your guild first."; if (!g.full) g.full = 'asked'; }),
    save: (gid, d) => edit(gid, true, (g) => { g.leader = cut(d.leader, 16) || g.leader; g.discord = cut(d.discord, 40) || g.discord; g.about = cut(d.about, 240); if (d.logo) g.logo = d.logo; }),
    look: (gid, d) => edit(gid, false, (g) => { if (d.color) g.color = d.color; if (d.banner) g.banner = d.banner; }),
    put: (gid, kind, d) => edit(gid, false, (g) => { if (g[kind].length >= KINDS[kind]) return `There is room for ${KINDS[kind]} here. Remove one first.`; g[kind].unshift({ ...d, id: id('i'), at: Date.now() }); }),
    drop: (gid, kind, iid) => edit(gid, false, (g) => { g[kind] = g[kind].filter((x) => x.id !== iid); }),
    apply: (gid, d) => { if (gid.startsWith('ex-')) return 'This is an example guild, so nobody would read it.'; const s = read(), g = s.guilds.find((x) => x.id === gid); if (!g || g.status !== 'approved' || g.full !== 'yes') return 'This guild is not taking applications here.'; g.people.unshift({ id: id('a'), name: cut(d.name, 16), job: d.job, level: d.level, discord: cut(d.discord, 40), msg: cut(d.msg, 300), at: Date.now() }); return write(s); },
  };

  /* ───────── CONQUER's own players: apply, get accepted, then put up your own picture ───────── */
  const RANKS = ['Master', 'Kingpin', 'Captain', 'Supporter', 'Rookie'];
  const TEAM = {
    // the names in data.js, then everyone our leader accepted
    list: () => [...CONQUER.members.map((m) => ({ ...m, id: 'x-' + m.name.toLowerCase(), photo: '' })), ...read().players.filter((p) => p.status === 'accepted').map((p) => ({ id: p.id, name: p.name, job: p.job, level: p.level, rank: 'Rookie', photo: p.photo }))].sort((a, b) => RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank) || b.level - a.level),
    officers: () => TEAM.list().filter((m) => RANKS.indexOf(m.rank) < 3),
    waiting: () => read().players.filter((p) => p.status === 'waiting'),
    apply: (d) => { // real site: only a signed-in Discord account may apply, and the Discord name comes from that sign-in, not from the form
      const s = read(), me = meId(s), name = cut(d.name, 16), mine = s.players.find((p) => p.id === me);
      if (!name) return 'Type your in-game name so we know who to invite.'; if (mine && mine.status === 'accepted') return 'You are already in CONQUER.';
      if (s.players.some((p) => p !== mine && p.status !== 'declined' && p.name.toLowerCase() === name.toLowerCase())) return 'Someone already applied with that name.';
      const p = { name, level: d.level, job: d.job, discord: cut(d.discord, 40), play: d.play, want: d.want, msg: cut(d.msg, 600), at: Date.now(), status: 'waiting', photo: '' };
      if (mine) Object.assign(mine, p); else { p.id = id('p'); s.players.push(p); s.me = p.id; } return write(s); // sending again replaces your waiting application
    },
    answer: (pid, status) => { const s = read(); if (!boss(s)) return ONLY; const p = s.players.find((x) => x.id === pid); if (!p) return 'That application is gone. Reload the page.'; p.status = status; return write(s); },
    photo: (pid, url) => { const s = read(), p = s.players.find((x) => x.id === pid); if (!p || meId(s) !== pid) return 'Only that player can change this picture.'; if (p.status !== 'accepted') return 'You can add a picture once you are accepted.'; p.photo = url; return write(s); },
  };

  /* ───────── guild wars ───────── */
  const alive = (w) => w.at > Date.now() || dayOf(w.at) === dayOf(Date.now()); // up until the end of its day
  const dress = (s, w) => { const A = find(s, w.a), B = find(s, w.b); if (!A || !B || A.status !== 'approved' || B.status !== 'approved') return null; const [L, R] = B.home ? [B, A] : [A, B]; return { ...w, A: L, B: R, title: `${L.name} vs ${R.name}`, home: !!(A.home || B.home) }; };
  const pick = (s, status) => s.wars.filter((w) => w.status === status && alive(w)).map((w) => dress(s, w)).filter(Boolean).sort((x, y) => x.at - y.at);
  const confirmed = () => { const s = read(); return showEx(s) ? exWars().map((w) => dress(s, w)) : pick(s, 'confirmed'); };
  const has = (w, gid) => w.a === gid || w.b === gid;
  const clash = (s, day, a, b, not) => pick(s, 'confirmed').find((w) => w.id !== not && dayOf(w.at) === day && (has(w, a) || has(w, b)));
  const next = () => { const all = confirmed(); return all.find((w) => w.home) || all[0] || null; };
  const mine = (gid, wid, fn) => { const s = read(), w = s.wars.find((x) => x.id === wid); if (meId(s) !== gid || !can(s)) return OWN; if (!w || w.status !== 'confirmed' || !has(w, gid)) return 'That list is closed.'; w.players = w.players || {}; w.players[gid] = w.players[gid] || []; const bad = fn(w.players[gid], w); return bad || write(s); };
  const WAR = {
    time, dayOf, hourText, date, clock, when, confirmed, next, has,
    get: (wid) => confirmed().find((w) => w.id === wid) || null,
    others: () => { const t = next(); return confirmed().filter((w) => w.id !== t.id); },
    waiting: (gid) => pick(read(), 'waiting').filter((w) => w.b === gid), // they have to answer these
    sent: (gid) => pick(read(), 'waiting').filter((w) => w.a === gid),
    ask: (d) => {
      const s = read(), a = meId(s), to = find(s, d.to), day = dayOf(d.at);
      if (!can(s)) return 'Only guilds on this site can ask for a war.';
      if (!to || to.example || to.status !== 'approved' || d.to === a) return 'Pick a guild to fight.';
      if (day <= dayOf(Date.now())) return 'That day has passed. Pick another one.';
      const c = clash(s, day, a, d.to); if (c) return `${dress(s, c).title} is already confirmed that day.`;
      if (pick(s, 'waiting').some((w) => has(w, a) && has(w, d.to) && dayOf(w.at) === day)) return 'There is already a request between you two for that day.';
      s.wars.push({ id: id('w'), a, b: d.to, at: d.at, note: cut(d.note, 300), status: 'waiting', players: {} }); return write(s);
    },
    answer: (wid, status) => {
      const s = read(), me = meId(s);
      if (wid.startsWith('ex-')) { if (!boss(s)) return ONLY; s.hide = true; return write(s); }
      const w = s.wars.find((x) => x.id === wid); if (!w) return 'That request is gone. Reload the page.';
      if (status === 'confirmed') {
        if (me !== w.b || !can(s)) return 'Only the guild that was asked can confirm.';
        const c = clash(s, dayOf(w.at), w.a, w.b, wid); if (c) return `${dress(s, c).title} is already confirmed that day.`;
      } else if (!has(w, me) && !boss(s)) return 'Only the two guilds can do that.';
      w.status = status; return write(s);
    },
    players: (w, gid) => (w.players && w.players[gid]) || [],
    join: (wid, gid, names, hugot) => mine(gid, wid, (list, w) => {
      const other = w.players[w.a === gid ? w.b : w.a] || [], same = (x, y) => x.name.toLowerCase() === y.toLowerCase();
      const add = [...new Set(names.map((x) => cut(x, 16)).filter(Boolean))]; if (!add.length) return 'Type at least one name.';
      const twice = add.find((x) => list.some((y) => same(y, x))), theirs = add.find((x) => other.some((y) => same(y, x)));
      if (twice) return `${twice} is already on your list.`; if (theirs) return `${theirs} is already on the other guild's list.`;
      const left = HUGOT - list.filter((x) => x.hugot).length; if (hugot && add.length > left) return left > 0 ? `You have ${left} hugot left, and that is ${add.length} names.` : `You already have ${HUGOT} hugot. That is the limit.`;
      add.forEach((name) => list.push({ name, hugot: !!hugot }));
    }),
    leave: (wid, gid, name) => mine(gid, wid, (list) => { const i = list.findIndex((x) => x.name === name); if (i >= 0) list.splice(i, 1); }),
    esc: (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
  };

  /* ───────── chat: everyone reads, approved guilds write, our leader can delete ───────── */
  const CHAT = {
    list: () => { const s = read(); return s.chat.length || !showEx(s) ? s.chat.map((m) => ({ ...m, guild: find(s, m.from) })) : [{ id: 'ex-chat', example: true, from: 'ex-rival', by: 'Rival Guild', at: Date.now() - 4 * 60e3, text: 'Good fight last week. Same time this Saturday?', guild: EX[0] }]; },
    say: (text) => { const s = read(), g = find(s, meId(s)), t = cut(text, 200); if (!can(s)) return 'Only approved guilds can write here.'; if (!t) return 'Type a message first.'; s.chat.push({ id: id('c'), from: g.id, by: g.home ? 'CONQUER' : `${g.leader}, ${g.name}`, at: Date.now(), text: t }); s.chat = s.chat.slice(-100); return write(s); },
    drop: (cid) => { const s = read(); if (!boss(s)) return ONLY; s.chat = s.chat.filter((m) => m.id !== cid); return write(s); },
  };
  return { WAR, GUILD, CHAT, TEAM, ME };
})();
