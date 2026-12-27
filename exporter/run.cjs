const { chromium } = require('playwright'), fs = require('fs');
(async () => { const b = await chromium.launch(), p = await b.newPage(); p.on('console', m => console.log('LOG', m.text().slice(0, 300))); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('http://localhost:5333/.glb-export/index.html'); await p.waitForFunction('window.run', null, { timeout: 40000 });
const rows = await p.evaluate('run()'); fs.mkdirSync('out', { recursive: true });
for (const r of rows) { fs.writeFileSync('out/' + r.slug + '.glb', Buffer.from(r.data, 'base64')); delete r.data; console.log(JSON.stringify(r)); }
fs.writeFileSync('out/list.json', JSON.stringify(rows, null, 1)); await b.close(); })();