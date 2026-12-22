import { useEffect, useState } from 'react';
import { Loader2, Megaphone, Pencil, Plus, Trash2, X } from 'lucide-react';
import { getBanners } from '../../lib/dataStore';

const emptyBanner = () => ({ title: '', message: '', isSiteWide: false });

export default function BannerComposer({ councilId, councilName, session, onClose, onSubmit, onDelete }) {
  const [banners, setBanners] = useState([]);
  const [draft, setDraft] = useState(emptyBanner);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function refreshBanners() {
    try { setBanners((await getBanners(councilId)).filter(banner => banner.councilId === councilId)); }
    catch (loadError) { setError(loadError.message || 'Could not load current banners.'); }
    finally { setLoading(false); }
  }

  useEffect(() => { refreshBanners(); }, [councilId]);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSubmit({ ...draft, title: draft.title.trim(), message: draft.message.trim() });
      setDraft(emptyBanner());
      await refreshBanners();
    } catch (saveError) {
      setError(saveError.message || 'Could not save this banner.');
    } finally {
      setSaving(false);
    }
  }

  function edit(banner) {
    setDraft({ id: banner.id, title: banner.title || '', message: banner.message || '', isSiteWide: Boolean(banner.isSiteWide) });
    document.getElementById('banner-editor')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function remove(banner) {
    if (!window.confirm(`Remove “${banner.title}”?`)) return;
    setError('');
    try {
      await onDelete(banner.id);
      if (draft.id === banner.id) setDraft(emptyBanner());
      await refreshBanners();
    } catch (deleteError) {
      setError(deleteError.message || 'Could not remove this banner.');
    }
  }

  return <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-4 backdrop-blur-sm">
    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-xl">
      <header className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2"><Megaphone size={17} /><h2 className="text-base font-semibold">Manage {councilName} banners</h2></div>
        <button type="button" onClick={onClose} aria-label="Close" className="p-1 text-muted-foreground hover:text-foreground"><X size={17} /></button>
      </header>

      <section className="mb-5 space-y-2">
        <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Current banners</h3><span className="text-xs text-muted-foreground">Newest appears first on the public site</span></div>
        {loading ? <p className="py-4 text-center text-xs text-muted-foreground">Loading banners…</p> : banners.length ? banners.map(banner => <article key={banner.id} className="rounded-xl border border-border p-3">
          <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-medium">{banner.title}</p><p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{banner.message}</p><span className="mt-2 inline-block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{banner.isSiteWide ? 'CIP-wide' : 'Council page only'}</span></div><div className="flex shrink-0 gap-1"><button type="button" onClick={() => edit(banner)} className="rounded-lg border border-border p-2 hover:bg-muted" aria-label={`Edit ${banner.title}`}><Pencil size={13} /></button><button type="button" onClick={() => remove(banner)} className="rounded-lg border border-border p-2 text-red-600 hover:bg-red-50" aria-label={`Remove ${banner.title}`}><Trash2 size={13} /></button></div></div>
        </article>) : <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">No banners have been posted yet.</p>}
      </section>

      <form id="banner-editor" onSubmit={submit} className="space-y-3 border-t border-border pt-4">
        <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">{draft.id ? 'Edit banner' : 'Post a banner'}</h3>{draft.id && <button type="button" onClick={() => setDraft(emptyBanner())} className="text-xs text-muted-foreground hover:text-foreground">Cancel edit</button>}</div>
        <label className="block text-xs font-medium">Title<input required maxLength={100} value={draft.title} onChange={event => setDraft(current => ({ ...current, title: event.target.value }))} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="Banner headline" /></label>
        <label className="block text-xs font-medium">Message<textarea required maxLength={600} rows={4} value={draft.message} onChange={event => setDraft(current => ({ ...current, message: event.target.value }))} className="mt-1 w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="What should students know?" /><span className="block text-right text-[10px] text-muted-foreground">{draft.message.length}/600</span></label>
        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border p-3"><input type="checkbox" checked={draft.isSiteWide} onChange={event => setDraft(current => ({ ...current, isSiteWide: event.target.checked }))} className="mt-0.5" /><span><span className="block text-sm font-medium">Show across the whole CIP website</span><span className="mt-0.5 block text-xs text-muted-foreground">When off, show it only on this council’s public page.</span></span></label>
        {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
        <button type="submit" disabled={saving || !draft.title.trim() || !draft.message.trim()} className="inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50">{saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}{saving ? 'Saving…' : draft.id ? 'Save banner' : 'Post banner'}</button>
      </form>
    </div>
  </div>;
}
