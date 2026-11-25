import type { ControlLevel, ControlOption, InsuranceLink } from '../types';

export const c = (id: string, text: string, level: ControlLevel, good: boolean, feedback?: string): ControlOption => ({
  id,
  text,
  level,
  good,
  feedback,
});

export const ins = (id: string, why: string): InsuranceLink => ({ id, why });

/** Control inadecuado añadido a todos los peligros: el seguro NO sustituye la prevención. */
export const INSURANCE_INSTEAD: ControlOption = {
  id: '_seguro_en_vez',
  text: 'Comprar un seguro y no corregir la condición',
  level: 'inadecuado',
  good: false,
  feedback: 'Un seguro puede ayudar con consecuencias económicas, pero nunca reemplaza la obligación de prevenir ni protege la vida de las personas.',
};

/** Normas generales que aplican a todos los sectores (referencia educativa). */
export const COMMON_REGS = [
  'Decreto 1072 de 2015 (Decreto Único Reglamentario del Sector Trabajo), Libro 2, Parte 2, Título 4, Capítulo 6: Sistema de Gestión de la Seguridad y Salud en el Trabajo (SG-SST).',
  'Resolución 0312 de 2019 del Ministerio del Trabajo: Estándares Mínimos del SG-SST.',
  'Ley 1562 de 2012: Sistema General de Riesgos Laborales (definiciones de accidente de trabajo y enfermedad laboral).',
  'Ley 1523 de 2012 y Decreto 2157 de 2017: gestión del riesgo de desastres y planes de gestión del riesgo de entidades públicas y privadas.',
];
