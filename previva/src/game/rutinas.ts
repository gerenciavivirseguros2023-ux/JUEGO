export const perfiles = [
  'Oficina y teletrabajo',
  'Bodega y cargas',
  'De pie y comercio',
  'Conducción y maquinaria',
] as const;
export const etapas = [
  {
    id: 'inicio',
    titulo: 'Antes de empezar',
    voz: 'Hola, soy Laura. Busca espacio libre y una silla estable. Piensa si tienes lesiones, una cirugía reciente, mareos o un embarazo. Sigue tus indicaciones médicas. Puedes adaptar cada movimiento u observar. Si hay dolor o mareo, detente.',
    silla: '',
    beneficio: 'Participa sin compartir tus datos de salud.',
    dosis: 'Verifica el entorno',
  },
  {
    id: 'cuello',
    titulo: 'Cuello sin tensión',
    voz: 'Mira al frente. Acerca la oreja al hombro derecho, sin levantarlo ni tirar de la cabeza. Vuelve al centro antes de cambiar de lado.',
    silla: 'Apoya la espalda. Mira al frente y deja caer los hombros, sin inclinar la cabeza.',
    beneficio: 'Movilidad cervical lateral.',
    dosis: '15 segundos por lado',
  },
  {
    id: 'apertura',
    titulo: 'Hombros y manguito rotador',
    voz: 'Pon los codos junto al cuerpo y dóblalos. Abre las manos hacia los lados, sin separar los codos. Regresa despacio.',
    silla: 'Apoya los antebrazos en la mesa. Desliza las manos un poco hacia afuera y vuelve al centro.',
    beneficio: 'Activa los rotadores externos del hombro.',
    dosis: '2 series de 6',
  },
  {
    id: 'munecas',
    titulo: 'Muñecas y manos',
    voz: 'Adelanta un brazo sin bloquear el codo. Deja que los dedos bajen suavemente, sin empujar. Cambia de brazo y luego abre y cierra las manos.',
    silla: 'Apoya los antebrazos. Mantén las muñecas rectas y abre y cierra los dedos sin apretar.',
    beneficio: 'Alterna el esfuerzo de los músculos del antebrazo. Si hay hormigueo, detente.',
    dosis: '15 segundos por lado',
  },
  {
    id: 'pelvis',
    titulo: 'Movilidad lumbar',
    voz: 'Siéntate con los pies apoyados. Coloca las manos sobre los muslos y mueve la pelvis un poco hacia adelante y hacia atrás. Evita arquear la espalda.',
    silla: 'Descansa en el respaldo y cambia apenas el apoyo de la pelvis, si te resulta cómodo.',
    beneficio: 'Varía la postura lumbar.',
    dosis: '2 series de 8',
  },
  {
    id: 'vista',
    titulo: 'Descanso visual',
    voz: 'Aparta los ojos de la pantalla. Mira un objeto a unos seis metros durante veinte segundos. Parpadea suavemente, y luego vuelve a mirar a lo lejos.',
    silla: 'Descansa la mirada en un punto cómodo o cierra suavemente los ojos si estás en un lugar seguro.',
    beneficio:
      'Descansa el enfoque cercano. Recuerda la regla veinte, veinte, veinte cada veinte minutos de pantalla.',
    dosis: '20 segundos lejos, 20 de descanso y 20 lejos',
  },
  {
    id: 'marcha',
    titulo: 'Calentamiento progresivo',
    voz: 'Marcha suavemente en el sitio, sin saltar. Acompaña el paso con los brazos. Al terminar, relaja los hombros.',
    silla: 'Siéntate con apoyo. Alterna los pies sin prisa. Si lo prefieres, mueve solo los brazos.',
    beneficio: 'Prepara el cuerpo para el movimiento.',
    dosis: '40 segundos de marcha y 20 de hombros',
  },
  {
    id: 'posterior',
    titulo: 'Cadena posterior',
    voz: 'Adelanta el talón derecho con la rodilla sin bloquear. Lleva la cadera atrás e inclínate un poco desde la cadera, sin encorvar la espalda. Luego cambia de pierna.',
    silla: 'Siéntate con apoyo. Adelanta un talón, mantén la espalda cómoda y cambia de pierna.',
    beneficio: 'Favorece la movilidad de cadera e isquiotibiales.',
    dosis: '15 segundos por lado',
  },
  {
    id: 'cadera',
    titulo: 'Flexores de cadera',
    voz: 'Con apoyo firme, lleva un pie un paso corto atrás. Flexiona la rodilla delantera y desplaza un poco la pelvis hacia adelante, sin arquear la espalda. Cambia de lado.',
    silla: 'Sentado con apoyo, desliza un pie un poco hacia atrás. Vuelve al centro y cambia de pie.',
    beneficio: 'Moviliza la zona anterior de la cadera.',
    dosis: '15 segundos por lado',
  },
  {
    id: 'rodillas',
    titulo: 'Rodillas y glúteos',
    voz: 'Con apoyo estable, lleva la cadera un poco hacia atrás y dobla ligeramente las rodillas. Alinea las rodillas con los pies y vuelve despacio.',
    silla: 'Siéntate con la espalda apoyada. Estira una rodilla sin bloquearla, baja el pie y alterna.',
    beneficio: 'Activa los músculos que controlan la rodilla.',
    dosis: '2 series de 5',
  },
  {
    id: 'descarga',
    titulo: 'Descanso lumbar y de manos',
    voz: 'Apoya los antebrazos en una superficie firme a una altura cómoda. Descansa el tronco sin encorvarte. Después incorpórate y abre y cierra las manos.',
    silla: 'Apoya la espalda y los antebrazos. Después abre y cierra las manos suavemente.',
    beneficio: 'Descansa el tronco y el agarre sostenido.',
    dosis: '30 segundos de apoyo y 30 de manos',
  },
  {
    id: 'talones',
    titulo: 'Bomba de pantorrillas',
    voz: 'Sujétate a un apoyo estable. Eleva los talones sin despegar las puntas de los pies. Baja despacio, sin rebotes.',
    silla: 'Siéntate con ambos pies apoyados. Eleva y baja los talones a tu ritmo.',
    beneficio: 'Activa las pantorrillas y favorece el retorno venoso.',
    dosis: '2 series de 10',
  },
  {
    id: 'gemelos',
    titulo: 'Estiramiento de pantorrilla',
    voz: 'Con apoyo, lleva un pie atrás sin levantar el talón. Flexiona un poco la rodilla delantera hasta sentir una tensión suave. Cambia de lado.',
    silla: 'Siéntate. Adelanta un talón y levanta suavemente la punta del pie sin tirar de los dedos. Alterna.',
    beneficio: 'Moviliza el tobillo y la pantorrilla.',
    dosis: '15 segundos por lado',
  },
  {
    id: 'planta',
    titulo: 'Pies y arco plantar',
    voz: 'Con apoyo estable, eleva los dedos sin levantar los talones. Relaja y luego separa suavemente los dedos dentro del calzado.',
    silla: 'Sentado, apoya los talones y acerca suavemente las puntas de los pies hacia ti. Vuelve a apoyarlas.',
    beneficio: 'Activa la musculatura del pie y moviliza los tobillos.',
    dosis: '10 elevaciones y 10 separaciones',
  },
  {
    id: 'peso',
    titulo: 'Cambio de apoyo',
    voz: 'Separa un poco los pies. Pasa el peso lentamente de un lado al otro, sin levantar los pies. Conserva el tronco erguido.',
    silla: 'Sentado con apoyo firme, cambia ligeramente el peso de un lado al otro sin perder estabilidad.',
    beneficio: 'Redistribuye la carga postural.',
    dosis: '2 series de 8',
  },
  {
    id: 'hombros',
    titulo: 'Descarga cervical',
    voz: 'Eleva un poco los hombros y suéltalos al exhalar. Repite cinco veces. Después acerca una oreja al hombro sin forzar. Cambia de lado.',
    silla: 'Descansa la espalda. Eleva y suelta los hombros despacio, con la cabeza en posición neutra.',
    beneficio: 'Reduce el esfuerzo estático en los hombros.',
    dosis: '5 elevaciones y 15 segundos por lado',
  },
  {
    id: 'respaldo',
    titulo: 'Recuperación lumbar',
    voz: 'Con el vehículo estacionado y asegurado, apoya los pies y mueve la pelvis ligeramente hacia adelante y atrás. Descansa sobre el respaldo.',
    silla: 'Mantén el respaldo y realiza pequeños cambios de apoyo si están permitidos.',
    beneficio: 'Introduce movimiento tras la exposición a vibración y postura mantenida.',
    dosis: '10 movimientos y 20 segundos de descanso',
  },
  {
    id: 'isquios',
    titulo: 'Isquiotibiales',
    voz: 'Siéntate en una silla firme. Adelanta un talón e inclínate un poco desde la cadera, con la espalda cómoda. Regresa y cambia de pierna.',
    silla: 'Con la espalda apoyada, extiende parcialmente una rodilla sin bloquearla. Regresa y cambia de lado.',
    beneficio: 'Moviliza la parte posterior del muslo.',
    dosis: '15 segundos por lado',
  },
  {
    id: 'gluteo',
    titulo: 'Glúteos y piramidal',
    voz: 'Solo si no tienes restricciones de cadera o rodilla, siéntate y apoya el tobillo sobre el muslo contrario. Inclínate un poco sin presionar la rodilla. Alterna.',
    silla: 'Apoya ambos pies y separa ligeramente las rodillas, sin cruzar las piernas. Vuelve al centro.',
    beneficio: 'Moviliza los rotadores externos de cadera.',
    dosis: '15 segundos por lado',
  },
  {
    id: 'agarre',
    titulo: 'Suelta el agarre',
    voz: 'Con las manos fuera de los controles, abre los dedos y relájalos. Toca con el pulgar cada uno de los otros dedos. Mueve suavemente las muñecas.',
    silla: 'Descansa las manos en los muslos. Mueve solo los dedos disponibles, sin apretar.',
    beneficio: 'Interrumpe la contracción del agarre.',
    dosis: '10 aperturas y 3 recorridos por mano',
  },
  {
    id: 'alerta',
    titulo: 'Atención al entorno',
    voz: 'Identifica tres objetos de distintos colores. Después toca cada rodilla con la mano contraria mientras cuentas de diez a uno. Si tienes sueño, no conduzcas.',
    silla:
      'Identifica tres sonidos. Alterna los dedos mientras cuentas de diez a uno. Si tienes sueño, no conduzcas.',
    beneficio: 'Practica atención y coordinación. La somnolencia requiere detenerse y descansar.',
    dosis: '20 segundos de atención y 40 de coordinación',
  },
  {
    id: 'cruce',
    titulo: 'Coordinación cruzada',
    voz: 'Alterna la mano derecha sobre la rodilla izquierda y la izquierda sobre la derecha. Sigue las indicaciones a tu ritmo. Si te equivocas, continúa sin prisa.',
    silla: 'Alterna los dedos de ambas manos o imagina la secuencia de movimientos. Puedes contar en silencio.',
    beneficio: 'Practica el cambio de tarea y la coordinación.',
    dosis: '4 bloques de 15 segundos',
  },
  {
    id: 'aire',
    titulo: 'Respiración diafragmática',
    voz: 'Relaja los hombros. Deja que el abdomen se expanda suavemente al tomar aire. Suelta el aire sin retenerlo. Si el conteo te incomoda, respira a tu ritmo.',
    silla: '',
    beneficio: 'Elige también descansar en silencio. Si te mareas, detente.',
    dosis: '6 ciclos suaves, sin forzar',
  },
  {
    id: 'cierre',
    titulo: 'Un momento para ti',
    voz: 'Revisa cómo te sientes. Si algo te molestó, coméntalo en privado con seguridad y salud en el trabajo. Tu bienestar también hace parte de tu trabajo. Gracias por cuidarte.',
    silla: '',
    beneficio: 'Retoma la tarea solo cuando estés en condiciones seguras.',
    dosis: 'Reflexión y cierre',
  },
] as const;
export type Etapa = (typeof etapas)[number];
export type Movimiento = Etapa['id'];
export function programa(perfil: number): Etapa[] {
  if (!perfiles[perfil]) throw new Error('Perfil de pausa desconocido');
  const inicio = 1 + perfil * 5;
  return [etapas[0], ...etapas.slice(inicio, inicio + 5), ...etapas.slice(-3)];
}
export function sentado(id: Movimiento, adaptada: boolean) {
  return adaptada || ['pelvis', 'respaldo', 'isquios', 'gluteo', 'agarre', 'alerta'].includes(id);
}
export const bilaterales = ['cuello', 'munecas', 'posterior', 'cadera', 'gemelos', 'hombros', 'isquios', 'gluteo'];
export function alterna(id: Movimiento, silla: boolean) {
  return bilaterales.includes(id) && !(silla && ['cuello', 'munecas', 'hombros', 'gluteo'].includes(id));
}
export function guia(e: Etapa, silla: boolean, t: number): string {
  const id = e.id;
  if (id === 'aire')
    return (
      (t % 10 < 4 ? 'Inhala · ' + (4 - (t % 10)) : 'Exhala · ' + (10 - (t % 10))) +
      ' s · ciclo ' +
      (1 + Math.floor(t / 10)) +
      '/6'
    );
  if (id === 'cruce')
    return (
      silla
        ? ['Alterna dedos', 'Cuenta hasta diez', 'Cambia el orden', 'Cuenta hacia atrás']
        : [
            'Mano a rodilla contraria',
            'Sigue cruzando y cuenta hasta diez',
            'Mano a rodilla del mismo lado',
            'Cruza y cuenta hacia atrás',
          ]
    )[Math.floor(t / 15)];
  if (id === 'vista' && !silla)
    return t < 20 || t >= 40 ? 'Mira a 6 metros · ' + (20 - (t % 20)) + ' s' : 'Parpadea y relaja la mirada';
  if (id === 'alerta')
    return t < 20 ? 'Identifica tres ' + (silla ? 'sonidos' : 'colores') : 'Alterna y cuenta de diez a uno';
  if (id === 'marcha' && t >= 40) return 'Suelta los hombros';
  if (id === 'descarga') return t < 30 ? 'Descansa con apoyo' : 'Abre y cierra las manos';
  if (id === 'respaldo' && t >= 40) return 'Descansa sobre el respaldo';
  if (alterna(id, silla)) {
    if (t < 15) return id === 'hombros' ? 'Eleva y suelta los hombros' : 'Prepara la postura';
    if (t < 30) return 'Lado derecho · ' + (30 - t) + ' s';
    if (t < 35) return 'Vuelve al centro y cambia de lado';
    if (t < 50) return 'Lado izquierdo · ' + (50 - t) + ' s';
    return id === 'munecas' ? 'Abre y cierra las manos' : 'Relaja y respira';
  }
  return silla && e.silla ? 'A tu ritmo · sin forzar' : e.dosis;
}
export const soportes = [
  'Programa, responsables, capacitación y plan anual del SG-SST',
  'Matriz de riesgos, perfiles y cronograma por sede y turno',
  'Ficha de rutina, modalidad y evidencia de ejecución',
  'Asistencia verificada por el responsable en registro separado',
  'Alternativas ofrecidas y canal privado para restricciones o molestias',
  'Seguimiento, asesoría de la ARL si aplica, indicadores y mejoras',
];
export function registro(perfil: number, fecha: Date, fin: Date, checks: boolean[], adaptada: boolean) {
  const data = [
    ['PREVIVA', 'Registro orientativo · no certifica asistencia ni aptitud médica'],
    ['Empresa', ''],
    ['Sede / turno', ''],
    ['Responsable', ''],
    ['Modalidad', ''],
    ['Inicio UTC', fecha.toISOString()],
    ['Fin UTC', fin.toISOString()],
    ['Duración guiada', '9 min'],
    ['Perfil', perfiles[perfil]],
    ['Guía', adaptada ? 'En silla' : 'General'],
    ...programa(perfil).map((e, i) => ['Minuto ' + (i + 1), e.titulo]),
    ...soportes.map((s, i) => [checks[i] ? 'Verificado por el usuario' : 'Pendiente', s]),
    ['Asistencia', 'Registrar por separado. No incluir información médica.'],
    ['Indicadores', 'Medir sesiones realizadas / programadas y personas alcanzadas / previstas.'],
    ['Acciones de mejora', ''],
  ];
  return '\uFEFF' + data.map((row) => row.map((x) => '"' + x.replace(/"/g, '""') + '"').join(';')).join('\r\n');
}
