'use client';
import { useState } from 'react';

export default function ShareButton({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    if (navigator.share) {
      try { await navigator.share({ title, url }); return; } catch { /* cancelado */ }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      prompt('Copie o link:', url);
    }
  }
  return (
    <button type="button" className="btn btn-outline" onClick={share} aria-live="polite">
      {copied ? 'Link copiado!' : 'Compartilhar'}
    </button>
  );
}
