import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { uploadPermanentMediaFile } from '../../lib/permanentMedia';
import { useEcosystem } from '../../context/EcosystemContext';
import type {
  AchievementItem,
  ExperienceItem,
  ProfileDoc,
  ProjectItem,
} from '../../types/cms';
import { slugify } from '../../utils/ecosystem';
import { SafeImage } from '../shared/SafeImage';
import { AdminCvStorageCard } from './AdminCvStorageCard';

interface NoticeState {
  type: 'success' | 'error';
  message: string;
}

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

interface AdminPortfolioCorporateProps {
  mode: 'portfolio' | 'corporate';
}

export const AdminPortfolioCorporate: React.FC<AdminPortfolioCorporateProps> = ({ mode }) => {
  const {
    founderProfile,
    corporateProfile,
    experiences,
    achievements,
    projects,
    brands,
    mediaAssets,
    saveProfile,
    saveExperience,
    deleteExperience,
    saveAchievement,
    deleteAchievement,
    saveProject,
    deleteProject,
  } = useEcosystem();

  const sourceProfile = mode === 'portfolio' ? founderProfile : corporateProfile;
  const [profileDraft, setProfileDraft] = useState<ProfileDoc>(sourceProfile);
  const [subTab, setSubTab] = useState<'profile' | 'timeline' | 'achievements' | 'projects'>('profile');
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const imageAssets = useMemo(
    () => mediaAssets.filter((m) => m.assetType === 'image' || m.assetType === 'logo'),
    [mediaAssets]
  );

  // Quick-add states
  const [newExp, setNewExp] = useState<Omit<ExperienceItem, 'id'>>({
    category: 'experience',
    title: '',
    organization: '',
    period: '',
    description: '',
    sortOrder: experiences.length + 1,
    isVisible: true,
  });

  const [newAch, setNewAch] = useState<Omit<AchievementItem, 'id'>>({
    scope: mode === 'portfolio' ? 'personal' : 'corporate',
    kind: 'milestone',
    title: '',
    issuer: '',
    dateLabel: '',
    summary: '',
    sortOrder: achievements.length + 1,
    isVisible: true,
  });

  const [newProj, setNewProj] = useState<Omit<ProjectItem, 'id'>>({
    scope: mode === 'portfolio' ? 'personal' : 'corporate',
    slug: '',
    title: '',
    category: 'Platform',
    year: String(new Date().getFullYear()),
    role: '',
    summary: '',
    details: '',
    coverImageUrl: '',
    brandSlug: '',
    status: 'draft',
    featured: false,
    sortOrder: projects.length + 1,
  });

  useEffect(() => {
    setProfileDraft(JSON.parse(JSON.stringify(sourceProfile)) as ProfileDoc);
    setSubTab('profile');
    setShowLibraryPicker(false);
    setNotice(null);
  }, [mode, sourceProfile]);

  const currentPhotoUrl =
    mode === 'portfolio' ? profileDraft.portraitUrl || '' : profileDraft.heroImageUrl || '';

  const applyProfilePhoto = async (url: string, label: string) => {
    const updated: ProfileDoc =
      mode === 'portfolio'
        ? { ...profileDraft, portraitUrl: url }
        : { ...profileDraft, heroImageUrl: url };
    setProfileDraft(updated);
    await saveProfile(
      updated,
      url
        ? `Set active ${mode === 'portfolio' ? 'founder portrait' : 'corporate hero'} (${label})`
        : `Removed ${mode === 'portfolio' ? 'founder portrait' : 'corporate hero'}`
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setNotice(null);
    try {
      const uploadedAsset = await uploadPermanentMediaFile(file, {
        folder: mode === 'portfolio' ? 'founder' : 'corporate',
        assetTypeOverride: 'image',
        altText: file.name.replace(/\.[^.]+$/, ''),
      });

      await applyProfilePhoto(uploadedAsset.url, uploadedAsset.filename);
      setNotice({
        type: 'success',
        message: `Uploaded "${file.name}" permanently to cloud storage and set as active ${
          mode === 'portfolio' ? 'Founder Portrait' : 'Corporate Hero Image'
        }.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Unable to upload photo.'),
      });
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = async () => {
    setSaving(true);
    setNotice(null);
    try {
      await applyProfilePhoto('', 'removed');
      setNotice({
        type: 'success',
        message: `Removed active ${mode === 'portfolio' ? 'Founder Portrait' : 'Corporate Hero Image'}.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Unable to remove photo.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    setNotice(null);
    try {
      await saveProfile(
        profileDraft,
        mode === 'portfolio' ? 'Updated founder portfolio profile' : 'Updated RHT Ventures corporate profile'
      );
      setNotice({ type: 'success', message: 'Profile saved & revision archived.' });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Save failed.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const scopedAchievements = achievements.filter((a) =>
    mode === 'portfolio' ? a.scope === 'personal' : a.scope === 'corporate'
  );
  const scopedProjects = projects.filter((p) =>
    mode === 'portfolio' ? p.scope === 'personal' : p.scope === 'corporate'
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-1">
            {mode === 'portfolio' ? 'Module D · Personal Identity' : 'Module E · Parent Company'}
          </p>
          <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
            {mode === 'portfolio' ? 'Personal Portfolio Manager' : 'RHT Ventures Corporate Manager'}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'profile', label: mode === 'portfolio' ? 'Founder Profile' : 'Corporate Identity' },
              ...(mode === 'portfolio' ? [{ id: 'timeline' as const, label: 'Timeline & Roles' }] : []),
              { id: 'achievements', label: mode === 'portfolio' ? 'Awards & Publications' : 'Initiatives' },
              { id: 'projects', label: 'Projects' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs border transition-colors ${
                subTab === t.id
                  ? 'border-[#C8A97E] bg-[#C8A97E]/12 text-[#F4F5F7]'
                  : 'border-white/10 text-[#98A0AE] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <p
          className={`text-xs rounded-lg px-4 py-2.5 border ${
            notice.type === 'error'
              ? 'text-red-300 bg-red-500/10 border-red-500/30'
              : 'text-[#C8A97E] bg-[#C8A97E]/10 border-[#C8A97E]/25'
          }`}
        >
          {notice.message}
        </p>
      )}

      {/* Profile Editor */}
      {subTab === 'profile' && (
        <div className="space-y-6">
          {mode === 'portfolio' && <AdminCvStorageCard />}
          <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-6 space-y-6">
          {/* Active Primary Photo Control */}
          <div className="rounded-xl border border-white/10 bg-[#07080A] p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-24 h-24 rounded-lg overflow-hidden border border-white/10 bg-[#0D0F14] shrink-0">
                <SafeImage
                  src={currentPhotoUrl}
                  alt={mode === 'portfolio' ? 'Founder Portrait' : 'Corporate Hero'}
                  fallbackLabel="No Photo"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0 space-y-2.5">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#C8A97E] mb-1">
                    {mode === 'portfolio' ? 'Active Founder Portrait' : 'Active Corporate Hero Image'}
                  </label>
                  <input
                    type="text"
                    value={currentPhotoUrl}
                    onChange={(e) =>
                      setProfileDraft(
                        mode === 'portfolio'
                          ? { ...profileDraft, portraitUrl: e.target.value }
                          : { ...profileDraft, heroImageUrl: e.target.value }
                      )
                    }
                    placeholder="/uploads/... or https://..."
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0F14] border border-white/12 text-xs text-[#F4F5F7]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingPhoto || saving}
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92] disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingPhoto ? 'Uploading...' : 'Upload & Set Active'}
                  </button>
                  <button
                    type="button"
                    disabled={uploadingPhoto || saving}
                    onClick={() => setShowLibraryPicker((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs text-[#D4D8E0] hover:border-[#C8A97E] hover:text-[#F4F5F7]"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    {showLibraryPicker ? 'Hide Library' : 'Choose from Library'}
                  </button>
                  {currentPhotoUrl && (
                    <button
                      type="button"
                      disabled={uploadingPhoto || saving}
                      onClick={() => void handleRemovePhoto()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/30 text-xs text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      Remove Photo
                    </button>
                  )}
                </div>
              </div>
            </div>

            {showLibraryPicker && (
              <div className="pt-3 border-t border-white/8">
                {imageAssets.length === 0 ? (
                  <p className="text-xs text-[#7A8291]">
                    No images in your Media Library yet. Upload one using the button above.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5 max-h-52 overflow-y-auto pr-1">
                    {imageAssets.map((asset) => {
                      const isSelected = currentPhotoUrl === asset.url;
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={async () => {
                            setSaving(true);
                            setNotice(null);
                            try {
                              await applyProfilePhoto(asset.url, asset.filename);
                              setShowLibraryPicker(false);
                              setNotice({
                                type: 'success',
                                message: `Set "${asset.filename}" as active photo.`,
                              });
                            } catch (err) {
                              setNotice({
                                type: 'error',
                                message: extractErrorMessage(err, 'Unable to apply selected photo.'),
                              });
                            } finally {
                              setSaving(false);
                            }
                          }}
                          className={`group rounded-lg overflow-hidden border text-left transition-colors ${
                            isSelected
                              ? 'border-[#C8A97E] ring-1 ring-[#C8A97E]'
                              : 'border-white/10 hover:border-[#C8A97E]/60'
                          }`}
                        >
                          <div className="aspect-[4/3] bg-[#0D0F14] overflow-hidden">
                            <SafeImage
                              src={asset.url}
                              alt={asset.altText || asset.filename}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <p className="px-2 py-1 text-[10px] text-[#D4D8E0] truncate bg-[#0D0F14]">
                            {asset.filename}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                value={profileDraft.name}
                onChange={(e) => setProfileDraft({ ...profileDraft, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                Headline
              </label>
              <input
                type="text"
                value={profileDraft.headline}
                onChange={(e) => setProfileDraft({ ...profileDraft, headline: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                Tagline
              </label>
              <input
                type="text"
                value={profileDraft.tagline || ''}
                onChange={(e) => setProfileDraft({ ...profileDraft, tagline: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                Location
              </label>
              <input
                type="text"
                value={profileDraft.location || ''}
                onChange={(e) => setProfileDraft({ ...profileDraft, location: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                Contact Email
              </label>
              <input
                type="email"
                value={profileDraft.contactEmail || ''}
                onChange={(e) => setProfileDraft({ ...profileDraft, contactEmail: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
              Biography / Overview
            </label>
            <textarea
              rows={4}
              value={profileDraft.summary}
              onChange={(e) => setProfileDraft({ ...profileDraft, summary: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                Vision
              </label>
              <textarea
                rows={3}
                value={profileDraft.vision || ''}
                onChange={(e) => setProfileDraft({ ...profileDraft, vision: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                Mission
              </label>
              <textarea
                rows={3}
                value={profileDraft.mission || ''}
                onChange={(e) => setProfileDraft({ ...profileDraft, mission: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                Philosophy
              </label>
              <textarea
                rows={3}
                value={profileDraft.philosophy || ''}
                onChange={(e) => setProfileDraft({ ...profileDraft, philosophy: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
            </div>
          </div>

          {/* Core Values */}
          <div className="space-y-3 pt-4 border-t border-white/8">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.14em] text-[#C8A97E]">
                Core Values / Operating Principles
              </p>
              <button
                type="button"
                onClick={() =>
                  setProfileDraft({
                    ...profileDraft,
                    coreValues: [
                      ...(profileDraft.coreValues || []),
                      { id: `val-${Date.now().toString(36)}`, title: 'New Principle', description: '' },
                    ],
                  })
                }
                className="text-xs text-[#C8A97E] hover:underline"
              >
                + Add Value
              </button>
            </div>
            <div className="space-y-3">
              {(profileDraft.coreValues || []).map((val, i) => (
                <div key={val.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                  <input
                    type="text"
                    value={val.title}
                    onChange={(e) => {
                      const next = [...(profileDraft.coreValues || [])];
                      next[i] = { ...next[i], title: e.target.value };
                      setProfileDraft({ ...profileDraft, coreValues: next });
                    }}
                    placeholder="Principle title"
                    className="md:col-span-4 px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                  />
                  <input
                    type="text"
                    value={val.description}
                    onChange={(e) => {
                      const next = [...(profileDraft.coreValues || [])];
                      next[i] = { ...next[i], description: e.target.value };
                      setProfileDraft({ ...profileDraft, coreValues: next });
                    }}
                    placeholder="Description"
                    className="md:col-span-7 px-3 py-2 rounded-lg bg-[#07080A] border border-white/10 text-xs text-[#F4F5F7]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setProfileDraft({
                        ...profileDraft,
                        coreValues: (profileDraft.coreValues || []).filter((_, idx) => idx !== i),
                      })
                    }
                    className="md:col-span-1 p-2 text-[#98A0AE] hover:text-red-400"
                    title="Remove value"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-white/8">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveProfile}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92] disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </div>
        </div>
      )}

      {/* Timeline & Career */}
      {subTab === 'timeline' && mode === 'portfolio' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-5 space-y-4">
            <p className="text-xs uppercase tracking-[0.14em] text-[#C8A97E]">Add Timeline Entry</p>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <select
                value={newExp.category}
                onChange={(e) => setNewExp({ ...newExp, category: e.target.value as ExperienceItem['category'] })}
                className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              >
                <option value="experience">Experience</option>
                <option value="leadership">Leadership</option>
                <option value="education">Education</option>
                <option value="journey">Entrepreneurial Journey</option>
              </select>
              <input
                type="text"
                value={newExp.title}
                onChange={(e) => setNewExp({ ...newExp, title: e.target.value })}
                placeholder="Role / Title"
                className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
              <input
                type="text"
                value={newExp.organization}
                onChange={(e) => setNewExp({ ...newExp, organization: e.target.value })}
                placeholder="Organization"
                className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
              <input
                type="text"
                value={newExp.period}
                onChange={(e) => setNewExp({ ...newExp, period: e.target.value })}
                placeholder="Period (e.g. 2024 – Present)"
                className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newExp.description || ''}
                onChange={(e) => setNewExp({ ...newExp, description: e.target.value })}
                placeholder="Concise summary of mandate or outcomes"
                className="flex-1 px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newExp.title.trim() || !newExp.organization.trim()) return;
                  await saveExperience(newExp);
                  setNewExp({
                    category: 'experience',
                    title: '',
                    organization: '',
                    period: '',
                    description: '',
                    sortOrder: experiences.length + 2,
                    isVisible: true,
                  });
                  setNotice({ type: 'success', message: 'Timeline entry saved.' });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium"
              >
                <Plus className="w-3.5 h-3.5" /> Add Entry
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0D0F14] divide-y divide-white/8">
            {experiences.map((exp) => (
              <div key={exp.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#C8A97E]">
                    {exp.category.toUpperCase()} · {exp.period}
                  </p>
                  <p className="text-sm font-medium text-[#F4F5F7]">
                    {exp.title} — {exp.organization}
                  </p>
                  {exp.description && <p className="text-xs text-[#98A0AE] mt-1">{exp.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => void deleteExperience(exp.id)}
                  className="p-2 text-[#98A0AE] hover:text-red-400"
                  title="Delete entry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Achievements / Strategic Initiatives */}
      {subTab === 'achievements' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-5 space-y-4">
            <p className="text-xs uppercase tracking-[0.14em] text-[#C8A97E]">
              Add {mode === 'portfolio' ? 'Award / Publication / Milestone' : 'Corporate Initiative'}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <select
                value={newAch.kind}
                onChange={(e) => setNewAch({ ...newAch, kind: e.target.value as AchievementItem['kind'] })}
                className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              >
                <option value="milestone">Milestone</option>
                <option value="initiative">Strategic Initiative</option>
                <option value="award">Award / Recognition</option>
                <option value="publication">Publication</option>
              </select>
              <input
                type="text"
                value={newAch.title}
                onChange={(e) => setNewAch({ ...newAch, title: e.target.value })}
                placeholder="Title"
                className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
              <input
                type="text"
                value={newAch.issuer || ''}
                onChange={(e) => setNewAch({ ...newAch, issuer: e.target.value })}
                placeholder="Issuer / Desk"
                className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
              <input
                type="text"
                value={newAch.dateLabel}
                onChange={(e) => setNewAch({ ...newAch, dateLabel: e.target.value })}
                placeholder="Date label (e.g. 2026)"
                className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newAch.summary || ''}
                onChange={(e) => setNewAch({ ...newAch, summary: e.target.value })}
                placeholder="Brief factual summary"
                className="flex-1 px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newAch.title.trim()) return;
                  await saveAchievement({
                    ...newAch,
                    scope: mode === 'portfolio' ? 'personal' : 'corporate',
                    dateLabel: newAch.dateLabel || String(new Date().getFullYear()),
                  });
                  setNewAch({
                    scope: mode === 'portfolio' ? 'personal' : 'corporate',
                    kind: 'milestone',
                    title: '',
                    issuer: '',
                    dateLabel: '',
                    summary: '',
                    sortOrder: achievements.length + 2,
                    isVisible: true,
                  });
                  setNotice({ type: 'success', message: 'Record added.' });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium"
              >
                <Plus className="w-3.5 h-3.5" /> Add Record
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0D0F14] divide-y divide-white/8">
            {scopedAchievements.map((ach) => (
              <div key={ach.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#C8A97E]">
                    {ach.kind.toUpperCase()} · {ach.dateLabel}
                  </p>
                  <p className="text-sm font-medium text-[#F4F5F7]">{ach.title}</p>
                  {ach.summary && <p className="text-xs text-[#98A0AE] mt-1">{ach.summary}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => void deleteAchievement(ach.id)}
                  className="p-2 text-[#98A0AE] hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Projects CRUD */}
      {subTab === 'projects' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-5 space-y-4">
            <p className="text-xs uppercase tracking-[0.14em] text-[#C8A97E]">
              Add {mode === 'portfolio' ? 'Personal' : 'Corporate'} Project
            </p>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                value={newProj.title}
                onChange={(e) => setNewProj({ ...newProj, title: e.target.value, slug: slugify(e.target.value) })}
                placeholder="Project title"
                className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
              <input
                type="text"
                value={newProj.category}
                onChange={(e) => setNewProj({ ...newProj, category: e.target.value })}
                placeholder="Category"
                className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
              <select
                value={newProj.brandSlug || ''}
                onChange={(e) => setNewProj({ ...newProj, brandSlug: e.target.value })}
                className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              >
                <option value="">No linked brand</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.slug}>
                    {b.name}
                  </option>
                ))}
              </select>
              <select
                value={newProj.status}
                onChange={(e) => setNewProj({ ...newProj, status: e.target.value as ProjectItem['status'] })}
                className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newProj.summary}
                onChange={(e) => setNewProj({ ...newProj, summary: e.target.value })}
                placeholder="Project summary"
                className="flex-1 px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newProj.title.trim() || !newProj.summary.trim()) return;
                  await saveProject({
                    ...newProj,
                    scope: mode === 'portfolio' ? 'personal' : 'corporate',
                  });
                  setNewProj({
                    scope: mode === 'portfolio' ? 'personal' : 'corporate',
                    slug: '',
                    title: '',
                    category: 'Platform',
                    year: String(new Date().getFullYear()),
                    role: '',
                    summary: '',
                    details: '',
                    coverImageUrl: '',
                    brandSlug: '',
                    status: 'draft',
                    featured: false,
                    sortOrder: projects.length + 2,
                  });
                  setNotice({ type: 'success', message: 'Project saved.' });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium"
              >
                <Plus className="w-3.5 h-3.5" /> Create Project
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0D0F14] divide-y divide-white/8">
            {scopedProjects.map((proj) => (
              <div key={proj.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#C8A97E]">
                    {proj.status.toUpperCase()} · {proj.category} · {proj.year || 'Active'}
                  </p>
                  <p className="text-sm font-medium text-[#F4F5F7]">{proj.title}</p>
                  <p className="text-xs text-[#98A0AE] mt-1">{proj.summary}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void saveProject({
                        ...proj,
                        status: proj.status === 'published' ? 'draft' : 'published',
                      })
                    }
                    className="px-2.5 py-1.5 rounded border border-white/12 text-xs text-[#D4D8E0] hover:border-[#C8A97E]"
                  >
                    {proj.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteProject(proj.id)}
                    className="p-2 text-[#98A0AE] hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
