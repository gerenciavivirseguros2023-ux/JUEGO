// Siniestro vial en la vía pública: choque entre un carro particular y un motociclista domiciliario.
// Procedimiento y liquidación educativos; valores ilustrativos. Validar con el área jurídica.
import type { LossItem, PolicyStatus } from '../claims';

export type AccidentStep = 'llegar' | 'asegurar' | 'heridos' | 'llamar' | 'ambulancia' | 'agente' | 'aviso' | 'liquidacion' | 'fin';
export const ACCIDENT_ORDER: AccidentStep[] = ['llegar', 'asegurar', 'heridos', 'llamar', 'ambulancia', 'agente', 'aviso', 'liquidacion', 'fin'];

/** Ubicación de la escena: calzada norte de la avenida z = -30, junto al andén. */
export const ACCIDENT = { car: [8, -34.5] as [number, number], moto: [11.6, -34.3] as [number, number], victim: [12.8, -33.6] as [number, number], driver: [6.5, -36.4] as [number, number] };

export const STEP_INFO: Record<AccidentStep, { title: string; text: string; insurance?: string }> = {
  llegar: { title: 'Accidente en la vía', text: 'Un carro particular chocó con un motociclista domiciliario. Acércate y habla con el conductor.' },
  asegurar: { title: '1. Asegurar la escena', text: 'Antes de ayudar, evita un segundo accidente: luces de parqueo encendidas y triángulos o conos detrás del vehículo. Interactúa con el baúl del carro.' },
  heridos: { title: '2. Verificar si hay heridos', text: 'Revisa al motociclista sin moverlo. Si alguien está herido, ya no es un choque simple: los vehículos NO se mueven.' },
  llamar: { title: '3. Pedir ayuda', text: 'Llama a la línea de emergencias 123 e informa: dirección, número de heridos y su estado.' },
  ambulancia: { title: '4. Atención de la víctima', text: 'Llega la ambulancia. Habla con el paramédico.', insurance: 'AQUÍ EMPIEZA A ACTUAR EL SEGURO: el SOAT del vehículo involucrado paga la atención médica de la víctima desde el primer momento, sin importar quién tuvo la culpa.' },
  agente: { title: '5. Autoridad de tránsito', text: 'Llega el agente de tránsito: como hay un herido, levanta el informe del accidente (IPAT), revisa documentos y hace la prueba de alcoholemia.' },
  aviso: { title: '6. Aviso a la aseguradora', text: 'El conductor debe avisar a su aseguradora o a su asesor lo antes posible, con fotos, datos del tercero y el informe del agente.', insurance: 'El seguro de autos (voluntario) empieza a actuar con el aviso del siniestro: asistencia, grúa, responsabilidad civil frente al motociclista y daños del carro, según la póliza.' },
  liquidacion: { title: '7. Reclamación y liquidación', text: 'Compara qué pasa si los seguros estaban al día, vencidos o si no existían.' },
  fin: { title: 'Siniestro atendido', text: '¡Bien hecho!' },
};

export interface AccidentOptions { soat: PolicyStatus; autos: PolicyStatus; alcohol: boolean }

/** Pérdidas del siniestro con el estado de las pólizas del vehículo. */
export function accidentLosses(o: AccidentOptions): { item: LossItem; status: PolicyStatus }[] {
  const adres = 'La ADRES atiende a la víctima y luego cobra la totalidad al propietario del vehículo (cobro coactivo)';
  const drunk = o.alcohol ? 'conducir bajo el efecto del alcohol (exclusión habitual en el seguro de autos)' : undefined;
  return [
    { status: o.soat, item: { id: 'soat-medico', label: 'Atención médica, quirúrgica y hospitalaria del motociclista', line: 'soat', who: 'Víctima (motociclista)', amount: 18_500_000, uninsuredPayer: adres } },
    { status: o.soat, item: { id: 'soat-transporte', label: 'Transporte de la víctima en ambulancia', line: 'soat', who: 'Víctima (motociclista)', amount: 650_000, uninsuredPayer: adres } },
    { status: 'vigente', item: { id: 'arl', label: 'Incapacidad del motociclista (estaba trabajando como domiciliario)', line: 'arl', who: 'Víctima (trabajador)', amount: 2_900_000, note: 'Responde la ARL del trabajador si está afiliado; si no, el trabajador queda sin ingresos.' } },
    { status: o.autos, item: { id: 'rc-moto', label: 'Daños a la moto del tercero (responsabilidad civil)', line: 'autos', who: 'Tercero (dueño de la moto)', amount: 4_800_000, deductible: { pct: 0.1, min: 900_000 }, exclusion: drunk, uninsuredPayer: 'El conductor responsable, de su bolsillo (o por demanda civil)' } },
    { status: o.autos, item: { id: 'rc-perjuicios', label: 'Perjuicios a la víctima: ingresos dejados de recibir y daño moral', line: 'autos', who: 'Víctima (motociclista)', amount: 14_000_000, deductible: { pct: 0, min: 0 }, exclusion: drunk, uninsuredPayer: 'El conductor responsable, de su bolsillo (o por demanda civil)' } },
    { status: o.autos, item: { id: 'danos-carro', label: 'Reparación del carro del conductor (pérdida parcial por daños)', line: 'autos', who: 'Conductor asegurado', amount: 9_200_000, deductible: { pct: 0.1, min: 1_500_000 }, exclusion: drunk, uninsuredPayer: 'El conductor, de su bolsillo' } },
    { status: o.autos, item: { id: 'grua', label: 'Grúa y traslado del vehículo', line: 'autos', who: 'Conductor asegurado', amount: 450_000, exclusion: drunk, uninsuredPayer: 'El conductor, de su bolsillo' } },
  ];
}

/** Consecuencias legales y administrativas (no son seguros). */
export function accidentConsequences(o: AccidentOptions): string[] {
  const out: string[] = [];
  if (o.soat !== 'vigente') out.push(`${o.soat === 'vencida' ? 'SOAT vencido = conducir sin SOAT' : 'Conducir sin SOAT'}: multa e inmovilización del vehículo. La víctima igual es atendida (por la ADRES), pero el propietario debe devolver todo lo pagado.`);
  if (o.autos !== 'vigente') out.push(`${o.autos === 'vencida' ? 'Con el seguro de autos vencido' : 'Sin seguro de autos'}, el conductor responde con su propio patrimonio por los daños y perjuicios causados: puede terminar en un proceso civil o en una conciliación.`);
  if (o.alcohol) out.push('Conducir bajo el efecto del alcohol: sanciones según el grado (Ley 1696 de 2013), suspensión o cancelación de la licencia, y el seguro de autos puede no responder por la exclusión. Además, si hay lesiones, la situación penal se agrava.');
  if (o.soat === 'vigente' && o.autos === 'vigente' && !o.alcohol) out.push('Con los seguros al día y conduciendo sobrio, las aseguradoras atienden a la víctima, al tercero y al vehículo. El conductor solo asume los deducibles.');
  out.push('Recuerda: el seguro no evita el accidente. Respetar la velocidad, la distancia y la prelación es lo que realmente protege.');
  return out;
}
