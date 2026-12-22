import { useEffect, useMemo, useState } from 'react';
import { getAllCouncilsData, getHocSections, saveHocSections } from '../lib/dataStore';
import { COUNCILS_DATA, CURRENT_ACADEMIC_YEAR } from '../lib/mockData';
import Navbar from '../components/layout/Navbar';
import { ExternalLink, Plus, Save, Trash2, Loader2, ChevronRight, Sparkles, Copy } from 'lucide-react';
import { Link } from 'react-router-dom';

const emptySection = () => ({ id: crypto.randomUUID(), title: '', content: '' });
const AI_PROVIDER_STORAGE_KEY = 'cip-hoc-year-summary-ai-provider';
const AI_PROVIDERS = [
  { id: 'gemini', label: 'Open in Gemini', detail: 'Copy the complete prompt, then open Gemini' },
  { id: 'chatgpt', label: 'ChatGPT app', detail: 'Open the Codex app with the prompt' },
  { id: 'claude', label: 'Open in Claude', detail: 'Start a Claude chat with the prompt' },
  { id: 'perplexity', label: 'Open in Perplexity', detail: 'Start a Perplexity search with the prompt' },
];

export default function HocDashboard({ session }) {
  const [data, setData] = useState({});
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [aiMenuOpen, setAiMenuOpen] = useState(false);
  const [lastAiProvider, setLastAiProvider] = useState(() => {
    try { return localStorage.getItem(AI_PROVIDER_STORAGE_KEY) || ''; } catch { return ''; }
  });

  useEffect(() => {
    let active = true;
    Promise.all([getAllCouncilsData(), getHocSections(session?.token)])
      .then(([councilData, hocSections]) => {
        if (!active) return;
        setData(councilData || {});
        setSections(Array.isArray(hocSections) ? hocSections : []);
      })
      .catch(error => setNotice(error.message || 'Could not load the council overview.'))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [session?.token]);

  const councils = useMemo(() => COUNCILS_DATA.map(council => {
    const councilData = data[council.id] || {};
    const initiatives = councilData.initiatives || [];
    return {
      ...council,
      iconUrl: councilData.info?.iconUrl || council.iconUrl || '',
      score: councilData.impactScore ?? councilData.info?.impactScore ?? 0,
      initiatives: initiatives.length,
      pending: initiatives.filter(item => String(item.status).toLowerCase() === 'pending').length,
      approved: initiatives.filter(item => String(item.status).toLowerCase() === 'approved').length,
      successful: initiatives.filter(item => item.isSuccessful === true || item.isSuccessful === 1 || item.isSuccessful === '1').length,
    };
  }), [data]);

  const yearSummary = useMemo(() => {
    const initiatives = [];
    councils.forEach(council => {
      (data[council.id]?.initiatives || []).forEach(item => initiatives.push({ ...item, councilName: council.name }));
    });
    const pending = initiatives.filter(item => String(item.status).toLowerCase() === 'pending').length;
    const approved = initiatives.filter(item => String(item.status).toLowerCase() === 'approved').length;
    const successful = initiatives.filter(item => item.isSuccessful === true || item.isSuccessful === 1 || item.isSuccessful === '1').length;
    const lines = [
      `# Council Innovation Platform — ${CURRENT_ACADEMIC_YEAR} Year Summary`,
      '',
      `Generated: ${new Date().toLocaleDateString()}`,
      '',
      '## Platform totals',
      `- Councils and houses: ${councils.length}`,
      `- Initiatives: ${initiatives.length}`,
      `- Pending: ${pending}`,
      `- Approved: ${approved}`,
      `- Marked successful: ${successful}`,
      '',
      '## Council overview',
      ...councils.map(c => `- **${c.name}** — score ${c.score}/100; ${c.initiatives} initiatives (${c.pending} pending, ${c.approved} approved, ${c.successful} successful).`),
      '',
      '## Initiatives',
      ...initiatives.map(item => `- **${item.title || 'Untitled'}** (${item.councilName}) — ${item.status || 'unknown'}; date: ${item.executionDate || 'not set'}${item.isSuccessful ? '; successful' : ''}${item.summary || item.description ? `; ${String(item.summary || item.description).replace(/\s+/g, ' ').trim()}` : ''}`),
    ];
    return lines.join('\n');
  }, [councils, data]);

  const yearSummaryPrompt = useMemo(() => {
    const initiativeDetails = councils.flatMap(council => (data[council.id]?.initiatives || []).map(item => ({
      council: council.name,
      title: item.title || 'Untitled initiative',
      status: item.status || 'Not specified',
      type: item.initiativeType || item.type || 'Not specified',
      executionDate: item.executionDate || item.executedOn || null,
      markedSuccessful: item.isSuccessful === true || item.isSuccessful === 1 || item.isSuccessful === '1',
      successNote: item.successNote || null,
      summary: item.summary || null,
      description: item.description || null,
      objectives: item.objectives || null,
      expectedOutcomes: item.expectedOutcomes || null,
      isCollaboration: item.isCollaboration === true || item.isCollaboration === 1 || item.isCollaboration === '1',
    })));
    const statusCounts = initiativeDetails.reduce((counts, item) => {
      counts[item.status] = (counts[item.status] || 0) + 1;
      return counts;
    }, {});
    const reportData = {
      academicYear: CURRENT_ACADEMIC_YEAR,
      generatedOn: new Date().toISOString().slice(0, 10),
      totals: {
        councilsAndHouses: councils.length,
        initiatives: initiativeDetails.length,
        statusCounts,
        markedSuccessful: initiativeDetails.filter(item => item.markedSuccessful).length,
        collaborations: initiativeDetails.filter(item => item.isCollaboration).length,
      },
      councils: councils.map(council => ({
        name: council.name,
        scoreOutOf100: council.score,
        initiativeCount: council.initiatives,
        pendingCount: council.pending,
        approvedCount: council.approved,
        successfulCount: council.successful,
        mission: council.mission || null,
        achievement: council.achievement || null,
      })),
      initiatives: initiativeDetails,
    };
    return [
      `Prepare the Council Innovation Platform (CIP) year-end review for academic year ${CURRENT_ACADEMIC_YEAR}. Act as a careful education-programme analyst and editor.`,
      '',
      'Write a balanced, readable report for school leadership, council leaders, teachers, students, and families. Include: an executive summary; platform totals and status definitions; evidence-backed highlights with initiative and council names; constructive comparisons across initiative volume, progress, completion, success markers, collaborations, and scores; recurring themes and bottlenecks; pending work and data gaps; specific next-year priorities and how to track them; and a compact evidence table of council scores and initiative counts.',
      '',
      'Accuracy rules: use only supplied records; never invent dates, outcomes, explanations, or context; state when data is missing; preserve distinct statuses; treat markedSuccessful only as a platform flag; do not infer causation or treat scores alone as proof of impact; note small or incomplete samples; distinguish observed facts from interpretation; discuss councils with the least recorded progress constructively and suggest support.',
      '',
      'Privacy and follow-up: contributor identities and credentials are intentionally omitted. Do not infer or request student personal information. Remain ready to answer follow-up questions using only this same data, cite the relevant council or initiative, separate facts from interpretation, and say when the records cannot answer.',
      '',
      'Platform overview (for orientation):',
      yearSummary,
      '',
      'Complete structured source data (JSON; factual source of truth):',
      JSON.stringify(reportData, null, 2),
    ].join('\n');
  }, [councils, data, yearSummary]);

  const orderedAiProviders = useMemo(() => {
    if (!lastAiProvider) return AI_PROVIDERS;
    return [...AI_PROVIDERS].sort((a, b) => Number(b.id === lastAiProvider) - Number(a.id === lastAiProvider));
  }, [lastAiProvider]);

  async function openAiSummary(providerId) {
    setAiMenuOpen(false);
    setLastAiProvider(providerId);
    try { localStorage.setItem(AI_PROVIDER_STORAGE_KEY, providerId); } catch { /* storage can be disabled */ }
    const encodedPrompt = encodeURIComponent(yearSummaryPrompt);
    if (providerId === 'gemini') {
      window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
      let copied = false;
      try {
        await navigator.clipboard.writeText(yearSummaryPrompt);
        copied = true;
      } catch {
        const field = document.createElement('textarea');
        field.value = yearSummaryPrompt;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        copied = document.execCommand('copy');
        field.remove();
      }
      setNotice(copied ? 'Full year-summary prompt copied. Paste it into the Gemini chat that opened.' : 'Gemini opened, but this browser blocked copying the prompt.');
      return;
    }
    setNotice(`Opening ${AI_PROVIDERS.find(provider => provider.id === providerId)?.label || 'AI'} with the full prompt.`);
    const url = providerId === 'chatgpt'
      ? `codex://new?prompt=${encodedPrompt}`
      : providerId === 'claude'
        ? `https://claude.ai/new?q=${encodedPrompt}`
        : `https://www.perplexity.ai/search?s=o&q=${encodedPrompt}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function saveSections() {
    setSaving(true);
    setNotice('');
    try {
      const cleanSections = sections
        .map(section => ({ id: section.id || crypto.randomUUID(), title: String(section.title || '').trim(), content: String(section.content || '').trim() }))
        .filter(section => section.title || section.content);
      const saved = await saveHocSections(cleanSections, session?.token);
      setSections(saved);
      setNotice('Your sections are saved.');
    } catch (error) {
      setNotice(error.message || 'Could not save your sections.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="min-h-screen grid place-items-center"><Loader2 className="animate-spin text-muted-foreground" size={24} /></div>;

  return (
    <div className="min-h-screen bg-background">
      <Navbar session={session} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-7 space-y-7">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Council-wide read-only overview</p>
            <h1 className="text-2xl font-semibold mt-1">Head of Councils</h1>
            <p className="text-sm text-muted-foreground mt-1">Review council progress and keep your own shared sections.</p>
          </div>
            <div className="relative">
              <button onClick={() => setAiMenuOpen(open => !open)} aria-expanded={aiMenuOpen} aria-haspopup="menu" className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-foreground text-background font-semibold text-sm hover:opacity-90">
                <Sparkles size={17} /> Year summary with AI <ChevronRight size={15} className={aiMenuOpen ? 'rotate-90 transition-transform' : 'transition-transform'} />
              </button>
              {aiMenuOpen && <div role="menu" aria-label="Choose an AI for the year summary" className="absolute right-0 top-full z-30 mt-2 w-[min(340px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-card p-1.5 shadow-xl">
                {orderedAiProviders.map(provider => <button key={provider.id} role="menuitem" onClick={() => openAiSummary(provider.id)} className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-muted">
                  <span className="mt-0.5 text-muted-foreground">{provider.id === 'gemini' ? <Copy size={15} /> : <ExternalLink size={15} />}</span>
                  <span className="min-w-0 flex-1"><span className="flex items-center gap-2 text-sm font-medium">{provider.label}{provider.id === lastAiProvider && <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Last used</span>}</span><span className="mt-0.5 block text-xs text-muted-foreground">{provider.detail}</span></span>
                </button>)}
              </div>}
            </div>
        </header>

        {notice && <p className="text-sm text-muted-foreground" role="status">{notice}</p>}

        <section>
          <h2 className="text-base font-semibold mb-3">Council overview</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {councils.map(council => (
              <Link key={council.id} to={`/council/${council.id}`} className="border border-border bg-card rounded-xl p-4 hover:bg-muted/40 transition-colors">
                <div className="flex items-center gap-3">
                  <CouncilMark council={council} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate">{council.name}</p>
                    <p className="text-xs text-muted-foreground">Impact score {council.score} · {council.initiatives} initiatives</p>
                  </div>
                  <ChevronRight size={15} className="text-muted-foreground" />
                </div>
                <div className="mt-4 grid grid-cols-3 text-xs text-muted-foreground">
                  <span>{council.pending} pending</span><span>{council.approved} approved</span><span>{council.successful} successful</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="border border-border bg-card rounded-2xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold">My sections</h2>
              <p className="text-xs text-muted-foreground mt-1">Add notes or sections for HOC planning. These are stored separately and never enter council initiative scores.</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setSections(current => [...current, emptySection()])} className="inline-flex items-center gap-1.5 px-3 py-2 border border-border rounded-lg text-sm hover:bg-muted"><Plus size={14} /> Add section</button>
              <button onClick={saveSections} disabled={saving} className="inline-flex items-center gap-1.5 px-3 py-2 bg-foreground text-background rounded-lg text-sm disabled:opacity-60"><Save size={14} /> {saving ? 'Saving…' : 'Save'}</button>
            </div>
          </div>
          {sections.length === 0 && <p className="text-sm text-muted-foreground border border-dashed border-border rounded-xl p-5 text-center">No sections yet. Add one to start.</p>}
          <div className="space-y-3">
            {sections.map((section, index) => (
              <div key={section.id || index} className="grid gap-2 border border-border rounded-xl p-3">
                <div className="flex gap-2">
                  <input aria-label="Section title" value={section.title || ''} onChange={event => setSections(current => current.map((item, i) => i === index ? { ...item, title: event.target.value } : item))} placeholder="Section title" className="flex-1 px-3 py-2 text-sm border border-border rounded-lg bg-background" />
                  <button aria-label="Remove section" onClick={() => setSections(current => current.filter((_, i) => i !== index))} className="px-3 text-muted-foreground hover:text-red-600"><Trash2 size={15} /></button>
                </div>
                <textarea aria-label="Section content" rows={3} value={section.content || ''} onChange={event => setSections(current => current.map((item, i) => i === index ? { ...item, content: event.target.value } : item))} placeholder="Notes, priorities, or context" className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background resize-y" />
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function CouncilMark({ council }) {
  return council.iconUrl
    ? <img src={council.iconUrl} alt="" className="w-9 h-9 rounded-lg object-cover" />
    : <span className="w-9 h-9 rounded-lg grid place-items-center text-white font-semibold text-sm" style={{ backgroundColor: council.color }}>{council.name[0]}</span>;
}
