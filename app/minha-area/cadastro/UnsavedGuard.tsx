'use client';
import { useEffect } from 'react';

const MSG = 'Há alterações que ainda não foram salvas. Deseja sair sem salvar?';

/**
 * Avisa ao sair com alterações não salvas (beforeunload + links internos com data-unsaved-guard).
 * O formulário marca dirty em qualquer input/change dentro de [data-draft-form].
 */
export default function UnsavedGuard({ draftSavedLabel }: { draftSavedLabel?: string | null }) {
  useEffect(() => {
    const form = document.querySelector<HTMLFormElement>('[data-draft-form]');
    if (!form) return;
    let dirty = false;

    const mark = () => {
      dirty = true;
    };
    const clear = () => {
      dirty = false;
    };

    form.addEventListener('input', mark);
    form.addEventListener('change', mark);
    form.addEventListener('submit', clear);

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = MSG;
      return MSG;
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      const a = t?.closest?.('a[data-unsaved-guard]') as HTMLAnchorElement | null;
      if (!a || !dirty) return;
      if (!window.confirm(MSG)) {
        e.preventDefault();
        e.stopPropagation();
      } else {
        dirty = false;
      }
    };
    document.addEventListener('click', onClick, true);

    return () => {
      form.removeEventListener('input', mark);
      form.removeEventListener('change', mark);
      form.removeEventListener('submit', clear);
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, []);

  if (!draftSavedLabel) return null;
  return (
    <div className="ok" role="status" aria-live="polite">
      {draftSavedLabel}
    </div>
  );
}
