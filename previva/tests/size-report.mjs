// Informe de tamaño de la compilación y estimación de transferencia por sesión (Firebase Hosting).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const files = walk('dist').map((f) => {
  const buf = readFileSync(f);
  return { f: path.relative('dist', f), raw: buf.length, gz: gzipSync(buf, { level: 9 }).length };
});
const kb = (n) => (n / 1024).toFixed(1) + ' KB';
let tRaw = 0, tGz = 0;
for (const x of files.sort((a, b) => b.raw - a.raw)) { tRaw += x.raw; tGz += x.gz; console.log(`${x.f.padEnd(42)} ${kb(x.raw).padStart(10)} ${kb(x.gz).padStart(10)} gzip`); }
const sectors = files.filter((x) => /(hotel|mina|construccion|colegio|transporte|fabrica|clinica|comercio)-/.test(x.f));
const initial = files.filter((x) => !sectors.includes(x) && !x.f.endsWith('.txt'));
const iGz = initial.reduce((a, x) => a + x.gz, 0);
const sGz = sectors.reduce((a, x) => a + x.gz, 0);
console.log('\nTotal dist:', kb(tRaw), '| comprimido (gzip):', kb(tGz));
console.log('Carga inicial (sin sectores):', kb(iGz), 'gzip');
console.log('Los 8 sectores (carga progresiva):', kb(sGz), 'gzip');
const first = iGz + sGz;
const repeat = 2 * 1024; // index.html sin caché + validaciones; los assets versionados quedan en caché "immutable"
console.log(`\nEstimación por sesión: primera visita ≈ ${kb(first)} | visitas siguientes ≈ ${kb(repeat)} (assets en caché)`);
console.log(`Cuota de transferencia de Hosting en Spark: 360 MB/día ≈ ${Math.floor((360 * 1024 * 1024) / first).toLocaleString('es-CO')} primeras visitas por día (las visitas repetidas usan la caché del navegador).`);
