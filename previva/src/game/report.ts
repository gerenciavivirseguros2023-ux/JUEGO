// Generación del informe final por empresa como documento HTML imprimible autónomo.
import type { MissionProgress, Profile, SectorDef } from './types';
import { scoreFinding, PASS_SCORE, expectedPriorities } from './scoring';
import { riskLevel, LEVEL_COLOR, CONTROL_LABEL, CATEGORY_INFO, LEVEL_ACTION, riskValue } from './riskModel';
import { INSURANCE_BY_ID, DISCLAIMER, INTERMEDIARY_NOTE } from './content/insurance';
import { BRAND, GAME } from './brand';

const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);

export function buildReportHtml(sector: SectorDef, m: MissionProgress, profile: Profile | null, logo: string | null): string {
  const b = m.breakdown!;
  const passed = (m.score ?? 0) >= PASS_SCORE;
  const rows = sector.spots
    .filter((s) => s.hazard)
    .map((s) => ({ s, f: m.findings[s.id] }))
    .sort((a, z) => riskValue(z.s.expected.p, z.s.expected.c) - riskValue(a.s.expected.p, a.s.expected.c));
  const date = new Date(m.completedAt ?? Date.now()).toLocaleString('es-CO');
  const insSet = new Set<string>();
  rows.forEach(({ s }) => s.insurance.forEach((i) => insSet.add(i.id)));
  const prio = new Set(m.priorities ?? []);
  const expPrio = expectedPriorities(sector);

  const findingsHtml = rows.map(({ s, f }) => {
    const lvl = riskLevel(s.expected.p, s.expected.c);
    const your = f ? riskLevel(f.p, f.c) : null;
    const sc = f ? scoreFinding(s, f) : null;
    const goodControls = s.controls.filter((c) => c.good);
    return `<tr>
      <td><b>${esc(s.title)}</b><br><small>${esc(sector.rooms.find((r) => r.id === s.room)?.name ?? '')} · ${esc(CATEGORY_INFO[s.category].name)}</small>${prio.has(s.id) ? '<br><span class="tag">Priorizado por el jugador</span>' : ''}</td>
      <td><span class="lvl" style="background:${LEVEL_COLOR[lvl]}">${lvl}</span><br><small>${esc(LEVEL_ACTION[lvl])}</small>${your ? `<br><small>Tu valoración: ${your}</small>` : '<br><small>No inspeccionado</small>'}</td>
      <td><ul>${goodControls.map((c) => `<li>${esc(c.text)} <small>(${CONTROL_LABEL[c.level]})</small></li>`).join('')}</ul></td>
      <td><ul>${s.insurance.map((i) => `<li><b>${esc(INSURANCE_BY_ID[i.id]?.name ?? i.id)}</b>: ${esc(i.why)}</li>`).join('')}</ul></td>
      <td>${sc ? `${sc.identify ? '✔' : '✘'} Ident.<br>${Math.round(sc.valuation * 100)}% Val.<br>${Math.round(sc.prevention * 100)}% Prev.<br>${Math.round(sc.protection * 100)}% Prot.` : '—'}</td>
    </tr>`;
  }).join('');

  const logoHtml = logo
    ? `<img src="${logo}" alt="Vivir Seguros" style="height:64px">`
    : `<div class="wordmark">${BRAND.name}</div>`;

  return `<!doctype html><html lang="es-CO"><head><meta charset="utf-8"><title>Informe ${esc(sector.company)} · ${GAME.name}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1f2a24;margin:0;padding:24px;background:#fff}
header{display:flex;justify-content:space-between;align-items:center;border-bottom:4px solid ${BRAND.green};padding-bottom:12px}
.wordmark{font-weight:700;font-size:22px;color:${BRAND.green}}
h1{font-size:22px;margin:16px 0 4px}h2{font-size:17px;color:${BRAND.green};margin-top:24px}
table{width:100%;border-collapse:collapse;font-size:12.5px}th,td{border:1px solid #cfd8d3;padding:6px;vertical-align:top;text-align:left}
th{background:#eef5f0}ul{margin:0;padding-left:16px}.lvl{color:#fff;border-radius:4px;padding:1px 6px;font-weight:600}
.tag{background:#fff3cd;border-radius:4px;padding:0 4px;font-size:11px}
.score{display:flex;gap:12px;flex-wrap:wrap}.score div{border:1px solid #cfd8d3;border-radius:8px;padding:8px 12px;min-width:110px}
.big{font-size:32px;font-weight:800;color:${passed ? BRAND.green : '#b26a00'}}
.disc{margin-top:24px;padding:12px;border:2px solid ${BRAND.green};border-radius:8px;font-size:13px;background:#f3faf5}
footer{margin-top:16px;font-size:11px;color:#555}
.noprint{margin:12px 0}@media print{.noprint{display:none}body{padding:0}}
</style></head><body>
<div class="noprint"><button onclick="window.print()">Imprimir / Guardar como PDF</button></div>
<header>${logoHtml}<div style="text-align:right"><b>${GAME.name}</b><br><small>Informe de evaluación educativa</small><br><small>${esc(date)}</small></div></header>
<h1>${esc(sector.company)}</h1>
<div>Sector económico: <b>${esc(sector.economicSector)}</b> · Misión: <b>${esc(sector.missionName)}</b> · Explorador: <b>${esc(profile?.name || 'Explorador de Riesgos')}</b></div>
<h2>Puntaje y desempeño</h2>
<div class="score">
 <div><div class="big">${m.score}/100</div>${passed ? 'Aprobado' : 'Por mejorar'}</div><p>Se requieren 80/100, prevención ≥ 20/25 y protección ≥ 12/15. Con decisiones pendientes el máximo es 79.</p>${(b.pendientes??[]).map(x=>'<p>'+esc(x)+'</p>').join('')}
 <div>Identificación<br><b>${b.identificacion}/25</b></div><div>Valoración<br><b>${b.valoracion}/20</b></div>
 <div>Prevención<br><b>${b.prevencion}/25</b></div><div>Protección<br><b>${b.proteccion}/15</b></div>
 <div>Informe y decisiones<br><b>${b.informe}/15</b></div><div>Correcciones<br><b>-${b.penalizacion}</b></div>
</div>
<h2>Riesgos encontrados y prioridades</h2>
<p><small>Ordenados por nivel de riesgo educativo de referencia (probabilidad × consecuencia). Prioridades sugeridas: ${expPrio.map((id) => esc(sector.spots.find((s) => s.id === id)!.title)).join('; ')}.</small></p>
<table><thead><tr><th>Hallazgo</th><th>Prioridad</th><th>Controles preventivos recomendados</th><th>Seguros que podrían ser relevantes</th><th>Tu desempeño</th></tr></thead><tbody>${findingsHtml}</tbody></table>
<h2>Tipos de seguros que podrían ser relevantes</h2>
<ul>${[...insSet].map((id) => { const c = INSURANCE_BY_ID[id]; return c ? `<li><b>${esc(c.name)}</b>${c.mandatory ? ' <i>(obligatorio en los casos que define la ley)</i>' : ''}: ${esc(c.risks)} <small>Posibles exclusiones: ${esc(c.exclusions)}</small></li>` : ''; }).join('')}</ul>
<p><small>${esc(INSURANCE_BY_ID.multirriesgo.warning)}</small></p>
<h2>Recomendaciones educativas</h2>
<ul>${sector.learning.map((l) => `<li>${esc(l)}</li>`).join('')}<li>Priorizar los controles según la jerarquía: eliminación, sustitución, controles de ingeniería, controles administrativos y elementos de protección personal.</li><li>Un seguro no sustituye la obligación de prevenir: solo puede ayudar con parte de las consecuencias económicas del riesgo residual.</li></ul>
<h2>Referencias normativas (para consulta y verificación de vigencia)</h2>
<ul>${sector.regulations.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
<div class="disc"><b>${esc(DISCLAIMER)}</b><br>${esc(INTERMEDIARY_NOTE)} Empresa, personas y situaciones son ficticias.</div>
<footer>${BRAND.name} · ${BRAND.motto} · Generado por ${GAME.name}</footer>
</body></html>`;
}

export function downloadHtml(filename: string, html: string) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function openPrintable(html: string) {
  const w = window.open('', '_blank');
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  return true;
}
