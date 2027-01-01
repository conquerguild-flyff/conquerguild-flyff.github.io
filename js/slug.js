// The short address of a guild's page (Alfred, 2026-12-21: "put there /guildname instead of those numbers and letters ... so they
// can easily see if what guild is that url"): conquerguild-flyff.github.io/sirius instead of guild?g=g7ae85162d06d.
// Made from the guild's name in the same way here, in the browser, and in the job on the guild's GitHub that writes a page for each
// guild (.github/scripts/guild-pages.js, also run by tools/publish.js), so the links and the pages always agree.
//   DEFIANT -> defiant, DØPΣST -> dopest, Lakan Brotherhood -> lakan-brotherhood. Letters that only look like Latin ones count as them
//   (Σ is an E, Ø an O). A name with no such letters keeps the guild's code. A name that is already a page of the site gets -guild
//   (Members -> members-guild). Two guilds with the same address: the one on the site first keeps it, the next gets -2, then -3.
(function (root) {
  const LOOK = {};
  [['ΑαΛλΔδАа', 'a'], ['ΒβВв', 'b'], ['Сс', 'c'], ['ĐđÐðДд', 'd'], ['ΣσςΕεΞξЕеЁёЄє', 'e'], ['ΗНн', 'h'], ['ΙιıІі', 'i'], ['ΚκКк', 'k'], ['Łł', 'l'], ['ΜμМм', 'm'],
    ['ΝηΠπИи', 'n'], ['ØøΟοΘθΦφΩωОо', 'o'], ['ΡρРр', 'p'], ['Яя', 'r'], ['ΤτТт', 't'], ['ν', 'v'], ['Шш', 'w'], ['ΧχХх', 'x'], ['ΥυγΨψУу', 'y'], ['Ζζ', 'z']]
    .forEach(([l, to]) => { for (const c of l) LOOK[c] = to; });
  Object.assign(LOOK, { Æ: 'ae', æ: 'ae', Œ: 'oe', œ: 'oe', ß: 'ss', Þ: 'th', þ: 'th' });
  // the pages and folders of the site (and CONQUER itself): a guild's address never takes their place
  const TAKEN = ['index', 'members', 'guilds', 'guild', 'events', 'gallery', 'guides', 'guide-classes', 'guide-jobs', 'guide-dungeons', 'war', 'rankings', 'match', 'leader',
    'apply', 'add-guild', 'market', 'my-listings', 'support', 'sponsors', '404', 'css', 'js', 'img', 'fonts', 'logo', 'sitemap', 'robots', 'llms', 'site', 'apple-touch-icon', 'favicon', 'guild-pages', 'conquer'];
  // a name of single letters with spaces between them is one word: I C Ø N -> icon, not i-c-o-n
  const base = (name) => { const s = [...String(name || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')].map((c) => (LOOK[c] !== undefined ? LOOK[c] : c)).join('')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').replace(/-+$/, ''); return (/^[a-z0-9](-[a-z0-9])+$/.test(s) ? s.replace(/-/g, '') : s).slice(0, 40).replace(/-+$/, ''); };
  // every guild on the site (approved) and its address: Map(id -> address)
  const all = (guilds) => {
    const m = new Map(), used = new Set(TAKEN);
    [...(guilds || [])].filter((g) => g && g.status === 'approved' && g.id && g.id !== 'conquer')
      .sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .forEach((g) => {
        let s = base(g.name) || String(g.id).toLowerCase();
        if (TAKEN.includes(s)) s += '-guild';
        for (let i = 2, b = s; used.has(s); i++) s = `${b}-${i}`;
        used.add(s); m.set(g.id, s);
      });
    return m;
  };
  const api = { base, all, TAKEN };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.SLUG = api;
})(this);
