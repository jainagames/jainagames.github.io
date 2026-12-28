// Used by the online games and by the common admin page.
const J = (() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $('#app'), dlg = $('#dlg');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const vals = o => Object.entries(o || {}), pad = n => String(n).padStart(2, '0');
  const dt = t => new Date(t).toLocaleString('hi-IN-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
  const tm = t => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
  const num = x => +(+x || 0).toFixed(2);
  const on = (sel, fn, r) => $$(sel, r).forEach(b => b.onclick = () => fn(b));
  const openDlg = html => { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); on('[data-x]', () => dlg.close(), dlg); };
  const ask = (q, yes, fn) => { openDlg(`<div class="stack"><h2>${q}</h2><div class="two"><button class="b g" data-x>नहीं</button><button class="b r" id="yes">${yes}</button></div></div>`); $('#yes').onclick = () => { dlg.close(); fn(); }; };
  const tell = q => openDlg(`<div class="stack"><p style="font-weight:700">${q}</p><button class="b" data-x>ठीक है</button></div>`);
  function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hash = s => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7) >>> 0;
  // the same database seen from one folder inside it
  const sub = (db, pre) => !db || !pre ? db : { ...db, get: p => db.get(pre + p), set: (p, v) => db.set(pre + p, v), tx: (p, f) => db.tx(pre + p, f), on: (p, f) => db.on(pre + p, f), top: (p, n) => db.top(pre + p, n), bye: (p, v) => db.bye(pre + p, v) };

  /* ---------- the games ---------- */
  // Eriya and Vibes are races: everybody in a room plays the same board at the same time.
  // sizes: [number, name, seconds]. all = units in a full board, c = marks for one, w = minus, s = bonus for finishing early
  const GAMES = {
    dobble: { name: 'Jaina Dobble', short: 'Dobble', dir: 'dobble', pre: '' },
    eriya: { name: 'Jaina Eriya Yatana', short: 'Eriya Yatana', dir: 'eriya', pre: 'gm/eriya/', sizes: [[6, '6 जोड़ी', 120], [12, '12 जोड़ी', 240], [24, '24 जोड़ी', 480]], all: n => n, base: () => 0, c: 10, w: 1, s: 50, unit: 'जोड़ी', bad: 'गलत चाल', per: 'हर जोड़ी', less: 'हर गलत चाल' },
    vibes: { name: 'Jaina Vibes', short: 'Vibes', dir: 'vibes', pre: 'gm/vibes/', sizes: [[0, 'आसान', 180], [1, 'मध्यम', 360], [2, 'कठिन', 600]], all: () => 12, base: n => n ? 0 : 3, c: 5, w: 5, s: 50, unit: 'साइड', bad: 'मदद', per: 'हर मिली हुई साइड', less: 'हर मदद' },
  };
  const sizeOf = (g, n) => GAMES[g].sizes.find(x => x[0] === n) || GAMES[g].sizes[0];
  // p = {u: units done, b: wrong moves or helps, t: milliseconds used, f: finished}
  const race = (m, p) => !p ? 0 : Math.max(0, num(p.u * m.c - p.b * m.w + (p.f ? Math.ceil(m.s * Math.max(0, 1 - p.t / (m.limit * 1000))) : 0)));
  const raceText = (g, m) => `${GAMES[g].per} +${num(m.c)}, जल्दी पूरा करने पर +${num(m.s)} तक${+m.w ? `, ${GAMES[g].less} −${num(m.w)}` : ''}।`;

  /* ---------- events ---------- */
  const DMODE = { classic: 'Classic Battle', speed: 'Speed Challenge', solo: 'Dobble परीक्षा', quiz: 'प्रश्न परीक्षा' };
  const DROUND = { 14: '14 राउंड', 28: '28 राउंड', 500: '500 अंक' };
  const kind = e => e.goal || e.rounds;
  const isExam = e => !!e && (e.mode === 'quiz' || e.mode === 'solo');
  const what1 = (g, e) => e.mode === 'quiz' ? `${DMODE.quiz}, ${e.rounds || 0} प्रश्न, ${e.mins} मिनट`
    : e.mode === 'race' ? `${sizeOf(g, e.size)[1]}, ${num(e.limit / 60)} मिनट`
    : e.mode === 'solo' ? `${DMODE.solo}, ${e.rounds} राउंड, ${e.mins} मिनट` : `${DMODE[e.mode || 'speed']}, ${DROUND[kind(e)] || kind(e) + ' राउंड'}`;
  const when = e => `${dt(e.start)}, ${tm(e.start)} से ${dt(e.end) === dt(e.start) ? '' : dt(e.end) + ', '}${tm(e.end)}`;
  const examMarks = e => `सही पर +${num(e.c)}, ${+e.w ? `गलत पर −${num(e.w)}` : 'गलत पर अंक नहीं कटेंगे'}।`;
  const goalKey = x => !x.g ? 0 : x.m >= x.g ? x.n : 1e6;
  const byRank = (a, b) => goalKey(a) - goalKey(b) || b.m - a.m || a.w - b.w || a.ms - b.ms;
  function grade(a, key, e) {
    let r = 0, w = 0; [...key].forEach((k, i) => { const x = a?.[i]; if (x === k) r++; else if (x && x !== '-') w++; });
    return { r, w, m: num(Math.max(0, r * e.c - w * e.w)) };
  }
  async function scores(db, e) {                          // {uid: result}; db = the folder of the game
    if (e.mode !== 'quiz') { const l = await db.get('results/' + e.id) || {}; if (isExam(e)) for (const u in l) l[u].exam = 1; return l; }
    const [l, key] = await Promise.all([db.get('exans/' + e.id), db.get('examkey/' + e.id)]);
    return Object.fromEntries(vals(l).map(([u, x]) => [u, { name: x.name, d: x.d, ms: x.t, a: x.a, fin: x.fin, exam: 1, ...grade(x.a, key || '', e) }]));
  }
  async function bothScores(db, e, tw) {                  // game and exam of one event together
    const [g, q] = await Promise.all([scores(db, e), scores(db, tw)]), all = {};
    for (const u of new Set([...Object.keys(g), ...Object.keys(q)])) { const x = g[u], y = q[u]; all[u] = { name: (x || y).name, d: (x || y).d, m: num((x?.m || 0) + (y?.m || 0)), r: (x?.r || 0) + (y?.r || 0), w: (x?.w || 0) + (y?.w || 0), ms: (x?.ms || 0) + (y?.ms || 0), game: x ? x.m : null, quiz: y ? y.m : null }; }
    return { g, q, all };
  }
  const line = (g, p) => 'quiz' in p ? `गेम ${p.game ?? '–'}, परीक्षा ${p.quiz ?? '–'}` : p.exam ? `${p.r} सही, ${p.w} गलत, समय ${clock(p.ms)}` : g === 'dobble' ? `${p.r} सही, ${p.w} गलत टैप` : `${p.r} ${GAMES[g].unit}, ${p.w} ${GAMES[g].bad}, समय ${clock(p.ms)}`;
  const rankList = (g, t, uid) => t.length ? `<ol class="rank">${t.map((p, i) => `<li class="${p.id === uid ? 'me' : ''}"><b class="num">${i + 1}</b><span>${esc(p.name)}${p.d ? ` <span class="mu">(••${esc(p.d)})</span>` : ''}<small>${line(g, p)}</small></span><b class="num">${p.m}</b></li>`).join('')}</ol>` : '<p class="mu">अभी कोई स्कोर नहीं है।</p>';
  const asList = p => Object.values(p?.q || {}).map(q => ({ t: q.t, o: Object.values(q.o || {}) }));
  const LET = ['अ', 'ब', 'स', 'द', 'इ'];
  return { $, $$, app, dlg, esc, vals, pad, dt, tm, clock, num, on, openDlg, ask, tell, rng, hash, sub, GAMES, sizeOf, race, raceText, DMODE, DROUND, kind, isExam, what1, when, examMarks, byRank, grade, scores, bothScores, rankList, asList, LET };
})();
