// Malt das App-Symbol aus der Fahne des Spiels. Aufruf: node tools/bake-icons.js   (braucht Playwright)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 512, height: 512 } });
  await p.goto('file://' + path.join(root, 'index.html'));
  await p.evaluate(() => {
    const flag = NB.bannerSVG(9);
    document.body.innerHTML = '<div id="ic"><div class="banner ai">' + flag + '</div></div>';
    const s = document.createElement('style');
    s.textContent = '#ic{position:fixed;inset:0;display:grid;place-items:center;background:radial-gradient(circle at 42% 34%,#3f6bb0,#1c3260 52%,#0c1428)}' +
      '#ic::before{content:"";position:absolute;left:0;right:0;bottom:0;height:112px;background:linear-gradient(#6d625b,#3a322e);box-shadow:0 -6px 0 #8f8177,0 -14px 24px rgba(0,0,0,.45)}' +
      '#ic .banner{position:relative!important;width:360px!important;height:246px!important;transform:translate(6px,-6px)!important}#ic .bsvg{filter:drop-shadow(8px 10px 8px rgba(0,0,0,.5))}';
    document.head.appendChild(s);
  });
  await p.evaluate(() => document.fonts.ready);
  const src = 'data:image/png;base64,' + (await p.screenshot()).toString('base64');
  for (const [n, s] of [['app-512.png', 512], ['app-192.png', 192], ['app-180.png', 180]]) {
    const d = await p.evaluate(async ([src, s]) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, s, s); return c.toDataURL('image/png').split(',')[1]; }, [src, s]);
    fs.mkdirSync(path.join(root, 'icons'), { recursive: true }); fs.writeFileSync(path.join(root, 'icons', n), Buffer.from(d, 'base64'));
  }
  await b.close();
})();
