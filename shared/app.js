// The site as an app: keeps a copy for bad internet, and the "App install करें" button of the home page.
(() => {
  const root = document.currentScript.src.replace(/shared\/app\.js.*$/, '');
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register(root + 'sw.js').catch(() => {}));
  const b = document.getElementById('inst'); if (!b) return;
  const inApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let ask = null; b.hidden = inApp;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
  addEventListener('appinstalled', () => { ask = null; b.hidden = true; });
  b.onclick = async () => {
    if (ask) { const a = ask; ask = null; a.prompt(); await a.userChoice.catch(() => {}); return; }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const d = document.getElementById('how');
    d.querySelector('ol').innerHTML = (ios ? ['Safari में नीचे <b>Share</b> बटन दबाएँ', '<b>Add to Home Screen</b> चुनें', '<b>Add</b> दबाएँ'] : ['Chrome में ऊपर <b>⋮</b> दबाएँ', '<b>Install app</b> या <b>Add to Home screen</b> चुनें', '<b>Install</b> दबाएँ']).map(t => `<li>${t}</li>`).join('');
    d.showModal();
  };
})();
