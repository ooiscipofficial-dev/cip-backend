import { useState, useEffect } from 'react';
import { Pencil, Check, X } from 'lucide-react';

const CARD_PRESETS = [
  { name: 'Royal Violet', start: '#100c22', mid: '#4824ab', end: '#c184ff' },
  { name: 'Ocean Gold', start: '#122638', mid: '#166a83', end: '#f0bd69' },
  { name: 'Berry Sunset', start: '#32132d', mid: '#9b3875', end: '#f2a874' },
  { name: 'Steel Sky', start: '#17252f', mid: '#31568e', end: '#b2c7ff' },
  { name: 'Forest Mint', start: '#0f2922', mid: '#15803d', end: '#6ee7b7' },
  { name: 'Crimson Dusk', start: '#2d0f18', mid: '#be123c', end: '#fda4af' },
];

function parseCardTheme(raw) {
  if (!raw) return { start: '#100c22', mid: '#4824ab', end: '#c184ff', badge: 'CIP', tagline: 'Council Hub' };
  if (typeof raw === 'object') return { start: '#100c22', mid: '#4824ab', end: '#c184ff', badge: 'CIP', tagline: 'Council Hub', ...raw };
  try {
    return { start: '#100c22', mid: '#4824ab', end: '#c184ff', badge: 'CIP', tagline: 'Council Hub', ...JSON.parse(raw) };
  } catch {
    return { start: '#100c22', mid: '#4824ab', end: '#c184ff', badge: 'CIP', tagline: 'Council Hub' };
  }
}

// Presidents can edit: mission, homepage, achievement, mainProject
// Managers can edit everything
export default function CouncilInfoEditor({ council, info, onSave, canEdit }) {
  const [editing, setEditing] = useState(false);
  const storedInfo = info?.info || {};
  const storedProject = info?.mainProject || {};

  const [form, setForm] = useState({
    mission: storedInfo.mission || council.mission || '',
    homepage: storedInfo.homepage || council.homepage || '',
    feedbackFormUrl: storedInfo.feedbackFormUrl || council.feedbackFormUrl || '',
    iconUrl: storedInfo.iconUrl || council.iconUrl || '',
    achievement: storedInfo.achievement || council.achievement || '',
    cardTheme: parseCardTheme(storedInfo.cardTheme || council.cardTheme),
    mainProjectTitle: storedProject.title || council.mainProject?.title || '',
    mainProjectProgress: storedProject.progress ?? council.mainProject?.progress ?? 0,
    mainProjectStatus: storedProject.status || council.mainProject?.status || 'In Progress',
  });

  useEffect(() => {
    if (!editing) {
      const nextInfo = info?.info || {};
      const nextProject = info?.mainProject || {};
      setForm({
        mission: nextInfo.mission || council.mission || '',
        homepage: nextInfo.homepage || council.homepage || '',
        feedbackFormUrl: nextInfo.feedbackFormUrl || council.feedbackFormUrl || '',
        iconUrl: nextInfo.iconUrl || council.iconUrl || '',
        achievement: nextInfo.achievement || council.achievement || '',
        cardTheme: parseCardTheme(nextInfo.cardTheme || council.cardTheme),
        mainProjectTitle: nextProject.title || council.mainProject?.title || '',
        mainProjectProgress: nextProject.progress ?? council.mainProject?.progress ?? 0,
        mainProjectStatus: nextProject.status || council.mainProject?.status || 'In Progress',
      });
    }
  }, [info, council, editing]);

  function handleSave() {
    if (form.iconUrl) {
      try {
        const url = new URL(form.iconUrl);
        if (url.protocol !== 'https:') throw new Error();
      } catch {
        alert('Please enter a valid HTTPS image link, or leave the council icon field empty.');
        return;
      }
    }
    if (form.feedbackFormUrl) {
      try {
        const url = new URL(form.feedbackFormUrl);
        if (url.protocol !== 'https:' || !(/(^|\.)google\.com$/i.test(url.hostname) || url.hostname === 'forms.gle')) throw new Error();
      } catch {
        alert('Please enter a valid HTTPS Google Forms link, or leave the feedback form field empty.');
        return;
      }
    }
    onSave({ ...form, cardTheme: JSON.stringify(form.cardTheme) });
    setEditing(false);
  }

  const display = {
    mission: storedInfo.mission || council.mission,
    homepage: storedInfo.homepage || council.homepage,
    feedbackFormUrl: storedInfo.feedbackFormUrl || council.feedbackFormUrl,
    iconUrl: editing ? form.iconUrl : (storedInfo.iconUrl || council.iconUrl),
    achievement: storedInfo.achievement || council.achievement,
    cardTheme: parseCardTheme(storedInfo.cardTheme || council.cardTheme),
    mainProjectTitle: storedProject.title || council.mainProject?.title,
    mainProjectProgress: storedProject.progress ?? council.mainProject?.progress ?? 0,
    mainProjectStatus: storedProject.status || council.mainProject?.status,
  };

  return (
    <div className="border border-border rounded-2xl p-5 bg-card">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-sm font-semibold">Council Information</h2>

        {canEdit && !editing && (
          <button
            onClick={() => setEditing(true)}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-border rounded-lg hover:bg-muted transition-colors"
          >
            <Pencil size={11} /> Edit
          </button>
        )}

        {editing && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setEditing(false)}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-border rounded-lg hover:bg-muted transition-colors"
            >
              <X size={11} /> Cancel
            </button>

            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-foreground text-background rounded-lg hover:opacity-90 transition-opacity"
            >
              <Check size={11} /> Save
            </button>
          </div>
        )}
      </div>

      {/* Fields */}
      <div className="space-y-4">
        <Field label="Mission" editing={editing}>
          {editing ? (
            <textarea
              value={form.mission}
              onChange={e => setForm(f => ({ ...f, mission: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background resize-none focus:outline-none focus:ring-2 focus:ring-ring"
            />
          ) : (
            <p className="text-sm">{display.mission}</p>
          )}
        </Field>

        <Field label="Homepage URL" editing={editing}>
          {editing ? (
            <input
              value={form.homepage}
              onChange={e => setForm(f => ({ ...f, homepage: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            />
          ) : display.homepage ? (
            <a
              href={display.homepage}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-blue-600 hover:underline"
            >
              {display.homepage}
            </a>
          ) : (
            <p className="text-sm text-muted-foreground">Not set</p>
          )}
        </Field>

        <Field label="Feedback Google Form" editing={editing}>
          {editing ? (
            <input
              type="url"
              value={form.feedbackFormUrl}
              onChange={e => setForm(f => ({ ...f, feedbackFormUrl: e.target.value }))}
              placeholder="https://docs.google.com/forms/d/e/.../viewform"
              className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            />
          ) : display.feedbackFormUrl ? (
            <a href={display.feedbackFormUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">
              Open feedback form
            </a>
          ) : (
            <p className="text-sm text-muted-foreground">Not set</p>
          )}
          {editing && <p className="mt-1 text-[11px] text-muted-foreground">The public Give Feedback button will open this Google Form through the secure form viewer.</p>}
        </Field>

        <Field label="Key Achievement" editing={editing}>
          {editing ? (
            <input
              value={form.achievement}
              onChange={e => setForm(f => ({ ...f, achievement: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            />
          ) : (
            <p className="text-sm">
              {display.achievement || (
                <span className="text-muted-foreground">Not set</span>
              )}
            </p>
          )}
        </Field>

        <Field label="Council Icon" editing={editing}>
          <div className="flex items-center gap-3">
            {display.iconUrl ? (
              <img src={display.iconUrl} alt={`${council.name} icon`} className="w-12 h-12 rounded-xl object-cover border border-border" />
            ) : (
              <div className="w-12 h-12 rounded-xl grid place-items-center text-white font-bold" style={{ backgroundColor: council.color }}>{council.name[0]}</div>
            )}
            {editing ? (
              <div className="flex-1">
                <input
                  type="url"
                  value={form.iconUrl}
                  onChange={e => setForm(f => ({ ...f, iconUrl: e.target.value }))}
                  placeholder="https://… image URL"
                  className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <p className="mt-1 text-[11px] text-muted-foreground">Use a public HTTPS image link. Leave blank to show the council initial.</p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{display.iconUrl ? 'Council image icon' : 'No icon uploaded'}</p>
            )}
          </div>
        </Field>

        <Field label="Public Card Visual Styling" editing={editing}>
          {(() => {
            const theme = editing ? form.cardTheme : display.cardTheme;
            const gradient = `linear-gradient(145deg, ${theme.start}, ${theme.mid} 54%, ${theme.end})`;
            const initials = (council.name || 'CC').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
            return (
              <div className="space-y-3">
                <div
                  className="relative h-28 rounded-xl p-4 text-white overflow-hidden border border-border flex flex-col justify-between"
                  style={{ background: gradient }}
                >
                  <div className="flex items-center justify-between">
                    <span className="w-8 h-8 rounded-lg bg-white text-slate-900 text-[10px] font-black grid place-items-center">{initials}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 border border-white/30">{theme.badge || 'CIP'}</span>
                  </div>
                  <div>
                    <p className="text-base font-bold leading-tight">{council.name}</p>
                    <p className="text-[10px] uppercase tracking-widest opacity-80">{theme.tagline || 'Council Hub'}</p>
                  </div>
                </div>
                {editing && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {CARD_PRESETS.map(p => (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => setForm(f => ({ ...f, cardTheme: { ...f.cardTheme, start: p.start, mid: p.mid, end: p.end } }))}
                          className="flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-lg border border-border hover:bg-muted transition-colors"
                        >
                          <span className="w-3.5 h-3.5 rounded-full" style={{ background: `linear-gradient(135deg, ${p.start}, ${p.mid}, ${p.end})` }} />
                          {p.name}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {['start', 'mid', 'end'].map(k => (
                        <label key={k} className="flex items-center gap-2 text-xs border border-border rounded-lg px-2 py-1.5 bg-background">
                          <input
                            type="color"
                            value={form.cardTheme[k]}
                            onChange={e => setForm(f => ({ ...f, cardTheme: { ...f.cardTheme, [k]: e.target.value } }))}
                            className="w-6 h-5 rounded border-0 bg-transparent cursor-pointer"
                          />
                          <span className="capitalize text-muted-foreground">{k}</span>
                        </label>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={form.cardTheme.badge || ''}
                        maxLength={6}
                        onChange={e => setForm(f => ({ ...f, cardTheme: { ...f.cardTheme, badge: e.target.value } }))}
                        placeholder="Badge (e.g. CIP)"
                        className="px-3 py-1.5 text-xs border border-border rounded-lg bg-background"
                      />
                      <input
                        value={form.cardTheme.tagline || ''}
                        maxLength={24}
                        onChange={e => setForm(f => ({ ...f, cardTheme: { ...f.cardTheme, tagline: e.target.value } }))}
                        placeholder="Tagline (e.g. Council Hub)"
                        className="px-3 py-1.5 text-xs border border-border rounded-lg bg-background"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </Field>

        <Field label="Main Project" editing={editing}>
          {editing ? (
            <div className="space-y-2">
              <input
                value={form.mainProjectTitle}
                onChange={e =>
                  setForm(f => ({ ...f, mainProjectTitle: e.target.value }))
                }
                placeholder="Project title"
                className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              />

              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={form.mainProjectProgress}
                  onChange={e =>
                    setForm(f => ({
                      ...f,
                      mainProjectProgress: Number(e.target.value),
                    }))
                  }
                  className="w-24 px-3 py-2 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                />

                <select
                  value={form.mainProjectStatus}
                  onChange={e =>
                    setForm(f => ({
                      ...f,
                      mainProjectStatus: e.target.value,
                    }))
                  }
                  className="flex-1 px-3 py-2 text-sm border border-border rounded-lg bg-background focus:outline-none"
                >
                  <option>Not Started</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                </select>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-sm font-medium">
                {display.mainProjectTitle || (
                  <span className="text-muted-foreground">Not set</span>
                )}
              </p>

              {display.mainProjectTitle && (
                <div className="mt-1.5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                    <span>{display.mainProjectStatus}</span>
                    <span>{display.mainProjectProgress}%</span>
                  </div>

                  <div className="progress-bar">
                    <div
                      className="progress-bar-fill"
                      style={{ width: `${display.mainProjectProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </Field>
      </div>
    </div>
  );
}

/**
 * @param {{ label: string, children: any, editing?: boolean }} props
 */
function Field({ label, children, editing }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5">
        {label}
        {editing && (
          <span className="ml-2 text-[10px] text-blue-500">(editing)</span>
        )}
      </p>
      {children}
    </div>
  );
}
