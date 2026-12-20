// Capa de integración con LMS desacoplada de la lógica del juego.
// - En MODO WEB (Firebase Hosting) se usa NullAdapter: el progreso queda solo en el navegador.
// - Si el juego se ejecuta DENTRO de un paquete SCORM 1.2, el
//   Scorm12Adapter encuentra la API del LMS (window.API en un marco padre) y reporta la nota.
// IMPORTANTE: abrir la URL pública desde Moodle como enlace NO registra calificaciones.
import { SECTOR_META } from '../content/sectors';
import type { SectorId } from '../types';

export interface LmsAdapter {
  readonly name: string;
  bestScore?(sector: SectorId): number;
  init(): boolean;
  reportMission(sector: SectorId, score: number, passed: boolean): void;
  finish(): void;
}

class NullAdapter implements LmsAdapter {
  readonly name = 'web';
  init() { return true; }
  reportMission() {}
  finish() {}
}

interface Scorm12Api {
  LMSInitialize(a: string): string;
  LMSFinish(a: string): string;
  LMSSetValue(k: string, v: string): string;
  LMSGetValue(k: string): string;
  LMSCommit(a: string): string;
}

export function findScorm12Api(win: Window | null): Scorm12Api | null {
  let w: any = win;
  for (let i = 0; w && i < 10; i++) {
    try {
      if (w.API) return w.API as Scorm12Api;
      if (w.parent === w) break;
      w = w.parent;
    } catch {
      break; // marco de otro origen
    }
  }
  try {
    if (win && (win as any).opener) return findScorm12Api((win as any).opener);
  } catch { /* ignorar */ }
  return null;
}

export class Scorm12Adapter implements LmsAdapter {
  readonly name = 'scorm12';
  private best: Record<string, number> = {};
  bestScore(sector: SectorId) { return this.best[sector] ?? 0; }
  constructor(private api: Scorm12Api) {}
  init() {
    if (this.api.LMSInitialize('') !== 'true') return false;
    try {
      const data=JSON.parse(this.api.LMSGetValue('cmi.suspend_data')||'{}');
      if(data.version===4) for(const {id} of SECTOR_META){
        const n=data.best?.[id];
        if(Number.isInteger(n)&&n>=0&&n<=100)this.best[id]=n;
      }
    }catch { /* datos de una versión anterior */ }
    return true;
  }
  reportMission(sector: SectorId, score: number, passed: boolean) {
    if(!SECTOR_META.some(m=>m.id===sector))return;
    if(!passed)score=Math.min(score,79);
    this.best[sector] = Math.max(this.best[sector] ?? 0, score);
    const vals = SECTOR_META.map(m=>this.best[m.id]??0);
    const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    this.api.LMSSetValue('cmi.core.score.min', '0');
    this.api.LMSSetValue('cmi.core.score.max', '100');
    this.api.LMSSetValue('cmi.core.score.raw', String(avg));
    this.api.LMSSetValue('cmi.core.lesson_status', vals.every(v=>v>=80) ? 'passed' : 'incomplete');
    this.api.LMSSetValue('cmi.suspend_data', JSON.stringify({version:4,best:this.best}));
    this.api.LMSSetValue('cmi.core.exit', vals.every(v=>v>=80) ? '' : 'suspend');
    this.api.LMSCommit('');
  }
  finish() { this.api.LMSFinish(''); }
}

function detect(): LmsAdapter {
  if (typeof window === 'undefined') return new NullAdapter();
  const api = findScorm12Api(window);
  if (api) {
    const a = new Scorm12Adapter(api);
    if (a.init()) {
      window.addEventListener('beforeunload', () => a.finish());
      return a;
    }
  }
  return new NullAdapter();
}

export const lms: LmsAdapter = detect();
