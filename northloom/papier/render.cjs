// Rechnet Bilder eines Papier-Shorts mit Chromium (ohne Grafikkarte). Aufruf durch papier.py:
// node render.cjs <ordner der Folge> <plan.json> <ausgabe> <breite> <zeiten, mit Komma>   oder   … voll:<start>:<schritt>
const http = require('http'), fs = require('fs'), path = require('path'), hier = __dirname;
const [, , ordner, plan, ziel, breite, was] = process.argv;
let pw; try { pw = require('playwright'); } catch { try { pw = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright')); } catch { console.error('Playwright fehlt in dieser Umgebung'); process.exit(3); } }
const art = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.otf': 'font/otf' };
const wo = { 'plan.json': plan, 'szenen.js': path.join(ordner, 'szenen.js') };
const server = http.createServer((q, r) => {
  const n = path.basename(q.url.split('?')[0]) || 'index.html', f = wo[n] || [hier, hier + '/../../buero/vendor', hier + '/../fonts'].map(d => path.join(d, n)).find(f => fs.existsSync(f));
  if (!f || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', art[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f));
}).listen(0, '127.0.0.1', async () => {
  let b, code = 0;
  try {
    const opt = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
    b = await pw.chromium.launch(opt).catch(() => pw.chromium.launch({ ...opt, executablePath: '/opt/pw-browsers/chromium' }));
    const p = await b.newPage(), fehler = []; p.on('pageerror', e => fehler.push(e.stack || e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html?w=${breite}`);
    for (let i = 0; i < 600 && !fehler.length && !await p.evaluate('window.ready'); i++) await new Promise(r => setTimeout(r, 100));
    if (fehler.length) throw new Error(fehler[0]);
    const bild = async (t, f) => { const u = await p.evaluate(t => { draw(t); return document.getElementById('c').toDataURL('image/jpeg', .94); }, t); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); };
    const lang = JSON.parse(fs.readFileSync(plan)).lang, m = /^voll:(\d+):(\d+)$/.exec(was);
    if (m) for (let i = +m[1]; i < Math.round(lang * 30); i += +m[2]) await bild(i / 30, path.join(ziel, String(i).padStart(5, '0') + '.jpg'));
    else { let i = 0; for (const t of was.split(',')) await bild(+t, path.join(ziel, `still_${String(i++).padStart(3, '0')}.jpg`)); }
  } catch (e) { console.error(String(e.message || e).slice(0, 1500)); code = 1; }
  await b?.close(); server.close(); process.exit(code);
});
