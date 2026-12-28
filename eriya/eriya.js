// Jaina Eriya Yatana: find the picture and its meaning. Alone or on one phone it needs no internet; online rooms and events come from shared/online.js.
const { $, $$, app, dlg, esc, rng } = J;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('eriya-' + k)) ?? d; } catch (e) { return d; } };
const keep = (k, v) => { try { localStorage.setItem('eriya-' + k, JSON.stringify(v)); } catch (e) {} };
const mix = (a, r = Math.random) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const time = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const BONUS = 25, LEVELS = [[6, 'आसान'], [12, 'मध्यम'], [24, 'पूरा गेम']];
const HOME = '<svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7M6 9.5V20h12V9.5"/></svg>', BACK = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
let G = null, tick = 0, tab = 'net', set = { level: 6, players: 1, names: ['', '', '', ''], ...load('set', {}) };
const who = i => set.names[i].trim() || `खिलाड़ी ${i + 1}`;

function screen(html, mood) { OL.left(); clearInterval(tick); clearTimeout(G?.wait); G = null; app.innerHTML = html; $('.sn')?.replaceWith(snd.button()); snd.mood(mood); scrollTo(0, 0); }

/* ---------- start page ---------- */
function start() {
  screen(`<div class="page"><header class="top"><a class="ic" href="../index.html" aria-label="Jaina Games का होम">${HOME}</a><h1>Eriya Yatana</h1><i class="sn"></i></header>
    <div class="seg s" style="--n:2"><button data-w="net" aria-pressed="${tab === 'net'}">ऑनलाइन</button><button data-w="one" aria-pressed="${tab === 'one'}">इसी फोन पर</button></div>
    ${tab === 'net' ? '<div class="stack" id="ol"></div>' : `    <section><h2>कितनी जोड़ी?</h2><div class="seg" style="--n:3">${LEVELS.map(([n, t]) => `<button data-l="${n}">${t}<small>${n} जोड़ी</small></button>`).join('')}</div></section>
    <section><h2>कितने खिलाड़ी?</h2><div class="seg" style="--n:4">${[1, 2, 3, 4].map(n => `<button data-p="${n}">${n === 1 ? 'अकेले' : n}</button>`).join('')}</div></section>
    <section id="nm"></section>
    <button class="b start" id="go">खेल शुरू करें</button>`}
    <button class="b g" id="ln">सभी 24 कार्ड सीखें</button>
    <section><h2>कैसे खेलें</h2><ol class="rules"><li>दो कार्ड खोलें। एक चित्र, एक उसका अर्थ।</li>${tab === 'net' ? '<li>जोड़ी मिली तो अंक मिलेंगे। आप लगातार खेलते रहेंगे।</li>' : '<li>जोड़ी मिली तो 1 पॉइंट और फिर से आपकी बारी।</li>'}<li>नहीं मिली तो कार्ड बंद होंगे। उनकी जगह याद रखें।</li><li>पूरे गेम में "फिर से खेलें" की जोड़ी मिले, तो एक मौका और मिलेगा।</li><li>ऑनलाइन में सब एक साथ एक जैसा बोर्ड खेलते हैं। ज़्यादा अंक वाला जीतेगा।</li></ol></section></div>`, 'home');
  app.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { tab = b.dataset.w; start(); });
  $('#ln').onclick = learn; if (tab === 'net') return OL.panel($('#ol'));
  const paint = () => {
    app.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.l === set.level));
    app.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.p === set.players));
    $('#nm').hidden = set.players < 2;
    $('#nm').innerHTML = set.players < 2 ? '' : `<h2>खिलाड़ियों के नाम</h2><div class="names">${[...Array(set.players).keys()].map(i => `<label>खिलाड़ी ${i + 1}<input data-n="${i}" maxlength="14" autocomplete="off" value="${esc(set.names[i])}" placeholder="नाम"></label>`).join('')}</div>`;
    app.querySelectorAll('[data-n]').forEach(x => x.oninput = () => { set.names[+x.dataset.n] = x.value; keep('set', set); });
  };
  app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { set.level = +b.dataset.l; keep('set', set); paint(); });
  app.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { set.players = +b.dataset.p; keep('set', set); paint(); });
  paint(); $('#go').onclick = () => play();
}

/* ---------- game ---------- */
// small games take the cards seen least so far, so in a few games every card comes
function choose(n) {
  const seen = load('seen', {}), all = mix([...Array(24).keys()].map(i => i + 1)).sort((a, b) => (seen[a] || 0) - (seen[b] || 0)).slice(0, n);
  all.forEach(i => seen[i] = (seen[i] || 0) + 1); keep('seen', seen);
  return n === 24 ? [...all, BONUS] : all;
}
// net: an online game. The seed gives every player of the room the same cards in the same places
let count = 1, dealt = [];
function play(net) {
  const r = net ? rng(net.seed) : Math.random, all = [...Array(24).keys()].map(i => i + 1);
  const pairs = !net ? choose(set.level) : net.size === 24 ? [...all, BONUS] : mix(all, r).slice(0, net.size), tiles = mix(pairs.flatMap(i => [{ i, k: 'p' }, { i, k: 't' }]), r), n = count = net ? 1 : set.players;
  screen(`<div id="game"><header class="bar"><button class="ic" id="bk" aria-label="खेल छोड़ें">${BACK}</button><h1>Eriya Yatana</h1><span class="num" id="tm">0:00</span><i class="sn"></i></header>
    ${net ? '<div class="strip" id="strip"></div>' : `<div class="ps" id="ps" style="--n:${n === 1 ? 2 : n}"></div>`}
    <div class="board" id="bd"><div class="grid">${tiles.map((t, x) => `<button class="t" data-x="${x}" aria-label="कार्ड ${x + 1}, बंद"><span><img src="cards/back.webp" alt=""><img src="cards/${t.k}${t.i}.webp" alt=""></span></button>`).join('')}</div></div>
    <div class="rd" id="rd" aria-live="polite"></div></div>`, 'round');
  dealt = pairs; G = { tiles, pairs, open: [], got: new Set(), pts: Array(n).fill(0), extra: Array(n).fill(0), turn: 0, moves: 0, bad: 0, net, t0: Date.now(), wait: 0, last: [] };
  $('#bk').onclick = quit;
  $('#bd').onclick = e => { const b = e.target.closest('.t'); if (b) tap(+b.dataset.x); };
  const g = G; if (!net) tick = setInterval(() => { if (G === g && !g.end) $('#tm').textContent = time(sec()); }, 500);
  if (net?.saved) { G.bad = net.saved.bad; G.extra[0] = net.saved.x || 0; (net.saved.got || []).forEach(i => { G.got.add(i); if (i !== BONUS) G.pts[0]++; }); tiles.forEach((t, x) => { if (G.got.has(t.i)) el(x).classList.add('up', 'got'); }); }
  fit(); score(); turnBox();
}
const report = () => G.net?.progress(G.pts[0], G.bad, G.got.size === G.pairs.length, { got: [...G.got], bad: G.bad, x: G.extra[0] });
const sec = () => Math.floor(((G.end || Date.now()) - G.t0) / 1000), el = x => app.querySelector(`[data-x="${x}"]`);
// the biggest square cards that fit the board
function fit() {
  const bd = $('#bd'); if (!bd || !G) return;
  const W = bd.clientWidth - 6, H = bd.clientHeight - 6, n = G.tiles.length; let best = [0, 1];
  const gap = n > 24 ? 5 : 8;
  for (let c = 2; c <= n; c++) { const r = Math.ceil(n / c), s = Math.floor(Math.min((W - gap * (c - 1)) / c, (H - gap * (r - 1)) / r)); if (s > best[0] || (s === best[0] && n % c === 0)) best = [s, c]; }
  const s = Math.min(best[0], 230), g = bd.firstElementChild;
  g.style.setProperty('--s', s + 'px'); g.style.setProperty('--g', gap + 'px'); g.style.setProperty('--w', best[1] * (s + gap) - gap + 1 + 'px');
}
addEventListener('resize', fit);
function score() {
  if (G.net) return;
  const total = G.pairs.filter(i => i !== BONUS).length;
  $('#ps').innerHTML = count === 1
    ? `<div><span>जोड़ी</span><b class="num">${G.pts[0]}/${total}</b></div><div><span>चालें</span><b class="num">${G.moves}</b></div>`
    : G.pts.map((p, i) => `<div class="${i === G.turn ? 'now' : ''}"><span>${esc(who(i))}</span><b class="num">${p}</b>${G.extra[i] ? '<i>1 मौका और</i>' : ''}</div>`).join('');
}
function box(cls, html) { const r = $('#rd'); r.className = 'rd ' + cls; r.innerHTML = html; }
function turnBox(note) { box('turn', count === 1 ? `<div><p class="num">दो कार्ड खोलें</p><p class="mu">चित्र और उसके अर्थ की जोड़ी बनाएँ।</p></div>` : `<div><p class="num">${esc(who(G.turn))}</p><p class="mu">${note || 'आपकी बारी। दो कार्ड खोलें।'}</p></div>`); }
const slot = x => { if (x == null) return '<div class="slot"></div>'; const t = G.tiles[x], c = CARDS[t.i - 1]; return t.k === 'p' || t.i === BONUS ? `<div class="slot pic"><img src="cards/${t.k}${t.i}.webp" alt="${c[0]}"></div>` : `<div class="slot"><b>${c[0]}</b><p>${c[1]}</p></div>`; };
function tap(x) {
  if (!G || G.end || G.got.has(G.tiles[x].i)) return;
  if (G.open.length === 2) shut();                       // the next touch closes the wrong pair at once
  if (G.open.includes(x)) return;
  G.last.forEach(y => el(y).classList.remove('new')); G.last = [];
  const t = G.tiles[x]; G.open.push(x); el(x).classList.add('up'); el(x).setAttribute('aria-label', `${CARDS[t.i - 1][0]}, ${t.k === 'p' ? 'चित्र' : 'अर्थ'}`);
  box('', slot(G.open[0]) + slot(G.open[1]));
  if (G.open.length < 2) return snd.play('open');
  G.moves++;
  const [a, b] = G.open;
  if (G.tiles[a].i === G.tiles[b].i) return pair(a, b, t.i);
  snd.play('wrong'); [a, b].forEach(y => el(y).classList.add('no')); score();
  G.wait = setTimeout(() => { shut(); turnBox(); }, 2600);
}
function shut() {
  clearTimeout(G.wait);
  G.open.forEach(y => { el(y).classList.remove('up', 'no'); el(y).setAttribute('aria-label', `कार्ड ${y + 1}, बंद`); }); G.open = [];
  if (G.net) { if (G.extra[0]) G.extra[0] = 0; else G.bad++; report(); return; }
  if (G.extra[G.turn]) G.extra[G.turn] = 0;
  else G.turn = (G.turn + 1) % count;
  if (count === 1) G.extra[0] = 0;
  score();
}
function pair(a, b, i) {
  G.got.add(i); G.open = []; G.last = [a, b];
  if (i === BONUS) { if (G.net) G.extra[0] = 1; else if (count === 1) G.moves = Math.max(0, G.moves - 1); else G.extra[G.turn] = 1; } else G.pts[G.turn]++;
  [a, b].forEach(y => el(y).classList.add('got', 'new'));
  const c = CARDS[i - 1], solo = i === BONUS && count === 1;
  box('match', `<img src="cards/p${i}.webp" alt=""><div><b>${c[0]}</b><p class="m">${solo ? (G.net ? 'अगली गलत चाल पर अंक नहीं कटेंगे।' : 'यह चाल गिनी नहीं जाएगी।') : c[1]}</p>${solo ? '' : `<p class="x">${c[2]}</p>`}</div>`);
  snd.play('right'); if (i !== BONUS) snd.say(`${c[0].replace(/\(.*?\)/, '')}। ${c[1].replace('(Algae) ', '')}`);
  score(); report();
  if (G.got.size === G.pairs.length && G.net) { G.end = Date.now(); const n = G.net, d = document.createElement('div'); d.className = 'alld'; d.innerHTML = `<p class="num">सब जोड़ी मिल गई! ${n.marks()} अंक</p><button class="b" id="nx">रिज़ल्ट देखें</button>`; $('#bd').append(d); $('#nx').onclick = () => n.result(); }
  else if (G.got.size === G.pairs.length) { G.end = Date.now(); const g = G; G.wait = setTimeout(() => G === g && final(), 5000); $('#rd').onclick = () => G === g && final(); }
}
function quit() {
  if (G?.net) return G.net.leave();
  if (!G || G.end || !G.moves) return G?.end ? final() : start();
  dlg.innerHTML = '<div class="in"><h2>खेल छोड़ दें?</h2><p>यह खेल यहीं बंद हो जाएगा।</p><div class="two"><button class="b" id="no">खेलते रहें</button><button class="b g" id="ys">छोड़ दें</button></div></div>';
  dlg.showModal(); $('#no').onclick = () => dlg.close(); $('#ys').onclick = () => { dlg.close(); start(); };
}

/* ---------- result ---------- */
function final() {
  const { pts, moves, pairs } = G, s = sec(), solo = count === 1, max = Math.max(...pts), top = pts.flatMap((p, i) => p === max ? [who(i)] : []);
  let best = '';
  if (solo) { const all = load('best', {}), o = all[set.level]; if (!o || moves < o.m || (moves === o.m && s < o.s)) { all[set.level] = { m: moves, s }; keep('best', all); best = o ? 'नया रिकॉर्ड! सबसे कम चालें।' : ''; } else best = `अब तक का सबसे अच्छा: ${o.m} चालें, ${time(o.s)}`; }
  const rank = pts.map((p, i) => ({ p, i })).sort((a, b) => b.p - a.p);
  screen(`<div class="page"><header class="top"><a class="ic" href="../index.html" aria-label="Jaina Games का होम">${HOME}</a><h1>रिज़ल्ट</h1><i class="sn"></i></header>
    <div class="win"><p class="num">${solo ? 'सब जोड़ी मिल गई!' : top.length > 1 ? 'मुकाबला बराबर!' : `${esc(top[0])} जीते!`}</p><p>${solo ? best : top.length > 1 ? esc(top.join(' और ')) : ''}</p></div>
    <ol class="rank">${solo ? `<li><span></span><span>चालें</span><b class="num">${moves}</b></li><li><span></span><span>समय</span><b class="num">${time(s)}</b></li>` : rank.map(r => `<li><b class="num">${1 + pts.filter(p => p > r.p).length}</b><span>${esc(who(r.i))}</span><b class="num">${r.p}</b></li>`).join('')}</ol>
    <div class="two"><button class="b" id="ag">फिर खेलें</button><button class="b g" id="ch">बदलकर खेलें</button></div>
    <section><h2>आपने ये कार्ड खोले</h2>${gallery(pairs.filter(i => i !== BONUS).sort((a, b) => a - b))}</section></div>`, 'none');
  snd.play('win'); $('#ag').onclick = () => play(); $('#ch').onclick = start; bind();
}

/* ---------- learn ---------- */
const gallery = l => `<div class="gal">${l.map(i => `<button data-c="${i}" aria-label="${CARDS[i - 1][0]}"><img loading="lazy" src="cards/p${i}.webp" alt=""></button>`).join('')}</div>`;
function bind() {
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
    const i = +b.dataset.c, c = CARDS[i - 1];
    dlg.innerHTML = `<div class="in"><img class="pic" src="cards/p${i}.webp" alt=""><div><b>${c[0]}</b><p class="m">${c[1]}</p></div><p>${c[2]}</p><button class="b" id="ok">बंद करें</button></div>`;
    dlg.showModal(); $('#ok').onclick = () => dlg.close(); snd.say(`${c[0].replace(/\(.*?\)/, '')}। ${c[1].replace('(Algae) ', '')}`);
  });
}
dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
function learn() {
  screen(`<div class="page"><header class="top"><button class="ic" id="bk" aria-label="वापस">${BACK}</button><h1>24 कार्ड सीखें</h1><i class="sn"></i></header><p>चित्र दबाकर अर्थ पढ़ें।</p>${gallery([...Array(24).keys()].map(i => i + 1))}</div>`, 'learn');
  $('#bk').onclick = start; bind();
}
start();
OL.setup({ g: 'eriya', screen, home: start, play, bind, learn: () => `<section><h2>इस गेम के कार्ड</h2><p class="mu" style="margin-bottom:8px">चित्र दबाकर अर्थ पढ़ें।</p>${gallery(dealt.filter(i => i !== BONUS).sort((a, b) => a - b))}</section>` });
