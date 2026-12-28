// On the day of an event the home page shows only the game of that event. The events come from the admin page by themselves.
// Dobble, Eriya and Vibes are in the jaina-dobble database, Timeless Orbit in its own. No internet: all four games stay.
(() => {
  const ORBIT = { apiKey: 'AIzaSyA-gTmNBL_56IQxNkBoN3p3suVwdkYU-yk', authDomain: 'timeless-orbit.firebaseapp.com', databaseURL: 'https://timeless-orbit-default-rtdb.asia-southeast1.firebasedatabase.app', projectId: 'timeless-orbit', appId: '1:79114991267:web:62efd0ddeeb99dc55fb116' };
  const NAME = { orbit: 'o', dobble: 'd', eriya: 'e', vibes: 'v' }, DAY = 86400000, IST = 19800000, H = 3600000;
  const main = document.querySelector('main'), box = document.querySelector('.games'), sub = document.querySelector('.sub'), plain = sub.textContent;
  const tm = t => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const until = e => e.g === 'orbit' ? e.end + 3 * H : e.end;                         // for Orbit "end" is only the end of joining
  // from 12 at night (Indian time) of the event day to the next midnight, or 2 hours after a late event
  const today = (e, now) => { const d0 = Math.floor((e.start + IST) / DAY) * DAY - IST; return now >= d0 && now < Math.max(d0 + DAY, until(e) + 2 * H); };
  // index.html?day=2027-01-17 shows the page as it will be on that day at noon
  const look = Date.parse((location.search.match(/[?&]day=(\d{4}-\d\d-\d\d)/)?.[1] || '') + 'T12:00:00+05:30') || 0;
  let list = [], sig = '', off = 0;
  try { list = JSON.parse(localStorage.getItem('jg-events')) || []; } catch (e) {}

  function draw() {
    const now = look || Date.now() + off, l = list.filter(e => NAME[e.g] && today(e, now)).sort((a, b) => a.start - b.start), games = [...new Set(l.map(e => e.g))];
    const say = e => now < e.start ? ['आज का इवेंट', e.g === 'orbit' ? `${tm(e.start)} से ${tm(e.end)} के बीच जुड़ें` : `${tm(e.start)} से ${tm(e.end)}`]
      : now < until(e) ? ['इवेंट अभी चालू है', e.g === 'orbit' ? (now < e.end ? `${tm(e.end)} से पहले जुड़ें` : 'जुड़ने का समय पूरा हुआ') : `${tm(e.end)} तक`] : ['आज का इवेंट पूरा हुआ', 'रिज़ल्ट गेम के अंदर देखें'];
    const show = games.map(g => { const m = l.filter(e => e.g === g); return m.find(e => now >= e.start && now < until(e)) || m.find(e => now < e.start) || m.at(-1); });   // running, else next, else last
    const k = JSON.stringify(show.map(e => [e.g, e.name, ...say(e)])); if (k === sig) return; sig = k;
    main.classList.toggle('focus', show.length > 0); box.style.setProperty('--n', show.length || 4);
    sub.textContent = show.length ? '' : plain; sub.hidden = show.length > 0;
    box.querySelectorAll('.game').forEach(c => {
      const e = show.find(x => c.classList.contains(NAME[x.g])); c.hidden = show.length > 0 && !e; c.querySelector('.evt')?.remove();
      if (!e) return; const [a, b] = say(e), d = document.createElement('div'); d.className = 'evt';
      for (const [cl, t] of [['ev1', a], ['ev2', e.name || ''], ['ev3', b]]) if (t) { const s = document.createElement('span'); s.className = cl; s.textContent = t; d.append(s); }
      c.querySelector('.art').after(d);
    });
  }
  const soon = (l, now) => l.filter(e => e.start && e.end && until(e) > now - DAY && e.start < now + 40 * DAY);
  async function load() {
    const got = [], old = g => list.filter(e => e.g === g), add = (g, o) => Object.values(o || {}).forEach(e => { if (!e.of && !e.closed) got.push({ g, name: e.name, start: e.start, end: e.end }); });
    let S; try { S = await openStore(); off = S.now() - Date.now(); } catch (e) { console.warn(e); return; }
    await Promise.all([
      ...[['dobble', 'events'], ['eriya', 'gm/eriya/events'], ['vibes', 'gm/vibes/events']].map(([g, p]) => S.get(p).then(v => add(g, v)).catch(() => got.push(...old(g)))),
      (async () => {
        try {
          const a = firebase.initializeApp(ORBIT, 'orbit'), read = async () => (await a.database().ref('settings/event').once('value')).val();
          let v; try { v = await read(); } catch (e) { if (!a.auth().currentUser) await a.auth().signInAnonymously(); v = await read(); }
          if (v) got.push({ g: 'orbit', start: v.start, end: v.end });
        } catch (e) { console.warn(e); got.push(...old('orbit')); }
      })(),
    ]);
    list = soon(got, Date.now() + off); try { localStorage.setItem('jg-events', JSON.stringify(list)); } catch (e) {}
    draw();
  }
  draw(); setInterval(draw, 20000); window.JG = { draw };
  const ready = () => window.splashReady && splashReady();
  if (typeof openStore === 'function') load().catch(() => {}).then(ready); else ready();
})();
