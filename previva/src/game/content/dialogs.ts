// Diálogos predeterminados y locales (sin APIs de IA).
export const VIVA = {
  name: 'VIVA',
  role: 'Tu guía de prevención',
  welcome: (name: string) => [
    `¡Hola${name ? ', ' + name : ''}! Soy VIVA, tu guía de prevención en el Centro Vivir Seguros.`,
    'Tu misión como Explorador de Riesgos es visitar empresas de la ciudad, identificar peligros, valorar riesgos, proponer controles y reconocer qué seguros podrían ayudar con las consecuencias económicas.',
    'Recuerda siempre esto: primero se previene. Un seguro nunca reemplaza la obligación de proteger a las personas.',
    'Te recomiendo empezar por la Sala de Entrenamiento (a tu izquierda). Allí practicarás el método de seis etapas sin afectar tu puntaje.',
    'En la ciudad también puedes aprender a conducir con el instructor, tomar el metro elevado, visitar el centro comercial y conocer las aseguradoras. Abre el mapa con la tecla M para viajar a cualquier lugar.',
    'Luego revisa el Panel de Misiones o sal a la ciudad: el Hotel Mirador del Café te está esperando. ¡Contigo siempre!',
  ],
  again: [
    '¿Qué deseas repasar? Puedes consultar las bibliotecas, tu desempeño o el historial de visitas en las estaciones del centro.',
    'Consejo: para valorar un riesgo piensa en qué tan probable es que ocurra y qué tan graves serían sus consecuencias.',
  ],
  method: [
    'El método tiene seis etapas: Explorar, Identificar, Valorar, Prevenir, Proteger e Informar.',
    'Al Prevenir, sigue la jerarquía de controles: eliminación, sustitución, controles de ingeniería, controles administrativos y, como último recurso, elementos de protección personal.',
    'Al Proteger, piensa en el riesgo residual: lo que queda después de los controles. Los seguros tienen límites, deducibles, exclusiones y condiciones.',
    'Vivir Seguros es una agencia de intermediación: asesora y acompaña. Quien asume el riesgo y paga una indemnización, cuando procede, es la aseguradora según la póliza.',
  ],
};

export const CITY_TIPS: { name: string; lines: string[] }[] = [
  { name: 'Doña Gloria', lines: ['Mijo, en mi casa revisamos el gas cada año. ¡Más vale prevenir!'] },
  { name: 'Andrés', lines: ['Cruzo siempre por la cebra y miro a ambos lados, aunque el semáforo esté en verde.'] },
  { name: 'Marta', lines: ['¿Sabías que la ARL protege a los trabajadores, pero la empresa igual debe prevenir los accidentes?'] },
  { name: 'Don Ernesto', lines: ['El SOAT es obligatorio, pero no le paga los daños del carro. Eso me lo explicó mi asesor.'] },
  { name: 'Valentina', lines: ['En mi empresa hicimos un simulacro de evacuación. ¡Salimos en tres minutos!'] },
  { name: 'Julio', lines: ['Dicen que el hotel de la avenida necesita una evaluación de riesgos. ¿Será que usted va para allá?'] },
  { name: 'Profe Inés', lines: ['Un buen plan de emergencias se practica, no se guarda en un cajón.'] },
  { name: 'Camilo', lines: ['Yo hago copias de seguridad de mi negocio todas las semanas. Un ataque informático le puede pasar a cualquiera.'] },
];
