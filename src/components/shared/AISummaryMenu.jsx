import { useMemo, useState } from 'react';
import { ChevronDown, Copy, ExternalLink, Sparkles } from 'lucide-react';

const STORAGE_KEY = 'cip-year-summary-ai-provider';
const PROVIDERS = [
  { id: 'chatgpt-web', label: 'ChatGPT website', detail: 'Recommended · opens with the short prompt and source link' },
  { id: 'chatgpt-app', label: 'ChatGPT app', detail: 'Open Codex with the short prompt and source link' },
  { id: 'gemini', label: 'Open in Gemini', detail: 'Copy the short prompt, then open Gemini' },
  { id: 'claude', label: 'Open in Claude', detail: 'Start a Claude chat with the short prompt' },
  { id: 'perplexity', label: 'Open in Perplexity', detail: 'Start a Perplexity search with the short prompt' },
];

export default function AISummaryMenu({ sourceUrl, scopeLabel = 'the Council Innovation Platform', councilSpecific = false }) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [lastUsed, setLastUsed] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEY) || ''; } catch { return ''; }
  });
  const options = useMemo(() => lastUsed
    ? [...PROVIDERS].sort((a, b) => Number(b.id === lastUsed) - Number(a.id === lastUsed))
    : PROVIDERS, [lastUsed]);

  const freshSourceUrl = (() => {
    try {
      const url = new URL(sourceUrl);
      url.searchParams.set('_fresh', String(Date.now()));
      return url.toString();
    } catch { return sourceUrl; }
  })();
  const focus = councilSpecific
    ? 'Focus only on this council. Cover initiative outcomes and progress, pending work, useful lessons, data gaps, and practical priorities for next year. Do not compare it with other councils.'
    : 'Cover outcomes, useful cross-council patterns, pending work, data gaps, and practical priorities for next year.';
  const prompt = `Create a balanced, evidence-based year-end summary for ${scopeLabel}. Use the public plain-text source as the detailed report data: ${freshSourceUrl}. ${focus} Use only facts in that source, do not invent details or judge impact from scores alone, and keep the source in context for follow-up questions. If you cannot open the source, tell me so instead of guessing.`;

  async function choose(providerId) {
    setOpen(false);
    setLastUsed(providerId);
    try { localStorage.setItem(STORAGE_KEY, providerId); } catch { /* storage can be disabled */ }
    const encoded = encodeURIComponent(prompt);
    if (providerId === 'gemini') {
      window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
      let copied = false;
      try {
        await navigator.clipboard.writeText(prompt);
        copied = true;
      } catch {
        const field = document.createElement('textarea');
        field.value = prompt;
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        copied = document.execCommand('copy');
        field.remove();
      }
      setNotice(copied ? 'Prompt copied. Paste it into the Gemini chat.' : 'Clipboard access was blocked; copy the prompt from the AI menu again.');
      return;
    }
    const target = providerId === 'chatgpt-web'
      ? `https://chatgpt.com/?q=${encoded}`
      : providerId === 'chatgpt-app'
        ? `codex://new?prompt=${encoded}`
        : providerId === 'claude'
          ? `https://claude.ai/new?q=${encoded}`
          : `https://www.perplexity.ai/search?s=o&q=${encoded}`;
    window.open(target, '_blank', 'noopener,noreferrer');
  }

  return <div className="relative">
    <button type="button" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-haspopup="menu" className="inline-flex items-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-sm font-semibold text-background hover:opacity-90">
      <Sparkles size={16} /> Year summary with AI <ChevronDown size={14} />
    </button>
    {open && <div role="menu" aria-label="Choose AI summary provider" className="absolute right-0 top-full z-40 mt-2 w-[min(350px,calc(100vw-2rem))] rounded-xl border border-border bg-card p-1.5 shadow-xl">
      {options.map(provider => <button type="button" role="menuitem" key={provider.id} onClick={() => choose(provider.id)} className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-muted">
        <span className="mt-0.5 text-muted-foreground">{provider.id === 'gemini' ? <Copy size={15} /> : <ExternalLink size={15} />}</span>
        <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2 text-sm font-medium">{provider.label}{provider.id === 'chatgpt-web' && <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-emerald-800">Recommended</span>}{provider.id === lastUsed && <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Last used</span>}</span><span className="mt-0.5 block text-xs text-muted-foreground">{provider.detail}</span></span>
      </button>)}
    </div>}
    {notice && <p role="status" className="absolute right-0 top-full z-30 mt-2 w-80 rounded-lg border border-border bg-card p-2 text-xs text-muted-foreground shadow-lg">{notice}</p>}
  </div>;
}
