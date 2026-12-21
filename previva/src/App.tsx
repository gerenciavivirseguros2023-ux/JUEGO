import { Suspense, lazy, useEffect, useMemo } from 'react';
import { useGame, getMissionDef } from './game/store';
import { input, interactNearest, world, fpsMeter } from './game/world';
import { setSoundEnabled, setAmbient } from './game/audio';
import { MainMenu, CharacterCreator } from './ui/Menus';
import { HUD, TouchControls } from './ui/HUD';
import { DialogBox, Toasts, LoadingScreen } from './ui/common';
import { HazardPanel } from './ui/HazardPanel';
import { DebriefPanel, ReportPanel } from './ui/ReportPanels';
import { MapPanel } from './ui/MapPanel';
import {
  InsuranceLibrary, RiskLibrary, TrainingPanel, MissionsPanel, PerformancePanel, HistoryPanel, InventoryPanel,
  SettingsPanel, HelpPanel, PausePanel,
} from './ui/Panels';
import { TextMode } from './ui/TextMode';
import { LoginScreen } from './ui/Login';
import { CAPITAL_BY_ID } from './game/content/capitals';
import { ViajePanel, BaqRutaPanel, ArlCasoPanel } from './ui/BaqUI';
import { FeriaPanel } from './ui/FeriaPanel';
import { Academia } from './ui/Academia';
import { PausaPanel } from './ui/PausaPanel';
import { PosipediaPanel } from './ui/PosipediaUI';
import { useAuth, initAuth } from './game/auth';
import { exitCar } from './scene/PlayerCar';
import { AccHeridosPanel, AccLlamarPanel, AccSoatPanel, AccAvisoPanel, SiniestroVialPanel, ClaimSimPanel, SismoPanel, AgenciaPanel, ProteccionPanel } from './ui/ClaimsUI';
import { DriveHUD, InfractionBanner, DriveTouch, DocsPanel, SegurosPanel, RetenPanel, DriveReportPanel, InsurersPanel, MetroDestPanel, MetroRideHUD } from './ui/DrivingUI';
import { MissionBanner, ObjectiveSubtitle, HelpBox, useContextHelp } from './ui/MissionUI';
import { PRACTICE_SPOTS } from './game/content/practice';
import { INSURANCE_BY_ID } from './game/content/insurance';

// Los controles de diagnóstico solo se necesitan en las pruebas locales.
if (['localhost','127.0.0.1','[::1]'].includes(location.hostname) || location.protocol === 'file:')
(window as unknown as { __PREVIVA__: unknown }).__PREVIVA__ = { useGame, useAuth, world, input, fpsMeter, ins: INSURANCE_BY_ID, getMissionDef, capitals: CAPITAL_BY_ID };

const GameCanvas = lazy(() => import('./scene/GameCanvas'));

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}

function useKeyboard() {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const st = useGame.getState();
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if(st.screen==='menu'&&k==='escape'&&(st.panel==='feria'||st.panel==='academia'||st.panel==='pausas')) st.openPanel(null);
      if (st.screen !== 'game' && st.screen !== 'textmode') return;
      if (k === 'escape') {
        if (st.dialog) st.closeDialog();
        else if (st.panel) st.openPanel(st.panel === 'settings' || st.panel === 'help' ? 'pause' : null);
        else if (st.screen === 'game') st.openPanel('pause');
        return;
      }
      if (st.dialog) {
        if ((k === 'e' || k === 'enter' || k === ' ') && (!st.dialog.choices || st.dialog.idx < st.dialog.lines.length - 1)) { e.preventDefault(); st.advanceDialog(); }
        return;
      }
      if (st.panel) return;
      if (st.screen !== 'game') return;
      if (world.drive.inCar) {
        const d = world.drive;
        if (k === 'b') { d.belt = !d.belt; st.toast(d.belt ? 'Cinturón abrochado ✔' : 'Cinturón desabrochado', d.belt ? 'ok' : 'warn'); if (d.belt && st.drive.lesson === 'active' && st.drive.step === 'cinturon') st.setLessonStep('luces'); return; }
        if (k === 'l') { d.lights = !d.lights; st.toast(d.lights ? 'Luces encendidas' : 'Luces apagadas', 'info'); if (d.lights && st.drive.lesson === 'active' && st.drive.step === 'luces') st.setLessonStep('semaforo'); return; }
        if (k === 'z') { d.signal = d.signal === 'left' ? 'none' : 'left'; return; }
        if (k === 'c') { d.signal = d.signal === 'right' ? 'none' : 'right'; return; }
        if (k === 'f' || k === 'e') { exitCar(); return; }
      } else if (k === 'f') { interactNearest(); return; }
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (k === 'e') { interactNearest(); return; }
      if (k === 'm') { st.openPanel('map'); return; }
      if (k === 'i') { st.openPanel('inventory'); return; }
      if (k === 'j') { window.dispatchEvent(new Event('previva:objetivo')); return; }
      input.keys.add(k === 'shift' ? 'shift' : k);
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      input.keys.delete(k);
      if (k === 'shift') input.keys.delete('shift');
    };
    const blur = () => input.keys.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
  }, []);
}

function ActivePanel({webgl}:{webgl:boolean}) {
  const panel = useGame((s) => s.panel);
  const spotId = useGame((s) => s.spotId);
  const spotSector = useGame((s) => s.spotSector);
  const close = () => useGame.getState().openPanel(null);
  useEffect(() => { if (panel) input.keys.clear(); }, [panel]);
  switch (panel) {
    case 'hazard': {
      if (spotSector === 'practice') {
        const spot = PRACTICE_SPOTS.find((s) => s.id === spotId);
        return spot ? <HazardPanel key={spot.id} spot={spot} sectorKey="practice" distractors={['autos', 'hogar', 'ciber', 'trc']} onClose={close} /> : null;
      }
      const def = spotSector ? getMissionDef(spotSector) : undefined;
      const spot = def?.spots.find((s) => s.id === spotId);
      return spot && def ? <HazardPanel key={spot.id} spot={spot} sectorKey={def.id} distractors={def.insuranceDistractors} onClose={close} /> : null;
    }
    case 'debrief': return <DebriefPanel />;
    case 'report': return <ReportPanel />;
    case 'map': return <MapPanel />;
    case 'insurance': return <InsuranceLibrary />;
    case 'risks': return <RiskLibrary />;
    case 'training': return <TrainingPanel />;
    case 'missions': return <MissionsPanel />;
    case 'performance': return <PerformancePanel />;
    case 'history': return <HistoryPanel />;
    case 'inventory': return <InventoryPanel />;
    case 'settings': return <SettingsPanel />;
    case 'help': return <HelpPanel />;
    case 'pause': return <PausePanel />;
    case 'docs': return <DocsPanel />;
    case 'seguros': return <SegurosPanel />;
    case 'insurers': return <InsurersPanel />;
    case 'metroDest': return <MetroDestPanel />;
    case 'accHeridos': return <AccHeridosPanel />;
    case 'accLlamar': return <AccLlamarPanel />;
    case 'accSoat': return <AccSoatPanel />;
    case 'accAviso': return <AccAvisoPanel />;
    case 'siniestroVial': return <SiniestroVialPanel />;
    case 'claimSim': return <ClaimSimPanel />;
    case 'sismo': return <SismoPanel />;
    case 'agencia': return <AgenciaPanel />;
    case 'proteccion': return <ProteccionPanel />;
    case 'viaje': return <ViajePanel />;
    case 'baqRuta': return <BaqRutaPanel />;
    case 'arlCaso': return <ArlCasoPanel />;
    case 'feria': return <FeriaPanel webgl={webgl}/>;
    case 'academia': return <Academia webgl={webgl}/>;
    case 'pausas': return <PausaPanel />;
    case 'posipedia': return <PosipediaPanel />;
    case 'reten': return <RetenPanel />;
    case 'driveReport': return <DriveReportPanel />;
    default: return null;
  }
}

export default function App() {
  const screen = useGame((s) => s.screen);
  const authStatus = useAuth((s) => s.status);
  useEffect(() => {
    void initAuth().then(() => {
      const hour = new URLSearchParams(location.search).get('hora');
      if (hour === 'noche' || hour === 'dia') useGame.getState().updateSettings({night:hour === 'noche'});
    });
  }, []);
  const settings = useGame((s) => s.settings);
  const menuModal = useGame(s => s.panel === 'feria' || s.panel === 'academia' || s.panel === 'pausas');
  const webgl = useMemo(hasWebGL, []);
  const touch = useMemo(() => typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window), []);
  useKeyboard();
  useContextHelp();
  useEffect(() => setSoundEnabled(settings.sound), [settings.sound]);
  const scene = useGame((s) => s.scene);
  useEffect(() => {
    const on = settings.sound && (settings.ambientSound ?? true) && screen === 'game';
    setAmbient(on ? (scene === 'city' ? 'city' : scene === 'mina' || scene === 'construccion' ? 'mine' : 'indoor') : null);
  }, [scene, screen, settings.sound, settings.ambientSound]);
  useEffect(() => {
    document.documentElement.classList.toggle('large-text', settings.largeText);
    document.documentElement.classList.toggle('reduced-motion', settings.reducedMotion);
  }, [settings.largeText, settings.reducedMotion]);

  if (authStatus === 'checking' || authStatus === 'signedOut') return <div className="app"><LoginScreen /></div>;

  return (
    <div className="app">
      {screen === 'menu' && <><MainMenu webgl={webgl} />{menuModal && <ActivePanel webgl={webgl}/>}</>}
      {screen === 'create' && <CharacterCreator />}
      {screen === 'game' && webgl && (
        <>
          <Suspense fallback={<div className="loading"><div className="loading-card"><h3>Cargando motor 3D…</h3></div></div>}>
            <GameCanvas />
          </Suspense>
          <HUD />
          <MissionBanner />
          <ObjectiveSubtitle />
          <HelpBox />
          <DriveHUD />
          <InfractionBanner />
          <MetroRideHUD />
          {touch && <TouchControls />}
          {touch && <DriveTouch />}
        </>
      )}
      {screen === 'textmode' && <TextMode />}
      {(screen === 'game' || screen === 'textmode') && (
        <>
          <ActivePanel webgl={webgl}/>
          <DialogBox />
          <LoadingScreen />
        </>
      )}
      <Toasts />
    </div>
  );
}
