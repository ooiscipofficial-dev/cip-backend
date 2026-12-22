import { councilApi } from '../api/councilApi';

const STORAGE_KEY = 'councilhub_session';

export function getSession() {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    return normalizeSession(session);
  } catch {
    return null;
  }
}

export function setSession(session) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeSession(session)));
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}

export function normalizeRole(role) {
  return String(role || '').trim().toLowerCase();
}

export function getSessionType(session) {
  const explicitType = normalizeRole(session?.type || session?.userType || session?.accountType);
  if (explicitType) return explicitType;

  const role = normalizeRole(session?.role);
  if (role === 'manager') return 'manager';
  if (role) return 'member';

  return '';
}

export function getSessionCouncilId(session) {
  return String(session?.councilId || session?.councilID || session?.council_id || session?.id || '').trim();
}

export function isMember(session) {
  return getSessionType(session) === 'member';
}

export function isOwnCouncilMember(session, councilId) {
  return (isMember(session) || isHoc(session)) && getSessionCouncilId(session) === String(councilId || '').trim();
}

export function isPresident(session) {
  const role = normalizeRole(session?.role);
  if (getSessionType(session) === 'hoc') return true;
  return role === 'president' || role === 'council president' || role.includes('president');
}

export function isManager(session) {
  return getSessionType(session) === 'manager';
}

export function isHoc(session) {
  return ['hoc', 'hoc_secretary'].includes(getSessionType(session));
}

export function isHocSecretary(session) {
  return getSessionType(session) === 'hoc_secretary';
}

export function isTeacher(session) {
  return getSessionType(session) === 'teacher';
}

export function isPrivileged(session) {
  return isManager(session) || isHoc(session);
}

function normalizeSession(session, fallbackCouncilId) {
  if (!session || typeof session !== 'object') return session;

  const type = getSessionType(session) || 'member';
  const councilId = getSessionCouncilId(session) || fallbackCouncilId;

  return {
    ...session,
    type,
    councilId,
  };
}

export async function memberLogin(username, password, councilId) {
  try {
    const result = await councilApi.loginMember(username, password, councilId);

    if (result.success) {
      const session = normalizeSession({ ...result.session, token: result.token }, councilId);
      setSession(session);
      return { success: true, session };
    }

    return { success: false, error: result.error || 'Invalid credentials' };
  } catch (error) {
    console.error('Login Error:', error);
    return { success: false, error: 'Connection failed' };
  }
}

export async function managerLogin(username, password) {
  try {
    const credentials = { username, password };
    const result = await councilApi.loginManager(credentials);

    if (result.success) {
      const session = normalizeSession({ type: 'manager', role: 'manager', name: result.session?.name || username || 'Manager', username: result.session?.username || username || 'manager', token: result.token });
      return {
        success: true,
        session,
      };
    }

    return { success: false, error: result.error };
  } catch {
    return { success: false, error: 'Server connection failed' };
  }
}

export async function hocLogin(username, password) {
  try {
    const result = await councilApi.loginHoc({ username, password });

    if (result.success) {
      const session = normalizeSession({
        type: result.session?.type || 'hoc',
        role: result.session?.role || 'hoc',
        councilId: result.session?.councilId || 'head-of-councils',
        name: result.session?.name || 'Head of Councils',
        username: result.session?.username || username,
        token: result.token,
      });
      return {
        success: true,
        session,
      };
    }

    return { success: false, error: result.error || 'Invalid credentials' };
  } catch {
    return { success: false, error: 'Server connection failed' };
  }
}

export async function teacherLogin(username, password) {
  try {
    const result = await councilApi.loginTeacher({ username, password });
    if (result.success) {
      const session = normalizeSession({
        type: 'teacher',
        role: 'teacher',
        name: result.session?.name || username,
        username: result.session?.username || username,
        token: result.token,
      });
      return { success: true, session };
    }
    return { success: false, error: result.error || 'Invalid teacher credentials' };
  } catch {
    return { success: false, error: 'Server connection failed' };
  }
}
