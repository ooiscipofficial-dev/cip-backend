// export const API_BASE = "http://127.0.0.1:8787/api"; // For local dev
export const API_BASE = "https://councilhub-backend.oois-cip-official.workers.dev/api"; // For production

function stripSensitiveFields(data) {
  if (!data || typeof data !== 'object') return data;
  if (Array.isArray(data)) return data.map(stripSensitiveFields);

  return Object.fromEntries(
    Object.entries(data)
      .filter(([key]) => key !== 'credentials' && key !== 'password' && key !== 'username')
      .map(([key, value]) => [key, stripSensitiveFields(value)])
  );
}

export const councilApi = {
  async getCouncilData(councilId) {
    try {
      const res = await fetch(`${API_BASE}/council/data?id=${councilId}`);
      if (!res.ok) throw new Error("Network response was not ok");
      
      const processed = stripSensitiveFields(await res.json());

      // Return a clean object natively returned by the D1 backend
      return {
        id: councilId,
        padlets: processed.padlets || {}, 
        initiatives: processed.initiatives || [],
        pendingList: processed.pendingList || [],
        approvedList: processed.approvedList || [],
        rejectedList: processed.rejectedList || [],
        successfulInitiatives: processed.successfulInitiatives || [],
        info: processed.info || {},
        calendarEvents: processed.calendarEvents || [],
        ...processed 
      };
    } catch (error) {
      console.error("Fetch Error:", error);
      return {
        id: councilId,
        members: [],
        padlets: {},
        initiatives: [],
        pendingList: [],
        approvedList: [],
        rejectedList: [],
        info: {}
      };
    }
  },

  async getMembers(councilId) {
    try {
      const data = await this.getCouncilData(councilId);
      
      return [];
    } catch (error) {
      console.error("Member Hunt Error:", error);
      return [];
    }
  },

  async saveCouncilData(councilId, fullData, token) {
    // This now only saves basic council info per the new backend design
    const res = await fetch(`${API_BASE}/council/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify({ id: councilId, ...fullData })
    });
    return res.ok;
  },

  // --- NEW TARGETED D1 API ENDPOINTS ---

  async saveInitiativeAPI(data) {
    const res = await fetch(`${API_BASE}/initiatives/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.token || ''}` },
      body: JSON.stringify(data)
    });
    return res.ok;
  },

  async saveCollaboratorsAPI({ initiativeId, collaboratingCouncils, token }) {
    const res = await fetch(`${API_BASE}/initiatives/collaborators`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`
      },
      body: JSON.stringify({ initiativeId, collaboratingCouncils })
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.error || payload.details || 'Failed to update collaborating councils');
    }
    return payload;
  },

  async approveInitiativeAPI(data) {
    const res = await fetch(`${API_BASE}/initiatives/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.token || ''}` },
      body: JSON.stringify(data)
    });
    return res.ok;
  },

  async rejectInitiativeAPI(data) {
    const res = await fetch(`${API_BASE}/initiatives/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.token || ''}` },
      body: JSON.stringify(data)
    });
    return res.ok;
  },

  async deleteInitiativeAPI(data) {
    const res = await fetch(`${API_BASE}/initiatives/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.token || ''}` },
      body: JSON.stringify(data)
    });
    return res.ok;
  },

  async completeInitiativeAPI(data) {
    const res = await fetch(`${API_BASE}/initiatives/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.token || ''}` },
      body: JSON.stringify(data)
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.error || payload.details || 'Failed to mark initiative completed');
    }
    return payload;
  },

  async addCommentAPI(data) {
    const res = await fetch(`${API_BASE}/initiatives/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.token || ''}` },
      body: JSON.stringify(data)
    });
    return res.ok;
  },

  async deleteCommentAPI(commentId, token) {
    const res = await fetch(`${API_BASE}/initiatives/comment/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify({ commentId })
    });
    return res.ok;
  },

  async getCredentialsAPI(councilId, token) {
    const res = await fetch(`${API_BASE}/credentials/list?councilId=${encodeURIComponent(councilId)}`, {
      headers: { Authorization: `Bearer ${token || ''}` },
      cache: 'no-store'
    });
    if (!res.ok) return {};
    const data = await res.json();
    return data.credentials || {};
  },

  async saveCredentialsAPI(councilId, credentials, token) {
    const res = await fetch(`${API_BASE}/credentials/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify({ councilId, credentials })
    });
    return res.ok;
  },

  async listCouncilsAPI() {
    const res = await fetch(`${API_BASE}/councils/all`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Object.values(data || {});
  },

  async createCouncilAPI(council, token) {
    const res = await fetch(`${API_BASE}/councils/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify(council)
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || payload.details || 'Failed to create council');
    return payload.council;
  },

  async deleteCouncilAPI(councilId, token) {
    const res = await fetch(`${API_BASE}/councils/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify({ councilId })
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || payload.details || 'Failed to delete council');
    return true;
  },

  async trackActivityAPI(activity) {
    await fetch(`${API_BASE}/activity/track`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(activity), keepalive: true });
  },

  async getActivityAPI(token) {
    const res = await fetch(`${API_BASE}/activity/list`, { headers: { Authorization: `Bearer ${token || ''}` }, cache: 'no-store' });
    if (!res.ok) return [];
    return (await res.json()).activity || [];
  },

  async getMonthlyActivityAPI(token, month) {
    const res = await fetch(`${API_BASE}/activity/monthly?month=${encodeURIComponent(month)}`, {
      headers: { Authorization: `Bearer ${token || ''}` },
      cache: 'no-store'
    });
    if (!res.ok) throw new Error('Failed to load activity audit');
    return (await res.json()).activity || [];
  },

  async getYearlyActivityAPI(token, year) {
    const res = await fetch(`${API_BASE}/activity/yearly?year=${encodeURIComponent(year)}`, {
      headers: { Authorization: `Bearer ${token || ''}` },
      cache: 'no-store'
    });
    if (!res.ok) throw new Error('Failed to load full-year activity audit');
    return (await res.json()).activity || [];
  },

  async getDriveLinkAPI(scope, councilId) {
    const params = new URLSearchParams({ scope });
    if (councilId) params.set('councilId', councilId);
    const res = await fetch(`${API_BASE}/drive/link?${params}`, { cache: 'no-store' });
    if (res.status === 404) throw new Error('Drive links are not available until the updated Worker is deployed.');
    if (!res.ok) throw new Error('Failed to load Drive link');
    return (await res.json()).url || '';
  },

  async saveDriveLinkAPI({ scope, councilId, url, token }) {
    const res = await fetch(`${API_BASE}/drive/link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify({ scope, councilId, url })
    });
    const payload = await res.json().catch(() => ({}));
    if (res.status === 404) throw new Error('Drive links are not available until the updated Worker is deployed.');
    if (!res.ok) throw new Error(payload.error || 'Failed to save Drive link');
    return payload.url;
  },

  async getSystemSettings() {
    const res = await fetch(`${API_BASE}/system/settings`);
    if (!res.ok) return { commonsPadlet: "", announcementsPadlet: "" };
    const data = await res.json();
    return data.settings || { commonsPadlet: "", announcementsPadlet: "" };
  },

  async saveSystemSettings(settings, token) {
    const res = await fetch(`${API_BASE}/system/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify(settings)
    });
    return res.ok;
  },

  // ------------------------------------

  async wipeRemoteDatabase(token) {
    const res = await fetch(`${API_BASE}/system/wipe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` }
    });
    if (!res.ok) throw new Error("Failed to wipe database");
    return await res.json();
  },

  // Auth
  async loginMember(username, password, councilId) {
    const res = await fetch(`${API_BASE}/login/member`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, councilId })
    });
    return await res.json();
  },

  async loginManager(credentials) {
    const res = await fetch(`${API_BASE}/login/manager`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials) 
    });
    return await res.json();
  },

  async loginHoc(credentials) {
    const res = await fetch(`${API_BASE}/login/hoc`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    return await res.json();
  },

  async loginTeacher(credentials) {
    const res = await fetch(`${API_BASE}/login/teacher`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    return await res.json();
  },

  async getHocStaffCredential(token) {
    const res = await fetch(`${API_BASE}/hoc/credentials`, { headers: { Authorization: `Bearer ${token || ''}` }, cache: 'no-store' });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || 'Failed to load HOC credentials');
    return payload.credentials || [];
  },

  async saveHocStaffCredential(credentials, token) {
    const res = await fetch(`${API_BASE}/hoc/credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify({ credentials })
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || 'Failed to save HOC credentials');
    return this.getHocStaffCredential(token);
  },

  async getTeacherCredentials(token) {
    const res = await fetch(`${API_BASE}/teacher/credentials`, { headers: { Authorization: `Bearer ${token || ''}` }, cache: 'no-store' });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || 'Failed to load teacher credentials');
    return payload.credentials || [];
  },

  async saveTeacherCredentials(credentials, token) {
    const res = await fetch(`${API_BASE}/teacher/credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify({ credentials })
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || 'Failed to save teacher credentials');
    return payload.credentials || [];
  },

  async getHocSectionsAPI(token) {
    const res = await fetch(`${API_BASE}/hoc/sections`, {
      headers: { Authorization: `Bearer ${token || ''}` },
      cache: 'no-store'
    });
    if (!res.ok) return [];
    return (await res.json()).sections || [];
  },

  async saveHocSectionsAPI(sections, token) {
    const res = await fetch(`${API_BASE}/hoc/sections`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`
      },
      body: JSON.stringify({ sections })
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || 'Failed to save Head of Councils sections');
    return payload.sections || sections;
  },

  async getBannersAPI(councilId = '') {
    const params = new URLSearchParams();
    if (councilId) params.set('councilId', councilId);
    const res = await fetch(`${API_BASE}/banners${params.toString() ? `?${params}` : ''}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to load council banners');
    return (await res.json()).banners || [];
  },

  async saveBannerAPI(banner, token) {
    const res = await fetch(`${API_BASE}/banners`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify(banner)
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || 'Failed to post council banner');
    return payload.banner;
  },

  async deleteBannerAPI(id, token) {
    const res = await fetch(`${API_BASE}/banners`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify({ id })
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || 'Failed to remove council banner');
    return true;
  }
};
