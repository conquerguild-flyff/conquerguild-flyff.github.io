// The class art and the three guide pages, drawn from the game data in data.js. The same file serves twice:
// tools/build.js writes the guides into the HTML with it (so they can be read before, and without, any script),
// and pages.js uses it for the class art on every page and to draw the dungeon list again when the level slider moves.
const VIEWS = ((C) => {
  const { classes, jobs, dungeons } = C;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // how each character sits on its panel: size, then nudges so the face lands in the middle
  const FIG = { knight: [1.02, -8, 4], blade: [1.02, -7, 0], ranger: [0.98, 2, -6], jester: [1, -2, 0], elementor: [1, 3, 0], psykeeper: [1, 0, 0], billposter: [1, -7, 0], ringmaster: [1, -3, 0], templar: [1, 0, 0], slayer: [1, 2, 0], crackshooter: [1, 0, 0], harlequin: [1, 2, 0], arcanist: [1, -9, 0], mentalist: [1, 0, 0], forcemaster: [1, 0, 0], seraph: [1, 5, 0], mercenary: [1, 0, 0], acrobat: [1, -5, 0], assist: [0.665, -12, 0], magician: [1, 9, 0], vagrant: [1, 6, 0] };
  const fig = (id, lazy = true) => { const k = FIG[id] ? id : 'vagrant', [s, x, y] = FIG[k]; return `<img class="fig" src="img/c/${k}.webp" alt="${(jobs[k] || jobs.vagrant).name}, Flyff Universe class artwork" draggable="false"${lazy ? ' loading="lazy"' : ''} style="--fs:${s};--fx:${x}%;--fy:${y}%">`; };
  const icon = (id) => `<img src="img/i/${id}.png" width="64" height="64" alt="">`;

  // which class to pick: one card per class with its numbers as bars
  const m = (label, v, max, txt, col) => `<div><span>${label}</span><i style="--v:${(v / max) * 100};--m:${col}"></i><b>${txt}</b></div>`;
  const classCards = () => classes.map((c) => `<article class="stat"><div class="panel ${c.color}">${fig(c.id)}</div><div><h2 class="tall">${c.name}</h2><p class="role">${c.role}. ${c.weapon}.</p><p class="line">${c.line}</p></div><div class="meters">${m('HP per level', c.hp, 40, c.hp, 'var(--violet)')}${m('Attack speed', c.speed, 87, c.speed, 'var(--orchid)')}${m('Critical rate', c.crit, 4, 'x' + c.crit, 'var(--silver)')}${m('Block', c.block, 1.2, 'x' + c.block, 'var(--pale)')}</div></article>`).join('');

  // job changes by level: the four paths, each splitting in two at level 60
  const node = (id, t, small) => `<div class="node t${t}">${icon(id)}<div><b class="tall" style="--n:${jobs[id].name.length}">${jobs[id].name}</b><small>${small}</small></div></div>`;
  const tree = () => ['mercenary', 'acrobat', 'magician', 'assist'].map((f) => { const two = classes.filter((c) => c.from === f); return `<div class="branch">${node(f, 1, 'Level 15 to 60')}<div class="pair">${two.map((c) => node(c.id, 2, 'Level 60 to 165')).join('')}</div><div class="pair">${two.map((c) => node(c.next, 3, 'Level 165 to 190')).join('')}</div></div>`; }).join('');

  // dungeons by level: everything open at that level, in three groups, and what opens next
  const LEVEL = 75; // where the slider starts
  const wait = (h) => (h >= 168 ? 'once a week' : h === 1 ? 'again after 1 hour' : `again after ${h} hours`);
  const who = { partyorsolo: 'Party or solo', party: 'Party', solo: 'Solo', guild: 'Guild only', guildorsolo: 'Guild or solo' };
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const card = (d) => `<article class="dcard ${/guild/.test(d.who) ? 'guild' : ''}"><h3 class="tall">${esc(d.name)}</h3><p>${cap(d.diff.join(', '))}. Level ${d.min} to ${d.max}.<br>${who[d.who]}, ${wait(d.wait)}.</p></article>`;
  const dungeonList = (l) => {
    const can = dungeons.filter((d) => l >= d.min && l <= d.max);
    // "solo" and "party" versions of the same floor read as one line
    const merged = []; can.forEach((d) => { const t = merged.find((x) => x.name === d.name && x.min === d.min && x.max === d.max && /^(solo|party)$/.test(x.who) && /^(solo|party)$/.test(d.who)); if (t) t.who = 'partyorsolo'; else merged.push({ ...d }); });
    const guild = merged.filter((d) => /guild/.test(d.who)), boss = merged.filter((d) => !/guild/.test(d.who) && d.wait === 24), hour = merged.filter((d) => d.wait === 1);
    const next = dungeons.filter((d) => d.min > l && d.diff[0] !== 'story').sort((a, b) => a.min - b.min)[0];
    return [['Dungeons', hour], ['Daily runs and bosses', boss], ['With the guild', guild]].filter(([, x]) => x.length).map(([t, x]) => `<h2 class="tall gh">${t}</h2><div class="dun">${x.map(card).join('')}</div>`).join('') + (next ? `<p class="note">Next to open: ${esc(next.name)} (${next.diff[0]}) at level ${next.min}.</p>` : '');
  };

  return { fig, icon, classCards, tree, dungeonList, LEVEL };
})(typeof CONQUER !== 'undefined' ? CONQUER : require('./data.js'));
if (typeof module !== 'undefined') module.exports = VIEWS;
