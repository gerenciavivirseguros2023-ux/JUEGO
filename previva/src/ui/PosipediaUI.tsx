// Simulador del taller: la jugadora ayuda a Doña Marleny, madre comunitaria, a inscribirse en el curso virtual
// de 50 horas del SG-SST en Posipedia y a entrar al curso. Sigue los pasos reales del formulario único de inscripción
// y de la página de ingreso, con datos ficticios. Es una práctica: no es la página oficial y no recoge datos reales.
import { useMemo, useState } from 'react';
import { Modal, closePanel } from './common';
import { useGame, BADGES } from '../game/store';
import { sfx } from '../game/audio';
import { POSIPEDIA_LINKS, TALLER_ETAPAS, FICHA, SECCIONES, DEPARTAMENTOS, CIERRE_OPCIONES, PASO_A_PASO, igual, leerEnVoz } from '../game/content/posipedia';
import { ALL_CITIES } from '../game/content/capitals';
import { currentCity } from './BaqUI';

type Paso =
  | 'apertura' | 'pasos' | 'comunidades' | 'educate' | 'cursos' | 'oferta' | 'memoria'
  | 'f1' | 'f2' | 'detective' | 'f3' | 'f4' | 'exito' | 'correo' | 'login' | 'miscursos' | 'cierre' | 'fin';

const ETAPA_DE: Record<Paso, (typeof TALLER_ETAPAS)[number]['id']> = {
  apertura: 'apertura', pasos: 'apertura', comunidades: 'buscar', educate: 'buscar', cursos: 'buscar', oferta: 'votar', memoria: 'memoria',
  f1: 'formulario', f2: 'formulario', detective: 'detective', f3: 'formulario', f4: 'formulario', exito: 'confirmar',
  correo: 'confirmar', login: 'ingreso', miscursos: 'ingreso', cierre: 'cierre', fin: 'cierre',
};

/** Instrucción del paso actual, con botón para escucharla. */
function Instr({ children, voz }: { children: React.ReactNode; voz: string }) {
  return (
    <div className="sim-instr">
      <span>{children}</span>
      <button className="sim-voz" onClick={() => leerEnVoz(voz)} aria-label="Escuchar la instrucción" title="Escuchar">🔊</button>
    </div>
  );
}

/** Navegador simulado con la advertencia de práctica. */
function Navegador({ url, children }: { url: string; children: React.ReactNode }) {
  return (
    <div className="sim-browser">
      <div className="sim-bar">
        <span className="sim-dots"><i /><i /><i /></span>
        <span className="sim-url" aria-label="Dirección de la página">🔒 {url}</span>
      </div>
      <div className="sim-warning">SIMULACIÓN DE PRÁCTICA · no es la página oficial · no escribas datos reales</div>
      <div className="sim-page">{children}</div>
    </div>
  );
}

/** Ficha de datos ficticios que se copian en el formulario. */
function Ficha({ ciudad, login }: { ciudad: { name: string; dept: string }; login?: boolean }) {
  const filas: [string, string][] = login
    ? [['Nombre de usuario', FICHA.numeroDoc], ['Contraseña (del correo)', FICHA.clave]]
    : [
      ['Tipo de documento', FICHA.tipoDoc], ['Número (sin puntos)', FICHA.numeroDoc], ['Nombres', `${FICHA.primerNombre} ${FICHA.primerApellido} ${FICHA.segundoApellido}`],
      ['Fecha de nacimiento', '14/05/1980'], ['Género', FICHA.genero], ['Correo personal', FICHA.correo], ['Celular', FICHA.telefono],
      ['Departamento', ciudad.dept], ['Municipio', ciudad.name], ['Cargo', FICHA.cargo], ['Escolaridad', FICHA.escolaridad], ['Licencia SST', FICHA.licencia],
      ['Razón social', FICHA.razonSocial], ['NIT sin dígito de verificación', FICHA.nit], ['Dirección', FICHA.direccion],
    ];
  return (
    <aside className="sim-ficha" aria-label="Ficha con datos ficticios de Doña Marleny">
      <b>📋 Ficha de Doña Marleny</b>
      <small>Datos inventados para practicar. En la página real usa tus propios datos.</small>
      <dl>{filas.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </aside>
  );
}

/** Formulario único de inscripción simulado: columna lateral con los cuatro pasos. */
function Formulario({ n, children }: { n: number; children: React.ReactNode }) {
  const pasos = ['ACCIÓN EDUCATIVA', 'INFORMACIÓN PERSONAL', 'INFORMACIÓN CONTACTO', 'INFORMACIÓN EMPRESA'];
  return (
    <div className="sim-shell">
      <ol className="sim-side" aria-label="Pasos del formulario">
        {pasos.map((t, i) => <li key={t} className={i + 1 === n ? 'on' : i + 1 < n ? 'done' : ''}><span>{i + 1 < n ? '✓' : i + 1}</span>{t}</li>)}
      </ol>
      <div className="sim-main">{children}</div>
    </div>
  );
}

const CURSOS_LISTA = ['Curso Virtual 20 Horas en SG-SST', 'Curso Virtual 50 Horas en SG-SST', 'Curso de Actualización SG-SST 20 Horas', 'Prevención de riesgos en el hogar'];

export function PosipediaPanel() {
  const [paso, setPaso] = useState<Paso>('apertura');
  const [pistas, setPistas] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [orden, setOrden] = useState<string[]>([]);
  const vacio = {
    cursos: [] as string[], autoriza: false, tipoDoc: '', numeroDoc: '', buscado: false, nacimiento: '', genero: '',
    correo: '', correo2: '', telefono: '', depto: '', municipio: '', cargo: '', escolaridad: '', licencia: '',
    razonSocial: FICHA.razonSocial, nit: FICHA.nit, direccion: FICHA.direccion, usuario: '', clave: '', verClave: false,
  };
  const [f, setF] = useState(vacio);
  const [cierre, setCierre] = useState<Record<number, boolean>>({});
  const [buscarCurso, setBuscarCurso] = useState('');
  const ciudad = useMemo(() => {
    const c = ALL_CITIES.find((x) => x.id === currentCity()) ?? ALL_CITIES[0];
    return { name: c.name.replace(' D.C.', ''), dept: c.id === 'bogota' ? 'Bogotá D.C.' : c.dept };
  }, []);
  const set = <K extends keyof typeof vacio>(k: K, v: (typeof vacio)[K]) => setF((o) => ({ ...o, [k]: v }));
  const ir = (p: Paso) => { setAviso(null); sfx('tick'); setPaso(p); try { window.speechSynthesis?.cancel(); } catch { /* sin voz */ } };
  const pista = (t: string) => { setAviso(t); setPistas((n) => n + 1); sfx('error'); };
  const etapa = ETAPA_DE[paso];
  const idxEtapa = TALLER_ETAPAS.findIndex((e) => e.id === etapa);

  const terminar = () => {
    const st = useGame.getState();
    if (!st.badges.includes(BADGES.posipedia)) {
      useGame.setState({ badges: [...st.badges, BADGES.posipedia], xp: st.xp + 60 });
      st.toast('Insignia obtenida: ' + BADGES.posipedia, 'badge');
    }
    useGame.setState({ posipediaDone: true });
    sfx('badge');
    setPaso('fin');
  };

  // ---------- validaciones del formulario ----------
  const val1 = () => {
    if (!f.cursos.includes('Curso Virtual 50 Horas en SG-SST')) return pista('Busca en la lista «Curso Virtual 50 Horas en SG-SST» y elígelo: debe aparecer en la tabla de cursos seleccionados.');
    if (f.cursos.length > 1) return pista('Doña Marleny solo quiere el curso de 50 horas. Quita los otros cursos de la tabla con el botón «Eliminar».');
    if (!f.autoriza) return pista('Marca la casilla «Autoriza el tratamiento de datos personales, términos y condiciones» (léela antes).');
    ir('f2');
  };
  const buscar = () => {
    if (f.tipoDoc !== FICHA.tipoDoc) return pista('Primero elige el tipo de documento: «Cédula de ciudadanía».');
    if (!/^\d+$/.test(f.numeroDoc.trim())) return pista('Escribe el número sin comas ni puntos, solo los números.');
    if (!igual(f.numeroDoc, FICHA.numeroDoc, true)) return pista('Revisa el número de documento de la ficha, número por número.');
    set('buscado', true); sfx('success');
  };
  const val2 = () => {
    if (!f.buscado) return pista('Después de escribir el número de documento hay que pulsar el botón naranja «BUSCAR».');
    if (f.nacimiento !== FICHA.nacimiento) return pista('Completa la fecha de nacimiento: día 14, mes 05, año 1980.');
    if (f.genero !== FICHA.genero) return pista('Elige el género según la ficha.');
    ir('detective');
  };
  const val3 = () => {
    if (!igual(f.correo, FICHA.correo)) return pista('Escribe el correo personal tal como está en la ficha.');
    if (!igual(f.correo2, f.correo)) return pista('La confirmación del correo debe ser exactamente igual. Revísala letra por letra.');
    if (!igual(f.telefono, FICHA.telefono, true)) return pista('Escribe el número de celular de la ficha (10 números, sin espacios).');
    if (f.depto !== ciudad.dept) return pista(`Elige el departamento: ${ciudad.dept}.`);
    if (f.municipio !== ciudad.name) return pista(`Ahora elige el municipio: ${ciudad.name}. La lista de municipios cambia según el departamento.`);
    if (!f.cargo) return pista('Elige el cargo. Si no aparece «Madre comunitaria», elige la opción más parecida a tu labor.');
    if (f.escolaridad !== FICHA.escolaridad) return pista('Elige el nivel de escolaridad que dice la ficha.');
    if (f.licencia !== FICHA.licencia) return pista('¿Cuenta con licencia SST? Según la ficha, no.');
    ir('f4');
  };
  const val4 = () => {
    if (!f.razonSocial.trim() || !/^\d{9}$/.test(f.nit.replace(/\D/g, '')) || !f.direccion.trim()) return pista('Revisa los datos de la empresa: razón social, NIT sin dígito de verificación (9 números) y dirección.');
    sfx('success'); ir('exito');
  };
  const valLogin = () => {
    if (!igual(f.usuario, FICHA.numeroDoc, true)) return pista('El nombre de usuario viene en el correo de bienvenida (aquí es el número de documento).');
    if (f.clave !== FICHA.clave) return pista('Escribe la contraseña tal como viene en el correo: respeta mayúsculas y minúsculas.');
    sfx('success'); ir('miscursos');
  };

  const municipios = useMemo(() => {
    if (!f.depto) return [] as string[];
    const base = f.depto === ciudad.dept ? [ciudad.name] : [];
    return [...base, 'Otro municipio'];
  }, [f.depto, ciudad]);

  return (
    <Modal title="🎓 Taller: inscribirse y entrar al curso de 50 horas del SG-SST (Posipedia)" onClose={closePanel} wide className="posipedia-modal">
      <div className="taller-etapas" aria-label="Etapas del taller">
        {TALLER_ETAPAS.map((e, i) => <span key={e.id} className={i === idxEtapa ? 'on' : i < idxEtapa ? 'done' : ''}>{e.titulo}<small>{e.min} min</small></span>)}
      </div>
      {aviso && <p className="warn-box" role="alert">💡 {aviso}</p>}

      {paso === 'apertura' && (
        <div className="taller-intro">
          <p className="big">«¿Me ayudas a inscribirme?»</p>
          <p>Doña Marleny es madre comunitaria y quiere hacer el <b>curso virtual de 50 horas del Sistema de Gestión de la Seguridad y Salud en el Trabajo (SG-SST)</b>. Hoy tú le vas a indicar <b>dónde entrar, qué elegir, cómo llenar el formulario y cómo entrar al curso</b>.</p>
          <div className="mapa-4">
            {[['1', 'Encontrar', 'Abre la oferta de 50 horas.'], ['2', 'Seleccionar', 'Elige la acción educativa.'], ['3', 'Completar', 'Ingresa los datos solicitados.'], ['4', 'Confirmar y entrar', 'Revisa el correo y entra al curso.']].map(([n, t, d]) => (
              <div key={n}><b>{n}. {t}</b><small>{d}</small></div>
            ))}
          </div>
          <p className="note">Practicaremos con los <b>datos inventados</b> de Doña Marleny. Nada de lo que escribas aquí se guarda ni se envía.</p>
          <div className="actions"><button className="btn primary big" onClick={() => ir('pasos')}>Ver el paso a paso</button></div>
        </div>
      )}

      {paso === 'pasos' && (
        <div className="taller-intro">
          <p className="big">El paso a paso, en palabras sencillas</p>
          <ol className="paso-a-paso">
            {PASO_A_PASO.map((p, i) => (
              <li key={i}>
                <span className="num">{i + 1}</span>
                <div><b>{p.titulo}</b><p>{p.que}</p></div>
                <button className="sim-voz" onClick={() => leerEnVoz(`${p.titulo}. ${p.que}`)} aria-label={`Escuchar: ${p.titulo}`}>🔊</button>
              </li>
            ))}
          </ol>
          <div className="actions">
            <button className="btn" onClick={() => leerEnVoz(PASO_A_PASO.map((p, i) => `Paso ${i + 1}. ${p.titulo}. ${p.que}`).join(' '))}>🔊 Escuchar todo</button>
            <button className="btn primary big" onClick={() => ir('comunidades')}>Empezar la práctica</button>
          </div>
        </div>
      )}

      {paso === 'comunidades' && (
        <Navegador url="posipedia.com.co/comunidades">
          <Instr voz="Estás en Comunidades. Busca en el menú la opción Edúcate.">Paso 1. Estás en <b>Comunidades</b>. ¿Dónde están los cursos? Busca en el menú la opción <b>Edúcate</b>.</Instr>
          <nav className="sim-nav">
            {['Inicio', 'Comunidades', 'Edúcate', 'Noticias', 'Contacto'].map((m) => (
              <button key={m} className={'sim-link ' + (m === 'Comunidades' ? 'active' : '')} onClick={() => (m === 'Edúcate' ? ir('educate') : pista('Los cursos están en la opción «Edúcate» del menú.'))}>{m}</button>
            ))}
          </nav>
          <div className="sim-hero"><b>Comunidades</b><span>Grupos, foros y actividades para aprender juntos.</span></div>
        </Navegador>
      )}

      {paso === 'educate' && (
        <Navegador url="posipedia.com.co/educate">
          <Instr voz="Busca la caja naranja de cursos virtuales y pulsa Explorar cursos virtuales.">Paso 2. Busca la <b>caja naranja</b> de cursos virtuales y pulsa <b>Explorar cursos virtuales</b>.</Instr>
          <div className="sim-cards">
            <div className="sim-card orange"><b>Cursos virtuales</b><span>Aprende a tu ritmo, desde el celular o el computador.</span><button className="sim-btn" onClick={() => ir('cursos')}>Explorar cursos virtuales</button></div>
            <div className="sim-card"><b>Eventos</b><span>Charlas y encuentros.</span><button className="sim-btn ghost" onClick={() => pista('Ahí hay eventos. Busca la caja naranja de cursos virtuales.')}>Ver eventos</button></div>
            <div className="sim-card"><b>Biblioteca</b><span>Guías y documentos.</span><button className="sim-btn ghost" onClick={() => pista('Ahí hay documentos. Busca la caja naranja de cursos virtuales.')}>Ver biblioteca</button></div>
          </div>
        </Navegador>
      )}

      {paso === 'cursos' && (
        <Navegador url="posipedia.com.co/cursos-virtuales">
          <Instr voz="Ubica la categoría Cursos del SG-SST 20 horas y 50 horas, y pulsa Ver más.">Paso 3. Ubica la categoría <b>«Cursos del SG-SST 20 horas y 50 horas»</b> y pulsa <b>Ver más</b>.</Instr>
          <div className="sim-cards">
            {['Cursos del SG-SST 20 horas y 50 horas', 'Prevención de riesgos', 'Seguridad vial', 'Bienestar y salud mental'].map((c) => (
              <div key={c} className="sim-card"><b>{c}</b><button className="sim-btn" onClick={() => (c.startsWith('Cursos del SG-SST') ? ir('oferta') : pista('Esa categoría no es. Busca «Cursos del SG-SST 20 horas y 50 horas».'))}>Ver más</button></div>
            ))}
          </div>
        </Navegador>
      )}

      {paso === 'oferta' && (
        <Navegador url="posipedia.com.co/n-oferta-educativa-virtual">
          <Instr voz="Votación: veinte horas o cincuenta horas. Pulsa Inscríbete en el curso de cincuenta horas.">Votación: <b>¿20 horas o 50 horas?</b> (una mano para 20, dos para 50). Después, pulsa <b>Inscríbete</b> en el curso de <b>50 horas</b>.</Instr>
          <div className="sim-cards">
            {[['20', 'Curso Virtual 20 Horas en SG-SST'], ['50', 'Curso Virtual 50 Horas en SG-SST']].map(([h, t]) => (
              <div key={h} className="sim-card course"><span className="sim-tag">{h} horas</span><b>{t}</b><span>Modalidad virtual.</span>
                <button className="sim-btn" onClick={() => (h === '50' ? ir('memoria') : pista('Doña Marleny necesita el de 50 horas. Revisa bien el título antes de pulsar «Inscríbete».'))}>Inscríbete</button></div>
            ))}
          </div>
        </Navegador>
      )}

      {paso === 'memoria' && (
        <div>
          <p className="big">Reto de memoria: armen el formulario en cuatro letras</p>
          <p>Toca las secciones en el orden en que aparecen en el formulario.</p>
          <div className="mem-grid">
            {[{ letra: 'A', nombre: 'Información de contacto' }, { letra: 'B', nombre: 'Información de la empresa' }, { letra: 'C', nombre: 'Acción educativa' }, { letra: 'D', nombre: 'Información personal' }].map((s) => (
              <button key={s.letra} className={'btn big ' + (orden.includes(s.letra) ? 'primary' : '')} disabled={orden.includes(s.letra)}
                onClick={() => { const nuevo = [...orden, s.letra]; setOrden(nuevo); if (nuevo.length === 4) { if (nuevo.join('') === SECCIONES.map((x) => x.letra).join('')) { sfx('success'); setAviso(null); } else { pista('Casi. El formulario empieza por la acción educativa (C), sigue con tus datos personales (D), luego el contacto (A) y termina con la empresa (B).'); setOrden([]); } } }}>
                <b>{s.letra}</b> {s.nombre}
              </button>
            ))}
          </div>
          <p className="mem-answer">Tu orden: <b>{orden.join(' → ') || '…'}</b></p>
          {orden.length === 4 && <><p className="ok-text">✔ ¡Correcto! C → D → A → B</p><div className="actions"><button className="btn primary big" onClick={() => ir('f1')}>Ir al formulario</button></div></>}
        </div>
      )}

      {(paso === 'f1' || paso === 'f2' || paso === 'f3' || paso === 'f4') && (
        <div className="sim-form-wrap">
          <Navegador url="inscripcionvirtual.posipedia.com.co/…/virtualUnitario">
            {paso === 'f1' && (
              <Formulario n={1}>
                <h4 className="sim-h">FORMULARIO ÚNICO DE INSCRIPCIÓN</h4>
                <Instr voz="Busca en la lista el Curso Virtual cincuenta horas en S G S S T y elígelo. Luego marca la casilla de autorización y pulsa Siguiente.">Busca en la lista el <b>Curso Virtual 50 Horas en SG-SST</b> y elígelo. Luego marca la casilla de autorización y pulsa <b>Siguiente</b>.</Instr>
                <label>Seleccione las acciones educativas (máximo 5 cursos) que desea registrar.
                  <input className="sim-search" placeholder="Escribe para buscar el curso…" value={buscarCurso} onChange={(e) => setBuscarCurso(e.target.value)} aria-label="Buscar acción educativa" />
                </label>
                <div className="sim-opciones" role="listbox">
                  {CURSOS_LISTA.filter((c) => igual(c.slice(0, buscarCurso.length), buscarCurso) || c.toLowerCase().includes(buscarCurso.toLowerCase())).map((c) => (
                    <button key={c} role="option" aria-selected={f.cursos.includes(c)} className="sim-opcion" disabled={f.cursos.includes(c)}
                      onClick={() => { if (f.cursos.length >= 5) return pista('Máximo 5 cursos.'); set('cursos', [...f.cursos, c]); setBuscarCurso(''); }}>{c}</button>
                  ))}
                </div>
                <label className="check"><input type="checkbox" checked={f.autoriza} onChange={(e) => set('autoriza', e.target.checked)} /> <u>Autoriza el tratamiento de datos personales, términos y condiciones</u></label>
                <small className="muted">En la página real, ese texto es un enlace: ábrelo y léelo antes de marcar la casilla.</small>
                <table className="sim-tabla">
                  <thead><tr><th>Acciones educativas seleccionadas (Cursos)</th><th>Eliminar</th></tr></thead>
                  <tbody>
                    {f.cursos.length === 0 && <tr><td colSpan={2} className="muted">Todavía no has elegido ningún curso.</td></tr>}
                    {f.cursos.map((c) => <tr key={c}><td>{c}</td><td><button className="sim-del" onClick={() => set('cursos', f.cursos.filter((x) => x !== c))}>Eliminar</button></td></tr>)}
                  </tbody>
                </table>
                <div className="actions"><button className="sim-btn dark" onClick={val1}>Siguiente</button></div>
              </Formulario>
            )}
            {paso === 'f2' && (
              <Formulario n={2}>
                <h4 className="sim-h">Información Personal</h4>
                <Instr voz="Elige el tipo de documento, escribe el número sin comas ni puntos y pulsa Buscar. Revisa los nombres, completa la fecha de nacimiento y el género, y pulsa Siguiente.">Elige el <b>tipo de documento</b>, escribe el <b>número sin comas ni puntos</b> y pulsa <b>BUSCAR</b>. Revisa los nombres, completa la fecha de nacimiento y el género.</Instr>
                <div className="sim-grid2">
                  <label>Tipo Documento
                    <select value={f.tipoDoc} onChange={(e) => set('tipoDoc', e.target.value)}>
                      <option value="">Seleccione tipo documento</option>
                      {['Cédula de ciudadanía', 'Cédula de extranjería', 'Tarjeta de identidad', 'Pasaporte', 'Permiso por Protección Temporal'].map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </label>
                  <label>Número de documento <input inputMode="numeric" value={f.numeroDoc} onChange={(e) => { set('numeroDoc', e.target.value); set('buscado', false); }} placeholder="Escriba sin comas ni puntos" /></label>
                </div>
                <button className="sim-btn wide" onClick={buscar}>BUSCAR</button>
                {f.buscado && (
                  <>
                    <div className="sim-grid2">
                      <label>Primer nombre <input value={FICHA.primerNombre} readOnly /></label>
                      <label>Segundo nombre <input value={FICHA.segundoNombre} readOnly /></label>
                      <label>Primer apellido <input value={FICHA.primerApellido} readOnly /></label>
                      <label>Segundo apellido <input value={FICHA.segundoApellido} readOnly /></label>
                      <label>Fecha de nacimiento (DD/MM/AAAA) <input type="date" value={f.nacimiento} onChange={(e) => set('nacimiento', e.target.value)} /></label>
                      <label>Género.
                        <select value={f.genero} onChange={(e) => set('genero', e.target.value)}>
                          <option value="">Seleccione…</option><option>Femenino</option><option>Masculino</option><option>Otro</option>
                        </select>
                      </label>
                    </div>
                    <p className="note">El sistema trae los nombres y apellidos. Revisa que estén bien escritos.</p>
                  </>
                )}
                <div className="actions between"><button className="sim-back" onClick={() => ir('f1')}>Volver</button><button className="sim-btn dark" onClick={val2}>Siguiente</button></div>
              </Formulario>
            )}
            {paso === 'f3' && (
              <Formulario n={3}>
                <h4 className="sim-h">Información adicional y de contacto</h4>
                <Instr voz="Escribe tu correo personal y escríbelo otra vez para confirmarlo. Luego el número de celular, el departamento, el municipio, el cargo, el nivel de escolaridad y si cuentas con licencia S S T. Pulsa Siguiente.">Escribe tu <b>correo personal</b> y vuélvelo a escribir para confirmarlo. Luego celular, departamento, municipio, cargo, escolaridad y licencia SST.</Instr>
                <div className="sim-grid2">
                  <label>Correo Personal <input type="email" value={f.correo} onChange={(e) => set('correo', e.target.value)} placeholder="Ingresa tu correo personal" /></label>
                  <label>Confirmar Correo Personal <input type="email" value={f.correo2} onChange={(e) => set('correo2', e.target.value)} onPaste={(e) => e.preventDefault()} placeholder="Confirma tu correo personal" /></label>
                  <label>Número teléfono <input inputMode="tel" value={f.telefono} onChange={(e) => set('telefono', e.target.value)} placeholder="Ej. 3001234455" /></label>
                  <label>Departamento.
                    <select value={f.depto} onChange={(e) => { set('depto', e.target.value); set('municipio', ''); }}><option value="">Selecciona un departamento</option>{DEPARTAMENTOS.map((d) => <option key={d}>{d}</option>)}</select>
                  </label>
                  <label>municipio.
                    <select value={f.municipio} onChange={(e) => set('municipio', e.target.value)}><option value="">Selecciona un municipio</option>{municipios.map((m) => <option key={m}>{m}</option>)}</select>
                  </label>
                  <label>Cargo
                    <select value={f.cargo} onChange={(e) => set('cargo', e.target.value)}><option value="">Seleccione una opción</option>{['Madre comunitaria', 'Docente', 'Auxiliar', 'Trabajador independiente', 'Otro'].map((x) => <option key={x}>{x}</option>)}</select>
                  </label>
                  <label>* Nivel de escolaridad
                    <select value={f.escolaridad} onChange={(e) => set('escolaridad', e.target.value)}><option value="">Selecciona tu nivel de escolaridad</option>{['Primaria', 'Bachiller', 'Técnico', 'Tecnólogo', 'Profesional', 'Posgrado'].map((x) => <option key={x}>{x}</option>)}</select>
                  </label>
                  <label>* Cuenta con licencia SST
                    <select value={f.licencia} onChange={(e) => set('licencia', e.target.value)}><option value="">Selecciona una opción</option><option>Sí</option><option>No</option></select>
                  </label>
                </div>
                <small className="muted">El correo se escribe dos veces, sin copiar y pegar: así se detectan los errores.</small>
                <div className="actions between"><button className="sim-back" onClick={() => ir('f2')}>Volver</button><button className="sim-btn dark" onClick={val3}>Siguiente</button></div>
              </Formulario>
            )}
            {paso === 'f4' && (
              <Formulario n={4}>
                <h4 className="sim-h">Información de la Empresa</h4>
                <Instr voz="Revisa la razón social, el NIT sin dígito de verificación y la dirección de la empresa. Si están vacíos, escríbelos con los datos de tu asociación. Pulsa Siguiente.">Revisa la <b>razón social</b>, el <b>NIT sin dígito de verificación</b> y la <b>dirección</b>. Pueden aparecer ya llenos; si están vacíos, escribe los datos de tu asociación.</Instr>
                <div className="sim-grid2">
                  <label>Razón social <input value={f.razonSocial} onChange={(e) => set('razonSocial', e.target.value)} /></label>
                  <label>Nit sin dígito de verificación <input inputMode="numeric" value={f.nit} onChange={(e) => set('nit', e.target.value)} /></label>
                  <label>Dirección de la empresa <input value={f.direccion} onChange={(e) => set('direccion', e.target.value)} /></label>
                </div>
                <div className="actions between"><button className="sim-back" onClick={() => ir('f3')}>Volver</button><button className="sim-btn dark" onClick={val4}>Siguiente</button></div>
              </Formulario>
            )}
          </Navegador>
          <Ficha ciudad={ciudad} />
        </div>
      )}

      {paso === 'detective' && (
        <div>
          <p className="big">Detectives en parejas: ¿qué detalle cambiarían?</p>
          <div className="detective">
            <div><small>Correo personal</small><code>ana@example.com</code></div>
            <div><small>Confirmar correo</small><code>ana@example.co</code></div>
          </div>
          <p>Encuentren la diferencia. ¿Por qué importa corregirla antes de seguir?</p>
          <div className="menu-col">
            <button className="btn" onClick={() => pista('Mira el final de los dos correos: no terminan igual.')}>Están iguales, se puede seguir</button>
            <button className="btn" onClick={() => { sfx('success'); setAviso(null); setPaso('f3'); }}>Al segundo le falta la «m» de «.com»: si el correo queda mal, no llegan el usuario ni la contraseña para entrar al curso</button>
            <button className="btn" onClick={() => pista('El nombre «ana» está igual en los dos. Mira el final.')}>El nombre está mal escrito</button>
          </div>
        </div>
      )}

      {paso === 'exito' && (
        <Navegador url="inscripcionvirtual.posipedia.com.co/…/virtualUnitario">
          <div className="sim-exito">
            <div className="sim-check">✓</div>
            <h3>Registro Exitoso</h3>
            <p>La inscripción al Curso Virtual 50 Horas en SG-SST fue recibida. Revisa tu correo electrónico.</p>
            <p className="note">Señal 1: este mensaje en la pantalla.</p>
            <button className="sim-btn" onClick={() => ir('correo')}>Abrir el correo</button>
          </div>
        </Navegador>
      )}

      {paso === 'correo' && (
        <Navegador url="correo · bandeja de entrada">
          <Instr voz="Abre el correo de bienvenida. Ahí están tu nombre de usuario, tu contraseña y el enlace para entrar al curso.">Señal 2: el <b>correo de bienvenida</b>. Ahí vienen tu <b>nombre de usuario</b>, tu <b>contraseña</b> y el enlace para entrar.</Instr>
          <div className="sim-inbox">
            <div className="sim-mail unread open">
              <b>Bienvenida al Curso Virtual 50 Horas en SG-SST</b>
              <span>Hola, MARLENY: tu inscripción quedó registrada. Para entrar al curso:</span>
              <ul>
                <li>Página de ingreso: <u>educa.posipedia.com.co/login</u></li>
                <li>Nombre de usuario: <b>{FICHA.numeroDoc}</b></li>
                <li>Contraseña: <b>{FICHA.clave}</b></li>
              </ul>
              <small className="muted">(Correo de práctica. El correo real puede tener otro texto; busca siempre el usuario, la contraseña y el enlace.)</small>
            </div>
            <div className="sim-mail"><b>Boletín del barrio</b><span>Jornada de vacunación el sábado…</span></div>
          </div>
          <p className="note">Si no llega, revisa la carpeta de <b>correo no deseado (spam)</b> y verifica que el correo quedó bien escrito.</p>
          <div className="actions"><button className="sim-btn" onClick={() => ir('login')}>Ir a la página de ingreso</button></div>
        </Navegador>
      )}

      {(paso === 'login' || paso === 'miscursos') && (
        <div className="sim-form-wrap">
          <Navegador url="educa.posipedia.com.co/login/index.php">
            {paso === 'login' ? (
              <div className="sim-login">
                <Instr voz="Escribe el nombre de usuario y la contraseña que llegaron en el correo, y pulsa Acceder.">Escribe el <b>nombre de usuario</b> y la <b>contraseña</b> que llegaron en el correo, y pulsa <b>Acceder</b>.</Instr>
                <h3>Bienvenido de nuevo</h3>
                <p className="muted">Inicia sesión con tu información.</p>
                <label>Nombre de usuario* <input value={f.usuario} onChange={(e) => set('usuario', e.target.value)} autoComplete="off" /></label>
                <label>Contraseña*
                  <span className="sim-pass">
                    <input type={f.verClave ? 'text' : 'password'} value={f.clave} onChange={(e) => set('clave', e.target.value)} autoComplete="off" />
                    <button className="sim-eye" onClick={() => set('verClave', !f.verClave)} aria-label={f.verClave ? 'Ocultar contraseña' : 'Ver contraseña'}>{f.verClave ? '🙈' : '👁'}</button>
                  </span>
                </label>
                <button className="sim-link small" onClick={() => setAviso('Si olvidas la contraseña, pulsa «¿Olvidó su contraseña?» en la página real y sigue las instrucciones que llegan al correo.')}>¿Olvidó su contraseña?</button>
                <button className="sim-btn wide" onClick={valLogin}>Acceder</button>
                <p className="sim-sep">¿Necesitas inscribir un nuevo curso?</p>
                <button className="sim-btn ghost wide" onClick={() => setAviso('«Registrar curso» lleva otra vez al formulario de inscripción. Doña Marleny ya está inscrita: ahora debe pulsar «Acceder».')}>Registrar curso</button>
              </div>
            ) : (
              <div className="sim-cursos">
                <p className="big">Hola, MARLENY 👋</p>
                <p className="muted">Mis cursos</p>
                <div className="sim-card course"><span className="sim-tag">50 horas</span><b>Curso Virtual 50 Horas en SG-SST</b><span>Progreso: 0 %</span>
                  <button className="sim-btn" onClick={() => { sfx('success'); ir('cierre'); }}>Entrar al curso</button></div>
                <p className="note">Consejo: avanza un poco cada día y guarda tu usuario y contraseña en un lugar seguro. No los compartas.</p>
              </div>
            )}
          </Navegador>
          <Ficha ciudad={ciudad} login />
        </div>
      )}

      {paso === 'cierre' && (
        <div>
          <p className="big">Pregunta para cerrar: ¿qué <b>dos señales</b> te confirman que completaste la inscripción?</p>
          <div className="menu-col">
            {CIERRE_OPCIONES.map((o, i) => (
              <label key={i} className="check big-check"><input type="checkbox" checked={!!cierre[i]} onChange={(e) => setCierre({ ...cierre, [i]: e.target.checked })} /> {o.texto}</label>
            ))}
          </div>
          <div className="actions"><button className="btn primary big" onClick={() => {
            const ok = CIERRE_OPCIONES.every((o, i) => !!cierre[i] === o.ok);
            if (ok) terminar(); else pista('Son dos: el mensaje «Registro Exitoso» en la pantalla y el correo de bienvenida con el usuario y la contraseña.');
          }}>Comprobar</button></div>
          <p className="note">Cambien de rol: una pregunta y la otra explica qué buscar en el mensaje de bienvenida.</p>
        </div>
      )}

      {paso === 'fin' && (
        <div className="taller-intro">
          <p className="big">🎉 ¡Doña Marleny quedó inscrita y ya entró a su curso!</p>
          <p>Lo lograste {pistas === 0 ? 'sin pistas' : `con ${pistas} pista${pistas === 1 ? '' : 's'}`}. Ganaste la insignia <b>{BADGES.posipedia}</b>.</p>
          <p>Ahora hazlo de verdad, con <b>tus propios datos</b>, en las páginas oficiales:</p>
          <div className="menu-col">
            <a className="btn" href={POSIPEDIA_LINKS.oferta} target="_blank" rel="noopener noreferrer">1. Ver la oferta educativa virtual ↗</a>
            <a className="btn primary" href={POSIPEDIA_LINKS.inscripcion} target="_blank" rel="noopener noreferrer">2. Inscribirme: formulario único de inscripción ↗</a>
            <a className="btn" href={POSIPEDIA_LINKS.ingreso} target="_blank" rel="noopener noreferrer">3. Ya inscrita: entrar al curso (Posipedia Educa) ↗</a>
          </div>
          <div className="actions">
            <button className="btn" onClick={descargarGuia}>⬇ Descargar guía paso a paso (para imprimir)</button>
            <button className="btn" onClick={() => { setPaso('apertura'); setPistas(0); setOrden([]); setCierre({}); setF(vacio); }}>Practicar otra vez</button>
            <button className="btn primary" onClick={closePanel}>Volver al hogar comunitario</button>
          </div>
          <p className="fine">Práctica educativa de Vivir Seguros con datos inventados. La plataforma real puede cambiar sus botones o campos: sigue siempre lo que indique la página oficial.</p>
        </div>
      )}
    </Modal>
  );
}

/** Guía imprimible para llevar al taller o entregar a las participantes. */
function descargarGuia() {
  const pasos = PASO_A_PASO.map((p) => `<li><b>${p.titulo}.</b> ${p.que}</li>`).join('');
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Guía: inscripción al curso de 50 horas SG-SST</title>
<style>body{font-family:system-ui,sans-serif;max-width:780px;margin:24px auto;padding:0 16px;color:#1b2a24;line-height:1.55;font-size:17px}h1{color:#008330;font-size:1.6em}h2{margin-top:1.4em;font-size:1.15em;border-bottom:2px solid #008330}li{margin:.5em 0}.box{background:#f1f8f3;border-left:4px solid #008330;padding:10px 14px;margin:12px 0}small{color:#555}a{color:#0b5394}.check{display:inline-block;width:16px;height:16px;border:2px solid #555;margin-right:6px;vertical-align:middle}</style></head><body>
<h1>Cómo inscribirme y entrar al curso virtual de 50 horas del SG-SST en Posipedia</h1>
<p>Guía del taller para madres comunitarias · Vivir Seguros</p>
<div class="box"><b>Antes de empezar, ten a mano:</b><br><span class="check"></span>Cédula &nbsp; <span class="check"></span>Correo personal y su contraseña &nbsp; <span class="check"></span>Celular &nbsp; <span class="check"></span>Nombre, NIT y dirección de tu asociación</div>
<h2>Paso a paso</h2><ol>${pasos}</ol>
<h2>Páginas oficiales</h2>
<ul><li>Oferta educativa: <a href="${POSIPEDIA_LINKS.oferta}">${POSIPEDIA_LINKS.oferta}</a></li>
<li>Inscripción (formulario único): <a href="${POSIPEDIA_LINKS.inscripcion}">${POSIPEDIA_LINKS.inscripcion}</a></li>
<li>Entrar al curso cuando ya estés inscrita: <a href="${POSIPEDIA_LINKS.ingreso}">${POSIPEDIA_LINKS.ingreso}</a></li></ul>
<div class="box"><b>Pregunta para cerrar:</b> ¿qué dos señales te confirman que completaste la inscripción?<br><small>Respuesta: el mensaje «Registro Exitoso» en la pantalla y el correo de bienvenida con el usuario y la contraseña.</small></div>
<p><small>Guarda tu usuario y tu contraseña en un lugar seguro y no los compartas. La plataforma oficial puede cambiar sus botones o campos; sigue siempre las indicaciones de la página oficial. Material educativo de Vivir Seguros.</small></p>
</body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'guia-inscripcion-curso-50-horas-sgsst.html';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
