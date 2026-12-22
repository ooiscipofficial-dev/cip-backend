import { useEffect, useState } from 'react';
import { Eye, EyeOff, Key, Plus, Save, Trash2, X } from 'lucide-react';
import { getHocStaffCredential, getTeacherCredentials, saveHocStaffCredential, saveTeacherCredentials } from '../../lib/dataStore';

export default function StaffCredentials({ session, onClose }) {
  const [tab, setTab] = useState('hoc');
  const [hocAccounts, setHocAccounts] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [showPasswords, setShowPasswords] = useState({});
  const hocAccountRowsValid = hocAccounts.every(account => {
    const values = [account.name, account.username, account.password].map(value => String(value || '').trim());
    return values.every(value => !value) || values.every(Boolean);
  });
  const hocHasCompleteAccount = hocAccounts.some(account => account.name?.trim() && account.username?.trim() && account.password);
  const hocUsernamesUnique = new Set(hocAccounts.filter(account => account.name?.trim() && account.username?.trim() && account.password).map(account => account.username.trim().toLowerCase())).size === hocAccounts.filter(account => account.name?.trim() && account.username?.trim() && account.password).length;

  useEffect(() => {
    Promise.all([getHocStaffCredential(session?.token), getTeacherCredentials(session?.token)])
      .then(([hocCredential, teacherCredentials]) => {
        setHocAccounts((hocCredential || []).map((credential, index) => ({ ...credential, key: credential.id || `${credential.staffType}-${index}` })));
        setTeachers((teacherCredentials || []).map(credential => ({ ...credential, key: credential.id || credential.username })));
      })
      .catch(error => setNotice(error.message || 'Could not load staff credentials.'))
      .finally(() => setLoading(false));
  }, [session?.token]);

  async function saveHocs() {
    setSaving(true);
    setNotice('');
    try {
      const saved = await saveHocStaffCredential(hocAccounts.map(({ key, ...account }) => account), session?.token);
      setHocAccounts(saved.map((credential, index) => ({ ...credential, key: `${credential.staffType}-${index}` })));
      setNotice('HOC and HOC Secretary accounts saved.');
    } catch (error) {
      setNotice(error.message || 'Could not save HOC team accounts.');
    } finally {
      setSaving(false);
    }
  }

  async function saveTeachers() {
    setSaving(true);
    setNotice('');
    try {
      const saved = await saveTeacherCredentials(teachers, session?.token);
      const currentByUsername = new Map(teachers.map(credential => [credential.username, credential]));
      setTeachers(saved.map(credential => ({ ...currentByUsername.get(credential.username), ...credential, key: currentByUsername.get(credential.username)?.key || credential.username })));
      setNotice('Teacher accounts saved.');
    } catch (error) {
      setNotice(error.message || 'Could not save teacher accounts. Check usernames are unique and passwords are set.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-card border border-border rounded-2xl shadow-xl">
        <header className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b border-border bg-card">
          <div className="flex items-center gap-2"><Key size={16} /><h2 className="text-base font-semibold">Staff Credentials</h2></div>
          <button onClick={onClose} aria-label="Close" className="p-1 text-muted-foreground hover:text-foreground"><X size={18} /></button>
        </header>
        <div className="p-5">
          <div className="flex gap-2 border-b border-border mb-5">
            <button onClick={() => setTab('hoc')} className={`px-3 py-2 text-sm border-b-2 -mb-px ${tab === 'hoc' ? 'border-foreground font-semibold' : 'border-transparent text-muted-foreground'}`}>HOC Team (2 + 2)</button>
            <button onClick={() => setTab('teachers')} className={`px-3 py-2 text-sm border-b-2 -mb-px ${tab === 'teachers' ? 'border-foreground font-semibold' : 'border-transparent text-muted-foreground'}`}>Teachers</button>
          </div>
          {loading ? <p className="py-8 text-center text-sm text-muted-foreground">Loading staff credentials…</p> : tab === 'hoc' ? (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">Four individual logins share the HOC council workspace: two Heads of Councils and two HOC Secretaries.</p>
              {hocAccounts.map((account, index) => <div key={account.key || index} className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-4">
                <p className="self-center text-xs font-semibold">{account.staffType === 'hoc_secretary' ? `HOC Secretary ${index - 1}` : `Head of Councils ${index + 1}`}</p>
                <input aria-label="Account display name" value={account.name || ''} onChange={event => setHocAccounts(current => current.map((item, i) => i === index ? { ...item, name: event.target.value } : item))} placeholder="Display name" className="rounded-lg border border-border bg-background px-3 py-2 text-sm" />
                <input aria-label="Account username" value={account.username || ''} onChange={event => setHocAccounts(current => current.map((item, i) => i === index ? { ...item, username: event.target.value } : item))} placeholder="Username" className="rounded-lg border border-border bg-background px-3 py-2 text-sm" />
                <div className="relative"><input aria-label="Account password" type={showPasswords[index] ? 'text' : 'password'} value={account.password || ''} onChange={event => setHocAccounts(current => current.map((item, i) => i === index ? { ...item, password: event.target.value } : item))} placeholder="Password" className="w-full rounded-lg border border-border bg-background px-3 py-2 pr-9 text-sm" /><button type="button" aria-label={showPasswords[index] ? 'Hide password' : 'Show password'} onClick={() => setShowPasswords(current => ({ ...current, [index]: !current[index] }))} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">{showPasswords[index] ? <EyeOff size={14} /> : <Eye size={14} />}</button></div>
              </div>)}
              <button onClick={saveHocs} disabled={saving || !hocHasCompleteAccount || !hocAccountRowsValid || !hocUsernamesUnique} className="inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm text-background disabled:opacity-50"><Save size={14} /> Save HOC team accounts</button>
              <p className="text-[11px] text-muted-foreground">Save any completed account now. Leave the other slots blank to configure them later; partially filled slots need a name, username, and password.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3"><p className="text-xs text-muted-foreground">Create an individual account for each teacher. These accounts can review initiatives but can’t edit credential or global board settings.</p><button onClick={() => setTeachers(current => [...current, { key: `new-${Date.now()}`, name: '', username: '', password: '' }])} className="shrink-0 inline-flex items-center gap-1 px-3 py-2 text-xs border border-border rounded-lg hover:bg-muted"><Plus size={13} /> Add teacher</button></div>
              {teachers.length === 0 && <p className="p-5 text-center text-sm text-muted-foreground border border-dashed border-border rounded-xl">No teacher accounts yet.</p>}
              {teachers.map((teacher, index) => (
                <div key={teacher.key || teacher.id || index} className="grid sm:grid-cols-3 gap-2 p-3 border border-border rounded-xl">
                  <input aria-label="Teacher name" value={teacher.name || ''} onChange={event => setTeachers(current => current.map((item, i) => i === index ? { ...item, name: event.target.value } : item))} placeholder="Teacher name" className="px-3 py-2 text-sm border border-border rounded-lg bg-background" />
                  <input aria-label="Teacher username" value={teacher.username || ''} onChange={event => setTeachers(current => current.map((item, i) => i === index ? { ...item, username: event.target.value } : item))} placeholder="Username" className="px-3 py-2 text-sm border border-border rounded-lg bg-background" />
                  <div className="flex gap-2">
                    <div className="relative flex-1"><input aria-label="Teacher password" type={showPasswords[index] ? 'text' : 'password'} value={teacher.password || ''} onChange={event => setTeachers(current => current.map((item, i) => i === index ? { ...item, password: event.target.value } : item))} placeholder="Password" className="w-full px-3 pr-9 py-2 text-sm border border-border rounded-lg bg-background" /><button type="button" aria-label={showPasswords[index] ? 'Hide password' : 'Show password'} onClick={() => setShowPasswords(current => ({ ...current, [index]: !current[index] }))} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground">{showPasswords[index] ? <EyeOff size={14} /> : <Eye size={14} />}</button></div>
                    <button aria-label="Remove teacher" onClick={() => setTeachers(current => current.filter((_, i) => i !== index))} className="px-2 text-muted-foreground hover:text-red-600"><Trash2 size={15} /></button>
                  </div>
                </div>
              ))}
              <button onClick={saveTeachers} disabled={saving} className="inline-flex items-center gap-2 px-4 py-2 text-sm rounded-lg bg-foreground text-background disabled:opacity-50"><Save size={14} /> Save teacher accounts</button>
            </div>
          )}
          {notice && <p role="status" className="mt-4 text-sm text-muted-foreground">{notice}</p>}
        </div>
      </div>
    </div>
  );
}

function StaffField({ label, value, onChange, secret = false, show = false, onToggle }) {
  return <label className="block text-xs font-medium">{label}<div className="relative mt-1"><input type={secret && !show ? 'password' : 'text'} value={value} onChange={event => onChange(event.target.value)} className="w-full px-3 py-2 pr-10 text-sm border border-border rounded-lg bg-background" />{secret && <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={onToggle} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">{show ? <EyeOff size={14} /> : <Eye size={14} />}</button>}</div></label>;
}
