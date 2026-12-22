import { useEffect, useMemo, useState } from 'react';
import { getAllCouncilsData, getHocSections, saveHocSections } from '../lib/dataStore';
import { COUNCILS_DATA, CURRENT_ACADEMIC_YEAR } from '../lib/mockData';
import Navbar from '../components/layout/Navbar';
import { BookOpen, ExternalLink, Plus, Save, Trash2, Loader2, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const emptySection = () => ({ id: crypto.randomUUID(), title: '', content: '' });

export default function HocDashboard({ session }) {
  const [data, setData] = useState({});
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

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

  function openChatGPTSummary() {
    const prompt = `Create a clear, balanced year-end summary for the Council Innovation Platform for academic year ${CURRENT_ACADEMIC_YEAR}. Use the report details below to highlight outcomes, patterns across councils, successful work, pending work, and practical priorities for next year. Do not invent facts or rank councils solely by score.\n\n${yearSummary}`;
    window.open(`https://chatgpt.com/?q=${encodeURIComponent(prompt)}`, '_blank', 'noopener,noreferrer');
    const file = new Blob([yearSummary], { type: 'text/markdown;charset=utf-8' });
    const downloadUrl = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `cip-year-summary-${CURRENT_ACADEMIC_YEAR}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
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
            <button onClick={openChatGPTSummary} title="Downloads a Markdown copy and opens ChatGPT with the report details in the prompt" className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-foreground text-background font-semibold text-sm hover:opacity-90">
            <BookOpen size={17} /> Download year summary and open in ChatGPT <ExternalLink size={14} />
          </button>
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
