import React from 'react';
import {
  Activity,
  Briefcase,
  FileText,
  FolderKanban,
  History,
  Image as ImageIcon,
  Inbox,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { useEcosystem } from '../../context/EcosystemContext';
import { formatBytes } from '../../utils/ecosystem';
import { AdminCvStorageCard } from './AdminCvStorageCard';

interface AdminOverviewProps {
  onNavigateTab: (tab: string) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({ onNavigateTab }) => {
  const {
    brands,
    pages,
    projects,
    mediaAssets,
    enquiries,
    revisions,
    activityLogs,
    brandMetrics,
    isSeededInFirestore,
  } = useEcosystem();

  const publishedBrands = brands.filter((b) => b.status === 'published').length;
  const draftBrands = brands.filter((b) => b.status === 'draft').length;
  const publishedPages = pages.filter((p) => p.status === 'published').length;
  const newEnquiries = enquiries.filter((e) => e.status === 'new').length;
  const totalMediaBytes = mediaAssets.reduce((sum, item) => sum + (item.sizeBytes || 0), 0);

  const cards = [
    {
      label: 'Published Brands',
      value: `${publishedBrands} / ${brands.length}`,
      detail: `${draftBrands} draft · ${brandMetrics.length} live milestones`,
      icon: Layers,
      tab: 'brands',
    },
    {
      label: 'CMS Pages',
      value: `${publishedPages} / ${pages.length}`,
      detail: 'Controlled visual builder records',
      icon: FileText,
      tab: 'pages',
    },
    {
      label: 'Running Projects',
      value: String(projects.filter((p) => p.status === 'published').length),
      detail: `${projects.length} total tracked across brands`,
      icon: FolderKanban,
      tab: 'projects',
    },
    {
      label: 'Executive Enquiries',
      value: String(enquiries.length),
      detail: `${newEnquiries} awaiting review`,
      icon: Inbox,
      tab: 'enquiries',
    },
    {
      label: 'Media Assets',
      value: String(mediaAssets.length),
      detail: `${formatBytes(totalMediaBytes)} catalogued`,
      icon: ImageIcon,
      tab: 'media',
    },
    {
      label: 'Saved Revisions',
      value: String(revisions.length),
      detail: `${activityLogs.length} audit log events`,
      icon: History,
      tab: 'revisions',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-2">
            Ecosystem Command
          </p>
          <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
            Executive Dashboard
          </h1>
          <p className="text-sm text-[#98A0AE] mt-1">
            Live database counts and recent editorial activity across RHT Ventures Ltd.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-[#98A0AE] px-3.5 py-2 rounded-lg border border-white/10 bg-[#0D0F14]">
          <ShieldCheck className="w-4 h-4 text-[#C8A97E]" />
          <span>{isSeededInFirestore ? 'Firestore Live Sync Active' : 'Starter Template Mode (Not Yet Seeded)'}</span>
        </div>
      </div>

      {/* Live Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className="text-left p-5 rounded-xl border border-white/10 bg-[#0D0F14] hover:border-[#C8A97E]/45 transition-colors space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.14em] text-[#98A0AE]">
                  {card.label}
                </span>
                <Icon className="w-4 h-4 text-[#C8A97E]" />
              </div>
              <p className="font-display text-3xl font-light tabular-nums text-[#F4F5F7]">
                {card.value}
              </p>
              <p className="text-xs text-[#7A8291]">{card.detail}</p>
            </button>
          );
        })}
      </div>

      {/* Founder CV / Resume PDF Storage */}
      <AdminCvStorageCard />

      {/* Two-column live activity panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[#F4F5F7] flex items-center gap-2">
              <Inbox className="w-4 h-4 text-[#C8A97E]" />
              Recent Enquiries
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('enquiries')}
              className="text-xs text-[#C8A97E] hover:underline"
            >
              Open Inbox
            </button>
          </div>
          {enquiries.length === 0 ? (
            <p className="text-xs text-[#7A8291] py-6 text-center">
              No public enquiries received yet.
            </p>
          ) : (
            <div className="divide-y divide-white/8">
              {enquiries.slice(0, 5).map((enq) => (
                <div key={enq.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm text-[#F4F5F7] truncate">{enq.subject}</p>
                    <p className="text-xs text-[#98A0AE] truncate">
                      {enq.name} · {enq.email}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono uppercase text-[#C8A97E] shrink-0">
                    {enq.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[#F4F5F7] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#C8A97E]" />
              Recent Audit Trail
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('revisions')}
              className="text-xs text-[#C8A97E] hover:underline"
            >
              Full Audit Log
            </button>
          </div>
          {activityLogs.length === 0 ? (
            <p className="text-xs text-[#7A8291] py-6 text-center">
              Audit events appear automatically as you edit content.
            </p>
          ) : (
            <div className="divide-y divide-white/8">
              {activityLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="py-2.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-[#F4F5F7] truncate">{log.summary}</p>
                    <p className="text-[11px] text-[#7A8291] font-mono truncate">
                      {log.actorEmail} · {log.action}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-[#7A8291] shrink-0">
                    {log.createdAt ? new Date(log.createdAt).toLocaleDateString() : 'Now'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Portfolio Brand Summary Strip */}
      <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-[#F4F5F7] flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#C8A97E]" />
            Multi-Brand Registry Snapshot
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('brands')}
            className="text-xs text-[#C8A97E] hover:underline"
          >
            Manage All Brands
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {brands.map((brand) => (
            <div
              key={brand.id}
              className="p-4 rounded-lg border border-white/8 bg-[#07080A] flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: brand.theme.accent }}
                  />
                  <p className="text-sm font-medium text-[#F4F5F7] truncate">{brand.name}</p>
                </div>
                <p className="text-xs text-[#7A8291] truncate mt-0.5">
                  /ventures/brands/{brand.slug}
                </p>
              </div>
              <span className="text-[11px] font-mono uppercase text-[#98A0AE] shrink-0">
                {brand.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
