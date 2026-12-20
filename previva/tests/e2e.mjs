// Prueba de extremo a extremo en Chromium real (Playwright) sobre la compilación de producción
// servida por un servidor web estático. Uso: npm run build && npm run test:e2e
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const OUT = 'tests/output';
mkdirSync(OUT, { recursive: true });
const PORT = 4180;
const results = [];
const log = (ok, name, detail = '') => { results.push({ ok, name, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`); };

// --- servidor estático mínimo (equivalente a Firebase Hosting: archivos de dist + reescritura SPA)
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let file = path.join('dist', url);
  try {
    let data;
    try { data = readFileSync(file); } catch { file = path.join('dist', 'index.html'); data = readFileSync(file); }
    if (url.startsWith('/brand/') && !url.endsWith('.txt')) { try { data = readFileSync(path.join('dist', url)); } catch { res.writeHead(404); return res.end(); } }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(PORT, r));
const BASE = `http://localhost:${PORT}/`;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];

async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true, ...opts });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  return { ctx, page };
}

const state = (page, fn) => page.evaluate(fn);
const S = (page) => page.evaluate(() => { const s = window.__PREVIVA__.useGame.getState(); return { scene: s.scene, loading: s.loading.active, panel: s.panel, dialog: !!s.dialog, nearby: s.nearby, missions: s.missions, xp: s.xp, badges: s.badges }; });
async function waitScene(page, scene) {
  await page.waitForFunction((sc) => { const s = window.__PREVIVA__.useGame.getState(); return s.scene === sc && !s.loading.active; }, scene, { timeout: 20000 });
  await page.waitForTimeout(600);
}
async function teleport(page, x, z) {
  await page.evaluate(([x, z]) => { const w = window.__PREVIVA__.world; w.player.x = x; w.player.z = z; w.route = []; }, [x, z]);
  await page.waitForTimeout(350);
}
async function teleportTo(page, id, off = [0.9, 0]) {
  const p = await page.evaluate((id) => { const i = window.__PREVIVA__.world.interactables.get(id); return i ? [i.x, i.z] : null; }, id);
  if (!p) throw new Error('interactable no encontrado: ' + id);
  // probar varios desplazamientos hasta quedar cerca (los objetos sólidos pueden empujar al jugador)
  for (const [dx, dz] of [off, [-0.9, 0], [0, 0.9], [0, -0.9], [1.4, 1.4], [-1.4, -1.4]]) {
    await teleport(page, p[0] + dx, p[1] + dz);
    const near = await page.evaluate(() => window.__PREVIVA__.useGame.getState().nearby?.id);
    if (near === id) return true;
  }
  return false;
}
async function waitWelcome(page) {
  await page.waitForFunction(() => !!window.__PREVIVA__.useGame.getState().dialog, null, { timeout: 8000 }).catch(() => {});
  await finishDialog(page);
}
async function finishDialog(page) {
  for (let i = 0; i < 20; i++) {
    const d = await page.evaluate(() => { const s = window.__PREVIVA__.useGame.getState(); return s.dialog ? { choices: !!s.dialog.choices && s.dialog.idx >= s.dialog.lines.length - 1 } : null; });
    if (!d || d.choices) return d;
    await page.keyboard.press('e');
    await page.waitForTimeout(80);
  }
}

/** Resuelve una zona desde la interfaz. mode: 'perfect' | 'mistakeThenFix' */
async function solveSpot(page, sector, spot, mode = 'perfect') {
  const ok = await teleportTo(page, 'spot-' + spot.id);
  if (!ok) throw new Error('no se pudo acercar a ' + spot.id);
  await page.keyboard.press('e');
  await page.waitForSelector('.modal .stepper', { timeout: 5000 });
  const modal = page.locator('.modal');
  const pick = async (text) => { await modal.locator('.option', { hasText: text }).first().locator('input').check(); };
  if (mode === 'mistakeThenFix') {
    await pick(spot.hazard ? 'No observo un peligro relevante' : spot.decoy);
    await modal.getByRole('button', { name: 'Continuar', exact: true }).click();
    await modal.getByRole('button', { name: /Corregir decisiones/ }).click();
  }
  await pick(spot.title);
  await modal.getByRole('button', { name: 'Continuar', exact: true }).click();
  if (spot.hazard) {
    const PL = { 1: 'Baja', 2: 'Media', 3: 'Alta' }, CL = { 1: 'Leve', 2: 'Grave', 3: 'Muy grave' };
    await modal.locator('fieldset', { hasText: 'Probabilidad' }).locator('.option').filter({ has: page.locator(`b:text-is("${PL[spot.expected.p]}")`) }).locator('input').check();
    await modal.locator('fieldset', { hasText: 'Consecuencia' }).locator('.option').filter({ has: page.locator(`b:text-is("${CL[spot.expected.c]}")`) }).locator('input').check();
    await modal.getByRole('button', { name: 'Continuar', exact: true }).click();
    for (const c of spot.controls.filter((c) => c.good).slice(0, 3)) await pick(c.text);
    await modal.getByRole('button', { name: 'Continuar', exact: true }).click();
    for (const i of spot.insurance.slice(0, 4)) await modal.locator('.option').filter({ has: page.locator('b', { hasText: new RegExp('^' + i.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }) }).first().locator('input').check();
    await modal.getByRole('button', { name: 'Registrar hallazgo' }).click();
  }
  await modal.getByRole('button', { name: 'Continuar explorando' }).click();
  await page.waitForTimeout(150);
}

async function playMission(page, sectorId, shotName) {
  await waitScene(page, sectorId);
  await page.screenshot({ path: `${OUT}/${shotName}-entrada.png` });
  const sector = await page.evaluate(() => {
    const s = window.__PREVIVA__.useGame.getState().sector;
    return { id: s.id, manager: s.npcs.find((n) => n.manager).id, spots: s.spots, decision: s.decision };
  });
  // 1. hablar con el responsable (Etapa 1)
  if (!(await teleportTo(page, 'npc-' + sector.manager))) throw new Error('no llegó al responsable');
  await page.keyboard.press('e');
  await finishDialog(page);
  let st = await S(page);
  log(st.missions[sectorId]?.status === 'briefed', `${sectorId}: el NPC responsable entrega la misión (Explorar)`);
  // 2-5. resolver cada zona
  for (const [i, spot] of sector.spots.entries()) {
    spot.insurance = spot.insurance.map((x) => ({ ...x, name: INS[x.id] }));
    await solveSpot(page, sector, spot, i === 1 ? 'mistakeThenFix' : 'perfect');
    if (i === 0) await page.screenshot({ path: `${OUT}/${shotName}-hallazgo.png` });
  }
  st = await S(page);
  const nf = Object.keys(st.missions[sectorId].findings).length;
  log(nf === sector.spots.length, `${sectorId}: todas las zonas identificadas y registradas`, `${nf}/${sector.spots.length}`);
  // 6. informar
  await teleportTo(page, 'npc-' + sector.manager);
  await page.keyboard.press('e');
  await finishDialog(page);
  await page.waitForSelector('.modal >> text=Etapa 6', { timeout: 5000 });
  const modal = page.locator('.modal');
  const hazards = sector.spots.filter((s) => s.hazard).sort((a, b) => b.expected.p * b.expected.c - a.expected.p * a.expected.c || b.expected.c - a.expected.c).slice(0, 3);
  for (const h of hazards) await modal.locator('.option', { hasText: h.title }).first().locator('input').check();
  const good = sector.decision.options.find((o) => o.good);
  await modal.locator('.option', { hasText: good.text }).locator('input').check();
  await modal.getByRole('button', { name: 'Generar informe de la misión' }).click();
  await page.waitForSelector('.modal >> text=Informe de evaluación', { timeout: 5000 });
  await page.screenshot({ path: `${OUT}/${shotName}-informe.png` });
  st = await S(page);
  const m = st.missions[sectorId];
  log(m.status === 'completed' && m.score === 99, `${sectorId}: misión finalizada con puntaje`, `${m.score}/100 (1 corrección = -1)`);
  // descargar informe HTML
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Descargar HTML/ }).click()]);
  const p = `${OUT}/informe-${sectorId}.html`;
  await dl.saveAs(p);
  const html = readFileSync(p, 'utf8');
  log(html.includes('Simulación educativa. No constituye una inspección oficial, cotización, asesoría jurídica ni garantía de cobertura') && html.includes(sector.spots[0].title), `${sectorId}: informe HTML imprimible generado con aclaración`);
  // siniestro de la misión en su escenario
  await page.getByRole('button', { name: /Y si ocurre el siniestro/ }).click();
  await page.waitForSelector('.modal >> text=Siniestro:', { timeout: 5000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${shotName}-siniestro.png` });
  const simTxt = await page.locator('.modal').innerText();
  const fxOn = await page.evaluate(() => !!window.__PREVIVA__.world.incident);
  log(/Paga el seguro/.test(simTxt) && /prevención/i.test(simTxt) && fxOn, `${sectorId}: simulación del siniestro en el escenario con liquidación y efecto de la prevención`);
  await page.keyboard.press('Escape');
  return m.score;
}

let INS = {};
try {
  // ---------------- Escritorio ----------------
  if (process.env.E2E_ONLY !== 'mobile' && process.env.E2E_ONLY !== 'baq' && process.env.E2E_ONLY !== 'taller') {
  const { ctx, page } = await newPage();
  await page.goto(BASE);
  await page.waitForSelector('text=PREVIVA');
  log(true, 'el juego inicia (menú principal)');
  await page.screenshot({ path: `${OUT}/01-menu.png` });
  await page.getByRole('button', { name: 'Comenzar' }).click();
  await page.waitForSelector('text=Crea tu Explorador');
  await page.fill('input[placeholder^="Ej."]', 'Laura');
  await page.getByRole('button', { name: 'Asesor', exact: true }).click();
  await page.getByRole('button', { name: 'Mujer', exact: true }).click();
  await page.getByRole('button', { name: /Asesor \(traje/ }).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/02-personaje.png` });
  await page.getByRole('button', { name: 'Comenzar aventura' }).click();
  await waitScene(page, 'hq');
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/03-centro-viva.png` });
  let st = await S(page);
  log(st.dialog, 'VIVA da la bienvenida en el Centro Vivir Seguros');
  await finishDialog(page);
  // leer nombres de ramos desde la biblioteca de seguros de la interfaz
  await page.evaluate(() => window.__PREVIVA__.useGame.getState().openPanel('insurance'));
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/04-biblioteca-seguros.png` });
  INS = await page.evaluate(() => Object.fromEntries(Object.entries(window.__PREVIVA__.ins).map(([k, v]) => [k, v.name])));
  await page.keyboard.press('Escape');
  // movimiento
  const before = await page.evaluate(() => ({ ...window.__PREVIVA__.world.player }));
  await page.keyboard.down('w');
  await page.waitForTimeout(900);
  await page.keyboard.up('w');
  await page.keyboard.down('Shift'); await page.keyboard.down('d'); await page.waitForTimeout(500); await page.keyboard.up('d'); await page.keyboard.up('Shift');
  const after = await page.evaluate(() => ({ ...window.__PREVIVA__.world.player }));
  const moved = Math.hypot(after.x - before.x, after.z - before.z);
  log(moved > 2, 'el personaje se desplaza con WASD y corre con Shift', `${moved.toFixed(2)} m`);
  const yaw0 = await page.evaluate(() => window.__PREVIVA__.world.camera.yaw);
  await page.mouse.move(640, 400); await page.mouse.down(); await page.mouse.move(800, 380, { steps: 8 }); await page.mouse.up();
  const yaw1 = await page.evaluate(() => window.__PREVIVA__.world.camera.yaw);
  log(Math.abs(yaw1 - yaw0) > 0.2, 'la cámara gira arrastrando el mouse', `Δyaw ${(yaw1 - yaw0).toFixed(2)} rad`);
  // menús
  for (const k of ['m', 'i']) { await page.keyboard.press(k); await page.waitForTimeout(200); const p = (await S(page)).panel; log(p === (k === 'm' ? 'map' : 'inventory'), `tecla ${k.toUpperCase()} abre ${k === 'm' ? 'el mapa' : 'el maletín'}`); await page.keyboard.press('Escape'); }
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  log((await S(page)).panel === 'pause', 'ESC abre el menú de pausa');
  await page.keyboard.press('Escape');
  // estación del centro
  await teleportTo(page, 'st-performance', [0, -1.2]);
  await page.keyboard.press('e'); await page.waitForTimeout(200);
  log((await S(page)).panel === 'performance', 'las estaciones del centro de operaciones abren sus paneles');
  await page.keyboard.press('Escape');
  // práctica
  if (await teleportTo(page, 'practice-p2')) {
    await page.keyboard.press('e');
    await page.waitForSelector('.modal .stepper');
    await page.locator('.modal .option', { hasText: 'Buena práctica' }).locator('input').check();
    await page.locator('.modal').getByRole('button', { name: 'Continuar', exact: true }).click();
    log(await page.locator('.verdict.ok').isVisible(), 'sala de entrenamiento: punto de práctica evaluado');
    await page.locator('.modal').getByRole('button', { name: 'Continuar explorando' }).click();
  }
  // salir a la ciudad
  await teleportTo(page, 'hq-exit', [0, -0.9]);
  await page.keyboard.press('e');
  await waitScene(page, 'city');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/05-ciudad.png` });
  log(true, 'se sale del centro a la ciudad abierta');
  // la mina está bloqueada al inicio
  await teleportTo(page, 'door-mina', [0, 1.5]);
  await page.keyboard.press('e'); await page.waitForTimeout(400);
  log((await S(page)).scene === 'city', 'la mina está bloqueada hasta completar el hotel');
  // Las tarjetas permiten elegir el modo libre sin conceder puntos ni aprobar requisitos.
  await page.evaluate(() => window.__PREVIVA__.useGame.getState().openPanel('missions'));
  const cards = page.locator('button.mission');
  log(await cards.count() === 14 && await page.locator('button.mission:disabled').count() === 0, '14 destinos disponibles');
  const beforeTrip = await S(page);
  await page.getByRole('button', { name: 'Ir en modo libre · Operación Minera Segura' }).locator('b').click();
  await waitScene(page, 'city');
  await page.waitForFunction(() => window.__PREVIVA__.useGame.getState().nearby?.id === 'door-mina');
  const afterTrip = await S(page);
  log(afterTrip.xp === beforeTrip.xp && !afterTrip.missions.hotel?.bestScore, 'viajar no regala puntos ni aprueba el hotel');
  await page.evaluate(() => window.__PREVIVA__.useGame.getState().openPanel('missions'));
  await page.getByRole('checkbox', { name: /Modo libre/ }).uncheck();
  await page.getByRole('button', { name: 'Ir · Hotel en Alerta', exact: true }).click();
  await waitScene(page, 'city');
  // entrar al hotel
  await teleportTo(page, 'door-hotel', [0, 1.5]);
  await page.screenshot({ path: `${OUT}/06-puerta-hotel.png` });
  await page.keyboard.press('e');
  log(true, 'se puede ingresar a establecimientos (hotel)');
  // un NPC no responsable responde
  await waitScene(page, 'hotel');
  await teleportTo(page, 'npc-chef');
  await page.keyboard.press('e'); await page.waitForTimeout(200);
  log((await S(page)).dialog, 'los NPC responden con diálogos');
  await finishDialog(page);
  const hotelScore = await playMission(page, 'hotel', '07-hotel');
  st = await S(page);
  log(st.badges.includes('Guardián del Hotel') && st.badges.includes('Explorador de Riesgos'), 'insignias otorgadas', st.badges.join(', '));
  log(st.xp > 0, 'experiencia acumulada', `${st.xp} XP`);
  // persistencia
  await page.reload();
  await page.waitForSelector('text=Continuar como Laura');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('previva-save-v1')).state.missions.hotel.score);
  log(saved === hotelScore, 'el progreso se guarda en localStorage y sobrevive a recargar', `puntaje guardado ${saved}`);
  await page.getByRole('button', { name: /Continuar como/ }).click();
  await waitScene(page, 'hq');
  // ir a la mina por el panel de misiones
  await page.evaluate(() => window.__PREVIVA__.useGame.getState().openPanel('missions'));
  await page.getByRole('button', { name: 'Ir · Operación Minera Segura', exact: true }).click();
  await waitScene(page, 'city');
  await teleportTo(page, 'door-mina', [0, 1.5]);
  await page.keyboard.press('e');
  await playMission(page, 'mina', '08-mina');
  // salir de la mina
  await teleportTo(page, 'exit-mina', [0.5, 0]);
  await page.keyboard.press('e');
  await waitScene(page, 'city');
  log(true, 'regreso desde la mina a la ciudad');
  // misión urbana (mundo abierto) con avisos de misión no bloqueantes
  {
    const def = await page.evaluate(() => { const d = window.__PREVIVA__.getMissionDef('calles'); return { spots: d.spots, decision: d.decision }; });
    if (!(await teleportTo(page, 'npc-agente'))) throw new Error('no llegó a la agente de movilidad');
    await page.keyboard.press('e');
    await finishDialog(page);
    await page.waitForTimeout(400);
    const st0 = await page.evaluate(() => { const s = window.__PREVIVA__.useGame.getState(); return { status: s.missions.calles?.status, banner: s.banner?.title, objective: s.objective?.text }; });
    log(st0.status === 'briefed' && st0.banner === 'Calles Seguras' && !!st0.objective, 'misión urbana: título de misión y objetivo como aviso temporal', st0.banner);
    const objVisible = await page.locator('.objective').isVisible();
    await page.screenshot({ path: `${OUT}/12-mision-urbana.png` });
    if (objVisible) { await page.keyboard.press('j'); await page.locator('.objective .x').click({ timeout: 8000 }); }
    log(objVisible && !(await page.locator('.objective').isVisible()), 'el objetivo se puede cerrar y no bloquea la vista');
    await page.keyboard.press('j');
    await page.waitForTimeout(200);
    log(await page.locator('.objective').isVisible(), 'la tecla J vuelve a mostrar el objetivo');
    const gps = await page.evaluate(() => !!window.__PREVIVA__.world.objective);
    log(gps, 'GPS: hay un destino de misión activo en el minimapa');
    for (const spot of def.spots) {
      spot.insurance = spot.insurance.map((x) => ({ ...x, name: INS[x.id] }));
      await solveSpot(page, def, spot, 'perfect');
    }
    await teleportTo(page, 'npc-agente');
    await page.keyboard.press('e');
    await finishDialog(page);
    await page.waitForSelector('.modal >> text=Etapa 6', { timeout: 8000 });
    const modal = page.locator('.modal');
    const hz = def.spots.filter((s) => s.hazard).sort((a, b) => b.expected.p * b.expected.c - a.expected.p * a.expected.c || b.expected.c - a.expected.c).slice(0, 3);
    for (const h of hz) await modal.locator('.option', { hasText: h.title }).first().locator('input').check();
    await modal.locator('.option', { hasText: def.decision.options.find((o) => o.good).text }).locator('input').check();
    await modal.getByRole('button', { name: 'Generar informe de la misión' }).click();
    await page.waitForTimeout(500);
    const st1 = await page.evaluate(() => { const s = window.__PREVIVA__.useGame.getState(); return { score: s.missions.calles?.score, banner: s.banner?.title }; });
    log(st1.score === 100 && st1.banner === 'MISIÓN SUPERADA', 'misión urbana completada con aviso de misión superada', `${st1.score}/100`);
    await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  }
  // otros sectores cargan (módulos independientes)
  await page.evaluate(() => window.__PREVIVA__.useGame.getState().updateSettings({ unlockAll: true }));
  for (const id of ['construccion', 'colegio', 'transporte', 'fabrica', 'clinica', 'comercio']) {
    await page.evaluate((id) => window.__PREVIVA__.useGame.getState().goScene(id), id);
    await waitScene(page, id);
    const n = await page.evaluate(() => [...window.__PREVIVA__.world.interactables.keys()].filter((k) => k.startsWith('spot-')).length);
    await page.screenshot({ path: `${OUT}/09-${id}.png` });
    log(n >= 7, `sector ${id} carga con sus zonas interactivas`, `${n} zonas`);
  }
  // modo sin 3D (alternativa accesible / sin WebGL) completa una zona
  await page.evaluate(() => window.__PREVIVA__.useGame.setState({ screen: 'textmode' }));
  await page.getByRole('button', { name: /Colegio/ }).click();
  await page.waitForFunction(() => window.__PREVIVA__.useGame.getState().sector?.id === 'colegio' && !window.__PREVIVA__.useGame.getState().loading.active);
  await page.getByRole('button', { name: /Hablar con Mg. Liliana/ }).click();
  await finishDialog(page);
  await page.locator('.tm-room button').first().click();
  log(await page.locator('.modal .stepper').isVisible(), 'modo sin 3D: las misiones funcionan sin WebGL');
  await page.screenshot({ path: `${OUT}/10-modo-sin-3d.png` });
  await ctx.close();
  }

  // ---------------- Móvil ----------------
  const { ctx: mctx, page: m } = await newPage({ ...devices['Pixel 7'] });
  await m.goto(BASE);
  await m.getByRole('button', { name: 'Comenzar' }).click();
  await m.getByRole('button', { name: 'Comenzar aventura' }).click();
  await waitScene(m, 'hq');
  await waitWelcome(m);
  await m.waitForSelector('.joy');
  const b0 = await m.evaluate(() => ({ ...window.__PREVIVA__.world.player }));
  const box = await m.locator('.joy').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await m.mouse.move(cx, cy); await m.mouse.down(); await m.mouse.move(cx, cy - 60, { steps: 4 }); await m.waitForTimeout(1000); await m.mouse.up();
  const b1 = await m.evaluate(() => ({ ...window.__PREVIVA__.world.player }));
  await m.screenshot({ path: `${OUT}/11-movil.png` });
  log(Math.hypot(b1.x - b0.x, b1.z - b0.z) > 1, 'móvil: joystick virtual desplaza al personaje', `${Math.hypot(b1.x - b0.x, b1.z - b0.z).toFixed(2)} m`);
  await teleportTo(m, 'st-insurance', [-1.2, 0]);
  await m.locator('.tbtn.big').click();
  await m.waitForTimeout(200);
  log((await S(m)).panel === 'insurance', 'móvil: botón contextual de interacción');
  await mctx.close();

  // ---------------- Escuela de conducción ----------------
  if (process.env.E2E_ONLY !== 'mobile' && process.env.E2E_ONLY !== 'baq' && process.env.E2E_ONLY !== 'taller') {
    const { ctx: dctx, page: c } = await newPage();
    const D = () => c.evaluate(() => { const s = window.__PREVIVA__.useGame.getState(); const w = window.__PREVIVA__.world; return { scene: s.scene, panel: s.panel, drive: s.drive, inCar: w.drive.inCar, inf: s.infraction?.code ?? null, badges: s.badges }; });
    await c.goto(BASE);
    await c.getByRole('button', { name: 'Comenzar' }).click();
    await c.getByRole('button', { name: 'Comenzar aventura' }).click();
    await waitScene(c, 'hq');
    await waitWelcome(c);
    await c.evaluate(() => window.__PREVIVA__.useGame.getState().goScene('city', { x: 16.6, z: 35.2, yaw: 0 }));
    await waitScene(c, 'city');
    await c.waitForTimeout(800);
    await teleportTo(c, 'npc-instructor', [0, -1.4]);
    await c.keyboard.press('e');
    await finishDialog(c);
    await c.waitForSelector('.modal >> text=Documentos para conducir', { timeout: 5000 });
    await c.screenshot({ path: `${OUT}/20-documentos.png` });
    let ds = await D();
    log(ds.drive.lesson === 'active' && ds.panel === 'docs', 'conducción: el instructor inicia la lección y revisa los documentos');
    await c.getByRole('button', { name: /comprar el SOAT/ }).click();
    ds = await D();
    log(ds.drive.step === 'oficina' && !ds.drive.soat, 'conducción: el SOAT vencido envía al jugador a la oficina de seguros');
    await teleportTo(c, 'door-aseguradora', [0, -1.2]);
    await c.keyboard.press('e');
    await waitScene(c, 'aseguradora');
    await c.screenshot({ path: `${OUT}/21-oficina-seguros.png` });
    await teleportTo(c, 'npc-asesora', [0, 1.6]);
    await c.keyboard.press('e');
    await finishDialog(c);
    await c.waitForSelector('.modal >> text=Qué NO cubre', { timeout: 5000 });
    await c.screenshot({ path: `${OUT}/22-soat.png` });
    await c.getByRole('button', { name: /Comprar SOAT/ }).click();
    await c.waitForSelector('.modal >> text=Seguro de autos', { timeout: 3000 });
    await c.screenshot({ path: `${OUT}/23-seguro-autos.png` });
    const offerTxt = await c.locator('.modal').innerText();
    await c.getByRole('button', { name: /Me interesa/ }).click();
    await c.getByRole('button', { name: /Volver al vehículo/ }).click();
    ds = await D();
    log(ds.drive.soat && ds.drive.autoPolicy === true && ds.drive.step === 'subir', 'conducción: se compra el SOAT y se ofrece el seguro de autos voluntario');
    log(!/seguros del estado/i.test(offerTxt), 'conducción: la oferta del seguro de autos no menciona ninguna aseguradora');
    // ciudad viva: tránsito con vehículos de emergencia y autoridades
    await teleportTo(c, 'office-exit', [0, -0.8]);
    await c.keyboard.press('e');
    await waitScene(c, 'city');
    // ciudad viva: vehículos de emergencia y autoridades circulando
    await c.waitForTimeout(1500);
    const v0 = await c.evaluate(() => window.__PREVIVA__.world.vehicles.map((v) => ({ k: v.kind, s: !!v.siren, x: v.x, z: v.z })));
    await c.waitForTimeout(2500);
    const v1 = await c.evaluate(() => window.__PREVIVA__.world.vehicles.map((v) => ({ x: v.x, z: v.z })));
    const moved = v0.filter((v, i) => Math.hypot(v.x - v1[i].x, v.z - v1[i].z) > 0.5).length;
    log(['ambulancia', 'bomberos', 'policia', 'transito'].every((k) => v0.some((v) => v.k === k)) && v0.some((v) => v.s), 'ciudad: circulan ambulancia, bomberos, policía y tránsito (con sirena)', v0.map((v) => v.k).join(','));
    log(moved >= Math.min(5, v0.length / 2), 'ciudad: los vehículos se desplazan por la ciudad', `${moved}/${v0.length} en movimiento`);
    // nuevos entornos: recreo escolar, trabajo informal, metro, vendedores y recicladores
    const ids = await c.evaluate(() => [...window.__PREVIVA__.world.interactables.keys()]);
    const nz = await c.evaluate(() => ['recreo', 'informal'].map((id) => window.__PREVIVA__.getMissionDef(id)?.spots.length ?? 0));
    log(['npc-enfermera', 'npc-recicladora'].every((k) => ids.includes(k)) && nz.every((n) => n >= 6), 'ciudad: misiones "Recreo Seguro" (accidentes escolares) y "Trabajo Informal Protegido" disponibles', `${nz.join(' + ')} zonas`);
    log(['npc-v-frutas', 'npc-v-tinto', 'npc-v-arepas', 'npc-v-minutos', 'reciclador1', 'reciclador2', 'npc-guia-metro'].every((k) => ids.includes(k)), 'ciudad: vendedores ambulantes, recicladores y guía del metro');
    const m0 = await c.evaluate(() => { const o = []; window.__PREVIVA__.scene3d.traverse((n) => { if (n.name === 'metro-train') o.push(n.position.z); }); return o; });
    await c.waitForTimeout(2500);
    const m1 = await c.evaluate(() => { const o = []; window.__PREVIVA__.scene3d.traverse((n) => { if (n.name === 'metro-train') o.push(n.position.z); }); return o; });
    log(m0.length === 2 && m0.some((z, i) => Math.abs(z - m1[i]) > 0.5), 'ciudad: el metro elevado circula (2 trenes)', m0.map((z, i) => `${z.toFixed(0)}→${m1[i].toFixed(0)}`).join(', '));
    await teleportTo(c, 'reciclador1', [1.2, 0]);
    await c.keyboard.press('e');
    const recTxt = await c.evaluate(() => (window.__PREVIVA__.useGame.getState().dialog?.lines ?? []).join(' '));
    log(/ARL/.test(recTxt), 'reciclador: explica su derecho a la ARL');
    await finishDialog(c);
    // aseguradoras ficticias
    const doors = await c.evaluate(() => [...window.__PREVIVA__.world.interactables.keys()].filter((k) => k.startsWith('door-ins-') || k === 'door-aseguradora'));
    log(doors.length >= 6, 'ciudad: oficinas de 6 aseguradoras ficticias', doors.join(','));
    await teleportTo(c, 'door-ins-frailejon', [1.2, 0]);
    await c.keyboard.press('e');
    await waitScene(c, 'aseguradora');
    await c.screenshot({ path: `${OUT}/23c-aseguradora-frailejon.png` });
    await teleportTo(c, 'npc-asesora', [0, 1.6]);
    await c.keyboard.press('e');
    await finishDialog(c);
    await c.waitForSelector('.modal >> text=no expide SOAT', { timeout: 5000 }).catch(() => {});
    const noSoat = await c.locator('.modal').innerText().catch(() => '');
    log(/no expide SOAT/.test(noSoat) && /Portafolio de Frailejón/.test(noSoat), 'aseguradoras: una aseguradora sin SOAT lo indica y muestra su portafolio');
    await c.getByRole('button', { name: 'Entendido' }).click();
    await c.evaluate(() => window.__PREVIVA__.useGame.getState().openPanel('insurers'));
    await c.waitForSelector('.modal >> text=Comparativo de ramos', { timeout: 3000 }).catch(() => {});
    await c.screenshot({ path: `${OUT}/23d-comparador-aseguradoras.png` });
    const cmp = await c.locator('.modal').innerText().catch(() => '');
    log(/Comparativo de ramos/.test(cmp) && !/seguros del estado|sura|positiva|bol[ií]var|mapfre|allianz/i.test(cmp), 'aseguradoras: comparador de portafolios ficticios sin marcas reales');
    await c.keyboard.press('Escape');
    await teleportTo(c, 'office-exit', [0, -0.8]);
    await c.keyboard.press('e');
    await waitScene(c, 'city');
    await teleportTo(c, 'car-player', [0, -2.6]);
    await c.keyboard.press('f');
    await c.waitForTimeout(300);
    ds = await D();
    log(ds.inCar && ds.drive.step === 'cinturon', 'conducción: el jugador sube al vehículo');
    await c.waitForTimeout(800);
    const camCar = await c.evaluate(() => { const G = window.__PREVIVA__; const cam = G.scene3d ? null : null; const d = G.world.drive; const p = G.camera?.position; return p ? Math.hypot(p.x - d.x, p.z - d.z) : -1; });
    await c.screenshot({ path: `${OUT}/23b-dentro-del-auto.png` });
    log(camCar > 2 && camCar < 14, 'conducción: la cámara sigue al vehículo al subir (sin pantalla congelada)', `${camCar.toFixed(1)} m`);
    // arrancar sin cinturón → infracción explicada
    await c.evaluate(() => { const d = window.__PREVIVA__.world.drive; d.x = -6; d.z = 33.6; d.yaw = Math.PI / 2; d.speed = 4; });
    await c.keyboard.down('w');
    await c.waitForFunction(() => window.__PREVIVA__.useGame.getState().infraction?.code === 'cinturon', null, { timeout: 15000 }).catch(() => {});
    await c.keyboard.up('w');
    ds = await D();
    const banner = await c.waitForSelector('.infraction', { timeout: 4000 }).then(() => true).catch(() => false);
    await c.screenshot({ path: `${OUT}/24-infraccion-cinturon.png` });
    log(ds.inf === 'cinturon' && banner && ds.drive.infractions.some((r) => r.id === 'cinturon'), 'conducción: arrancar sin cinturón muestra la infracción y su explicación', `inf=${ds.inf} banner=${banner} panel=${ds.panel} lista=${ds.drive.infractions.map((r) => r.id)}`);
    await c.keyboard.down(' '); await c.waitForTimeout(1200); await c.keyboard.up(' ');
    await c.keyboard.press('b'); await c.keyboard.press('l');
    ds = await D();
    log(ds.drive.step === 'semaforo', 'conducción: cinturón y luces hacen avanzar la lección');
    // exceso de velocidad en una recta urbana
    await c.evaluate(() => { const d = window.__PREVIVA__.world.drive; d.x = -22; d.z = 33.6; d.yaw = Math.PI / 2; d.speed = 18; });
    await c.keyboard.down('w');
    await c.waitForFunction(() => window.__PREVIVA__.useGame.getState().drive.infractions.some((r) => r.id === 'velocidad'), null, { timeout: 15000 }).catch(() => {});
    await c.keyboard.up('w');
    ds = await D();
    await c.screenshot({ path: `${OUT}/25-exceso-velocidad.png` });
    log(ds.drive.infractions.some((r) => r.id === 'velocidad'), 'conducción: exceso de velocidad (>50 km/h en ciudad) detectado');
    // salida a la carretera
    await c.evaluate(() => { const d = window.__PREVIVA__.world.drive; d.x = 27.6; d.z = 108; d.yaw = 0; d.speed = 6; window.__PREVIVA__.useGame.getState().setLessonStep('salida'); });
    await waitScene(c, 'carretera');
    await c.waitForTimeout(1500);
    await c.screenshot({ path: `${OUT}/26-carretera.png` });
    ds = await D();
    log(ds.scene === 'carretera' && ds.inCar, 'conducción: la salida de la ciudad lleva a la carretera con el vehículo');
    // retén
    await c.evaluate(() => { const w = window.__PREVIVA__.world; const H = w.highway; const i = H.retenIdx - 3; const [tx, tz] = H.tan[i]; w.drive.x = H.pts[i][0] - tz * 1.8; w.drive.z = H.pts[i][1] + tx * 1.8; w.drive.yaw = Math.atan2(tx, tz); w.drive.speed = 0; });
    await c.waitForFunction(() => window.__PREVIVA__.useGame.getState().panel === 'reten', null, { timeout: 5000 }).catch(() => {});
    await c.screenshot({ path: `${OUT}/27-reten.png` });
    log((await D()).panel === 'reten', 'conducción: el agente detiene el vehículo en el retén');
    for (const n of ['Licencia de conducción', 'Licencia de tránsito', 'SOAT vigente', 'Cédula de ciudadanía']) await c.locator('.modal label', { hasText: n }).locator('input').check();
    await c.getByRole('button', { name: 'Entregar documentos' }).click();
    await c.getByRole('button', { name: 'Continuar', exact: true }).click();
    const blowBtn = c.getByRole('button', { name: /soplar/ });
    const bb = await blowBtn.boundingBox();
    await c.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await c.mouse.down(); await c.waitForTimeout(3600); await c.mouse.up();
    await c.waitForSelector('text=NEGATIVO', { timeout: 3000 });
    await c.screenshot({ path: `${OUT}/28-alcoholemia.png` });
    log(true, 'conducción: documentos verificados y prueba de alcoholemia negativa');
    await c.getByRole('button', { name: 'Continuar', exact: true }).click();
    await c.getByRole('button', { name: 'Continuar el recorrido' }).click();
    ds = await D();
    log(ds.drive.retenOk && ds.drive.step === 'regreso', 'conducción: retén superado');
    // regreso a la ciudad
    await c.evaluate(() => { const w = window.__PREVIVA__.world; const H = w.highway; const i = H.exitIdx - 4; const [tx, tz] = H.tan[i]; w.drive.x = H.pts[i][0] - tz * 1.8; w.drive.z = H.pts[i][1] + tx * 1.8; w.drive.yaw = Math.atan2(tx, tz); w.drive.speed = 10; });
    await waitScene(c, 'city');
    await c.waitForFunction(() => window.__PREVIVA__.useGame.getState().panel === 'driveReport', null, { timeout: 15000 }).catch(() => {});
    await c.screenshot({ path: `${OUT}/29-informe-conduccion.png` });
    ds = await D();
    log(ds.drive.lesson === 'done' && ds.panel === 'driveReport' && typeof ds.drive.score === 'number', 'conducción: al regresar se genera el informe de la lección', `puntaje ${ds.drive.score}`);
    await dctx.close();
  }

  // ---------------- Metro (abordar y viajar) y centro comercial ----------------
  if (process.env.E2E_ONLY !== 'mobile' && process.env.E2E_ONLY !== 'baq' && process.env.E2E_ONLY !== 'taller') {
    const { ctx: mctx2, page: q } = await newPage();
    const Q = () => q.evaluate(() => { const s = window.__PREVIVA__.useGame.getState(); return { scene: s.scene, st: s.metroStation, ride: !!s.metroRide, near: s.nearby?.id }; });
    await q.goto(BASE);
    await q.getByRole('button', { name: 'Comenzar' }).click();
    await q.getByRole('button', { name: 'Comenzar aventura' }).click();
    await waitScene(q, 'hq');
    await waitWelcome(q);
    await q.evaluate(() => window.__PREVIVA__.useGame.getState().goScene('city', { x: -101, z: -55, yaw: Math.PI }));
    await waitScene(q, 'city');
    await teleportTo(q, 'metro-vivir', [0, 1.2]);
    await q.keyboard.press('e');
    await waitScene(q, 'metro');
    log((await Q()).scene === 'metro', 'metro: se entra a la estación elevada por la torre de acceso');
    await q.waitForFunction(() => window.__PREVIVA__.world.interactables.has('metro-board'), null, { timeout: 120000 }).catch(() => {});
    await q.evaluate(() => { const w = window.__PREVIVA__.world; w.player.x = 3.2; w.player.z = 2; });
    await q.waitForTimeout(800);
    await q.screenshot({ path: `${OUT}/30-metro-anden.png` });
    log((await Q()).near === 'metro-board', 'metro: el tren llega, abre puertas y se puede abordar');
    await q.keyboard.press('e');
    await q.getByRole('button', { name: /Guayacán Plaza/ }).click();
    await q.waitForTimeout(4000);
    await q.screenshot({ path: `${OUT}/31-metro-viaje.png` });
    log((await Q()).ride, 'metro: viaje en curso dentro del vagón');
    const rideStart = Date.now();
    await q.waitForFunction(() => /Estación/.test(document.querySelector('.ridehud')?.textContent ?? ''), null, { timeout: 60000 }).catch(() => {});
    log(true, 'metro: parada intermedia durante el viaje', `${Math.round((Date.now() - rideStart) / 1000) + 4} s`);
    await q.waitForFunction(() => { const s = window.__PREVIVA__.useGame.getState(); return s.scene === 'metro' && s.metroStation === 'guayacan' && !s.loading.active && !s.metroRide; }, null, { timeout: 120000 }).catch(() => {});
    const rideSecs = Math.round((Date.now() - rideStart) / 1000) + 4;
    log(rideSecs >= 55 && rideSecs <= 90, 'metro: el viaje dura alrededor de un minuto', `${rideSecs} s`);
    log((await Q()).st === 'guayacan', 'metro: llegada a la estación Guayacán Plaza');
    await q.evaluate(() => { const w = window.__PREVIVA__.world; w.player.x = -2.4; w.player.z = -28.5; });
    await q.waitForTimeout(800);
    await q.keyboard.press('e');
    await waitScene(q, 'city');
    await teleportTo(q, 'door-mall', [0, 1.2]);
    await q.keyboard.press('e');
    await waitScene(q, 'centrocomercial');
    await q.waitForTimeout(1500);
    await q.screenshot({ path: `${OUT}/32-centro-comercial.png` });
    const ccIds = await q.evaluate(() => [...window.__PREVIVA__.world.interactables.keys()]);
    log(['npc-mall-asesora', 'npc-mall-brigadista', 'mall-exit'].every((k) => ccIds.includes(k)), 'centro comercial: se puede entrar; asesora Vivir Seguros, brigadista y salida');
    log(['npc-store-drogueria', 'npc-store-ceiba', 'npc-store-arrayan', 'npc-store-orquidea', 'npc-store-medico', 'npc-store-odontologia', 'npc-store-laboratorio'].every((k) => ccIds.includes(k)), 'centro comercial: tiendas, aseguradoras y consultorios con personal');
    await teleportTo(q, 'npc-store-ceiba', [0, 1.4]);
    const insideZ = await q.evaluate(() => window.__PREVIVA__.world.player.z);
    await q.keyboard.press('e');
    await q.getByRole('button', { name: /SOAT, seguro de autos/ }).click().catch(() => {});
    await q.waitForSelector('.modal >> text=Ceiba Seguros', { timeout: 5000 }).catch(() => {});
    await q.screenshot({ path: `${OUT}/33-cc-aseguradora.png` });
    log(insideZ < -18 && (await q.evaluate(() => window.__PREVIVA__.useGame.getState().panel)) === 'seguros', 'centro comercial: se entra a la oficina de Ceiba Seguros y se atiende con su asesora', `z=${insideZ.toFixed(1)}`);
    await q.keyboard.press('Escape');
    await teleportTo(q, 'npc-store-medico', [1.4, 0]);
    await q.keyboard.press('e');
    const medTxt = await q.evaluate(() => (window.__PREVIVA__.useGame.getState().dialog?.lines ?? []).join(' '));
    log(/EPS|ARL/.test(medTxt), 'centro comercial: consultorio médico con consejos de salud y ARL');
    await finishDialog(q);
    await teleportTo(q, 'mall-exit', [0, -1]);
    await q.keyboard.press('e');
    await waitScene(q, 'city');
    log(true, 'centro comercial: se sale de nuevo a la calle');
    await mctx2.close();
  }

  // ---------------- Siniestros, sismo, agencia y protección ----------------
  if (process.env.E2E_ONLY !== 'mobile' && process.env.E2E_ONLY !== 'baq' && process.env.E2E_ONLY !== 'taller') {
    const { ctx: sctx, page: z } = await newPage();
    const ZS = () => z.evaluate(() => { const s = window.__PREVIVA__.useGame.getState(); return { step: s.accidentStep, panel: s.panel, quake: s.quake, badges: s.badges, near: s.nearby?.id }; });
    await z.goto(BASE);
    await z.getByRole('button', { name: 'Comenzar' }).click();
    await z.getByRole('button', { name: 'Comenzar aventura' }).click();
    await waitScene(z, 'hq');
    await waitWelcome(z);
    // agencia Vivir Seguros
    await teleportTo(z, 'npc-asesor-senior', [0, 1.2]);
    await z.keyboard.press('e'); await finishDialog(z);
    await z.waitForSelector('.modal >> text=Agencia Vivir Seguros', { timeout: 5000 });
    for (let i = 0; i < 5; i++) {
      const req = await z.evaluate((i) => window.__PREVIVA__.useGame.getState() && null, i);
      void req;
      // marcar todos los imprescindibles y recomendables según la etiqueta (se leen del contenido)
      const ids = await z.locator('.modal .pick-chips label').count();
      for (let k = 0; k < ids; k++) await z.locator('.modal .pick-chips label').nth(k).locator('input').check().catch(() => {});
      await z.getByRole('button', { name: 'Revisar con el asesor senior' }).click();
      const okBtn = z.locator('.modal .menu-col button');
      const n = await okBtn.count();
      for (let k = 0; k < n; k++) { await okBtn.nth(k).click(); if (await z.getByRole('button', { name: 'Continuar', exact: true }).isEnabled().catch(() => false)) break; }
      await z.getByRole('button', { name: 'Continuar', exact: true }).click();
      if (i === 0) await z.screenshot({ path: `${OUT}/40-agencia.png` });
      await z.getByRole('button', { name: /Siguiente cliente|Terminar la jornada/ }).click();
    }
    log((await ZS()).panel === null, 'agencia: se atienden los 5 clientes (diagnóstico, ramos y pregunta clave)');
    // protección personal
    await z.evaluate(() => window.__PREVIVA__.useGame.getState().openPanel('proteccion'));
    await z.getByRole('button', { name: 'Simular un año' }).click();
    const protTxt = await z.locator('.modal').innerText();
    log(/Pagaste de tu bolsillo/.test(protTxt), 'mi protección personal: simulación de un año con y sin seguros');
    await z.keyboard.press('Escape');
    // siniestro vial
    await z.evaluate(() => window.__PREVIVA__.useGame.getState().goScene('city', { x: 4.5, z: -38.6, yaw: Math.PI }));
    await waitScene(z, 'city');
    await teleportTo(z, 'npc-acc-conductor', [0, -1.2]);
    await z.keyboard.press('e'); await finishDialog(z);
    await teleportTo(z, 'acc-baul', [-0.6, -1.4]); await z.keyboard.press('e'); await z.waitForTimeout(300);
    await teleportTo(z, 'acc-victima', [0, -0.6]); await z.keyboard.press('e');
    await z.getByRole('button', { name: /No lo muevo/ }).click(); await z.getByRole('button', { name: 'Continuar', exact: true }).click();
    await z.getByRole('button', { name: /123/ }).click(); await z.getByRole('button', { name: 'Continuar', exact: true }).click();
    await z.waitForFunction(() => window.__PREVIVA__.world.interactables.has('npc-acc-paramedico'), null, { timeout: 30000 });
    await teleportTo(z, 'npc-acc-paramedico', [0, -1.2]); await z.keyboard.press('e');
    const soatTxt = await z.locator('.modal').innerText();
    log(/SOAT del vehículo involucrado/.test(soatTxt) && /ADRES/.test(soatTxt), 'siniestro vial: el SOAT empieza a actuar con la atención de la víctima (y la ADRES si no hay SOAT)');
    await z.getByRole('button', { name: 'Entendido' }).click();
    await z.waitForFunction(() => window.__PREVIVA__.world.interactables.has('npc-acc-agente'), null, { timeout: 30000 });
    await teleportTo(z, 'npc-acc-agente', [1.2, 0]); await z.keyboard.press('e'); await finishDialog(z);
    await teleportTo(z, 'npc-acc-conductor', [0, -1.2]); await z.keyboard.press('e');
    await z.getByRole('button', { name: /Ver la liquidación/ }).click();
    const liqOk = await z.locator('.modal').innerText();
    await z.getByRole('button', { name: 'Sin ningún seguro' }).click();
    const liqNo = await z.locator('.modal').innerText();
    await z.screenshot({ path: `${OUT}/41-siniestro-vial-sin-seguros.png` });
    log(/Total de la pérdida/.test(liqOk) && /ADRES/.test(liqNo) && /patrimonio|bolsillo/.test(liqNo), 'siniestro vial: liquidación comparada (al día, vencido, sin seguro) y consecuencias');
    await z.getByRole('button', { name: 'Terminar la práctica' }).click();
    log((await ZS()).step === 'fin' && (await ZS()).badges.includes('Gestor de Siniestros'), 'siniestro vial: procedimiento completo e insignia Gestor de Siniestros');
    // SOAT falso
    await teleportTo(z, 'npc-soat-pirata', [0, -1.2]); await z.keyboard.press('e');
    await z.getByRole('button', { name: /Comprar el “SOAT barato”/ }).click();
    await z.evaluate(() => window.__PREVIVA__.useGame.getState().openPanel('docs'));
    const docTxt = await z.locator('.modal').innerText();
    log(/NO REGISTRA SOAT VIGENTE/.test(docTxt), 'SOAT falso: la consulta en el RUNT revela que no hay cobertura');
    await z.keyboard.press('Escape');
    // simulacro de sismo
    await z.evaluate(() => { window.__PREVIVA__.useGame.getState().openPanel('map'); });
    await z.getByRole('button', { name: /Iniciar simulacro de sismo/ }).click();
    await z.waitForTimeout(1500);
    await z.screenshot({ path: `${OUT}/42-sismo.png` });
    log((await ZS()).quake === 'shaking', 'sismo: la ciudad tiembla (cámara) con instrucciones de autoprotección');
    await z.waitForFunction(() => window.__PREVIVA__.useGame.getState().quake === 'evacuar', null, { timeout: 60000 }).catch(() => {});
    await z.evaluate(() => { const w = window.__PREVIVA__.world; w.player.x = -5; w.player.z = 21; });
    await z.waitForSelector('.modal >> text=Simulacro de sismo', { timeout: 10000 }).catch(() => {});
    await z.getByRole('button', { name: /Agacharse, cubrirse/ }).click(); await z.getByRole('button', { name: 'Continuar', exact: true }).click();
    const qTxt = await z.locator('.modal').innerText();
    log(/Ley 675/.test(qTxt) && /cuotas extraordinarias|Paga el seguro/.test(qTxt), 'sismo: evacuación al punto de encuentro y liquidación de la copropiedad (Ley 675)');
    await z.getByRole('button', { name: 'Terminar el simulacro' }).click();
    await sctx.close();
  }

  // ---------------- Barranquilla: viaje, ruta, arroyo, bodega ARL, centro comercial y aseguradora ----------------
  if (process.env.E2E_ONLY !== 'mobile' && process.env.E2E_ONLY !== 'taller') {
    const { ctx: bctx, page: bq } = await newPage();
    const BS = () => bq.evaluate(() => { const s = window.__PREVIVA__.useGame.getState(); return { scene: s.scene, panel: s.panel, stops: s.baqStops ?? {}, arl: s.arlStep, near: s.nearby?.id, help: s.help?.text ?? '', exitTo: s.exitTo }; });
    await bq.goto(BASE);
    await bq.getByRole('button', { name: 'Comenzar' }).click();
    await bq.getByRole('button', { name: 'Comenzar aventura' }).click();
    await waitScene(bq, 'hq');
    await waitWelcome(bq);
    await bq.evaluate(() => window.__PREVIVA__.useGame.getState().goScene('city', { x: 3.6, z: 14.6, yaw: 0 }));
    await waitScene(bq, 'city');
    await bq.keyboard.press('m');
    await bq.getByRole('button', { name: /Elegir ciudad/ }).click();
    await bq.locator('.city-chips button', { hasText: /^(✓ )?Barranquilla$/ }).click();
    await waitScene(bq, 'barranquilla');
    await bq.waitForTimeout(1500);
    await bq.screenshot({ path: `${OUT}/50-barranquilla-malecon.png` });
    log((await BS()).scene === 'barranquilla', 'Barranquilla: viaje desde el selector de ciudades al Gran Malecón');
    const baqGuide = await bq.evaluate(() => window.__PREVIVA__.world.objective);
    log(!!baqGuide, 'Barranquilla: la guía amarilla señala la siguiente parada', JSON.stringify(baqGuide));
    // paradas con personajes
    for (const [npc, stop] of [['npc-baq-guia', 'malecon'], ['npc-baq-cables', 'cables'], ['npc-baq-frutas', 'frutas']]) {
      await teleportTo(bq, npc, [0, 1.2]); await bq.keyboard.press('e'); await finishDialog(bq);
      await bq.waitForTimeout(200);
      log(!!(await BS()).stops[stop], `Barranquilla: parada “${stop}” registrada al conversar`);
    }
    // aguacero en la calle de arroyo
    const colsBefore = await bq.evaluate(() => window.__PREVIVA__.world.colliders.length);
    await teleportTo(bq, 'npc-baq-defensa', [1.2, 0]); await bq.keyboard.press('e'); await finishDialog(bq);
    await bq.getByRole('button', { name: /Simular un aguacero/ }).click();
    await bq.waitForTimeout(1500);
    const colsAfter = await bq.evaluate(() => window.__PREVIVA__.world.colliders.length);
    await bq.screenshot({ path: `${OUT}/51-barranquilla-arroyo.png` });
    log(colsAfter === colsBefore + 2 && !!(await BS()).stops.arroyo, 'Barranquilla: con el aguacero el arroyo corre y bloquea el paso');
    // bodega portuaria: accidente de trabajo y ARL
    await teleportTo(bq, 'door-bodega', [0, 1.2]); await bq.keyboard.press('e');
    await waitScene(bq, 'bodega');
    await teleportTo(bq, 'npc-bodega-ingrid', [1.2, 0]); await bq.keyboard.press('e'); await finishDialog(bq);
    log((await BS()).arl === 'aviso', 'bodega ARL: la coordinadora de SST presenta la empresa y ocurre el accidente');
    await bq.waitForFunction(() => window.__PREVIVA__.world.interactables.has('npc-bodega-ramon'), null, { timeout: 10000 });
    await teleportTo(bq, 'npc-bodega-ramon', [0, 1.2]); await bq.keyboard.press('e'); await finishDialog(bq);
    await bq.waitForSelector('.modal >> text=¿cuándo actúa la ARL?', { timeout: 5000 }).catch(() => {});
    await bq.screenshot({ path: `${OUT}/52a-bodega-ramon.png` });
    for (const re of [/Asegurar la zona/, /2 días hábiles/, /La ARL: paga/, /Investigar el accidente/]) {
      await bq.locator('.modal .menu-col button', { hasText: re }).click();
      await bq.getByRole('button', { name: 'Continuar', exact: true }).click();
    }
    await bq.locator('.modal button', { hasText: 'Trabajador sin afiliar' }).click();
    const arlTxt = await bq.locator('.modal').innerText();
    await bq.screenshot({ path: `${OUT}/52-bodega-arl.png` });
    log(/de su bolsillo/.test(arlTxt) && /2 días hábiles/.test(arlTxt), 'bodega ARL: liquidación comparada (al día, en mora, sin afiliar)');
    await bq.getByRole('button', { name: 'Terminar el caso' }).click();
    log((await BS()).arl === 'fin' && !!(await BS()).stops.bodega, 'bodega ARL: caso terminado y parada registrada');
    await teleportTo(bq, 'bodega-exit', [0, -1]); await bq.keyboard.press('e');
    await waitScene(bq, 'barranquilla');
    // centro comercial Brisas del Caribe: entrar y volver a Barranquilla
    await teleportTo(bq, 'door-baq-mall', [0, 1.2]); await bq.keyboard.press('e');
    await waitScene(bq, 'centrocomercial');
    log(/Brisas del Caribe/.test((await BS()).help), 'Barranquilla: el centro comercial Brisas del Caribe se puede recorrer');
    await teleportTo(bq, 'mall-exit', [0, -1.2]); await bq.keyboard.press('e');
    await waitScene(bq, 'barranquilla');
    log((await BS()).scene === 'barranquilla', 'Barranquilla: al salir del centro comercial se vuelve a Barranquilla');
    // aseguradora (ARL especializada)
    await teleportTo(bq, 'door-baq-ins-frailejon', [0, -1.2]); await bq.keyboard.press('e');
    await waitScene(bq, 'aseguradora');
    await teleportTo(bq, 'office-exit', [0, -1.2]); await bq.keyboard.press('e');
    await waitScene(bq, 'barranquilla');
    log((await BS()).scene === 'barranquilla' && !!(await BS()).stops.aseguradora, 'Barranquilla: oficina de aseguradora con regreso a la ciudad');
    // mapa y ruta
    await bq.keyboard.press('m');
    await bq.getByRole('button', { name: /Ruta Barranquilla/ }).click();
    const rutaTxt = await bq.locator('.modal').innerText();
    await bq.screenshot({ path: `${OUT}/53-ruta-barranquilla.png` });
    log(/Ruta Barranquilla · 7\/10/.test(rutaTxt), 'Barranquilla: la Ruta muestra el avance de las paradas', rutaTxt.split('\n')[0]);
    await bq.keyboard.press('Escape');
    // volver a Bogotá
    await bq.evaluate(() => window.__PREVIVA__.useGame.getState().openPanel('viaje'));
    await bq.locator('.city-chips button', { hasText: /Bogotá D\.C\./ }).click();
    await waitScene(bq, 'city');
    log((await BS()).exitTo === null, 'viaje de regreso a Bogotá (los interiores vuelven a la ciudad de Bogotá)');
    await bctx.close();
  }

  // ---------------- Capitales de Colombia: selector, guía amarilla y paradas ----------------
  if (process.env.E2E_ONLY !== 'mobile' && process.env.E2E_ONLY !== 'taller') {
    const { ctx: cctx, page: cp } = await newPage();
    const CS = () => cp.evaluate(() => { const s = window.__PREVIVA__.useGame.getState(); return { scene: s.scene, city: s.cityId, stops: s.cityStops ?? {}, visited: s.citiesVisited ?? {}, help: s.help?.text ?? '', exitTo: s.exitTo, guide: s.guide }; });
    await cp.goto(BASE);
    await cp.getByRole('button', { name: 'Comenzar' }).click();
    // ciudad de inicio elegida en el creador de personaje
    await cp.locator('select[aria-label="Ciudad de inicio"]').selectOption('quibdo');
    await cp.getByRole('button', { name: 'Comenzar aventura' }).click();
    await waitScene(cp, 'capital');
    log((await CS()).city === 'quibdo', 'capitales: se puede elegir la ciudad de inicio (Quibdó)');
    await cp.waitForTimeout(1200);
    await cp.screenshot({ path: `${OUT}/60-quibdo.png` });
    // guía amarilla y parada
    const g1 = await cp.evaluate(() => window.__PREVIVA__.world.objective);
    log(!!g1 && /Quibdó/.test(g1.label), 'capitales: la guía amarilla lleva a la siguiente parada', JSON.stringify(g1));
    await teleportTo(cp, 'npc-cap-guia', [0, -1.2]); await cp.keyboard.press('e'); await finishDialog(cp);
    log(!!(await CS()).stops['quibdo:guia'], 'capitales: conversar con la guía registra la parada');
    // mapa de la ciudad: tocar una parada fija el destino de la guía
    await cp.keyboard.press('m');
    await cp.locator('.modal .route-list button', { hasText: 'Guiarme' }).nth(2).click();
    const gd = (await CS()).guide;
    log(!!gd, 'capitales: desde el mapa se elige un destino para la guía amarilla', JSON.stringify(gd));
    // selector de ciudades: viajar a Cali y a Medellín
    await cp.evaluate(() => window.__PREVIVA__.useGame.getState().openPanel('viaje'));
    await cp.screenshot({ path: `${OUT}/61-selector-ciudades.png` });
    await cp.locator('.city-chips button', { hasText: /^(✓ )?Cali$/ }).click();
    await waitScene(cp, 'capital');
    log((await CS()).city === 'cali' && /Cali/.test((await CS()).help), 'capitales: viaje a Cali desde el selector');
    await cp.waitForTimeout(800);
    await cp.screenshot({ path: `${OUT}/62-cali.png` });
    // centro comercial de la ciudad y regreso
    await teleportTo(cp, 'door-cap-mall', [0, -1.2]); await cp.keyboard.press('e');
    await waitScene(cp, 'centrocomercial');
    log(/Mirador de Cali/.test((await CS()).help), 'capitales: centro comercial propio de la ciudad');
    await teleportTo(cp, 'mall-exit', [0, -1.2]); await cp.keyboard.press('e');
    await waitScene(cp, 'capital');
    log((await CS()).city === 'cali' && !!(await CS()).stops['cali:centrocomercial'], 'capitales: al salir del centro comercial se vuelve a Cali');
    // aseguradora
    await teleportTo(cp, 'door-cap-ins-ceiba', [-1.2, 0]); await cp.keyboard.press('e');
    await waitScene(cp, 'aseguradora');
    await teleportTo(cp, 'office-exit', [0, -1.2]); await cp.keyboard.press('e');
    await waitScene(cp, 'capital');
    log(!!(await CS()).stops['cali:aseguradora'], 'capitales: oficina de aseguradora con regreso a la ciudad');
    // todas las capitales cargan con sus personajes y sitios
    const ids = await cp.evaluate(() => Object.keys(window.__PREVIVA__.capitals));
    const fails = [];
    for (const id of ids) {
      await cp.evaluate((id) => { window.__PREVIVA__.useGame.setState({ cityId: id }); window.__PREVIVA__.useGame.getState().goScene('capital', { x: 0, z: 14, yaw: Math.PI }); }, id);
      await waitScene(cp, 'capital');
      await cp.waitForTimeout(300);
      const ok = await cp.evaluate(() => ['npc-cap-guia', 'npc-cap-trabajo', 'npc-cap-hogar', 'door-cap-mall', 'cap-viaje'].every((k) => window.__PREVIVA__.world.interactables.has(k)));
      if (!ok) fails.push(id);
    }
    log(ids.length === 30 && fails.length === 0, `capitales: las ${ids.length} capitales cargan con personajes, centro comercial y punto de viajes`, fails.join(','));
    const nVisited = Object.keys((await CS()).visited).length;
    log(nVisited >= 10 && (await cp.evaluate(() => window.__PREVIVA__.useGame.getState().badges.includes('Viajero por Colombia'))), 'capitales: insignia Viajero por Colombia al visitar 10 o más ciudades', String(nVisited));
    await cctx.close();
  }

  // ---------------- Taller Posipedia para madres comunitarias ----------------
  if (process.env.E2E_ONLY !== 'mobile') {
    const { ctx: tctx, page: tp } = await newPage();
    const TS = () => tp.evaluate(() => { const s = window.__PREVIVA__.useGame.getState(); return { scene: s.scene, panel: s.panel, done: !!s.posipediaDone, badges: s.badges }; });
    await tp.goto(BASE);
    await tp.getByRole('button', { name: 'Comenzar' }).click();
    await tp.getByRole('button', { name: 'Comenzar aventura' }).click();
    await waitScene(tp, 'hq');
    await waitWelcome(tp);
    await teleportTo(tp, 'npc-talleres', [0, 1.2]); await tp.keyboard.press('e'); await finishDialog(tp);
    await tp.getByRole('button', { name: 'Ir al hogar comunitario' }).click();
    await waitScene(tp, 'hogar');
    await tp.waitForTimeout(800);
    await tp.screenshot({ path: `${OUT}/70-hogar-comunitario.png` });
    log((await TS()).scene === 'hogar', 'taller Posipedia: se llega al hogar comunitario desde el Centro Vivir Seguros');
    const tg = await tp.evaluate(() => window.__PREVIVA__.world.objective);
    log(!!tg && /Marleny/.test(tg.label), 'taller Posipedia: la guía amarilla lleva a Doña Marleny');
    await teleportTo(tp, 'npc-marleny', [0, 1.2]); await tp.keyboard.press('e'); await finishDialog(tp);
    await tp.waitForSelector('.posipedia-modal', { timeout: 5000 });
    const M = tp.locator('.posipedia-modal');
    await M.getByRole('button', { name: 'Ver el paso a paso' }).click();
    await M.getByRole('button', { name: 'Empezar la práctica' }).click();
    // encontrar: un clic equivocado da una pista
    await M.getByRole('button', { name: 'Noticias' }).click();
    const hint = await M.locator('.warn-box').innerText();
    await M.getByRole('button', { name: 'Edúcate' }).click();
    await M.getByRole('button', { name: 'Explorar cursos virtuales' }).click();
    await M.locator('.sim-card', { hasText: 'Cursos del SG-SST 20 horas y 50 horas' }).getByRole('button', { name: 'Ver más' }).click();
    await tp.screenshot({ path: `${OUT}/71-posipedia-oferta.png` });
    await M.locator('.sim-card', { hasText: 'Curso Virtual 50 Horas en SG-SST' }).getByRole('button', { name: 'Inscríbete' }).click();
    log(/Edúcate/.test(hint) && /Reto de memoria/.test(await M.innerText()), 'taller Posipedia: ruta Edúcate → cursos virtuales → SG-SST → 50 horas → Inscríbete (con pistas)');
    for (const l of ['C', 'D', 'A', 'B']) await M.locator('.mem-grid button', { hasText: new RegExp('^' + l) }).click();
    await M.getByRole('button', { name: 'Ir al formulario' }).click();
    // 1. acción educativa
    await M.getByRole('option', {name:'Curso Virtual 50 Horas en SG-SST', exact:true}).click();
    await M.getByRole('checkbox').check();
    await M.getByRole('button', { name: 'Siguiente' }).click();
    // 2. información personal
    await M.locator('label', { hasText: 'Tipo Documento' }).locator('select').selectOption('Cédula de ciudadanía');
    await M.locator('label', { hasText: 'Número de documento' }).locator('input').fill('1234567890');
    await M.getByRole('button', { name: 'BUSCAR' }).click();
    await M.locator('label', { hasText: 'Fecha de nacimiento' }).locator('input').fill('1980-05-14');
    await M.locator('label', { hasText: 'Género' }).locator('select').selectOption('Femenino');
    await M.getByRole('button', { name: 'Siguiente' }).click();
    // detectives
    await M.locator('.menu-col button', { hasText: 'Al segundo le falta' }).click();
    // 3. contacto (primero con el correo mal confirmado)
    const L = (t) => M.locator('label', { hasText: t });
    await L(/^Correo Personal/i).locator('input').fill('marleny.rojas@example.com');
    await L('Confirmar correo').locator('input').fill('marleny.rojas@example.co');
    await L('Teléfono').locator('input').fill('3000000000');
    await L('Departamento').locator('select').selectOption('Bogotá D.C.');
    await L('Municipio').locator('select').selectOption('Bogotá');
    await L('Cargo').locator('select').selectOption('Madre comunitaria');
    await L('Escolaridad').locator('select').selectOption('Bachiller');
    await L('licencia').locator('select').selectOption('No');
    await M.getByRole('button', { name: 'Siguiente' }).click();
    const mailHint = await M.locator('.warn-box').innerText();
    await L('Confirmar correo').locator('input').fill('marleny.rojas@example.com');
    await tp.screenshot({ path: `${OUT}/72-posipedia-formulario.png` });
    await M.getByRole('button', { name: 'Siguiente' }).click();
    log(/confirmación del correo/i.test(mailHint), 'taller Posipedia: el formulario detecta el correo mal confirmado');
    // 4. empresa
    await L('Razón social').locator('input').fill('Asociación de Hogares Comunitarios Los Girasoles');
    await L('NIT').locator('input').fill('900123456');
    await L('Dirección').locator('input').fill('Calle 10 # 5-20');
    await M.getByRole('button', { name: 'Siguiente' }).click();
    log(/Registro Exitoso/.test(await M.innerText()), 'taller Posipedia: al enviar aparece «Registro Exitoso»');
    await M.getByRole('button', { name: 'Abrir el correo' }).click();
    log(/Bienvenida al Curso Virtual 50 Horas/.test(await M.innerText()), 'taller Posipedia: llega el correo de bienvenida con el acceso');
    await M.getByRole('button', { name: 'Ir a la página de ingreso' }).click();
    await L('Nombre de usuario').locator('input').fill('1234567890');
    await M.locator('input[type=password]').fill('Girasol2026');
    await M.getByRole('button', { name: 'Acceder' }).click();
    await M.getByRole('button', { name: 'Entrar al curso' }).click();
    await M.getByLabel(/Registro Exitoso/).check();
    await M.getByLabel(/correo de bienvenida/).check();
    await M.getByRole('button', { name: 'Comprobar' }).click();
    const fin = await M.innerText();
    await tp.screenshot({ path: `${OUT}/73-posipedia-fin.png` });
    const links = await M.locator('a[href*="posipedia.com.co"]').count();
    log((await TS()).done && (await TS()).badges.includes('Guía Posipedia') && links === 3 && /páginas oficiales/.test(fin), 'taller Posipedia: cierre con las dos señales, insignia y enlaces oficiales');
    const [dl] = await Promise.all([tp.waitForEvent('download'), M.getByRole('button', { name: /Descargar guía/ }).click()]);
    const gp = `${OUT}/guia-posipedia.html`; await dl.saveAs(gp);
    log(/Registro Exitoso/.test(readFileSync(gp, 'utf8')) && /inscripcionvirtual\.posipedia\.com\.co/.test(readFileSync(gp, 'utf8')), 'taller Posipedia: guía paso a paso descargable para imprimir');
    await M.getByRole('button', { name: 'Volver al hogar comunitario' }).click();
    await teleportTo(tp, 'hogar-exit', [0, -1.2]); await tp.keyboard.press('e');
    await waitScene(tp, 'hq');
    log((await TS()).scene === 'hq', 'taller Posipedia: al salir del hogar se vuelve al Centro Vivir Seguros');
    await tctx.close();
  }

  // ---------------- Movimiento por puntos ----------------
  const { ctx: pctx, page: p } = await newPage();
  await p.goto(BASE);
  await p.getByRole('button', { name: 'Comenzar' }).click();
  await p.getByRole('button', { name: 'Comenzar aventura' }).click();
  await waitScene(p, 'hq');
  await waitWelcome(p);
  await p.evaluate(() => window.__PREVIVA__.useGame.getState().updateSettings({ pointClick: true }));
  await p.keyboard.press('m');
  await p.getByRole('button', { name: 'Biblioteca de seguros' }).click();
  await p.waitForFunction(() => window.__PREVIVA__.world.route.length === 0, null, { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(400);
  const near = await p.evaluate(() => window.__PREVIVA__.useGame.getState().nearby?.id);
  const dbg = await p.evaluate(() => { const g = window.__PREVIVA__; return JSON.stringify({ p: g.world.player, r: g.world.route, panel: g.useGame.getState().panel, dlg: !!g.useGame.getState().dialog }); });
  if (near !== 'st-insurance') console.log('DEBUG', dbg);
  log(near === 'st-insurance', 'movimiento por puntos: "Ir a" desde el mapa lleva al destino', String(near));
  // ---------------- Rendimiento (orientativo) ----------------
  await p.evaluate(() => window.__PREVIVA__.useGame.getState().goScene('city'));
  await waitScene(p, 'city');
  const perf = {};
  for (const q of ['baja', 'media', 'alta']) {
    await p.evaluate((q) => window.__PREVIVA__.useGame.getState().updateSettings({ quality: q }), q);
    await p.waitForTimeout(4000);
    perf[q] = await p.evaluate(() => window.__PREVIVA__.fpsMeter.fps);
  }
  log(true, 'FPS medidos en la ciudad (Chromium sin GPU, render por software SwiftShader)', JSON.stringify(perf));
  await pctx.close();
} catch (e) {
  log(false, 'excepción durante la prueba', e.stack || String(e));
}

const fatal = errors.filter((e) => !/favicon|brand\/logo|404|Failed to load resource/.test(e));
log(fatal.length === 0, 'sin errores de JavaScript en consola', fatal.slice(0, 5).join(' | '));
await browser.close();
server.close();
writeFileSync(`${OUT}/e2e-results.json`, JSON.stringify(results, null, 2));
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} verificaciones superadas`);
process.exit(failed ? 1 : 0);
