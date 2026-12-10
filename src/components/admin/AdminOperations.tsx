import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CalendarPlus,
  Download,
  History,
  Plus,
  RotateCcw,
  Save,
  Search,
  Server,
  Shield,
  Trash2,
} from 'lucide-react';
import { useEcosystem } from '../../context/EcosystemContext';
import type { ContentRevision, EnquiryItem, SiteSettings, StaffRole } from '../../types/cms';

interface AdminOperationsProps {
  section: 'enquiries' | 'users' | 'settings' | 'revisions';
  onScheduleEnquiry?: (enquiry: EnquiryItem) => void;
}

export const AdminOperations: React.FC<AdminOperationsProps> = ({
  section,
  onScheduleEnquiry,
}) => {
  const {
    enquiries,
    users,
    siteSettings,
    revisions,
    activityLogs,
    brands,
    pages,
    projects,
    founderProfile,
    corporateProfile,
    updateEnquiryStatus,
    deleteEnquiry,
    saveUserAccount,
    deleteUserAccount,
    saveSiteSettings,
    restoreRevision,
  } = useEcosystem();

  const [enqFilter, setEnqFilter] = useState<'all' | EnquiryItem['status']>('all');
  const [enqSearch, setEnqSearch] = useState('');
  const [selectedEnqId, setSelectedEnqId] = useState<string>(enquiries[0]?.id || '');
  const [notesDraft, setNotesDraft] = useState('');

  const [newUser, setNewUser] = useState({
    uid: '',
    email: '',
    displayName: '',
    role: 'editor' as StaffRole,
    status: 'active' as 'active' | 'suspended',
  });

  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);
  const [healthInfo, setHealthInfo] = useState<{ status?: string; uptimeSeconds?: number; timestamp?: string } | null>(null);
  const [selectedRev, setSelectedRev] = useState<ContentRevision | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setSettingsDraft(JSON.parse(JSON.stringify(siteSettings)) as SiteSettings);
  }, [siteSettings]);

  useEffect(() => {
    if (section === 'settings') {
      fetch('/api/health')
        .then((r) => r.json())
        .then((data) => setHealthInfo(data))
        .catch(() => setHealthInfo(null));
    }
  }, [section]);

  const filteredEnquiries = useMemo(() => {
    const q = enqSearch.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (enqFilter !== 'all' && e.status !== enqFilter) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.subject.toLowerCase().includes(q)
      );
    });
  }, [enquiries, enqFilter, enqSearch]);

  const activeEnquiry = enquiries.find((e) => e.id === selectedEnqId) || filteredEnquiries[0] || null;

  useEffect(() => {
    if (activeEnquiry) {
      setNotesDraft(activeEnquiry.adminNotes || '');
    }
  }, [activeEnquiry?.id]);

  // Module K: Contact & Enquiries
  if (section === 'enquiries') {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-1">
            Module K · Correspondence Desk
          </p>
          <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
            Enquiries & Executive Inbox
          </h1>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <div className="flex flex-wrap gap-2">
            {(['all', 'new', 'in_review', 'responded', 'archived'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setEnqFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs border capitalize ${
                  enqFilter === st
                    ? 'border-[#C8A97E] bg-[#C8A97E]/12 text-[#F4F5F7]'
                    : 'border-white/10 text-[#98A0AE]'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#98A0AE] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={enqSearch}
              onChange={(e) => setEnqSearch(e.target.value)}
              placeholder="Search enquiries..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#0D0F14] border border-white/12 text-xs text-[#F4F5F7]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#0D0F14] divide-y divide-white/8">
            {filteredEnquiries.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#7A8291]">No enquiries in this view.</p>
            ) : (
              filteredEnquiries.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedEnqId(item.id)}
                  className={`w-full text-left p-4 space-y-1 transition-colors ${
                    activeEnquiry?.id === item.id ? 'bg-[#C8A97E]/10' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[#C8A97E] uppercase">{item.category}</span>
                    <span className="text-[#7A8291]">{item.status.replace('_', ' ')}</span>
                  </div>
                  <p className="text-sm font-medium text-[#F4F5F7] truncate">{item.subject}</p>
                  <p className="text-xs text-[#98A0AE] truncate">
                    {item.name} · {item.email}
                  </p>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#0D0F14] p-6">
            {activeEnquiry ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/8">
                  <div>
                    <p className="text-xs font-mono text-[#C8A97E] uppercase">
                      {activeEnquiry.category} {activeEnquiry.brandSlug ? `· ${activeEnquiry.brandSlug}` : ''}
                    </p>
                    <h2 className="font-display text-2xl font-light text-[#F4F5F7] mt-1">
                      {activeEnquiry.subject}
                    </h2>
                    <p className="text-xs text-[#98A0AE] mt-1">
                      From {activeEnquiry.name} ({activeEnquiry.email})
                      {activeEnquiry.organization ? ` · ${activeEnquiry.organization}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {onScheduleEnquiry && (
                      <button
                        type="button"
                        onClick={() => onScheduleEnquiry(activeEnquiry)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C8A97E]/40 text-xs text-[#C8A97E] hover:bg-[#C8A97E]/10"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" /> Schedule Follow-Up
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void deleteEnquiry(activeEnquiry.id)}
                      className="p-2 rounded-lg text-[#98A0AE] hover:text-red-400 hover:bg-red-500/10"
                      title="Delete enquiry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-[#07080A] border border-white/8 text-sm text-[#D4D8E0] whitespace-pre-line leading-relaxed">
                  {activeEnquiry.message}
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[#98A0AE] mr-2">Workflow Status:</span>
                    {(['new', 'in_review', 'responded', 'archived'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => void updateEnquiryStatus(activeEnquiry.id, st, notesDraft)}
                        className={`px-3 py-1.5 rounded text-xs capitalize border ${
                          activeEnquiry.status === st
                            ? 'border-[#C8A97E] bg-[#C8A97E] text-[#07080A] font-medium'
                            : 'border-white/12 text-[#D4D8E0]'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                      Internal Executive Notes
                    </label>
                    <textarea
                      rows={3}
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => void updateEnquiryStatus(activeEnquiry.id, activeEnquiry.status, notesDraft)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium"
                  >
                    <Save className="w-3.5 h-3.5" /> Save Notes
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#7A8291] py-12 text-center">
                Select an enquiry to review details and update workflow notes.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Module L: Users & RBAC Security
  if (section === 'users') {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-1">
            Module L · Security & RBAC
          </p>
          <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
            User Accounts & Role Permissions
          </h1>
          <p className="text-xs text-[#98A0AE] mt-1">
            Enforced at both Firestore Security Rules and Admin UI level across 5 distinct executive roles.
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-5 space-y-4">
          <p className="text-xs uppercase tracking-[0.14em] text-[#C8A97E] flex items-center gap-2">
            <Shield className="w-4 h-4" /> Provision Staff Role Record
          </p>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <input
              type="text"
              value={newUser.uid}
              onChange={(e) => setNewUser({ ...newUser, uid: e.target.value })}
              placeholder="Firebase Auth UID"
              className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs font-mono text-[#F4F5F7]"
            />
            <input
              type="email"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              placeholder="Staff email"
              className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
            />
            <input
              type="text"
              value={newUser.displayName}
              onChange={(e) => setNewUser({ ...newUser, displayName: e.target.value })}
              placeholder="Full name"
              className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
            />
            <select
              value={newUser.role}
              onChange={(e) => setNewUser({ ...newUser, role: e.target.value as StaffRole })}
              className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
            >
              <option value="super_admin">Super Admin</option>
              <option value="admin">Admin</option>
              <option value="content_manager">Content Manager</option>
              <option value="brand_manager">Brand Manager</option>
              <option value="editor">Editor</option>
            </select>
            <button
              type="button"
              onClick={async () => {
                if (!newUser.uid.trim() || !newUser.email.trim()) return;
                await saveUserAccount(newUser, true);
                setNewUser({ uid: '', email: '', displayName: '', role: 'editor', status: 'active' });
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" /> Assign Role
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0D0F14] divide-y divide-white/8">
          {users.map((u) => (
            <div key={u.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#F4F5F7]">{u.displayName}</p>
                <p className="text-xs text-[#98A0AE]">
                  {u.email} · <span className="font-mono text-[#7A8291]">{u.uid}</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={u.role}
                  onChange={(e) => void saveUserAccount({ ...u, role: e.target.value as StaffRole }, false)}
                  className="px-2.5 py-1.5 rounded bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                >
                  <option value="super_admin">Super Admin</option>
                  <option value="admin">Admin</option>
                  <option value="content_manager">Content Manager</option>
                  <option value="brand_manager">Brand Manager</option>
                  <option value="editor">Editor</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    void saveUserAccount(
                      { ...u, status: u.status === 'active' ? 'suspended' : 'active' },
                      false
                    )
                  }
                  className="px-2.5 py-1.5 rounded border border-white/12 text-xs text-[#D4D8E0]"
                >
                  {u.status === 'active' ? 'Active' : 'Suspended'}
                </button>
                <button
                  type="button"
                  onClick={() => void deleteUserAccount(u.uid)}
                  className="p-1.5 text-[#98A0AE] hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Module M: System Settings
  if (section === 'settings') {
    const exportBackup = () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        siteSettings,
        founderProfile,
        corporateProfile,
        brands,
        pages,
        projects,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rht-ventures-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-1">
              Module M · Infrastructure
            </p>
            <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
              System Settings & Backups
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportBackup}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/15 text-xs text-[#F4F5F7] hover:border-[#C8A97E]"
            >
              <Download className="w-3.5 h-3.5" /> Export JSON Backup
            </button>
            <button
              type="button"
              onClick={async () => {
                await saveSiteSettings(settingsDraft);
                setNotice('System settings saved.');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium"
            >
              <Save className="w-3.5 h-3.5" /> Save Settings
            </button>
          </div>
        </div>

        {notice && (
          <p className="text-xs text-[#C8A97E] bg-[#C8A97E]/10 border border-[#C8A97E]/25 rounded-lg px-4 py-2">
            {notice}
          </p>
        )}

        <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                Site Identity Name
              </label>
              <input
                type="text"
                value={settingsDraft.siteName}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, siteName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                Primary Domain
              </label>
              <input
                type="text"
                value={settingsDraft.domain || ''}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, domain: e.target.value })}
                placeholder="https://rhtventures.com"
                className="w-full px-3.5 py-2 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                Executive Contact Email
              </label>
              <input
                type="email"
                value={settingsDraft.contactEmail || ''}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, contactEmail: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-white/8 space-y-3">
            <label className="flex items-center gap-2.5 text-sm text-[#F4F5F7]">
              <input
                type="checkbox"
                checked={settingsDraft.maintenanceMode}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, maintenanceMode: e.target.checked })
                }
                className="accent-[#C8A97E]"
              />
              Enable Public Maintenance Mode (Admin CMS remains accessible to staff)
            </label>
            <input
              type="text"
              value={settingsDraft.maintenanceMessage || ''}
              onChange={(e) =>
                setSettingsDraft({ ...settingsDraft, maintenanceMessage: e.target.value })
              }
              placeholder="Maintenance banner notice shown to public visitors"
              className="w-full px-3.5 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
            />
          </div>

          <div className="pt-4 border-t border-white/8 flex flex-wrap items-center gap-6 text-xs font-mono text-[#98A0AE]">
            <span className="inline-flex items-center gap-2 text-[#F4F5F7]">
              <Server className="w-4 h-4 text-[#C8A97E]" />
              API Runtime: {healthInfo?.status || 'checking...'}
            </span>
            {typeof healthInfo?.uptimeSeconds === 'number' && (
              <span>Uptime: {healthInfo.uptimeSeconds}s</span>
            )}
            {healthInfo?.timestamp && <span>Checked: {new Date(healthInfo.timestamp).toLocaleTimeString()}</span>}
          </div>
        </div>
      </div>
    );
  }

  // Module N: Revision History & Immutable Activity Logs
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-1">
          Module N · Governance & Recovery
        </p>
        <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
          Revision History & Immutable Audit Logs
        </h1>
      </div>

      {notice && (
        <p className="text-xs text-[#C8A97E] bg-[#C8A97E]/10 border border-[#C8A97E]/25 rounded-lg px-4 py-2">
          {notice}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="rounded-xl border border-white/10 bg-[#0D0F14] overflow-hidden">
          <div className="px-4 py-3 border-b border-white/8 text-xs uppercase tracking-[0.14em] text-[#98A0AE] flex items-center gap-2">
            <History className="w-3.5 h-3.5 text-[#C8A97E]" /> Saved Content Revisions ({revisions.length})
          </div>
          <div className="divide-y divide-white/8 max-h-[540px] overflow-y-auto">
            {revisions.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#7A8291]">
                Revisions are captured automatically whenever pages, brands, profiles, or settings are saved.
              </p>
            ) : (
              revisions.map((rev) => (
                <div key={rev.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-[#C8A97E] uppercase">
                      {rev.entityType} · {rev.entityTitle}
                    </p>
                    <p className="text-xs text-[#D4D8E0] truncate mt-0.5">{rev.summary}</p>
                    <p className="text-[11px] text-[#7A8291] font-mono">
                      {rev.editorEmail || rev.editorUid} ·{' '}
                      {rev.createdAt ? new Date(rev.createdAt).toLocaleString() : 'Recent'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedRev(rev)}
                      className="px-2.5 py-1 rounded border border-white/12 text-[11px] text-[#D4D8E0]"
                    >
                      Inspect
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await restoreRevision(rev);
                        setNotice(`Restored snapshot for ${rev.entityTitle}.`);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#C8A97E] text-[#07080A] text-[11px] font-medium"
                    >
                      <RotateCcw className="w-3 h-3" /> Restore
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0D0F14] overflow-hidden">
          <div className="px-4 py-3 border-b border-white/8 text-xs uppercase tracking-[0.14em] text-[#98A0AE] flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-[#C8A97E]" /> Immutable Activity Logs ({activityLogs.length})
          </div>
          <div className="divide-y divide-white/8 max-h-[540px] overflow-y-auto">
            {activityLogs.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#7A8291]">No audit log entries recorded yet.</p>
            ) : (
              activityLogs.map((log) => (
                <div key={log.id} className="p-4 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[#C8A97E]">{log.action}</span>
                    <span className="text-[#7A8291]">
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : 'Now'}
                    </span>
                  </div>
                  <p className="text-xs text-[#F4F5F7]">{log.summary}</p>
                  <p className="text-[11px] text-[#7A8291] font-mono">{log.actorEmail}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {selectedRev && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setSelectedRev(null)}
        >
          <div
            className="max-w-2xl w-full max-h-[82vh] overflow-y-auto rounded-xl border border-white/15 bg-[#0D0F14] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl text-[#F4F5F7]">
                Snapshot: {selectedRev.entityTitle}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedRev(null)}
                className="text-xs text-[#98A0AE] hover:text-white"
              >
                Close
              </button>
            </div>
            <pre className="p-4 rounded-lg bg-[#07080A] border border-white/10 text-[11px] font-mono text-[#B6BDC9] overflow-x-auto">
              {JSON.stringify(selectedRev.snapshot, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
