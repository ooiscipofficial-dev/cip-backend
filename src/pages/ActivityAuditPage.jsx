import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, Loader2, RefreshCw } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import { getMonthlyActivity, getYearlyActivity } from '../lib/dataStore';

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

function currentYear() {
  return new Date().toISOString().slice(0, 4);
}

function formatDuration(seconds) {
  const total = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

export default function ActivityAuditPage({ session }) {
  const isHocView = ['hoc', 'hoc_secretary'].includes(String(session?.type || ''));
  const [scope, setScope] = useState('month');
  const [month, setMonth] = useState(currentMonth);
  const [year, setYear] = useState(currentYear);
  const [positionFilter, setPositionFilter] = useState('all');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = scope === 'year'
        ? await getYearlyActivity(session?.token, year)
        : await getMonthlyActivity(session?.token, month);
      setItems(data);
    } catch (err) {
      setItems([]);
      setError(err.message || 'Could not load the activity audit.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [scope, month, year, session?.token]);

  const rows = useMemo(() => {
    const members = new Map();
    for (const item of items) {
      if (!isHocView && ['manager', 'teacher', 'hoc', 'hoc_secretary'].includes(String(item.actorType || '').toLowerCase())) continue;
      const name = item.actorName || item.actorUsername || 'Unknown member';
      const key = `${item.councilId || ''}|${item.actorUsername || name}`;
      const row = members.get(key) || {
        key, name, username: item.actorUsername || '', councilId: item.councilId || '—',
        councilName: item.councilName || item.councilId || '—',
        position: item.actorRole || item.actorType || 'Position not recorded',
        logins: [], initiatives: [], activeSeconds: 0, activityCount: 0
      };
      row.activityCount += 1;
      if (item.action === 'Logged in') row.logins.push(item.createdAt);
      const actionStr = String(item.action || '');
      if (actionStr.startsWith('Created initiative:')) {
        row.initiatives.push(actionStr.replace('Created initiative:', '').trim());
      } else if (actionStr.startsWith('Updated initiative:')) {
        row.initiatives.push(`${actionStr.replace('Updated initiative:', '').trim()} (updated)`);
      } else if (actionStr.startsWith('Completed initiative:')) {
        row.initiatives.push(`${actionStr.replace('Completed initiative:', '').trim()} (completed)`);
      }
      row.activeSeconds += Number(item.activeSeconds) || 0;
      members.set(key, row);
    }
    return [...members.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [items, isHocView]);

  const positions = useMemo(() => [...new Set(rows.map(row => row.position).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [rows]);
  const visibleRows = positionFilter === 'all' ? rows : rows.filter(row => row.position === positionFilter);
  const positionSummary = useMemo(() => positions.map(position => {
    const membersForPosition = rows.filter(row => row.position === position);
    return { position, people: membersForPosition.length, activities: membersForPosition.reduce((total, row) => total + row.activityCount, 0) };
  }), [positions, rows]);

  const periodLabel = scope === 'year' ? year : month;

  function exportCsv() {
    const headers = ['Member', 'Position', 'Username', 'Council', 'Login count', 'Login dates', 'Initiatives activity', 'Time logged in', 'Recorded activities'];
    const values = visibleRows.map(row => [
      row.name, row.position, row.username, row.councilName, row.logins.length,
      row.logins.map(date => new Date(date).toLocaleString()).join(' | '),
      [...new Set(row.initiatives)].join(' | '), formatDuration(row.activeSeconds), row.activityCount
    ]);
    const csv = [headers, ...values].map(line => line.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${isHocView ? 'council-body' : 'member'}-activity-${periodLabel}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return <div className="min-h-screen bg-background">
    <Navbar session={session} />
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <Link to={isHocView ? '/hoc' : '/manager'} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-2"><ArrowLeft size={12} /> {isHocView ? 'HOC dashboard' : 'Manager dashboard'}</Link>
          <h1 className="text-lg font-semibold">{scope === 'year' ? `Full-Year ${isHocView ? 'Council Body' : 'Member'} Activity (${year})` : `${isHocView ? 'Council Body' : 'Member'} Activity`}</h1>
          <p className="text-xs text-muted-foreground">{isHocView ? 'Review recorded activity across all councils and categorize council members by their assigned team position.' : 'Login history, initiative activity, and recorded time in council workspaces.'}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setScope('month')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${scope === 'month' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setScope('year')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${scope === 'year' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Full Year
            </button>
          </div>
          {scope === 'month' ? (
            <input aria-label="Activity month" type="month" value={month} onChange={event => setMonth(event.target.value)} className="px-3 py-1.5 text-xs border border-border rounded-lg bg-background" />
          ) : (
            <select aria-label="Activity year" value={year} onChange={event => setYear(event.target.value)} className="px-3 py-1.5 text-xs border border-border rounded-lg bg-background">
              {['2025', '2026', '2027'].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          )}
          <button onClick={load} className="p-2 border border-border rounded-lg hover:bg-muted" title="Refresh"><RefreshCw size={14} /></button>
          <button onClick={exportCsv} disabled={!rows.length} className="flex items-center gap-1.5 px-3 py-2 text-xs rounded-lg bg-foreground text-background disabled:opacity-50"><Download size={13} /> Export CSV</button>
        </div>
      </div>
      {isHocView && positionSummary.length > 0 && <section aria-label="Activity by council position" className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <button type="button" onClick={() => setPositionFilter('all')} className={`rounded-xl border p-3 text-left ${positionFilter === 'all' ? 'border-foreground bg-muted/50' : 'border-border bg-card'}`}><span className="block text-xs text-muted-foreground">All positions</span><strong className="mt-1 block text-sm">{rows.length} team members</strong><span className="text-xs text-muted-foreground">{rows.reduce((total, row) => total + row.activityCount, 0)} recorded activities</span></button>
        {positionSummary.map(group => <button type="button" key={group.position} onClick={() => setPositionFilter(group.position)} className={`rounded-xl border p-3 text-left ${positionFilter === group.position ? 'border-foreground bg-muted/50' : 'border-border bg-card'}`}><span className="block truncate text-xs text-muted-foreground">{group.position}</span><strong className="mt-1 block text-sm">{group.people} team members</strong><span className="text-xs text-muted-foreground">{group.activities} recorded activities</span></button>)}
      </section>}
      <div className="border border-border rounded-xl bg-card overflow-x-auto">
        {loading ? <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-muted-foreground" size={22} /></div> : error ? <p className="p-8 text-sm text-red-600">{error}</p> : visibleRows.length ? <table className="w-full min-w-[1000px] text-xs">
          <thead className="bg-muted/60 text-left text-muted-foreground"><tr><th className="p-3 font-medium">Member</th><th className="p-3 font-medium">Position</th><th className="p-3 font-medium">Council</th><th className="p-3 font-medium">Logins</th><th className="p-3 font-medium">When logged in</th><th className="p-3 font-medium">Initiatives activity</th><th className="p-3 font-medium">Time logged in</th><th className="p-3 font-medium">Activities</th></tr></thead>
          <tbody>{visibleRows.map(row => <tr key={row.key} className="border-t border-border align-top"><td className="p-3 font-medium">{row.name}{row.username && <span className="block mt-0.5 font-normal text-muted-foreground">@{row.username}</span>}</td><td className="p-3">{row.position}</td><td className="p-3">{row.councilName}</td><td className="p-3">{row.logins.length}</td><td className="p-3 max-w-64 text-muted-foreground">{row.logins.length ? row.logins.slice(0, 6).map(date => new Date(date).toLocaleString()).join(', ') + (row.logins.length > 6 ? ` (+${row.logins.length - 6} more)` : '') : 'No sign-in recorded'}</td><td className="p-3 max-w-72">{[...new Set(row.initiatives)].join(', ') || '—'}</td><td className="p-3 whitespace-nowrap">{formatDuration(row.activeSeconds)}</td><td className="p-3">{row.activityCount}</td></tr>)}</tbody>
        </table> : <p className="py-16 text-center text-sm text-muted-foreground">No member activity recorded for this {scope === 'year' ? 'year' : 'month'}.</p>}
      </div>
    </main>
  </div>;
}
