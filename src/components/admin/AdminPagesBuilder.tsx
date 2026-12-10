import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Monitor,
  Plus,
  Save,
  Smartphone,
  Tablet,
  Trash2,
} from 'lucide-react';
import { useEcosystem } from '../../context/EcosystemContext';
import type { CmsPage, PageSection, PageSectionType } from '../../types/cms';
import { slugify } from '../../utils/ecosystem';
import { SectionRenderer } from '../../pages/DynamicCmsPage';

const SECTION_TYPES: { type: PageSectionType; label: string }[] = [
  { type: 'hero', label: 'Hero Banner' },
  { type: 'about', label: 'About / Narrative' },
  { type: 'statistics', label: 'Live Statistics' },
  { type: 'gallery', label: 'Media Gallery' },
  { type: 'projects', label: 'Projects Showcase' },
  { type: 'brands', label: 'Brands Grid' },
  { type: 'testimonials', label: 'Endorsement / Quote' },
  { type: 'timeline', label: 'Timeline' },
  { type: 'services', label: 'Services / Pillars' },
  { type: 'contact', label: 'Contact Callout' },
  { type: 'footer', label: 'Closing CTA Banner' },
];

function createDefaultSection(type: PageSectionType): PageSection {
  return {
    id: `sec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    heading: `New ${type.charAt(0).toUpperCase() + type.slice(1)} Section`,
    subheading: 'RHT Ventures Ltd.',
    body: 'Editable section narrative. Customize text, media, layout, and spacing directly from the inspector.',
    backgroundTone: 'obsidian',
    spacing: 'standard',
    layout: 'split',
    animation: 'fade-up',
    isVisible: true,
  };
}

export const AdminPagesBuilder: React.FC = () => {
  const { pages, savePage, duplicatePage, deletePage } = useEcosystem();

  const [selectedId, setSelectedId] = useState<string>(pages[0]?.id || '');
  const [draft, setDraft] = useState<CmsPage | null>(pages[0] || null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'off' | 'desktop' | 'tablet' | 'mobile'>('off');
  const [confirmDelete, setConfirmDelete] = useState<CmsPage | null>(null);

  const sortedPages = useMemo(
    () => [...pages].sort((a, b) => a.sortOrder - b.sortOrder),
    [pages]
  );

  const selectPage = (page: CmsPage) => {
    setSelectedId(page.id);
    setDraft(JSON.parse(JSON.stringify(page)) as CmsPage);
    setIsCreatingNew(false);
    setStatusMessage(null);
  };

  const startNewPage = () => {
    const newPage: CmsPage = {
      id: '',
      slug: `custom-page-${Date.now().toString(36).slice(-4)}`,
      title: 'Untitled Page',
      routePath: `/p/custom-page-${Date.now().toString(36).slice(-4)}`,
      status: 'draft',
      sortOrder: pages.length + 1,
      sections: [createDefaultSection('hero'), createDefaultSection('about')],
      seo: { title: '', description: '' },
    };
    setSelectedId('__new__');
    setDraft(newPage);
    setIsCreatingNew(true);
    setStatusMessage(null);
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    setStatusMessage(null);
    try {
      const cleanSlug = slugify(draft.slug || draft.title) || `page-${Date.now().toString(36)}`;
      const routePath =
        draft.routePath.startsWith('/') && !isCreatingNew
          ? draft.routePath
          : `/p/${cleanSlug}`;
      await savePage(
        {
          ...draft,
          id: isCreatingNew ? undefined : draft.id,
          slug: cleanSlug,
          routePath,
        },
        isCreatingNew
      );
      setIsCreatingNew(false);
      setStatusMessage('Page saved & revision recorded.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to save page.');
    } finally {
      setSaving(false);
    }
  };

  const updateSection = (idx: number, patch: Partial<PageSection>) => {
    if (!draft) return;
    const next = [...draft.sections];
    next[idx] = { ...next[idx], ...patch };
    setDraft({ ...draft, sections: next });
  };

  const moveSection = (idx: number, delta: -1 | 1) => {
    if (!draft) return;
    const target = idx + delta;
    if (target < 0 || target >= draft.sections.length) return;
    const next = [...draft.sections];
    const [removed] = next.splice(idx, 1);
    next.splice(target, 0, removed);
    setDraft({ ...draft, sections: next });
  };

  const duplicateSection = (idx: number) => {
    if (!draft) return;
    const copy: PageSection = {
      ...draft.sections[idx],
      id: `sec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      heading: `${draft.sections[idx].heading} (Copy)`,
    };
    const next = [...draft.sections];
    next.splice(idx + 1, 0, copy);
    setDraft({ ...draft, sections: next });
  };

  const removeSection = (idx: number) => {
    if (!draft) return;
    const next = draft.sections.filter((_, i) => i !== idx);
    setDraft({ ...draft, sections: next });
  };

  const addSection = (type: PageSectionType) => {
    if (!draft) return;
    setDraft({ ...draft, sections: [...draft.sections, createDefaultSection(type)] });
  };

  const previewWidthClass =
    previewMode === 'mobile'
      ? 'max-w-[390px]'
      : previewMode === 'tablet'
        ? 'max-w-[768px]'
        : 'max-w-full';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-1">
            Modules B & C
          </p>
          <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
            Pages & Visual Builder
          </h1>
        </div>
        <button
          type="button"
          onClick={startNewPage}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92] transition-colors self-start"
        >
          <Plus className="w-4 h-4" />
          New Page
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Page Registry List */}
        <div className="xl:col-span-4 rounded-xl border border-white/10 bg-[#0D0F14] overflow-hidden">
          <div className="px-4 py-3 border-b border-white/8 text-xs uppercase tracking-[0.14em] text-[#98A0AE]">
            Pages ({sortedPages.length})
          </div>
          <div className="divide-y divide-white/8 max-h-[640px] overflow-y-auto">
            {sortedPages.map((pg) => (
              <div
                key={pg.id}
                className={`p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                  selectedId === pg.id ? 'bg-[#C8A97E]/10' : 'hover:bg-white/[0.03]'
                }`}
                onClick={() => selectPage(pg)}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F4F5F7] truncate">{pg.title}</p>
                  <p className="text-xs font-mono text-[#7A8291] truncate">
                    {pg.routePath} · {pg.status}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => void duplicatePage(pg)}
                    title="Duplicate page"
                    className="p-1.5 rounded text-[#98A0AE] hover:text-white hover:bg-white/10"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(pg)}
                    title="Delete page"
                    className="p-1.5 rounded text-[#98A0AE] hover:text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Visual Page Builder Inspector */}
        <div className="xl:col-span-8 space-y-6">
          {draft ? (
            <>
              <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/8">
                  <div className="flex items-center gap-2">
                    <span className="text-xs uppercase tracking-[0.16em] text-[#C8A97E]">
                      {isCreatingNew ? 'Creating Custom Page' : `Editing: ${draft.title}`}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center rounded-lg border border-white/10 bg-[#07080A] p-0.5">
                      {(
                        [
                          { id: 'off', label: 'Edit', icon: null },
                          { id: 'desktop', label: '1440', icon: Monitor },
                          { id: 'tablet', label: '768', icon: Tablet },
                          { id: 'mobile', label: '390', icon: Smartphone },
                        ] as const
                      ).map((mode) => {
                        const Icon = mode.icon;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => setPreviewMode(mode.id)}
                            className={`px-2.5 py-1.5 rounded text-[11px] flex items-center gap-1 transition-colors ${
                              previewMode === mode.id
                                ? 'bg-[#C8A97E] text-[#07080A] font-medium'
                                : 'text-[#98A0AE] hover:text-white'
                            }`}
                          >
                            {Icon && <Icon className="w-3.5 h-3.5" />}
                            {mode.label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSave}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92] disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {saving ? 'Saving...' : 'Save Page'}
                    </button>
                  </div>
                </div>

                {statusMessage && (
                  <p className="text-xs text-[#C8A97E] bg-[#C8A97E]/10 border border-[#C8A97E]/25 rounded-lg px-3.5 py-2">
                    {statusMessage}
                  </p>
                )}

                {/* Metadata Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                      Page Title
                    </label>
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                      Slug
                    </label>
                    <input
                      type="text"
                      value={draft.slug}
                      onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#07080A] border border-white/12 text-sm font-mono text-[#F4F5F7]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                      Status
                    </label>
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setDraft({ ...draft, status: e.target.value as CmsPage['status'] })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="scheduled">Scheduled</option>
                    </select>
                  </div>
                </div>

                {draft.status === 'scheduled' && (
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                      Scheduled Publication Date
                    </label>
                    <input
                      type="datetime-local"
                      value={draft.scheduledAt || ''}
                      onChange={(e) => setDraft({ ...draft, scheduledAt: e.target.value })}
                      className="px-3.5 py-2 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
                    />
                  </div>
                )}

                {/* Per-Page SEO */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/8">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                      SEO Meta Title
                    </label>
                    <input
                      type="text"
                      value={draft.seo?.title || ''}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          seo: { description: draft.seo?.description || '', ...draft.seo, title: e.target.value },
                        })
                      }
                      placeholder="Custom search title"
                      className="w-full px-3.5 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                      SEO Meta Description
                    </label>
                    <input
                      type="text"
                      value={draft.seo?.description || ''}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          seo: { title: draft.seo?.title || '', ...draft.seo, description: e.target.value },
                        })
                      }
                      placeholder="Concise page description for search engines"
                      className="w-full px-3.5 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                    />
                  </div>
                </div>
              </div>

              {/* Live Responsive Preview OR Section Editor */}
              {previewMode !== 'off' ? (
                <div className="rounded-xl border border-white/15 bg-[#040507] p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono text-[#98A0AE]">
                    <span>Live Viewport Preview ({previewMode.toUpperCase()})</span>
                    <span>Route: {draft.routePath}</span>
                  </div>
                  <div
                    className={`mx-auto w-full ${previewWidthClass} border border-white/15 rounded-lg overflow-hidden bg-[#07080A]`}
                  >
                    {draft.sections.filter((s) => s.isVisible).length === 0 ? (
                      <p className="p-10 text-center text-xs text-[#98A0AE]">
                        No visible sections configured.
                      </p>
                    ) : (
                      draft.sections
                        .filter((s) => s.isVisible)
                        .map((sec) => <SectionRenderer key={sec.id} section={sec} />)
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Add Section Toolbar */}
                  <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-4">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-3">
                      Add Section Block (11 Controlled Types)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {SECTION_TYPES.map((item) => (
                        <button
                          key={item.type}
                          type="button"
                          onClick={() => addSection(item.type)}
                          className="px-3 py-1.5 rounded-lg border border-white/12 bg-[#07080A] text-xs text-[#D4D8E0] hover:border-[#C8A97E] hover:text-[#C8A97E] transition-colors"
                        >
                          + {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Section Cards */}
                  {draft.sections.map((section, idx) => (
                    <div
                      key={section.id}
                      className={`rounded-xl border bg-[#0D0F14] p-5 space-y-4 ${
                        section.isVisible ? 'border-white/10' : 'border-white/5 opacity-60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/8">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-mono text-[#C8A97E]">
                            #{idx + 1} · {section.type.toUpperCase()}
                          </span>
                          <span className="text-xs text-[#98A0AE] truncate max-w-[200px]">
                            {section.heading}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveSection(idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded text-[#98A0AE] hover:text-white disabled:opacity-30"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSection(idx, 1)}
                            disabled={idx === draft.sections.length - 1}
                            className="p-1.5 rounded text-[#98A0AE] hover:text-white disabled:opacity-30"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateSection(idx, { isVisible: !section.isVisible })}
                            className="p-1.5 rounded text-[#98A0AE] hover:text-white"
                            title={section.isVisible ? 'Hide section' : 'Show section'}
                          >
                            {section.isVisible ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateSection(idx)}
                            className="p-1.5 rounded text-[#98A0AE] hover:text-white"
                            title="Duplicate section"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeSection(idx)}
                            className="p-1.5 rounded text-[#98A0AE] hover:text-red-400"
                            title="Remove section"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-[11px] text-[#98A0AE] mb-1">Heading</label>
                          <input
                            type="text"
                            value={section.heading}
                            onChange={(e) => updateSection(idx, { heading: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#98A0AE] mb-1">Subheading / Eyebrow</label>
                          <input
                            type="text"
                            value={section.subheading || ''}
                            onChange={(e) => updateSection(idx, { subheading: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] text-[#98A0AE] mb-1">Body Copy</label>
                          <textarea
                            rows={2}
                            value={section.body || ''}
                            onChange={(e) => updateSection(idx, { body: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#98A0AE] mb-1">Media URL (Optional)</label>
                          <input
                            type="text"
                            value={section.mediaUrl || ''}
                            onChange={(e) => updateSection(idx, { mediaUrl: e.target.value })}
                            placeholder="/src/assets/images/..."
                            className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] text-[#98A0AE] mb-1">CTA Label</label>
                            <input
                              type="text"
                              value={section.ctaLabel || ''}
                              onChange={(e) => updateSection(idx, { ctaLabel: e.target.value })}
                              className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#98A0AE] mb-1">CTA Route</label>
                            <input
                              type="text"
                              value={section.ctaHref || ''}
                              onChange={(e) => updateSection(idx, { ctaHref: e.target.value })}
                              placeholder="/contact"
                              className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Design Controls */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                        <select
                          aria-label="Background tone"
                          value={section.backgroundTone}
                          onChange={(e) =>
                            updateSection(idx, {
                              backgroundTone: e.target.value as PageSection['backgroundTone'],
                            })
                          }
                          className="px-2.5 py-1.5 rounded bg-[#07080A] border border-white/10 text-xs text-[#D4D8E0]"
                        >
                          <option value="obsidian">Tone: Obsidian</option>
                          <option value="graphite">Tone: Graphite</option>
                          <option value="elevated">Tone: Elevated</option>
                        </select>
                        <select
                          aria-label="Spacing"
                          value={section.spacing}
                          onChange={(e) =>
                            updateSection(idx, {
                              spacing: e.target.value as PageSection['spacing'],
                            })
                          }
                          className="px-2.5 py-1.5 rounded bg-[#07080A] border border-white/10 text-xs text-[#D4D8E0]"
                        >
                          <option value="compact">Spacing: Compact</option>
                          <option value="standard">Spacing: Standard</option>
                          <option value="spacious">Spacing: Spacious</option>
                        </select>
                        <select
                          aria-label="Layout"
                          value={section.layout}
                          onChange={(e) =>
                            updateSection(idx, {
                              layout: e.target.value as PageSection['layout'],
                            })
                          }
                          className="px-2.5 py-1.5 rounded bg-[#07080A] border border-white/10 text-xs text-[#D4D8E0]"
                        >
                          <option value="split">Layout: Split</option>
                          <option value="centered">Layout: Centered</option>
                          <option value="grid">Layout: Grid</option>
                        </select>
                        <select
                          aria-label="Animation"
                          value={section.animation}
                          onChange={(e) =>
                            updateSection(idx, {
                              animation: e.target.value as PageSection['animation'],
                            })
                          }
                          className="px-2.5 py-1.5 rounded bg-[#07080A] border border-white/10 text-xs text-[#D4D8E0]"
                        >
                          <option value="fade-up">Motion: Fade Up</option>
                          <option value="parallax">Motion: Parallax</option>
                          <option value="none">Motion: None</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-12 text-center text-sm text-[#98A0AE]">
              Select a page on the left or create a new custom page.
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-xl border border-white/15 bg-[#0D0F14] p-6 space-y-5">
            <h3 className="font-display text-xl text-[#F4F5F7]">Confirm Page Deletion</h3>
            <p className="text-sm text-[#98A0AE]">
              Permanently remove <span className="text-white">{confirmDelete.title}</span> ({confirmDelete.routePath})? This action is logged in the audit trail.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-lg border border-white/15 text-xs text-[#F4F5F7]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deletePage(confirmDelete.id, confirmDelete.title);
                  if (selectedId === confirmDelete.id) {
                    setDraft(null);
                    setSelectedId('');
                  }
                  setConfirmDelete(null);
                }}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-500"
              >
                Delete Page
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
