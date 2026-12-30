'use client';
import { useId, useState } from 'react';
import { maskDocInput, validateDocInput } from '@/lib/cadastro-ui';

export default function DocField({ defaultValue = '' }: { defaultValue?: string }) {
  const errId = useId();
  const [value, setValue] = useState(() => (defaultValue ? maskDocInput(defaultValue) : ''));
  const [touched, setTouched] = useState(false);
  const check = validateDocInput(value);
  const showErr = touched && !check.ok;

  return (
    <label className="f">
      CPF ou CNPJ <span className="hint">Não aparece no site. Serve para a Secretaria confirmar a identidade e evitar cadastros duplicados.</span>
      <input
        className="input"
        name="doc"
        value={value}
        inputMode="numeric"
        autoComplete="off"
        maxLength={18}
        required
        placeholder="000.000.000-00"
        aria-invalid={showErr || undefined}
        aria-describedby={showErr ? errId : undefined}
        onChange={(e) => setValue(maskDocInput(e.target.value))}
        onBlur={() => setTouched(true)}
      />
      {showErr && (
        <span id={errId} className="field-error" role="alert">
          {check.message}
        </span>
      )}
    </label>
  );
}
