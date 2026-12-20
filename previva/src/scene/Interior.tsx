import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { SchoolSafety } from './SchoolSafety';
import { StaticBatch } from './batch';
import { Box, Label, GEO } from './kit';
import { Prop, propCollider } from './props';
import { Lights, Marker, Npc, useInteractable, ClickGround, RouteMarker } from './common';
import { IndoorEnvironment, OutdoorEnvironment } from './environment';
import { pbr, maps, type Surface } from './textures';
import { Plant, PendantLamp, WallArt, Rug, MAT } from './furniture';
import { useFrame } from '@react-three/fiber';
import { buildLayout, toWorld, segToBox, routeTo, type InteriorLayout } from '../game/layout';
import { setColliders, world } from '../game/world';
import { useGame } from '../game/store';
import { META_BY_ID, doorPosition, doorSide } from '../game/content/sectors';
import type { SectorDef, SpotDef, NpcDef } from '../game/types';
import { sfx } from '../game/audio';

export default function Interior({ sector }: { sector: SectorDef }) {
  const layout = useMemo(() => buildLayout(sector), [sector]);
  const wallGroup = useRef<THREE.Group>(null!);
  const yard = sector.kind === 'yard';

  useEffect(() => {
    const cols = layout.walls.map((w) => segToBox(w, 0.3));
    for (const r of layout.rooms) for (const p of r.def.props ?? []) { const c = propCollider(p, r.cx, r.cz); if (c) cols.push(c); }
    for (const s of sector.spots) {
      const [sx, sz] = toWorld(layout, s.room, s.x, s.z);
      for (const p of s.props) { const c = propCollider(p, sx, sz); if (c) cols.push(c); }
    }
    setColliders(cols);
    world.bounds = { x0: -layout.W / 2 - 1, x1: layout.W / 2, z0: -layout.D / 2, z1: layout.D / 2 };
    world.occluders = wallGroup.current ? [...wallGroup.current.children] : [];
    return () => { setColliders([]); world.occluders = []; };
  }, [layout, sector]);

  return (
    <StaticBatch>
      {yard ? <OutdoorEnvironment /> : <IndoorEnvironment intensity={0.8} background="#1a201d" />}
      <Lights indoor={!yard} size={Math.max(layout.W, layout.D) + 10} />
      <RoomLights layout={layout} yard={yard} />
      <Floors layout={layout} sector={sector} />
      <group ref={wallGroup}>
        {layout.walls.map((w, i) => {
          const len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1);
          const horiz = w.z1 === w.z2;
          return (
            <mesh key={i} geometry={GEO.box} material={yard ? pbr('concrete', [len / 3, 0.5], { tint: '#b3a898' }) : pbr('plaster', [len / 3, 1], { tint: sector.wallColor })} castShadow receiveShadow
              position={[(w.x1 + w.x2) / 2, layout.wallHeight / 2, (w.z1 + w.z2) / 2]}
              scale={horiz ? [len + 0.25, layout.wallHeight, 0.25] : [0.25, layout.wallHeight, len + 0.25]} />
          );
        })}
      </group>
      {/* zócalo del color de acento */}
      {!yard && layout.walls.map((w, i) => {
        const len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1);
        const horiz = w.z1 === w.z2;
        return <mesh key={'b' + i} geometry={GEO.box} material={MAT.std(sector.accent, 0.5)} position={[(w.x1 + w.x2) / 2, 0.12, (w.z1 + w.z2) / 2]} scale={horiz ? [len + 0.27, 0.24, 0.28] : [0.28, 0.24, len + 0.27]} />;
      })}
      {layout.rooms.map((r) => (
        <group key={r.id}>
          <group position={[r.cx, 0, r.cz]}>{(r.def.props ?? []).map((p, i) => <Prop key={i} def={p} />)}</group>
          <Label text={r.name} p={[r.door[0], yard ? 2.6 : 2.5, r.door[1] + (r.def.side === 'north' ? 0.2 : -0.2)]} r={[0, r.def.side === 'north' ? 0 : Math.PI, 0]} w={Math.min(r.def.width - 1, 4.2)} h={0.5} bg={sector.accent} fg="#ffffff" />
          {yard && <Label text={r.name} p={[r.door[0], 2.6, r.door[1] + (r.def.side === 'north' ? 0.18 : -0.18)]} r={[0, r.def.side === 'north' ? Math.PI : 0, 0]} w={Math.min(r.def.width - 1, 4.2)} h={0.5} bg={sector.accent} fg="#ffffff" />}
        </group>
      ))}
      {!yard && <DoorFrames layout={layout} sector={sector} />}
      <Decor layout={layout} sector={sector} />
      {yard && <YardSurroundings layout={layout} sector={sector} />}
      {sector.id === "colegio" && <SchoolSafety layout={layout} sector={sector}/>}
      {sector.spots.map((s) => <Spot key={s.id} sector={sector} spot={s} layout={layout} />)}
      {sector.npcs.map((n) => <SectorNpc key={n.id} sector={sector} npc={n} layout={layout} />)}
      <ExitDoor sector={sector} layout={layout} />
      <ClickGround w={layout.W} d={layout.D} onPick={(x, z) => (world.route = routeTo(layout, [world.player.x, world.player.z], [x, z], yard))} />
      <RouteMarker />
    </StaticBatch>
  );
}

function surfaceFor(roomId: string, kind: 'building' | 'yard'): Surface {
  const id = roomId.toLowerCase();
  if (kind === 'yard') {
    if (/via|patio|acceso|perimetro/.test(id)) return 'gravel';
    if (/frente|ventil|estructura/.test(id)) return 'dirt';
    if (/manten|taller|maquinaria|electrica|coordin|oficina|despacho|epp/.test(id)) return 'concrete';
    return 'dirt';
  }
  if (/recep|lobby|tienda|caja|hospitaliz|rector/.test(id)) return 'marble';
  if (/restaur|aula|oficina|gerencia|direcc|administ/.test(id)) return 'wood';
  if (/cocina|lavand|laborat|urgenc/.test(id)) return 'tilesKitchen';
  if (/habitac/.test(id)) return 'carpet';
  if (/piscina/.test(id)) return 'stoneDeck';
  if (/patio/.test(id)) return 'pavers';
  if (/salida|portería/.test(id)) return 'concrete';
  return 'concrete';
}

function Floors({ layout, sector }: { layout: InteriorLayout; sector: SectorDef }) {
  const yard = sector.kind === 'yard';
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow material={yard ? pbr('grass', [30, 30]) : pbr('concrete', [layout.W / 4, layout.D / 4])}>
        <planeGeometry args={[layout.W + (yard ? 120 : 2), layout.D + (yard ? 120 : 2)]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} receiveShadow material={yard ? pbr('asphalt', [layout.W / 6, sector.corridor / 6]) : pbr('porcelain', [layout.W / 1.2, sector.corridor / 1.2])}>
        <planeGeometry args={[layout.W, sector.corridor]} />
      </mesh>
      {layout.rooms.map((r) => {
        const w = r.x1 - r.x0 - 0.1, d = r.z1 - r.z0 - 0.1;
        const surf = surfaceFor(r.id, sector.kind);
        const scale = surf === 'marble' || surf === 'porcelain' ? 1.2 : surf === 'wood' || surf === 'woodDark' ? 3 : surf === 'tilesKitchen' ? 1.5 : 4;
        return (
          <mesh key={r.id} rotation={[-Math.PI / 2, 0, 0]} position={[r.cx, 0.002, r.cz]} receiveShadow material={pbr(surf, [w / scale, d / scale])}>
            <planeGeometry args={[w, d]} />
          </mesh>
        );
      })}
    </>
  );
}

/** Una luz cálida por sala (limitada según la calidad gráfica) y lámparas colgantes. */
function RoomLights({ layout, yard }: { layout: InteriorLayout; yard: boolean }) {
  const quality = useGame((s) => s.settings.quality);
  if (yard) return null;
  const max = quality === 'baja' ? 0 : quality === 'media' ? 5 : 10;
  const rooms = layout.rooms.slice().sort((a, b) => (b.x1 - b.x0) - (a.x1 - a.x0)).slice(0, max);
  return (
    <>
      {rooms.map((r) => <pointLight key={r.id} position={[r.cx, 2.3, r.cz]} intensity={6} distance={Math.max(8, r.x1 - r.x0)} decay={1.6} color="#ffe9cc" />)}
      {layout.rooms.filter(r=>r.id!=="salida"&&r.id!=="rectoria"&&r.id!=="patio").map((r) => <PendantLamp key={r.id} p={[r.cx, layout.wallHeight + 0.2, r.cz]} len={0.75} />)}
    </>
  );
}

/** Marcos de puerta de madera en cada vano hacia el pasillo. */
function DoorFrames({ layout }: { layout: InteriorLayout; sector: SectorDef }) {
  return (
    <>
      {layout.rooms.map((r) => {
        const w = r.def.id === 'piscina' ? 4 : 2;
        return (
          <group key={r.id} position={[r.door[0], 0, r.door[1]]}>
            {[-1, 1].map((sx) => <mesh key={sx} geometry={GEO.box} material={MAT.woodDark()} position={[sx * (w / 2 + 0.04), 1.1, 0]} scale={[0.1, 2.2, 0.34]} castShadow />)}
            <mesh geometry={GEO.box} material={MAT.woodDark()} position={[0, 2.25, 0]} scale={[w + 0.2, 0.12, 0.34]} castShadow />
          </group>
        );
      })}
    </>
  );
}

/** Decoración automática: plantas, cuadros y tapetes según el tipo de sala. */
function Decor({ layout, sector }: { layout: InteriorLayout; sector: SectorDef }) {
  const yard = sector.kind === 'yard';
  const items = useMemo(() => {
    const out: { kind: 'plant' | 'art' | 'rug'; x: number; z: number; rot?: number; seed: number }[] = [];
    layout.rooms.forEach((r, i) => {
      if (yard) return;
      const busy = (x: number, z: number) => sector.spots.some((s) => { const [sx, sz] = toWorld(layout, s.room, s.x, s.z); return Math.hypot(sx - x, sz - z) < 2; });
      const corners: [number, number][] = [[r.x0 + 0.6, r.z0 + 0.6], [r.x1 - 0.6, r.z0 + 0.6], [r.x0 + 0.6, r.z1 - 0.6], [r.x1 - 0.6, r.z1 - 0.6]];
      corners.filter(([x, z]) => !busy(x, z) && Math.abs(x - r.door[0]) > 1.6).slice(0, 1).forEach(([x, z]) => out.push({ kind: 'plant', x, z, seed: i }));
      const backZ = r.def.side === 'north' ? r.z0 + 0.16 : r.z1 - 0.16;
      if (/recep|restaur|habitac|gerencia|direcc|hospitaliz|aula|oficina|tienda/.test(r.id) && !busy(r.cx + 2, backZ)) out.push({ kind: 'art', x: r.cx + 2.2, z: backZ, rot: r.def.side === 'north' ? 0 : Math.PI, seed: i + 3 });
      if (/recep|habitac|gerencia|direcc/.test(r.id)) out.push({ kind: 'rug', x: r.cx, z: r.cz, seed: i });
    });
    return out;
  }, [layout, sector, yard]);
  return (
    <>
      {items.map((it, i) => it.kind === 'plant' ? <Plant key={i} p={[it.x, 0, it.z]} size={1.1} /> : it.kind === 'art' ? <WallArt key={i} p={[it.x, 1.6, it.z]} rot={it.rot} seed={it.seed} /> : <Rug key={i} p={[it.x, 0, it.z]} w={3} d={2} color={['#7a6a5a', '#5d6d73', '#8a5a44'][it.seed % 3]} />)}
      <PoolWater layout={layout} sector={sector} />
    </>
  );
}

/** Agua de piscina con ondas animadas (mapa normal en desplazamiento). */
function PoolWater({ layout, sector }: { layout: InteriorLayout; sector: SectorDef }) {
  const room = layout.rooms.find((r) => r.id === 'piscina');
  const pool = room?.def.props?.find((p) => p.type === 'pool');
  const mat = useMemo(() => {
    const n = maps('plaster').normal.clone(); n.needsUpdate = true; n.repeat.set(3, 1.5);
    const m = new THREE.MeshStandardMaterial({ color: '#2a9fd0', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.78, normalMap: n, envMapIntensity: 1.8 });
    m.normalScale.set(2.5, 2.5);
    return m;
  }, []);
  useFrame((_, dt) => { if (mat.normalMap) { mat.normalMap.offset.x += dt * 0.03; mat.normalMap.offset.y += dt * 0.02; } });
  if (!room || !pool || sector.id !== 'hotel') return null;
  return (
    <group position={[room.cx + pool.x, 0, room.cz + pool.z]}>
      <mesh geometry={GEO.box} material={pbr('tilesPool', [8, 3])} position={[0, 0.05, 0]} scale={[11.2, 0.04, 4.4]} />
      <mesh geometry={GEO.box} material={mat} position={[0, 0.13, 0]} scale={[11, 0.02, 4.2]} />
      <mesh geometry={GEO.box} material={pbr('stoneDeck', [6, 0.3], { tint: '#f2ece0' })} position={[0, 0.1, 2.3]} scale={[12, 0.2, 0.4]} castShadow />
      <mesh geometry={GEO.box} material={pbr('stoneDeck', [6, 0.3], { tint: '#f2ece0' })} position={[0, 0.1, -2.3]} scale={[12, 0.2, 0.4]} castShadow />
    </group>
  );
}

/** Entorno de instalaciones a cielo abierto: terreno irregular, taludes rocosos, polvo y postes de luz. */
function YardSurroundings({ layout, sector }: { layout: InteriorLayout; sector: SectorDef }) {
  const mine = sector.id === 'mina';
  const terrain = useMemo(() => {
    const g = new THREE.PlaneGeometry(layout.W + 120, layout.D + 120, 80, 60);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const dx = Math.max(0, Math.abs(x) - layout.W / 2 - 2), dz = Math.max(0, Math.abs(y) - layout.D / 2 - 2);
      const d = Math.hypot(dx, dz);
      const h = d > 0 ? Math.min(1, d / 25) * (mine ? 14 : 4) * (0.6 + 0.4 * Math.sin(x * 0.15) * Math.cos(y * 0.12)) + Math.sin(x * 0.5 + y * 0.3) * 0.3 * Math.min(1, d / 5) : 0;
      p.setZ(i, h);
    }
    g.computeVertexNormals();
    return g;
  }, [layout, mine]);
  const rocks = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const p = g.getAttribute('position'); const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + Math.sin(v.x * 4.7) * Math.cos(v.z * 5.3) * 0.18 + Math.sin(v.y * 7) * 0.08); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    return g;
  }, []);
  const rockList = useMemo(() => Array.from({ length: mine ? 26 : 10 }, (_, i) => {
    const a = (i / (mine ? 26 : 10)) * Math.PI * 2;
    return { x: Math.cos(a) * (layout.W / 2 + 4 + (i % 3) * 2), z: Math.sin(a) * (layout.D / 2 + 4 + (i % 2) * 2), s: 1.2 + (i % 4) * 0.7, r: i };
  }), [layout, mine]);
  const poles = useMemo(() => layout.rooms.map((r) => [r.x0 + 0.5, r.def.side === 'north' ? r.z0 + 0.5 : r.z1 - 0.5] as [number, number]), [layout]);
  return (
    <>
      <mesh geometry={terrain} material={mine ? pbr('rock', [20, 16], { tint: '#a48d74' }) : pbr('grass', [25, 20])} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow />
      {rockList.map((r) => <mesh key={r.r} geometry={rocks} material={pbr('rock', [1, 1], { tint: mine ? '#8f7a64' : '#9a9a92' })} position={[r.x, r.s * 0.4, r.z]} scale={[r.s * 1.3, r.s, r.s]} rotation={[0, r.r, 0]} castShadow receiveShadow />)}
      {poles.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh geometry={GEO.cyl} material={MAT.std('#6d6f72', 0.5, 0.6)} position={[0, 3, 0]} scale={[0.12, 6, 0.12]} castShadow />
          <mesh geometry={GEO.box} material={MAT.emissive('#fff4d6', 1.6)} position={[0.3, 5.9, 0]} scale={[0.6, 0.15, 0.3]} />
        </group>
      ))}
      {mine && <Dust w={layout.W} d={layout.D} />}
    </>
  );
}

/** Partículas de polvo discretas suspendidas en el aire. */
function Dust({ w, d }: { w: number; d: number }) {
  const ref = useRef<THREE.Points>(null!);
  const geo = useMemo(() => {
    const n = 500, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * w; pos[i * 3 + 1] = Math.random() * 6; pos[i * 3 + 2] = (Math.random() - 0.5) * d; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return g;
  }, [w, d]);
  useFrame((_, dt) => {
    const p = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i) + dt * 0.4; if (x > w / 2) x = -w / 2; p.setX(i, x); p.setY(i, p.getY(i) + Math.sin(x + i) * dt * 0.05); }
    p.needsUpdate = true;
  });
  return <points ref={ref} geometry={geo}><pointsMaterial size={0.035} color="#d9c7a7" transparent opacity={0.3} depthWrite={false} /></points>;
}

function missionReady(sector: SectorDef) {
  const m = useGame.getState().missions[sector.id];
  return m?.status === 'briefed';
}

function Spot({ sector, spot, layout }: { sector: SectorDef; spot: SpotDef; layout: InteriorLayout }) {
  const [x, z] = useMemo(() => toWorld(layout, spot.room, spot.x, spot.z), [layout, spot]);
  const finding = useGame((s) => s.missions[sector.id]?.findings[spot.id]);
  const status = useGame((s) => s.missions[sector.id]?.status);
  const openSpot = useGame((s) => s.openSpot);
  const say = useGame((s) => s.say);
  const manager = sector.npcs.find((n) => n.manager)!;
  useInteractable({
    id: 'spot-' + spot.id, x, z, r: 2.3,
    label: finding ? 'Revisar hallazgo registrado' : 'Inspeccionar esta zona',
    kind: 'spot', mapColor: finding ? '#2e7d32' : '#fdd835',
    action: () => {
      if (!missionReady(sector)) {
        say({ speaker: 'VIVA', role: 'Tu guía de prevención', lines: [status === 'completed' ? `Ya completaste esta misión. Habla con ${manager.name} si deseas repetirla.` : `Antes de inspeccionar, habla con ${manager.name} (${manager.role}). Etapa 1: Explorar.`] });
        return;
      }
      world.inspectTarget = { x, z };
      openSpot(sector.id, spot.id);
    },
  }, [x, z, !!finding, status]);
  return (
    <>
      <group position={[x, 0, z]}>{spot.props.map((p, i) => <Prop key={i} def={p} />)}</group>
      {status === 'briefed' && <Marker x={x} z={z} y={2.4} symbol={finding ? '✓' : '?'} color={finding ? '#2e7d32' : '#f9a825'} range={8} />}
    </>
  );
}

function SectorNpc({ sector, npc, layout }: { sector: SectorDef; npc: NpcDef; layout: InteriorLayout }) {
  const [x, z] = useMemo(() => toWorld(layout, npc.room, npc.x, npc.z), [layout, npc]);
  const status = useGame((s) => s.missions[sector.id]?.status);
  const say = useGame((s) => s.say);
  const onTalk = useMemo(() => () => {
    if (!npc.manager) { say({ speaker: npc.name, role: npc.role, lines: npc.lines }); return; }
    managerTalk(sector);
  }, [npc, sector, say]);
  const marker = npc.manager ? (status === 'briefed' ? { symbol: '★', color: '#008330' } : status === 'completed' ? { symbol: '✓', color: '#2e7d32' } : { symbol: '!', color: '#f9a825' }) : null;
  return <Npc id={'npc-' + npc.id} x={x} z={z} name={npc.name} role={npc.role} shirt={npc.shirt} helmet={npc.helmet} marker={marker} onTalk={onTalk} face={npc.room && layout.rooms.find((r) => r.id === npc.room)?.def.side === 'north' ? 0 : Math.PI} />;
}

export function managerTalk(sector: SectorDef) {
  const st = useGame.getState();
  const manager = sector.npcs.find((n) => n.manager)!;
  const m = st.missions[sector.id];
  if (!m || m.status === 'available') {
    st.say({ speaker: manager.name, role: manager.role, lines: sector.intro, onDone: () => useGame.getState().briefMission(sector.id) });
    return;
  }
  if (m.status === 'completed') {
    st.say({
      speaker: manager.name, role: manager.role,
      lines: [`Tu último puntaje fue ${m.score}/100 (mejor: ${m.bestScore}). ¿Qué deseas hacer?`],
      choices: [
        { text: 'Ver el informe', action: () => { useGame.setState({ dialog: null, reportSector: sector.id, panel: 'report' }); } },
        { text: 'Repetir la misión', action: () => { useGame.setState({ dialog: null }); useGame.getState().resetMission(sector.id); managerTalk(sector); } },
        { text: 'Cerrar', action: () => useGame.setState({ dialog: null }) },
      ],
    });
    return;
  }
  const hazardsFound = sector.spots.filter((s) => s.hazard && m.findings[s.id]).length;
  const inspected = Object.keys(m.findings).length;
  if (hazardsFound < sector.minRequired) {
    const left = sector.spots.length - inspected;
    st.say({ speaker: manager.name, role: manager.role, lines: [
      `Llevas ${inspected} de ${sector.spots.length} zonas inspeccionadas (${hazardsFound} peligros registrados). Necesito al menos ${sector.minRequired} situaciones de riesgo identificadas para el informe.`,
      left > 0 ? `Quedan ${left} zonas marcadas con "?". Usa el mapa (M) o el detector de tu maletín (I) si necesitas ayuda.` : 'Revisa tus hallazgos: alguna situación que marcaste como "sin peligro" podría serlo. Puedes corregirla desde la zona.',
    ] });
    return;
  }
  st.say({ speaker: manager.name, role: manager.role, lines: ['¡Completaste la inspección! Ahora consolidemos el informe: Etapa 6 — Informar.'], onDone: () => { useGame.setState({ debriefId: sector.id }); useGame.getState().openPanel('debrief'); } });
}

function ExitDoor({ sector, layout }: { sector: SectorDef; layout: InteriorLayout }) {
  const goScene = useGame((s) => s.goScene);
  const [ex, ez] = layout.exit;
  useInteractable({
    id: 'exit-' + sector.id, x: ex + 0.8, z: ez, r: 2.2, label: 'Salir a la ciudad', kind: 'exit', mapColor: '#90caf9',
    action: () => {
      sfx('door');
      const meta = META_BY_ID[sector.id];
      const [dx, dz] = doorPosition(meta);
      const side = doorSide(meta);
      void goScene('city', { x: dx, z: dz + side * 2.5, yaw: side > 0 ? 0 : Math.PI }).then(()=>{
        if(sector.id==='colegio' && useGame.getState().scene==='city'){
          useGame.getState().toast('Punto de encuentro en el patio. Acércate al aviso verde para practicar el conteo.', 'info');
        }
      });
    },
  }, [ex, ez]);
  return (
    <group position={[ex - 0.4, 0, ez]}>
      <Box p={[0, 1.2, 0]} s={[0.15, 2.4, 2.6]} c="#2e7d32" />
      <Label text="SALIDA" p={[0.1, 2.65, 0]} r={[0, Math.PI / 2, 0]} w={1.4} h={0.35} bg="#2e7d32" fg="#ffffff" />
      <Marker x={ex + 0.8} z={ez} y={2.6} symbol="⇦" color="#1565c0" range={6} />
    </group>
  );
}
