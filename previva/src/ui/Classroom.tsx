import { useState, useEffect } from 'react';
import { useAuth } from '../game/auth';
import { lessons } from '../game/campus';
import type { Round, Session } from '../game/rooms';
import { openPrintable, downloadHtml } from '../game/report';
import { Drill } from './Academia';

const clean = (s: string) => s.replace(/[^a-zA-Z0-9 ]/g, '').slice(0, 24);
const code = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join(
    '',
  );
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const headers = ['Equipo', 'Puntos', 'Revisar', 'Segundos'];
const cells = (r: Round) => [r.alias, String(r.score), r.errors || 'Sin errores', String(r.seconds)];
function sheet(rows: Round[]) {
  const xml =
    '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Previva"><Table>' +
    [headers, ...rows.map(cells)]
      .map(
        (row, i) =>
          '<Row>' +
          row
            .map(
              (v, j) =>
                '<Cell><Data ss:Type="' +
                (i && (j === 1 || j === 3) ? 'Number' : 'String') +
                '">' +
                esc(v) +
                '</Data></Cell>',
            )
            .join('') +
          '</Row>',
      )
      .join('') +
    '</Table></Worksheet></Workbook>';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([xml], { type: 'application/vnd.ms-excel' }));
  a.download = 'Resultados-Previva.xml';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function print(rows: Round[], title: string, certificate = false) {
  const html =
    '<!doctype html><html lang="es"><meta charset="utf-8"><title>Vivir Seguros · Previva</title><style>body{font:18px system-ui;color:#14403a}section{padding:5%;border:5px solid #19755a;margin:15px;text-align:center}section+section{break-before:page}table{width:100%}td{padding:8px;border-bottom:1px solid #ddd}@media print{button{display:none}}</style><button onclick="window.print()">Imprimir / Guardar PDF</button>' +
    (certificate
      ? rows
          .map(
            (r) =>
              '<section><h2>VIVIR SEGUROS · PREVIVA</h2><h1>Constancia de participación</h1><h2>' +
              esc(r.alias) +
              '</h2><p>Participó en la actividad educativa «' +
              esc(title) +
              '».</p><p>' +
              new Date().toLocaleDateString('es-CO') +
              '</p><small>Actividad simulada. Sin acreditación profesional.</small></section>',
          )
          .join('')
      : '<h1>' +
        esc(title) +
        '</h1><table>' +
        [headers, ...rows.map(cells)]
          .map((row) => '<tr>' + row.map((v) => '<td>' + esc(v) + '</td>').join('') + '</tr>')
          .join('') +
        '</table>') +
    '</html>';
  if (!openPrintable(html)) downloadHtml('Previva-aula.html', html);
}
export function Classroom({ webgl }: { webgl: boolean }) {
  const online = useAuth((s) => !!s.user) && import.meta.env.VITE_PREVIVA_AULA === '1';
  const [session, set] = useState<Session>({ lesson: lessons[0].id, seconds: 120, code: '' });
  const [rows, save] = useState<Round[]>([]);
  const [mode, select] = useState<'setup' | 'local' | 'host' | 'guest'>('setup');
  const [alias, who] = useState('');
  const [playing, start] = useState(0);
  const [message, notify] = useState('');
  const [busy, wait] = useState(false);
  const [sent, mark] = useState(false);
  const l = lessons.find((x) => x.id === session.lesson)!;
  const ordered = [...rows].sort((a, b) => b.score - a.score || a.seconds - b.seconds);
  useEffect(() => {
    if (mode !== 'host') return;
    let off: (() => void) | undefined,
      alive = true;
    import('../game/rooms')
      .then((m) => {
        if (alive) off = m.watch(session.code, save, () => notify('Sala caducada o sin permiso de lectura.'));
      })
      .catch(() => notify('Conexión no disponible.'));
    return () => {
      alive = false;
      off?.();
    };
  }, [mode, session.code]);
  async function connect(action: 'join' | 'host' | 'send') {
    wait(true);
    notify('');
    try {
      const api = await import('../game/rooms');
      if (action === 'join') {
        set(await api.joinLive(session.code));
        select('guest');
      }
      if (action === 'host') {
        const s = { ...session, code: code() };
        await api.createLive(s);
        set(s);
        select('host');
      }
      if (action === 'send') {
        await api.submit(session.code, rows[0]);
        mark(true);
        notify('Resultado enviado.');
      }
    } catch {
      notify(
        'No se pudo conectar. Revisa el código, la vigencia y la configuración del aula. Solo se admite un envío por cuenta.',
      );
    } finally {
      wait(false);
    }
  }
  if (playing)
    return (
      <Drill
        lesson={l}
        webgl={webgl}
        seconds={session.seconds}
        back={() => {
          start(0);
          who('');
        }}
        onFinish={(score, errors) => {
          save((old) => [
            ...old,
            {
              alias: alias.trim(),
              score,
              errors: errors.join(', '),
              seconds: Math.min(session.seconds, Math.floor((Date.now() - playing) / 1000)),
            },
          ]);
        }}
      />
    );
  return (
    <>
      <h3>Campeonato de prevención</h3>
      {mode === 'setup' ? (
        <>
          <p>
            Elige un caso y reúne a los equipos. En el modo por turnos comparten este dispositivo. Descarga la
            tabla antes de cambiar de sección o salir.
          </p>
          <div className="lab-row">
            <select
              aria-label="Caso del aula"
              value={session.lesson}
              onChange={(e) => set({ ...session, lesson: e.target.value })}
            >
              {lessons.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
            </select>
            <select
              aria-label="Duración"
              value={session.seconds}
              onChange={(e) => set({ ...session, seconds: +e.target.value })}
            >
              {[60, 120, 180, 300].map((n) => (
                <option key={n} value={n}>
                  {n / 60} min
                </option>
              ))}
            </select>
            <button
              className="btn primary"
              onClick={() => {
                select('local');
                notify('');
              }}
            >
              Jugar por turnos
            </button>
          </div>
          {online && (
            <>
              <p>
                Salas de una hora. Solo se muestran al anfitrión los primeros 100 resultados consultados. Usa alias
                sin datos personales.
              </p>
              <div className="lab-row">
                <button className="btn" disabled={busy} onClick={() => connect('host')}>
                  Crear sala en línea
                </button>
                <input
                  placeholder="Código de 10 caracteres"
                  value={session.code}
                  onChange={(e) =>
                    set({ ...session, code: clean(e.target.value).toUpperCase().trim().slice(0, 10) })
                  }
                />
                <button
                  className="btn"
                  disabled={busy || session.code.length !== 10}
                  onClick={() => connect('join')}
                >
                  Unirme
                </button>
              </div>
            </>
          )}
        </>
      ) : (
        <>
          <p>
            <b>{l.title}</b> · {session.seconds} segundos {mode !== 'local' && ' · Sala ' + session.code}
          </p>
          {(mode === 'local' || (mode === 'guest' && !rows.length)) && (
            <div className="lab-row">
              <input
                aria-label="Alias"
                placeholder="Alias sin datos personales"
                value={alias}
                onChange={(e) => who(clean(e.target.value))}
              />
              <button className="btn primary" disabled={!alias.trim()} onClick={() => start(Date.now())}>
                Iniciar turno
              </button>
            </div>
          )}
          {rows.length > 0 && (
            <>
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      {headers.map((x) => (
                        <th key={x}>{x}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ordered.map((r, i) => (
                      <tr key={i}>
                        {cells(r).map((v, j) => (
                          <td key={j}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                {['Prevención', 'Protección', 'Verificación', 'Tiempo']
                  .map((x) => x + ' · ' + rows.filter((r) => r.errors.includes(x)).length)
                  .join(' / ')}{' '}
                errores.
              </p>
              {mode === 'guest' ? (
                <>
                  <p>
                    Al enviar se guardan en Firebase el identificador de tu cuenta, alias, puntaje, errores y
                    tiempo. El docente recibe la tabla de resultados.
                  </p>
                  <button className="btn primary" disabled={busy || sent} onClick={() => connect('send')}>
                    Enviar mi resultado
                  </button>
                </>
              ) : (
                <div className="lab-row">
                  <button className="btn" onClick={() => sheet(ordered)}>
                    Excel XML
                  </button>
                  <button className="btn" onClick={() => print(ordered, l.title)}>
                    Informe PDF
                  </button>
                  <button className="btn" onClick={() => print(ordered, l.title, true)}>
                    Constancias de participación
                  </button>
                </div>
              )}
            </>
          )}
          <button
            className="btn"
            onClick={() => {
              select('setup');
              save([]);
              who('');
              mark(false);
              notify('');
            }}
          >
            Salir y limpiar tabla local
          </button>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </>
  );
}
