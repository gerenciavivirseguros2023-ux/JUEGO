// Modo sin 3D: alternativa cuando WebGL no está disponible y opción accesible (lectores de pantalla,
// teclado). Reutiliza exactamente la misma lógica de misiones, evaluación e informe.
import { FeriaLink } from './FeriaPanel';
import { CampusLink } from './Academia';
import { useGame, isUnlocked } from '../game/store';
import { SECTOR_META } from '../game/content/sectors';
import { BrandLogo } from './common';
import { managerTalk } from '../scene/Interior';

export function TextMode() {
  const { sector, missions, settings, goScene, openSpot, setScreen, openPanel, loading } = useGame();
  const m = sector ? missions[sector.id] : undefined;
  return (
    <div className="textmode">
      <header className="tm-head">
        <BrandLogo height={34} />
        <h1>PREVIVA · Modo sin 3D</h1>
        <div className="row">
          <button className="btn" onClick={() => openPanel('insurance')}>Biblioteca de seguros</button>
          <button className="btn" onClick={() => openPanel('risks')}>Biblioteca de riesgos</button>
          <button className="btn" onClick={() => openPanel('performance')}>Desempeño</button>
          <button className="btn" onClick={() => setScreen('menu')}>Menú</button>
        </div>
      </header>
      <main className="tm-main">
        <nav aria-label="Sectores" className="tm-sectors">
          <h2>Empresas</h2>
          {SECTOR_META.map((s) => {
            const un = isUnlocked({ missions, settings }, s.id);
            return (
              <button key={s.id} className={'btn ' + (sector?.id === s.id ? 'primary' : '')} disabled={!un || loading.active} onClick={() => void goScene(s.id)}>
                {s.name} — {s.missionName} {un ? (missions[s.id]?.status === 'completed' ? `${(missions[s.id]!.score??0)>=80?'✓':'↻'} ${missions[s.id]!.score}` : '') : '🔒'}
              </button>
            );
          })}
        </nav>
        <section className="tm-content"><FeriaLink/><CampusLink />
          {loading.active && <p role="status">{loading.label}</p>}
          {!sector && !loading.active && <p>Selecciona una empresa desbloqueada para iniciar su misión.</p>}
          {sector && !loading.active && (
            <>
              <h2>{sector.company}</h2>
              <p className="muted">{sector.economicSector}</p>
              <button className="btn primary" onClick={() => managerTalk(sector)}>
                Hablar con {sector.npcs.find((n) => n.manager)!.name} ({sector.npcs.find((n) => n.manager)!.role})
              </button>
              {sector.npcs.filter((n) => !n.manager).map((n) => (
                <button key={n.id} className="btn" onClick={() => useGame.getState().say({ speaker: n.name, role: n.role, lines: n.lines })}>Hablar con {n.name}</button>
              ))}
              {m?.status === 'briefed' && (
                <div className="tm-rooms">
                  {sector.rooms.map((r) => {
                    const spots = sector.spots.filter((s) => s.room === r.id);
                    if (!spots.length) return null;
                    return (
                      <div key={r.id} className="tm-room">
                        <h3>{r.name}</h3>
                        {spots.map((s, i) => (
                          <button key={s.id} className="btn" onClick={() => openSpot(sector.id, s.id)}>
                            {m.findings[s.id] ? '✓ Revisar' : 'Inspeccionar'} zona {i + 1}: {describe(s.props.map((p) => p.type)) || (sector.id==='colegio' ? ({e7:'Extintor detrás de unas cajas',e8:'Alarma con aviso de avería',e9:'Botiquín con faltantes'} as Record<string,string>)[s.id] : 'Entorno')}
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}

const NAMES: Record<string, string> = {
  puddle: 'líquido en el piso', mop: 'trapeador', electricPanel: 'tablero eléctrico', pipeLeak: 'tubería', stove: 'estufa', fryer: 'freidora', emptyMount: 'soporte de extintor',
  exitDoor: 'puerta de salida', boxes: 'cajas', brokenTile: 'baldosa', dryer: 'secadora', lint: 'pelusa', luggage: 'maletas', computer: 'computador', stickyNote: 'nota adhesiva',
  serverRack: 'servidor', powerStrip: 'multitomas', board: 'tablero informativo', fileBoxes: 'archivo', extinguisher: 'extintor', sign: 'señal', evacMap: 'plano de evacuación',
  smokeDetector: 'detector de humo', tunnel: 'bocamina', looseRocks: 'rocas', crusher: 'trituradora', dust: 'polvo', compressor: 'compresor', noiseWaves: 'ruido', conveyor: 'banda transportadora',
  pitEdge: 'borde de excavación', cableRun: 'cable', haulTruck: 'volqueta', footpath: 'paso peatonal', ventFan: 'ventilador', fuelDrums: 'tambores de combustible', grinderSparks: 'trabajo con chispas',
  waterPool: 'agua acumulada', pump: 'bomba', excavator: 'excavadora', oilStain: 'mancha de aceite', radio: 'radio', desk: 'escritorio', sludgePond: 'poza', creek: 'quebrada', ppeRack: 'estación de EPP',
  scaffold: 'andamio', workerNoHarness: 'trabajador en altura', fallingDebris: 'escombros', pedestrian: 'peatón', cementBags: 'bultos', trench: 'excavación', swing: 'columpio', chemicals: 'reactivos',
  bus: 'bus', truck: 'camión', bareTire: 'llanta', pallet: 'estiba', forklift: 'montacargas', press: 'troqueladora', heater: 'calentador', boiler: 'caldera', shelfTall: 'estantería',
  hospitalBed: 'cama', sharpsBin: 'guardián', medEquip: 'equipo biomédico', handGel: 'gel de manos', cashRegister: 'caja registradora', cashPile: 'dinero', backDoor: 'puerta trasera',
  motorbike: 'motocicleta', shelfGoods: 'góndola',
};
function describe(types: string[]) {
  return [...new Set(types.map((t) => NAMES[t] ?? t))].join(', ');
}
