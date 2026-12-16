// Taller para madres comunitarias: cómo inscribirse en el curso virtual de 50 horas del SG-SST en Posipedia.
// Basado en el material del taller de Vivir Seguros ("Mapa de inscripción al curso" y "Paso a paso curso de 50 horas").
// La práctica es una SIMULACIÓN: no es la página oficial, no recoge datos reales y usa los datos ficticios de una ficha.

export const POSIPEDIA_LINKS = {
  comunidades: 'https://posipedia.com.co/comunidades/',
  oferta: 'https://posipedia.com.co/n-oferta-educativa-virtual/',
  inscripcion: 'https://inscripcionvirtual.posipedia.com.co/index.php/inscripcion/new',
};

/** Etapas del taller con su tiempo sugerido (guía para la facilitadora). */
export const TALLER_ETAPAS = [
  { id: 'apertura', titulo: 'Apertura', min: 1 },
  { id: 'buscar', titulo: 'Búsqueda en parejas', min: 2 },
  { id: 'votar', titulo: 'Votación: ¿20 o 50 horas?', min: 1 },
  { id: 'memoria', titulo: 'Reto de memoria', min: 1 },
  { id: 'formulario', titulo: 'Formulario en cuatro pasos', min: 4 },
  { id: 'detective', titulo: 'Detectives en parejas', min: 2 },
  { id: 'confirmar', titulo: 'Envía y confirma', min: 2 },
  { id: 'cierre', titulo: 'Cierre', min: 1 },
] as const;

/** Datos ficticios para practicar (nunca los datos reales de una persona). */
export const FICHA = {
  nombre: 'MARLENY ROJAS DÍAZ',
  tipoDoc: 'Cédula de ciudadanía',
  numeroDoc: '1234567890',
  nacimiento: '1980-05-14',
  genero: 'Femenino',
  correo: 'marleny.rojas@example.com',
  telefono: '3000000000',
  cargo: 'Madre comunitaria',
  escolaridad: 'Bachiller',
  licencia: 'No',
  razonSocial: 'Asociación de Hogares Comunitarios Los Girasoles',
  nit: '900123456',
  direccion: 'Calle 10 # 5-20',
};

/** Orden correcto de las secciones del formulario (reto de memoria). */
export const SECCIONES = [
  { letra: 'C', nombre: 'Acción educativa' },
  { letra: 'D', nombre: 'Información personal' },
  { letra: 'A', nombre: 'Información de contacto' },
  { letra: 'B', nombre: 'Información de la empresa' },
];

export const DEPARTAMENTOS = [
  'Amazonas', 'Antioquia', 'Arauca', 'Atlántico', 'Bogotá D.C.', 'Bolívar', 'Boyacá', 'Caldas', 'Caquetá', 'Casanare', 'Cauca', 'Cesar',
  'Chocó', 'Córdoba', 'Cundinamarca', 'Guainía', 'Guaviare', 'Huila', 'La Guajira', 'Magdalena', 'Meta', 'Nariño', 'Norte de Santander',
  'Putumayo', 'Quindío', 'Risaralda', 'San Andrés, Providencia y Santa Catalina', 'Santander', 'Sucre', 'Tolima', 'Valle del Cauca', 'Vaupés', 'Vichada',
];

export const CIERRE_OPCIONES = [
  { texto: 'El mensaje «Registro Exitoso» en la pantalla', ok: true },
  { texto: 'El correo de bienvenida con el acceso al curso', ok: true },
  { texto: 'Que el navegador se cierre solo', ok: false },
  { texto: 'Una llamada de la EPS', ok: false },
];

/** Compara textos ignorando mayúsculas, tildes, espacios y puntos (para documentos y teléfonos). */
export function igual(a: string, b: string, soloDigitos = false): boolean {
  const n = (s: string) => {
    let t = s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim().replace(/\s+/g, ' ');
    if (soloDigitos) t = t.replace(/\D/g, '');
    return t;
  };
  return n(a) === n(b);
}
