import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  FolderOpen,
  Link2,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEcosystem } from '../../context/EcosystemContext';
import {
  downloadPermanentMediaFile,
  uploadPermanentMediaFile,
} from '../../lib/permanentMedia';
import { isPdfFileCandidate, normalizeCvFilename } from '../../utils/cvDownload';
import { isPermanentMediaUri, validateMediaInputUrl } from '../../utils/mediaRegistry';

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

export const AdminCvStorageCard: React.FC = () => {
  const { founderProfile, mediaAssets, saveProfile } = useEcosystem();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [urlInput, setUrlInput] = useState(founderProfile.cvUrl || '');
  const [filenameInput, setFilenameInput] = useState(founderProfile.cvFilename || '');
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploadStage, setUploadStage] = useState('');
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    setUrlInput(founderProfile.cvUrl || '');
    setFilenameInput(founderProfile.cvFilename || '');
  }, [founderProfile.cvUrl, founderProfile.cvFilename]);

  const savedPdfAssets = useMemo(
    () =>
      mediaAssets.filter(
        (m) =>
          m.assetType === 'document' ||
          m.mimeType === 'application/pdf' ||
          m.filename.toLowerCase().endsWith('.pdf')
      ),
    [mediaAssets]
  );

  const currentCvUrl = (founderProfile.cvUrl || '').trim();
  const currentFilename = normalizeCvFilename(
    founderProfile.cvFilename,
    founderProfile.name
  );
  const isPermanentCloud = isPermanentMediaUri(currentCvUrl);

  const persistCvSelection = async (nextUrl: string, nextFilename: string, summary: string) => {
    const updatedProfile = {
      ...founderProfile,
      cvUrl: nextUrl,
      cvFilename: nextUrl ? normalizeCvFilename(nextFilename, founderProfile.name) : '',
    };
    await saveProfile(updatedProfile, summary);
    setUrlInput(updatedProfile.cvUrl || '');
    setFilenameInput(updatedProfile.cvFilename || '');
  };

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isPdfFileCandidate({ name: file.name, type: file.type })) {
      setNotice({
        type: 'error',
        message: 'Please select a valid PDF document (.pdf).',
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploading(true);
    setUploadPercent(8);
    setUploadStage('Preparing PDF for permanent cloud storage...');
    setNotice(null);

    try {
      const uploaded = await uploadPermanentMediaFile(file, {
        folder: 'cv',
        assetTypeOverride: 'document',
        altText: `${founderProfile.name} CV PDF`,
        onProgress: (pct, stage) => {
          setUploadPercent(pct);
          setUploadStage(stage);
        },
      });

      const cleanName = normalizeCvFilename(file.name, founderProfile.name);
      await persistCvSelection(
        uploaded.url,
        cleanName,
        `Stored founder CV PDF permanently (${cleanName})`
      );

      setNotice({
        type: 'success',
        message: `Stored "${cleanName}" permanently. Visitors clicking "Download CV" will download this PDF directly.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Unable to upload CV PDF.'),
      });
    } finally {
      setUploading(false);
      setUploadPercent(0);
      setUploadStage('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveManualUrl = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setNotice({ type: 'error', message: 'Enter a PDF link or upload a PDF file.' });
      return;
    }
    const validation = validateMediaInputUrl(trimmed);
    if (!validation.valid) {
      setNotice({
        type: 'error',
        message: validation.error || 'Enter a valid https:// or permanent media:// PDF URL.',
      });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      const cleanName = normalizeCvFilename(
        filenameInput || trimmed.split('/').pop(),
        founderProfile.name
      );
      await persistCvSelection(
        validation.normalized,
        cleanName,
        `Updated founder CV PDF link (${cleanName})`
      );
      setNotice({
        type: 'success',
        message: `Saved CV PDF "${cleanName}". The Download CV button is live.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Unable to save CV PDF link.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveCv = async () => {
    setSaving(true);
    setNotice(null);
    try {
      await persistCvSelection('', '', 'Removed active founder CV PDF');
      setNotice({
        type: 'success',
        message: 'Removed active CV PDF from the Download CV button.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Unable to remove CV PDF.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestDownload = async () => {
    if (!currentCvUrl || downloading) return;
    setDownloading(true);
    setNotice(null);
    try {
      const ok = await downloadPermanentMediaFile(currentCvUrl, currentFilename);
      if (!ok) {
        setNotice({ type: 'error', message: 'Unable to trigger PDF download.' });
      }
    } catch (err) {
      setNotice({
        type: 'error',
        message: extractErrorMessage(err, 'Download test failed.'),
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      data-testid="admin-cv-storage-card"
      className="rounded-xl border border-white/10 bg-[#0D0F14] p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#C8A97E]" />
            <h2 className="text-sm font-medium text-[#F4F5F7]">
              Founder CV / Resume PDF Storage
            </h2>
          </div>
          <p className="text-xs text-[#98A0AE]">
            Upload a PDF (up to 10 MB) permanently to cloud storage or paste a direct PDF link.
            Visitors clicking <span className="text-[#F4F5F7]">Download CV</span> in the top bar
            download this file directly to their device.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-mono border shrink-0 self-start sm:self-center ${
            currentCvUrl
              ? 'border-[#C8A97E]/40 bg-[#C8A97E]/12 text-[#C8A97E]'
              : 'border-white/10 bg-[#07080A] text-[#7A8291]'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {currentCvUrl
            ? isPermanentCloud
              ? 'Stored Permanently'
              : 'Direct Link Active'
            : 'No PDF Stored'}
        </span>
      </div>

      {notice && (
        <p
          className={`text-xs rounded-lg px-3.5 py-2.5 border ${
            notice.type === 'error'
              ? 'text-red-300 bg-red-500/10 border-red-500/30'
              : 'text-[#C8A97E] bg-[#C8A97E]/10 border-[#C8A97E]/25'
          }`}
        >
          {notice.message}
        </p>
      )}

      {/* Active Stored PDF Status Bar */}
      <div className="rounded-lg border border-white/10 bg-[#07080A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg border border-white/10 bg-[#0D0F14] flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-[#C8A97E]" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#F4F5F7] truncate">
              {currentCvUrl ? currentFilename : 'No CV PDF uploaded yet'}
            </p>
            <p className="text-[11px] font-mono text-[#7A8291] truncate">
              {currentCvUrl || 'Upload a PDF below to activate direct downloads'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => void handleUploadPdf(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading || saving}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92] disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            {uploading ? `Uploading ${uploadPercent}%` : currentCvUrl ? 'Replace PDF' : 'Upload PDF'}
          </button>

          {currentCvUrl && (
            <button
              type="button"
              disabled={downloading || uploading}
              onClick={() => void handleTestDownload()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 text-xs text-[#F4F5F7] hover:border-[#C8A97E] disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              {downloading ? 'Downloading...' : 'Test Download'}
            </button>
          )}

          <button
            type="button"
            disabled={uploading || saving}
            onClick={() => setShowLibrary((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 text-xs text-[#D4D8E0] hover:border-[#C8A97E]"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            Stored PDFs ({savedPdfAssets.length})
          </button>

          {currentCvUrl && (
            <button
              type="button"
              disabled={uploading || saving}
              onClick={() => void handleRemoveCv()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-500/30 text-xs text-red-300 hover:bg-red-500/10 disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove
            </button>
          )}
        </div>
      </div>

      {uploading && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono text-[#C8A97E]">
            <span>{uploadStage}</span>
            <span>{uploadPercent}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#C8A97E] transition-all duration-200"
              style={{ width: `${uploadPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Optional Direct PDF URL + Custom Download Filename */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-6">
          <label className="block text-[10px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
            Or Paste Direct PDF URL (https:// or media://)
          </label>
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/cv.pdf or media://..."
            className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs font-mono text-[#F4F5F7]"
          />
        </div>
        <div className="md:col-span-4">
          <label className="block text-[10px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1">
            Download Filename
          </label>
          <input
            type="text"
            value={filenameInput}
            onChange={(e) => setFilenameInput(e.target.value)}
            placeholder="Rahat-Iqbal-CV.pdf"
            className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="button"
            disabled={saving || uploading}
            onClick={() => void handleSaveManualUrl()}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#C8A97E]/45 text-xs text-[#C8A97E] hover:bg-[#C8A97E]/12 disabled:opacity-50"
          >
            <Link2 className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {/* Stored PDF Picker */}
      {showLibrary && (
        <div className="rounded-lg border border-white/10 bg-[#07080A] p-4 space-y-2.5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#C8A97E]">
            Previously Stored PDF Documents
          </p>
          {savedPdfAssets.length === 0 ? (
            <p className="text-xs text-[#7A8291]">
              No PDF files stored yet. Click &ldquo;Upload PDF&rdquo; above to store your CV permanently.
            </p>
          ) : (
            <div className="divide-y divide-white/8 max-h-48 overflow-y-auto">
              {savedPdfAssets.map((asset) => {
                const isActive = currentCvUrl === asset.url;
                return (
                  <div
                    key={asset.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#F4F5F7] truncate">
                        {asset.filename}
                      </p>
                      <p className="text-[10px] font-mono text-[#7A8291] truncate">
                        {asset.url}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={saving || isActive}
                      onClick={async () => {
                        setSaving(true);
                        setNotice(null);
                        try {
                          await persistCvSelection(
                            asset.url,
                            asset.filename,
                            `Selected stored CV PDF (${asset.filename})`
                          );
                          setShowLibrary(false);
                          setNotice({
                            type: 'success',
                            message: `Activated "${asset.filename}" for the Download CV button.`,
                          });
                        } catch (err) {
                          setNotice({
                            type: 'error',
                            message: extractErrorMessage(err, 'Unable to activate PDF.'),
                          });
                        } finally {
                          setSaving(false);
                        }
                      }}
                      className={`px-3 py-1 rounded text-[11px] font-medium shrink-0 ${
                        isActive
                          ? 'bg-[#C8A97E]/20 text-[#C8A97E] cursor-default'
                          : 'bg-[#C8A97E] text-[#07080A] hover:bg-[#D7BA92]'
                      }`}
                    >
                      {isActive ? 'Active' : 'Use PDF'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
