// Corta una hoja de iconos de Meshy (cuadrícula 4×4 con canales oscuros) en un PNG por habilidad.
// Uso: node cortar.mjs <hoja.png> <carpeta_salida> <nombre1,nombre2,...>   (en orden de lectura; «-» salta una casilla)
// Meshy no deja los canales en los cuartos exactos (se desvían hasta ~25 px en una hoja de 1024), así que se buscan:
// para cada canal interior, la columna (o fila) más oscura de media a ±8 % de su cuarto. Cada casilla va de canal a canal,
// con un margen para no llevarse el borde del vecino, y se guarda a 96×96 (se ve a 26–42 px, con margen para pantallas
// de alta densidad). El nombre del archivo es el de la habilidad en minúsculas, sin tildes y con guiones.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const [,, sheet, outDir, list] = process.argv;
const names = list.split(',');
const slug = n => n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const { data, info } = await sharp(sheet).greyscale().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const colMean = new Float64Array(W), rowMean = new Float64Array(H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = data[y * W + x]; colMean[x] += v / H; rowMean[y] += v / W; }
/** Bordes de las 4 casillas en un eje: 0, los 3 canales detectados y el final. */
const edges = (profile, N) => {
  const cuts = [1, 2, 3].map(k => {
    const c = N * k / 4, r = N * .08; let best = Math.round(c), bv = Infinity;
    for (let i = Math.round(c - r); i <= Math.round(c + r); i++) if (profile[i] < bv) { bv = profile[i]; best = i; }
    return best;
  });
  return [0, ...cuts, N];
};
const xs = edges(colMean, W), ys = edges(rowMean, H);
console.log('canales x', xs.slice(1, 4).join(' '), '· y', ys.slice(1, 4).join(' '));
const inset = Math.round(W * .012);                                  // ~12 px en 1024: medio canal + el borde pintado
fs.mkdirSync(outDir, { recursive: true });
for (let i = 0; i < names.length && i < 16; i++) {
  if (names[i] === '-') continue;
  const cx = i % 4, cy = Math.floor(i / 4);
  const left = xs[cx] + inset, top = ys[cy] + inset;
  const w = xs[cx + 1] - xs[cx] - inset * 2, h = ys[cy + 1] - ys[cy] - inset * 2;
  // Casilla cuadrada: el lado menor, centrado (los iconos son cuadrados aunque la casilla quede un poco desigual).
  const s = Math.min(w, h), file = path.join(outDir, slug(names[i]) + '.png');
  await sharp(sheet).extract({ left: left + Math.floor((w - s) / 2), top: top + Math.floor((h - s) / 2), width: s, height: s })
    .resize(96, 96).png({ compressionLevel: 9, palette: true }).toFile(file);
}
console.log(names.filter(n => n !== '-').length, 'iconos en', outDir);
