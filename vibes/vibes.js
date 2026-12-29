// Jaina Vibes: seven six-coloured tiles; every two sides that meet must show the same leshya. Alone or on one phone it needs no internet; online rooms and events come from shared/online.js.
const { $, app, dlg, esc, rng } = J, all = s => [...app.querySelectorAll(s)];
let R = Math.random;                                                         // online: the same numbers on every phone
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('vibes-' + k)) ?? d; } catch (e) { return d; } };
const keep = (k, v) => { try { localStorage.setItem('vibes-' + k, JSON.stringify(v)); } catch (e) {} };
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const time = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const HOME = '<svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7M6 9.5V20h12V9.5"/></svg>', BACK = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';

// words from the back of the printed tiles. fill, text on it, name, shlok, qualities
const L = {
  K: ['#231f20', '#fff', 'कृष्ण', 'अतिरौद्र: सदा क्रोधी, मत्सरी धर्मवर्जित:। निर्दयी वैरसंयुक्त: कृष्णलेश्याधिको नर:॥', ['अधिक रुदन या मारपीट करनेवाला', 'हमेशा क्रोध करनेवाला', 'ईर्ष्या करनेवाला', 'अधार्मिक', 'निर्दयी क्रूर परिणामों से युक्त', 'वैर की परंपरा को बढ़ानेवाला']],
  B: ['#2e3192', '#fff', 'नील', 'अलसो मंदबुद्धिश्च स्त्रीलुब्ध: पर वंचक:। कातरश्च सदा मानी, नीललेश्याधिको नर:॥', ['आलसी', 'मंदबुद्धिवाला', 'स्त्री में आसक्त', 'दूसरों की चीजें चाहनेवाला', 'कायर', 'अभिमानी']],
  O: ['#a5512f', '#fff', 'कापोत', 'शोकाकुल: सदा रुष्ट: परनिन्दात्मशंसक:। संग्रामे प्रार्थते मृत्युं, कापोतक उदाहृत:॥', ['निरंतर शोक में डूबा हुआ', 'हमेशा उदास रहनेवाला', 'दूसरों की निंदा करनेवाला और स्वयं की प्रशंसा करनेवाला', 'संघर्ष से डरनेवाला']],
  R: ['#d8141d', '#fff', 'तेजो', 'विद्यावान् करुणायुक्त:, कार्याकार्यविचारक:। लाभालाभे सदा प्रीतस्तेजोलेश्याधिको नर:॥', ['विद्यावान', 'करुणा से युक्त', 'कार्य अकार्य में विवेक रखनेवाला', 'लाभ-अलाभ में समभाव रखनेवाला', 'सभी से प्रेम करनेवाला']],
  Y: ['#fff200', '#a30016', 'पद्म', 'क्षमाशील: सदा त्यागी, गुरुदेवेषु भक्तिमान्। शुद्धचित्त: सदानन्दी, पद्मलेश्याधिको नर:॥', ['क्षमाशील', 'त्यागवृत्तिवाला', 'देव गुरु के प्रति भक्ति रखनेवाला', 'शुद्धचित्तवाला', 'सदा आनंद में रहनेवाला']],
  W: ['#ffffff', '#a30016', 'शुक्ल', 'रागद्वेषविनिर्मुक्त: शोकनिन्दाविवर्जित:। परमात्मतत्त्वसंपन्न: शुक्ललेश्यो भवेन्नर:॥', ['रागद्वेष से मुक्त', 'शोक से मुक्त', 'निंदा का त्याग करनेवाला', 'परमात्म तत्त्व से संपन्न']],
};
const ORDER = 'KBORYW';
// A tile is its six colours clockwise from the upper left side. Place 0 is the middle; places 1-6 go round clockwise from the upper left.
// This is the printed game; it has exactly one answer.
const PRINT = ['YBRWKO', 'WORYKB', 'OYWKBR', 'KYOWBR', 'WBYOKR', 'YKROWB', 'RKOYBW'];
const LEVELS = [[0, 'आसान', '3 टाइल रखनी है', [0, 1, 3, 5]], [1, 'मध्यम', '6 टाइल रखनी है', [0]], [2, 'कठिन', 'सभी 7 टाइल', []]];
const HELP = 30;                                                              // seconds added for each help
// the 12 meetings: [place, its side, other place, its side]
const MEET = []; for (let i = 0; i < 6; i++) MEET.push([0, i, i + 1, (i + 3) % 6], [i + 1, (i + 2) % 6, (i + 1) % 6 + 1, (i + 5) % 6]);

function newPuzzle() {
  for (;;) {
    const c = mix(ORDER), join = [...Array(6)].map(() => ORDER[Math.floor(R() * 6)]), out = [c.join('')];   // join[i] = colour between ring tiles i and i+1
    for (let i = 0; i < 6; i++) {
      const s = Array(6).fill(''); s[(i + 3) % 6] = c[i]; s[(i + 2) % 6] = join[i]; s[(i + 4) % 6] = join[(i + 5) % 6];
      if (new Set([s[(i + 3) % 6], s[(i + 2) % 6], s[(i + 4) % 6]]).size < 3) break;
      const rest = mix([...ORDER].filter(x => !s.includes(x))); out.push(s.map(x => x || rest.pop()).join(''));
    }
    const same = t => [...t + t].join('').slice(t.indexOf('K'), t.indexOf('K') + 6);
    if (out.length === 7 && new Set(out.map(same)).size === 7) return out;
  }
}

let G = null, tick = 0, M = null, tab = 'net', set = { level: 0, kind: 'print', players: 1, names: ['', '', '', ''], ...load('set', {}) };
const who = i => set.names[i].trim() || `खिलाड़ी ${i + 1}`;
function screen(html, mood) { OL.left(); clearInterval(tick); G = null; app.innerHTML = html; $('.sn')?.replaceWith(snd.button()); snd.mood(mood); scrollTo(0, 0); }

/* ---------- start page ---------- */
function start() {
  M = null;
  screen(`<div class="page st"><header class="top"><a class="ic" href="../index.html" aria-label="Jaina Games का होम">${HOME}</a><h1>Jaina Vibes</h1><i class="sn"></i></header>
    <div class="pics"><button class="tr" id="tr" aria-label="लेश्या वृक्ष, बड़ा देखें"><img src="tree.webp" width="468" height="627" alt="लेश्या वृक्ष: छह व्यक्ति, छह लेश्या"></button></div><div class="ctl">
    <div class="seg s" style="--n:2"><button data-w="net" aria-pressed="${tab === 'net'}">ऑनलाइन</button><button data-w="one" aria-pressed="${tab === 'one'}">इसी फोन पर</button></div>
    ${tab === 'net' ? '<div class="stack" id="ol"></div>' : `    <section><h2>कितना कठिन?</h2><div class="seg" style="--n:3">${LEVELS.map(([n, t, s]) => `<button data-l="${n}">${t}<small>${s}</small></button>`).join('')}</div></section>
    <section><h2>कितने खिलाड़ी?</h2><div class="seg" style="--n:4">${[1, 2, 3, 4].map(n => `<button data-p="${n}">${n === 1 ? 'अकेले' : n}</button>`).join('')}</div></section>
    <section id="kd"><h2>कौन सी पहेली?</h2><div class="seg" style="--n:2"><button data-k="print">असली गेम<small>छपी हुई टाइलें</small></button><button data-k="new">नई पहेली<small>हर बार अलग</small></button></div></section>
    <section id="nm"></section>
    <button class="b start" id="go">खेल शुरू करें</button>`}
    <div class="two"><button class="b g" id="ln">छह लेश्या सीखें</button><details class="how"><summary>कैसे खेलें</summary><ol><li>टाइल खींचकर खाली जगह पर रखें।</li><li>घुमाने के लिए टाइल दबाएँ।</li><li>हर साइड पर एक जैसी लेश्या मिलाएँ।</li></ol></details></div></div></div>`, 'home');
  all('[data-w]').forEach(b => b.onclick = () => { tab = b.dataset.w; start(); });
  $('#ln').onclick = learn; $('#tr').onclick = tree; if (tab === 'net') return OL.panel($('#ol'));
  const paint = () => {
    [['l', 'level'], ['p', 'players'], ['k', 'kind']].forEach(([d, k]) => all(`[data-${d}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[d] === String(set[k]))));
    $('#kd').hidden = set.players > 1; $('#nm').hidden = set.players < 2;
    $('#nm').innerHTML = set.players < 2 ? '' : `<h2>खिलाड़ियों के नाम</h2><div class="names">${[...Array(set.players).keys()].map(i => `<label>खिलाड़ी ${i + 1}<input data-n="${i}" maxlength="14" autocomplete="off" value="${esc(set.names[i])}" placeholder="नाम"></label>`).join('')}</div>`;
    all('[data-n]').forEach(x => x.oninput = () => { set.names[+x.dataset.n] = x.value; keep('set', set); });
  };
  [['l', 'level', Number], ['p', 'players', Number], ['k', 'kind', String]].forEach(([d, k, f]) => all(`[data-${d}]`).forEach(b => b.onclick = () => { set[k] = f(b.dataset[d]); keep('set', set); paint(); }));
  paint(); $('#go').onclick = match;
}
function match() { M = { turn: 0, times: [] }; set.players > 1 ? pass() : play(); }
function pass() {
  screen(`<div class="pass"><p class="num">${esc(who(M.turn))}</p><p>आपकी बारी</p><button class="b start" id="go">शुरू करें</button></div>`, 'lobby');
  $('#go').onclick = () => play();
}

/* ---------- game ---------- */
const S3 = Math.sqrt(3), NS = 'http://www.w3.org/2000/svg';
const corner = (k, r) => [r * Math.cos((-90 + 60 * k) * Math.PI / 180), r * Math.sin((-90 + 60 * k) * Math.PI / 180)];
const hex = r => [...Array(6).keys()].map(k => corner(k, r).map(v => v.toFixed(1)).join(' ')).join(' ');
const mid = (i, r) => { const a = (-120 + 60 * i) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; };       // direction of side i
const tileArt = s => `<g class="sp">${[...s].map((c, i) => { const a = corner((i + 5) % 6, 100), b = corner(i, 100), m = mid(i, 58); return `<path d="M0 0L${a.map(v => v.toFixed(1)).join(' ')}L${b.map(v => v.toFixed(1)).join(' ')}Z" fill="${L[c][0]}" stroke="#2e3192" stroke-width="2.5" stroke-linejoin="round"/><text x="${m[0].toFixed(1)}" y="${(m[1] + 7).toFixed(1)}" fill="${L[c][1]}">${L[c][2]}</text>`; }).join('')}</g><image href="soul.webp" x="-29" y="-29" width="58" height="58"/><polygon class="rim" points="${hex(100)}"/>`;
const side = (t, e) => t.s[(((e - t.r) % 6) + 6) % 6];

function play(net) {
  R = net ? rng(net.seed) : Math.random;
  const one = set.players === 1 || net, sol = !net && one && set.kind === 'print' ? PRINT : newPuzzle(), fix = LEVELS[net ? net.size : set.level][3];
  screen(`<div id="game" class="${net ? 'net' : ''}"><header class="bar"><button class="ic" id="bk" aria-label="खेल छोड़ें">${BACK}</button><h1>${one ? 'Jaina Vibes' : esc(who(M.turn))}</h1><span class="num" id="tm">0:00</span><i class="sn"></i></header>
    ${net ? '<div class="strip" id="strip"></div>' : ''}<div class="inf"><div><span>मिली हुई साइड</span><b class="num" id="ok">0/12</b></div><button class="b g" id="hp">मदद (${net ? `−${net.w} अंक` : `+${HELP} सेकंड`})</button></div>
    <div class="stage" id="st"><svg id="sv" aria-label="पहेली"></svg></div><p class="tip" id="tip" aria-live="polite">टाइल खींचकर रखें। घुमाने के लिए दबाएँ।</p></div>`, 'round');
  const order = mix([0, 1, 2, 3, 4, 5, 6]);
  G = { sol, net, t0: Date.now(), help: 0, sel: null, tiles: sol.map((s, i) => { const lock = fix.includes(i); return { i, s, r: lock ? 0 : 1 + Math.floor(R() * 5), at: lock ? i : null, lock, bay: order.indexOf(i) }; }) };
  // the tray has no gaps: number the loose tiles 0,1,2...
  G.tiles.filter(t => !t.lock).sort((a, b) => a.bay - b.bay).forEach((t, k) => t.bay = k); G.bays = G.tiles.filter(t => !t.lock).length;
  if (net?.saved) { G.help = net.saved.h; net.saved.t.forEach(([at, r, lock, bay], i) => Object.assign(G.tiles[i], { at, r, lock: !!lock, bay })); }
  const sv = $('#sv'), add = (tag, cls, html) => { const g = document.createElementNS(NS, tag); g.setAttribute('class', cls); if (html) g.innerHTML = html; sv.append(g); return g; };
  G.slots = [...Array(7).keys()].map(p => { const e = add('polygon', 'sl'); e.setAttribute('points', hex(97)); e.setAttribute('tabindex', 0); e.setAttribute('role', 'button'); e.setAttribute('aria-label', `जगह ${p + 1}`); e.onclick = () => slotTap(p); e.onkeydown = k => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); slotTap(p); } }; return e; });
  G.tiles.forEach(t => { t.el = add('g', 'tl', tileArt(t.s)); t.el.setAttribute('tabindex', 0); t.el.setAttribute('role', 'button'); t.el.setAttribute('aria-label', `टाइल ${t.i + 1}: ${[...t.s].map(c => L[c][2]).join(', ')}`); t.el.onkeydown = k => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); tileTap(t); } }; });
  G.marks = MEET.map(() => { const e = add('g', 'mk', '<circle r="11" stroke="#fff" stroke-width="2.5"/><path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'); return e; });
  drag(sv);
  $('#bk').onclick = quit; $('#hp').onclick = help;
  const g = G; if (!net) tick = setInterval(() => { if (G === g && !g.end) $('#tm').textContent = time(sec()); }, 300);
  lay(); draw();
}
const sec = () => Math.floor(((G.end || Date.now()) - G.t0) / 1000) + G.help * HELP;
// where everything stands: the flower, and the tray below it (or beside it on wide screens)
function lay() {
  if (!G) return;
  const st = $('#st'), W = st.clientWidth, H = st.clientHeight, n = G.bays, gap = 1.035;
  $('#sv').setAttribute('viewBox', `0 0 ${W} ${H}`);
  const flower = (w, h) => Math.min(w / (3 * S3 * gap + .1), h / (2 + 3 * gap + .1));
  const plan = wide => {
    let best = null;
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      for (let r = 24; r <= 95; r += 1) {
        const tw = cols * (S3 * r + 10) + 4, th = rows * (2 * r + 8) + 4, R = wide ? flower(W - tw - 14, H) : flower(W, H - th - 8);
        if ((wide ? th > H : tw > W) || r > R * .95) continue;
        const v = Math.min(R, 170) + r * .9; if (R > 30 && (!best || v > best.v)) best = { v, R: Math.min(R, 170), r, cols, rows, tw, th, wide };
      }
    }
    return best;
  };
  const a = plan(false), b = plan(true), p = !a || (b && b.v > a.v) ? b : a; G.p = p;
  const fw = p.wide ? W - p.tw - 14 : W, fh = p.wide ? H : H - p.th - 8, cx = fw / 2, cy = fh / 2, D = S3 * p.R * gap;
  G.pos = [[cx, cy], ...[...Array(6).keys()].map(i => { const m = mid(i, D); return [cx + m[0], cy + m[1]]; })];
  const x0 = p.wide ? W - p.tw : (W - p.tw) / 2, y0 = p.wide ? (H - p.th) / 2 : H - p.th; G.tray = [x0, y0, p.tw, p.th];
  G.bay = [...Array(n).keys()].map(k => { const row = Math.floor(k / p.cols), inRow = row === p.rows - 1 ? n - row * p.cols : p.cols, cw = p.tw / p.cols; return [x0 + (p.tw - inRow * cw) / 2 + cw * (k % p.cols + .5), y0 + (row + .5) * (p.th / p.rows)]; });
}
addEventListener('resize', () => { if (G) { lay(); draw(); if (G.end) panel(); } });
const at = p => G.tiles.find(t => t.at === p);
function draw() {
  const k = G.p.R / 100;
  $('#sv').classList.toggle('pick', !!G.sel);
  G.slots.forEach((e, p) => e.setAttribute('transform', `translate(${G.pos[p]}) scale(${k})`));
  G.tiles.forEach(t => {
    const on = t.at != null, [x, y] = on ? G.pos[t.at] : G.bay[t.bay], z = on ? k : G.p.r / 100;
    if (!t.drag) t.el.setAttribute('transform', `translate(${x} ${y}) scale(${z})`);
    t.el.setAttribute('class', `tl${t.lock ? ' lock' : ''}${G.sel === t ? ' sel' : ''}${t.drag ? ' go' : ''}${!t.drag && z < .5 ? ' small' : ''}`);
    t.el.querySelector('.sp').style.transform = `rotate(${t.r * 60}deg)`;
    t.el.querySelectorAll('text').forEach(e => e.style.transform = `rotate(${-t.r * 60}deg)`);
  });
  let ok = 0;
  MEET.forEach(([p, e, q, f], i) => {
    const a = at(p), b = at(q), m = G.marks[i], show = a && b && !a.drag && !b.drag, good = show && side(a, e) === side(b, f); if (good) ok++;
    m.style.display = show ? '' : 'none'; if (!show) return;
    m.setAttribute('transform', `translate(${(G.pos[p][0] + G.pos[q][0]) / 2} ${(G.pos[p][1] + G.pos[q][1]) / 2}) scale(${k})`);
    m.firstChild.setAttribute('fill', good ? '#0b7a3e' : '#c4001d'); m.lastChild.setAttribute('d', good ? 'M-5 0l4 4 6-8' : 'M-4-4L4 4M4-4L-4 4');
  });
  G.back?.forEach((e, p) => e.setAttribute('transform', `translate(${G.pos[p]}) scale(${k})`));
  $('#ok').textContent = ok + '/12'; return ok;
}
const tip = s => { $('#tip').textContent = s; };
function check() {
  const ok = draw(), n = G.net; if (G.end) return;
  if (n) n.progress(ok, G.help, ok === 12, { h: G.help, t: G.tiles.map(t => [t.at, t.r, t.lock ? 1 : 0, t.bay]) });
  if (ok === 12) win();
}
function toBay(t) { const used = G.tiles.filter(x => x !== t && x.at == null && !x.lock).map(x => x.bay); t.at = null; if (used.includes(t.bay)) t.bay = [...Array(G.bays).keys()].find(b => !used.includes(b)); }
function place(t, p) {
  const o = at(p); if (o === t) return true; if (o?.lock) { tip('लाल किनारे वाली टाइल पक्की है।'); return false; }
  const from = t.at; t.at = p; if (o) { if (from != null) o.at = from; else toBay(o); }
  snd.play('open'); return true;
}
function tileTap(t) {
  if (G.end) return;
  if (G.sel && G.sel !== t && t.at != null) { const s = G.sel; G.sel = null; place(s, t.at); return check(); }
  if (t.lock) { tip('लाल किनारे वाली टाइल पक्की है।'); return; }
  if (t.at != null) { t.r++; snd.play('tick'); return check(); }
  G.sel = G.sel === t ? null : t; tip(G.sel ? 'अब खाली जगह दबाएँ।' : 'टाइल खींचकर रखें। घुमाने के लिए दबाएँ।'); draw();
}
function slotTap(p) {
  if (!G || G.end || at(p)) return;
  if (!G.sel) return tip('पहले नीचे से एक टाइल चुनें।');
  const t = G.sel; G.sel = null; place(t, p); tip('घुमाने के लिए टाइल को दबाएँ।'); check();
}
function drag(sv) {
  let d = null;
  const pt = e => { const b = sv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  sv.onpointerdown = e => { const el = e.target.closest('.tl'); if (!el || !G || G.end || d) return; const t = G.tiles.find(x => x.el === el), [x, y] = pt(e); d = { t, x, y, id: e.pointerId, on: false }; try { sv.setPointerCapture(e.pointerId); } catch (x) {} };
  sv.onpointermove = e => {
    if (!d || e.pointerId !== d.id || d.t.lock) return; const [x, y] = pt(e);
    if (!d.on) { if (Math.hypot(x - d.x, y - d.y) < 9) return; d.on = true; d.t.drag = true; G.sel = null; sv.append(d.t.el); draw(); }
    const lift = e.pointerType === 'touch' ? G.p.R * .45 : 0; d.p = [x, y - lift];            // stays visible above the finger
    d.t.el.setAttribute('transform', `translate(${d.p}) scale(${G.p.R / 100 * 1.04})`);
  };
  const up = e => {
    if (!d || e.pointerId !== d.id) return; const { t, on, p } = d; d = null; if (!G || G.end) return;
    if (!on) { if (e.type === 'pointerup') tileTap(t); return; }
    t.drag = false;
    if (e.type === 'pointerup') { const near = G.pos.map(([x, y], i) => [Math.hypot(x - p[0], y - p[1]), i]).sort((a, b) => a[0] - b[0])[0]; if (near[0] < G.p.R) { if (place(t, near[1])) tip('घुमाने के लिए टाइल को दबाएँ।'); } else if (t.at != null) toBay(t); }
    G.marks.forEach(m => sv.append(m)); check();
  };
  sv.onpointerup = up; sv.onpointercancel = up;
  // a captured pointer hides the slot under it, so slots also listen on the click of the picture itself
}
function help() {
  if (!G || G.end) return;
  const p = [0, 1, 2, 3, 4, 5, 6].find(i => { const t = G.tiles[i]; return !(t.at === i && ((t.r % 6) + 6) % 6 === 0); }); if (p == null) return;
  const t = G.tiles[p]; G.sel = null; place(t, p); t.r = Math.round(t.r / 6) * 6; t.lock = true; G.help++;
  tip('एक टाइल सही जगह रख दी।'); snd.play('join'); check();
}
function win() {
  G.end = Date.now(); G.sel = null; if (G.net) { $('#hp').disabled = true; tip(''); draw(); snd.play('right'); return panel(); }
  G.tiles.forEach(t => t.lock = false); $('#tm').textContent = time(sec()); $('#hp').disabled = true; tip(''); draw(); snd.play('right');
  M.times[M.turn] = sec(); M.help = G.help; panel();
}
function panel() {
  if (!G.back) backs();
  $('.done')?.remove(); const [x, y, w, h] = G.tray, st = $('#st'), W = st.clientWidth, H = st.clientHeight, d = document.createElement('div'); d.className = 'done';
  Object.assign(d.style, G.p.wide ? { right: '4px', top: Math.max(4, H / 2 - 110) + 'px', width: Math.max(w - 8, 210) + 'px', height: Math.min(220, H - 8) + 'px' } : { left: '4px', right: '4px', top: Math.min(y, H - 128) + 'px', bottom: '4px' });
  d.innerHTML = `<p class="num">पहेली पूरी!${G.net ? ` ${G.net.marks()} अंक` : ''}</p><button class="b" id="nx">${!G.net && M.turn + 1 < set.players ? 'अगला खिलाड़ी' : 'रिज़ल्ट देखें'}</button>`; st.append(d); $('#nx').onclick = G.net ? () => G.net.result() : next; }
function next() { M.turn++; M.turn < set.players ? pass() : final(); }
function quit() {
  if (!G) return; if (G.net) return G.net.leave(); if (G.end) return next();
  const multi = set.players > 1;
  dlg.innerHTML = `<div class="in"><h2>${multi ? 'यह पहेली छोड़ दें?' : 'खेल छोड़ दें?'}</h2><p>${multi ? `${esc(who(M.turn))} का समय नहीं गिना जाएगा।` : 'यह पहेली यहीं बंद हो जाएगी।'}</p><button class="b" id="no">खेलते रहें</button><button class="b g" id="ys">${multi ? 'छोड़कर आगे बढ़ें' : 'छोड़ दें'}</button>${multi ? '<button class="b g" id="en">पूरा खेल बंद करें</button>' : ''}</div>`;
  dlg.showModal(); $('#no').onclick = () => dlg.close(); $('#ys').onclick = () => { dlg.close(); multi ? next() : start(); }; if (multi) $('#en').onclick = () => { dlg.close(); start(); };
}

/* ---------- the back of the printed tiles: the leshya tree in the middle, the six leshyas round it ---------- */
function backs() {
  const sv = $('#sv'), g0 = G;
  G.back = [...Array(7).keys()].map(p => {
    const e = document.createElementNS(NS, 'g'), l = p && L[ORDER[p - 1]]; e.setAttribute('class', 'bk'); e.setAttribute('tabindex', 0); e.setAttribute('role', 'button'); e.setAttribute('aria-label', p ? l[2] + ' लेश्या' : 'लेश्या वृक्ष');
    e.innerHTML = `<g class="fl" style="animation-delay:${p * .12}s"><polygon points="${hex(100)}" fill="${p ? l[0] : '#a17bb5'}" stroke="#2e3192" stroke-width="3"/>${p ? `<text y="-2" fill="${l[1]}">${l[2]}</text><text class="k" y="28" fill="${l[1]}">लेश्या</text>` : '<image href="tree.webp" x="-52" y="-69.5" width="104" height="139"/>'}</g>`;
    e.onclick = () => p ? card(ORDER[p - 1]) : tree(); e.onkeydown = k => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); e.onclick(); } }; return e;
  });
  setTimeout(() => { if (G !== g0) return; sv.classList.add('over'); G.back.forEach(e => sv.append(e)); snd.play('join'); draw(); }, 900);
}
const pop = html => { dlg.innerHTML = `<div class="in">${html}<button class="b" id="cl">बंद करें</button></div>`; dlg.showModal(); $('#cl').onclick = () => dlg.close(); };
const names = () => `<ol class="six">${[...ORDER].map((c, i) => `<li style="background:${L[c][0]};color:${L[c][1]}">${i + 1}. ${L[c][2]}</li>`).join('')}</ol>`;
const tree = () => pop(`<img class="big" src="tree.webp" alt="लेश्या वृक्ष: छह व्यक्ति, छह लेश्या">${names()}`);
const card = c => pop(one(c));

/* ---------- result and learning ---------- */
function final() {
  const T = M.times, solo = set.players === 1, done = T.filter(x => x != null), best = Math.min(...done); let note = '';
  if (solo) { const k = set.level + set.kind, b = load('best', {}), o = b[k]; if (o == null || T[0] < o) { b[k] = T[0]; keep('best', b); if (o != null) note = 'नया रिकॉर्ड!'; } else note = `अब तक का सबसे कम समय: ${time(o)}`; }
  const top = [...Array(set.players).keys()].filter(i => T[i] === best).map(who), rank = [...Array(set.players).keys()].sort((a, b) => (T[a] ?? 1e9) - (T[b] ?? 1e9));
  const head = solo ? 'पहेली पूरी!' : !done.length ? 'किसी ने पूरी नहीं की' : top.length > 1 ? 'मुकाबला बराबर!' : `${esc(top[0])} जीते!`;
  screen(`<div class="page"><header class="top"><a class="ic" href="../index.html" aria-label="Jaina Games का होम">${HOME}</a><h1>रिज़ल्ट</h1><i class="sn"></i></header>
    <div class="win"><p class="num">${head}</p><p>${note}</p></div>
    <ol class="rank">${solo ? `<li><span></span><span>समय</span><b class="num">${time(T[0])}</b></li><li><span></span><span>मदद ली</span><b class="num">${M.help}</b></li>` : rank.map(i => `<li><b class="num">${T[i] == null ? '' : 1 + done.filter(x => x < T[i]).length}</b><span>${esc(who(i))}</span><b class="num${T[i] == null ? ' no' : ''}">${T[i] == null ? 'पूरी नहीं हुई' : time(T[i])}</b></li>`).join('')}</ol>
    <div class="two"><button class="b" id="ag">फिर खेलें</button><button class="b g" id="ch">बदलकर खेलें</button></div>
    <section><h2>हर लेश्या क्या बताती है</h2>${six()}</section></div>`, 'none');
  snd.play('win'); $('#ag').onclick = match; $('#ch').onclick = start;
}
const one = c => { const [bg, ink, n, sh, q] = L[c]; return `<article class="l" style="background:${bg};color:${ink}"><h3>${n} लेश्या</h3><p class="sh">${sh.replace('। ', '।<br>')}</p><ol>${q.map(x => `<li>${x}</li>`).join('')}</ol></article>`; };
const six = () => `<div class="ls">${[...ORDER].map(one).join('')}</div>`;
function learn() {
  screen(`<div class="page"><header class="top"><button class="ic" id="bk" aria-label="वापस">${BACK}</button><h1>छह लेश्या सीखें</h1><i class="sn"></i></header>
    <p>क्रोध, मान, माया और लोभ से युक्त मन, वचन और काया की प्रवृत्ति से होनेवाले आत्मा के अशुभ, शुभ तथा शुद्ध भावों को ‘लेश्या’ कहते हैं। लेश्या कर्मों को आत्मा से चिपकाती है।</p>
    <div class="tree"><img src="tree.webp" alt="लेश्या वृक्ष: छह व्यक्ति, छह लेश्या">${names()}</div>${six()}</div>`, 'learn');
  $('#bk').onclick = start;
}
start();
OL.setup({ g: 'vibes', screen, home: start, play, learn: () => `<section><h2>हर लेश्या क्या बताती है</h2>${six()}</section>` });
