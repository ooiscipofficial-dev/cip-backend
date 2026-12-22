import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import { getSession, getSessionCouncilId, getSessionType } from '../src/lib/authStore';
import Auth from '../src/pages/Auth';
import ManagerDashboard from '../src/pages/ManagerDashboard';
import CouncilPage from '../src/pages/CouncilPage';
import Commons from '../src/pages/Commons';
import CommonFileWall from '../src/pages/CommonFileWall';
import GlobalCalendarPage from '../src/pages/GlobalCalendarPage';
import ActivityAuditPage from '../src/pages/ActivityAuditPage';
import HocDashboard from '../src/pages/HocDashboard';
import { getTheme } from '../src/lib/dataStore';

if (getTheme() === 'dark') document.documentElement.classList.add('dark');

// 1. IMPROVED RequireAuth
function RequireAuth({ children, allowedTypes }) {
  const session = getSession();
  
  if (!session) {
    return <Navigate to="/auth" replace />;
  }

  const userType = getSessionType(session);

  if (allowedTypes && !allowedTypes.includes(userType)) {
    return <Navigate to="/auth" replace />;
  }

  return children(session);
}

function App() {
  // We remove 'const session = getSession()' from here to prevent stale state loops

  return (
    <Router>
      <Routes>
        {/* Auth Page: Only accessible if NOT logged in */}
        <Route path="/auth" element={<Auth />} />

        {/* Manager Dashboard */}
        <Route path="/manager" element={
          <RequireAuth allowedTypes={['manager', 'teacher']}>
            {(session) => <ManagerDashboard session={session} />}
          </RequireAuth>
        } />

        <Route path="/manager/activity" element={
          <RequireAuth allowedTypes={['manager', 'teacher']}>
            {(session) => <ActivityAuditPage session={session} />}
          </RequireAuth>
        } />

        <Route path="/hoc" element={
          <RequireAuth allowedTypes={['hoc', 'hoc_secretary']}>
            {(session) => <HocDashboard session={session} />}
          </RequireAuth>
        } />

        <Route path="/hoc/activity" element={
          <RequireAuth allowedTypes={['hoc', 'hoc_secretary']}>
            {(session) => <ActivityAuditPage session={session} />}
          </RequireAuth>
        } />

        {/* Council page */}
        <Route path="/council/:councilId" element={
          <RequireAuth allowedTypes={['member', 'manager', 'teacher', 'hoc', 'hoc_secretary']}>
            {(session) => <CouncilPage session={session} />}
          </RequireAuth>
        } />

        {/* Commons */}
        <Route path="/commons" element={
          <RequireAuth allowedTypes={['member', 'manager', 'teacher']}>
            {(session) => <Commons session={session} />}
          </RequireAuth>
        } />

        {/* Common File Wall */}
        <Route path="/files" element={
          <RequireAuth allowedTypes={['member', 'manager', 'teacher']}>
            {(session) => <CommonFileWall session={session} />}
          </RequireAuth>
        } />

        {/* Global Calendar */}
        <Route path="/calendar" element={
          <RequireAuth allowedTypes={['member', 'manager', 'teacher']}>
            {(session) => <GlobalCalendarPage session={session} />}
          </RequireAuth>
        } />

        {/* Root Logic & Catch-all */}
        <Route path="/" element={<RootRedirect />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

// 2. NEW: RootRedirect component handles the logic without looping
function RootRedirect() {
  const session = getSession();
  if (!session) return <Navigate to="/auth" replace />;
  
  const userType = getSessionType(session);
  if (userType === 'manager') return <Navigate to="/manager" replace />;
  if (userType === 'teacher') return <Navigate to="/manager" replace />;
  if (userType === 'hoc' || userType === 'hoc_secretary') return <Navigate to="/hoc" replace />;
  
  return <Navigate to={`/council/${getSessionCouncilId(session)}`} replace />;
}

export default App;
