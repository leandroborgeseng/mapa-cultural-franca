'use client';
import { useState } from 'react';
import { LANG_LIMIT, LANG_LIMIT_MSG, languageLimitReached } from '@/lib/cadastro-ui';

type Lang = { id: number; name: string };

export default function LanguagePicker({
  languages,
  defaultSelected = [],
}: {
  languages: Lang[];
  defaultSelected?: number[];
}) {
  const [selected, setSelected] = useState<number[]>(defaultSelected);
  const atLimit = languageLimitReached(selected.length);

  function toggle(id: number, checked: boolean) {
    setSelected((prev) => {
      if (checked) {
        if (prev.includes(id) || prev.length >= LANG_LIMIT) return prev;
        return [...prev, id];
      }
      return prev.filter((x) => x !== id);
    });
  }

  return (
    <fieldset>
      <legend>Linguagens (até {LANG_LIMIT})</legend>
      <div className="row-sm">
        {languages.map((l) => {
          const isOn = selected.includes(l.id);
          const disabled = atLimit && !isOn;
          return (
            <label key={l.id} className={`pillcheck${disabled ? ' is-disabled' : ''}`} aria-disabled={disabled || undefined}>
              <input
                type="checkbox"
                name="languages"
                value={l.id}
                checked={isOn}
                disabled={disabled}
                onChange={(e) => toggle(l.id, e.target.checked)}
              />
              {l.name}
            </label>
          );
        })}
      </div>
      {atLimit && (
        <p className="hint" role="status" style={{ marginTop: 8, color: 'var(--warn-ink)', fontWeight: 600 }}>
          {LANG_LIMIT_MSG}
        </p>
      )}
    </fieldset>
  );
}
