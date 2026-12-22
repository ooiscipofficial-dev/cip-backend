import { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Plus } from 'lucide-react';

const EVENT_COLORS = {
  Continuous: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
  Pending: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  Onetime: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  Completed: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  Approved: 'bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800',
  default: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
};

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function CalendarView({ events = [], onAddInitiative, onEventClick }) {
  const today = new Date();
  const [viewMode, setViewMode] = useState('month');
  const [current, setCurrent] = useState({ year: today.getFullYear(), month: today.getMonth() });

  const daysInMonth = new Date(current.year, current.month + 1, 0).getDate();
  const firstDay = new Date(current.year, current.month, 1).getDay();

  const parseDate = (val) => {
    if (!val) return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  const monthEvents = events.filter(ev => {
    const d = parseDate(ev.date);
    return d && d.getFullYear() === current.year && d.getMonth() === current.month;
  });

  const yearEvents = events.filter(ev => {
    const d = parseDate(ev.date);
    return d && d.getFullYear() === current.year;
  });

  function eventsByDay(day) {
    return monthEvents.filter(ev => {
      const d = parseDate(ev.date);
      return d && d.getDate() === day;
    });
  }

  const monthName = new Date(current.year, current.month).toLocaleString('default', { month: 'long' });

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 className="text-sm font-semibold">
          {viewMode === 'year' ? `${current.year} — Full Year` : `${monthName} ${current.year}`}
        </h3>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${viewMode === 'month' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setViewMode('year')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${viewMode === 'year' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Full Year
            </button>
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setCurrent(c => {
                if (viewMode === 'year') return { year: c.year - 1, month: c.month };
                const d = new Date(c.year, c.month - 1);
                return { year: d.getFullYear(), month: d.getMonth() };
              })}
              className="w-7 h-7 flex items-center justify-center rounded border border-border hover:bg-muted transition-colors"
              aria-label={viewMode === 'year' ? 'Previous year' : 'Previous month'}
            >
              <ChevronLeft size={13} />
            </button>
            <button
              type="button"
              onClick={() => setCurrent(c => {
                if (viewMode === 'year') return { year: c.year + 1, month: c.month };
                const d = new Date(c.year, c.month + 1);
                return { year: d.getFullYear(), month: d.getMonth() };
              })}
              className="w-7 h-7 flex items-center justify-center rounded border border-border hover:bg-muted transition-colors"
              aria-label={viewMode === 'year' ? 'Next year' : 'Next month'}
            >
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'year' ? (
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {MONTH_NAMES.map((mName, mIdx) => {
              const mDays = new Date(current.year, mIdx + 1, 0).getDate();
              const mFirst = new Date(current.year, mIdx, 1).getDay();
              const mEvents = yearEvents.filter(ev => {
                const d = parseDate(ev.date);
                return d && d.getMonth() === mIdx;
              });
              const activeDays = new Set(mEvents.map(ev => parseDate(ev.date)?.getDate()).filter(Boolean));
              const isCurrentMonth = current.year === today.getFullYear() && mIdx === today.getMonth();

              return (
                <button
                  key={mName}
                  type="button"
                  onClick={() => { setCurrent({ year: current.year, month: mIdx }); setViewMode('month'); }}
                  className={`text-left border rounded-xl p-3 bg-card hover:bg-muted/40 transition-colors ${isCurrentMonth ? 'border-foreground' : 'border-border'}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold">{mName}</span>
                    {mEvents.length > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold">
                        {mEvents.length}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-7 gap-0.5 text-[9px] text-center text-muted-foreground mb-1">
                    {['S','M','T','W','T','F','S'].map((d, i) => <span key={i}>{d}</span>)}
                  </div>
                  <div className="grid grid-cols-7 gap-0.5 text-[10px] text-center">
                    {Array.from({ length: mFirst }).map((_, i) => <span key={`e-${i}`} />)}
                    {Array.from({ length: mDays }).map((_, i) => {
                      const day = i + 1;
                      const hasEvent = activeDays.has(day);
                      const isToday = isCurrentMonth && day === today.getDate();
                      return (
                        <span
                          key={day}
                          className={`h-5 flex items-center justify-center rounded ${
                            isToday
                              ? 'bg-foreground text-background font-bold'
                              : hasEvent
                                ? 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-semibold'
                                : 'text-muted-foreground'
                          }`}
                        >
                          {day}
                        </span>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5">
            <p className="text-xs font-medium text-muted-foreground mb-2">
              All events in {current.year} ({yearEvents.length})
            </p>
            {yearEvents.length > 0 ? (
              <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                {[...yearEvents].sort((a, b) => String(a.date || '').localeCompare(String(b.date || ''))).map((ev, i) => (
                  <div
                    key={i}
                    onClick={() => onEventClick && onEventClick(ev.id)}
                    className={`flex items-start gap-3 text-xs border border-border rounded-lg p-2 bg-background ${onEventClick ? 'cursor-pointer hover:bg-muted/50 transition-colors' : ''}`}
                  >
                    <Calendar size={12} className="text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium truncate">
                        {ev.councilName ? <span className="text-muted-foreground mr-1">[{ev.councilName}]</span> : null}
                        {ev.title}
                      </p>
                      <p className="text-muted-foreground">{ev.date}{ev.type ? ` · ${ev.type}` : ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground text-center py-6">No events scheduled in {current.year}.</p>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Day headers */}
          <div className="grid grid-cols-7 gap-1 mb-1">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="text-xs text-muted-foreground text-center py-1 font-medium">{d}</div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dayEvents = eventsByDay(day);
              const isToday =
                day === today.getDate() &&
                current.month === today.getMonth() &&
                current.year === today.getFullYear();

              return (
                <div
                  key={day}
                  className={`group min-h-[60px] rounded-lg border p-1 relative ${
                    isToday ? 'border-foreground bg-muted/50' : 'border-border'
                  }`}
                >
                  <div className="flex justify-between items-center mb-0.5">
                    <p className={`text-xs font-medium ${isToday ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {day}
                    </p>
                    {onAddInitiative && (
                      <button
                        onClick={() => {
                          const dateStr = `${current.year}-${String(current.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                          onAddInitiative(dateStr);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-0.5 text-muted-foreground hover:text-foreground transition-opacity"
                        title="Add initiative on this date"
                      >
                        <Plus size={10} />
                      </button>
                    )}
                  </div>
                  <div className="space-y-0.5">
                    {dayEvents.slice(0, 2).map((ev, idx) => {
                      const typeKey = ev.type ? ev.type.charAt(0).toUpperCase() + ev.type.slice(1).toLowerCase() : 'default';
                      const colorClass = EVENT_COLORS[typeKey] || EVENT_COLORS.default;

                      return (
                        <div
                          key={idx}
                          onClick={() => onEventClick && onEventClick(ev.id)}
                          className={`text-[10px] px-1 py-0.5 rounded border truncate ${onEventClick ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''} ${colorClass}`}
                          title={`${ev.councilName ? `[${ev.councilName}] ` : ''}${ev.title}`}
                        >
                          {ev.councilName ? <span className="font-bold opacity-70 mr-1">{ev.councilName.split(' ')[0]}</span> : null}
                          {ev.title}
                        </div>
                      );
                    })}
                    {dayEvents.length > 2 && (
                      <p className="text-[10px] text-muted-foreground">+{dayEvents.length - 2}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Upcoming events list */}
          {monthEvents.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium text-muted-foreground mb-2">Events this month</p>
              <div className="space-y-1.5">
                {[...monthEvents].sort((a, b) => String(a.date || '').localeCompare(String(b.date || ''))).map((ev, i) => (
                  <div
                    key={i}
                    onClick={() => onEventClick && onEventClick(ev.id)}
                    className={`flex items-start gap-3 text-xs border border-border rounded-lg p-2 bg-background ${onEventClick ? 'cursor-pointer hover:bg-muted/50 transition-colors' : ''}`}
                  >
                    <Calendar size={12} className="text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">{ev.title}</p>
                      <p className="text-muted-foreground">{ev.date} · {ev.type}</p>
                      {ev.description && <p className="text-muted-foreground mt-0.5 line-clamp-1">{ev.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {monthEvents.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-6">No events this month.</p>
          )}
        </>
      )}
    </div>
  );
}
