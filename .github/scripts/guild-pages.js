// Makes one page for every guild on the site, so a guild's address reads conquerguild-flyff.github.io/sirius (Alfred, 2026-12-21),
// and a link to it shared in Discord shows that guild's own name, words and logo.
//
// Each page is the site's guild.html with the guild's name in the head and its code on the body (data-g), so the scripts open that
// guild. The address comes from js/slug.js, the same rules the site uses for its links. Run by:
//   - .github/workflows/guild-pages.yml, on the guild's GitHub every 15 minutes: a guild added, renamed or removed is followed;
//   - tools/publish.js, before every publish, so a publish carries the pages made from the new guild.html.
// It only reads the guild list every visitor's browser reads (the same public address and key as js/store.js), and it only ever
// writes the guild pages and their list (.github/guild-pages.json). When the guild list cannot be read, it changes nothing.
const fs = require('fs'), path = require('path');

const SITE = 'https://conquerguild-flyff.github.io/';
const DB = 'https://opegmfknzprpukrltjjd.supabase.co';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wZWdtZmtuenBycHVrcmx0ampkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1MjkxNzMsImV4cCI6MjExMzEwNTE3M30.ZCSOOMnM5ds9-tYiM7wC5aywWfhS6aCkLjsJcHlQnQQ';
const LIST = '.github/guild-pages.json'; // address -> guild code, for every page this made (an old address stays while its guild is on the site)

const attr = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const words = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const c = t.slice(0, n - 3); return c.slice(0, c.lastIndexOf(' ') > n / 2 ? c.lastIndexOf(' ') : c.length).replace(/[\s,.;:!-]+$/, '') + '...'; };

// the guild list, as a visitor gets it
const snapshot = async () => {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(DB + '/rest/v1/rpc/snapshot', { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(30000) });
      if (r.ok) { const s = await r.json(); if (s && Array.isArray(s.guilds)) return s; }
    } catch { /* tried again below */ }
    await new Promise((d) => setTimeout(d, 5000 * (i + 1)));
  }
  return null;
};

// one guild's page, made from guild.html
const page = (html, g, slug) => {
  const name = String(g.name || '').trim() || 'A guild', about = words(g.about, 155);
  const desc = about.length >= 20 ? about : `${name} is a Flyff Universe guild on the CONQUER site. See who leads it, what it is about and its next guild wars.`;
  const logo = /^https:\/\/[^\s"<>]+$/.test(g.logo || '') ? g.logo : '';
  let out = html; const rep = (from, to) => { if (!from.test(out)) throw new Error('guild.html has changed, this part was not found: ' + from); out = out.replace(from, () => to); };
  rep(/<title>[^<]*<\/title>/, `<title>${attr(name)} | CONQUER</title>`);
  rep(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${attr(desc)}">`);
  rep(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${attr(name)}, a Flyff Universe guild">`);
  rep(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${attr(desc)}">\n<meta property="og:url" content="${SITE}${slug}">`);
  if (logo) {
    rep(/<meta property="og:image" content="[^"]*">\n<meta property="og:image:width" content="\d+">\n<meta property="og:image:height" content="\d+">/, `<meta property="og:image" content="${attr(logo)}">`);
    rep(/<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${attr(name)} guild logo">`);
    rep(/<meta name="twitter:card" content="[^"]*">/, '<meta name="twitter:card" content="summary">');
  }
  rep(/<body data-page="guild">/, `<body data-page="guild" data-g="${attr(g.id)}">`);
  return out;
};

// every page and the new list: { files: { 'sirius.html': '...', '.github/guild-pages.json': '...' }, list, gone: ['old.html'] },
// or null when there is nothing to go by (no guild list, or no guild while there were pages: better to change nothing)
const make = ({ html, guilds, list = {}, SLUG }) => {
  if (!Array.isArray(guilds)) return null;
  const on = new Map(guilds.filter((g) => g && g.status === 'approved' && g.id && g.id !== 'conquer').map((g) => [g.id, g]));
  if (!on.size && Object.keys(list).length) return null;
  const now = SLUG.all([...on.values()]), next = {};
  for (const [id, s] of now) next[s] = id;
  for (const [s, id] of Object.entries(list)) if (!next[s] && on.has(id) && !SLUG.TAKEN.includes(s) && /^[a-z0-9-]+$/.test(s)) next[s] = id; // an old address of a guild that changed its name
  const sorted = Object.fromEntries(Object.keys(next).sort().map((s) => [s, next[s]]));
  const files = {};
  for (const [s, id] of Object.entries(sorted)) files[s + '.html'] = page(html, on.get(id), now.get(id));
  files[LIST] = JSON.stringify(sorted, null, 1) + '\n';
  const gone = Object.keys(list).filter((s) => !sorted[s]).map((s) => s + '.html');
  return { files, list: sorted, gone };
};

module.exports = { make, snapshot, LIST, SITE };

// on the guild's GitHub: make the pages from the files of the site, and save what changed as one change of the site
if (require.main === module) (async () => {
  const root = process.cwd(), read = (p) => { try { return fs.readFileSync(path.join(root, p), 'utf8'); } catch { return null; } };
  const SLUG = require(path.join(root, 'js', 'slug.js'));
  let list = {}; try { list = JSON.parse(read(LIST) || '{}'); } catch { /* no list yet */ }
  const snap = await snapshot();
  if (!snap) { console.log('::warning::The guild list could not be read. Nothing was changed; the next run tries again.'); return; }
  const out = make({ html: read('guild.html'), guilds: snap.guilds, list, SLUG });
  if (!out) { console.log('No guild is on the site now while there were pages. Nothing was changed, to be safe.'); return; }
  const changed = Object.entries(out.files).filter(([p, t]) => read(p) !== t), gone = out.gone.filter((p) => read(p) !== null);
  console.log('Guild pages:', Object.keys(out.list).map((s) => `${s} (${out.list[s]})`).join(', ') || 'none');
  if (!changed.length && !gone.length) { console.log('Every guild page is up to date.'); return; }

  const H = { authorization: 'Bearer ' + process.env.GH_TOKEN, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'content-type': 'application/json', 'user-agent': 'guild-pages' };
  const R = 'https://api.github.com/repos/' + process.env.GITHUB_REPOSITORY, branch = process.env.GITHUB_REF_NAME;
  const api = async (method, url, body, soft) => {
    const r = await fetch(R + url, { method, headers: H, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok && !soft) throw new Error(`${method} ${url} -> ${r.status} ${(await r.text()).slice(0, 300)}`);
    return r.ok ? (r.status === 204 ? {} : r.json()) : { status: r.status };
  };
  const head = require('child_process').execSync('git rev-parse HEAD', { cwd: root }).toString().trim(), base = await api('GET', '/git/commits/' + head);
  const tree = await api('POST', '/git/trees', { base_tree: base.tree.sha, tree: [...changed.map(([p, t]) => ({ path: p, mode: '100644', type: 'blob', content: t })), ...gone.map((p) => ({ path: p, mode: '100644', type: 'blob', sha: null }))] });
  const what = [...changed.map(([p]) => p).filter((p) => p !== LIST).map((p) => p.replace('.html', '')), ...gone.map((p) => p.replace('.html', '') + ' (removed)')];
  const commit = await api('POST', '/git/commits', { message: `Guild pages: ${what.join(', ') || 'the list'}`, tree: tree.sha, parents: [head] });
  const moved = await api('PATCH', '/git/refs/heads/' + branch, { sha: commit.sha, force: false }, true);
  if (moved.status) { console.log('The site changed while the pages were made. Nothing was saved; the next run makes them again.'); return; }
  console.log('Saved', what.join(', '), 'as', commit.sha.slice(0, 7));
  const b = await api('POST', '/pages/builds', null, true); // the site is built again with the new pages
  console.log(b.status ? `Asking for a new build of the site answered ${b.status}; GitHub builds it after the change anyway.` : 'Asked GitHub to build the site again.');
})().catch((e) => { console.error(e.message); process.exit(1); });
