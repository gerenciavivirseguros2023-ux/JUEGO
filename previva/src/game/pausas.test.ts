import { describe, expect, it } from 'vitest'
import { ALL_CITIES } from './content/capitals'
import { centros, ejercicios, insignia, premio, ronda } from './pausas'

describe('Centro de pausas activas', () => {
  it('ubica un centro en cada capital', () => {
    for(const {id} of ALL_CITIES){
      const scene = id==='bogota'?'city':id==='barranquilla'?'barranquilla':'capital'
      expect(centros[scene].every(Number.isFinite)).toBe(true)
    }
  })
  it('ofrece tres movimientos en un minuto y cinco rondas en cinco minutos', () => {
    expect(ejercicios).toHaveLength(3)
    expect(ronda).toBe(60)
    expect(5*ronda).toBe(300)
  })
  it('conserva las demás insignias y otorga el premio solo una vez', () => {
    const first=premio(['Guía Posipedia'],120)
    expect(first).toEqual({badges:['Guía Posipedia',insignia],xp:180})
    expect(premio(first.badges,first.xp)).toEqual(first)
  })
})
