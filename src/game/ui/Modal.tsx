import type { ReactNode } from 'react';
import { audio } from '../audio';
import { store } from '../store';

export function Modal({
  children,
  tone = 'paper',
  title,
  eyebrow,
  wide,
  onClose,
}: {
  children: ReactNode;
  tone?: 'paper' | 'terminal' | 'dark';
  title?: ReactNode;
  eyebrow?: ReactNode;
  wide?: boolean | 'xl';
  onClose?: () => void;
}) {
  const close = () => {
    audio.sfx('close');
    onClose ? onClose() : store.close();
  };
  return (
    <div className="tb-modal-wrap" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div className={`tb-modal tb-${tone} ${wide === 'xl' ? 'tb-xl' : wide ? 'tb-wide' : ''}`} role="dialog" aria-modal="true">
        <button className="tb-x" onClick={close} aria-label="Close">
          ✕
        </button>
        {eyebrow && <p className="tb-eyebrow">{eyebrow}</p>}
        {title && <h2 className="tb-title">{title}</h2>}
        {children}
      </div>
    </div>
  );
}
