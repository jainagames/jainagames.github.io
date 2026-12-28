// Online rooms, events, exam, results and leaderboard for the race games (Eriya, Vibes).
// A game calls OL.setup({ g, screen, home, play }) and shows OL.panel(element) on its start page.
// play(net) draws the board for net.seed / net.size and reports with net.progress(units, bad, finished, saveState).
const OL = (() => {
  const { $, $$, app, dlg, esc, vals, dt, tm, clock, num, on, openDlg, ask, tell, rng, hash, sub, GAMES, sizeOf, race, raceText, what1, when, examMarks, byRank, scores, bothScores, rankList, asList, LET } = J;
  const WAIT = 90000, MAXP = 6, READY = 4000, LATE = 60000, SHOW = 90000;
  let S = null, D = null, ui, GM, me, events = {}, room = null, tick = null, off = [], state = 'wait', page = '', stopPage = null, size, stop;
  const box = () => window.FIREBASE_CONFIG ? localStorage : sessionStorage, ram = {};
  const mem = { get: k => { try { return JSON.parse(box().getItem(k)); } catch (e) { return ram[k]; } }, set: (k, v) => { ram[k] = v; try { v == null ? box().removeItem(k) : box().setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const isMob = m => /^[6-9]\d{9}$/.test(m), cleanMob = m => m.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  const show = (name, html, mood) => { ui.screen(html, mood); page = name; };
  const left = () => { page = ''; stopPage?.(); stopPage = null; };                        // the game changed the screen
  const top = (t, btn = 'होम') => `<header class="top"><h1>${t}</h1><i class="sn"></i><button class="link" id="ex">${btn}</button></header>`;
  const busy = t => show('busy', `<div class="pass"><p class="num" style="font-size:30px">${t}</p></div>`, 'home');
  const home = () => { leave(false); ui.home(); };

  /* ---------- events ---------- */
  const evList = () => vals(events).filter(([, e]) => !e.of).map(([id, e]) => ({ id, ...e })).sort((a, b) => b.start - a.start);
  const phase = e => { const t = S.now(); return t < e.start ? 'soon' : t < e.end ? 'live' : 'over'; };
  const after = e => e && events[e.id + 'x'] ? { id: e.id + 'x', ...events[e.id + 'x'] } : null;
  const what = e => what1(ui.g, e) + (after(e) ? `. इसके बाद ${what1(ui.g, after(e))}` : '');
  const current = () => { const l = evList().filter(e => !e.closed); return l.find(e => phase(e) === 'live') || l.filter(e => phase(e) === 'soon').at(-1) || l[0] || null; };
  const readyAt = e => e.end + SHOW;

  /* ---------- the online part of the start page ---------- */
  let host = null, no = 0;
  async function panel(el) {
    host = el || host; const my = ++no, h = host; if (!h?.isConnected) return;
    if (state !== 'ok') { h.innerHTML = state === 'wait' ? '<p class="box">ऑनलाइन जुड़ रहा है…</p>' : `<div class="box stack"><p style="font-weight:700">${state === 'rules' ? 'ऑनलाइन खेल जल्द शुरू होगा।' : 'इंटरनेट से नहीं जुड़ पाए।'}</p><p class="mu">तब तक इसी फोन पर खेलें।</p><button class="b" id="one">इसी फोन पर खेलें</button>${state === 'net' ? '<button class="b g" id="again">फिर कोशिश करें</button>' : ''}</div>`; if ($('#one')) $('#one').onclick = () => $('[data-w=one]').click(); if ($('#again')) $('#again').onclick = () => location.reload(); return; }
    const e = current(), ph = e && phase(e); let ev = '', reg = null, x = null, xreg = null;
    try {
      reg = e && ph !== 'over' ? await D.get(`regu/${e.id}/${S.uid}`) : null;
      const done = ph === 'live' && reg?.room ? await D.get(`results/${e.id}/${S.uid}`) : null;
      x = ph === 'live' && done ? after(e) : null; xreg = x ? await D.get(`regu/${x.id}/${S.uid}`) : null;
      const xdone = x ? await examDone(x, xreg) : null;
      if (ph === 'live') ev = `<div class="box stack"><div><h2>${esc(e.name)} अभी चालू है</h2><p class="mu">${when(e)}. ${what(e)}.</p></div>${
        x ? (xdone ? '' : '<p class="okk">गेम पूरा हुआ ✓ अब परीक्षा दीजिए।</p>') + examBox(x, xreg, xdone)
        : done ? `<p class="big num">आपके अंक: ${done.m}</p><p class="mu">आप खेल चुके हैं। रिज़ल्ट ${tm(readyAt(e))} के बाद खुलेगा।</p>`
        : reg?.room ? '<button class="b" id="resume">गेम जारी रखें</button>'
        : reg ? '<button class="b" id="evplay">इवेंट खेलें</button><p class="mu">एक ही मौका मिलेगा। शुरू करने से पहले इंटरनेट जाँच लें।</p>'
        : '<button class="b" id="evreg">रजिस्टर करके खेलें</button>'}</div>`;
      else if (ph === 'soon') ev = `<div class="box stack"><div><h2>${esc(e.name)}</h2><p class="mu">${when(e)}. ${what(e)}.</p></div>${reg ? '<p class="okk">आपका रजिस्ट्रेशन हो गया है। समय पर इसी फोन से आइए।</p>' : '<button class="b" id="evreg">इवेंट में रजिस्टर करें</button>'}</div>`;
    } catch (z) { console.warn(z); ev = '<p class="err">इवेंट की जानकारी नहीं खुली। इंटरनेट जाँचें।</p>'; }
    if (my !== no || !h.isConnected) return;
    size ??= GM.sizes[0][0];
    const lim = () => { const z = sizeOf(ui.g, size); return `${z[2] / 60} मिनट। ${raceText(ui.g, { c: GM.c, w: GM.w, s: GM.s })}`; };
    h.innerHTML = ev + (ph === 'live' ? '<p class="mu">इवेंट के समय ऑनलाइन ओपन गेम बंद रहता है।</p>' : `<section><h2>${ph === 'soon' ? 'तब तक प्रैक्टिस' : 'कौन सा गेम?'}</h2><div class="seg" style="--n:3">${GM.sizes.map(([n, t, s]) => `<button data-z="${n}" aria-pressed="${n === size}">${t}<small>${s / 60} मिनट</small></button>`).join('')}</div></section>
      <button class="b start" id="quick">खेलें</button><div class="two"><button class="b g" id="mk">दोस्तों का रूम बनाएँ</button><button class="b g" id="jn">रूम कोड डालें</button></div>
      <p class="mu">2 से 6 खिलाड़ी एक साथ खेलेंगे। 90 सेकंड में कोई न आए तो कंप्यूटर खेलेगा।</p>`)
      + `<p class="box" id="lm">${lim()}</p><div class="two"><button class="b g" id="res">रिज़ल्ट, लीडरबोर्ड</button><button class="b g" id="nam">${me ? esc(me.name) : 'नाम लिखें'}</button></div>`;
    const bind = (id, fn) => { const b = $('#' + id, h); if (b) b.onclick = fn; };
    on('[data-z]', b => { size = +b.dataset.z; $$('[data-z]', h).forEach(q => q.setAttribute('aria-pressed', q === b)); $('#lm').textContent = lim(); }, h);
    bind('quick', () => need(() => match(null, size))); bind('mk', () => need(() => makeRoom(size))); bind('jn', () => need(joinCode));
    bind('res', () => results()); bind('nam', () => signup(null, () => panel()));
    bind('evreg', () => signup(e, () => panel())); bind('evplay', () => need(() => match(e, e.size))); bind('resume', () => need(() => enter(reg.room, e))); bind('exgo', () => examStart(x, xreg));
  }
  const need = fn => me ? fn() : signup(null, fn);
  function signup(e, next) {
    openDlg(`<form class="stack" id="sf"><h2>${e ? esc(e.name) + ' रजिस्ट्रेशन' : 'आपका नाम'}</h2>
      <label>नाम<input id="sn" maxlength="30" autocomplete="name" required value="${esc(me?.name)}"></label>
      <label>मोबाइल नंबर<input id="sm" inputmode="numeric" autocomplete="tel-national" maxlength="15" required value="${esc(me?.mob)}"></label>
      <p class="mu">${e ? 'एक मोबाइल से एक ही रजिस्ट्रेशन। ' : ''}नंबर सिर्फ एडमिन को दिखेगा।</p><p class="err" id="se"></p>
      <div class="two"><button type="button" class="b g" data-x>बंद करें</button><button class="b" id="sb">${e ? 'रजिस्टर करें' : 'आगे बढ़ें'}</button></div></form>`);
    $('#sf').onsubmit = async ev => {
      ev.preventDefault();
      const name = $('#sn').value.trim().replace(/\s+/g, ' '), mob = cleanMob($('#sm').value), err = t => { $('#se').textContent = t; $('#sb').disabled = false; };
      if (name.length < 2) return err('पूरा नाम लिखें।');
      if (!isMob(mob)) return err('10 अंकों का सही मोबाइल नंबर लिखें।');
      $('#sb').disabled = true;
      try {
        if (e) {
          let old; try { old = await D.get(`regs/${e.id}/${mob}`); } catch (x) { old = { uid: '?' }; }
          if (old && old.uid !== S.uid) return err('यह मोबाइल नंबर इस इवेंट में पहले से रजिस्टर है। फोन बदला हो तो एडमिन से रीसेट करवाएँ।');
          const mine = await D.get(`regu/${e.id}/${S.uid}`);
          if (mine && mine.mob !== mob) return err('इस फोन से एक रजिस्ट्रेशन हो चुका है।');
          if (!old) await D.set(`regs/${e.id}/${mob}`, { name, uid: S.uid, at: S.now() });
          if (!mine) await D.set(`regu/${e.id}/${S.uid}`, { mob });
        }
        me = { name, mob }; mem.set('jd-me', me);
        await S.set('players/' + S.uid, { name, mob, at: S.now() });
        dlg.close(); next();
      } catch (x) { console.warn(x); err('सेव नहीं हुआ। इंटरनेट जाँचकर फिर कोशिश करें।'); }
    };
  }

  /* ---------- rooms ---------- */
  const newCode = () => String(1000 + Math.floor(Math.random() * 9000));
  async function create(n, e, id, at, priv) {
    if (await D.get('rooms/' + id)) return false;
    const z = sizeOf(ui.g, n);
    await D.set(`rooms/${id}/meta`, { size: z[0], limit: e?.limit || z[2], seed: Math.floor(Math.random() * 1e9), at, priv: !!priv, host: S.uid, ev: e?.id || '', c: e?.c ?? GM.c, w: e?.w ?? GM.w, s: e?.s ?? GM.s });
    await D.set(`rooms/${id}/s`, { n: 0, at });
    return true;
  }
  async function match(e, n) {
    busy('रूम ढूँढ रहे हैं…');
    try {
      const key = 'lobby/' + (e ? e.id : 'o' + n), mine = Date.now().toString(36) + newCode();
      const r = await D.tx(key, c => c && c.n < MAXP && c.at - S.now() > 2500 ? { ...c, n: c.n + 1 } : { id: mine, n: 1, at: S.now() + WAIT });
      if (r.v.id === mine) await create(n, e, mine, r.v.at, false);
      await enter(r.v.id, e, key);
    } catch (x) { console.warn(x); fail(); }
  }
  async function makeRoom(n) {
    busy('रूम बना रहे हैं…');
    try { let id; do id = newCode(); while (!await create(n, null, id, S.now() + WAIT, true)); await enter(id); } catch (x) { console.warn(x); fail(); }
  }
  function joinCode() {
    openDlg('<form class="stack" id="jf"><h2>रूम कोड</h2><input id="jc" inputmode="numeric" maxlength="4" aria-label="4 अंकों का कोड" style="font-size:28px;text-align:center"><p class="err" id="je"></p><div class="two"><button type="button" class="b g" data-x>बंद करें</button><button class="b">जुड़ें</button></div></form>');
    $('#jf').onsubmit = async ev => {
      ev.preventDefault();
      const id = $('#jc').value.trim(), R = /^\d{4}$/.test(id) && await D.get('rooms/' + id).catch(() => null), err = t => $('#je').textContent = t;
      if (!R?.meta || !R.s) return err('यह कोड नहीं मिला।');
      if (R.s.n > 0) return err('यह गेम शुरू हो चुका है।');
      if (S.now() > R.meta.at + 15000) return err('यह कोड पुराना हो गया है। नया रूम बनाएँ।');
      if (vals(R.players).filter(p => !p[1].off).length >= MAXP) return err('रूम भर गया है (6 खिलाड़ी)।');
      dlg.close(); enter(id);
    };
  }
  const fail = () => { home(); tell('कनेक्शन नहीं हुआ। इंटरनेट जाँचकर फिर कोशिश करें।'); };
  async function enter(id, e, key) {
    leave(false); const my = room = { id, e, key, R: null };
    if (page !== 'busy') busy('रूम खुल रहा है…');
    setTimeout(() => { if (room === my && !my.R?.meta) { if (key) D.tx(key, c => !c ? null : c.id === id ? null : undefined).catch(() => {}); fail(); } }, 9000);
    try {
      const R = await D.get('rooms/' + id), old = R?.players?.[S.uid]; if (room !== my) return;
      if (!old) await D.set(`rooms/${id}/players/${S.uid}`, { name: me.name, j: S.now() }); else if (old.off) await D.set(`rooms/${id}/players/${S.uid}/off`, null);
      if (room !== my) return;
    } catch (x) { console.warn(x); return fail(); }
    const nb = D.bye(`rooms/${id}/players/${S.uid}/off`, true); if (nb) off.push(nb);
    off.push(D.on('rooms/' + id, v => { if (room === my) { my.R = v; frame(); } })); tick = setInterval(frame, 200);
  }
  function leave(tellRoom) {
    clearInterval(tick); off.forEach(f => f()); off = []; const r = room; room = null;
    if (r && tellRoom) {
      if (r.R?.s?.n === 0) { D.set(`rooms/${r.id}/players/${S.uid}`, null).catch(() => {}); if (r.key) D.tx(r.key, c => !c ? null : c.id === r.id ? (c.n > 1 ? { ...c, n: c.n - 1 } : null) : undefined).catch(() => {}); }
      else D.set(`rooms/${r.id}/players/${S.uid}/off`, true).catch(() => {});
    }
  }
  const begin = bot => D.tx(`rooms/${room.id}/s`, c => !c ? c : c.n === 0 ? { n: 1, at: S.now() + READY, bot: bot ? 1 : 0 } : undefined).catch(x => console.warn(x));
  // an event game never runs past the end of the event
  const endOf = g => Math.min(g.R.s.at + g.R.meta.limit * 1000, g.R.meta.ev && events[g.R.meta.ev] ? events[g.R.meta.ev].end : 9e15);
  function bot(m, ms) {                                    // the computer: the same on every phone
    const r = rng(m.seed + 77), all = GM.all(m.size), b0 = GM.base(m.size), T = m.limit * 1000 * (.6 + r() * .55), k = Math.max(0, Math.min(1, ms / T)), u = b0 + Math.floor((all - b0) * k ** 1.25), f = k >= 1;
    return { u, b: ui.g === 'eriya' ? Math.round(u * 1.3) : Math.floor(k * 2), t: Math.min(ms, T), f: f ? 1 : 0 };
  }
  function table(g) {
    const m = g.R.meta, l = vals(g.R.players).map(([id, p]) => { const q = id === S.uid && g.my ? g.my : g.R.pg?.[id]; return { id, name: p.name, off: p.off, f: q?.f, m: race(m, q), r: q?.u || 0, w: q?.b || 0, ms: q?.t || 0 }; });
    if (g.R.s.bot) { const q = bot(m, Math.max(0, Math.min(S.now(), endOf(g)) - g.R.s.at)); l.push({ id: 'bot', name: 'कंप्यूटर', f: q.f, m: race(m, q), r: q.u, w: q.b, ms: q.t }); }
    return l.sort(byRank);
  }
  function frame() {
    const g = room, R = g?.R; if (!R?.meta || !R.s) return;
    const now = S.now(), { n, at } = R.s, m = R.meta, live = vals(R.players).filter(p => !p[1].off);
    if (R.players?.[S.uid]?.off && !g.back) { g.back = 1; D.set(`rooms/${g.id}/players/${S.uid}/off`, null).finally(() => g.back = 0); }
    if (n === 0) { drawWait(g, live, now); if ((live.length >= MAXP || now >= m.at) && !g.busy) { g.busy = 1; begin(live.length < 2).finally(() => g.busy = 0); } return; }
    if (g.e && !g.claimed) { g.claimed = 1; D.tx(`regu/${g.e.id}/${S.uid}`, c => c && !c.room ? { ...c, room: g.id } : c === null ? null : undefined).catch(() => {}); }
    if (now < at) return countdown(g, Math.max(1, Math.ceil((at - now) / 1000)));
    if (g.fin) return g.hold ? strip(g) : drawFinal(g);
    if (R.pg?.[S.uid]?.f || now >= endOf(g)) { g.my ||= R.pg?.[S.uid] || mem.get('og-' + g.id)?.p || { u: 0, b: 0, t: m.limit * 1000, f: 0 }; return finish(g); }
    if (!g.on) startGame(g);
    const s = Math.ceil((endOf(g) - now) / 1000), el = $('#tm'); if (el) { el.textContent = clock(endOf(g) - now); el.classList.toggle('low', s <= 15); }
    snd.mood(s <= 15 ? 'thrill' : s <= 45 ? 'rise' : 'round'); if (s <= 10 && g.tk !== s) { g.tk = s; snd.play('tick'); }
    strip(g);
  }
  function strip(g) {
    const el = $('#strip'); if (!el) return; const t = table(g), h = [...t].sort((a, b) => (b.id === S.uid) - (a.id === S.uid)).map(p => `<span class="${p.id === S.uid ? 'me' : ''}${p.off ? ' off' : ''}">${esc(p.id === S.uid ? 'आप' : p.name.split(' ')[0])}${p.f ? ' ✓' : ''} <b>${p.m}</b></span>`).join('');
    if (g.strip !== h) { g.strip = h; el.innerHTML = h; }
  }
  function startGame(g) {
    const m = g.R.meta, old = mem.get('og-' + g.id); g.on = true;
    page = 'game'; g.my = old?.p || g.R.pg?.[S.uid] || { u: GM.base(m.size), b: 0, t: 0, f: 0 };
    let last = 0, timer = 0; const send = () => { clearTimeout(timer); timer = 0; last = Date.now(); D.set(`rooms/${g.id}/pg/${S.uid}`, g.my).catch(() => {}); };
    ui.play({ seed: m.seed, size: m.size, w: m.w, saved: old?.s || null,
      progress(u, b, f, s) {
        if (room !== g || g.fin) return; g.my = { u, b, t: Math.max(0, Math.min(S.now(), endOf(g)) - g.R.s.at), f: f ? 1 : 0 }; mem.set('og-' + g.id, { p: g.my, s });
        if (f) { send(); g.hold = true; if (g.R.s.bot) g.t = table(g); finish(g); g.wait = setTimeout(() => { g.hold = false; }, 90000); }   // saved at once, but the finished board stays until the player goes on
        else if (Date.now() - last > 900) send(); else timer ||= setTimeout(send, 900);
        strip(g);
      },
      marks: () => race(m, g.my), result() { clearTimeout(g.wait); g.hold = false; frame(); },
      leave() { if (g.hold) return this.result(); ask(g.e ? 'इवेंट से बाहर जाएँ? समय चलता रहेगा।' : 'गेम छोड़ दें?', 'बाहर जाएँ', () => { leave(true); home(); }); },
    });
    page = 'game'; send();
  }
  function countdown(g, c) {
    if (page !== 'count') { show('count', `<div class="pass"><p>${g.R.s.bot ? 'कंप्यूटर के साथ मुकाबला' : 'सब तैयार?'}</p><p class="num" id="cn" style="font-size:120px;line-height:1"></p><p class="mu">${raceText(ui.g, g.R.meta)}</p></div>`, 'count'); }
    if (g.cd !== c) { g.cd = c; $('#cn').textContent = c; snd.play('count', c); }
  }
  function drawWait(g, live, now) {
    const m = g.R.meta, s = Math.max(0, Math.ceil((m.at - now) / 1000));
    if (page !== 'lobby') {
      show('lobby', `<div class="page">${top('खिलाड़ियों का इंतज़ार', 'बाहर')}
        ${m.priv ? `<div class="box stack" style="text-align:center"><p class="mu">दोस्तों को यह कोड भेजें</p><p class="num code">${g.id}</p><a class="b g" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${GM.name} खेलें! रूम कोड: ${g.id}\n${location.origin + location.pathname}`)}">WhatsApp पर भेजें</a></div>` : ''}
        <div style="text-align:center"><p class="num" id="lf"></p><p class="mu">सेकंड बाकी. ${sizeOf(ui.g, m.size)[1]}, ${num(m.limit / 60)} मिनट</p></div><ol class="rank" id="pl"></ol><div class="stack" id="wb"></div></div>`, 'lobby');
      $('#ex').onclick = () => { leave(true); home(); }; g.pk = '';
    }
    $('#lf').textContent = s; snd.mood(s <= 10 ? 'lobbyEnd' : 'lobby'); if (s <= 5 && s > 0 && g.tk !== s) { g.tk = s; snd.play('tick'); }
    const key = live.map(p => p[0]).join(); if (g.pk === key) return; g.pk = key;
    if (g.lc && live.length > g.lc) snd.play('join'); g.lc = live.length;
    live.sort((a, b) => a[1].j - b[1].j);
    $('#pl').innerHTML = Array.from({ length: MAXP }, (_, i) => live[i] ? `<li class="${live[i][0] === S.uid ? 'me' : ''}"><b class="num">${i + 1}</b><span>${esc(live[i][1].name)}</span><span></span></li>` : `<li><b class="num" style="opacity:.3">${i + 1}</b><span class="mu" style="font-weight:400">खाली जगह</span><span></span></li>`).join('');
    $('#wb').innerHTML = live.length > 1 && m.priv && m.host === S.uid ? '<button class="b" id="st">अभी शुरू करें</button>' : live.length < 2 && !m.ev ? '<button class="b" id="st">अभी कंप्यूटर से खेलें</button>' : `<p class="mu" style="text-align:center">${live.length < 2 ? 'कोई न आया तो कंप्यूटर आपके साथ खेलेगा।' : 'समय पूरा होते ही या 6 खिलाड़ी होते ही गेम शुरू होगा।'}</p>`;
    if ($('#st')) $('#st').onclick = async () => { $('#st').disabled = true; if (g.key) await D.tx(g.key, c => !c ? null : c.id === g.id ? null : undefined).catch(() => {}); if (room === g) begin(live.length < 2); };
  }

  /* ---------- after the game: my marks are final at once, the others may still be playing ---------- */
  async function finish(g) {
    if (g.fin) return; g.fin = true; if (dlg.open) dlg.close();
    const m = g.R.meta, p = g.my, rec = { name: me.name, d: me.mob.slice(-2), m: race(m, p), r: p.u, w: p.b, ms: p.t, at: S.now(), n: m.size }, e = m.ev ? { id: m.ev, ...events[m.ev] } : null;
    if (!g.R.pg?.[S.uid]?.f) D.set(`rooms/${g.id}/pg/${S.uid}`, p).catch(() => {});
    let note = ''; const save = async () => {
      if (e) { if (!await D.get(`results/${e.id}/${S.uid}`)) await D.set(`results/${e.id}/${S.uid}`, rec); return `इवेंट का रिज़ल्ट ${tm(readyAt(e))} के बाद खुलेगा।`; }
      const k = `board/${m.size}/${S.uid}`, o = await D.get(k); if (!o || rec.m > o.m) { await D.set(k, rec); return 'लीडरबोर्ड में यह आपका सबसे अच्छा स्कोर है।'; } return `आपका सबसे अच्छा स्कोर ${o.m} है।`;
    };
    for (let k = 0; k < 4 && !note; k++) { try { note = await save(); } catch (x) { console.warn(x); await new Promise(z => setTimeout(z, 1500)); } }
    g.note = note || 'अंक सेव नहीं हुए। इस स्क्रीन का फोटो लेकर एडमिन को भेजें।'; mem.set('og-' + g.id, null); g.saved = true; g.sig = '';
  }
  function drawFinal(g) {
    const m = g.R.meta, now = S.now(), t = table(g), over = now > endOf(g) + 1500 || t.every(p => p.f || p.off || p.id === S.uid || (p.id === 'bot')), x = m.ev && after({ id: m.ev });
    if (page !== 'final') {
      show('final', `<div class="page">${top('रिज़ल्ट')}<div class="win"><p class="num" id="fh"></p><p id="fs"></p></div><div id="ft"></div><p class="mu" id="fn"></p><div class="two">${m.ev ? '' : '<button class="b" id="ag">फिर खेलें</button>'}<button class="b ${x ? '' : 'g'}" id="hm">${x ? 'अब परीक्षा दें' : 'होम'}</button></div>${ui.learn?.() || ''}</div>`, 'none'); ui.bind?.();
      $('#ex').onclick = $('#hm').onclick = home; if ($('#ag')) $('#ag').onclick = () => match(null, m.size); $('#hm').disabled = $('#ex').disabled = true; if ($('#ag')) $('#ag').disabled = true;
    }
    if (g.saved && $('#hm').disabled) $$('#hm,#ex,#ag').forEach(b => b.disabled = false);
    if (over && !g.t) { g.t = t; if (g.R.s.bot) g.t = t; }
    const l = g.t || t, pos = l.findIndex(p => p.id === S.uid) + 1, sig = JSON.stringify([l.map(p => [p.id, p.m, p.f]), over, g.note]); if (g.sig === sig) return; g.sig = sig;
    $('#fh').textContent = !over ? `आपके अंक: ${race(m, g.my)}` : pos === 1 ? 'आप जीत गए!' : `आप ${pos} नंबर पर रहे`;
    $('#fs').textContent = over ? `${race(m, g.my)} अंक. ${g.my.u}/${GM.all(m.size)} ${GM.unit}.` : 'बाकी खिलाड़ी अभी खेल रहे हैं…';
    $('#ft').innerHTML = rankList(ui.g, l, S.uid); $('#fn').textContent = g.note || 'अंक सेव हो रहे हैं…';
    if (over && !g.bell) { g.bell = 1; snd.play(pos === 1 ? 'win' : 'end'); }
  }

  /* ---------- exam after the game: the admin's questions, one clock, answers locked until the event is over ---------- */
  const endFor = (e, at) => Math.min(at + e.mins * 60000, (events[e.id] || e).end);
  const examDone = async (e, reg) => !reg?.room ? null : (await D.get(`exans/${e.id}/${S.uid}`))?.fin || S.now() > endFor(e, reg.at) + LATE;
  function examBox(e, reg, done) {
    if (!e.rounds) return '<p class="err">प्रश्न अभी तैयार नहीं हैं। थोड़ी देर बाद आइए।</p>';
    if (done) return `<p class="big num">परीक्षा जमा हो गई है</p><p class="mu">रिज़ल्ट ${tm(readyAt(e))} के बाद खुलेगा।</p>`;
    return `<p class="mu">${examMarks(e)}</p><button class="b" id="exgo">परीक्षा ${reg?.room ? 'जारी रखें' : 'शुरू करें'}</button>`;
  }
  function examStart(e, reg) {
    if (reg?.room) return examOpen(e);
    openDlg(`<div class="stack"><h2>${esc(e.name)}</h2><p><b>${what1(ui.g, e)}</b><br>${examMarks(e)}</p><ul style="margin:0;padding-left:20px"><li>परीक्षा एक ही बार दे सकते हैं।</li><li>शुरू करते ही समय चलने लगेगा और रुकेगा नहीं।</li><li>${tm(e.end)} बजे परीक्षा सबके लिए बंद हो जाएगी।</li><li>पेज बंद हो जाए तो इसी फोन से दोबारा खोलकर जारी रखें।</li></ul><div class="two"><button class="b g" data-x>अभी नहीं</button><button class="b" id="exy">शुरू करें</button></div></div>`);
    $('#exy').onclick = () => { dlg.close(); examOpen(e); };
  }
  async function examOpen(e) {
    busy('परीक्षा खुल रही है…');
    try {
      if (!await D.get(`regu/${e.id}/${S.uid}`)) {        // the registration of the game counts for the exam too
        const { mob } = await D.get(`regu/${e.of}/${S.uid}`);
        if (!await D.get(`regs/${e.id}/${mob}`)) await D.set(`regs/${e.id}/${mob}`, { name: me?.name || 'स्टूडेंट', uid: S.uid, at: S.now() });
        await D.set(`regu/${e.id}/${S.uid}`, { mob });
      }
      // the starting time is written once by the server, so a refresh never gives extra time
      await D.tx(`regu/${e.id}/${S.uid}`, c => c && !c.room ? { ...c, room: 'exam', at: S.stamp() } : c === null ? null : undefined);
      const reg = await D.get(`regu/${e.id}/${S.uid}`); if (!reg?.at) throw new Error('no start time');
      const [p, old] = await Promise.all([D.get('exam/' + e.id), D.get(`exans/${e.id}/${S.uid}`)]), qs = asList(p); if (!qs.length) throw new Error('no questions');
      if (old?.fin) return home();
      quiz(e, reg.at, qs, old);
    } catch (x) { console.warn(x); home(); tell('परीक्षा नहीं खुली। इंटरनेट जाँचकर फिर कोशिश करें। समय शुरू हो चुका हो तो जल्दी करें।'); }
  }
  function quiz(e, at, qs, old) {
    const N = qs.length, key = 'jd-ex-' + e.id, r = rng(hash(S.uid + e.id)), order = qs.map((_, i) => i);
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const a = [...(mem.get(key) || old?.a || '')].slice(0, N); while (a.length < N) a.push('-');
    let i = Math.max(0, order.findIndex(x => a[x] === '-')), sent = false, turn = 0, tk = 0;
    const rec = fin => ({ name: me?.name || 'स्टूडेंट', d: me?.mob?.slice(-2) || '', a: a.join(''), t: Math.max(0, Math.min(S.now(), endFor(e, at)) - at), ...(fin ? { fin: true } : {}) });
    const note = t => { if ($('#xs')) $('#xs').textContent = t; };
    const save = () => {
      mem.set(key, a.join('')); const my = ++turn; note('सेव हो रहा है…');
      setTimeout(() => my === turn && $('#xs')?.textContent === 'सेव हो रहा है…' && note('इंटरनेट धीमा है। जवाब फोन में सुरक्षित है।'), 5000);
      D.set(`exans/${e.id}/${S.uid}`, rec()).then(() => my === turn && note('जवाब सेव है ✓')).catch(() => my === turn && note('जवाब सेव नहीं हुआ। इंटरनेट जाँचें।'));
    };
    const finishIt = async () => {
      if (sent) return; sent = true; if (dlg.open) dlg.close(); busy('जमा हो रहा है… पेज बंद न करें।');
      const ok = await Promise.race([D.set(`exans/${e.id}/${S.uid}`, rec(true)).then(() => true, () => false), new Promise(k => setTimeout(() => k(false), Math.max(8000, endFor(e, at) + LATE - S.now())))]);
      show('sent', `<div class="page">${top(ok ? 'परीक्षा जमा हो गई' : 'परीक्षा पूरी')}<div class="box stack"><p>${ok ? 'आपके जवाब सुरक्षित पहुँच गए हैं।' : 'आखिरी जवाब नहीं पहुँच पाए। जो जवाब पहले सेव हो चुके थे, वे गिने जाएँगे।'}</p><p class="big num">रिज़ल्ट ${tm(readyAt(events[e.id] || e))} के बाद</p></div><button class="b" id="hm">होम</button></div>`, 'home');
      $('#hm').onclick = $('#ex').onclick = home; if (ok) snd.play('right');
    };
    show('quiz', `<div class="exw"><div class="gt"><b id="xt" class="num"></b><div class="barx"><i id="tb"></i></div><button class="link" id="ex">जमा करें</button></div>
      <div class="exq" id="xq"></div><p class="mu" id="xs"></p><div class="two"><button class="b g" id="xp">पिछला</button><button class="b" id="xn"></button></div><div class="pal" id="xl"></div></div>`, 'none');
    const draw = () => {
      const q = qs[order[i]], my = a[order[i]];
      $('#xq').innerHTML = `<p class="mu">प्रश्न ${i + 1} / ${N}</p><h2>${esc(q.t)}</h2><div class="stack" style="gap:10px">${q.o.map((o, k) => `<button class="op" data-o="${k}" aria-pressed="${my === String(k)}"><b>${LET[k]}</b><span>${esc(o)}</span></button>`).join('')}</div>${my !== '-' ? '<button class="link" id="xc">जवाब हटाएँ</button>' : ''}`;
      $('#xl').innerHTML = order.map((x, k) => `<button data-q="${k}" class="${a[x] !== '-' ? 'on' : ''}" ${k === i ? 'aria-current="true"' : ''}>${k + 1}</button>`).join('');
      $('#xp').disabled = i === 0; $('#xn').textContent = i === N - 1 ? 'जमा करें' : 'अगला';
      on('[data-o]', b => { a[order[i]] = b.dataset.o; save(); draw(); }, app); on('[data-q]', b => { i = +b.dataset.q; draw(); }, app);
      if ($('#xc')) $('#xc').onclick = () => { a[order[i]] = '-'; save(); draw(); };
    };
    const sure = () => { const l = a.filter(x => x === '-').length; ask(l ? `${l} प्रश्न बाकी हैं। फिर भी जमा करें?` : 'परीक्षा जमा करें? इसके बाद जवाब नहीं बदल सकेंगे।', 'जमा करें', finishIt); };
    $('#xp').onclick = () => { i--; draw(); }; $('#xn').onclick = () => { if (i === N - 1) sure(); else { i++; draw(); } }; $('#ex').onclick = sure; draw();
    const total = Math.max(1, endFor(e, at) - at), run = () => {
      const l = endFor(e, at) - S.now(), s = Math.ceil(l / 1000), el = $('#xt'); if (el) { el.textContent = clock(l); el.classList.toggle('low', s <= 60); $('#tb').style.width = Math.max(0, Math.min(100, l / total * 100)) + '%'; }
      if (s <= 10 && s > 0 && s !== tk) { tk = s; snd.play('tick'); } if (l <= 0) { stopPage?.(); stopPage = null; finishIt(); }
    }, ti = setInterval(run, 250); stopPage = () => clearInterval(ti); run();
  }
  async function paper(e) {
    try {
      const [mine, k, p] = await Promise.all([D.get(`exans/${e.id}/${S.uid}`), D.get('examkey/' + e.id), D.get('exam/' + e.id)]), qs = asList(p); if (!mine || !k || !qs.length) return '';
      return `<h2>मेरे जवाब</h2>${qs.map((q, i) => { const a = mine.a[i], c = +k[i]; return `<div class="box"><b>${i + 1}. ${esc(q.t)}</b><p class="okk">सही: ${esc(q.o[c])}</p><p class="mu">${a === k[i] ? 'आपका जवाब सही है ✓' : !a || a === '-' ? 'आपने जवाब नहीं दिया' : 'आपका जवाब: ' + esc(q.o[+a])}</p></div>`; }).join('')}`;
    } catch (x) { return ''; }
  }

  /* ---------- results and leaderboard ---------- */
  async function results(tab, evId, part = 'all') {
    const l = evList(), cur = current(); tab ||= cur && !cur.closed ? 'ev' : 'lb'; const e = l.find(x => x.id === evId) || cur || l[0]; if (!e) tab = 'lb';
    show('results', `<div class="page">${top('रिज़ल्ट')}${l.length ? `<div class="seg s" style="--n:2"><button data-t="ev" aria-pressed="${tab === 'ev'}">इवेंट</button><button data-t="lb" aria-pressed="${tab === 'lb'}">लीडरबोर्ड</button></div>` : ''}<div class="stack" id="rb"><p class="mu">खुल रहा है…</p></div></div>`, 'learn');
    $('#ex').onclick = home; on('[data-t]', b => results(b.dataset.t, evId)); const rb = $('#rb');
    if (tab === 'lb') {
      const draw = async n => {
        let b; try { b = rankList(ui.g, vals(await D.top('board/' + n, 50)).map(([id, p]) => ({ id, ...p })).sort(byRank), S.uid); } catch (x) { b = '<p class="err">लीडरबोर्ड नहीं खुला। इंटरनेट जाँचें।</p>'; }
        if (!rb.isConnected) return; rb.innerHTML = `<div class="seg s" style="--n:3">${GM.sizes.map(([k, t]) => `<button data-b="${k}" aria-pressed="${k === n}">${t}</button>`).join('')}</div>${b}`; on('[data-b]', q => draw(+q.dataset.b), rb);
      }; return draw(size ?? GM.sizes[0][0]);
    }
    let body; const tw = after(e);
    if (phase(e) !== 'over') body = `<p class="big num">रिज़ल्ट ${dt(e.end)}, ${tm(readyAt(e))} के बाद</p>`;
    else if (S.now() < readyAt(e)) { body = '<p class="big num">रिज़ल्ट तैयार हो रहा है…</p><p class="mu">यह पेज 1-2 मिनट में अपने आप खुलेगा।</p>'; const t = setTimeout(() => page === 'results' && results('ev', e.id), readyAt(e) - S.now() + 1500); stopPage = () => clearTimeout(t); }
    else try {
      const srt = o => rankList(ui.g, vals(o).map(([id, p]) => ({ id, ...p })).sort(byRank), S.uid);
      if (tw) { const s = await bothScores(D, e, tw); body = `<div class="seg s" style="--n:3">${[['all', 'कुल'], ['g', 'गेम'], ['q', 'परीक्षा']].map(([k, t]) => `<button data-p="${k}" aria-pressed="${k === part}">${t}</button>`).join('')}</div>` + srt(s[part]) + (part === 'q' ? await paper(tw) : ''); }
      else body = srt(await scores(D, e));
    } catch (x) { console.warn(x); body = '<p class="err">रिज़ल्ट नहीं खुला। इंटरनेट जाँचें।</p>'; }
    if (!rb.isConnected) return;
    rb.innerHTML = `${l.length > 1 ? `<select id="es" aria-label="इवेंट चुनें">${l.map(x => `<option value="${x.id}" ${x.id === e.id ? 'selected' : ''}>${esc(x.name)}, ${dt(x.start)}</option>`).join('')}</select>` : ''}<div><h2>${esc(e.name)}</h2><p class="mu">${when(e)}. ${what(e)}.</p></div>${body}`;
    if ($('#es')) $('#es').onchange = ev => results('ev', ev.target.value); on('[data-p]', b => results('ev', e.id, b.dataset.p), rb);
  }

  /* ---------- start ---------- */
  async function setup(o) {
    ui = o; GM = GAMES[o.g];
    try {
      S = window.store = await Promise.race([openStore(), new Promise((_, n) => setTimeout(() => n(new Error('slow')), 20000))]); D = sub(S, GM.pre); me = mem.get('jd-me');
      events = await D.get('events') || {}; state = 'ok';
    } catch (x) { console.warn(x); state = /permission/i.test(x.message + x.code) ? 'rules' : 'net'; return panel(); }
    D.on('events', v => { events = v || {}; if (!dlg.open) panel(); }); panel();
    let was; setInterval(() => { const e = current(), k = e ? e.id + phase(e) : ''; if (was !== undefined && was !== k && !dlg.open && !room && !page) panel(); was = k; }, 3000);
  }
  return { setup, panel, left, get online() { return !!room; } };
})();
