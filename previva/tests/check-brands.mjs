// Verifica que el código fuente y la compilación NO contengan marcas ni nombres de aseguradoras,
// y que los únicos logos incluidos sean los de la carpeta oficial public/brand (Vivir Seguros).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const INSURERS = [
  'Sura', 'Suramericana', 'Seguros Bolívar', 'Seguros Bolivar', 'Allianz', 'Mapfre', 'AXA', 'Colpatria', 'Liberty Seguros',
  'Positiva Compañía', 'Colmena', 'La Equidad', 'La Previsora', 'Previsora Seguros', 'HDI', 'Zurich', 'Chubb', 'Seguros Mundial',
  'Aseguradora Solidaria', 'Seguros del Estado', 'Seguros Alfa', 'SBS Seguros', 'Berkley', 'Generali', 'Cardif', 'MetLife',
  'Seguros Confianza', 'Pan American Life', 'Qualitas', 'BMI', 'Sanitas', 'Coomeva', 'Rockstar', 'Grand Theft Auto', 'GTA',
];
const re = new RegExp(`\\b(${INSURERS.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`);
const ALLOWED_TEXT_HITS = [/inspirado en .*GTA/i]; // menciones en documentación sobre la inspiración de género

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (f === 'node_modules' || f.startsWith('.')) continue;
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

let licenses = '';
try { licenses = readFileSync('docs/ASSET_LICENSES.md', 'utf8'); } catch { /* sin archivo de licencias */ }
const roots = ['src', 'public', 'dist', 'index.html'].filter((r) => { try { statSync(r); return true; } catch { return false; } });
const files = roots.flatMap((r) => (statSync(r).isDirectory() ? walk(r) : [r]));
let problems = 0;
for (const f of files) {
  const ext = path.extname(f).toLowerCase();
  if (['.glb', '.gltf'].includes(ext)) {
    // modelos 3D: solo los registrados con su licencia en docs/ASSET_LICENSES.md
    const licensed = licenses.includes(path.basename(f));
    if (!licensed) { console.log('MODELO SIN LICENCIA REGISTRADA:', f); problems++; }
    const txt = readFileSync(f).toString('latin1');
    const m = txt.match(re);
    if (m) { console.log(`MARCA "${m[1]}" dentro del modelo ${f}`); problems++; }
    continue;
  }
  if (['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'].includes(ext)) {
    const inBrand = f.split(path.sep).includes('brand');
    const isFavicon = path.basename(f) === 'favicon.svg';
    // recursos de terceros permitidos solo si su carpeta está registrada con licencia en docs/ASSET_LICENSES.md
    const dir = path.dirname(f).split(path.sep).join('/');
    // las imágenes de dist/ son copias compiladas de src/ y public/, que ya se revisan
    const registered = licenses.includes(dir) || dir === 'dist' || dir.startsWith('dist/');
    if (!inBrand && !isFavicon && !registered) { console.log('IMAGEN FUERA DE /brand (sin licencia registrada):', f); problems++; }
    continue;
  }
  // Los fotogramas MP3 son datos comprimidos. Validar procedencia y nombre del audio.
  if (ext === '.mp3') {
    const dir = path.dirname(f).split(path.sep).join('/');
    if ((!licenses.includes(dir + '/') && !dir.startsWith('dist/')) || re.test(path.basename(f))) {
      console.log('AUDIO NO REGISTRADO O CON MARCA:', f);
      problems++;
    }
    continue;
  }
  if (['.woff', '.woff2', '.ttf'].includes(ext)) continue;
  const text = readFileSync(f, 'utf8');
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    const m = line.match(re);
    if (m && !ALLOWED_TEXT_HITS.some((a) => a.test(line))) {
      if (f.endsWith('check-brands.mjs')) return;
      console.log(`MARCA "${m[1]}" en ${f}:${i + 1}`);
      problems++;
    }
  });
}
console.log(problems ? `\n${problems} problema(s) encontrados` : `OK: ${files.length} archivos revisados, sin marcas de aseguradoras ni recursos de terceros.`);
process.exit(problems ? 1 : 0);
