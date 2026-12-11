// Génère tous les fichiers du logo LAMMA à partir de la géométrie exacte du PDF (couverture du cahier des charges).
// Utilisation (dans un dossier de travail) :
//   npm install sharp opentype.js png-to-ico @fontsource/marhey @fontsource/readex-pro
//   node generer-logo.mjs <dossier-de-sortie>
import fs from 'node:fs'
import path from 'node:path'
import opentype from 'opentype.js'
import sharp from 'sharp'
import pngToIco from 'png-to-ico'

const OUT = process.argv[2]
const C = { orange: '#F07A1E', encre: '#1F2A1A', blanc: '#FFFFFF', pale: '#EAF4EC', menthe: '#2F7D5B' }

// ---- Géométrie extraite du PDF (unités PDF), décalée pour commencer à 0 ----
const OX = 80.277, OY = 184.139
const R = 19.0485, SW = 24.4913
const heads = [[99.326, 203.187], [170.079, 219.515], [240.831, 203.187]]
const curve = 'M99.326 244.006 C99.326 320.202 170.079 320.202 170.079 260.334 C170.079 320.202 240.831 320.202 240.831 244.006'

// Bas réel de la courbe (point le plus bas de la Bézier + demi-épaisseur du trait)
function bez(p0, p1, p2, p3, t) { const u = 1 - t; return u*u*u*p0 + 3*u*u*t*p1 + 3*u*t*t*p2 + t*t*t*p3 }
let maxY = 0
for (let i = 0; i <= 1000; i++) maxY = Math.max(maxY, bez(244.006, 320.202, 320.202, 260.334, i / 1000))
const MARK_W = 259.880 - OX
const MARK_H = maxY + SW / 2 - OY

// Le symbole dessiné dans un groupe, placé en (x, y) avec une échelle s
function mark(color, x, y, s) {
  const circles = heads.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="${R}"/>`).join('')
  return `<g transform="translate(${x} ${y}) scale(${s}) translate(${-OX} ${-OY})" fill="${color}">` +
    circles +
    `<path d="${curve}" fill="none" stroke="${color}" stroke-width="${SW}" stroke-linecap="round" stroke-linejoin="round"/></g>`
}

// ---- Texte transformé en tracés (le fichier ne dépend d'aucune police installée) ----
const marhey = opentype.parse(fs.readFileSync('node_modules/@fontsource/marhey/files/marhey-latin-700-normal.woff').buffer)
const readex = opentype.parse(fs.readFileSync('node_modules/@fontsource/readex-pro/files/readex-pro-latin-400-normal.woff').buffer)

function text(font, str, size, color) {
  const p = font.getPath(str, 0, 0, size)
  const b = p.getBoundingBox()
  return { d: p.toPathData(2), w: b.x2 - b.x1, h: b.y2 - b.y1, x1: b.x1, y1: b.y1, color }
}
function placeText(t, x, y) { // (x, y) = coin haut-gauche voulu
  return `<path transform="translate(${(x - t.x1).toFixed(2)} ${(y - t.y1).toFixed(2)})" d="${t.d}" fill="${t.color}"/>`
}
const svg = (w, h, body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.toFixed(2)} ${h.toFixed(2)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}">` +
  (bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : '') + body + '</svg>\n'

// ---- Variantes de couleur ----
const variantes = {
  couleur: { mark: C.orange, text: C.encre }, // sur fond clair
  encre: { mark: C.encre, text: C.encre },    // impression noir et blanc
  blanc: { mark: C.blanc, text: C.blanc },    // sur fond sombre ou orange
}

const files = {}
const PAD = 8

// 1. Symbole seul
for (const [nom, v] of Object.entries(variantes)) {
  files[`svg/lamma-symbole-${nom}.svg`] = svg(MARK_W + 2 * PAD, MARK_H + 2 * PAD, mark(v.mark, PAD, PAD, 1))
}

// 2. Logo horizontal : symbole à gauche, « Lamma » à droite
for (const [nom, v] of Object.entries(variantes)) {
  const t = text(marhey, 'Lamma', 150, v.text)
  const s = (t.h * 1.25) / MARK_H          // le symbole un peu plus haut que le mot
  const gap = 30
  const H = Math.max(MARK_H * s, t.h)
  const W = MARK_W * s + gap + t.w
  const body = mark(v.mark, PAD, PAD + (H - MARK_H * s) / 2, s) + placeText(t, PAD + MARK_W * s + gap, PAD + (H - t.h) / 2)
  files[`svg/lamma-horizontal-${nom}.svg`] = svg(W + 2 * PAD, H + 2 * PAD, body)
}

// 3. Logo vertical : symbole au-dessus, « Lamma » en dessous
for (const [nom, v] of Object.entries(variantes)) {
  const t = text(marhey, 'Lamma', 150, v.text)
  const s = (t.w * 0.62) / MARK_W
  const gap = 36
  const W = Math.max(MARK_W * s, t.w)
  const H = MARK_H * s + gap + t.h
  const body = mark(v.mark, PAD + (W - MARK_W * s) / 2, PAD, s) + placeText(t, PAD + (W - t.w) / 2, PAD + MARK_H * s + gap)
  files[`svg/lamma-vertical-${nom}.svg`] = svg(W + 2 * PAD, H + 2 * PAD, body)
}

// 4. Icônes carrées
function icone(taille, fond, part, coins = 0) {
  const s = (taille * part) / MARK_W
  const x = (taille - MARK_W * s) / 2, y = (taille - MARK_H * s) / 2
  const bg = fond ? `<rect width="${taille}" height="${taille}" rx="${coins}" fill="${fond}"/>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${taille} ${taille}" width="${taille}" height="${taille}">${bg}${mark(C.orange, x, y, s)}</svg>\n`
}
files['icones/favicon.svg'] = icone(64, null, 0.94)
const iconeApp = icone(512, C.pale, 0.62)            // fond menthe pâle, carré (iOS arrondit lui-même)
const iconeMasquable = icone(512, C.pale, 0.5)       // zone de sécurité Android : symbole dans le cercle central
const favicon = icone(64, null, 0.94)

// 5. Image de partage (Open Graph) 1200 x 630
{
  const t = text(marhey, 'Lamma', 170, C.encre)
  const slogan = text(readex, 'On se retrouve quand ?', 46, C.menthe)
  const s = 190 / MARK_H
  const total = MARK_H * s + 40 + t.h + 34 + slogan.h
  let y = (630 - total) / 2
  const body = mark(C.orange, (1200 - MARK_W * s) / 2, y, s) +
    placeText(t, (1200 - t.w) / 2, y + MARK_H * s + 40) +
    placeText(slogan, (1200 - slogan.w) / 2, y + MARK_H * s + 40 + t.h + 34)
  files['og-image.svg'] = svg(1200, 630, body, C.pale)
}

// ---- Écriture des SVG ----
for (const [f, contenu] of Object.entries(files)) {
  fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true })
  fs.writeFileSync(path.join(OUT, f), contenu)
}

// ---- Exports PNG ----
async function png(svgTexte, fichier, largeur) {
  fs.mkdirSync(path.dirname(path.join(OUT, fichier)), { recursive: true })
  await sharp(Buffer.from(svgTexte), { density: 600 }).resize({ width: largeur }).png().toFile(path.join(OUT, fichier))
}
for (const f of Object.keys(files).filter(f => f.startsWith('svg/'))) {
  const base = path.basename(f, '.svg')
  const grand = base.includes('symbole') ? 1024 : 2000
  const petit = base.includes('symbole') ? 256 : 600
  await png(files[f], `png/${base}.png`, grand)
  await png(files[f], `png/${base}-petit.png`, petit)
}
await png(files['og-image.svg'], 'og-image.png', 1200)
fs.unlinkSync(path.join(OUT, 'og-image.svg'))

for (const t of [16, 32, 48]) await png(favicon, `icones/favicon-${t}.png`, t)
await png(iconeApp, 'icones/apple-touch-icon.png', 180)
await png(iconeApp, 'icones/icon-192.png', 192)
await png(iconeApp, 'icones/icon-512.png', 512)
await png(iconeMasquable, 'icones/icon-masquable-512.png', 512)

const ico = await pngToIco([16, 32, 48].map(t => path.join(OUT, `icones/favicon-${t}.png`)))
fs.writeFileSync(path.join(OUT, 'icones/favicon.ico'), ico)

console.log('Fichiers créés :', Object.keys(files).length, 'SVG + PNG + ICO')
