import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import PDFReport from '../components/manager/PDFReport';
import YearEndClear from '../components/manager/YearEndClear';
import MemberCredentials from '../components/manager/MemberCredentials';
import { COUNCILS_DATA, CURRENT_ACADEMIC_YEAR } from '../lib/mockData';
import { getAllCouncilsData, calculateImpactScore } from '../lib/dataStore';
import { LayoutGrid, FileText, Trash2, ChevronRight, CheckCircle, XCircle, Clock, Download, Key, Loader2, Globe, Settings, TrendingUp, Calendar, History, Sparkles } from 'lucide-react';
import CommonsManager from '../components/manager/CommonsManager';
import CommonsView from '../components/council/CommonsView';
import PerformanceGraph from '../components/manager/PerformanceGraph';
import CalendarView from '../components/council/CalendarView';
import StaffCredentials from '../components/manager/StaffCredentials';
import { getSessionType } from '../lib/authStore';

export default function ManagerDashboard({ session }) {
  const [showPDF,   setShowPDF]   = useState(false);
  const [showClear, setShowClear] = useState(false);
  const [showCreds, setShowCreds] = useState(false);
  const [showStaffCreds, setShowStaffCreds] = useState(false);
  const [showCommons, setShowCommons] = useState(false);
  const [storeData, setStoreData] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const isManager = getSessionType(session) === 'manager';

  async function loadData() {
      try {
        const data = await getAllCouncilsData();
        setStoreData(data || {});
      } catch (error) {
        console.error("Failed to refresh data:", error);
      } finally {
        setIsLoading(false);
      }
    }
// 2. Call it once when the component mounts
  useEffect(() => {
    loadData();
  }, []);

  function openChatGPTYearSummary() {
    const lines = [
      `# Council Innovation Platform — ${CURRENT_ACADEMIC_YEAR} Year Summary`,
      '',
      `Generated: ${new Date().toLocaleDateString()}`,
      '',
      '## Platform overview',
      `- Councils and houses: ${councils.length}`,
      `- Initiatives: ${totalInitiatives}`,
      `- Pending: ${totalPending}`,
      `- Approved: ${totalApproved}`,
      `- Average impact score: ${avgScore}/100`,
      '',
      '## Council outcomes',
      ...councils.map(council => {
        const initiatives = storeData[council.id]?.initiatives || [];
        const successful = initiatives.filter(item => item.isSuccessful === true || item.isSuccessful === 1 || item.isSuccessful === '1').length;
        const details = initiatives.map(item => `  - ${item.title || 'Untitled'} — ${item.status || 'unknown'}; ${item.executionDate || 'no date'}${item.summary || item.description ? `; ${String(item.summary || item.description).replace(/\s+/g, ' ').trim()}` : ''}`);
        return [`### ${council.name}`, `Score: ${council.impactScore}/100; ${initiatives.length} initiatives; ${successful} successful.`, ...details].join('\n');
      }),
    ].join('\n');
    const prompt = `Write an evidence-based year-end report for the Council Innovation Platform, academic year ${CURRENT_ACADEMIC_YEAR}. Summarize outcomes and cross-council patterns, call out pending work, and suggest practical priorities. Use only the supplied details; do not invent facts or over-rely on scores.\n\n${lines}`;
    window.open(`https://chatgpt.com/?q=${encodeURIComponent(prompt)}`, '_blank', 'noopener,noreferrer');
    const blobUrl = URL.createObjectURL(new Blob([lines], { type: 'text/markdown;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `cip-year-summary-${CURRENT_ACADEMIC_YEAR}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-muted-foreground" size={24} />
      </div>
    );
  }
  const councils = COUNCILS_DATA.map(c => {
    const data = storeData[c.id] || {};
    return {
      ...c,
      iconUrl: data.info?.iconUrl || c.iconUrl || '',
      impactScore: calculateImpactScore(data.info?.baseScore, data),
      pendingCount: (data.pendingList || []).length,
      approvedCount: (data.approvedList || []).length,
      rejectedCount: (data.rejectedList || []).length,
      initiativeCount: (data.initiatives || []).length,
      successfulCount: (data.successfulInitiatives || []).length,
    };
  });

  const uniqueInitiativesMap = new Map();
  councils.forEach(c => {
    const data = storeData[c.id] || {};
    (data.initiatives || []).forEach(ini => {
      if (ini?.id && !uniqueInitiativesMap.has(ini.id)) uniqueInitiativesMap.set(ini.id, ini);
    });
  });
  const uniqueInitiatives = [...uniqueInitiativesMap.values()];
  const totalInitiatives = uniqueInitiatives.length;
  const totalPending = uniqueInitiatives.filter(i => String(i.status || '').toLowerCase() === 'pending').length;
  const totalApproved = uniqueInitiatives.filter(i => String(i.status || '').toLowerCase() === 'approved').length;
  const avgScore = Math.round(councils.reduce((s, c) => s + c.impactScore, 0) / councils.length);
  const visualScoreCeiling = Math.max(5, Math.max(...councils.map(council => council.impactScore)) * 1.12);

  return (
    <div className="min-h-screen bg-background">
      <Navbar session={session} />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <div>
            <h1 className="text-lg font-semibold">{isManager ? 'Manager Control Center' : 'Teacher Review Dashboard'}</h1>
            <p className="text-xs text-muted-foreground">9 student councils + 4 houses — 2026–27</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {isManager && <button
              onClick={() => setShowCommons(true)}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-border rounded-lg hover:bg-muted transition-colors"
            >
              <Settings size={12} /> Configure Global Boards
            </button>}
            {isManager && <button
              onClick={() => setShowCreds(true)}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-border rounded-lg hover:bg-muted transition-colors"
            >
              <Key size={12} /> Member Credentials
            </button>}
            {isManager && <button onClick={() => setShowStaffCreds(true)} className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-border rounded-lg hover:bg-muted transition-colors"><Key size={12} /> Staff Credentials</button>}
            <Link to="/manager/activity" className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-border rounded-lg hover:bg-muted transition-colors">
              <History size={12} /> Activity Audit
            </Link>
            <button onClick={openChatGPTYearSummary} className="flex items-center gap-2 text-sm font-semibold px-4 py-2.5 border border-border rounded-xl bg-card hover:bg-muted transition-colors" title="Downloads a Markdown copy and opens ChatGPT with the report details in the prompt">
              <Sparkles size={16} /> Year Summary in ChatGPT
            </button>
            
            <button
              onClick={() => setShowPDF(true)}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-border rounded-lg hover:bg-muted transition-colors"
            >
              <FileText size={12} /> Export PDF
            </button>
            {isManager && <button
              onClick={() => setShowClear(true)}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition-colors"
            >
              <Trash2 size={12} /> Year-End Clear
            </button>}
          </div>
        </div>

        {/* Manager Tabs */}
        <div className="flex items-center gap-1 mb-6 border-b border-border pb-0 flex-wrap">
            <button onClick={() => setTab('overview')} className={`flex items-center gap-1.5 px-4 py-2 text-xs font-medium border-b-2 transition-colors -mb-px ${tab === 'overview' ? 'border-foreground text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
              <LayoutGrid size={12} /> Overview
            </button>
            <button onClick={() => setTab('calendar')} className={`flex items-center gap-1.5 px-4 py-2 text-xs font-medium border-b-2 transition-colors -mb-px ${tab === 'calendar' ? 'border-foreground text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
              <Calendar size={12} /> Execution Calendar
            </button>
            <button onClick={() => setTab('commons')} className={`flex items-center gap-1.5 px-4 py-2 text-xs font-medium border-b-2 transition-colors -mb-px ${tab === 'commons' ? 'border-foreground text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
              <Globe size={12} /> Commons View
            </button>
          <button onClick={() => setTab('file-wall')} className={`flex items-center gap-1.5 px-4 py-2 text-xs font-medium border-b-2 transition-colors -mb-px ${tab === 'file-wall' ? 'border-foreground text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
            <Download size={12} /> File Wall
          </button>
        </div>

        {tab === 'overview' && (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <StatCard label="Total Initiatives" value={totalInitiatives} />
              <StatCard label="Pending Review" value={totalPending} highlight />
              <StatCard label="Approved" value={totalApproved} />
              <StatCard label="Avg Impact Score" value={avgScore} />
            </div>

            {/* Performance Graph */}
            <PerformanceGraph data={councils} />
            <br />

            {/* Council grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {councils.map(council => (
                <Link
                  key={council.id}
                  to={`/council/${council.id}`}
                  className="border border-border rounded-xl p-4 bg-card hover:bg-muted/40 transition-colors group"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      {council.iconUrl ? <img src={council.iconUrl} alt="" className="w-8 h-8 rounded-lg object-cover flex-shrink-0" /> : <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ backgroundColor: council.color }}>{council.name[0]}</div>}
                      <div>
                        <p className="text-sm font-medium leading-tight">{council.name}</p>
                        <p className="text-xs text-muted-foreground">Impact Score: {council.impactScore}</p>
                      </div>
                    </div>
                    <ChevronRight size={14} className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity mt-1" />
                  </div>

                  {/* Progress bar */}
                  <div className="progress-bar mb-3" title={`Actual score ${council.impactScore}/100; bar uses an adaptive scale for comparison`}>
                    <div className="progress-bar-fill" style={{ width: `${Math.min(council.impactScore / visualScoreCeiling * 100, 100)}%` }} />
                  </div>

                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><LayoutGrid size={10} /> {council.initiativeCount}</span>
                    {council.pendingCount > 0 && (
                      <span className="flex items-center gap-1 text-amber-600"><Clock size={10} /> {council.pendingCount} pending</span>
                    )}
                    {council.approvedCount > 0 && (
                      <span className="flex items-center gap-1 text-emerald-600"><CheckCircle size={10} /> {council.approvedCount}</span>
                    )}
                    {council.rejectedCount > 0 && (
                      <span className="flex items-center gap-1 text-red-500"><XCircle size={10} /> {council.rejectedCount}</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}

        {tab === 'calendar' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-sm font-semibold">Global Execution Calendar</h2>
              <p className="text-xs text-muted-foreground">Master view of all council initiatives and delivery dates.</p>
            </div>
            <div className="bg-card border border-border rounded-2xl p-5">
              <CalendarView 
                events={councils.flatMap(c => {
                  const data = storeData[c.id] || {};
                  return (data.initiatives || []).map(ini => ({
                    ...ini,
                    councilName: c.name,
                    councilId: c.id,
                    date: ini.executionDate
                  }));
                })} 
              />
            </div>
          </div>
        )}

        {tab === 'commons' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h2 className="text-sm font-semibold">Global Commons View</h2>
                <p className="text-xs text-muted-foreground text-left">This is how the shared board appears to all council members.</p>
              </div>
              {isManager && <button
                onClick={() => setShowCommons(true)}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-foreground text-background rounded-lg hover:opacity-90 transition-opacity"
              >
                <Settings size={12} /> Configure Global Boards
              </button>}
            </div>
            <CommonsView />
          </div>
        )}

        {tab === 'file-wall' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h2 className="text-sm font-semibold">Common File Wall</h2>
                <p className="text-xs text-muted-foreground text-left">Files shared by any council will appear here for everyone to access.</p>
              </div>
            </div>
            <div className="bg-card border border-border rounded-2xl p-12 text-center">
              <Download size={48} className="mx-auto text-muted-foreground/30 mb-4" />
              <h2 className="text-lg font-semibold">Common File Wall</h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">Configure and open the shared Google Drive folder for every council.</p>
              <Link to="/files" className="inline-flex px-4 py-2 bg-foreground text-background rounded-lg text-xs font-medium">Open File Wall</Link>
            </div>
          </div>
        )}
      </div>

      {showPDF   && <PDFReport councils={councils} storeData={storeData} onClose={() => setShowPDF(false)} />}
      {isManager && showClear && <YearEndClear session={session} onClose={() => setShowClear(false)} onShowPDF={() => setShowPDF(true)} />}
      {isManager && showCreds && <MemberCredentials storeData={storeData} session={session} onClose={() => setShowCreds(false)} onRefresh={loadData} />}
      {isManager && showStaffCreds && <StaffCredentials session={session} onClose={() => setShowStaffCreds(false)} />}
      {isManager && showCommons && <CommonsManager session={session} onClose={() => setShowCommons(false)} />}
    </div>
  );
}

function StatCard({ label, value, highlight }) {
  return (
    <div className={`border rounded-xl p-4 ${highlight ? 'border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800' : 'border-border bg-card'}`}>
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}
