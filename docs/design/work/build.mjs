// node build.mjs radix [図の名前...]
// 図ごとに: 高さを測る → キャンバス用の .dc.html（canvas/）と撮影用の .html（out/）を書く → 2 倍で PNG に撮る → ../images/ へ写す
// Chrome の場所が違うときは環境変数 CHROME で指定する
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const [which, ...only] = process.argv.slice(2);
const { figures } = await import(`./${which}.mjs`);
const out = join(here, 'out', which), canvas = join(here, 'canvas'); // canvas: キャンバスへ送る .dc.html
const images = join(here, '..', 'images');
for (const d of [out, canvas, images]) mkdirSync(d, { recursive: true });

const plain = (body, extra = '') => `<!doctype html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<style>body{margin:0}</style>\n</head>\n<body>\n${body}\n${extra}</body>\n</html>\n`;
const dc = (title, body, h) => `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
body{margin:0}
</style>
</helmet>
${body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1128,"height":${h}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
const chrome = args => execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

// 1 枚だけ作り直すときも、ほかの図の高さを残す（canvas-index.mjs が全部の図の高さを読むため）
const sizesPath = join(out, 'sizes.json');
const sizes = existsSync(sizesPath) ? JSON.parse(readFileSync(sizesPath, 'utf8')) : {};
for (const [name, fig] of Object.entries(figures)) {
  if (only.length && !only.includes(name)) continue;
  const file = join(out, `${name}.html`);
  writeFileSync(file, plain(fig.html.replace('{{H}}', 'auto'), '<script>document.title = "H=" + Math.ceil(document.body.firstElementChild.getBoundingClientRect().height) + ";W=" + document.documentElement.scrollWidth</script>\n'));
  const dom = chrome(['--window-size=1128,400', '--dump-dom', pathToFileURL(file).href]);
  const [, h, w] = dom.match(/<title>H=(\d+);W=(\d+)<\/title>/);
  if (+w > 1128) throw new Error(`${name}: 幅 ${w}px が 1128px を超えている`);
  const body = fig.html.replace('{{H}}', `${h}px`);
  writeFileSync(file, plain(body));
  writeFileSync(join(canvas, `${name}.dc.html`), dc(fig.title, body, h));
  chrome([`--window-size=1128,${h}`, '--force-device-scale-factor=2', `--screenshot=${join(out, fig.png)}`, pathToFileURL(file).href]);
  copyFileSync(join(out, fig.png), join(images, fig.png));
  sizes[name] = { h: +h, title: fig.title, png: fig.png };
  console.log(name, h, fig.png);
}
writeFileSync(sizesPath, JSON.stringify(sizes, null, 1));
