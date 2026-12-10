import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Database,
  FileText,
  FolderKanban,
  Globe,
  History,
  Image as ImageIcon,
  Inbox,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Navigation,
  Palette,
  Settings,
  Shield,
  UserCheck,
  X,
} from 'lucide-react';
import { useEcosystem } from '../context/EcosystemContext';
import type { EnquiryItem } from '../types/cms';
import { type AdminPermission, hasRolePermission } from '../utils/ecosystem';
import { SeoHead } from '../components/shared/SeoHead';
import { AdminOverview } from '../components/admin/AdminOverview';
import { AdminPagesBuilder } from '../components/admin/AdminPagesBuilder';
import { AdminPortfolioCorporate } from '../components/admin/AdminPortfolioCorporate';
import { AdminBrandsManager } from '../components/admin/AdminBrandsManager';
import { AdminProjectsManager } from '../components/admin/AdminProjectsManager';
import { AdminMediaLibrary } from '../components/admin/AdminMediaLibrary';
import { AdminThemeNavSeo } from '../components/admin/AdminThemeNavSeo';
import { AdminOperations } from '../components/admin/AdminOperations';
import { AdminExecutiveCalendar } from '../components/admin/AdminExecutiveCalendar';

interface NavEntry {
  id: string;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: AdminPermission;
}

const ADMIN_NAV: NavEntry[] = [
  { id: 'overview', label: 'Dashboard Overview', group: 'Command', icon: LayoutDashboard, permission: 'overview:read' },
  { id: 'pages', label: 'Pages & Visual Builder', group: 'Content', icon: FileText, permission: 'pages:write' },
  { id: 'portfolio', label: 'Personal Portfolio', group: 'Content', icon: UserCheck, permission: 'portfolio:write' },
  { id: 'corporate', label: 'RHT Corporate', group: 'Content', icon: Building2, permission: 'corporate:write' },
  { id: 'brands', label: 'Multi-Brand Registry', group: 'Content', icon: Layers, permission: 'brands:write' },
  { id: 'projects', label: 'Projects & Tracking', group: 'Content', icon: FolderKanban, permission: 'projects:write' },
  { id: 'media', label: 'Media Library', group: 'Assets', icon: ImageIcon, permission: 'media:write' },
  { id: 'theme', label: 'UI & Global Theme', group: 'Design', icon: Palette, permission: 'theme:write' },
  { id: 'navigation', label: 'Navigation Menus', group: 'Design', icon: Navigation, permission: 'navigation:write' },
  { id: 'seo', label: 'SEO & Sitemap', group: 'Design', icon: Globe, permission: 'seo:write' },
  { id: 'enquiries', label: 'Enquiries Inbox', group: 'Operations', icon: Inbox, permission: 'enquiries:manage' },
  { id: 'calendar', label: 'Executive Calendar', group: 'Operations', icon: Calendar, permission: 'calendar:manage' },
  { id: 'users', label: 'Users & RBAC', group: 'Governance', icon: Shield, permission: 'users:manage' },
  { id: 'settings', label: 'System Settings', group: 'Governance', icon: Settings, permission: 'settings:write' },
  { id: 'revisions', label: 'Revisions & Audit Logs', group: 'Governance', icon: History, permission: 'revisions:restore' },
];

export const AdminPage: React.FC = () => {
  const {
    authUser,
    authReady,
    staffRole,
    isStaff,
    isSeededInFirestore,
    signInAdmin,
    signOut,
    seedStarterData,
    enquiries,
  } = useEcosystem();

  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<string>(() => searchParams.get('tab') || 'overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [seedNotice, setSeedNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [calendarPrefill, setCalendarPrefill] = useState<EnquiryItem | null>(null);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && tabParam !== activeTab) {
      setActiveTab(tabParam);
    }
  }, [searchParams, activeTab]);

  const navigateAdminTab = (tabId: string) => {
    setActiveTab(tabId);
    setSidebarOpen(false);
    setSearchParams({ tab: tabId }, { replace: true });
  };

  const allowedNav = useMemo(
    () => ADMIN_NAV.filter((entry) => hasRolePermission(staffRole, entry.permission)),
    [staffRole]
  );

  const unreadEnquiries = enquiries.filter((e) => e.status === 'new').length;
  const activeEntry = allowedNav.find((n) => n.id === activeTab) || allowedNav[0];

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInAdmin();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setSeedNotice(null);
    try {
      await seedStarterData();
      setSeedNotice({
        type: 'success',
        message: 'Editable starter templates initialized in Firestore.',
      });
    } catch (err) {
      let readable = err instanceof Error ? err.message : 'Database initialization failed.';
      try {
        const parsed = JSON.parse(readable) as { error?: string; path?: string };
        if (parsed?.error) {
          readable = parsed.path ? `${parsed.error} (${parsed.path})` : parsed.error;
        }
      } catch {
        // Message is already plain text
      }
      setSeedNotice({ type: 'error', message: readable });
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#07080A] text-[#F4F5F7] flex items-center justify-center">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#98A0AE]">
          Verifying Executive Session...
        </p>
      </div>
    );
  }

  // Executive Sign-In Gate (unauthenticated or non-staff user)
  if (!authUser || !isStaff) {
    return (
      <div className="min-h-screen bg-[#07080A] text-[#F4F5F7] flex flex-col items-center justify-center p-6">
        <SeoHead
          seo={{ noindex: true }}
          fallbackTitle="Executive Admin CMS — RHT Ventures Ltd."
          fallbackDescription="Restricted RHT Ventures Ltd. centralized administration console."
        />
        <div className="max-w-md w-full rounded-xl border border-white/12 bg-[#0D0F14] p-8 sm:p-10 space-y-6 text-center">
          <div className="space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-[0.26em] text-[#C8A97E]">
              RHT VENTURES LTD.
            </p>
            <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
              Centralized Admin CMS
            </h1>
            <p className="text-xs text-[#98A0AE] leading-relaxed">
              Authorized executive staff only. Role-based access control is enforced across all CMS modules and Firestore rules.
            </p>
          </div>

          {authUser && !isStaff ? (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200 text-left space-y-1">
                <p className="font-medium">Access Restricted</p>
                <p>
                  Signed in as <span className="font-mono">{authUser.email}</span>, which does not currently hold an active staff role in RHT Ventures CMS.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                className="w-full py-2.5 rounded-lg border border-white/15 text-xs text-[#F4F5F7] hover:border-[#C8A97E]"
              >
                Sign Out & Switch Account
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="gsi-material-button mx-auto"
              >
                <span className="gsi-material-button-content-wrapper">
                  <span className="gsi-material-button-icon">
                    <svg viewBox="0 0 48 48" className="w-5 h-5">
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                    </svg>
                  </span>
                  <span className="gsi-material-button-contents">Sign in with Google</span>
                </span>
              </button>

              {authError && (
                <p role="alert" className="text-xs text-red-300">
                  {authError}
                </p>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-white/8">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-[#98A0AE] hover:text-[#C8A97E]"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Return to Public Ecosystem
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const groups = Array.from(new Set(allowedNav.map((n) => n.group)));

  return (
    <div className="min-h-screen bg-[#07080A] text-[#F4F5F7] flex">
      <SeoHead
        seo={{ noindex: true }}
        fallbackTitle={`${activeEntry?.label || 'Admin CMS'} — RHT Ventures Ltd.`}
        fallbackDescription="RHT Ventures Ltd. centralized administration console."
      />

      {/* Desktop 256px Executive Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0A0C10] border-r border-white/10 flex flex-col justify-between transition-transform lg:translate-x-0 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="h-16 px-5 border-b border-white/8 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#C8A97E]">
                RHT VENTURES
              </p>
              <p className="text-[11px] text-[#7A8291]">Admin CMS Console</p>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 text-[#98A0AE] hover:text-white"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-3 space-y-5" aria-label="Admin CMS navigation">
            {groups.map((grp) => (
              <div key={grp} className="space-y-1">
                <p className="px-3 text-[10px] font-mono uppercase tracking-[0.18em] text-[#666E7C]">
                  {grp}
                </p>
                {allowedNav
                  .filter((n) => n.group === grp)
                  .map((entry) => {
                    const Icon = entry.icon;
                    const isActive = (activeEntry?.id || 'overview') === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => navigateAdminTab(entry.id)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs transition-colors ${
                          isActive
                            ? 'bg-[#C8A97E]/15 text-[#F4F5F7] border border-[#C8A97E]/30'
                            : 'text-[#98A0AE] hover:text-[#F4F5F7] hover:bg-white/[0.03] border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon className="w-4 h-4 shrink-0 text-[#C8A97E]" />
                          <span className="truncate">{entry.label}</span>
                        </span>
                        {entry.id === 'enquiries' && unreadEnquiries > 0 && (
                          <span className="text-[10px] font-mono text-[#07080A] bg-[#C8A97E] px-1.5 py-0.5 rounded">
                            {unreadEnquiries}
                          </span>
                        )}
                      </button>
                    );
                  })}
              </div>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-white/8 space-y-3">
          <div className="text-xs">
            <p className="text-[#F4F5F7] truncate">{authUser.displayName || authUser.email}</p>
            <p className="text-[11px] font-mono uppercase text-[#C8A97E]">{staffRole?.replace('_', ' ')}</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/"
              className="text-[11px] text-[#98A0AE] hover:text-white inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3 h-3" /> Public Site
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="text-[11px] text-[#98A0AE] hover:text-red-300 inline-flex items-center gap-1"
            >
              <LogOut className="w-3 h-3" /> Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Executive Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 border-b border-white/8 bg-[#0A0C10]/90 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-white/10 text-[#D4D8E0]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs font-mono text-[#98A0AE] flex items-center gap-2">
              <span className="text-[#7A8291]">RHT CMS</span>
              <span>/</span>
              <span className="text-[#F4F5F7]">{activeEntry?.label || 'Overview'}</span>
            </div>
          </div>

          <Link
            to="/"
            className="text-xs text-[#C8A97E] hover:underline"
          >
            View Live Ecosystem →
          </Link>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* One-Click Database Seed Banner when Firestore hasn't been initialized yet */}
          {!isSeededInFirestore && (
            <div className="p-4 rounded-xl border border-[#C8A97E]/35 bg-[#C8A97E]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Database className="w-5 h-5 text-[#C8A97E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-[#F4F5F7]">
                    Initialize Editable Starter Ecosystem in Firestore
                  </p>
                  <p className="text-xs text-[#D4D8E0] mt-0.5">
                    Currently displaying local starter templates. Seed them once to Firestore so all edits, brand themes, and live metrics persist across sessions.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeed()}
                className="px-4 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92] shrink-0 disabled:opacity-50"
              >
                {seeding ? 'Seeding Database...' : 'Seed Starter Data'}
              </button>
            </div>
          )}

          {seedNotice && (
            <p
              role={seedNotice.type === 'error' ? 'alert' : 'status'}
              className={`text-xs rounded-lg px-4 py-2.5 border ${
                seedNotice.type === 'error'
                  ? 'text-red-300 bg-red-500/10 border-red-500/30'
                  : 'text-[#C8A97E] bg-[#C8A97E]/10 border-[#C8A97E]/25'
              }`}
            >
              {seedNotice.message}
            </p>
          )}

          {activeEntry?.id === 'overview' && <AdminOverview onNavigateTab={navigateAdminTab} />}
          {activeEntry?.id === 'pages' && <AdminPagesBuilder />}
          {activeEntry?.id === 'portfolio' && <AdminPortfolioCorporate mode="portfolio" />}
          {activeEntry?.id === 'corporate' && <AdminPortfolioCorporate mode="corporate" />}
          {activeEntry?.id === 'brands' && <AdminBrandsManager />}
          {activeEntry?.id === 'projects' && <AdminProjectsManager />}
          {activeEntry?.id === 'media' && <AdminMediaLibrary />}
          {activeEntry?.id === 'theme' && <AdminThemeNavSeo section="theme" />}
          {activeEntry?.id === 'navigation' && <AdminThemeNavSeo section="navigation" />}
          {activeEntry?.id === 'seo' && <AdminThemeNavSeo section="seo" />}
          {activeEntry?.id === 'enquiries' && (
            <AdminOperations
              section="enquiries"
              onScheduleEnquiry={(enq) => {
                setCalendarPrefill(enq);
                navigateAdminTab('calendar');
              }}
            />
          )}
          {activeEntry?.id === 'calendar' && (
            <AdminExecutiveCalendar
              prefillEnquiry={calendarPrefill}
              onClearPrefill={() => setCalendarPrefill(null)}
            />
          )}
          {activeEntry?.id === 'users' && <AdminOperations section="users" />}
          {activeEntry?.id === 'settings' && <AdminOperations section="settings" />}
          {activeEntry?.id === 'revisions' && <AdminOperations section="revisions" />}
        </main>
      </div>
    </div>
  );
};
