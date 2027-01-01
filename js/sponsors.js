// Be a sponsor, on the Support us page, and the Sponsors page (1 January 2027, Alfred: "there should be an option inside 'be a sponsor' and we
// should have a sponsor list page"). The site can not see who sent something: the person says so, our leader or an officer checks it and puts
// the name on the page. The database decides who may do what (db/schema.sql, SPONSORS). Runs after pages.js on support.html and sponsors.html.
STORE.ready.then(() => {
  const esc = WAR.esc, { busy, toast } = UI, VIA = { penya: 'Penya in the game', gcash: 'GCash' };
  const draws = (el, html) => { let sig = ''; return () => { const h = html(); if (h === sig) return; sig = h; UI.holdFocus(el, () => { el.innerHTML = h; }); el.classList.add('on'); ScrollTrigger.refresh(); }; };
  const act = (b, sure, fn, done) => { if (sure && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = sure; return; } busy(b, async () => { const bad = await fn(); toast(bad || done, !!bad); }); };

  /* ───────── Be a sponsor: the form on the Support us page ───────── */
  const be = $('.sbe', document);
  if (be) {
    const card = () => [ME.player(), ME.card()].find((p) => p && p.status === 'accepted'); let edit = false;
    const draw = draws(be, () => {
      const u = ME.user(), m = SPONSOR.mine(), top = '<h2 class="tall">Be a sponsor</h2>';
      if (!u) return `${top}<p>Did you send your support? Sign in and tell us, and we put your name on the <a class="textlink" href="sponsors">Sponsors page</a>.</p><button class="cta" type="button" data-signin>Sign in</button>`;
      if (m && m.status === 'shown') return `${top}<p>Thank you, <b>${esc(m.name)}</b>! Your name is on the <a class="textlink" href="sponsors">Sponsors page</a>.</p><button class="textlink" type="button" data-off="${esc(m.id)}">Take my name off</button>`;
      if (m && !edit) return `${top}<p>Thank you, <b>${esc(m.name)}</b>! We are checking your support (${VIA[m.via]}). Your name shows on the <a class="textlink" href="sponsors">Sponsors page</a> after that, and you get a notification.</p><div class="sacts"><button class="cta small quiet" type="button" data-edit>Change</button><button class="textlink" type="button" data-off="${esc(m.id)}">Take it back</button></div>`;
      const v = m || { name: (card() || {}).name || '', via: '', msg: '' };
      return `${top}<p>Send your support first, then fill this in. We check it and put your name on the <a class="textlink" href="sponsors">Sponsors page</a>.</p><form class="f" novalidate>`
        + `<div><label class="q" for="sp-n">Name to show</label><input id="sp-n" type="text" maxlength="64" autocomplete="off" aria-describedby="h-sp-n e-sp-n" value="${esc(v.name)}"><p class="hint" id="h-sp-n">Your in-game name or your guild. Everyone can see it.</p><span class="err" id="e-sp-n" role="alert"></span></div>`
        + `<div><span class="q" id="q-sp-v">How did you send it?</span><div class="chips" role="group" aria-labelledby="q-sp-v">${Object.entries(VIA).map(([k, t]) => `<button type="button" data-via="${k}" aria-pressed="${v.via === k}"${v.via === k ? ' class="on"' : ''}>${t}</button>`).join('')}</div><span class="err" id="e-sp-v" role="alert"></span></div>`
        + `<div><label class="q" for="sp-m">Note to us <span class="opt">(optional)</span></label><input id="sp-m" type="text" maxlength="200" autocomplete="off" aria-describedby="h-sp-m" value="${esc(v.msg)}"><p class="hint" id="h-sp-m">How much and when, so we can find it. Only we can see this.</p></div>`
        + `<button class="cta" type="submit">${m ? 'Save changes' : 'Be a sponsor'}</button><p class="said bad" role="alert" hidden></p></form>`;
    });
    be.addEventListener('click', (e) => {
      const v = e.target.closest('[data-via]'), o = e.target.closest('[data-off]');
      if (v) { $$('[data-via]', be).forEach((b) => { b.classList.toggle('on', b === v); b.setAttribute('aria-pressed', String(b === v)); }); $('#e-sp-v', be).textContent = ''; }
      if (e.target.closest('[data-edit]')) { edit = true; draw(); $('#sp-n', be).focus({ preventScroll: true }); }
      if (o) { edit = false; act(o, 'Press again to take it off', () => SPONSOR.off(o.dataset.off), 'Taken off.'); }
    });
    be.addEventListener('input', (e) => { if (e.target.id === 'sp-n') { $('#e-sp-n', be).textContent = ''; e.target.removeAttribute('aria-invalid'); } });
    be.addEventListener('submit', (e) => {
      e.preventDefault(); const f = e.target, n = $('#sp-n', f), name = n.value.trim(), via = ($('[data-via].on', f) || { dataset: {} }).dataset.via || '', said = $('.said', f);
      const no = !name ? 'Type the name to show on the Sponsors page.' : [...name].length > 32 ? 'The name can be up to 32 characters.' : '';
      $('#e-sp-n', f).textContent = no; n.setAttribute('aria-invalid', String(!!no)); $('#e-sp-v', f).textContent = via ? '' : 'Pick how you sent it.'; said.hidden = true;
      if (no) { n.focus(); return; } if (!via) return;
      busy($('[type=submit]', f), async () => { const bad = await SPONSOR.ask(name, via, $('#sp-m', f).value.trim()); if (bad) { said.textContent = bad; said.hidden = false; return; } edit = false; draw(); be.scrollIntoView({ block: 'start' }); toast('Thank you! We check it, then your name goes on the Sponsors page.'); });
    });
    draw(); document.addEventListener('store', draw);
  }

  /* ───────── the Sponsors page: the names, and for our staff who waits for an answer ───────── */
  const list = $('.slist', document), asks = $('.sasks', document);
  if (list) {
    const draw = draws(list, () => SPONSOR.list().map((s) => `<article class="scard"><h2 class="tall">${esc(s.name)}</h2><p>Sponsor since ${new Date(s.at).toLocaleDateString('en-US', { timeZone: 'Asia/Manila', month: 'long', day: 'numeric', year: 'numeric' })}</p>${ME.boss() ? `<button class="textlink" type="button" data-off="${esc(s.id)}" aria-label="Remove ${esc(s.name)}">Remove</button>` : ''}</article>`).join('')
      || '<div class="none"><p>No sponsors yet. Be the first one.</p></div>');
    const wait = draws(asks, () => { const l = ME.boss() ? SPONSOR.asks() : []; asks.hidden = !l.length;
      return l.length ? `<h2 class="tall">Waiting for your answer</h2><p class="hint">Only the leader and officers see this. Check that it arrived first.</p>${l.map((s) => `<article class="sask"><div><h3 class="tall">${esc(s.name)}</h3><p>${VIA[s.via]}, ${WAR.date(s.at)}. Account: ${esc(ME.tag(s.acct || '?'))}</p>${s.msg ? `<p class="smsg">${esc(s.msg)}</p>` : ''}</div><div class="sacts"><button class="cta small" type="button" data-yes="${esc(s.id)}">It arrived, show the name</button><button class="textlink" type="button" data-no="${esc(s.id)}">It did not arrive</button></div></article>`).join('')}` : ''; });
    list.addEventListener('click', (e) => { const o = e.target.closest('[data-off]'); if (o) act(o, 'Press again to remove', () => SPONSOR.off(o.dataset.off), 'The name is off the page.'); });
    asks.addEventListener('click', (e) => { const y = e.target.closest('[data-yes]'), n = e.target.closest('[data-no]');
      if (y) act(y, '', () => SPONSOR.yes(y.dataset.yes), 'The name is on the Sponsors page.'); if (n) act(n, 'Press again to remove the request', () => SPONSOR.off(n.dataset.no), 'Request removed. They get a notification.'); });
    const both = () => { draw(); wait(); }; both(); document.addEventListener('store', both);
  }
});
