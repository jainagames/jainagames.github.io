/* Opening picture with the name under it. It covers the page until the page is ready, so no "loading" screen is seen.
   <script src=".../splash.js" data-again="1"></script> as the first thing in <body>; the page calls splashReady() when it can be used.
   First time in a visit, for every page by itself: at least 2.5 seconds. After that only while the page loads (data-again) or not at all. */
(function () {
  var me = document.currentScript, base = me.src.replace(/splash\.js.*$/, ''), again = me.dataset.again, seen = 0, t0, ready = 0, shown = 0, done = 0;
  window.splashReady = function () { ready = 1; check(); };
  var key = 'toSplash:' + location.pathname.replace(/index\.html$/, '');
  try { seen = sessionStorage.getItem(key); sessionStorage.setItem(key, '1'); } catch (e) {}
  var H = document.documentElement; 
  if (/[?&]admin/.test(location.search) || window.top !== window || (seen && !again)) { H.classList.remove('spl'); return; }
  var css = document.createElement('style');
  css.textContent = '@font-face{font-family:SplashB;font-weight:800;font-display:block;src:url(' + base + 'fonts/baloo-2-devanagari-800-normal.woff2);unicode-range:U+0900-097F,U+200C-200D}@font-face{font-family:SplashB;font-weight:800;font-display:block;src:url(' + base + 'fonts/baloo-2-latin-800-normal.woff2);unicode-range:U+0000-00FF}' +
    '#splash{--w:min(100vw,calc((100vh - 118px)*.98),680px);--w:min(100vw,calc((100dvh - 118px)*.98),680px);position:fixed;inset:0;z-index:9999;background:#431e1d;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:opacity .45s}' +
    '#splash.bye{opacity:0;pointer-events:none}' +
    '#splash img{display:block;flex:none;width:var(--w);height:auto;-webkit-mask:linear-gradient(#0000,#000 5%,#000 93%,#0000);mask:linear-gradient(#0000,#000 5%,#000 93%,#0000)}' +
    '#splash p{margin:0;height:92px;flex:none;box-sizing:border-box;padding:6px 10px 0;text-align:center;white-space:nowrap;color:#ffe3b0;font:800 clamp(17px,5.6vw,27px)/1.35 SplashB,"Nirmala UI","Noto Sans Devanagari",sans-serif;letter-spacing:0}' +
    '#splash p b{display:block;font:inherit;color:#fff;font-size:1.13em}' +
    '#splash i{height:8px;display:flex;gap:9px;flex:none;opacity:0;transition:opacity .4s}#splash.slow i{opacity:.75}#splash i s{width:8px;height:8px;border-radius:50%;background:#ffb45c;animation:spd 1.2s infinite}#splash i s:nth-child(2){animation-delay:.2s}#splash i s:nth-child(3){animation-delay:.4s}@keyframes spd{50%{opacity:.2}}' +
    '@media (max-height:480px){#splash{--w:min(46vw,calc(100vh*.98));--w:min(46vw,calc(100dvh*.98));flex-direction:row;gap:12px;flex-wrap:nowrap}#splash p{height:auto;font-size:clamp(17px,2.9vw,26px);padding:0}#splash i{position:absolute;bottom:14px}}';
  document.head.appendChild(css);
  var d = document.createElement('div'); d.id = 'splash';
  d.innerHTML = '<img src="' + base + 'art/guruma.webp" width="1070" height="1087" alt="किरण की उज्ज्वल प्रभा"><p>आत्मलक्ष्यी साध्वीरत्ना<b>पूज्य श्री किरणप्रभाजी म. सा.</b></p><i><s></s><s></s><s></s></i>';
  me.after(d); setTimeout(function () { H.classList.remove('spl'); }, 60);   // the page was dark until now, so nothing is seen before the picture
  var im = d.firstChild;
  function off() { if (done) return; done = 1; d.className = 'bye'; setTimeout(function () { d.remove(); }, 500); }
  function check() { if (!done && ready && shown && (seen || Date.now() - t0 >= 2500)) off(); }
  function go() { if (shown) return; shown = 1; t0 = Date.now(); check(); setTimeout(check, 2510); setTimeout(function () { if (!done) d.className = 'slow'; }, 3500); }
  if (im.complete && im.naturalWidth) go(); else { im.onload = go; im.onerror = go; }
  setTimeout(go, 4000); setTimeout(off, 12000);   // never keeps anybody out: gone after 12 seconds whatever happens
})();
