// Compatibilidad: el antiguo avatar geométrico se reemplazó por el personaje humano procedural.
import { forwardRef } from 'react';
import { Human, type HumanHandle, type HumanLook } from './Human';
import type { Appearance } from '../game/types';

export type AvatarHandle = HumanHandle;

export const DEFAULT_LOOK: Appearance = {
  skin: '#c68e6a', hair: '#3b2a1f', hairStyle: 'corto', shirt: '#ffffff', pants: '#2f3b4c', vest: true, body: 'm', outfit: 'explorador',
};

export const Avatar = forwardRef<AvatarHandle, { look?: Partial<Appearance>; helmet?: boolean; badge?: boolean; seed?: number; idleSway?: boolean }>(
  function Avatar({ look, helmet, badge, seed }, ref) {
    const L: HumanLook = { ...DEFAULT_LOOK, ...look, helmet, badge };
    return <Human faceDetail ref={ref} look={L} seed={seed} />;
  },
);
