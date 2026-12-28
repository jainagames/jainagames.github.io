// One admin page for all games. Dobble keeps its data where it always was; Eriya and Vibes have a folder each (gm/...).
// Timeless Orbit still has its own database, so its own admin opens inside the Orbit tab.
(() => {
  const { $, $$, app, dlg, esc, vals, pad, dt, tm, clock, num, on, openDlg, ask, tell, sub, GAMES, sizeOf, raceText, DMODE, DROUND, kind, isExam, what1, when, examMarks, byRank, scores, bothScores, asList, LET } = J;
  const GL = Object.keys(GAMES);                            // dobble, eriya, vibes
  let A = null, DB = {}, EV = { dobble: {}, eriya: {}, vibes: {} }, ready = {}, tab = 'ev', offs = [], stop = null;
  const key = e => e.g + '|' + e.id;
  const list = () => GL.flatMap(g => vals(EV[g]).filter(([, e]) => !e.of).map(([id, e]) => ({ g, id, ...e }))).sort((a, b) => b.start - a.start);
  const find = k => list().find(e => key(e) === k);
  const after = e => e && EV[e.g][e.id + 'x'] ? { g: e.g, id: e.id + 'x', ...EV[e.g][e.id + 'x'] } : null;
  const phase = e => { const t = A.now(); return t < e.start ? 'soon' : t < e.end ? 'live' : 'over'; };
  const what = e => what1(e.g, e) + (after(e) ? `. इसके बाद ${what1(e.g, after(e))}` : '');
  const marks = e => e.mode === 'race' ? raceText(e.g, e) : isExam(e) ? examMarks(e) : `सही चित्र +${num(e.c)}, गलत टैप −${num(e.w)}।`;
  const local = t => { const d = new Date(t); return { d: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, t: `${pad(d.getHours())}:${pad(d.getMinutes())}` }; };
  const tag = g => `<span class="tag ${g}">${g === 'orbit' ? 'Timeless Orbit' : GAMES[g].short}</span>`;
  const RULES = 'Eriya और Vibes के लिए Firebase में नए Rules अभी नहीं डले हैं। Realtime Database > Rules में नया टेक्स्ट पेस्ट करके Publish करें।';
  const site = g => location.href.replace(/admin\/.*$/, '') + GAMES[g].dir + '/';

  /* ---------- login ---------- */
  function login(msg = '') {
    stopAll(); app.innerHTML = `<div class="page"><form class="box stack login" id="af"><h1 style="color:var(--red);font-size:28px">Jaina Games एडमिन</h1><p class="mu">Dobble वाला ईमेल और पासवर्ड डालें।</p><label>ईमेल<input id="ae" type="email" autocomplete="username" required></label><label>पासवर्ड<input id="ap" type="password" autocomplete="current-password" required></label><p class="err" id="ax">${msg}</p><button class="b" id="ab">लॉगिन</button><a class="link" style="text-align:center;line-height:44px" href="../index.html">सभी Jaina Games</a></form></div>`;
    $('#af').onsubmit = async ev => {
      ev.preventDefault(); $('#ab').disabled = true;
      try { A = await openAdmin($('#ae').value.trim(), $('#ap').value); await A.get('regs'); open(); }
      catch (x) { console.warn(x); $('#ab').disabled = false; $('#ax').textContent = /permission/i.test(x.message) ? 'यह ईमेल एडमिन नहीं है।' : /network/i.test(x.message + x.code) ? 'इंटरनेट नहीं चल रहा।' : 'ईमेल या पासवर्ड गलत है।'; }
    };
  }
  const stopAll = () => { offs.forEach(f => f()); offs = []; stop?.(); stop = null; };
  async function open() {
    for (const g of GL) { DB[g] = sub(A, GAMES[g].pre); try { EV[g] = await DB[g].get('events') || {}; ready[g] = true; } catch (x) { console.warn(g, x); ready[g] = false; } }
    for (const g of GL) if (ready[g]) offs.push(DB[g].on('events', v => { EV[g] = v || {}; if (tab === 'ev' && $('#ab') && !dlg.open && !$('#ab').dataset.busy) adEvents($('#ab')); }));
    panel('ev');
  }
  async function panel(t, arg) {
    tab = t; stop?.(); stop = null;
    app.innerHTML = `<div class="page"><header class="top"><h1>एडमिन</h1><a class="link" style="line-height:44px" href="../index.html">होम</a>${A.demo ? '' : '<button class="link" id="lo">लॉगआउट</button>'}</header>
      <div class="seg" style="--n:5">${[['ev', 'इवेंट'], ['st', 'स्टूडेंट'], ['rm', 'रूम'], ['op', 'ओपन'], ['to', 'Orbit']].map(([k, x]) => `<button data-t="${k}" aria-pressed="${k === t}">${x}</button>`).join('')}</div>
      ${ready.eriya && ready.vibes || t === 'to' ? '' : `<p class="box err">${RULES}</p>`}<div class="stack" id="ab"><p class="mu">खुल रहा है…</p></div></div>`;
    if ($('#lo')) $('#lo').onclick = () => { closeAdmin(); login(); }; on('[data-t]', b => panel(b.dataset.t));
    try { await ({ ev: adEvents, st: adStudents, rm: adRooms, op: adOpen, to: adOrbit })[t]($('#ab'), arg); } catch (x) { console.warn(x); if ($('#ab')) $('#ab').innerHTML = '<p class="err">डेटा नहीं खुला। इंटरनेट और लॉगिन जाँचें।</p>'; }
  }
  function adOrbit(el) { el.innerHTML = '<p class="mu">Timeless Orbit का PIN अलग है। इसका इवेंट, रजिस्ट्रेशन, परीक्षा और रिज़ल्ट यहीं से चलेगा।</p><iframe class="ofr" title="Timeless Orbit एडमिन" src="../orbit/index.html?admin"></iframe>'; }

  /* ---------- events ---------- */
  function adEvents(el) {
    const l = list(), label = { soon: 'आने वाला', live: 'अभी चालू', over: 'पूरा हुआ' };
    el.innerHTML = `<button class="b" id="ne">नया इवेंट सेट करें</button><p class="mu">जिस दिन इवेंट हो, उस दिन होम पेज पर सिर्फ उसी गेम का बॉक्स दिखेगा।</p>` + (l.length ? l.map(e => { const k = key(e), x = e.mode === 'quiz' ? e : after(e), p = phase(e); return `<div class="box stack"><div><p>${tag(e.g)} <span class="tag ${p}">${e.closed ? 'होम से हटाया गया' : label[p]}</span></p><h3 style="margin-top:6px">${esc(e.name)}</h3><p class="mu">${when(e)}<br>${what(e)}.<br>${marks(e)}${after(e) ? ' परीक्षा: ' + examMarks(after(e)) : ''}</p>${x && !x.rounds ? '<p class="err">इसमें अभी कोई प्रश्न नहीं है।</p>' : ''}</div>
      <div class="acts">${x ? `<button class="b s" data-xq="${key(x)}">प्रश्न (${x.rounds || 0})</button>` : ''}<button class="b g s" data-e="${k}">बदलें</button><button class="b g s" data-s="${k}">स्टूडेंट, रिज़ल्ट</button>${p !== 'over' ? `<button class="b g s" data-c="${k}">मैसेज कॉपी</button>` : `<button class="b g s" data-h="${k}">${e.closed ? 'होम पर दिखाएँ' : 'होम से हटाएँ'}</button>`}${p === 'live' ? `<button class="b g s" data-end="${k}">अभी समाप्त करें</button>` : ''}<button class="b g s" data-d="${k}">हटाएँ</button></div></div>`; }).join('') : '<p class="mu">अभी कोई इवेंट नहीं है।</p>') + '<p class="mu">Timeless Orbit का इवेंट ऊपर “Orbit” में है।</p>';
    $('#ne').onclick = pickGame;
    const up = async (k, p) => { const e = find(k), { g, id, ...v } = e, tw = after(e); await DB[g].set('events/' + id, { ...v, ...p }); if (tw && p.end) await DB[g].set(`events/${tw.id}/end`, p.end); setTimeout(() => tab === 'ev' && panel('ev'), 200); };
    on('[data-xq]', b => { const [g, id] = b.dataset.xq.split('|'); editor({ g, id, ...EV[g][id] }); }, el); on('[data-e]', b => { const e = find(b.dataset.e); e.g === 'dobble' ? dobbleForm(e) : raceForm(e.g, e); }, el); on('[data-s]', b => panel('st', b.dataset.s), el);
    on('[data-c]', b => { const e = find(b.dataset.c); copy(b, `${e.name} (${GAMES[e.g].name})\n${when(e)}\n${what(e)}\nनाम और मोबाइल से पहले रजिस्टर करें:\n${site(e.g)}`); }, el);
    on('[data-h]', b => up(b.dataset.h, { closed: !find(b.dataset.h).closed }), el);
    on('[data-end]', b => ask('इवेंट अभी समाप्त करें?', 'समाप्त करें', () => up(b.dataset.end, { end: A.now() })), el);
    on('[data-d]', b => ask('इवेंट, रजिस्ट्रेशन और रिज़ल्ट हमेशा के लिए हटाएँ?', 'हटाएँ', async () => { const e = find(b.dataset.d); el.dataset.busy = 1; try { await wipe(e.g, e.id + 'x'); await wipe(e.g, e.id); } catch (x) { console.warn(x); tell('नहीं हटा। इंटरनेट जाँचें।'); } panel('ev'); }), el);
  }
  async function wipe(g, id) { const e = EV[g][id]; if (!e) return; for (const p of [...(e.mode === 'quiz' ? ['exans/', 'exam/', 'examkey/'] : []), 'results/', 'regs/', 'regu/', 'events/']) await DB[g].set(p + id, null); }
  function pickGame() {
    openDlg(`<div class="stack"><h2>किस गेम का इवेंट?</h2><div class="pickg">${[['dobble', 'एक जैसा चित्र, या सिर्फ प्रश्न परीक्षा'], ['eriya', 'चित्र और अर्थ की जोड़ी'], ['vibes', 'लेश्या की पहेली'], ['orbit', 'अपने एडमिन में खुलेगा']].map(([g, t]) => `<button class="b ${g}" data-g="${g}">${g === 'orbit' ? 'Timeless Orbit' : GAMES[g].name}<small>${t}</small></button>`).join('')}</div><button class="b g" data-x>बंद करें</button></div>`);
    on('[data-g]', b => { const g = b.dataset.g; dlg.close(); if (g === 'orbit') return panel('to'); if (!ready[g]) return tell(RULES); g === 'dobble' ? dobbleForm() : raceForm(g); }, dlg);
  }
  const dates = e => { const s = local(e?.start || A.now() + 86400000), f = local(e?.end || A.now()); return `<label>इवेंट का नाम<input id="en" maxlength="50" required value="${esc(e?.name)}"></label><label>तारीख<input id="ed" type="date" required value="${s.d}"></label><div class="two"><label>शुरू<input id="e1" type="time" required value="${e ? s.t : '20:00'}"></label><label>समाप्त<input id="e2" type="time" required value="${e ? f.t : '21:00'}"></label></div>`; };
  const examPart = tw => `<div class="box stack" id="tw"><label class="ck"><input type="checkbox" id="xo" ${tw ? 'checked' : ''}><span>गेम के बाद प्रश्न परीक्षा भी लें</span></label><div class="three" id="xf"><label>मिनट<input id="xm" type="number" min="1" max="180" value="${tw?.mins ?? 15}"></label><label>सही पर<input id="xr" type="number" min="0.25" max="100" step="0.25" value="${tw?.c ?? 10}"></label><label>गलत पर −<input id="xw" type="number" min="0" max="50" step="0.25" value="${tw?.w ?? 0}"></label></div><p class="mu" id="xi"></p></div>`;
  const span = () => { const [p, q] = ['#e1', '#e2'].map(i => $(i).value.split(':').map(Number)); return q[0] * 60 + q[1] - p[0] * 60 - p[1]; };
  const foot = '<p class="err" id="ti"></p><p class="err" id="ee"></p><div class="two"><button type="button" class="b g" data-x>बंद करें</button><button class="b" id="sv">सेव करें</button></div>';
  function tips(tw, need) {
    $('#xf').hidden = !$('#xo').checked; $('#xi').textContent = $('#xo').checked ? 'हर स्टूडेंट गेम पूरा होते ही परीक्षा देगा। सेव करने के बाद प्रश्न डालें।' : tw ? 'सेव करने पर इस परीक्षा के प्रश्न भी हट जाएँगे।' : '';
    const t = need, have = span(); $('#ti').textContent = have > 0 && have < t ? `इवेंट का समय ${have} मिनट है। इसके लिए कम से कम ${t} मिनट रखें।` : '';
  }
  // checks and saves an event of any game. make(n) gives the fields of the game itself
  async function store(g, e, tw, { quizOnly, make, frozen }) {
    const err = t => { $('#ee').textContent = t; $('#sv').disabled = false; }; $('#sv').disabled = true;
    const start = new Date($('#ed').value + 'T' + $('#e1').value).getTime(), end = new Date($('#ed').value + 'T' + $('#e2').value).getTime();
    if (!(end > start)) return err('समाप्ति का समय शुरू होने के बाद रखें।');
    const id = e?.id || 'e' + Date.now().toString(36), clash = list().find(x => x.g === g && x.id !== id && !x.closed && start < x.end && end > x.start); if (clash) return err(`इस समय इसी गेम का "${clash.name}" पहले से सेट है।`);
    const two = !quizOnly && $('#xo').checked, xid = id + 'x', live = e && phase(e) === 'live';
    if (live && frozen) return err('चालू इवेंट में गेम का तरीका या समय नहीं बदल सकते।'); if (live && (two !== !!tw || (tw && +$('#xm').value !== tw.mins))) return err('चालू इवेंट में परीक्षा नहीं जोड़ या बदल सकते।');
    try {
      const n = quizOnly ? (await DB[g].get('examkey/' + id) || '').length : 0, xn = two ? (await DB[g].get('examkey/' + xid) || '').length : 0;
      const ev = { name: $('#en').value.trim(), start, end, closed: false, ...make(n) }; await DB[g].set('events/' + id, ev);
      const tv = { name: ev.name, start, end, of: id, mode: 'quiz', rounds: xn, mins: Math.min(180, Math.max(1, +$('#xm').value || 15)), limit: 0, s: 0, c: +$('#xr').value, w: +$('#xw').value, closed: false };
      if (two) await DB[g].set('events/' + xid, tv); else await wipe(g, xid);
      dlg.close(); setTimeout(() => two && !xn ? editor({ g, id: xid, ...tv }) : quizOnly && !n ? editor({ g, id, ...ev }) : panel('ev'), 250);
    } catch (x) { console.warn(x); err('सेव नहीं हुआ। इंटरनेट और Rules जाँचें।'); }
  }
  function raceForm(g, e) {
    const M = GAMES[g], tw = after(e); let size = e?.size ?? M.sizes[1][0];
    openDlg(`<form class="stack" id="ef"><div>${tag(g)}<h2 style="margin-top:6px">${e ? 'इवेंट बदलें' : 'नया इवेंट'}</h2></div>${dates(e)}
      <div class="seg" style="--n:3">${M.sizes.map(([n, t]) => `<button type="button" data-z="${n}" aria-pressed="${n === size}">${t}</button>`).join('')}</div>
      <div class="two"><label>गेम (मिनट)<input id="el" type="number" min="1" max="30" step="0.5" value="${num((e?.limit || sizeOf(g, size)[2]) / 60)}"></label><label>${M.per} +<input id="ec" type="number" min="0.25" max="100" step="0.25" value="${e?.c ?? M.c}"></label><label>जल्दी का बोनस तक<input id="eb" type="number" min="0" max="500" value="${e?.s ?? M.s}"></label><label>${M.less} −<input id="ew" type="number" min="0" max="50" step="0.25" value="${e?.w ?? M.w}"></label></div>
      <p class="mu">एक रूम के सभी खिलाड़ी एक साथ एक जैसा बोर्ड खेलेंगे।</p>${examPart(tw)}${foot}</form>`);
    const t = () => tips(tw, Math.ceil(2 + (+$('#el').value || 5) + ($('#xo').checked ? +$('#xm').value + 2 : 0)));
    on('[data-z]', b => { size = +b.dataset.z; $$('[data-z]', dlg).forEach(q => q.setAttribute('aria-pressed', q === b)); $('#el').value = sizeOf(g, size)[2] / 60; t(); }, dlg);
    $('#ef').oninput = t; t();
    $('#ef').onsubmit = ev => { ev.preventDefault(); const limit = Math.round(+$('#el').value * 60); store(g, e, tw, { frozen: e && (size !== e.size || limit !== e.limit), make: () => ({ mode: 'race', size, limit, c: +$('#ec').value, s: +$('#eb').value, w: +$('#ew').value }) }); };
  }
  function dobbleForm(e) {
    const tw = after(e); let rounds = e && e.mode !== 'quiz' ? kind(e) : 28, md = e?.mode || 'speed';
    openDlg(`<form class="stack" id="ef"><div>${tag('dobble')}<h2 style="margin-top:6px">${e ? 'इवेंट बदलें' : 'नया इवेंट'}</h2></div>${dates(e)}
      <div class="seg" style="--n:2">${vals(DMODE).map(([k, x]) => `<button type="button" data-m="${k}" aria-pressed="${k === md}">${x}</button>`).join('')}</div><p class="mu" id="ei"></p>
      <div class="seg" style="--n:3" id="er">${[14, 28, 500].map(n => `<button type="button" data-er="${n}" aria-pressed="${n === rounds}">${DROUND[n]}</button>`).join('')}</div>
      <div class="two"><label class="fx">पूरी परीक्षा (मिनट)<input id="em" type="number" min="1" max="180" value="${e?.mins ?? 15}"></label><label class="fg">हर राउंड (सेकंड)<input id="el" type="number" min="8" max="${e?.mode === 'classic' ? 120 : 60}" value="${e?.limit || 20}"></label><label>सही पर अंक<input id="ec" type="number" min="0.25" max="100" step="0.25" value="${e?.c ?? 10}"></label><label class="fg">स्पीड बोनस तक<input id="eb" type="number" min="0" max="100" value="${e?.s ?? 10}"></label><label>गलत पर घटें<input id="ew" type="number" min="0" max="50" step="0.25" value="${e?.w ?? 3}"></label></div>${examPart(tw)}${foot}</form>`);
    const t = () => { const x = isExam({ mode: md }), per = (+$('#el').value || 20) + 6.5, game = md === 'quiz' ? 0 : x ? +$('#em').value : 2 + (rounds === 500 ? 60 : rounds) * per / 60; tips(tw, Math.ceil(game + (md === 'quiz' ? +$('#em').value : $('#xo').checked ? +$('#xm').value + 2 : 0))); };
    const show = () => {
      const x = isExam({ mode: md }); $$('.fx', dlg).forEach(q => q.hidden = !x); $$('.fg', dlg).forEach(q => q.hidden = x); $('#er').hidden = md === 'quiz'; $('#tw').hidden = md === 'quiz'; $('[data-er="500"]').hidden = x; if (x && rounds === 500) rounds = 28; $$('[data-er]').forEach(q => q.setAttribute('aria-pressed', +q.dataset.er === rounds));
      $('#ei').textContent = md === 'solo' ? 'हर स्टूडेंट अकेला खेलेगा। सबको एक जैसे कार्ड मिलेंगे।' : md === 'quiz' ? 'आपके अपने प्रश्न। सेव करने के बाद प्रश्न डालें।' : 'इवेंट के लिए Speed Challenge बेहतर है: Classic में अंक साथ वाले खिलाड़ियों पर निर्भर होते हैं।'; t();
    };
    on('[data-m]', b => { const was = md; md = b.dataset.m; $$('[data-m]', dlg).forEach(x => x.setAttribute('aria-pressed', x === b)); if (!e && was !== md) { const d = md === 'quiz' ? [1, 0] : md === 'solo' ? [10, 0] : [10, 3]; $('#ec').value = d[0]; $('#ew').value = d[1]; } show(); }, dlg);
    on('[data-er]', b => { rounds = +b.dataset.er; $$('[data-er]').forEach(x => x.setAttribute('aria-pressed', x === b)); t(); }, dlg); $('#ef').oninput = t; show();
    $('#ef').onsubmit = ev => {
      ev.preventDefault(); const x = isExam({ mode: md }), size = rounds === 500 ? { rounds: md === 'classic' ? 100 : 60, goal: 500 } : { rounds };
      store('dobble', e, tw, { quizOnly: md === 'quiz', frozen: e && ((md !== 'quiz' && rounds !== kind(e)) || md !== (e.mode || 'speed') || (x ? +$('#em').value !== e.mins : +$('#el').value !== e.limit)),
        make: n => ({ ...(x ? { rounds: md === 'quiz' ? n : rounds, mins: Math.min(180, Math.max(1, +$('#em').value || 15)), limit: 0, s: 0 } : { ...size, limit: +$('#el').value, s: +$('#eb').value }), mode: md, c: +$('#ec').value, w: +$('#ew').value }) });
    };
  }

  /* ---------- questions of an exam ---------- */
  function parseQ(text) {
    const good = [], bad = [], letter = s => { s = String(s).trim().replace(/[().]/g, ''); const k = ['1अकAa१', '2बखBb२', '3सगCc३', '4दघDd४', '5इङEe५'].findIndex(x => s.length === 1 && x.includes(s)); return k; };
    const add = (n, t, o, c) => { t = t.trim(); o = o.map(x => x.trim()); if (!t) bad.push(`${n}: प्रश्न खाली है`); else if (o.length < 2 || o.length > 5 || o.some(x => !x)) bad.push(`${n}: 2 से 5 विकल्प चाहिए (${t.slice(0, 30)})`); else if (!(c >= 0 && c < o.length)) bad.push(`${n}: सही जवाब नहीं बताया (${t.slice(0, 30)})`); else good.push({ t: t.slice(0, 500), o: o.map(x => x.slice(0, 200)), c }); };
    text = text.replace(/\r/g, '').trim(); if (!text) return { good, bad };
    if (text.includes('\t')) text.split('\n').filter(l => l.trim()).forEach((l, n) => {
      const c = l.split('\t').map(x => x.trim().replace(/^"(.*)"$/, '$1').replace(/""/g, '"')); while (c.length && !c.at(-1)) c.pop();
      if (c.length > 4 && /^[\d०-९]+[.)]?$/.test(c[0])) c.shift();
      const ans = c.pop() ?? '', t = c.shift() ?? '', o = c.filter(Boolean); let k = o.indexOf(ans); if (k < 0) k = letter(ans);
      if (n === 0 && k < 0) return;                        // heading row
      add('लाइन ' + (n + 1), t, o, k);
    });
    else text.split(/\n\s*\n/).forEach((b, n) => {
      const L = b.split('\n').map(x => x.trim()).filter(Boolean), t = (L.shift() || '').replace(/^(प्रश्न|Q)?\s*[\d०-९]+\s*[.):-]\s*/i, ''); let k = -1; const o = [];
      for (const l of L) {
        const an = l.match(/^(सही\s*)?(उत्तर|जवाब|answer|ans)\s*[:=.-]\s*(.+)$/i); if (an) { const j = o.indexOf(an[3].trim()); k = j >= 0 ? j : letter(an[3]); continue; }
        const star = /^[*✓✔]|[*✓✔]$/.test(l); let x = l.replace(/^[*✓✔]\s*|\s*[*✓✔]$/g, '').replace(/^\(?[A-Ea-e1-5१-५अबसदइकखगघङ]\s*[).:]\s*/, ''); if (star || /^[*✓✔]/.test(x)) { k = o.length; x = x.replace(/^[*✓✔]\s*/, ''); } o.push(x);
      }
      add('प्रश्न ' + (n + 1), t, o, k);
    });
    return { good, bad };
  }
  async function editor(e) {
    const D = DB[e.g]; tab = 'q'; stop?.(); stop = null;
    app.innerHTML = '<div class="page"><header class="top"><h1>प्रश्न</h1><button class="link" id="bk">वापस</button></header><div class="stack" id="ab"><p class="mu">खुल रहा है…</p></div></div>'; $('#bk').onclick = () => panel('ev');
    let p, k; try { [p, k] = await Promise.all([D.get('exam/' + e.id), D.get('examkey/' + e.id)]); } catch (x) { $('#ab').innerHTML = '<p class="err">प्रश्न नहीं खुले। इंटरनेट और Rules जाँचें।</p>'; return; }
    let l = asList(p).map((q, i) => ({ ...q, c: +(k || '')[i] || 0 })); const lock = phase(e) !== 'soon';
    const save = async n => {
      try { await D.set('examkey/' + e.id, n.length ? n.map(q => q.c).join('') : null); await D.set('exam/' + e.id, n.length ? { q: n.map(({ t, o }) => ({ t, o })) } : null); await D.set(`events/${e.id}/rounds`, n.length); l = n; draw(); return true; }
      catch (x) { console.warn(x); tell('प्रश्न सेव नहीं हुए। इंटरनेट जाँचकर फिर कोशिश करें।'); return false; }
    };
    const form = i => {
      const q = l[i] || { t: '', o: ['', '', '', ''], c: -1 }, o = [...q.o]; while (o.length < 4) o.push('');
      openDlg(`<form class="stack" id="qf"><h2>${l[i] ? 'प्रश्न बदलें' : 'नया प्रश्न'}</h2><label>प्रश्न<textarea id="qt" rows="3" maxlength="500" required>${esc(q.t)}</textarea></label><p class="mu">विकल्प लिखें और सही वाले के आगे गोला चुनें।</p>
        ${o.map((x, j) => `<div class="oq"><input type="radio" name="qc" value="${j}" aria-label="विकल्प ${LET[j]} सही है" ${j === q.c ? 'checked' : ''}><input data-qo maxlength="200" aria-label="विकल्प ${LET[j]}" placeholder="विकल्प ${LET[j]}" value="${esc(x)}"></div>`).join('')}
        <p class="err" id="qe"></p><div class="two"><button type="button" class="b g" data-x>बंद करें</button><button class="b">सेव करें</button></div></form>`);
      $('#qf').onsubmit = async ev => {
        ev.preventDefault(); const v = $$('[data-qo]', dlg).map(x => x.value.trim()), pickd = $('[name=qc]:checked', dlg), er = t => $('#qe').textContent = t, t = $('#qt').value.trim();
        const o = v.filter(Boolean); if (!t) return er('प्रश्न लिखें।'); if (o.length < 2) return er('कम से कम 2 विकल्प लिखें।'); if (!pickd || !v[+pickd.value]) return er('सही विकल्प के आगे गोला चुनें।');
        const n = [...l], x = { t, o, c: v.slice(0, +pickd.value).filter(Boolean).length }; if (l[i]) n[i] = x; else n.push(x);
        dlg.close(); await save(n);
      };
    };
    const paste = () => {
      openDlg(`<div class="stack"><h2>एक साथ पेस्ट करें</h2><p class="mu">प्रश्नों के बीच एक खाली लाइन रखें। सही विकल्प के आगे * लगाएँ। Excel से भी कॉपी कर सकते हैं: प्रश्न, विकल्प, आखिर में सही विकल्प (1, 2, 3 या 4)।</p>
        <textarea id="pt" rows="9" placeholder="${esc('पहले तीर्थंकर कौन थे?\nमहावीर स्वामी\n*ऋषभदेव भगवान\nपार्श्वनाथ भगवान\nनेमिनाथ भगवान\n\nअगला प्रश्न…')}"></textarea><p id="pr" class="mu"></p><div class="two"><button class="b g" data-x>बंद करें</button><button class="b" id="pa" disabled>जोड़ें</button></div></div>`);
      let r = { good: [], bad: [] };
      $('#pt').oninput = () => { r = parseQ($('#pt').value); $('#pr').innerHTML = `<b style="color:var(--ok)">${r.good.length} प्रश्न सही मिले।</b>${r.bad.length ? `<br><span class="err">${r.bad.length} में गलती: ${r.bad.slice(0, 4).map(esc).join('; ')}</span>` : ''}`; $('#pa').disabled = !r.good.length || l.length + r.good.length > 100; if (l.length + r.good.length > 100) $('#pr').innerHTML = '<span class="err">एक परीक्षा में 100 प्रश्न तक रख सकते हैं।</span>'; };
      $('#pa').onclick = async () => { dlg.close(); await save([...l, ...r.good]); };
    };
    const draw = () => {
      const el = $('#ab'); if (!el) return;
      el.innerHTML = `<div><h2>${esc(e.name)}</h2><p class="mu">${when(e)}. <b>${l.length} प्रश्न</b>, ${e.mins} मिनट, कुल ${num(l.length * e.c)} अंक।</p></div>
        ${lock ? '<p class="mu">परीक्षा शुरू हो चुकी है, इसलिए प्रश्न नहीं बदल सकते।</p>' : `<div class="two"><button class="b" id="qa">एक प्रश्न जोड़ें</button><button class="b g" id="qp">एक साथ पेस्ट करें</button></div>`}
        ${l.map((q, i) => `<div class="box stack" style="gap:8px"><b style="white-space:pre-line">${i + 1}. ${esc(q.t)}</b><div>${q.o.map((o, j) => `<div ${j === q.c ? 'style="color:var(--ok);font-weight:700"' : ''}>${LET[j]}) ${esc(o)}${j === q.c ? ' ✓' : ''}</div>`).join('')}</div>${lock ? '' : `<div class="two"><button class="b g s" data-qe="${i}">बदलें</button><button class="b g s" data-qd="${i}">हटाएँ</button></div>`}</div>`).join('') || '<p class="mu">अभी कोई प्रश्न नहीं है।</p>'}`;
      if (lock) return;
      $('#qa').onclick = () => form(-1); $('#qp').onclick = paste;
      on('[data-qe]', b => form(+b.dataset.qe), el); on('[data-qd]', b => ask('यह प्रश्न हटाएँ?', 'हटाएँ', () => save(l.filter((_, j) => j !== +b.dataset.qd))), el);
    };
    draw();
  }

  /* ---------- students and results ---------- */
  const copy = (b, t) => navigator.clipboard.writeText(t).then(() => { const o = b.textContent; b.textContent = 'कॉपी हो गया'; setTimeout(() => b.textContent = o, 1500); }).catch(() => openDlg(`<div class="stack"><textarea rows="8" readonly>${esc(t)}</textarea><button class="b" data-x>बंद करें</button></div>`));
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };   // a leading = + - @ would run as a formula in Excel
  function table(el, head, rows, file, extra) {
    el.insertAdjacentHTML('beforeend', `<input id="q" placeholder="नाम या मोबाइल खोजें" aria-label="खोजें"><div class="two"><button class="b g s" id="cp">कॉपी (Excel में पेस्ट)</button><button class="b g s" id="cs">Excel (CSV) डाउनलोड</button></div><div class="scroll"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}${extra ? '<th></th>' : ''}</tr></thead><tbody id="tb2"></tbody></table></div>`);
    const draw = () => { const q = $('#q').value.trim().toLowerCase(); $('#tb2').innerHTML = rows.filter(r => !q || r.join(' ').toLowerCase().includes(q)).map(r => `<tr>${r.slice(0, head.length).map(c => `<td>${esc(c)}</td>`).join('')}${extra ? `<td><button class="b g s" data-rs="${esc(r[head.length])}">रीसेट</button></td>` : ''}</tr>`).join('') || '<tr><td colspan="9" class="mu">कोई नहीं मिला।</td></tr>'; if (extra) on('[data-rs]', b => extra(b.dataset.rs), el); };
    $('#q').oninput = draw; draw();
    $('#cp').onclick = () => copy($('#cp'), [head, ...rows].map(r => r.slice(0, head.length).map(v => String(v).replace(/^[=+\-@]/, "'$&")).join('\t')).join('\n'));
    $('#cs').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + [head, ...rows].map(r => r.slice(0, head.length).map(cell).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = file + '.csv'; a.click(); };
  }
  async function adStudents(el, k) {
    const l = list(), e = l.find(x => key(x) === k) || l.find(x => phase(x) === 'live') || l[0];
    if (!e) { el.innerHTML = '<p class="mu">पहले इवेंट सेट करें। रजिस्टर करने वाले स्टूडेंट यहाँ अपने आप आएँगे।</p>'; return; }
    const D = DB[e.g], tw = after(e), [regs, res] = await Promise.all([D.get('regs/' + e.id), tw ? bothScores(D, e, tw).then(s => s.all) : scores(D, e)]), ex = isExam(e), M = GAMES[e.g];
    const people = vals(regs).map(([mob, r]) => ({ mob, ...r, x: res?.[r.uid] })).sort((a, b) => a.x && b.x ? byRank(a.x, b.x) : a.x ? -1 : b.x ? 1 : a.at - b.at), v = (p, f) => p.x ? f(p.x) : '–';
    el.innerHTML = `<select id="es" aria-label="इवेंट चुनें">${l.map(x => `<option value="${key(x)}" ${key(x) === key(e) ? 'selected' : ''}>${esc(GAMES[x.g].short + ': ' + x.name)}, ${dt(x.start)}</option>`).join('')}</select><p>${tag(e.g)} <b class="big num">${people.length}</b> रजिस्टर, <b class="big num">${people.filter(p => p.x).length}</b> ${ex ? 'परीक्षा दे चुके या दे रहे हैं' : 'खेल चुके'}</p>`;
    $('#es').onchange = ev => panel('st', ev.target.value);
    const head = ['#', 'नाम', 'मोबाइल', ...(tw ? ['कुल', 'गेम', 'परीक्षा'] : ['अंक', M.unit || 'सही', M.bad || 'गलत', 'समय'])];
    table(el, head, people.map((p, i) => [p.x ? i + 1 : '–', p.name, p.mob, v(p, x => x.m), ...(tw ? [p.x?.game ?? '–', p.x?.quiz ?? '–'] : [v(p, x => x.r), v(p, x => x.w), v(p, x => clock(x.ms))]), p.mob]), `${e.g}-${local(e.start).d}`,
      mob => ask(`${esc(regs[mob].name)} का रजिस्ट्रेशन और रिज़ल्ट हटाएँ? वह फिर से रजिस्टर कर सकेगा।`, 'रीसेट करें', async () => { const u = regs[mob].uid; try { if (tw) for (const p of [`exans/${tw.id}/${u}`, `regu/${tw.id}/${u}`, `regs/${tw.id}/${mob}`]) await D.set(p, null); if (e.mode === 'quiz') await D.set(`exans/${e.id}/${u}`, null); for (const p of [`results/${e.id}/${u}`, `regu/${e.id}/${u}`, `regs/${e.id}/${mob}`]) await D.set(p, null); } catch (x) { console.warn(x); return tell('रीसेट नहीं हुआ। इंटरनेट जाँचें।'); } panel('st', key(e)); }));
  }

  /* ---------- rooms now ---------- */
  function adRooms(el) {
    el.innerHTML = '<p id="rs"></p><p class="mu">हर रूम में 6 खिलाड़ी तक। 6 होते ही गेम शुरू, अगला स्टूडेंट नए रूम में जाता है। 90 सेकंड में रूम न भरे तो जितने हैं उतने खेलते हैं।</p><div class="stack" id="rl"></div>';
    const all = {}, un = GL.filter(g => ready[g]).map(g => DB[g].on('rooms', v => { all[g] = v || {}; draw(); }));
    const draw = () => {
      if (!$('#rl')) return; const now = A.now();
      const l = GL.flatMap(g => vals(all[g]).filter(([, R]) => R.meta && R.s && now - R.meta.at < 3 * 3600000).map(([id, R]) => {
        const n = R.s.n, m = R.meta, last = R.s.end || m.rounds, p = vals(R.players).sort((a, b) => a[1].j - b[1].j);
        const done = n > 0 && (g === 'dobble' ? n > last && now >= R.s.at : now > R.s.at + m.limit * 1000 || p.every(([u, x]) => x.off || R.pg?.[u]?.f)), old = !done && now - R.s.at > (g === 'dobble' ? 300000 : m.limit * 1000 + 60000);
        const txt = n === 0 ? `${Math.max(0, Math.ceil((m.at - now) / 1000))} सेकंड बाकी` : g === 'dobble' ? `राउंड ${Math.min(n, last)}${m.goal ? `, ${m.goal} अंक तक` : '/' + m.rounds}` : `${clock(R.s.at + m.limit * 1000 - now)} बाकी`;
        return { g, id, R, p, k: done || old ? 2 : n ? 1 : 0, txt: old ? 'बीच में छूटा' : done ? 'पूरा' : txt };
      })).filter(x => x.p.length).sort((a, b) => a.k - b.k || b.R.meta.at - a.R.meta.at);
      const c = k => l.filter(x => x.k === k), who = a => a.reduce((t, x) => t + x.p.filter(p => !p[1].off).length, 0);
      $('#rs').innerHTML = [['इंतज़ार में', 0], ['खेल रहे हैं', 1], ['पूरे हुए', 2]].map(([t, k]) => `<b class="big num">${c(k).length}</b> रूम ${t}${k < 2 ? ` (${who(c(k))} खिलाड़ी)` : ''}`).join('<br>');
      $('#rl').innerHTML = l.slice(0, 80).map(({ g, id, R, p, txt }) => `<div class="box"><p style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><span>${tag(g)} <b>रूम ${esc(id.slice(-4))}</b></span><b>${txt}</b></p><p class="mu" style="margin-top:6px">${p.length}/6: ${p.map(([, x]) => x.off ? `<s>${esc(x.name)}</s>` : esc(x.name)).join(', ')}${R.s.bot ? ', कंप्यूटर' : ''}</p></div>`).join('') || '<p class="mu">अभी कोई रूम नहीं है।</p>';
    };
    const t = setInterval(draw, 1000); draw(); stop = () => { un.forEach(f => f()); clearInterval(t); };
  }

  /* ---------- open play: best scores of everybody ---------- */
  async function adOpen(el, g = 'dobble') {
    if (!ready[g]) g = 'dobble'; const D = DB[g], cols = g === 'dobble' ? [['c20', 'C14'], ['c40', 'C28'], ['c56', 'C500'], ['20', 'S14'], ['40', 'S28'], ['56', 'S500']] : GAMES[g].sizes.map(([n, t]) => [String(n), t]);
    const [p, ...b] = await Promise.all([A.get('players'), ...cols.map(c => D.get('board/' + c[0]))]);
    const people = vals(p).filter(([u]) => b.some(o => o?.[u]) || g === 'dobble').sort((x, y) => y[1].at - x[1].at), ok = (v, i) => i % 3 === 2 ? v?.g === 500 : v?.n === [14, 28][i % 3] && !v.g;
    el.innerHTML = `<div class="seg" style="--n:3">${GL.map(k => `<button data-gg="${k}" aria-pressed="${k === g}">${GAMES[k].short}</button>`).join('')}</div><p class="mu">इवेंट के बिना खेले गए गेम का सबसे अच्छा स्कोर।${g === 'dobble' ? ' C = Classic, S = Speed। 500 वाले में दिखता है कि कितने राउंड में 500 अंक पूरे हुए।' : ''}</p>`;
    on('[data-gg]', x => panel('op', x.dataset.gg), el);
    table(el, ['नाम', 'मोबाइल', ...cols.map(c => c[1])], people.map(([u, x]) => [x.name, x.mob, ...b.map((o, i) => { const v = o?.[u]; return !v || (g === 'dobble' && !ok(v, i)) ? '–' : v.g ? v.n + ' राउंड' : v.m; })]), 'open-' + g);
    el.insertAdjacentHTML('beforeend', '<div class="two"><button class="b g" id="cb">लीडरबोर्ड खाली करें</button><button class="b g" id="cr">पुराने रूम साफ करें</button></div>');
    $('#cb').onclick = () => ask(`${GAMES[g].short} का पूरा ओपन लीडरबोर्ड हमेशा के लिए खाली करें?`, 'खाली करें', async () => { await D.set('board', null); panel('op', g); });
    $('#cr').onclick = () => ask(`${GAMES[g].short} के सभी रूम हटाएँ? अभी चल रहे गेम भी बंद हो जाएँगे।`, 'साफ करें', async () => { await D.set('rooms', null); await D.set('lobby', null); tell('रूम साफ हो गए।'); });
  }

  /* ---------- start ---------- */
  (async () => {
    app.innerHTML = '<div class="page"><p class="box">खुल रहा है…</p></div>';
    try { if (window.FIREBASE_CONFIG) { await addScript(FB + 'firebase-app-compat.js'); await Promise.all([addScript(FB + 'firebase-auth-compat.js'), addScript(FB + 'firebase-database-compat.js')]); } else window.store = localStore(); A = await openAdmin(); }
    catch (x) { console.warn(x); app.innerHTML = '<div class="page"><div class="box stack"><p class="err">कनेक्शन नहीं हुआ। इंटरनेट जाँचें।</p><button class="b" onclick="location.reload()">फिर कोशिश करें</button></div></div>'; return; }
    A ? open() : login();
  })();
})();
