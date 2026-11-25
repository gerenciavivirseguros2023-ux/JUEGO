// Línea 1 del metro elevado (simulación): estaciones a lo largo del viaducto x = -90.
export interface MetroStation { id: string; name: string; z: number; near: string }
export const METRO_STATIONS: MetroStation[] = [
  { id: 'guayacan', name: 'Guayacán Plaza', z: -112, near: 'Centro Comercial Guayacán Plaza' },
  { id: 'vivir', name: 'Distrito Vivir', z: -60, near: 'Hotel, mina y Centro Vivir Seguros' },
  { id: 'colegio', name: 'Colegio Nuevo Horizonte', z: 60, near: 'Colegio, transporte y clínica' },
];
export const STATION_BY_ID = Object.fromEntries(METRO_STATIONS.map((s) => [s.id, s])) as Record<string, MetroStation>;
export const TOWER_X = -101;
/** Punto de la acera frente a la puerta de la torre de acceso. */
export const stationStreetSpawn = (id: string) => ({ x: TOWER_X, z: STATION_BY_ID[id].z + 4.8, yaw: 0 });
export const MALL_DOOR = { x: -36, z: -100.6 };
