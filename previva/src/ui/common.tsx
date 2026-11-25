import { useEffect, useState, type ReactNode } from 'react';
import { BRAND } from '../game/brand';
import { useGame } from '../game/store';
import { world } from '../game/world';
import { Portrait } from './Portrait';
import type { HumanLook } from '../scene/Human';

/** Logo oficial (si existe en public/brand). Sin logo: nombre en texto plano, nunca un logo redibujado. */
export function BrandLogo({ variant = 'light', height = 40 }: { variant?: 'light' | 'dark'; height?: number }) {
  const [ok, setOk] = useState(true);
  const src = variant === 'light' ? BRAND.logoLight : BRAND.logoDark;
  if (!ok) return <span className={'wordmark ' + variant} style={{ fontSize: height * 0.45 }}>Vivir Seguros</span>;
  const img = <img src={src} alt="Vivir Seguros" style={{ height, width: 'auto', objectFit: 'contain', display: 'block' }} onError={() => setOk(false)} />;
  return variant === 'dark' ? <span className="logo-chip">{img}</span> : img;
}

export function Modal({ title, children, onClose, wide, footer, className, side }: { title: string; children: ReactNode; onClose?: () => void; wide?: boolean; footer?: ReactNode; className?: string; side?: boolean }) {
  useEffect(() => {
    const el = document.querySelector('.modal-body') as HTMLElement | null;
    el?.focus();
  }, [title]);
  return (
    <div className={'modal-backdrop' + (side ? ' side' : '')} role="dialog" aria-modal="true" aria-label={title}>
      <div className={'modal ' + (wide ? 'wide ' : '') + (side ? 'side ' : '') + (className ?? '')}>
        <header className="modal-head">
          <h2>{title}</h2>
          {onClose && <button className="icon-btn" onClick={onClose} aria-label="Cerrar">✕</button>}
        </header>
        <div className="modal-body" tabIndex={-1}>{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>
  );
}

export function closePanel() {
  useGame.getState().openPanel(null);
}

export function DialogBox() {
  const dialog = useGame((s) => s.dialog);
  const advance = useGame((s) => s.advanceDialog);
  const [typed, setTyped] = useState(0);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const text = dialog ? dialog.lines[dialog.idx] : '';
  useEffect(() => {
    setTyped(reduced ? 9999 : 0);
    if (reduced || !text) return;
    const id = setInterval(() => setTyped((t) => (t >= text.length ? (clearInterval(id), t) : t + 2)), 16);
    return () => clearInterval(id);
  }, [text, reduced]);
  // avance automático según el tiempo de lectura (no bloquea el juego)
  useEffect(() => {
    const isLast = !!dialog && dialog.idx >= dialog.lines.length - 1;
    if (!dialog || typed < text.length || (isLast && dialog.choices)) return;
    const t = setTimeout(() => useGame.getState().advanceDialog(), Math.min(9000, 1800 + text.length * 45));
    return () => clearTimeout(t);
  }, [typed >= text.length, dialog?.idx, dialog?.lines, text]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!dialog) return null;
  const last = dialog.idx >= dialog.lines.length - 1;
  const done = typed >= text.length;
  const look = (world.talkTarget ? world.talkLook : null) as HumanLook | null;
  const onNext = () => (done ? advance() : setTyped(9999));
  return (
    <div className="dialog" role="dialog" aria-live="polite" aria-label={`Conversación con ${dialog.speaker}`}>
      <div className="dialog-portrait"><Portrait look={look ?? (dialog.speaker === 'VIVA' ? VIVA_PORTRAIT : null)} talking={!done} size={58} /></div>
      <div className="dialog-main">
        <div className="dialog-speaker">
          <b>{dialog.speaker}</b>{dialog.role && <span className="role">{dialog.role}</span>}
          <span className="dialog-progress" aria-label={`Mensaje ${dialog.idx + 1} de ${dialog.lines.length}`}>
            {dialog.lines.map((_, i) => <i key={i} className={i <= dialog.idx ? 'on' : ''} />)}
          </span>
        </div>
        <p className="dialog-text" onClick={onNext}>{text.slice(0, typed)}<span className="sr-only">{text.slice(typed)}</span></p>
        <div className="dialog-actions">
          {last && dialog.choices && done ? (
            <div className="choices">
              {dialog.choices.map((c, i) => <button key={i} className="choice" onClick={c.action}><span className="num">{i + 1}</span>{c.text}</button>)}
            </div>
          ) : (
            <button className="btn primary sm" onClick={onNext} autoFocus>{last ? 'Cerrar' : 'Continuar'} <kbd>E</kbd></button>
          )}
          <button className="x" onClick={() => { const d = useGame.getState().dialog; useGame.getState().closeDialog(); if (d?.onDone && !d.choices) d.onDone(); }} aria-label="Cerrar conversación">✕</button>
        </div>
      </div>
    </div>
  );
}

const VIVA_PORTRAIT: HumanLook = { body: 'f', outfit: 'asesor', shirt: '#ffffff', jacket: '#00602a', hair: '#2b1d14', hairStyle: 'recogido', skin: '#c99572', badge: true };

const TOAST_ICON: Record<string, string> = { badge: '🏅', ok: '✔', warn: '⚠', info: 'ℹ' };
export function Toasts() {
  const toasts = useGame((s) => s.toasts);
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={'toast ' + t.kind}>
          <span className="toast-icon" aria-hidden>{TOAST_ICON[t.kind]}</span>
          <div><small>{t.kind === 'badge' ? 'Logro desbloqueado' : t.kind === 'ok' ? 'Progreso' : t.kind === 'warn' ? 'Atención' : 'Misión'}</small><div>{t.text.replace(/^Insignia obtenida: /, '')}</div></div>
        </div>
      ))}
    </div>
  );
}

const TIPS = [
  'Consejo: la jerarquía de controles empieza por eliminar el peligro; los EPP son el último recurso.',
  'Consejo: un seguro puede ayudar con consecuencias económicas, pero nunca reemplaza la prevención.',
  'Consejo: no todo lo que inspecciones es un peligro. Reconocer buenas prácticas también suma.',
  'Consejo: la ARL es obligatoria para los trabajadores y no exime al empleador de su SG-SST.',
  'Consejo: el SOAT atiende a las víctimas de accidentes de tránsito; no cubre los daños del vehículo.',
];

export function LoadingScreen() {
  const loading = useGame((s) => s.loading);
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  if (!loading.active) return null;
  return (
    <div className="loading" role="status" aria-live="polite">
      <div className="loading-card">
        <BrandLogo variant="light" height={46} />
        <h3>{loading.label}</h3>
        <div className="bar"><div style={{ width: `${Math.round(loading.progress * 100)}%` }} /></div>
        <p className="muted">{tip}</p>
      </div>
    </div>
  );
}
