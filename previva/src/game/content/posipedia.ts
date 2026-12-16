// Taller para madres comunitarias: cómo inscribirse en el curso virtual de 50 horas del SG-SST en Posipedia.
// Basado en el material del taller de Vivir Seguros ("Mapa de inscripción al curso" y "Paso a paso curso de 50 horas").
// La práctica es una SIMULACIÓN: no es la página oficial, no recoge datos reales y usa los datos ficticios de una ficha.

export const POSIPEDIA_LINKS = {
  comunidades: 'https://posipedia.com.co/comunidades/',
  oferta: 'https://posipedia.com.co/n-oferta-educativa-virtual/',
  inscripcion: 'https://inscripcionvirtual.posipedia.com.co/index.php/inscripcion/virtual/virtualUnitario',
  ingreso: 'https://educa.posipedia.com.co/login/index.php',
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
  { id: 'ingreso', titulo: 'Entrar al curso', min: 2 },
  { id: 'cierre', titulo: 'Cierre', min: 1 },
] as const;

/** Datos ficticios para practicar (nunca los datos reales de una persona). */
export const FICHA = {
  nombre: 'MARLENY ROJAS DÍAZ',
  primerNombre: 'MARLENY',
  segundoNombre: '',
  primerApellido: 'ROJAS',
  segundoApellido: 'DÍAZ',
  /** contraseña de práctica que llega en el correo de bienvenida simulado */
  clave: 'Girasol2026',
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
  { texto: 'El correo de bienvenida con el usuario y la contraseña para entrar al curso', ok: true },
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

/** Paso a paso en palabras sencillas (se muestra al empezar, se puede escuchar y se imprime en la guía). */
export const PASO_A_PASO: { titulo: string; que: string }[] = [
  { titulo: 'Ten a mano', que: 'Tu cédula, tu correo personal (y su contraseña), tu celular y los datos de tu asociación o entidad (nombre, NIT y dirección).' },
  { titulo: 'Abre la página de inscripción', que: 'Entra al formulario único de inscripción de Posipedia. Tiene cuatro pasos que se ven a la izquierda: 1 Acción educativa, 2 Información personal, 3 Información contacto y 4 Información empresa.' },
  { titulo: 'Paso 1 · Acción educativa', que: 'En la lista «Seleccione las acciones educativas» busca y elige «Curso Virtual 50 Horas en SG-SST». Aparece abajo en la tabla de cursos seleccionados. Marca la casilla «Autoriza el tratamiento de datos personales, términos y condiciones» y pulsa «Siguiente».' },
  { titulo: 'Paso 2 · Información personal', que: 'Elige el tipo de documento, escribe el número sin puntos ni comas y pulsa «BUSCAR». Aparecen tus nombres y apellidos: revísalos. Completa la fecha de nacimiento (día/mes/año) y el género. Pulsa «Siguiente».' },
  { titulo: 'Paso 3 · Información de contacto', que: 'Escribe tu correo personal y escríbelo otra vez en «Confirmar correo»: deben quedar iguales. Escribe tu celular, elige departamento y municipio, cargo, nivel de escolaridad y si tienes licencia SST. Pulsa «Siguiente».' },
  { titulo: 'Paso 4 · Información de la empresa', que: 'Revisa la razón social, el NIT (sin dígito de verificación) y la dirección. Si están vacíos, escríbelos con los datos de tu asociación. Pulsa «Siguiente» para enviar.' },
  { titulo: 'Confirma', que: 'Busca en la pantalla el mensaje «Registro Exitoso» y revisa tu correo: llega un mensaje de bienvenida con tu usuario y tu contraseña. Si no aparece, mira en «correo no deseado».' },
  { titulo: 'Entra al curso', que: 'Abre la página de ingreso de Posipedia Educa. Escribe tu nombre de usuario y tu contraseña (los del correo) y pulsa «Acceder». Allí está tu Curso Virtual 50 Horas en SG-SST.' },
];

/** Lee un texto en voz alta (ayuda para quien prefiere escuchar las instrucciones). */
export function leerEnVoz(texto: string) {
  try {
    const synth = window.speechSynthesis;
    if (!synth) return false;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = 'es-CO'; u.rate = 0.92;
    const v = synth.getVoices().find((x) => x.lang.startsWith('es'));
    if (v) u.voice = v;
    synth.speak(u);
    return true;
  } catch { return false; }
}
