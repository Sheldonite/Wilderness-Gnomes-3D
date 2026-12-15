// Keep dist/ intact for hosting. The standalone edition has no fetches, imports
// or sibling resources, so it can also start directly from a file: URL.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname, join, posix } from 'node:path'

const output = 'Play Wilderness Gnomes.html'
const files = new Map()
const mime = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.woff': 'font/woff', '.woff2': 'font/woff2',
}
function index(folder = '') {
  for (const dirent of readdirSync(join('dist', folder), { withFileTypes: true })) {
    const key = posix.join(folder, dirent.name)
    if (dirent.isDirectory()) index(key)
    else if (dirent.isFile()) files.set(key, join('dist', key))
  }
}
index()

function keyOf(path, folder = '') {
  const key = posix.join(path.startsWith('/') ? '' : folder, decodeURIComponent(path.split(/[?#]/)[0]).replace(/^\/+/, ''))
  if (!files.has(key)) throw new Error('Missing bundled file ' + key)
  return key
}
const read = key => readFileSync(files.get(key), 'utf8')
const data = key => {
  const type = mime[extname(key).toLowerCase()]
  if (!type) throw new Error('Unknown asset type for ' + key)
  return 'data:' + type + ';base64,' + readFileSync(files.get(key), 'base64')
}
const embed = (path, folder) => /^(?:data:|#)/.test(path) ? path : data(keyOf(path, folder))

// The public directory contains runtime paths assembled from character, music
// and surface names. These are intentionally absent from Vite's import graph.
const runtime = Object.create(null)
for (const key of files.keys()) {
  if (!key.startsWith('assets/') && mime[extname(key).toLowerCase()]) runtime[key] = data(key)
}

const css = path => {
  const key = keyOf(path)
  const text = read(key).replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (_, quote, url) =>
    'url("' + embed(url, posix.dirname(key)) + '")')
  return '<style>' + text.replace(/<\/style/gi, '<\\/style') + '</style>'
}
const entry = /<script\b[^>]*\bsrc="([^"]+)"[^>]*>\s*<\/script>/g
let html = read('index.html')
if (Array.from(html.matchAll(entry)).length !== 1) throw new Error('Expected one bundled module')
html = html
  .replace(/<link\b(?=[^>]*\brel="stylesheet")[^>]*\bhref="([^"]+)"[^>]*>/g, (_, url) => css(url))
  .replace(/(<(?:link|img|audio)\b[^>]*\b(?:href|src)=")([^"]+)"/g, (_, start, url) => start + embed(url) + '"')
  .replace(entry, (_, path) => {
    const payload = JSON.stringify(runtime).replaceAll('<', '\\u003c')
    const js = read(keyOf(path)).replace(/<\/script/gi, '<\\/script')
    return '<script id="wg-assets" type="application/json">' + payload + '</script>\n' +
      '<script type="module">\n' +
      '{ const source = document.getElementById("wg-assets");\n' +
      '  const assets = JSON.parse(source.textContent); source.remove();\n' +
      '  globalThis.wgAsset = path => assets[path.replace(/^\\.?\\//, "").split(/[?#]/, 1)[0]] ?? path;\n' +
      '}\n' + js + '\n</script>'
  })

const notices = ['CREDITS.md','node_modules/three/LICENSE',...['cinzel','alegreya','alegreya-sans'].map(font=>'node_modules/@fontsource/'+font+'/LICENSE')].map(path=>readFileSync(path,'utf8')).join('\n\n')
writeFileSync(join('dist','NOTICES.txt'),notices)
html=html.replace('</body>',()=>'<script type="text/plain" id="credits">'+notices+'</script>\n</body>')
writeFileSync(output, html)
console.log('Created ' + output + ' (' + (Buffer.byteLength(html) / 1048576).toFixed(1) + ' MiB, ' +
  Object.keys(runtime).length + ' embedded media files)')
