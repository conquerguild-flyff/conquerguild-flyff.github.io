// The Market (31 December 2026, Alfred: "I just want people to use one marketplace system"): what players sell in the game, and My listings.
// Runs after pages.js, on market.html and my-listings.html only. The site brings a seller and a buyer together; the trade itself happens
// in the game. The database decides who may do what (db/schema.sql, THE MARKET); this file only shows it and asks.
// "No guild needed" (1 January 2027, Alfred: "some sellers and merchants dont have a guild"): only for who is not signed in. Hidden before the first
// answer for a device that is signed in, so it does not blink there.
{ const free = document.querySelector('.mfree'); try { if (free && localStorage.getItem('conquer-session')) free.hidden = true; } catch { /* it shows until the answer is in */ } }
STORE.ready.then(() => {
  const esc = WAR.esc, { busy, toast, crest, tint } = UI, DAY = 864e5, page = document.body.dataset.page;
  const root = $('.mk'), pop = $('#mk'), box = root && (pop ? $('.mkb', pop) : $('.give', root)); if (!root) return; // the Support us page has no pop-up: its choices stand on the page
  const num = (n) => Number(n || 0).toLocaleString('en-US');
  const penya = (n) => `${num(n)} <small>Penya</small>`;
  // what people type in the game's chat works too: 340m, 1.5b, 340,000,000. Nothing it can read: 0
  const amount = (t) => {
    const m = String(t || '').trim().toLowerCase().match(/^([\d.,\s]+)(k|m|b)?$/); if (!m) return 0;
    const v = m[2] ? parseFloat(m[1].replace(/[,\s]/g, '')) * { k: 1e3, m: 1e6, b: 1e9 }[m[2]] : +m[1].replace(/\D/g, '');
    return Number.isFinite(v) ? Math.round(v) : 0;
  };
  const left = (m) => { const ms = m.ends - Date.now(); if (ms <= 0) return 'Ended'; const h = Math.ceil(ms / 36e5); return h <= 1 ? 'Less than an hour left' : h < 48 ? `${h} hours left` : `${Math.ceil(ms / DAY)} days left`; };
  const shot = (m, big) => (m.small ? `<img src="${esc(big ? m.bigUrl : m.smallUrl)}"${m.w && m.h ? ` width="${m.w}" height="${m.h}"` : ''} alt="${esc(m.item)}"${big ? '' : ' loading="lazy"'}>` : `<span class="mnopic" aria-hidden="true">${crest({ name: m.item, color: 'violet' })}</span>`);
  const card = () => [ME.player(), ME.card()].find((p) => p && p.status === 'accepted');
  const who = (() => { const K = 'conquer-trader'; return { get: () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } }, set: (v) => { try { localStorage.setItem(K, JSON.stringify({ ...who.get(), ...v })); } catch { /* typed again next time */ } } }; })(); // the names they used last, on this device
  const badge = (m) => (m.merch ? ' <span class="mbadge">Merchant</span>' : ''); // they say so themselves: it means no guild, not that we checked them
  // ratings (1 January 2027, Alfred: "ratings on their account like merchants on online shops")
  const STAR = '<svg class="st" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.7 7.3.9-5.4 5 1.4 7.2L12 18l-6.4 3.6L7 14.4l-5.4-5 7.3-.9z"/></svg>';
  const stars = (n) => `<span class="stars" role="img" aria-label="${n} of 5 stars">${[1, 2, 3, 4, 5].map((i) => STAR.replace('"st"', i <= n ? '"st on"' : '"st"')).join('')}</span>`;
  const score = (r) => (r && r.n ? `<span class="score">${STAR.replace('"st"', '"st on"')}<b>${Number(r.avg).toFixed(1)}</b> (${r.n === 1 ? '1 rating' : r.n + ' ratings'})</span>` : '<span class="score none0">No ratings yet</span>');
  const revs = (l, staff) => l.map((q) => `<li>${stars(q.stars)}<p class="rv1"><b>${esc(q.by || 'Buyer')}</b> <span class="vb">Verified buyer</span> bought ${esc(q.item)}, ${WAR.date(q.at)}</p>${q.text ? `<p class="rv2">${esc(q.text)}</p>` : ''}${staff ? `<button class="textlink" type="button" data-unrate="${esc(q.id)}">Remove this rating</button>` : ''}</li>`).join('');
  const fbLink = (m, t) => (m.fb ? `<a class="textlink" href="${esc(m.fb)}" target="_blank" rel="noopener noreferrer nofollow ugc">${t}</a>` : '');
  const FB = /^(https?:\/\/)?((www|m|web|mbasic)\.)?(facebook\.com|fb\.com|m\.me)\/[a-z0-9]/i; // a first look; the database decides
  const copyBtn = (t, what) => `<button class="mcopy" type="button" data-copy="${esc(t)}" aria-label="Copy ${what} ${esc(t)}">Copy</button>`;

  /* ───────── the pop-up: an item, the sell form, or the thank-you after a sale ───────── */
  const show = (title, html, back) => {
    if (!pop) { box.innerHTML = html; return; }
    $('#mk-t', pop).textContent = title; box.innerHTML = html; if (back) pop.dataset.back = back;
    if (!pop.classList.contains('on')) popOpen(pop); $('.pop', pop).scrollTop = 0;
  };
  const say = (t) => { const s = $('.said', box); if (s) { s.textContent = t || ''; s.hidden = !t; } };
  const err = (id, t) => { const e = $('#e-' + id, box), i = $('#' + id, box); if (e) e.textContent = t || ''; if (i) i.setAttribute('aria-invalid', String(!!t)); if (t && i && !box.querySelector('[data-bad]')) { i.dataset.bad = ''; i.focus(); } };
  const clean = () => { $$('.err', box).forEach((e) => { e.textContent = ''; }); $$('[data-bad]', box).forEach((e) => { delete e.dataset.bad; }); say(''); };
  // the in-game name (required) with the Discord name beside it (only if they want)
  const names = (ign, dc, side) => `<div class="pairf"><div><label class="q" for="mk-n">Your in-game name</label><input id="mk-n" type="text" maxlength="64" autocomplete="off" required aria-describedby="e-mk-n" value="${esc(ign || '')}"><span class="err" id="e-mk-n" role="alert"></span></div>`
    + `<div><label class="q" for="mk-d">Discord name <span class="opt">(optional)</span></label><input id="mk-d" type="text" maxlength="40" autocomplete="off" aria-describedby="h-mk-d" value="${esc(dc || '')}"><p class="hint" id="h-mk-d">${side}</p></div></div>`;
  const nameOf = () => { const v = $('#mk-n', box).value.trim(); if (!v) err('mk-n', 'Your in-game name is required.'); else if ([...v].length > 32) err('mk-n', 'In-game names can be up to 32 characters.'); else return v; return ''; };
  const money = (id, label, v, hint, opt) => `<div><label class="q" for="${id}">${label}${opt ? ' <span class="opt">(optional)</span>' : ''}</label><input id="${id}" data-penya type="text" inputmode="text" autocomplete="off" placeholder="340m" aria-describedby="h-${id} e-${id}" value="${v ? num(v) : ''}"><p class="hint" id="h-${id}" data-h="${esc(hint)}">${hint}</p><span class="err" id="e-${id}" role="alert"></span></div>`;
  box.addEventListener('input', (e) => { const i = e.target.closest('[data-penya]'); if (!i) return; const h = $('#h-' + i.id, box), n = amount(i.value); h.textContent = i.value.trim() ? (n ? `${num(n)} Penya` : 'Type a number, like 340m or 340,000,000.') : h.dataset.h; });
  const signFirst = (what) => { toast(`Sign in to ${what}.`, false, `Sign in to ${what}. <button class="textlink" type="button" data-signin>Sign in</button>`); };

  const open = (id, mode, back) => {
    const m = MARKET.get(id); if (!m) { toast('That item is not for sale any more.', true); return; }
    const u = ME.user(), old = who.get(), c = card(), lowest = Math.max(m.start, m.top ? m.top + 1 : 0), bids = m.start > 0 && lowest < m.price;
    const form = m.mine ? '<p class="mown">This is your own item.</p><div class="acts"><a class="cta" href="my-listings">Go to My listings</a></div>'
      : !u ? '<p class="mown">Sign in to buy it or place a bid.</p><div class="acts"><button class="cta" type="button" data-signin>Sign in</button></div>'
      : `<form class="f" novalidate data-offer="${esc(m.id)}">${bids ? `<div class="chips mkind" role="group" aria-label="Buy now or bid"><button type="button" data-kind="buy">Buy now</button><button type="button" data-kind="bid">Place a bid</button></div>` : ''}`
        + `<div data-bidbox>${money('mk-a', 'Your bid', 0, `${m.top ? 'More than the highest bid' : 'The lowest bid'}: ${num(m.top || m.start)} Penya.`)}</div>`
        + names(old.ign || (c && c.name), old.dc, 'Only the seller sees it.') + `<button class="cta" type="submit"></button><p class="hint">${esc(m.by)} gets a notification with your name. You meet in the game and trade there.</p><p class="said bad" role="alert" hidden></p></form>`;
    show(m.item, `<div class="mview"><div class="mpic">${shot(m, true)}</div><div class="minfo">${m.about ? `<h3 class="q">Description</h3><p class="mabout">${esc(m.about)}</p>` : ''}<dl><div><dt>Buy now</dt><dd class="mp">${penya(m.price)}</dd></div>`
      + (m.start ? `<div><dt>${m.top ? `Highest bid (${m.bids === 1 ? '1 bid' : m.bids + ' bids'})` : 'Bids from'}</dt><dd>${penya(m.top || m.start)}</dd></div>` : '')
      + `<div><dt>Seller</dt><dd>${esc(m.by)}${badge(m)} ${copyBtn(m.by, 'the in-game name')}</dd></div><div><dt>Rating</dt><dd>${score(m.rate)}</dd></div><div class="mdisr"><dt class="vh">About ratings</dt><dd><b>Disclaimer:</b> Stars are mere ratings and do not prove the legitimacy of the person.</dd></div>${m.dc ? `<div><dt>Discord</dt><dd>${esc(m.dc)} ${copyBtn(m.dc, 'the Discord name')}</dd></div>` : ''}${m.fb ? `<div><dt>Contact me</dt><dd>${fbLink(m, 'Open my Facebook')}</dd></div>` : ''}<div><dt>Time</dt><dd>${left(m)}</dd></div></dl>`
      + (m.my ? `<p class="mown">${m.my.kind === 'buy' ? 'You asked to buy this.' : `Your bid: ${num(m.my.amount)} Penya.`} <button class="textlink" type="button" data-undo="${esc(m.my.id)}">Take it back</button></p>` : '') + form
      + (ME.boss() && !m.mine ? `<div class="mstaff"><p>For staff: put up by ${esc(ME.tag(m.acct || '?'))}.</p><button class="textlink" type="button" data-off="${esc(m.id)}">Take this item off the Market</button></div>` : '') + '</div></div>' + (m.rate && m.rate.n ? `<section class="mrevs"><h3 class="tall">What buyers say about this seller</h3><p class="hint">Only the buyer the seller sold the item to can rate, once for each sale.</p><ul><li>Loading...</li></ul></section>` : ''), back);
    if (m.rate && m.rate.n) { const ul = $('.mrevs ul', box); MARKET.ratings(m.id).then((l) => { if (ul.isConnected) ul.innerHTML = l ? revs(l, ME.boss()) : '<li>The ratings could not be loaded. Open the item again.</li>'; }); }
    const f = $('form', box); if (!f) return;
    const pick = (k) => { f.dataset.kind = k; $$('[data-kind]', f).forEach((b) => { const on = b.dataset.kind === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); $('[data-bidbox]', f).hidden = k !== 'bid'; $('[type=submit]', f).textContent = k === 'bid' ? 'Place my bid' : `Buy now for ${num(m.price)} Penya`; };
    pick(mode === 'bid' && bids ? 'bid' : 'buy');
    f.addEventListener('click', (e) => { const b = e.target.closest('[data-kind]'); if (b && b.type === 'button') { clean(); pick(b.dataset.kind); } });
    f.addEventListener('submit', (e) => {
      e.preventDefault(); clean(); const k = f.dataset.kind, a = k === 'buy' ? m.price : amount($('#mk-a', f).value);
      if (k === 'bid' && !a) err('mk-a', 'Type your bid first.'); const n = nameOf(); if (!n || !a) return; const d = $('#mk-d', f).value.trim();
      busy($('[type=submit]', f), async () => { const bad = await MARKET.offer(m.id, k, a, n, d); if (bad) { say(bad); return; } who.set({ ign: n, dc: d }); popClose(pop); toast(k === 'buy' ? `${m.by} knows you want to buy it. Look for them in the game${m.dc ? ' or on Discord' : ''}.` : `Your bid of ${num(a)} Penya is in. ${m.by} sees it.`); });
    });
  };

  const DAYS = [[1, '1 day'], [3, '3 days'], [7, '7 days'], [14, '14 days']];
  const sell = (id) => {
    if (!ME.user()) { signFirst('sell an item'); return; }
    const m = id ? MARKET.own().find((x) => x.id === id) : null; if (id && !m) return;
    const old = who.get(), c = card(), ended = m && m.ends <= Date.now(); let file = null, url = '';
    show(m ? 'Change my item' : 'Sell an item', `<form class="f mform" novalidate><div><label class="q" for="mk-i">Item</label><input id="mk-i" type="text" maxlength="60" autocomplete="off" placeholder="Vigor Ring +12" aria-describedby="e-mk-i" value="${esc(m ? m.item : '')}"><span class="err" id="e-mk-i" role="alert"></span></div>`
      + `<div><label class="q" for="mk-x">Description <span class="opt">(optional)</span></label><textarea id="mk-x" rows="4" maxlength="500" placeholder="Stats, upgrade, awakening, how many: what a buyer needs to know" aria-describedby="h-mk-x">${esc(m ? m.about || '' : '')}</textarea><p class="hint" id="h-mk-x">Up to 500 characters.</p></div>`
      + `<div class="pairf">${money('mk-p', 'Buy now price', m && m.price, 'In Penya. You can type 340m or 1.5b.')}${money('mk-s', 'Lowest bid', m && m.start, 'Leave it empty if you do not take bids.', true)}</div>`
      + names(m ? m.by : old.ign || (c && c.name), m ? m.dc : old.dc, 'Shown next to your in-game name.')
      + `<div><label class="q" for="mk-b">Contact me @ <span class="opt">(your Facebook link, optional)</span></label><input id="mk-b" type="text" inputmode="url" maxlength="300" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="facebook.com/yourname" aria-describedby="h-mk-b e-mk-b" value="${esc(m ? m.fb : old.fb || '')}"><p class="hint" id="h-mk-b">Everyone who opens the Market can see it.</p><span class="err" id="e-mk-b" role="alert"></span></div>`
      + (['yes', 'no'].includes(MARKET.merch()) ? `<label class="tick"><input id="mk-m" type="checkbox"${MARKET.merch() === 'yes' ? ' checked' : ''}><i></i><span>I am a merchant without a guild. Show a Merchant badge on all my items.</span></label>` : '')
      + `<div class="pairf"><div><label class="q" for="mk-f">Picture <span class="opt">(optional)</span></label><input id="mk-f" type="file" accept="image/*"><img class="mprev" alt="The picture of your item"${m && m.small ? ` src="${esc(m.smallUrl)}"` : ' hidden'}></div>`
      + `<div><label class="q" for="mk-t2">Stays up for</label><select id="mk-t2">${m && !ended ? '<option value="0">No change</option>' : ''}${DAYS.map(([v, t]) => `<option value="${v}"${v === 7 && (!m || ended) ? ' selected' : ''}>${t}</option>`).join('')}</select></div></div>`
      + `<button class="cta" type="submit">${m ? (ended ? 'Put it up again' : 'Save changes') : 'Put it on the Market'}</button><p class="said bad" role="alert" hidden></p></form>`, m ? `[data-edit="${CSS.escape(m.id)}"]` : '[data-sell]');
    const f = $('form', box), pv = $('.mprev', f);
    $('#mk-i', f).focus({ preventScroll: true });
    $('#mk-f', f).addEventListener('change', (e) => { file = e.target.files[0] || null; if (url) URL.revokeObjectURL(url); url = file ? URL.createObjectURL(file) : ''; pv.src = url || (m && m.smallUrl) || ''; pv.hidden = !pv.getAttribute('src'); });
    f.addEventListener('submit', (e) => {
      e.preventDefault(); clean();
      const d = { item: $('#mk-i', f).value.trim(), about: $('#mk-x', f).value.trim(), price: amount($('#mk-p', f).value), start: amount($('#mk-s', f).value), days: +$('#mk-t2', f).value, dc: $('#mk-d', f).value.trim(), fb: $('#mk-b', f).value.trim() };
      let good = true; const no = (i, t) => { err(i, t); good = false; };
      if (!d.item) no('mk-i', 'Say which item you are selling.'); if (!d.price) no('mk-p', 'Type the price in Penya.');
      if (!d.start && $('#mk-s', f).value.trim() && !/^0+$/.test($('#mk-s', f).value.trim())) no('mk-s', 'Type a number, or leave it empty.'); else if (d.price && d.start >= d.price) no('mk-s', 'This has to be less than the Buy now price.');
      if (d.fb && !FB.test(d.fb)) no('mk-b', 'Paste the link to your Facebook page or profile, like facebook.com/yourname.');
      d.ign = nameOf(); if (!d.ign || !good) return;
      busy($('[type=submit]', f), async () => {
        if (file) { try { d.big = await UI.shrink(file, 1100, false); d.small = await UI.shrink(file, 480, false); const s = await createImageBitmap(d.big); d.w = s.width; d.h = s.height; s.close(); } catch (er) { say(er.message); return; } }
        const mb = $('#mk-m', f); if (mb && mb.checked !== (MARKET.merch() === 'yes')) { const no = await MARKET.merchant(mb.checked); if (no) { say(no); return; } }
        const bad = await MARKET.put(m ? m.id : '', d); if (bad) { say(bad); return; }
        who.set({ ign: d.ign, dc: d.dc, fb: d.fb }); if (url) URL.revokeObjectURL(url); popClose(pop); toast(m ? 'Saved.' : 'Your item is on the Market.');
      });
    });
  };

  /* After a sale: a tip for the guild, only if they want (Alfred: "they wont feel forced to donate", "they have choice in game currency or
     real money"; the GCash QR since 1 January 2027, a donation only: the game forbids trading items or Penya for money). Asked once a sale. The site can not see a tip, so it keeps nothing about it. */
  // the same from the Support us button (1 January 2027), without an item: plain amounts in place of a part of the price
  const GIVE = 'AGOODSV42'; // the character that receives the Penya (Alfred, 1 January 2027: not our leader's own name)
  const tip = (item, price) => {
    const ways = item ? [1, 2].map((p) => [Math.max(1, Math.round((price * p) / 100)), p + '%']) : [[1e6, '1m'], [5e6, '5m'], [10e6, '10m']];
    show(item ? 'Sold!' : 'Support us', `<div class="mtip"><p class="lead2"${pop ? '' : ' hidden'}>${item ? `${esc(item)} is off the Market. Want to leave a tip for this site? It is up to you: selling here is free either way.` : 'Want to support this site? Any amount is welcome, and it is up to you: everything here is free either way.'}</p>`
      + `<div class="tways"><section><h3 class="tall">${item ? 'Tip in' : 'Support with'} Penya</h3><p class="tto">Mail it in the game to <b>${GIVE}</b>. ${copyBtn(GIVE, 'the name')}</p><div class="chips" role="group" aria-label="How much">${ways.map(([v, t]) => `<button type="button" aria-pressed="false" data-tip="${v}">${t}</button>`).join('')}<button type="button" aria-pressed="false" data-tip="own">My own amount</button></div>`
      + `<div data-own hidden>${money('mk-o', 'Amount', 0, 'In Penya. You can type 5m.')}</div><p class="tsend" role="status" hidden></p></section>`
      + `<section class="qrs"><h3 class="tall">${item ? 'Tip' : 'Support'} with GCash</h3><p>Scan this with GCash, or with a bank app that reads QR Ph codes.</p><img class="qr" src="img/donate-qr.png" width="500" height="500" alt="GCash QR code to support this site"><a class="textlink" href="img/donate-qr.png" download="support-qr.png">Save the QR code</a><p class="hint">On your phone? Save it, then upload it in GCash under QR. This supports the website only. You do not get items, Penya or anything else in the game for it.</p></section></div>`
      + (pop ? '<p class="tbe">Sent your support? <a class="textlink" href="support#sponsor">Be a sponsor</a></p>' : '')
      + `<button class="cta bone" type="button" data-done${pop ? '' : ' hidden'}>No thanks</button></div>`, item ? '[data-sell]' : '[data-give]');
    const send = $('.tsend', box), tell = (n) => { send.hidden = !n; $('[data-done]', box).textContent = n ? 'Close' : 'No thanks'; if (n) send.innerHTML = `Thank you! In the game, mail <b>${num(n)} Penya</b> to <b>${GIVE}</b>.`; };
    $('.mtip', box).addEventListener('click', (e) => {
      const b = e.target.closest('[data-tip]'); if (b) { $$('[data-tip]', box).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); const own = b.dataset.tip === 'own'; $('[data-own]', box).hidden = !own; tell(own ? amount($('#mk-o', box).value) : +b.dataset.tip); if (own) $('#mk-o', box).focus(); }
      if (e.target.closest('[data-done]')) popClose(pop);
    });
    $('#mk-o', box).addEventListener('input', (e) => tell(amount(e.target.value)));
  };

  box.addEventListener('click', (e) => {
    const c = e.target.closest('[data-copy]'), t = e.target.closest('[data-undo]'), o = e.target.closest('[data-off]');
    if (e.target.closest('[data-signin]')) popClose(pop);   // the sign-in pop-up takes its place
    if (c) { const b = c; navigator.clipboard.writeText(b.dataset.copy).then(() => { b.textContent = 'Copied!'; b.classList.add('on'); setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('on'); }, 1800); }, () => toast('This browser does not let the site copy. Select the name instead.', true)); }
    if (t) busy(t, async () => { const bad = await MARKET.unoffer(t.dataset.undo); if (bad) toast(bad, true); else { popClose(pop); toast('Taken back.'); } });
    const ur = e.target.closest('[data-unrate]'); if (ur) { if (!ur.dataset.sure) { ur.dataset.sure = '1'; ur.textContent = 'Press again to remove it for good'; } else busy(ur, async () => { const bad = await MARKET.ungive(ur.dataset.unrate); if (bad) toast(bad, true); else { ur.closest('li').remove(); toast('Rating removed.'); } }); }
    if (o) { if (!o.dataset.sure) { o.dataset.sure = '1'; o.textContent = 'Press again to take it off for everyone'; return; } busy(o, async () => { const bad = await MARKET.off(o.dataset.off); if (bad) toast(bad, true); else { popClose(pop); toast('The item is off the Market.'); } }); }
  });
  // who bought it: asked when a seller marks an item sold that somebody wanted, so the buyer can rate them
  const buyer = (m) => {
    show('Who bought it?', `<div class="mwho"><p class="lead2">Pick the buyer of ${esc(m.item)}. They can rate you after this.</p><ul>${m.offers.map((o) => `<li><button class="cta small" type="button" data-who="${esc(o.id)}" data-n="${o.amount}">${esc(o.name)}</button><span>${o.kind === 'buy' ? 'Wanted to buy' : 'Bid'}, ${num(o.amount)} Penya</span></li>`).join('')}</ul><button class="textlink" type="button" data-who="" data-n="${m.price}">Someone else bought it</button></div>`, `[data-sold="${CSS.escape(m.id)}"]`);
    $('.mwho', box).addEventListener('click', (e) => { const b = e.target.closest('[data-who]'); if (b) sellTo(b, m, b.dataset.who, +b.dataset.n); });
  };
  const sellTo = (b, m, offer, n) => busy(b, async () => { const bad = await MARKET.sold(m.id, offer); if (bad) toast(bad, true); else tip(m.item, n || m.price); });
  // the buyer's side: 1 to 5 stars, and a few words if they want
  const rateIt = (x) => {
    let n = x.stars; show('Rate the seller', `<form class="f mrf" novalidate><p class="lead2">How was buying ${esc(x.item)} from ${esc(x.by)}?</p><div><div class="mstars" role="group" aria-label="Stars">${[1, 2, 3, 4, 5].map((i) => `<button type="button" data-star="${i}" aria-label="${i} ${i === 1 ? 'star' : 'stars'}">${STAR}</button>`).join('')}</div><span class="err" role="alert"></span></div>`
      + `<div><label class="q" for="mk-c">Comment <span class="opt">(optional)</span></label><textarea id="mk-c" rows="3" maxlength="300" placeholder="Fast trade, item as described" aria-describedby="h-mk-c">${esc(x.text)}</textarea><p class="hint" id="h-mk-c">Everyone can see your rating, with the in-game name you bought with.</p></div><button class="cta" type="submit">${x.stars ? 'Save changes' : 'Send my rating'}</button>${x.stars ? '<button class="textlink" type="button" data-ungive>Take my rating back</button>' : ''}<p class="said bad" role="alert" hidden></p></form>`, `[data-rate="${CSS.escape(x.id)}"]`);
    const f = $('form', box), light = () => $$('[data-star]', f).forEach((b) => { const i = +b.dataset.star; b.classList.toggle('on', i <= n); b.setAttribute('aria-pressed', String(i === n)); }); light();
    f.addEventListener('click', (e) => { const b = e.target.closest('[data-star]'), k = e.target.closest("[data-ungive]"); if (b) { n = +b.dataset.star; $('.err', f).textContent = ''; light(); } if (k) busy(k, async () => { const bad = await MARKET.ungive(x.id); if (bad) say(bad); else { popClose(pop); toast('Your rating is gone.'); } }); });
    f.addEventListener('submit', (e) => { e.preventDefault(); if (!n) { $('.err', f).textContent = 'Pick 1 to 5 stars.'; return; } busy($('[type=submit]', f), async () => { const bad = await MARKET.give(x.id, n, $('#mk-c', f).value.trim()); if (bad) { say(bad); return; } popClose(pop); toast('Thank you! Your rating is on the Market.'); }); });
  };
  const mine = async () => { show('My ratings', `<p class="lead2">${score(MARKET.rate())}</p><section class="mrevs"><ul><li>Loading...</li></ul></section>`, '[data-mine]'); const ul = $('.mrevs ul', box), l = await MARKET.ratings(''); if (ul.isConnected) ul.innerHTML = l ? revs(l, false) : '<li>The ratings could not be loaded. Try again.</li>'; };

  root.addEventListener('click', (e) => { if (e.target.closest('[data-sell]')) sell(''); if (e.target.closest('[data-give]')) tip('', 0); });

  if (page === 'support') tip('', 0);

  /* ───────── the Market: everything for sale ───────── */
  if (page === 'market') {
    const grid = $('.mgrid', root), sort = $('#mk-sort', root), find = $('#mk-q', root), cnt = $('[data-n]', root), az = (k) => (a, b) => a[k].localeCompare(b[k], 'en', { numeric: true, sensitivity: 'base' });
    const SORT = { new: (a, b) => b.at - a.at, az: az('item'), za: (a, b) => az('item')(b, a), seller: az('by'), low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price };
    let sig = '';
    const free = $('.mfree', root), draw = () => {
      if (free) free.hidden = !!ME.user();
      const all = MARKET.list(), w = find.value.trim().toLowerCase(), l = all.filter((m) => !w || `${m.item} ${m.by}`.toLowerCase().includes(w)).sort(SORT[sort.value] || SORT.new);
      cnt.textContent = all.length === 1 ? '1 item for sale' : `${all.length} items for sale`;
      const h = l.map((m) => { const bid = m.start > 0 && Math.max(m.start, m.top ? m.top + 1 : 0) < m.price;
        return `<article class="mcard" data-id="${esc(m.id)}"><button class="mshot" type="button" data-open aria-label="Open ${esc(m.item)}">${shot(m)}<span class="mleft">${left(m)}</span>${m.mine ? '<span class="mtag">Yours</span>' : m.my ? `<span class="mtag">${m.my.kind === 'buy' ? 'You asked to buy' : 'You bid'}</span>` : ''}</button>`
          + `<h2 class="tall">${esc(m.item)}</h2>${m.about ? `<p class="mdesc">${esc(m.about)}</p>` : ''}<p class="mby"><span>Seller</span> <b>${esc(m.by)}</b>${badge(m)}${m.dc ? `<i>Discord: ${esc(m.dc)}</i>` : ''}</p><p class="mrate">${score(m.rate)}</p>${m.fb ? `<p class="mfb">${fbLink(m, 'Contact me on Facebook')}</p>` : ''}`
          + `<dl><div><dt>Buy now</dt><dd class="mp">${penya(m.price)}</dd></div>${m.start ? `<div><dt>${m.top ? 'Highest bid' : 'Bids from'}</dt><dd>${penya(m.top || m.start)}</dd></div>` : '<div><dt>Bids</dt><dd>Not taken</dd></div>'}</dl>`
          + `<div class="mact">${m.mine ? '<a class="cta small quiet" href="my-listings">My listings</a>' : `<button class="cta small" type="button" data-open="buy">Buy now</button>${bid ? '<button class="cta small quiet" type="button" data-open="bid">Place a bid</button>' : ''}`}</div></article>`; }).join('')
        || `<div class="none"><p>${all.length ? 'Nothing here matches that search.' : 'Nothing is for sale right now. Be the first to put something up.'}</p></div>`;
      if (h !== sig) { sig = h; UI.holdFocus(grid, () => { grid.innerHTML = h; }); grid.classList.add('on'); ScrollTrigger.refresh(); }
    };
    grid.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'), c = b && b.closest('[data-id]'); if (c) open(c.dataset.id, b.dataset.open, `[data-id="${CSS.escape(c.dataset.id)}"] [data-open="${b.dataset.open}"]`); });
    sort.addEventListener('change', draw); find.addEventListener('input', draw);
    draw(); document.addEventListener('store', draw); setInterval(draw, 60e3);
  }

  /* ───────── My listings: what the signed-in person sells, and who wants it ───────── */
  if (page === 'my-listings') {
    const list = $('.mlist', root), buy = $('.mbuy', root); let sig = '', bsig = '', went = false;
    const draw = () => {
      const l = MARKET.own(), u = ME.user(), got = u ? MARKET.bought() : [], r = MARKET.rate();
      const b = (u && r.n ? `<p class="myrate">My rating as a seller: ${score(r)} <button class="textlink" type="button" data-mine>Read them</button></p>` : '')
        + (got.length ? `<h2 class="tall">What you bought</h2>${got.map((x) => `<article class="bought" id="b-${esc(x.id)}"><div><h3 class="tall">${esc(x.item)}</h3><p>From ${esc(x.by)}, ${WAR.date(x.at)}</p></div><div class="sacts">${x.stars ? stars(x.stars) : ''}<button class="cta small${x.stars ? ' quiet' : ''}" type="button" data-rate="${esc(x.id)}">${x.stars ? 'Change my rating' : 'Rate the seller'}</button></div></article>`).join('')}<h2 class="tall">What you sell</h2>` : '');
      if (b !== bsig) { bsig = b; buy.hidden = !b; UI.holdFocus(buy, () => { buy.innerHTML = b; }); ScrollTrigger.refresh(); }
      if (!went && /^#b-/.test(location.hash)) { const el = document.getElementById(location.hash.slice(1)); if (el) { went = true; setTimeout(() => el.scrollIntoView({ block: 'center' }), 900); } } $('[data-in]', root).hidden = !u;
      const row = (m) => { const ended = m.status === 'open' && m.ends <= Date.now(), sold = m.status === 'sold';
        return `<article class="mrow${sold ? ' sold' : ''}" id="m-${esc(m.id)}"><div class="mthumb">${sold ? shot({ ...m, small: '' }) : shot(m)}</div><div class="mr1"><h2 class="tall">${esc(m.item)}</h2><p>${penya(m.price)}${m.start ? `, ${m.top ? `highest bid ${num(m.top)}` : `bids from ${num(m.start)}`}` : ', no bids'}</p><p class="mst${ended ? ' end' : ''}">${sold ? 'Sold' : ended ? 'Its time is over, so only you see it now' : left(m)}. As ${esc(m.by)}${m.dc ? `, Discord: ${esc(m.dc)}` : ''}${m.fb ? ', with your Facebook link' : ''}${badge(m)}</p></div>`
          + (sold ? '' : `<div class="mract"><button class="cta small" type="button" data-sold="${esc(m.id)}">Mark as sold</button><button class="cta small quiet" type="button" data-edit="${esc(m.id)}">${ended ? 'Put it up again' : 'Change'}</button><button class="textlink" type="button" data-take="${esc(m.id)}">Take it off</button></div>`)
          + (!sold && (m.offers || []).length ? `<ul class="moff">${m.offers.map((o) => `<li><b class="tall">${o.kind === 'buy' ? 'Wants to buy' : 'Bid'}</b><span class="mo1"><b>${esc(o.name)}</b>${o.dc ? `<i>Discord: ${esc(o.dc)}</i>` : ''}</span><span>${penya(o.amount)}</span><button class="cta small" type="button" data-sold="${esc(m.id)}" data-for="${o.amount}" data-o="${esc(o.id)}">Sold to them</button><button class="textlink" type="button" data-no="${esc(o.id)}" aria-label="Remove the offer of ${esc(o.name)}">Remove</button></li>`).join('')}</ul>` : '') + '</article>'; };
      const h = !u ? '<div class="need"><h2 class="tall">Sign in first</h2><p>Your listings, and who wants to buy them, show here once you are signed in.</p><button class="cta" type="button" data-signin>Sign in</button></div>'
        : l.map(row).join('') || '<div class="none"><p>You are not selling anything yet.</p></div>';
      if (h !== sig) { sig = h; UI.holdFocus(list, () => { list.innerHTML = h; }); list.classList.add('on'); ScrollTrigger.refresh(); }
    };
    buy.addEventListener('click', (e) => { const q = e.target.closest('[data-rate]'), x = q && MARKET.bought().find((y) => y.id === q.dataset.rate); if (x) rateIt(x); if (e.target.closest('[data-mine]')) mine(); });
    list.addEventListener('click', (e) => {
      const s = e.target.closest('[data-sold]'), ed = e.target.closest('[data-edit]'), t = e.target.closest('[data-take]'), no = e.target.closest('[data-no]');
      if (ed) sell(ed.dataset.edit);
      if (s) { const m = MARKET.own().find((x) => x.id === s.dataset.sold); if (m) { if (!s.dataset.o && (m.offers || []).length) buyer(m); else sellTo(s, m, s.dataset.o || '', +s.dataset.for); } }
      if (t) { if (!t.dataset.sure) { t.dataset.sure = '1'; t.textContent = 'Press again to take it off'; return; } busy(t, async () => { const bad = await MARKET.off(t.dataset.take); toast(bad || 'Your item is off the Market.', !!bad); }); }
      if (no) busy(no, async () => { const bad = await MARKET.unoffer(no.dataset.no); toast(bad || 'Offer removed.', !!bad); });
    });
    draw(); document.addEventListener('store', draw); setInterval(draw, 60e3);
  }
});
