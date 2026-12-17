// Guild wars: requests from other guild leaders, and the ones CONQUER's leader confirmed.
// PREVIEW: everything is kept in this browser only. When the site gets its database, only this file changes.
const WAR = (() => {
  const KEY = 'conquer-wars', H = 36e5, DAY = 24 * H;
  const M = { timeZone: 'Asia/Manila' };
  let mem = null; // used when the browser blocks storage
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { wars: [] }; } catch { return mem || { wars: [] }; } };
  const write = (s) => { mem = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* kept in memory */ } document.dispatchEvent(new Event('wars')); };
  window.addEventListener('storage', (e) => { if (e.key === KEY) document.dispatchEvent(new Event('wars')); });

  // '2026-12-26' and 20 is 8 PM that day in the Philippines
  const time = (day, hour) => { const [y, m, d] = day.split('-').map(Number); return Date.UTC(y, m - 1, d, hour) - 8 * H; };
  const dayOf = (at) => new Date(at + 8 * H).toISOString().slice(0, 10);
  const hourText = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
  const date = (at, o) => new Date(at).toLocaleDateString('en-US', { ...M, ...(o || { weekday: 'long', month: 'long', day: 'numeric' }) });
  const clock = (at) => hourText(new Date(at + 8 * H).getUTCHours());
  const when = (at) => `${date(at)}, ${clock(at)} Philippine time`;

  // shown until the first real war is confirmed, so the announcement can be seen
  const example = () => { const p = new Date(Date.now() + 8 * H); let add = (6 - p.getUTCDay() + 7) % 7; if (add < 2) add += 7; return { id: 'example', example: true, status: 'confirmed', guild: 'Rival Guild', leader: 'Their leader', discord: 'example', note: '', at: time(dayOf(Date.now() + add * DAY), 20) }; };

  // a war stays up until the end of its day, so it does not vanish the minute it starts
  const alive = (w) => w.at > Date.now() || dayOf(w.at) === dayOf(Date.now());
  const all = () => read().wars;
  const confirmed = () => {
    const s = read(), real = s.wars.filter((w) => w.status === 'confirmed' && alive(w)).sort((a, b) => a.at - b.at);
    return real.length || s.hideExample ? real : [example()];
  };
  return {
    time, dayOf, hourText, date, clock, when, confirmed,
    next: () => confirmed()[0] || null,
    waiting: () => all().filter((w) => w.status === 'waiting' && alive(w)).sort((a, b) => a.at - b.at),
    ask: (w) => { const s = read(); s.wars.push({ ...w, id: 'w' + Date.now(), status: 'waiting' }); write(s); },
    answer: (id, status) => {
      const s = read();
      if (id === 'example') { s.hideExample = true; write(s); return ''; }
      const w = s.wars.find((x) => x.id === id); if (!w) return 'That request is gone. Reload the page.';
      const clash = status === 'confirmed' && s.wars.find((x) => x.id !== id && x.status === 'confirmed' && dayOf(x.at) === dayOf(w.at));
      if (clash) return `You already confirmed a war with ${clash.guild} that day.`;
      w.status = status; write(s); return '';
    },
    esc: (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
  };
})();
