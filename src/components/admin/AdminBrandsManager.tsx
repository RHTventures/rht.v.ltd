import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { uploadPermanentMediaFile } from '../../lib/permanentMedia';
import { STARTER_ASSETS } from '../../data/starterData';
import {
  buildFilledCartstacksBrand,
  CARTSTACKS_LOGO_URL,
} from '../../data/cartstacksBrandProfile';
import { useEcosystem } from '../../context/EcosystemContext';
import type { BrandEntity, BrandMetric, BrandThemeConfig } from '../../types/cms';
import { slugify } from '../../utils/ecosystem';
import { SafeImage } from '../shared/SafeImage';
import {
  BRAND_PAGE_LAYOUTS,
  DEFAULT_BRAND_PAGE_LAYOUT,
  getBrandPageLayoutMeta,
  resolveBrandPageLayout,
} from '../brand-template/brandLayouts';

const DEFAULT_BRAND_THEME: BrandThemeConfig = {
  background: '#080B10',
  surface: '#111622',
  accent: '#C8A97E',
  text: '#F4F5F7',
  mutedText: '#98A0AE',
  displayFont: 'Outfit',
  bodyFont: 'Plus Jakarta Sans',
  borderRadius: 12,
};

function extractErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  try {
    const parsed = JSON.parse(err.message) as { error?: string };
    if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
      return parsed.error;
    }
  } catch {
    // Plain error message
  }
  return err.message || fallback;
}

export const AdminBrandsManager: React.FC = () => {
  const {
    brands,
    brandMetrics,
    mediaAssets,
    saveBrand,
    duplicateBrand,
    archiveBrand,
    restoreBrand,
    deleteBrand,
    saveBrandMetric,
    deleteBrandMetric,
  } = useEcosystem();

  const sortedBrands = useMemo(
    () => [...brands].sort((a, b) => a.sortOrder - b.sortOrder),
    [brands]
  );

  const imageAssets = useMemo(
    () => mediaAssets.filter((m) => m.assetType === 'image' || m.assetType === 'logo'),
    [mediaAssets]
  );

  const [selectedId, setSelectedId] = useState<string>(sortedBrands[0]?.id || '');
  const [draft, setDraft] = useState<BrandEntity | null>(
    sortedBrands[0] ? (JSON.parse(JSON.stringify(sortedBrands[0])) as BrandEntity) : null
  );
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'coverImageUrl' | 'logoUrl' | null>(null);
  const [pickerField, setPickerField] = useState<'coverImageUrl' | 'logoUrl' | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<BrandEntity | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const cartstacksSyncedRef = useRef(false);

  // Sync CartStacks SaaS Agency profile into Firestore once for staff if not yet populated
  useEffect(() => {
    if (cartstacksSyncedRef.current) return;
    const syncKey = 'rht_cartstacks_brand_filled_v1';
    if (typeof window !== 'undefined' && window.localStorage.getItem(syncKey) === '1') {
      cartstacksSyncedRef.current = true;
      return;
    }
    const existingCartstacks = brands.find((b) => b.slug === 'cartstacks');
    if (
      existingCartstacks &&
      existingCartstacks.logoUrl === CARTSTACKS_LOGO_URL &&
      existingCartstacks.category === 'SaaS Solution Agency & Custom Software Engineering' &&
      (existingCartstacks.offerings?.length || 0) >= 4
    ) {
      cartstacksSyncedRef.current = true;
      if (typeof window !== 'undefined') window.localStorage.setItem(syncKey, '1');
      return;
    }
    cartstacksSyncedRef.current = true;
    const filled = buildFilledCartstacksBrand(existingCartstacks);
    void saveBrand(filled, !existingCartstacks || existingCartstacks.id === 'brand-cartstacks')
      .then((savedId) => {
        if (typeof window !== 'undefined') window.localStorage.setItem(syncKey, '1');
        if (draft?.slug === 'cartstacks') {
          setDraft({ ...filled, id: savedId });
          setSelectedId(savedId);
        }
      })
      .catch(() => {
        // Admin may be read-only editor or offline; manual Fill button remains available
      });
  }, [brands, draft?.slug, saveBrand]);

  const applyCartstacksPreset = async () => {
    if (!draft) return;
    const filled = buildFilledCartstacksBrand(draft);
    setDraft(filled);
    setSaving(true);
    setNotice(null);
    try {
      const savedId = await saveBrand(
        { ...filled, id: isNew ? undefined : filled.id },
        isNew
      );
      setIsNew(false);
      setSelectedId(savedId);
      setDraft({ ...filled, id: savedId });
      setNotice({
        type: 'success',
        message: 'CartStacks SaaS Solution Agency brand settings & main logo filled and saved.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Unable to save CartStacks brand settings.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const [metricForm, setMetricForm] = useState({
    periodLabel: 'Q1 2027',
    metricName: 'Operational Readiness Index',
    value: 50,
    unit: '%',
    milestoneNote: '',
  });

  const selectBrand = (brand: BrandEntity) => {
    setSelectedId(brand.id);
    const cloned = JSON.parse(JSON.stringify(brand)) as BrandEntity;
    cloned.pageLayout = resolveBrandPageLayout(cloned.pageLayout);
    setDraft(cloned);
    setIsNew(false);
    setNotice(null);
  };

  const startNewBrand = () => {
    const newBrand: BrandEntity = {
      id: '',
      slug: `new-venture-${Date.now().toString(36).slice(-4)}`,
      name: 'New Venture Brand',
      category: 'Technology',
      tagline: 'Independent operating brand under RHT Ventures Ltd.',
      description: 'Editable brand overview and market positioning.',
      story: '',
      mission: '',
      vision: '',
      logoText: 'NEW VENTURE',
      coverImageUrl: STARTER_ASSETS.brandAether,
      status: 'draft',
      sortOrder: brands.length + 1,
      pageLayout: DEFAULT_BRAND_PAGE_LAYOUT,
      theme: { ...DEFAULT_BRAND_THEME },
      offerings: [],
      gallery: [],
      socialLinks: [],
      customSections: [],
      seo: { title: '', description: '' },
    };
    setSelectedId('__new__');
    setDraft(newBrand);
    setIsNew(true);
    setNotice(null);
  };

  const applyBrandMedia = async (field: 'coverImageUrl' | 'logoUrl', url: string) => {
    if (!draft) return;
    const nextDraft: BrandEntity = { ...draft, [field]: url };
    setDraft(nextDraft);
    if (!isNew && nextDraft.id) {
      await saveBrand(
        {
          ...nextDraft,
          slug: slugify(nextDraft.slug || nextDraft.name),
        },
        false
      );
    }
  };

  const handleBrandImageUpload = async (
    field: 'coverImageUrl' | 'logoUrl',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !draft) return;
    setUploadingField(field);
    setNotice(null);
    try {
      const uploadedAsset = await uploadPermanentMediaFile(file, {
        folder: 'brands',
        assetTypeOverride: field === 'logoUrl' ? 'logo' : 'image',
        altText: `${draft.name} ${field === 'logoUrl' ? 'logo' : 'cover'}`,
      });

      await applyBrandMedia(field, uploadedAsset.url);
      setNotice({
        type: 'success',
        message: `Uploaded "${file.name}" permanently to cloud storage and set as active ${
          field === 'logoUrl' ? 'brand logo' : 'cover image'
        }.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Unable to upload brand asset.'),
      });
    } finally {
      setUploadingField(null);
      if (field === 'coverImageUrl' && coverInputRef.current) coverInputRef.current.value = '';
      if (field === 'logoUrl' && logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    setNotice(null);
    try {
      const normalizedLayout = resolveBrandPageLayout(draft.pageLayout);
      const savedId = await saveBrand(
        {
          ...draft,
          id: isNew ? undefined : draft.id,
          slug: slugify(draft.slug || draft.name),
          pageLayout: normalizedLayout,
        },
        isNew
      );
      setIsNew(false);
      setSelectedId(savedId);
      setDraft({ ...draft, id: savedId, pageLayout: normalizedLayout });
      setNotice({
        type: 'success',
        message: `Brand profile, "${getBrandPageLayoutMeta(normalizedLayout).shortLabel}" layout & isolated identity saved.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Unable to save brand.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const currentBrandMetrics = useMemo(() => {
    if (!draft || !draft.id) return [];
    return brandMetrics
      .filter((m) => m.brandId === draft.id || m.brandSlug === draft.slug)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [brandMetrics, draft]);

  const addMetric = async () => {
    if (!draft || !draft.id || !metricForm.periodLabel.trim()) return;
    const payload: Omit<BrandMetric, 'id'> = {
      brandId: draft.id,
      brandSlug: draft.slug,
      brandPublished: draft.status === 'published',
      periodLabel: metricForm.periodLabel.trim(),
      metricName: metricForm.metricName.trim() || 'Progress Index',
      value: Number(metricForm.value) || 0,
      unit: metricForm.unit.trim() || '%',
      milestoneNote: metricForm.milestoneNote.trim(),
      sortOrder: currentBrandMetrics.length + 1,
    };
    try {
      await saveBrandMetric(payload);
      setMetricForm({ ...metricForm, milestoneNote: '' });
      setNotice({ type: 'success', message: 'Live milestone metric saved to Firestore.' });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Unable to save milestone metric.'),
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-1">
            Module F · Multi-Brand Engine
          </p>
          <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
            Brand Portfolio & Isolated Themes
          </h1>
        </div>
        <button
          type="button"
          onClick={startNewBrand}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92] self-start"
        >
          <Plus className="w-4 h-4" /> Create New Brand
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Brand List */}
        <div className="xl:col-span-4 rounded-xl border border-white/10 bg-[#0D0F14] overflow-hidden">
          <div className="px-4 py-3 border-b border-white/8 text-xs uppercase tracking-[0.14em] text-[#98A0AE]">
            Brands ({sortedBrands.length})
          </div>
          <div className="divide-y divide-white/8">
            {sortedBrands.map((b) => (
              <div
                key={b.id}
                onClick={() => selectBrand(b)}
                className={`p-4 flex items-center justify-between gap-3 cursor-pointer ${
                  selectedId === b.id ? 'bg-[#C8A97E]/10' : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: b.theme.accent }}
                    />
                    <p className="text-sm font-medium text-[#F4F5F7] truncate">{b.name}</p>
                  </div>
                  <p className="text-xs font-mono text-[#7A8291] truncate mt-0.5">
                    /{b.slug} · {b.status} · {getBrandPageLayoutMeta(b.pageLayout).shortLabel}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => void duplicateBrand(b)}
                    title="Duplicate brand"
                    className="p-1.5 rounded text-[#98A0AE] hover:text-white"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  {b.status === 'archived' ? (
                    <button
                      type="button"
                      onClick={() => void restoreBrand(b)}
                      title="Restore brand"
                      className="p-1.5 rounded text-[#98A0AE] hover:text-[#C8A97E]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void archiveBrand(b)}
                      title="Archive brand"
                      className="p-1.5 rounded text-[#98A0AE] hover:text-amber-300"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(b)}
                    title="Delete brand"
                    className="p-1.5 rounded text-[#98A0AE] hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Brand Inspector */}
        <div className="xl:col-span-8 space-y-6">
          {draft ? (
            <>
              <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/8">
                  <div>
                    <p className="text-xs uppercase tracking-[0.14em] text-[#C8A97E]">
                      {isNew ? 'Creating Brand' : `Editing ${draft.name}`}
                    </p>
                    {!isNew && (
                      <Link
                        to={`/ventures/brands/${draft.slug}`}
                        className="inline-flex items-center gap-1 text-xs text-[#98A0AE] hover:text-white mt-0.5"
                      >
                        Preview public brand route <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(draft.slug === 'cartstacks' ||
                      draft.name.toLowerCase().includes('cartstack')) && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void applyCartstacksPreset()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#34D399]/35 bg-[#34D399]/10 text-[#34D399] text-xs font-medium hover:bg-[#34D399]/20 disabled:opacity-50"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Fill CartStacks Agency Settings
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSave}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92] disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {saving ? 'Saving...' : 'Save Brand'}
                    </button>
                  </div>
                </div>

                {notice && (
                  <p
                    className={`text-xs rounded-lg px-3.5 py-2 border ${
                      notice.type === 'error'
                        ? 'text-red-300 bg-red-500/10 border-red-500/30'
                        : 'text-[#C8A97E] bg-[#C8A97E]/10 border-[#C8A97E]/25'
                    }`}
                  >
                    {notice.message}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                      Brand Name
                    </label>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                      URL Slug
                    </label>
                    <input
                      type="text"
                      value={draft.slug}
                      onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-sm font-mono text-[#F4F5F7]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                      Status
                    </label>
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setDraft({ ...draft, status: e.target.value as BrandEntity['status'] })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                      Category
                    </label>
                    <input
                      type="text"
                      value={draft.category}
                      onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                      Sort Order
                    </label>
                    <input
                      type="number"
                      value={draft.sortOrder}
                      onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) || 0 })}
                      className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                      Logo Text Fallback
                    </label>
                    <input
                      type="text"
                      value={draft.logoText || ''}
                      onChange={(e) => setDraft({ ...draft, logoText: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                    />
                  </div>
                </div>

                {/* Brand Visual Assets: Cover Image & Logo */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(
                    [
                      {
                        field: 'coverImageUrl' as const,
                        label: 'Active Cover Image',
                        inputRef: coverInputRef,
                      },
                      {
                        field: 'logoUrl' as const,
                        label: 'Active Brand Logo',
                        inputRef: logoInputRef,
                      },
                    ] as const
                  ).map(({ field, label, inputRef }) => {
                    const currentVal = draft[field] || '';
                    return (
                      <div
                        key={field}
                        className="rounded-lg border border-white/10 bg-[#07080A] p-3.5 space-y-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-12 rounded bg-[#0D0F14] border border-white/10 overflow-hidden shrink-0">
                            <SafeImage
                              src={currentVal}
                              alt={label}
                              fallbackLabel="None"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <label className="block text-[10px] uppercase tracking-[0.14em] text-[#C8A97E] mb-1">
                              {label}
                            </label>
                            <input
                              type="text"
                              value={currentVal}
                              onChange={(e) => setDraft({ ...draft, [field]: e.target.value })}
                              placeholder="/uploads/... or https://..."
                              className="w-full px-2.5 py-1.5 rounded bg-[#0D0F14] border border-white/12 text-[11px] text-[#F4F5F7]"
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            ref={inputRef}
                            type="file"
                            accept="image/*"
                            onChange={(e) => void handleBrandImageUpload(field, e)}
                            className="hidden"
                          />
                          <button
                            type="button"
                            disabled={uploadingField !== null || saving}
                            onClick={() => inputRef.current?.click()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#C8A97E] text-[#07080A] text-[11px] font-medium hover:bg-[#D7BA92] disabled:opacity-50"
                          >
                            <Upload className="w-3 h-3" />
                            {uploadingField === field ? 'Uploading...' : 'Upload'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPickerField((prev) => (prev === field ? null : field))
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-white/15 text-[11px] text-[#D4D8E0] hover:border-[#C8A97E]"
                          >
                            <ImageIcon className="w-3 h-3" />
                            Library
                          </button>
                          {currentVal && (
                            <button
                              type="button"
                              disabled={saving}
                              onClick={async () => {
                                setSaving(true);
                                setNotice(null);
                                try {
                                  await applyBrandMedia(field, '');
                                  setNotice({
                                    type: 'success',
                                    message: `Removed ${label.toLowerCase()} for ${draft.name}.`,
                                  });
                                } catch (err) {
                                  setNotice({
                                    type: 'error',
                                    message: extractErrorMessage(err, 'Unable to remove image.'),
                                  });
                                } finally {
                                  setSaving(false);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-500/30 text-[11px] text-red-300 hover:bg-red-500/10"
                            >
                              <X className="w-3 h-3" />
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {pickerField && (
                  <div className="rounded-lg border border-white/10 bg-[#07080A] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] uppercase tracking-[0.14em] text-[#C8A97E]">
                        Select {pickerField === 'logoUrl' ? 'Brand Logo' : 'Cover Image'} from Library
                      </p>
                      <button
                        type="button"
                        onClick={() => setPickerField(null)}
                        className="text-xs text-[#98A0AE] hover:text-white"
                      >
                        Close
                      </button>
                    </div>
                    {imageAssets.length === 0 ? (
                      <p className="text-xs text-[#7A8291]">No images available in Media Library.</p>
                    ) : (
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-44 overflow-y-auto">
                        {imageAssets.map((asset) => (
                          <button
                            key={asset.id}
                            type="button"
                            onClick={async () => {
                              setSaving(true);
                              setNotice(null);
                              try {
                                await applyBrandMedia(pickerField, asset.url);
                                setPickerField(null);
                                setNotice({
                                  type: 'success',
                                  message: `Set "${asset.filename}" as active ${
                                    pickerField === 'logoUrl' ? 'logo' : 'cover image'
                                  }.`,
                                });
                              } catch (err) {
                                setNotice({
                                  type: 'error',
                                  message: extractErrorMessage(err, 'Unable to set asset.'),
                                });
                              } finally {
                                setSaving(false);
                              }
                            }}
                            className="rounded overflow-hidden border border-white/10 hover:border-[#C8A97E] text-left"
                          >
                            <div className="aspect-[4/3] bg-[#0D0F14]">
                              <SafeImage
                                src={asset.url}
                                alt={asset.altText || asset.filename}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <p className="px-1.5 py-1 text-[10px] text-[#D4D8E0] truncate bg-[#0D0F14]">
                              {asset.filename}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={draft.tagline || ''}
                    onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                      Mission
                    </label>
                    <textarea
                      rows={2}
                      value={draft.mission || ''}
                      onChange={(e) => setDraft({ ...draft, mission: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                      Vision
                    </label>
                    <textarea
                      rows={2}
                      value={draft.vision || ''}
                      onChange={(e) => setDraft({ ...draft, vision: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                    />
                  </div>
                </div>

                {/* Brand Page Layout Template Selector */}
                <div className="pt-4 border-t border-white/8 space-y-3.5" data-testid="brand-layout-selector">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Layers className="w-3.5 h-3.5 text-[#C8A97E]" />
                      <p className="text-xs uppercase tracking-[0.16em] text-[#C8A97E]">
                        Page Layout Template (Saved Master Setup)
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-[#98A0AE]">
                      Active: {getBrandPageLayoutMeta(draft.pageLayout).label}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {BRAND_PAGE_LAYOUTS.map((layoutOption) => {
                      const isSelected =
                        resolveBrandPageLayout(draft.pageLayout) === layoutOption.id;
                      return (
                        <button
                          key={layoutOption.id}
                          type="button"
                          onClick={() =>
                            setDraft({ ...draft, pageLayout: layoutOption.id })
                          }
                          aria-pressed={isSelected}
                          className={`text-left rounded-xl p-4 border transition-all flex flex-col justify-between gap-3 ${
                            isSelected
                              ? 'bg-[#C8A97E]/10 border-[#C8A97E] shadow-[0_0_0_1px_rgba(200,169,126,0.35)]'
                              : 'bg-[#07080A] border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-[0.14em] ${
                                  isSelected ? 'text-[#C8A97E]' : 'text-[#7A8291]'
                                }`}
                              >
                                {layoutOption.includesLightStream && (
                                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                                )}
                                {layoutOption.badge}
                              </span>
                              {isSelected && (
                                <span className="w-5 h-5 rounded-full bg-[#C8A97E] text-[#07080A] inline-flex items-center justify-center shrink-0">
                                  <Check className="w-3 h-3" />
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-medium text-[#F4F5F7]">
                              {layoutOption.label}
                            </p>
                            <p className="text-[11px] leading-relaxed text-[#98A0AE]">
                              {layoutOption.description}
                            </p>
                          </div>
                          <ul className="space-y-1 pt-2 border-t border-white/8">
                            {layoutOption.savedFeatures.slice(0, 4).map((feature) => (
                              <li
                                key={feature}
                                className="flex items-start gap-1.5 text-[10px] text-[#C8CED8]"
                              >
                                <Check className="w-3 h-3 text-[#C8A97E] shrink-0 mt-0.5" />
                                <span>{feature}</span>
                              </li>
                            ))}
                          </ul>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Isolated Brand Visual Identity Editor */}
                <div className="pt-4 border-t border-white/8 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs uppercase tracking-[0.16em] text-[#C8A97E]">
                      Isolated Brand Visual Identity (Protected From Global Theme Changes)
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {(
                      [
                        { key: 'background', label: 'Background' },
                        { key: 'surface', label: 'Surface' },
                        { key: 'accent', label: 'Accent' },
                        { key: 'text', label: 'Text' },
                        { key: 'mutedText', label: 'Muted Text' },
                      ] as const
                    ).map((c) => (
                      <label key={c.key} className="space-y-1 block">
                        <span className="text-[11px] text-[#98A0AE]">{c.label}</span>
                        <div className="flex items-center gap-2 p-1.5 rounded-lg bg-[#07080A] border border-white/10">
                          <input
                            type="color"
                            value={draft.theme[c.key]}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                theme: { ...draft.theme, [c.key]: e.target.value },
                              })
                            }
                            className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                          />
                          <span className="text-[11px] font-mono text-[#D4D8E0]">
                            {draft.theme[c.key]}
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#98A0AE] mb-1">Display Font</label>
                      <select
                        value={draft.theme.displayFont}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            theme: {
                              ...draft.theme,
                              displayFont: e.target.value as BrandThemeConfig['displayFont'],
                            },
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                      >
                        <option value="Outfit">Outfit (Architectural Sans)</option>
                        <option value="Cormorant Garamond">Cormorant Garamond (Editorial Serif)</option>
                        <option value="Plus Jakarta Sans">Plus Jakarta Sans (Geometric)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#98A0AE] mb-1">Body Font</label>
                      <select
                        value={draft.theme.bodyFont}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            theme: {
                              ...draft.theme,
                              bodyFont: e.target.value as BrandThemeConfig['bodyFont'],
                            },
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                      >
                        <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                        <option value="Outfit">Outfit</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#98A0AE] mb-1">
                        Border Radius ({draft.theme.borderRadius}px)
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={24}
                        value={draft.theme.borderRadius}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            theme: { ...draft.theme, borderRadius: Number(e.target.value) },
                          })
                        }
                        className="w-full accent-[#C8A97E] mt-2"
                      />
                    </div>
                  </div>

                  {/* Live Scoped Brand Card Preview */}
                  <div
                    className="p-5 border transition-all"
                    style={{
                      backgroundColor: draft.theme.background,
                      color: draft.theme.text,
                      borderColor: 'rgba(255,255,255,0.14)',
                      borderRadius: `${draft.theme.borderRadius}px`,
                    }}
                  >
                    <div
                      className="p-5 border space-y-2"
                      style={{
                        backgroundColor: draft.theme.surface,
                        borderColor: 'rgba(128,128,128,0.25)',
                        borderRadius: `${draft.theme.borderRadius}px`,
                      }}
                    >
                      <p
                        className="text-[11px] uppercase tracking-[0.2em]"
                        style={{ color: draft.theme.accent }}
                      >
                        Live Identity Preview · {draft.category} · {getBrandPageLayoutMeta(draft.pageLayout).shortLabel}
                      </p>
                      <h4
                        className="text-2xl font-light"
                        style={{ fontFamily: "'Outfit', system-ui, sans-serif" }}
                      >
                        {draft.name}
                      </h4>
                      <p className="text-xs" style={{ color: draft.theme.mutedText }}>
                        {draft.tagline || draft.description}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Live Brand KPI & Milestone Feed Editor */}
              {!isNew && draft.id && (
                <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#C8A97E]" />
                    <h3 className="text-sm font-medium text-[#F4F5F7]">
                      Live Brand KPI & Milestone Feed ({currentBrandMetrics.length})
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      type="text"
                      value={metricForm.periodLabel}
                      onChange={(e) => setMetricForm({ ...metricForm, periodLabel: e.target.value })}
                      placeholder="Period (e.g. Q1 2027)"
                      className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                    />
                    <input
                      type="text"
                      value={metricForm.metricName}
                      onChange={(e) => setMetricForm({ ...metricForm, metricName: e.target.value })}
                      placeholder="Metric name"
                      className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                    />
                    <input
                      type="number"
                      value={metricForm.value}
                      onChange={(e) => setMetricForm({ ...metricForm, value: Number(e.target.value) })}
                      placeholder="Value"
                      className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                    />
                    <input
                      type="text"
                      value={metricForm.unit}
                      onChange={(e) => setMetricForm({ ...metricForm, unit: e.target.value })}
                      placeholder="Unit (e.g. %)"
                      className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={metricForm.milestoneNote}
                      onChange={(e) => setMetricForm({ ...metricForm, milestoneNote: e.target.value })}
                      placeholder="Milestone note (optional)"
                      className="flex-1 px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                    />
                    <button
                      type="button"
                      onClick={() => void addMetric()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Milestone
                    </button>
                  </div>

                  <div className="divide-y divide-white/8 pt-2">
                    {currentBrandMetrics.map((m) => (
                      <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-mono text-[#C8A97E]">
                            {m.periodLabel} · {m.value}
                            {m.unit} ({m.metricName})
                          </p>
                          {m.milestoneNote && (
                            <p className="text-xs text-[#98A0AE]">{m.milestoneNote}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void deleteBrandMetric(draft.id, m.id)}
                          className="p-1.5 text-[#98A0AE] hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-12 text-center text-sm text-[#98A0AE]">
              Select a brand or create a new venture brand.
            </div>
          )}
        </div>
      </div>

      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-xl border border-white/15 bg-[#0D0F14] p-6 space-y-5">
            <h3 className="font-display text-xl text-[#F4F5F7]">Confirm Brand Deletion</h3>
            <p className="text-sm text-[#98A0AE]">
              Permanently delete <span className="text-white">{confirmDelete.name}</span>? Consider archiving instead if you wish to preserve history.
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
                  await deleteBrand(confirmDelete.id, confirmDelete.name);
                  if (selectedId === confirmDelete.id) {
                    setDraft(null);
                    setSelectedId('');
                  }
                  setConfirmDelete(null);
                }}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-500"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
