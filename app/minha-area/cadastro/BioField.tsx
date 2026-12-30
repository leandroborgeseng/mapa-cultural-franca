'use client';
import { useState } from 'react';
import { BIO_MIN, bioCounterLabel } from '@/lib/cadastro-ui';

export default function BioField({ defaultValue = '' }: { defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue);
  const label = bioCounterLabel(value.trim().length, BIO_MIN);
  const ok = value.trim().length >= BIO_MIN;

  return (
    <label className="f">
      Sobre você e seu trabalho
      <span className="hint">Conte sua trajetória, há quanto tempo atua em Franca e onde já se apresentou. Mínimo de {BIO_MIN} caracteres.</span>
      <textarea
        className="input"
        name="bio"
        value={value}
        maxLength={1500}
        rows={7}
        onChange={(e) => setValue(e.target.value)}
        aria-describedby="bio-counter"
      />
      <span
        id="bio-counter"
        className="hint"
        aria-live="polite"
        style={{ fontWeight: 600, color: ok ? 'var(--ok-ink)' : 'var(--muted)' }}
      >
        {label}
      </span>
    </label>
  );
}
