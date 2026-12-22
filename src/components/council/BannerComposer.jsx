import { useState } from 'react';
import { Loader2, Megaphone, X } from 'lucide-react';

export default function BannerComposer({ councilName, onClose, onSubmit }) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [isSiteWide, setIsSiteWide] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSubmit({ title: title.trim(), message: message.trim(), isSiteWide });
      onClose();
    } catch (saveError) {
      setError(saveError.message || 'Could not post this banner.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 backdrop-blur-sm p-4">
      <form onSubmit={submit} className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2"><Megaphone size={17} /><h2 className="text-base font-semibold">Post a {councilName} banner</h2></div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 text-muted-foreground hover:text-foreground"><X size={17} /></button>
        </div>
        <p className="text-xs text-muted-foreground mb-4">The newest banner appears first on the public platform. Keep announcements clear and student-friendly.</p>
        <label className="block text-xs font-medium mb-3">Title
          <input required maxLength={100} value={title} onChange={event => setTitle(event.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-border rounded-lg bg-background" placeholder="Banner headline" />
        </label>
        <label className="block text-xs font-medium">Message
          <textarea required maxLength={600} rows={4} value={message} onChange={event => setMessage(event.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-border rounded-lg bg-background resize-y" placeholder="What should students know?" />
          <span className="block text-right text-[10px] text-muted-foreground">{message.length}/600</span>
        </label>
        <label className="mt-3 flex items-start gap-2.5 rounded-xl border border-border p-3 cursor-pointer">
          <input type="checkbox" checked={isSiteWide} onChange={event => setIsSiteWide(event.target.checked)} className="mt-0.5" />
          <span><span className="block text-sm font-medium">Show across the whole CIP website</span><span className="block mt-0.5 text-xs text-muted-foreground">When off, the banner appears only on this council’s public page.</span></span>
        </label>
        {error && <p role="alert" className="mt-3 text-xs text-red-600">{error}</p>}
        <div className="flex gap-2 mt-5">
          <button type="button" onClick={onClose} className="flex-1 px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted">Cancel</button>
          <button type="submit" disabled={saving || !title.trim() || !message.trim()} className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium bg-foreground text-background rounded-lg disabled:opacity-50">
            {saving && <Loader2 size={14} className="animate-spin" />}{saving ? 'Posting…' : 'Post banner'}
          </button>
        </div>
      </form>
    </div>
  );
}
