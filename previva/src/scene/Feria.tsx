import { useMemo } from 'react';
import { CylinderGeometry, TorusGeometry, BufferGeometry, Float32BufferAttribute, DoubleSide } from 'three';
import { Ball, Box, Cyl, Label } from './kit';
import { MAT, rbox } from './furniture';
import { Human } from './Human';
import { StaticBatch } from './batch';
import { Marker, useInteractable } from './common';
import { useGame } from '../game/store';
import { feria, marketLocation, nameOfCity, type Culture } from '../game/content/feria';

const pi = Math.PI,
  cream = '#fff1ca',
  dark = '#492417',
  leaf = '#427541',
  gold = '#e9952f';
const ring = new TorusGeometry(0.46, 0.015, 8, 48);
const bowl = new CylinderGeometry(0.46, 0.285, 0.25, 40);
const platter = new CylinderGeometry(0.51, 0.44, 0.065, 48);
const indexes = (n: number) => Array.from({ length: n }, (_, i) => i);
const spice = ['#cc4931', '#f6ca5c', '#6c9d47', '#f7e4ad'];
function Rim({ y, color, scale = 1 }: { y: number; color: string; scale?: number }) {
  return (
    <mesh
      geometry={ring}
      rotation={[pi / 2, 0, 0]}
      scale={scale}
      position={[0, y, 0]}
      material={MAT.std(color, 0.31)}
    />
  );
}

export function Dish({ data: d }: { data: Culture }) {
  const soup = ['sopa', 'arroz', 'helado', 'pure'].includes(d.dish);
  const liquid =
    d.city === 'sanandres' || d.city === 'monteria' || d.city === 'medellin'
      ? cream
      : d.city === 'mitu'
        ? '#c65a29'
        : d.city === 'tunja'
          ? '#b67a41'
          : '#eabb58';
  return (
    <group>
      <mesh
        geometry={platter}
        position={[0, 0.035, 0]}
        material={MAT.std('#faf4e3', 0.28)}
        castShadow
        receiveShadow
      />
      <Rim y={0.067} color={d.color} scale={1.055} />
      <Rim y={0.068} color={d.accent} scale={0.96} />
      <group position={[0, 0.078, 0]}>
        {soup && (
          <>
            <mesh geometry={bowl} position={[0, 0.125, 0]} material={MAT.std('#a44723', 0.42)} castShadow />
            <Rim y={0.25} color={dark} />
            <Rim y={0.15} scale={0.86} color="#ecac54" />
            <Cyl p={[0, 0.25, 0]} s={[0.862, 0.016, 0.862]} c={liquid} />
            {d.dish === 'helado'
              ? ['#e98187', '#fff0cc', '#f7bb42'].map((c, i) => (
                  <Ball
                    key={c}
                    c={c}
                    p={[0.16 * Math.sin(i * 2.1), 0.34, 0.16 * Math.cos(i * 2.1)]}
                    s={[0.36, 0.32, 0.36]}
                  />
                ))
              : indexes(46).map((i) => {
                  const a = i * 2.4,
                    r = 0.051 * Math.sqrt(i);
                  return (
                    <Box
                      key={i}
                      p={[Math.cos(a) * r, 0.267 + (i % 4) * 0.006, Math.sin(a) * r]}
                      r={[0.2, a, 0.14]}
                      s={i % 4 === 0 ? [0.112, 0.068, 0.083] : [0.048, 0.033, 0.027]}
                      c={
                        d.city === 'medellin'
                          ? '#f4d59c'
                          : d.dish === 'arroz' || d.dish === 'pure'
                            ? i % 3
                              ? cream
                              : '#e0a842'
                            : spice[i % 4]
                      }
                    />
                  );
                })}
            {d.city === 'bogota' && (
              <group position={[0.1, 0.32, 0]} rotation={[0, 0, 1.19]}>
                {indexes(5).map((i) => (
                  <Cyl key={i} p={[0, i * 0.037, 0]} s={[0.185, 0.034, 0.185]} c="#ffca36" />
                ))}
              </group>
            )}
          </>
        )}
        {d.dish === 'bebida' && (
          <>
            <Cyl p={[0, 0.27, 0]} s={[0.47, 0.54, 0.47]} c={d.city === 'cali' ? '#bd6320' : '#ad693e'} />
            <Rim y={0.55} scale={0.52} color={cream} />
            <Rim y={0.035} scale={0.52} color="#784920" />
            <Cyl p={[0.12, 0.56, 0]} s={[0.033, 0.43, 0.033]} r={[0, 0, -0.32]} c={dark} />
            {indexes(18).map((i) => (
              <Ball
                key={i}
                p={[Math.sin(i * 2.4) * 0.039 * Math.sqrt(i), 0.55, Math.cos(i * 2.4) * 0.039 * Math.sqrt(i)]}
                s={[0.08, 0.045, 0.065]}
                c={d.city === 'cali' ? (i % 3 ? '#ffbd39' : '#ffecad') : cream}
              />
            ))}
          </>
        )}
        {!soup && d.dish !== 'bebida' && (
          <>
            <Ball p={[0, 0.008, 0]} s={[0.89, 0.023, 0.61]} c={leaf} r={[0, 0.43, 0]} />
            {d.dish === 'hormigas' &&
              indexes(17).map((i) => (
                <group
                  key={i}
                  position={[
                    Math.sin(i * 2.4) * 0.084 * Math.sqrt(i),
                    0.063,
                    Math.cos(i * 2.4) * 0.084 * Math.sqrt(i),
                  ]}
                  rotation={[0, i * 1.83, 0]}
                >
                  <Ball s={[0.127, 0.095, 0.098]} c="#512815" />
                  <Ball p={[0.084, 0, 0]} s={[0.069, 0.066, 0.065]} c="#271611" />
                  {[-1, 0, 1].map((j) => (
                    <Box
                      key={j}
                      p={[0.055 + j * 0.023, -0.02, 0]}
                      r={[0, j * 0.7, 0]}
                      s={[0.009, 0.01, 0.156]}
                      c="#472012"
                    />
                  ))}
                </group>
              ))}
            {d.dish === 'mojojoy' &&
              [-1, 0, 1].map((k) => (
                <group key={k} position={[0, 0.095, k * 0.165]} rotation={[0, k * 0.16, 0]}>
                  {indexes(9).map((i) => (
                    <Ball
                      key={i}
                      p={[(i - 4) * 0.06, 0.03 * Math.sin(i * 0.39), 0.04 * Math.cos(i * 0.52)]}
                      s={[0.11, 0.141, 0.134]}
                      c={i === 0 ? dark : i % 2 ? '#ce7633' : '#eda44c'}
                    />
                  ))}
                </group>
              ))}
            {d.dish === 'butifarra' &&
              indexes(7).map((i) => (
                <Ball
                  key={i}
                  p={[0.25 * Math.sin(i * 1.03), i === 6 ? 0.224 : 0.116, 0.23 * Math.cos(i * 1.03)]}
                  s={[0.218, 0.212, 0.232]}
                  c={i % 2 ? '#784337' : '#97523c'}
                />
              ))}
            {d.dish === 'fruta' &&
              indexes(9).map((i) => (
                <Ball
                  key={i}
                  p={[Math.sin(i) * 0.245, i > 5 ? 0.225 : 0.13, Math.cos(i) * 0.237]}
                  s={[0.215, 0.269, 0.208]}
                  c={i % 2 ? '#bc4023' : '#eba12e'}
                />
              ))}
            {d.dish === 'achira' &&
              indexes(7).map((i) => (
                <mesh
                  key={i}
                  geometry={ring}
                  position={[0.24 * Math.sin(i), i === 6 ? 0.124 : 0.055, 0.24 * Math.cos(i)]}
                  rotation={[1.4, i * 0.18, 0]}
                  scale={[0.22, 0.21, 1.9]}
                  material={MAT.std('#df993f')}
                />
              ))}
            {d.dish === 'empanadas' &&
              [-1, 0, 1].map((i) => (
                <group key={i} position={[0, 0.06, i * 0.192]} rotation={[0, i * 0.19, 0]}>
                  <mesh rotation={[pi / 2, 0, 0]} material={MAT.std(gold)}>
                    <cylinderGeometry args={[0.224, 0.224, 0.13, 24, 1, false, -pi / 2, pi]} />
                  </mesh>
                  {indexes(12).map((j) => (
                    <Ball
                      key={j}
                      s={[0.07, 0.052, 0.145]}
                      p={[0.212 * Math.cos((j * pi) / 11), 0.208 * Math.sin((j * pi) / 11), 0]}
                      c="#f5ab44"
                    />
                  ))}
                </group>
              ))}
            {d.dish === 'bollo' &&
              [-1, 1].map((k) => (
                <group key={k} position={[0, 0.128, k * 0.14]} rotation={[0, k * 0.1, 0]}>
                  <mesh geometry={rbox(0.68, 0.205, 0.24, 0.068)} material={MAT.std('#657534')} />
                  {[-0.17, 0, 0.17].map((x) => (
                    <Box key={x} s={[0.017, 0.21, 0.248]} p={[x, 0, 0]} c={cream} />
                  ))}
                </group>
              ))}
            {d.dish === 'pescado' && (
              <>
                <Ball p={[-0.032, 0.119, 0]} s={[0.69, 0.2, 0.285]} c="#b7753b" />
                <mesh position={[0.32, 0.108, 0]} rotation={[0, 0, pi / 2]} material={MAT.std('#794420')}>
                  <coneGeometry args={[0.138, 0.216, 4]} />
                </mesh>
                <Ball p={[-0.277, 0.187, 0.032]} s={[0.046, 0.05, 0.052]} c={dark} />
                {indexes(4).map((i) => (
                  <Box
                    key={i}
                    p={[-0.14 + i * 0.085, 0.207, 0]}
                    r={[0, -0.3, 0]}
                    s={[0.021, 0.015, 0.155]}
                    c={dark}
                  />
                ))}
                {[-1, 1].map((i) => (
                  <Ball key={i} p={[0, 0.072, i * 0.246]} s={[0.421, 0.097, 0.156]} c="#f5d098" />
                ))}
              </>
            )}
            {['arepa', 'patacon', 'queso', 'carne'].includes(d.dish) && (
              <>
                {indexes(d.dish === 'carne' ? 4 : 2).map((i) => (
                  <group key={i} position={[0, 0.06 + i * 0.068, 0]} rotation={[0, i * 0.32, 0]}>
                    {d.dish === 'carne' ? (
                      <mesh
                        geometry={rbox(0.59, 0.089, 0.34, 0.04)}
                        material={MAT.std(i % 2 ? '#79361e' : '#904822')}
                      />
                    ) : (
                      <Cyl
                        s={[0.71, 0.093, 0.71]}
                        c={d.dish === 'queso' ? cream : d.dish === 'arepa' ? '#edc471' : gold}
                      />
                    )}
                  </group>
                ))}
                {indexes(20).map((i) => (
                  <Ball
                    key={i}
                    p={[
                      Math.sin(i * 2.4) * 0.063 * Math.sqrt(i),
                      d.dish === 'carne' ? 0.315 : 0.172,
                      Math.cos(i * 2.4) * 0.043 * Math.sqrt(i),
                    ]}
                    s={[0.06, 0.016, 0.035]}
                    c={d.dish === 'queso' ? '#efddb2' : d.dish === 'patacon' ? spice[i % 4] : '#9e572b'}
                  />
                ))}
              </>
            )}
          </>
        )}
      </group>
    </group>
  );
}

// Pleats vary in depth from waistband to hem. The coloured bands follow the cloth.
function Fabric({
  top,
  bottom,
  y,
  h,
  color,
  pleats = 24,
}: {
  top: number;
  bottom: number;
  y: number;
  h: number;
  color: string;
  pleats?: number;
}) {
  const geometry = useMemo(() => {
    const g = new BufferGeometry(),
      v: number[] = [],
      faces: number[] = [];
    const n = pleats * 5;
    for (let k = 0; k <= 4; k++)
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * pi) / n,
          t = k / 4,
          r = top + (bottom - top) * t + Math.sin(pleats * a) * (0.003 + 0.014 * t);
        v.push(r * Math.sin(a), -t * h, r * Math.cos(a) * 0.87);
        if (k < 4) {
          const i = k * n + j,
            b = k * n + ((j + 1) % n);
          faces.push(i, i + n, b, b, i + n, b + n);
        }
      }
    g.setAttribute('position', new Float32BufferAttribute(v, 3));
    g.setIndex(faces);
    g.computeVertexNormals();
    return g;
  }, [top, bottom, h, pleats]);
  return (
    <mesh geometry={geometry} position={[0, y, 0]} castShadow>
      <meshStandardMaterial side={DoubleSide} roughness={0.84} color={color} />
    </mesh>
  );
}
export function Dress({ data: d }: { data: Culture }) {
  const man = ['ruana', 'cafetero', 'llanero'].includes(d.dress);
  const short = d.dress === 'salsa',
    long = d.dress === 'isla' || d.dress === 'manta';
  const radius = short ? 0.302 : long ? 0.395 : d.dress === 'artesana' ? 0.32 : 0.49;
  const hem = short ? 0.55 : long ? 0.1 : 0.24;
  const hat = d.dress === 'llanero' ? 'llanero' : man ? 'aguadeno' : undefined;
  return (
    <group>
      <Human
        faceDetail
        look={{
          body: man ? 'm' : 'f',
          outfit: 'casual',
          vest: false,
          hairStyle: man ? 'corto' : 'recogido',
          hat,
          shirt: short || d.dress === 'manta' ? d.color : cream,
          pants: man ? (hat === 'llanero' ? cream : '#2d3c4f') : short ? '#ad724e' : d.color,
        }}
      />
      {!man && (
        <>
          <Fabric top={0.184} bottom={radius} y={0.972} h={0.972 - hem} color={d.color} />
          {[0, 1, 2].map((i) => (
            <Fabric
              key={i}
              top={radius - 0.052 + i * 0.008}
              bottom={radius + 0.021}
              y={hem + 0.146 - i * 0.058}
              h={0.076}
              color={[cream, d.accent, d.color][i]}
            />
          ))}
          <Fabric top={0.164} bottom={0.201} y={1.036} h={0.088} color={d.accent} />
          <Fabric top={0.187} bottom={0.259} y={1.34} h={0.092} color={d.dress === 'manta' ? d.color : cream} />
          {d.dress === 'manta' && <Fabric top={0.217} bottom={0.31} y={1.308} h={0.8} color={d.color} />}
          {d.dress !== 'artesana' &&
            d.dress !== 'manta' &&
            indexes(12).map((i) => (
              <group key={i} rotation={[0, (i * pi) / 6, 0]}>
                <Ball
                  p={[
                    0,
                    hem + 0.209,
                    (radius - ((radius - 0.18) * 0.21) / (0.97 - hem)) *
                      (0.87 + 0.13 * Math.abs(Math.sin((i * pi) / 6))),
                  ]}
                  s={[0.056, 0.057, 0.035]}
                  c={i % 2 ? cream : d.accent}
                />
              </group>
            ))}
          {d.dress === 'frutera' ? (
            <group position={[0, 1.75, 0]}>
              <Cyl s={[0.49, 0.086, 0.49]} c="#b8af96" />
              {indexes(8).map((i) => (
                <Ball
                  key={i}
                  p={[Math.sin(i) * 0.16, i > 5 ? 0.175 : 0.087, Math.cos(i) * 0.15]}
                  s={[0.132, 0.131, 0.136]}
                  c={spice[i % 4]}
                />
              ))}
            </group>
          ) : (
            d.dress !== 'artesana' &&
            d.dress !== 'manta' &&
            indexes(5).map((i) => (
              <Ball
                key={i}
                s={[0.052, 0.05, 0.048]}
                p={[0.117 + 0.033 * Math.cos(i * 1.257), 1.595 + 0.033 * Math.sin(i * 1.257), 0.032]}
                c={i % 2 ? d.color : d.accent}
              />
            ))
          )}
        </>
      )}
      {man && <Fabric top={0.096} bottom={0.173} y={1.44} h={0.092} color={d.color} />}
      {d.dress === 'ruana' && (
        <>
          <Fabric top={0.144} bottom={0.403} y={1.42} h={0.68} color={d.color} pleats={12} />
          <Fabric top={0.37} bottom={0.411} y={0.835} h={0.058} color={d.accent} pleats={12} />
        </>
      )}
      {d.city === 'medellin' ? (
        <group position={[0, 1.28, -0.26]}>
          <Box s={[0.76, 0.87, 0.08]} c={leaf} />
          {indexes(56).map((i) => (
            <Ball
              key={i}
              p={[((i % 7) - 3) * 0.107, (Math.floor(i / 7) - 3.5) * 0.109, -0.065]}
              s={[0.131, 0.124, 0.128]}
              c={spice[Math.floor(Math.hypot((i % 7) - 3, Math.floor(i / 7) - 3.5)) % 4]}
            />
          ))}
        </group>
      ) : (
        ['artesana', 'cafetero'].includes(d.dress) && (
          <group position={[0, 0.891, 0.26]}>
            <Cyl s={[0.34, 0.24, 0.28]} c="#ac6c32" />
            {indexes(6).map((i) => (
              <Rim key={i} y={i * 0.04 - 0.094} color={i % 2 ? dark : cream} scale={0.346} />
            ))}
          </group>
        )
      )}
    </group>
  );
}

export function Market({ city }: { city: string }) {
  const d = feria[city],
    { x, y, z } = marketLocation(city);
  const name = nameOfCity(city);
  const cold = ['bogota', 'pasto', 'tunja', 'manizales'].includes(city);
  const tropical = ['mitu', 'leticia', 'inirida', 'sanjose', 'mocoa', 'florencia', 'puertocarreno'].includes(city);
  useInteractable(
    {
      id: 'feria',
      x,
      z: z + 1.65,
      r: 2.6,
      kind: 'station',
      mapColor: '#e64f17',
      label: 'Sabores de ' + name + ' · explorar',
      action: () => useGame.getState().openPanel('feria'),
    },
    [city],
  );
  return (
    <>
      <group position={[x, y, z]}>
        <StaticBatch>
          <Box p={[0, 0.057, 0]} s={[6, 0.1, 2.64]} c="#795333" />
          {indexes(17).map((i) => (
            <Box
              key={i}
              p={[(i - 8) * 0.348, 0.115, 0]}
              s={[0.338, 0.05, 2.58]}
              c={i % 2 ? '#a5744b' : '#946542'}
            />
          ))}
          <Box p={[0, 1.39, -1.06]} s={[5.8, 2.55, 0.09]} c={cold ? '#a05334' : tropical ? '#996636' : d.color} />
          {[-2.74, 0, 2.74].map((i) => (
            <Box key={i} p={[i, 1.53, -1]} s={[0.17, 2.94, 0.2]} c={dark} />
          ))}
          {[-2.76, 2.76].map((i) => (
            <group key={i} position={[i, 1.5, 0.98]}>
              <Box s={[0.135, 2.95, 0.135]} c={dark} />
              {[-1, 1].map((s) => (
                <Box key={s} p={[0, 0.66, s * 0.39]} r={[s * 0.74, 0, 0]} s={[0.1, 1.19, 0.09]} c={dark} />
              ))}
            </group>
          ))}
          {indexes(17).map((i) => (
            <group key={i} position={[(i - 8) * 0.37, 0, 0]}>
              <Box
                p={[0, 2.94, 0]}
                s={[0.37, 0.105, 3.17]}
                r={[0.215, 0, 0]}
                c={tropical ? (i % 2 ? '#856434' : '#b49252') : i % 2 ? cream : d.color}
              />
              <Box p={[0, 2.5, 1.54]} s={[0.37, 0.21, 0.07]} c={i % 2 ? cream : d.accent} />
              <Ball p={[0, 2.39, 1.54]} s={[0.37, 0.19, 0.07]} c={i % 2 ? cream : d.accent} />
            </group>
          ))}
          <Label
            text={name.toUpperCase() + '  /  FERIA LOCAL'}
            p={[0, 2.91, 1.59]}
            w={5.4}
            h={0.61}
            bg={d.color}
            fg="#fff6dc"
          />
          <Label text={d.food.toUpperCase()} p={[-0.74, 0.67, 1.1]} w={3.46} h={0.48} bg="#203633" fg={cream} />
          <Box p={[-0.74, 0.59, 0.53]} s={[3.64, 0.92, 1]} c={d.color} />
          <Box p={[-0.74, 1.08, 0.53]} s={[3.78, 0.105, 1.15]} c={cream} />
          <group position={[-0.65, 1.14, 0.54]} scale={0.91}>
            <Dish data={d} />
          </group>
          {[-1.92, 0.48].map((u, k) => (
            <group key={u} position={[u, 1.14, 0.52]}>
              <Box p={[0, 0.07, 0]} s={[0.91, 0.14, 0.78]} c="#975328" />
              {indexes(16).map((i) => (
                <Ball
                  key={i}
                  p={[((i % 4) - 1.5) * 0.2, 0.2 + Math.sin(i) * 0.036, (Math.floor(i / 4) - 1.5) * 0.176]}
                  s={[0.193, 0.204, 0.178]}
                  c={(i + k) % 3 === 0 ? leaf : spice[k]}
                />
              ))}
            </group>
          ))}
          {indexes(9).map((i) => (
            <group key={i} position={[(i - 4) * 0.57, 2.42 + 0.04 * Math.abs(i - 4), 0.51]}>
              <Cyl p={[0, 0.18, 0]} s={[0.013, 0.36, 0.013]} c={dark} />
              <Ball s={[0.105, 0.141, 0.105]} c={cream} m={MAT.emissive(i % 2 ? '#ffd77a' : '#ffeed2', 1.65)} />
            </group>
          ))}
          {indexes(11).map((i) => (
            <Box
              key={i}
              p={[1.79, 1.41, -0.951 + i * 0.001]}
              s={[1.49 - i * 0.117, 1.91 - i * 0.151, 0.008]}
              c={i % 2 ? d.accent : d.color}
              r={[0, 0, i * 0.09]}
            />
          ))}
          <Label
            text={d.sound.split(' · ')[0]}
            p={[-1.36, 1.91, -0.89]}
            w={2.35}
            h={0.5}
            bg={d.color}
            fg={cream}
          />
        </StaticBatch>
        <group position={[1.84, 0.16, 0.53]} rotation={[0, -0.26, 0]}>
          <Dress data={d} />
        </group>
      </group>
      <Marker x={x} z={z + 1.32} y={3.72} range={26} symbol="♪" color="#bc4b24" />
    </>
  );
}
