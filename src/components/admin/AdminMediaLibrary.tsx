import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  ExternalLink,
  FileBox,
  FileText,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Link2,
  Loader2,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { auth } from '../../lib/firebase';
import { uploadPermanentMediaFile } from '../../lib/permanentMedia';
import { useEcosystem } from '../../context/EcosystemContext';
import type { MediaAsset } from '../../types/cms';
import { formatBytes } from '../../utils/ecosystem';
import {
  classifyMediaStorage,
  collectSiteMediaSlots,
  detectMediaKind,
  findSlotsUsingUrl,
  isLegacyEphemeralUploadUrl,
  isPermanentMediaUri,
  type SiteMediaSlot,
  type SlotGroup,
  validateMediaInputUrl,
} from '../../utils/mediaRegistry';
import { type MediaLoadStatus, SafeImage } from '../shared/SafeImage';

interface NoticeState {
  type: 'success' | 'error';
  message: string;
}

type MainTab = 'slots' | 'library';
type LibraryFilter = 'all' | 'permanent' | 'images' | 'videos' | 'used' | 'unused';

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

function formatClockTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

const GROUP_OPTIONS: { id: 'all' | SlotGroup | 'attention'; label: string }[] = [
  { id: 'all', label: 'All Site Slots' },
  { id: 'attention', label: 'Needs Fix' },
  { id: 'founder', label: 'Home & Founder' },
  { id: 'corporate', label: 'Corporate' },
  { id: 'brands', label: 'Operating Brands' },
  { id: 'projects', label: 'Projects' },
  { id: 'pages', label: 'CMS Pages' },
  { id: 'seo', label: 'SEO & Social' },
];

export const AdminMediaLibrary: React.FC = () => {
  const {
    founderProfile,
    corporateProfile,
    brands,
    projects,
    pages,
    siteSettings,
    mediaAssets,
    saveMediaAsset,
    deleteMediaAsset,
    saveSiteMediaSlot,
  } = useEcosystem();

  const [mainTab, setMainTab] = useState<MainTab>('slots');
  const [notice, setNotice] = useState<NoticeState | null>(null);

  // --- Site Media Slots Manager State ---
  const [groupFilter, setGroupFilter] = useState<'all' | SlotGroup | 'attention'>('all');
  const [slotSearch, setSlotSearch] = useState('');
  const [slotDrafts, setSlotDrafts] = useState<Record<string, string>>({});
  const [slotSaving, setSlotSaving] = useState<Record<string, boolean>>({});
  const [slotSavedAt, setSlotSavedAt] = useState<Record<string, string>>({});
  const [slotErrors, setSlotErrors] = useState<Record<string, string>>({});
  const [slotUploadProgress, setSlotUploadProgress] = useState<
    Record<string, { percent: number; label: string }>
  >({});
  const [slotLoadHealth, setSlotLoadHealth] = useState<Record<string, MediaLoadStatus>>({});
  const [savingAll, setSavingAll] = useState(false);
  const [pickerSlot, setPickerSlot] = useState<SiteMediaSlot | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  // --- Permanent Library Tab State ---
  const libraryFileInputRef = useRef<HTMLInputElement | null>(null);
  const [libFilter, setLibFilter] = useState<LibraryFilter>('all');
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [libSearch, setLibSearch] = useState('');
  const [uploadFolder, setUploadFolder] = useState('general');
  const [uploadAssetType, setUploadAssetType] = useState<MediaAsset['assetType']>('image');
  const [assignOnUploadSlotId, setAssignOnUploadSlotId] = useState<string>('none');
  const [uploadingLib, setUploadingLib] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ percent: number; label: string } | null>(
    null
  );
  const [showAddLinkForm, setShowAddLinkForm] = useState(false);
  const [externalLinkUrl, setExternalLinkUrl] = useState('');
  const [externalLinkName, setExternalLinkName] = useState('');
  const [externalLinkType, setExternalLinkType] = useState<'image' | 'video' | 'logo'>('image');
  const [externalLinkFolder, setExternalLinkFolder] = useState('external');
  const [savingExternalLink, setSavingExternalLink] = useState(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [cardTargetSlot, setCardTargetSlot] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingAltId, setEditingAltId] = useState<string | null>(null);
  const [altDraft, setAltDraft] = useState('');

  // Complete tracked list of EVERY image & video field across the entire website
  const siteSlots = useMemo(
    () =>
      collectSiteMediaSlots({
        founderProfile,
        corporateProfile,
        brands,
        projects,
        pages,
        siteSettings,
      }),
    [founderProfile, corporateProfile, brands, projects, pages, siteSettings]
  );

  const getSlotValue = (slot: SiteMediaSlot): string => {
    return Object.prototype.hasOwnProperty.call(slotDrafts, slot.id)
      ? slotDrafts[slot.id]
      : slot.currentUrl;
  };

  const isSlotDirty = (slot: SiteMediaSlot): boolean => {
    if (!Object.prototype.hasOwnProperty.call(slotDrafts, slot.id)) return false;
    return slotDrafts[slot.id].trim() !== slot.currentUrl.trim();
  };

  const isSlotNeedsAttention = (slot: SiteMediaSlot): boolean => {
    const val = getSlotValue(slot);
    if (isLegacyEphemeralUploadUrl(val)) return true;
    if (slotLoadHealth[slot.id] === 'error') return true;
    if (slot.required && !val.trim()) return true;
    return false;
  };

  const dirtySlots = useMemo(
    () => siteSlots.filter((s) => isSlotDirty(s)),
    [siteSlots, slotDrafts]
  );

  const slotStats = useMemo(() => {
    let permanentCloud = 0;
    let healthyExternalOrBundled = 0;
    let needsFix = 0;
    siteSlots.forEach((slot) => {
      const val = getSlotValue(slot);
      const storage = classifyMediaStorage(val);
      if (isSlotNeedsAttention(slot)) {
        needsFix += 1;
      } else if (storage === 'firestore') {
        permanentCloud += 1;
      } else if (storage === 'external' || storage === 'bundled') {
        healthyExternalOrBundled += 1;
      }
    });
    return {
      total: siteSlots.length,
      permanentCloud,
      healthyExternalOrBundled,
      needsFix,
      unsaved: dirtySlots.length,
    };
  }, [siteSlots, slotDrafts, slotLoadHealth, dirtySlots.length]);

  const filteredSlots = useMemo(() => {
    const q = slotSearch.trim().toLowerCase();
    return siteSlots.filter((slot) => {
      if (groupFilter === 'attention') {
        if (!isSlotNeedsAttention(slot)) return false;
      } else if (groupFilter !== 'all' && slot.group !== groupFilter) {
        return false;
      }
      if (!q) return true;
      return (
        slot.label.toLowerCase().includes(q) ||
        slot.fieldPath.toLowerCase().includes(q) ||
        slot.routePath.toLowerCase().includes(q) ||
        slot.groupLabel.toLowerCase().includes(q) ||
        slot.description.toLowerCase().includes(q)
      );
    });
  }, [siteSlots, groupFilter, slotSearch, slotDrafts, slotLoadHealth]);

  const handleSaveSlot = async (slot: SiteMediaSlot, explicitUrl?: string) => {
    const rawValue = explicitUrl !== undefined ? explicitUrl : getSlotValue(slot);
    const validation = validateMediaInputUrl(rawValue);
    if (!validation.valid) {
      setSlotErrors((prev) => ({
        ...prev,
        [slot.id]: validation.error || 'Invalid media URL.',
      }));
      return false;
    }

    setSlotErrors((prev) => {
      const next = { ...prev };
      delete next[slot.id];
      return next;
    });
    setSlotSaving((prev) => ({ ...prev, [slot.id]: true }));

    try {
      await saveSiteMediaSlot(slot, validation.normalized);

      // If admin pasted a new external https:// link, also index it in Permanent Media Library so it's reusable everywhere
      if (
        validation.normalized &&
        /^https?:\/\//i.test(validation.normalized) &&
        !mediaAssets.some((m) => m.url === validation.normalized)
      ) {
        const kind = detectMediaKind(validation.normalized);
        await saveMediaAsset({
          filename: `${slot.label.slice(0, 60)}`,
          url: validation.normalized,
          folder: slot.group,
          mimeType: kind === 'video' ? 'video/mp4' : 'image/jpeg',
          assetType:
            kind === 'video'
              ? 'video'
              : slot.fieldName === 'logoUrl'
                ? 'logo'
                : 'image',
          sizeBytes: 0,
          altText: slot.label,
          uploadedBy: auth.currentUser?.uid || 'admin',
          storageMode: 'external',
        }).catch(() => undefined);
      }

      setSlotDrafts((prev) => {
        const next = { ...prev };
        delete next[slot.id];
        return next;
      });
      const timestamp = formatClockTime(new Date());
      setSlotSavedAt((prev) => ({ ...prev, [slot.id]: timestamp }));
      setNotice({
        type: 'success',
        message: `Saved "${slot.label}" (${slot.fieldPath}) permanently.`,
      });
      return true;
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to save media slot.');
      setSlotErrors((prev) => ({ ...prev, [slot.id]: msg }));
      setNotice({ type: 'error', message: `${slot.label}: ${msg}` });
      return false;
    } finally {
      setSlotSaving((prev) => ({ ...prev, [slot.id]: false }));
    }
  };

  const handleSaveAllDirty = async () => {
    if (dirtySlots.length === 0) return;
    setSavingAll(true);
    setNotice(null);
    let savedCount = 0;
    for (const slot of dirtySlots) {
      const ok = await handleSaveSlot(slot);
      if (ok) savedCount += 1;
    }
    setSavingAll(false);
    if (savedCount > 0) {
      setNotice({
        type: 'success',
        message: `Saved ${savedCount} site media ${savedCount === 1 ? 'slot' : 'slots'} permanently to Firestore.`,
      });
    }
  };

  const handleSlotFileUpload = async (
    slot: SiteMediaSlot,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setSlotErrors((prev) => {
      const next = { ...prev };
      delete next[slot.id];
      return next;
    });
    setSlotUploadProgress((prev) => ({
      ...prev,
      [slot.id]: { percent: 5, label: 'Starting permanent upload...' },
    }));

    try {
      const uploaded = await uploadPermanentMediaFile(file, {
        folder: slot.group,
        assetTypeOverride: slot.fieldName === 'logoUrl' ? 'logo' : undefined,
        altText: slot.label,
        onProgress: (percent, label) => {
          setSlotUploadProgress((prev) => ({
            ...prev,
            [slot.id]: { percent, label },
          }));
        },
      });

      // Immediately persist the permanent media:// URI to this tracked slot so it survives reloads forever
      await handleSaveSlot(slot, uploaded.url);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Permanent cloud upload failed.');
      setSlotErrors((prev) => ({ ...prev, [slot.id]: msg }));
      setNotice({ type: 'error', message: `${slot.label}: ${msg}` });
    } finally {
      setSlotUploadProgress((prev) => {
        const next = { ...prev };
        delete next[slot.id];
        return next;
      });
    }
  };

  // --- Permanent Library Tab Handlers ---
  const folders = useMemo(() => {
    const set = new Set<string>(['general', 'founder', 'corporate', 'brands', 'projects', 'external']);
    mediaAssets.forEach((m) => {
      if (m.folder) set.add(m.folder);
    });
    return Array.from(set).sort();
  }, [mediaAssets]);

  const libraryCounts = useMemo(() => {
    let permanent = 0;
    let images = 0;
    let videos = 0;
    let used = 0;
    mediaAssets.forEach((m) => {
      if (isPermanentMediaUri(m.url) || m.storageMode === 'firestore') permanent += 1;
      if (m.assetType === 'image' || m.assetType === 'logo') images += 1;
      if (m.assetType === 'video' || detectMediaKind(m.url, m.mimeType) === 'video') videos += 1;
      if (findSlotsUsingUrl(siteSlots, m.url).length > 0) used += 1;
    });
    return {
      total: mediaAssets.length,
      permanent,
      images,
      videos,
      used,
      unused: Math.max(0, mediaAssets.length - used),
    };
  }, [mediaAssets, siteSlots]);

  const filteredLibraryAssets = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    const list = mediaAssets.filter((m) => {
      const isPerm = isPermanentMediaUri(m.url) || m.storageMode === 'firestore';
      const isImg = m.assetType === 'image' || m.assetType === 'logo';
      const isVid = m.assetType === 'video' || detectMediaKind(m.url, m.mimeType) === 'video';
      const isUsed = findSlotsUsingUrl(siteSlots, m.url).length > 0;

      if (libFilter === 'permanent' && !isPerm) return false;
      if (libFilter === 'images' && !isImg) return false;
      if (libFilter === 'videos' && !isVid) return false;
      if (libFilter === 'used' && !isUsed) return false;
      if (libFilter === 'unused' && isUsed) return false;
      if (folderFilter !== 'all' && m.folder !== folderFilter) return false;
      if (!q) return true;
      return (
        m.filename.toLowerCase().includes(q) ||
        m.altText.toLowerCase().includes(q) ||
        m.folder.toLowerCase().includes(q) ||
        m.url.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const aPerm = isPermanentMediaUri(a.url) ? 1 : 0;
      const bPerm = isPermanentMediaUri(b.url) ? 1 : 0;
      if (aPerm !== bPerm) return bPerm - aPerm;
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
  }, [mediaAssets, libFilter, folderFilter, libSearch, siteSlots]);

  const handleLibraryFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingLib(true);
    setNotice(null);
    setUploadProgress({ percent: 5, label: 'Preparing permanent cloud upload...' });

    try {
      const uploaded = await uploadPermanentMediaFile(file, {
        folder: uploadFolder.trim() || 'general',
        assetTypeOverride: uploadAssetType === 'logo' ? 'logo' : undefined,
        altText: file.name.replace(/\.[^.]+$/, ''),
        onProgress: (percent, label) => setUploadProgress({ percent, label }),
      });

      if (assignOnUploadSlotId !== 'none') {
        const targetSlot = siteSlots.find((s) => s.id === assignOnUploadSlotId);
        if (targetSlot) {
          await saveSiteMediaSlot(targetSlot, uploaded.url);
          setSlotSavedAt((prev) => ({ ...prev, [targetSlot.id]: formatClockTime(new Date()) }));
          setNotice({
            type: 'success',
            message: `Uploaded "${file.name}" (${formatBytes(uploaded.sizeBytes)}) permanently and saved to "${targetSlot.label}".`,
          });
        }
      } else {
        setNotice({
          type: 'success',
          message: `Uploaded "${file.name}" (${formatBytes(uploaded.sizeBytes)}) permanently to cloud storage (${uploaded.url}).`,
        });
      }
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Permanent cloud upload failed.'),
      });
    } finally {
      setUploadingLib(false);
      setUploadProgress(null);
    }
  };

  const handleAddExternalLinkToLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateMediaInputUrl(externalLinkUrl);
    if (!check.valid || !check.normalized) {
      setNotice({
        type: 'error',
        message: check.error || 'Please enter a valid https:// image or video link.',
      });
      return;
    }

    setSavingExternalLink(true);
    setNotice(null);
    try {
      const detected = detectMediaKind(check.normalized);
      const assetType: MediaAsset['assetType'] =
        detected === 'video' ? 'video' : externalLinkType;
      const inferredName =
        externalLinkName.trim() ||
        check.normalized.split('/').pop()?.split('?')[0]?.slice(0, 80) ||
        'External Media Link';

      await saveMediaAsset({
        filename: inferredName,
        url: check.normalized,
        folder: externalLinkFolder.trim() || 'external',
        mimeType: assetType === 'video' ? 'video/mp4' : 'image/jpeg',
        assetType,
        sizeBytes: 0,
        altText: inferredName,
        uploadedBy: auth.currentUser?.uid || 'admin',
        storageMode: isPermanentMediaUri(check.normalized) ? 'firestore' : 'external',
      });

      setExternalLinkUrl('');
      setExternalLinkName('');
      setShowAddLinkForm(false);
      setNotice({
        type: 'success',
        message: `Saved external media link "${inferredName}" to your permanent Media Library.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Unable to save external media link.'),
      });
    } finally {
      setSavingExternalLink(false);
    }
  };

  const handleAssignLibraryAssetToSlot = async (asset: MediaAsset, slotId: string) => {
    const slot = siteSlots.find((s) => s.id === slotId);
    if (!slot) return;
    setAssigningId(asset.id);
    setNotice(null);
    try {
      await saveSiteMediaSlot(slot, asset.url);
      setSlotSavedAt((prev) => ({ ...prev, [slot.id]: formatClockTime(new Date()) }));
      setNotice({
        type: 'success',
        message: `Assigned "${asset.filename}" to "${slot.label}" (${slot.fieldPath}) and saved permanently.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Unable to assign media asset.'),
      });
    } finally {
      setAssigningId(null);
    }
  };

  const handleDeleteAsset = async (asset: MediaAsset) => {
    setDeletingId(asset.id);
    setNotice(null);
    try {
      const linkedSlots = findSlotsUsingUrl(siteSlots, asset.url);
      await deleteMediaAsset(asset.id, asset.url);

      // Clear any tracked slots that referenced this deleted asset
      for (const slot of linkedSlots) {
        await saveSiteMediaSlot(slot, '').catch(() => undefined);
      }

      setNotice({
        type: 'success',
        message:
          linkedSlots.length > 0
            ? `Deleted "${asset.filename}" and cleared ${linkedSlots.length} linked site ${linkedSlots.length === 1 ? 'slot' : 'slots'}.`
            : `Deleted "${asset.filename}" permanently from the media library.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Unable to delete asset.'),
      });
    } finally {
      setDeletingId(null);
    }
  };

  const copyUrl = async (id: string, url: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = url;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 1600);
      } catch {
        setNotice({ type: 'error', message: `Copy blocked by browser. URL: ${url}` });
      }
    }
  };

  const pickerAssets = useMemo(() => {
    if (!pickerSlot) return [];
    const q = pickerSearch.trim().toLowerCase();
    return mediaAssets.filter((m) => {
      if (pickerSlot.acceptedKind === 'image') {
        if (m.assetType !== 'image' && m.assetType !== 'logo') return false;
      } else {
        if (m.assetType !== 'image' && m.assetType !== 'logo' && m.assetType !== 'video') {
          return false;
        }
      }
      if (!q) return true;
      return (
        m.filename.toLowerCase().includes(q) ||
        m.folder.toLowerCase().includes(q) ||
        m.altText.toLowerCase().includes(q)
      );
    });
  }, [mediaAssets, pickerSlot, pickerSearch]);

  return (
    <div className="space-y-6">
      {/* Header & Permanent Cloud Storage Banner */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-1">
            Module G · Permanent Cloud Media System
          </p>
          <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
            Media Gallery & Site Slots Manager
          </h1>
          <p className="text-xs text-[#98A0AE] mt-1 max-w-2xl leading-relaxed">
            Every image and video field across your website is tracked below with its exact path. Paste any link or upload directly into permanent Firestore cloud storage — saved media stays intact across reloads, browser restarts, and deployments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0D0F14] border border-emerald-500/30 text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            Permanent Cloud: <strong>{slotStats.permanentCloud}</strong>
          </span>
          <span className="px-2.5 py-1.5 rounded-lg bg-[#0D0F14] border border-white/10 text-[#D4D8E0]">
            Tracked Slots: <strong className="text-[#C8A97E]">{slotStats.total}</strong>
          </span>
          {slotStats.needsFix > 0 && (
            <button
              type="button"
              onClick={() => {
                setMainTab('slots');
                setGroupFilter('attention');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-200 hover:bg-amber-500/25 transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Needs Fix: <strong>{slotStats.needsFix}</strong>
            </button>
          )}
        </div>
      </div>

      {/* Main Mode Tabs + Save All Unsaved Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Media gallery views">
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'slots'}
            onClick={() => setMainTab('slots')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border transition-colors ${
              mainTab === 'slots'
                ? 'bg-[#C8A97E]/15 border-[#C8A97E]/60 text-[#F4F5F7]'
                : 'bg-[#0D0F14] border-white/10 text-[#98A0AE] hover:text-[#F4F5F7]'
            }`}
          >
            <MapPin className="w-3.5 h-3.5 text-[#C8A97E]" />
            Site Media Map ({siteSlots.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'library'}
            onClick={() => setMainTab('library')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border transition-colors ${
              mainTab === 'library'
                ? 'bg-[#C8A97E]/15 border-[#C8A97E]/60 text-[#F4F5F7]'
                : 'bg-[#0D0F14] border-white/10 text-[#98A0AE] hover:text-[#F4F5F7]'
            }`}
          >
            <Cloud className="w-3.5 h-3.5 text-[#C8A97E]" />
            Permanent Media Library ({mediaAssets.length})
          </button>
        </div>

        {dirtySlots.length > 0 && (
          <button
            type="button"
            disabled={savingAll}
            onClick={() => void handleSaveAllDirty()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-semibold hover:bg-[#D7BA92] disabled:opacity-50"
          >
            {savingAll ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {savingAll
              ? 'Saving All...'
              : `Save All Unsaved (${dirtySlots.length})`}
          </button>
        )}
      </div>

      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 text-xs rounded-lg px-4 py-2.5 border ${
            notice.type === 'error'
              ? 'text-red-300 bg-red-500/10 border-red-500/30'
              : 'text-emerald-200 bg-emerald-500/10 border-emerald-500/30'
          }`}
        >
          <span>{notice.message}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-current opacity-70 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 1: SITE MEDIA MAP (ALL TRACKED IMAGE & VIDEO SLOTS + PATHS)   */}
      {/* ================================================================= */}
      {mainTab === 'slots' && (
        <div className="space-y-5">
          {/* Section Filter & Search Bar */}
          <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            <div className="flex flex-wrap gap-1.5">
              {GROUP_OPTIONS.map((opt) => {
                const count =
                  opt.id === 'all'
                    ? siteSlots.length
                    : opt.id === 'attention'
                      ? slotStats.needsFix
                      : siteSlots.filter((s) => s.group === opt.id).length;
                if (opt.id === 'attention' && count === 0) return null;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGroupFilter(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                      groupFilter === opt.id
                        ? opt.id === 'attention'
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-[#C8A97E] bg-[#C8A97E]/15 text-[#F4F5F7]'
                        : 'border-white/10 bg-[#0D0F14] text-[#98A0AE] hover:text-[#F4F5F7]'
                    }`}
                  >
                    {opt.label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-3.5 h-3.5 text-[#98A0AE] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={slotSearch}
                onChange={(e) => setSlotSearch(e.target.value)}
                placeholder="Search slot, page, or path..."
                aria-label="Search tracked site media slots"
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#0D0F14] border border-white/12 text-xs text-[#F4F5F7]"
              />
            </div>
          </div>

          {filteredSlots.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-10 text-center space-y-2">
              <p className="text-sm text-[#D4D8E0]">No tracked media slots match your filter.</p>
              <button
                type="button"
                onClick={() => {
                  setGroupFilter('all');
                  setSlotSearch('');
                }}
                className="text-xs text-[#C8A97E] hover:underline"
              >
                Show all {siteSlots.length} tracked slots
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              {filteredSlots.map((slot) => {
                const draftVal = getSlotValue(slot);
                const dirty = isSlotDirty(slot);
                const saving = Boolean(slotSaving[slot.id]);
                const savedAt = slotSavedAt[slot.id];
                const slotErr = slotErrors[slot.id];
                const progress = slotUploadProgress[slot.id];
                const storage = classifyMediaStorage(draftVal);
                const loadHealth = slotLoadHealth[slot.id];
                const isBroken =
                  storage === 'legacy_upload' ||
                  loadHealth === 'error' ||
                  (slot.required && !draftVal.trim());
                const primaryRoute = slot.routePath.split('&')[0]?.trim();
                const isClickableRoute = primaryRoute?.startsWith('/');

                return (
                  <div
                    key={slot.id}
                    data-slot-id={slot.id}
                    className={`rounded-xl border bg-[#0D0F14] overflow-hidden flex flex-col sm:flex-row transition-colors ${
                      dirty
                        ? 'border-[#C8A97E]/65'
                        : isBroken
                          ? 'border-amber-500/45'
                          : savedAt
                            ? 'border-emerald-500/35'
                            : 'border-white/10'
                    }`}
                  >
                    {/* Live Preview Column (Image or Video) */}
                    <div className="relative sm:w-44 lg:w-48 h-48 sm:h-auto shrink-0 bg-[#07080A] border-b sm:border-b-0 sm:border-r border-white/8 flex items-center justify-center overflow-hidden p-2">
                      <SafeImage
                        src={draftVal}
                        alt={slot.label}
                        videoControls
                        fallbackLabel={
                          !draftVal.trim()
                            ? 'No media assigned'
                            : storage === 'legacy_upload'
                              ? 'Legacy upload missing — re-upload once'
                              : 'Preview unavailable'
                        }
                        onStatusChange={(status) =>
                          setSlotLoadHealth((prev) =>
                            prev[slot.id] === status ? prev : { ...prev, [slot.id]: status }
                          )
                        }
                        className="max-w-full max-h-full w-full h-full object-contain rounded"
                      />

                      {/* Persistence Badge */}
                      <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 pointer-events-none">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono uppercase backdrop-blur-sm border ${
                            storage === 'firestore'
                              ? 'bg-emerald-950/90 border-emerald-400/45 text-emerald-300'
                              : storage === 'legacy_upload'
                                ? 'bg-red-950/90 border-red-400/50 text-red-200'
                                : storage === 'external'
                                  ? 'bg-sky-950/90 border-sky-400/40 text-sky-200'
                                  : storage === 'bundled'
                                    ? 'bg-[#07080A]/85 border-white/15 text-[#D4D8E0]'
                                    : 'bg-[#07080A]/85 border-white/10 text-[#7A8291]'
                          }`}
                        >
                          {storage === 'firestore' && <Cloud className="w-2.5 h-2.5" />}
                          {storage === 'legacy_upload' && <AlertTriangle className="w-2.5 h-2.5" />}
                          {storage === 'firestore'
                            ? 'Permanent Cloud'
                            : storage === 'legacy_upload'
                              ? 'Legacy Broken'
                              : storage === 'external'
                                ? 'External Link'
                                : storage === 'bundled'
                                  ? 'Default Asset'
                                  : 'Empty'}
                        </span>
                      </div>
                    </div>

                    {/* Controls & Exact Tracked Path Column */}
                    <div className="flex-1 min-w-0 p-4 flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#C8A97E]">
                                {slot.groupLabel}
                              </span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/10 text-[#98A0AE]">
                                {slot.acceptedKind === 'image_or_video' ? 'Image / Video' : 'Image'}
                              </span>
                              {slot.required && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#C8A97E]/10 border border-[#C8A97E]/25 text-[#C8A97E]">
                                  Required
                                </span>
                              )}
                            </div>
                            <h2 className="text-sm font-medium text-[#F4F5F7] leading-snug">
                              {slot.label}
                            </h2>
                          </div>

                          {/* Live Saved / Unsaved Status Pill */}
                          <span
                            data-save-status={dirty ? 'unsaved' : saving ? 'saving' : 'saved'}
                            className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono border ${
                              saving
                                ? 'bg-[#C8A97E]/15 border-[#C8A97E]/40 text-[#C8A97E]'
                                : dirty
                                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            }`}
                          >
                            {saving ? (
                              <>
                                <Loader2 className="w-2.5 h-2.5 animate-spin" /> Saving...
                              </>
                            ) : dirty ? (
                              'Unsaved'
                            ) : (
                              <>
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                {savedAt ? `Saved · ${savedAt}` : 'Saved'}
                              </>
                            )}
                          </span>
                        </div>

                        <p className="text-[11px] text-[#98A0AE] leading-relaxed">
                          {slot.description}
                        </p>

                        {/* Exact Tracked Path & Page Route */}
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                          <span
                            className="px-2 py-1 rounded bg-[#07080A] border border-white/10 text-[#D4D8E0] max-w-full truncate"
                            title={slot.fieldPath}
                          >
                            Path: <span className="text-[#C8A97E]">{slot.fieldPath}</span>
                          </span>
                          {isClickableRoute ? (
                            <Link
                              to={primaryRoute}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#07080A] border border-white/10 text-[#98A0AE] hover:text-[#C8A97E] hover:border-[#C8A97E]/40"
                            >
                              <span>Page: {slot.routePath}</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </Link>
                          ) : (
                            <span className="px-2 py-1 rounded bg-[#07080A] border border-white/10 text-[#98A0AE]">
                              Page: {slot.routePath}
                            </span>
                          )}
                        </div>

                        {storage === 'legacy_upload' && (
                          <p className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/25 rounded px-2.5 py-1.5">
                            This slot points to an old temporary server upload (<code>/uploads/...</code>). Upload the image/video again or paste a permanent link once to fix it forever.
                          </p>
                        )}
                      </div>

                      {/* Link Input + Upload + Library Picker + Save */}
                      <div className="space-y-2 pt-2 border-t border-white/8">
                        <div className="flex items-center gap-1.5">
                          <div className="relative flex-1 min-w-0">
                            <Link2 className="w-3.5 h-3.5 text-[#7A8291] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={draftVal}
                              onChange={(e) => {
                                const val = e.target.value;
                                setSlotDrafts((prev) => ({ ...prev, [slot.id]: val }));
                                if (slotErrors[slot.id]) {
                                  setSlotErrors((prev) => {
                                    const next = { ...prev };
                                    delete next[slot.id];
                                    return next;
                                  });
                                }
                              }}
                              placeholder={
                                slot.acceptedKind === 'image_or_video'
                                  ? 'Paste https:// image or video link, or upload...'
                                  : 'Paste https:// image link, or upload...'
                              }
                              aria-label={`Media URL for ${slot.label}`}
                              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7] font-mono focus:outline-none focus:border-[#C8A97E]"
                            />
                          </div>
                          {draftVal && (
                            <button
                              type="button"
                              onClick={() => setSlotDrafts((prev) => ({ ...prev, [slot.id]: '' }))}
                              title="Clear URL (click Save to apply)"
                              aria-label={`Clear media for ${slot.label}`}
                              className="p-1.5 rounded-lg border border-white/10 text-[#98A0AE] hover:text-red-300 hover:border-red-400/40"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {progress && (
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px] font-mono text-[#C8A97E]">
                              <span>{progress.label}</span>
                              <span>{progress.percent}%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                              <div
                                className="h-full bg-[#C8A97E] transition-all duration-200"
                                style={{ width: `${progress.percent}%` }}
                              />
                            </div>
                          </div>
                        )}

                        {slotErr && (
                          <p role="alert" className="text-[11px] text-red-300">
                            {slotErr}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <label
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/15 bg-[#07080A] text-[11px] text-[#D4D8E0] hover:border-[#C8A97E] hover:text-[#F4F5F7] cursor-pointer transition-colors ${
                                progress ? 'opacity-50 pointer-events-none' : ''
                              }`}
                            >
                              <Upload className="w-3 h-3 text-[#C8A97E]" />
                              <span>{progress ? 'Uploading...' : 'Upload'}</span>
                              <input
                                type="file"
                                accept={
                                  slot.acceptedKind === 'image_or_video'
                                    ? 'image/*,video/mp4,video/webm,video/quicktime'
                                    : 'image/*'
                                }
                                onChange={(e) => void handleSlotFileUpload(slot, e)}
                                className="hidden"
                              />
                            </label>

                            <button
                              type="button"
                              onClick={() => {
                                setPickerSlot(slot);
                                setPickerSearch('');
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/15 bg-[#07080A] text-[11px] text-[#D4D8E0] hover:border-[#C8A97E] hover:text-[#F4F5F7] transition-colors"
                            >
                              <FolderOpen className="w-3 h-3 text-[#C8A97E]" />
                              Library
                            </button>

                            {dirty && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSlotDrafts((prev) => {
                                    const next = { ...prev };
                                    delete next[slot.id];
                                    return next;
                                  });
                                }}
                                title="Revert unsaved edit"
                                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-white/10 text-[11px] text-[#98A0AE] hover:text-white"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Revert
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={saving || Boolean(progress) || (!dirty && Boolean(savedAt))}
                            onClick={() => void handleSaveSlot(slot)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                              dirty
                                ? 'bg-[#C8A97E] text-[#07080A] hover:bg-[#D7BA92]'
                                : 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/20'
                            } disabled:opacity-60`}
                          >
                            {saving ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Saving...
                              </>
                            ) : dirty ? (
                              <>
                                <Save className="w-3.5 h-3.5" />
                                Save
                              </>
                            ) : (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                Saved
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: PERMANENT MEDIA LIBRARY (UPLOAD IMAGES, VIDEOS & LINKS)    */}
      {/* ================================================================= */}
      {mainTab === 'library' && (
        <div className="space-y-6">
          {/* Permanent Upload Dropbar */}
          <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                    Target Folder
                  </label>
                  <input
                    type="text"
                    value={uploadFolder}
                    onChange={(e) => setUploadFolder(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7] w-32"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                    Asset Class
                  </label>
                  <select
                    value={uploadAssetType}
                    onChange={(e) => setUploadAssetType(e.target.value as MediaAsset['assetType'])}
                    className="px-3 py-1.5 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                  >
                    <option value="image">Image</option>
                    <option value="logo">Brand Logo</option>
                    <option value="video">Video (MP4/WebM/MOV)</option>
                    <option value="document">Document (PDF)</option>
                    <option value="model3d">3D Model (.glb/.gltf)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                    Auto-Assign to Site Slot
                  </label>
                  <select
                    value={assignOnUploadSlotId}
                    onChange={(e) => setAssignOnUploadSlotId(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7] max-w-[230px]"
                  >
                    <option value="none">Save to Library Only</option>
                    {siteSlots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.groupLabel} · {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddLinkForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-white/15 bg-[#07080A] text-xs text-[#D4D8E0] hover:border-[#C8A97E] hover:text-white"
                >
                  <Plus className="w-3.5 h-3.5 text-[#C8A97E]" />
                  Add External Link
                </button>
                <input
                  ref={libraryFileInputRef}
                  type="file"
                  accept="image/*,video/mp4,video/webm,video/quicktime,application/pdf,.glb,.gltf"
                  onChange={(e) => void handleLibraryFileUpload(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingLib}
                  onClick={() => libraryFileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-semibold hover:bg-[#D7BA92] disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  {uploadingLib
                    ? 'Saving Permanently...'
                    : assignOnUploadSlotId !== 'none'
                      ? 'Upload & Assign'
                      : 'Upload Image / Video'}
                </button>
              </div>
            </div>

            {uploadProgress && (
              <div className="space-y-1.5 pt-2 border-t border-white/8">
                <div className="flex justify-between text-[11px] font-mono text-[#C8A97E]">
                  <span>{uploadProgress.label}</span>
                  <span>{uploadProgress.percent}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#C8A97E] transition-all duration-200"
                    style={{ width: `${uploadProgress.percent}%` }}
                  />
                </div>
              </div>
            )}

            {showAddLinkForm && (
              <form
                onSubmit={(e) => void handleAddExternalLinkToLibrary(e)}
                className="pt-4 border-t border-white/8 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
              >
                <div className="md:col-span-5">
                  <label className="block text-[10px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                    External Image or Video URL (https://)
                  </label>
                  <input
                    type="url"
                    required
                    value={externalLinkUrl}
                    onChange={(e) => setExternalLinkUrl(e.target.value)}
                    placeholder="https://example.com/media.jpg or .mp4"
                    className="w-full px-3 py-1.5 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7] font-mono"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[10px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                    Label / Name
                  </label>
                  <input
                    type="text"
                    value={externalLinkName}
                    onChange={(e) => setExternalLinkName(e.target.value)}
                    placeholder="e.g. Hero Video Loop"
                    className="w-full px-3 py-1.5 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
                    Type
                  </label>
                  <select
                    value={externalLinkType}
                    onChange={(e) =>
                      setExternalLinkType(e.target.value as 'image' | 'video' | 'logo')
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                  >
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                    <option value="logo">Logo</option>
                  </select>
                </div>
                <div className="md:col-span-2 flex gap-2">
                  <button
                    type="submit"
                    disabled={savingExternalLink}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-semibold hover:bg-[#D7BA92] disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingExternalLink ? 'Saving...' : 'Save Link'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Library Filter & Search Bar */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: `All (${libraryCounts.total})` },
                    { id: 'permanent', label: `Permanent Cloud (${libraryCounts.permanent})` },
                    { id: 'images', label: `Images (${libraryCounts.images})` },
                    { id: 'videos', label: `Videos (${libraryCounts.videos})` },
                    { id: 'used', label: `Used on Site (${libraryCounts.used})` },
                    { id: 'unused', label: `Unused (${libraryCounts.unused})` },
                  ] as { id: LibraryFilter; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLibFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                      libFilter === tab.id
                        ? 'border-[#C8A97E] bg-[#C8A97E]/15 text-[#F4F5F7]'
                        : 'border-white/10 text-[#98A0AE] hover:text-[#F4F5F7]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#98A0AE] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={libSearch}
                  onChange={(e) => setLibSearch(e.target.value)}
                  placeholder="Search filename, folder, URL..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#0D0F14] border border-white/12 text-xs text-[#F4F5F7]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] uppercase tracking-[0.14em] text-[#7A8291] mr-1">
                Folder:
              </span>
              <button
                type="button"
                onClick={() => setFolderFilter('all')}
                className={`px-2.5 py-1 rounded text-[11px] border ${
                  folderFilter === 'all'
                    ? 'border-[#C8A97E]/60 bg-[#C8A97E]/10 text-[#F4F5F7]'
                    : 'border-white/8 text-[#98A0AE]'
                }`}
              >
                All
              </button>
              {folders.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFolderFilter(f)}
                  className={`px-2.5 py-1 rounded text-[11px] border capitalize ${
                    folderFilter === f
                      ? 'border-[#C8A97E]/60 bg-[#C8A97E]/10 text-[#F4F5F7]'
                      : 'border-white/8 text-[#98A0AE]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Library Asset Grid */}
          {filteredLibraryAssets.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-10 text-center space-y-2">
              <p className="text-sm text-[#D4D8E0]">No media assets match this filter.</p>
              <p className="text-xs text-[#7A8291]">
                Upload an image or video above, or add an external media link to build your permanent library.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredLibraryAssets.map((asset) => {
                const isVisual =
                  asset.assetType === 'image' ||
                  asset.assetType === 'logo' ||
                  asset.assetType === 'video' ||
                  detectMediaKind(asset.url, asset.mimeType) !== 'other';
                const storage = classifyMediaStorage(asset.url);
                const usedInSlots = findSlotsUsingUrl(siteSlots, asset.url);
                const isUsed = usedInSlots.length > 0;
                const selectedSlotId =
                  cardTargetSlot[asset.id] || usedInSlots[0]?.id || siteSlots[0]?.id || '';
                const isDeleting = deletingId === asset.id;
                const isAssigning = assigningId === asset.id;

                return (
                  <div
                    key={asset.id}
                    className={`rounded-xl border bg-[#0D0F14] overflow-hidden flex flex-col justify-between transition-colors ${
                      storage === 'legacy_upload'
                        ? 'border-amber-500/45'
                        : isUsed
                          ? 'border-emerald-500/35'
                          : 'border-white/10'
                    }`}
                  >
                    <div>
                      <div className="relative h-52 bg-[#07080A] border-b border-white/8 flex items-center justify-center overflow-hidden p-2">
                        {isVisual ? (
                          <SafeImage
                            src={asset.url}
                            alt={asset.altText || asset.filename}
                            videoControls
                            className="max-w-full max-h-full w-auto h-auto object-contain"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-[#98A0AE]">
                            {asset.assetType === 'model3d' ? (
                              <FileBox className="w-7 h-7 text-[#C8A97E]" />
                            ) : asset.assetType === 'video' ? (
                              <Film className="w-7 h-7 text-[#C8A97E]" />
                            ) : asset.assetType === 'document' ? (
                              <FileText className="w-7 h-7 text-[#C8A97E]" />
                            ) : (
                              <ImageIcon className="w-7 h-7 text-[#C8A97E]" />
                            )}
                            <span className="text-[11px] font-mono uppercase">{asset.assetType}</span>
                          </div>
                        )}

                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2 pointer-events-none">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono uppercase backdrop-blur-sm border ${
                              isUsed
                                ? 'bg-emerald-950/85 border-emerald-400/45 text-emerald-300'
                                : 'bg-[#07080A]/85 border-white/15 text-[#98A0AE]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isUsed ? 'bg-emerald-400' : 'bg-[#6E7685]'
                              }`}
                            />
                            {isUsed ? `Used (${usedInSlots.length})` : 'Unused'}
                          </span>

                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase backdrop-blur-sm border ${
                              storage === 'firestore'
                                ? 'bg-emerald-950/85 border-emerald-400/40 text-emerald-300'
                                : storage === 'legacy_upload'
                                  ? 'bg-red-950/85 border-red-400/45 text-red-200'
                                  : storage === 'external'
                                    ? 'bg-sky-950/85 border-sky-400/40 text-sky-200'
                                    : 'bg-[#07080A]/80 border-white/10 text-[#98A0AE]'
                            }`}
                          >
                            {storage === 'firestore'
                              ? 'Permanent Cloud'
                              : storage === 'legacy_upload'
                                ? 'Legacy Disk'
                                : storage === 'external'
                                  ? 'External'
                                  : 'Bundled'}
                          </span>
                        </div>
                      </div>

                      <div className="p-4 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] font-mono text-[#98A0AE]">
                          <span className="text-[#C8A97E] uppercase">{asset.folder}</span>
                          <span>
                            {asset.sizeBytes > 0 ? formatBytes(asset.sizeBytes) : asset.assetType.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-[#F4F5F7] truncate" title={asset.filename}>
                          {asset.filename}
                        </p>
                        <p className="text-[10px] font-mono text-[#7A8291] truncate" title={asset.url}>
                          {asset.url}
                        </p>

                        {isUsed && (
                          <div className="flex flex-wrap gap-1.5">
                            {usedInSlots.map((slot) => (
                              <span
                                key={slot.id}
                                title={slot.fieldPath}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-mono text-emerald-300"
                              >
                                <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                                {slot.label}
                              </span>
                            ))}
                          </div>
                        )}

                        {editingAltId === asset.id ? (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={altDraft}
                              onChange={(e) => setAltDraft(e.target.value)}
                              className="flex-1 px-2.5 py-1 rounded bg-[#07080A] border border-white/15 text-xs text-[#F4F5F7]"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await saveMediaAsset({ ...asset, altText: altDraft });
                                  setEditingAltId(null);
                                  setNotice({
                                    type: 'success',
                                    message: `Updated alt text for "${asset.filename}".`,
                                  });
                                } catch (err) {
                                  setNotice({
                                    type: 'error',
                                    message: extractErrorMessage(err, 'Unable to update alt text.'),
                                  });
                                }
                              }}
                              className="px-2.5 py-1 rounded bg-[#C8A97E] text-[#07080A] text-xs font-medium"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAltId(asset.id);
                              setAltDraft(asset.altText || '');
                            }}
                            className="text-left text-[11px] text-[#7A8291] hover:text-[#D4D8E0] block truncate w-full"
                          >
                            Alt: {asset.altText || 'Click to set alt text'}
                          </button>
                        )}

                        {isVisual && siteSlots.length > 0 && (
                          <div className="pt-2.5 mt-1 border-t border-white/8 space-y-2">
                            <span className="block text-[10px] uppercase tracking-[0.14em] text-[#98A0AE]">
                              Assign to Tracked Site Slot
                            </span>
                            <div className="flex items-center gap-2">
                              <select
                                aria-label={`Select site slot for ${asset.filename}`}
                                value={selectedSlotId}
                                onChange={(e) =>
                                  setCardTargetSlot((prev) => ({
                                    ...prev,
                                    [asset.id]: e.target.value,
                                  }))
                                }
                                className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#07080A] border border-white/12 text-[11px] text-[#D4D8E0]"
                              >
                                {siteSlots.map((slot) => (
                                  <option key={slot.id} value={slot.id}>
                                    {slot.groupLabel} · {slot.label}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                disabled={isAssigning || isDeleting || !selectedSlotId}
                                onClick={() =>
                                  void handleAssignLibraryAssetToSlot(asset, selectedSlotId)
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-[#C8A97E]/15 border border-[#C8A97E]/45 text-[11px] font-medium text-[#F4F5F7] hover:bg-[#C8A97E] hover:text-[#07080A] disabled:opacity-50 shrink-0 transition-colors"
                              >
                                {isAssigning ? 'Saving...' : 'Assign'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-4 py-3 border-t border-white/8 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => void copyUrl(asset.id, asset.url)}
                        className="inline-flex items-center gap-1.5 text-xs text-[#D4D8E0] hover:text-[#C8A97E]"
                      >
                        {copiedId === asset.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#C8A97E]" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Copy Path
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting || isAssigning}
                        onClick={() => void handleDeleteAsset(asset)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-[#98A0AE] hover:text-red-400 hover:bg-red-500/10 disabled:opacity-50 transition-colors"
                        title="Delete permanently from library"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* LIBRARY PICKER MODAL FOR ASSIGNING TO A TRACKED SITE SLOT         */}
      {/* ================================================================= */}
      {pickerSlot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Choose media for ${pickerSlot.label}`}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-3xl max-h-[85vh] rounded-xl border border-white/15 bg-[#0D0F14] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#C8A97E]">
                  {pickerSlot.fieldPath}
                </p>
                <h3 className="text-base font-medium text-[#F4F5F7]">
                  Select Media for {pickerSlot.label}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPickerSlot(null)}
                className="p-1.5 rounded-lg border border-white/10 text-[#98A0AE] hover:text-white"
                aria-label="Close library picker"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-white/8">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#98A0AE] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Search permanent library assets..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                />
              </div>
            </div>

            <div className="p-4 overflow-y-auto flex-1">
              {pickerAssets.length === 0 ? (
                <p className="text-xs text-[#98A0AE] text-center py-8">
                  No matching assets in library yet. Upload an image or video directly onto the slot or switch to Permanent Media Library.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {pickerAssets.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => {
                        setSlotDrafts((prev) => ({ ...prev, [pickerSlot.id]: asset.url }));
                        setPickerSlot(null);
                      }}
                      className="text-left rounded-lg border border-white/10 bg-[#07080A] hover:border-[#C8A97E] overflow-hidden transition-colors flex flex-col"
                    >
                      <div className="h-32 w-full bg-[#050608] flex items-center justify-center p-1.5 overflow-hidden">
                        <SafeImage
                          src={asset.url}
                          alt={asset.altText || asset.filename}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                      <div className="p-2.5 border-t border-white/8">
                        <p className="text-[11px] text-[#F4F5F7] truncate">{asset.filename}</p>
                        <p className="text-[10px] font-mono text-[#7A8291] uppercase">
                          {isPermanentMediaUri(asset.url) ? 'Permanent Cloud' : asset.folder}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
