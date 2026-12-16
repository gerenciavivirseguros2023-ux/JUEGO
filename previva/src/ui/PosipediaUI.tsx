// Simulador del taller: la jugadora ayuda a Doña Marleny, madre comunitaria, a inscribirse en el curso virtual
// de 50 horas del SG-SST en Posipedia. Es una práctica: no es la página oficial y no recoge datos reales.
import { useMemo, useState } from 'react';
import { Modal, closePanel } from './common';
import { useGame, BADGES } from '../game/store';
import { sfx } from '../game/audio';
import { POSIPEDIA_LINKS, TALLER_ETAPAS, FICHA, SECCIONES, DEPARTAMENTOS, CIERRE_OPCIONES, igual } from '../game/content/posipedia';
import { ALL_CITIES } from '../game/content/capitals';
import { currentCity } from './BaqUI';

type Paso =
  | 'apertura' | 'comunidades' | 'educate' | 'cursos' | 'oferta' | 'memoria'
  | 'f1' | 'f2' | 'detective' | 'f3' | 'f4' | 'revisar' | 'exito' | 'correo' | 'cierre' | 'fin';

const ETAPA_DE: Record<Paso, (typeof TALLER_ETAPAS)[number]['id']> = {
  apertura: 'apertura', comunidades: 'buscar', educate: 'buscar', cursos: 'buscar', oferta: 'votar', memoria: 'memoria',
  f1: 'formulario', f2: 'formulario', detective: 'detective', f3: 'formulario', f4: 'formulario', revisar: 'confirmar', exito: 'confirmar',
  correo: 'confirmar', cierre: 'cierre', fin: 'cierre',
};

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
function Ficha({ ciudad }: { ciudad: { name: string; dept: string } }) {
  const filas: [string, string][] = [
    ['Nombre', FICHA.nombre], ['Documento', `${FICHA.tipoDoc} ${FICHA.numeroDoc}`], ['Nacimiento', '14/05/1980'], ['Género', FICHA.genero],
    ['Correo', FICHA.correo], ['Teléfono', FICHA.telefono], ['Departamento', ciudad.dept], ['Municipio', ciudad.name],
    ['Cargo', FICHA.cargo], ['Escolaridad', FICHA.escolaridad], ['Licencia SST', FICHA.licencia],
    ['Empresa (razón social)', FICHA.razonSocial], ['NIT', FICHA.nit], ['Dirección', FICHA.direccion],
  ];
  return (
    <aside className="sim-ficha" aria-label="Ficha con datos ficticios de Doña Marleny">
      <b>📋 Ficha de Doña Marleny</b>
      <small>Datos ficticios para practicar</small>
      <dl>{filas.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </aside>
  );
}

export function PosipediaPanel() {
  const [paso, setPaso] = useState<Paso>('apertura');
  const [pistas, setPistas] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [orden, setOrden] = useState<string[]>([]);
  const [f, setF] = useState({
    accion: '', autoriza: false, tipoDoc: '', numeroDoc: '', buscado: false, nacimiento: '', genero: '',
    correo: '', correo2: '', telefono: '', depto: '', municipio: '', cargo: '', escolaridad: '', licencia: '',
    razonSocial: '', nit: '', direccion: '',
  });
  const [cierre, setCierre] = useState<Record<number, boolean>>({});
  const [revisado, setRevisado] = useState(false);
  const ciudad = useMemo(() => {
    const c = ALL_CITIES.find((x) => x.id === currentCity()) ?? ALL_CITIES[0];
    return { name: c.name.replace(' D.C.', ''), dept: c.id === 'bogota' ? 'Bogotá D.C.' : c.dept };
  }, []);
  const set = (k: keyof typeof f, v: string | boolean) => setF((o) => ({ ...o, [k]: v }));
  const ir = (p: Paso) => { setAviso(null); sfx('tick'); setPaso(p); };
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
    if (f.accion !== '50') return pista('Doña Marleny quiere el curso de 50 horas: elige «Curso Virtual 50 Horas en SG-SST» en la lista.');
    if (!f.autoriza) return pista('Lee la autorización de tratamiento de datos y, si estás de acuerdo, márcala para continuar.');
    ir('f2');
  };
  const buscar = () => {
    if (f.tipoDoc !== FICHA.tipoDoc) return pista('Primero elige el tipo de documento (está en la ficha).');
    if (!igual(f.numeroDoc, FICHA.numeroDoc, true)) return pista('Escribe el número de documento tal como aparece en la ficha, sin puntos.');
    set('buscado', true); sfx('success');
  };
  const val2 = () => {
    if (!f.buscado) return pista('Después de escribir el número de documento hay que pulsar «Buscar».');
    if (f.nacimiento !== FICHA.nacimiento) return pista('Revisa la fecha de nacimiento: 14 de mayo de 1980.');
    if (f.genero !== FICHA.genero) return pista('Completa el género según la ficha.');
    ir('detective');
  };
  const val3 = () => {
    if (!igual(f.correo, FICHA.correo)) return pista('Escribe el correo personal tal como está en la ficha.');
    if (!igual(f.correo2, f.correo)) return pista('La confirmación del correo debe ser exactamente igual. Revísala letra por letra.');
    if (!igual(f.telefono, FICHA.telefono, true)) return pista('Revisa el número de teléfono de la ficha.');
    if (f.depto !== ciudad.dept) return pista(`Elige el departamento: ${ciudad.dept}.`);
    if (!igual(f.municipio, ciudad.name)) return pista(`Escribe el municipio: ${ciudad.name}.`);
    if (!igual(f.cargo, FICHA.cargo)) return pista('El cargo es «Madre comunitaria».');
    if (f.escolaridad !== FICHA.escolaridad) return pista('Elige la escolaridad que dice la ficha.');
    if (f.licencia !== FICHA.licencia) return pista('¿Tiene licencia en SST? Según la ficha, no.');
    ir('f4');
  };
  const val4 = () => {
    if (!igual(f.razonSocial, FICHA.razonSocial)) return pista('Escribe la razón social de la ficha (la asociación a la que pertenece el hogar).');
    if (!igual(f.nit, FICHA.nit, true)) return pista('Revisa el NIT de la ficha.');
    if (!igual(f.direccion, FICHA.direccion)) return pista('Escribe la dirección de la ficha.');
    ir('revisar');
  };
  const Pasos = ({ n }: { n: number }) => (
    <ol className="sim-steps" aria-label="Secciones del formulario">
      {['Acción educativa', 'Información personal', 'Información de contacto', 'Información de la empresa'].map((t, i) => (
        <li key={t} className={i + 1 === n ? 'on' : i + 1 < n ? 'done' : ''}><span>{i + 1 < n ? '✓' : i + 1}</span>{t}</li>
      ))}
    </ol>
  );

  return (
    <Modal title="🎓 Taller: inscribirse en el curso de 50 horas del SG-SST (Posipedia)" onClose={closePanel} wide className="posipedia-modal">
      <div className="taller-etapas" aria-label="Etapas del taller">
        {TALLER_ETAPAS.map((e, i) => <span key={e.id} className={i === idxEtapa ? 'on' : i < idxEtapa ? 'done' : ''}>{e.titulo}<small>{e.min} min</small></span>)}
      </div>
      {aviso && <p className="warn-box" role="alert">💡 {aviso}</p>}

      {paso === 'apertura' && (
        <div className="taller-intro">
          <p className="big">«¿Me ayudas a inscribirme?»</p>
          <p>Doña Marleny es madre comunitaria y quiere hacer el <b>curso virtual de 50 horas del Sistema de Gestión de la Seguridad y Salud en el Trabajo (SG-SST)</b>. Hoy tú le vas a indicar <b>dónde entrar, qué elegir y cómo confirmar</b> su inscripción.</p>
          <div className="mapa-4">
            {[['1', 'Encontrar', 'Abre la oferta de 50 horas.'], ['2', 'Seleccionar', 'Elige la acción educativa.'], ['3', 'Completar', 'Ingresa los datos solicitados.'], ['4', 'Confirmar', 'Envía y revisa el correo.']].map(([n, t, d]) => (
              <div key={n}><b>{n}. {t}</b><small>{d}</small></div>
            ))}
          </div>
          <p className="note">Pregunta para el grupo: <i>¿Alguna vez han buscado un curso en Posipedia? ¿Qué recuerdan del primer clic?</i></p>
          <div className="actions"><button className="btn primary big" onClick={() => ir('comunidades')}>Empezar la práctica</button></div>
        </div>
      )}

      {paso === 'comunidades' && (
        <Navegador url="posipedia.com.co/comunidades">
          <p className="sim-instr">Paso 1. Estás en <b>Comunidades</b>. ¿Dónde se esconden los cursos? Busca en el menú.</p>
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
          <p className="sim-instr">Paso 2. Busca la <b>caja naranja</b> de cursos virtuales y pulsa su botón.</p>
          <div className="sim-cards">
            <div className="sim-card orange"><b>Cursos virtuales</b><span>Aprende a tu ritmo, desde el celular o el computador.</span><button className="sim-btn" onClick={() => ir('cursos')}>Explorar cursos virtuales</button></div>
            <div className="sim-card"><b>Eventos</b><span>Charlas y encuentros.</span><button className="sim-btn ghost" onClick={() => pista('Ahí hay eventos. Busca la caja naranja de cursos virtuales.')}>Ver eventos</button></div>
            <div className="sim-card"><b>Biblioteca</b><span>Guías y documentos.</span><button className="sim-btn ghost" onClick={() => pista('Ahí hay documentos. Busca la caja naranja de cursos virtuales.')}>Ver biblioteca</button></div>
          </div>
        </Navegador>
      )}

      {paso === 'cursos' && (
        <Navegador url="posipedia.com.co/cursos-virtuales">
          <p className="sim-instr">Paso 3. Ubica la categoría <b>«Cursos del SG-SST 20 horas y 50 horas»</b>. ¿Qué botón abre esa categoría?</p>
          <div className="sim-cards">
            {['Cursos del SG-SST 20 horas y 50 horas', 'Prevención de riesgos', 'Seguridad vial', 'Bienestar y salud mental'].map((c) => (
              <div key={c} className="sim-card"><b>{c}</b><button className="sim-btn" onClick={() => (c.startsWith('Cursos del SG-SST') ? ir('oferta') : pista('Esa categoría no es. Busca «Cursos del SG-SST 20 horas y 50 horas».'))}>Ver más</button></div>
            ))}
          </div>
        </Navegador>
      )}

      {paso === 'oferta' && (
        <Navegador url="posipedia.com.co/n-oferta-educativa-virtual">
          <p className="sim-instr">Votación: <b>¿20 horas o 50 horas?</b> (una mano para 20, dos para 50). Después, pulsa <b>Inscríbete</b> en el curso correcto.</p>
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

      {(paso === 'f1' || paso === 'f2' || paso === 'f3' || paso === 'f4' || paso === 'revisar') && (
        <div className="sim-form-wrap">
          <Navegador url="inscripcionvirtual.posipedia.com.co/inscripcion">
            <Pasos n={paso === 'f1' ? 1 : paso === 'f2' ? 2 : paso === 'f3' ? 3 : paso === 'f4' ? 4 : 5} />
            {paso === 'f1' && (
              <div className="sim-form">
                <h4>1. Acción educativa</h4>
                <label>Acción educativa
                  <select value={f.accion} onChange={(e) => set('accion', e.target.value)}>
                    <option value="">Seleccione…</option>
                    <option value="20">Cursos del SG-SST · Curso Virtual 20 Horas en SG-SST</option>
                    <option value="50">Cursos del SG-SST · Curso Virtual 50 Horas en SG-SST</option>
                  </select>
                </label>
                <div className="sim-legal">Autorización de tratamiento de datos personales: autorizo el uso de mis datos para la inscripción y el desarrollo de la acción educativa, de acuerdo con la política de tratamiento de datos de la entidad (Ley 1581 de 2012). <i>Texto de práctica: en la página real, léelo completo antes de aceptar.</i></div>
                <label className="check"><input type="checkbox" checked={f.autoriza} onChange={(e) => set('autoriza', e.target.checked)} /> Leí y acepto la autorización de tratamiento de datos</label>
                <div className="actions"><button className="sim-btn" onClick={val1}>Siguiente</button></div>
              </div>
            )}
            {paso === 'f2' && (
              <div className="sim-form">
                <h4>2. Información personal</h4>
                <label>Tipo de documento
                  <select value={f.tipoDoc} onChange={(e) => set('tipoDoc', e.target.value)}>
                    <option value="">Seleccione…</option>
                    {['Cédula de ciudadanía', 'Cédula de extranjería', 'Tarjeta de identidad', 'Pasaporte', 'Permiso por Protección Temporal'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </label>
                <div className="row-inline">
                  <label>Número de documento <input inputMode="numeric" value={f.numeroDoc} onChange={(e) => { set('numeroDoc', e.target.value); set('buscado', false); }} placeholder="Sin puntos" /></label>
                  <button className="sim-btn" onClick={buscar}>Buscar</button>
                </div>
                {f.buscado && (
                  <>
                    <label>Nombres y apellidos <input value={FICHA.nombre} readOnly /></label>
                    <p className="note">El sistema trae los nombres: revisa que estén bien escritos.</p>
                    <label>Fecha de nacimiento <input type="date" value={f.nacimiento} onChange={(e) => set('nacimiento', e.target.value)} /></label>
                    <label>Género
                      <select value={f.genero} onChange={(e) => set('genero', e.target.value)}>
                        <option value="">Seleccione…</option><option>Femenino</option><option>Masculino</option><option>Otro</option>
                      </select>
                    </label>
                  </>
                )}
                <div className="actions"><button className="sim-btn ghost" onClick={() => ir('f1')}>Anterior</button><button className="sim-btn" onClick={val2}>Siguiente</button></div>
              </div>
            )}
            {paso === 'f3' && (
              <div className="sim-form">
                <h4>3. Información de contacto</h4>
                <label>Correo personal <input type="email" value={f.correo} onChange={(e) => set('correo', e.target.value)} /></label>
                <label>Confirmar correo <input type="email" value={f.correo2} onChange={(e) => set('correo2', e.target.value)} onPaste={(e) => e.preventDefault()} /></label>
                <small className="muted">Escríbelo de nuevo (sin copiar y pegar): así se detectan los errores.</small>
                <label>Teléfono <input inputMode="tel" value={f.telefono} onChange={(e) => set('telefono', e.target.value)} /></label>
                <label>Departamento
                  <select value={f.depto} onChange={(e) => set('depto', e.target.value)}><option value="">Seleccione…</option>{DEPARTAMENTOS.map((d) => <option key={d}>{d}</option>)}</select>
                </label>
                <label>Municipio <input value={f.municipio} onChange={(e) => set('municipio', e.target.value)} /></label>
                <label>Cargo <input value={f.cargo} onChange={(e) => set('cargo', e.target.value)} /></label>
                <label>Escolaridad
                  <select value={f.escolaridad} onChange={(e) => set('escolaridad', e.target.value)}><option value="">Seleccione…</option>{['Primaria', 'Bachiller', 'Técnico', 'Tecnólogo', 'Profesional', 'Posgrado'].map((x) => <option key={x}>{x}</option>)}</select>
                </label>
                <label>¿Tiene licencia en SST?
                  <select value={f.licencia} onChange={(e) => set('licencia', e.target.value)}><option value="">Seleccione…</option><option>Sí</option><option>No</option></select>
                </label>
                <div className="actions"><button className="sim-btn ghost" onClick={() => ir('f2')}>Anterior</button><button className="sim-btn" onClick={val3}>Siguiente</button></div>
              </div>
            )}
            {paso === 'f4' && (
              <div className="sim-form">
                <h4>4. Información de la empresa</h4>
                <p className="note">Completa los campos que pida el formulario. Si no sabes los datos, pídeselos a tu asociación o entidad administradora.</p>
                <label>Razón social <input value={f.razonSocial} onChange={(e) => set('razonSocial', e.target.value)} /></label>
                <label>NIT <input inputMode="numeric" value={f.nit} onChange={(e) => set('nit', e.target.value)} /></label>
                <label>Dirección <input value={f.direccion} onChange={(e) => set('direccion', e.target.value)} /></label>
                <div className="actions"><button className="sim-btn ghost" onClick={() => ir('f3')}>Anterior</button><button className="sim-btn" onClick={val4}>Siguiente</button></div>
              </div>
            )}
            {paso === 'revisar' && (
              <div className="sim-form">
                <h4>Revisa y envía</h4>
                <ul className="sim-resumen">
                  <li><b>Curso:</b> Curso Virtual 50 Horas en SG-SST</li>
                  <li><b>Nombre:</b> {FICHA.nombre} · {f.tipoDoc} {f.numeroDoc}</li>
                  <li><b>Correo:</b> {f.correo}</li>
                  <li><b>Lugar:</b> {f.municipio}, {f.depto}</li>
                  <li><b>Empresa:</b> {f.razonSocial} · NIT {f.nit}</li>
                </ul>
                <label className="check"><input type="checkbox" checked={revisado} onChange={(e) => setRevisado(e.target.checked)} /> Verifiqué que los datos están correctos</label>
                <div className="actions"><button className="sim-btn ghost" onClick={() => ir('f4')}>Anterior</button><button className="sim-btn" onClick={() => (revisado ? (sfx('success'), ir('exito')) : pista('Antes de enviar, verifica los datos y marca la casilla.'))}>Enviar</button></div>
              </div>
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
            <button className="btn" onClick={() => { sfx('success'); setAviso(null); setPaso('f3'); }}>Al segundo le falta la «m» de «.com»: si el correo queda mal, no llega la confirmación ni el acceso al curso</button>
            <button className="btn" onClick={() => pista('El nombre «ana» está igual en los dos. Mira el final.')}>El nombre está mal escrito</button>
          </div>
        </div>
      )}

      {paso === 'exito' && (
        <Navegador url="inscripcionvirtual.posipedia.com.co/inscripcion">
          <div className="sim-exito">
            <div className="sim-check">✓</div>
            <h3>Registro Exitoso</h3>
            <p>Tu inscripción al Curso Virtual 50 Horas en SG-SST fue recibida. Revisa tu correo electrónico.</p>
            <p className="note">Señal 1: este mensaje en la pantalla.</p>
            <button className="sim-btn" onClick={() => ir('correo')}>Abrir el correo</button>
          </div>
        </Navegador>
      )}

      {paso === 'correo' && (
        <Navegador url="correo · bandeja de entrada">
          <div className="sim-inbox">
            <div className="sim-mail unread"><b>Bienvenida al Curso Virtual 50 Horas en SG-SST</b><span>Hola, MARLENY: tu inscripción quedó registrada. Aquí están tu usuario y el enlace de acceso al curso…</span></div>
            <div className="sim-mail"><b>Boletín del barrio</b><span>Jornada de vacunación el sábado…</span></div>
          </div>
          <p className="note">Señal 2: el correo de bienvenida con el acceso al curso. Si no llega, revisa la carpeta de correo no deseado (spam) y verifica que el correo quedó bien escrito.</p>
          <div className="actions"><button className="sim-btn" onClick={() => ir('cierre')}>Continuar</button></div>
        </Navegador>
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
            if (ok) terminar(); else pista('Son dos: el mensaje «Registro Exitoso» en la pantalla y el correo de bienvenida con el acceso al curso.');
          }}>Comprobar</button></div>
          <p className="note">Cambien de rol: una pregunta y la otra explica qué buscar en el mensaje de bienvenida.</p>
        </div>
      )}

      {paso === 'fin' && (
        <div className="taller-intro">
          <p className="big">🎉 ¡Doña Marleny quedó inscrita!</p>
          <p>Lo lograste {pistas === 0 ? 'sin pistas' : `con ${pistas} pista${pistas === 1 ? '' : 's'}`}. Ganaste la insignia <b>{BADGES.posipedia}</b>.</p>
          <p>Ahora hazlo de verdad, con tus propios datos, en la página oficial:</p>
          <div className="menu-col">
            <a className="btn" href={POSIPEDIA_LINKS.comunidades} target="_blank" rel="noopener noreferrer">1. Abrir Comunidades en Posipedia ↗</a>
            <a className="btn" href={POSIPEDIA_LINKS.oferta} target="_blank" rel="noopener noreferrer">2. Abrir la oferta educativa virtual ↗</a>
            <a className="btn primary" href={POSIPEDIA_LINKS.inscripcion} target="_blank" rel="noopener noreferrer">3. Abrir el formulario oficial de inscripción ↗</a>
          </div>
          <div className="actions">
            <button className="btn" onClick={descargarGuia}>⬇ Descargar guía paso a paso (para imprimir)</button>
            <button className="btn" onClick={() => { setPaso('apertura'); setPistas(0); setOrden([]); setCierre({}); setRevisado(false); setF((o) => ({ ...o, accion: '', autoriza: false, tipoDoc: '', numeroDoc: '', buscado: false, nacimiento: '', genero: '', correo: '', correo2: '', telefono: '', depto: '', municipio: '', cargo: '', escolaridad: '', licencia: '', razonSocial: '', nit: '', direccion: '' })); }}>Practicar otra vez</button>
            <button className="btn primary" onClick={closePanel}>Volver al hogar comunitario</button>
          </div>
          <p className="fine">Práctica educativa de Vivir Seguros. La plataforma real puede cambiar sus botones o campos: sigue siempre lo que indique la página oficial.</p>
        </div>
      )}
    </Modal>
  );
}

/** Guía imprimible para llevar al taller o entregar a las participantes. */
function descargarGuia() {
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Guía: inscripción al curso de 50 horas SG-SST</title>
<style>body{font-family:system-ui,sans-serif;max-width:780px;margin:24px auto;padding:0 16px;color:#1b2a24;line-height:1.5}h1{color:#008330;font-size:1.6em}h2{margin-top:1.4em;font-size:1.15em;border-bottom:2px solid #008330}li{margin:.35em 0}.box{background:#f1f8f3;border-left:4px solid #008330;padding:10px 14px;margin:12px 0}small{color:#555}a{color:#0b5394}</style></head><body>
<h1>Inscripción al curso virtual de 50 horas del SG-SST en Posipedia</h1>
<p>Guía del taller para madres comunitarias · Vivir Seguros</p>
<div class="box"><b>Objetivo:</b> inscribirse al curso virtual de 50 horas del Sistema de Gestión de la Seguridad y Salud en el Trabajo (SG-SST).<br><b>Ruta:</b> Encontrar → Seleccionar → Completar → Confirmar.</div>
<h2>1. Encontrar el curso</h2><ol><li>Abre Posipedia: <a href="${POSIPEDIA_LINKS.comunidades}">${POSIPEDIA_LINKS.comunidades}</a></li><li>En el menú, entra en <b>Edúcate</b>.</li><li>En la caja naranja de cursos virtuales pulsa <b>Explorar cursos virtuales</b>.</li><li>Busca la categoría <b>Cursos del SG-SST 20 horas y 50 horas</b> y pulsa <b>Ver más</b>.</li><li>En la oferta educativa (<a href="${POSIPEDIA_LINKS.oferta}">${POSIPEDIA_LINKS.oferta}</a>) ubica <b>Curso Virtual 50 Horas en SG-SST</b> y pulsa <b>Inscríbete</b>.</li></ol>
<h2>2. Completar el formulario (en este orden)</h2><ol><li><b>Acción educativa:</b> elige la opción de 50 horas. Lee la autorización de datos y, si estás de acuerdo, acéptala. Pulsa Siguiente.</li><li><b>Información personal:</b> elige el tipo de documento, escribe el número y pulsa <b>Buscar</b>. Revisa nombres, fecha de nacimiento y género. Pulsa Siguiente.</li><li><b>Información de contacto:</b> escribe y confirma tu correo personal (¡deben ser iguales!). Agrega teléfono, departamento, municipio, cargo, escolaridad y licencia SST, según corresponda. Pulsa Siguiente.</li><li><b>Información de la empresa:</b> razón social, NIT y dirección (pídelos a tu asociación o entidad administradora si no los tienes).</li></ol>
<p>Formulario oficial: <a href="${POSIPEDIA_LINKS.inscripcion}">${POSIPEDIA_LINKS.inscripcion}</a></p>
<h2>3. Enviar y confirmar</h2><ol><li>Verifica los datos y pulsa <b>Enviar</b>.</li><li>Busca en la pantalla el mensaje <b>Registro Exitoso</b>.</li><li>Revisa tu correo: llega un <b>mensaje de bienvenida</b> con el acceso al curso (mira también en correo no deseado).</li></ol>
<div class="box"><b>Pregunta para cerrar:</b> ¿qué dos señales te confirman que completaste la inscripción?<br><small>Respuesta: el mensaje «Registro Exitoso» en pantalla y el correo de bienvenida con el acceso al curso.</small></div>
<p><small>La plataforma oficial puede cambiar sus botones o campos; sigue siempre las indicaciones de la página oficial. Material educativo de Vivir Seguros.</small></p>
</body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'guia-inscripcion-curso-50-horas-sgsst.html';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
