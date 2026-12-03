// Corta una hoja de iconos de Meshy (cuadrícula 4×4 con canales oscuros) en un PNG por habilidad.
// Uso: node cortar.mjs <hoja.png> <carpeta_salida> <nombre1,nombre2,...>   (en orden de lectura; «-» salta una casilla)
// Cada casilla se recorta con un margen para quitar el canal y se guarda a 96×96 (se ve a 26–42 px, con margen para
// pantallas de alta densidad). El nombre del archivo es el de la habilidad en minúsculas, sin tildes y con guiones.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const [,, sheet, outDir, list] = process.argv;
const names = list.split(',');
export const slug = n => n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const img = sharp(sheet), { width, height } = await img.metadata();
const cell = width / 4, rowH = height / 4, inset = Math.round(cell * .035);
fs.mkdirSync(outDir, { recursive: true });
for (let i = 0; i < names.length && i < 16; i++) {
  if (names[i] === '-') continue;
  const x = Math.round((i % 4) * cell) + inset, y = Math.round(Math.floor(i / 4) * rowH) + inset;
  const w = Math.round(cell) - inset * 2, h = Math.round(rowH) - inset * 2;
  const file = path.join(outDir, slug(names[i]) + '.png');
  await sharp(sheet).extract({ left: x, top: y, width: w, height: h }).resize(96, 96).png({ compressionLevel: 9, palette: true }).toFile(file);
  console.log(file);
}
