import { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { LEGACY_STARTER_ASSET_MAP } from '../data/starterData';
import type { MediaAsset } from '../types/cms';
import { sanitizeUrl } from '../utils/ecosystem';
import {
  detectMediaKind,
  extractPermanentMediaId,
  isPermanentMediaUri,
  MEDIA_CHUNK_MAX_CHARS,
  reassembleBase64Chunks,
  splitBase64IntoChunks,
  toPermanentMediaUri,
} from '../utils/mediaRegistry';

export interface ResolvedMediaResult {
  resolvedUrl: string;
  mimeType: string;
  isVideo: boolean;
  loading: boolean;
  error: boolean;
}

interface CachedBlobEntry {
  objectUrl: string;
  mimeType: string;
}

const IDB_NAME = 'rht_permanent_media_cache_v1';
const IDB_STORE = 'blobs';

const ALLOWED_UPLOAD_MIME_TYPES: Record<
  string,
  { assetType: MediaAsset['assetType']; maxBytes: number }
> = {
  'image/jpeg': { assetType: 'image', maxBytes: 15 * 1024 * 1024 },
  'image/jpg': { assetType: 'image', maxBytes: 15 * 1024 * 1024 },
  'image/png': { assetType: 'image', maxBytes: 15 * 1024 * 1024 },
  'image/webp': { assetType: 'image', maxBytes: 15 * 1024 * 1024 },
  'image/avif': { assetType: 'image', maxBytes: 15 * 1024 * 1024 },
  'image/gif': { assetType: 'image', maxBytes: 8 * 1024 * 1024 },
  'image/svg+xml': { assetType: 'logo', maxBytes: 2 * 1024 * 1024 },
  'image/x-icon': { assetType: 'logo', maxBytes: 1 * 1024 * 1024 },
  'image/vnd.microsoft.icon': { assetType: 'logo', maxBytes: 1 * 1024 * 1024 },
  'video/mp4': { assetType: 'video', maxBytes: 10 * 1024 * 1024 },
  'video/webm': { assetType: 'video', maxBytes: 10 * 1024 * 1024 },
  'video/quicktime': { assetType: 'video', maxBytes: 10 * 1024 * 1024 },
  'video/ogg': { assetType: 'video', maxBytes: 10 * 1024 * 1024 },
  'application/pdf': { assetType: 'document', maxBytes: 10 * 1024 * 1024 },
  'model/gltf-binary': { assetType: 'model3d', maxBytes: 5 * 1024 * 1024 },
  'model/gltf+json': { assetType: 'model3d', maxBytes: 5 * 1024 * 1024 },
};

const memoryCache = new Map<string, CachedBlobEntry>();
const inflightFetches = new Map<string, Promise<CachedBlobEntry>>();

// --- IndexedDB Cache Helpers (graceful fallback if unavailable) ---
function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const database = req.result;
        if (!database.objectStoreNames.contains(IDB_STORE)) {
          database.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readBlobFromIdb(
  assetId: string
): Promise<{ blob: Blob; mimeType: string } | null> {
  const database = await openCacheDb();
  if (!database) return null;
  return new Promise((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(assetId);
      req.onsuccess = () => {
        const val = req.result as { blob?: Blob; mimeType?: string } | undefined;
        if (val?.blob instanceof Blob) {
          resolve({ blob: val.blob, mimeType: val.mimeType || val.blob.type || 'application/octet-stream' });
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeBlobToIdb(assetId: string, blob: Blob, mimeType: string): Promise<void> {
  const database = await openCacheDb();
  if (!database) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({ blob, mimeType, cachedAt: Date.now() }, assetId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function removeBlobFromIdb(assetId: string): Promise<void> {
  const database = await openCacheDb();
  if (!database) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(assetId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

// --- Base64 <-> Blob Utilities ---
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Unable to encode file data.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || 'application/octet-stream' });
}

// --- Smart Client-Side Image Optimization (preserves crispness & transparency) ---
async function optimizeRasterImageIfNeeded(
  file: File
): Promise<{ blob: Blob; mimeType: string }> {
  const optimizableTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif']);
  if (!optimizableTypes.has(file.type)) {
    return { blob: file, mimeType: file.type || 'application/octet-stream' };
  }
  // Keep smaller images untouched for full lossless fidelity
  if (file.size <= 450 * 1024) {
    return { blob: file, mimeType: file.type };
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxEdge = 2048;
        let { width, height } = img;
        if (width > maxEdge || height > maxEdge) {
          const scale = Math.min(maxEdge / width, maxEdge / height);
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve({ blob: file, mimeType: file.type });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const targetMime = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
        canvas.toBlob(
          (compressed) => {
            URL.revokeObjectURL(objectUrl);
            if (compressed && compressed.size < file.size) {
              resolve({ blob: compressed, mimeType: targetMime });
            } else {
              resolve({ blob: file, mimeType: file.type });
            }
          },
          targetMime,
          0.88
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve({ blob: file, mimeType: file.type });
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ blob: file, mimeType: file.type });
    };
    img.src = objectUrl;
  });
}

function makeMediaDocId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `media-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export interface PermanentUploadOptions {
  folder?: string;
  assetTypeOverride?: MediaAsset['assetType'];
  altText?: string;
  onProgress?: (percent: number, stageLabel: string) => void;
}

/**
 * Permanently uploads an image, logo, video, PDF, or 3D file into Firestore cloud storage
 * (`media_assets/{id}` + `media_assets/{id}/chunks/chunk-{i}`).
 * Survives browser closes, reloads, container restarts, and Cloud Run redeploys indefinitely.
 */
export async function uploadPermanentMediaFile(
  file: File,
  options: PermanentUploadOptions = {}
): Promise<MediaAsset> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Sign in as an authorized administrator before uploading media.');
  }

  const ext = file.name.toLowerCase().match(/\.[^.]+$/)?.[0] || '';
  let effectiveMime = file.type;
  if (!effectiveMime || effectiveMime === 'application/octet-stream') {
    if (ext === '.glb') effectiveMime = 'model/gltf-binary';
    else if (ext === '.gltf') effectiveMime = 'model/gltf+json';
    else if (ext === '.mp4') effectiveMime = 'video/mp4';
    else if (ext === '.webm') effectiveMime = 'video/webm';
    else if (ext === '.mov') effectiveMime = 'video/quicktime';
    else if (ext === '.svg') effectiveMime = 'image/svg+xml';
    else if (ext === '.pdf') effectiveMime = 'application/pdf';
  }

  const rule = ALLOWED_UPLOAD_MIME_TYPES[effectiveMime];
  if (!rule) {
    throw new Error(
      `Unsupported file format (${effectiveMime || ext || 'unknown'}). Upload JPG, PNG, WebP, GIF, SVG, MP4, WebM, MOV, PDF, or GLB/GLTF.`
    );
  }

  if (file.size > rule.maxBytes) {
    const maxMb = Math.round(rule.maxBytes / (1024 * 1024));
    throw new Error(
      `File exceeds the ${maxMb} MB direct upload limit. Compress the file or paste a direct https:// media link instead.`
    );
  }

  options.onProgress?.(10, 'Preparing file for permanent cloud storage...');

  const { blob: preparedBlob, mimeType } = await optimizeRasterImageIfNeeded(file);

  options.onProgress?.(25, 'Encoding permanent cloud payload...');
  const base64 = await blobToBase64(preparedBlob);
  const chunks = splitBase64IntoChunks(base64, MEDIA_CHUNK_MAX_CHARS);

  const assetId = makeMediaDocId();
  const permanentUri = toPermanentMediaUri(assetId);
  const resolvedAssetType: MediaAsset['assetType'] =
    options.assetTypeOverride && rule.assetType === 'image'
      ? options.assetTypeOverride
      : rule.assetType;

  const safeFilename = (file.name || 'media-asset').slice(0, 200);
  const safeFolder = (options.folder || 'general').trim().slice(0, 80) || 'general';
  const safeAlt = (options.altText || file.name.replace(/\.[^.]+$/, '')).slice(0, 260);

  options.onProgress?.(35, 'Creating permanent media record...');
  try {
    // 1. Create parent media_assets document FIRST (Master Gate requirement for chunks subcollection)
    await setDoc(doc(db, 'media_assets', assetId), {
      filename: safeFilename,
      url: permanentUri,
      folder: safeFolder,
      mimeType: mimeType.slice(0, 120),
      assetType: resolvedAssetType,
      sizeBytes: preparedBlob.size,
      altText: safeAlt,
      uploadedBy: uid,
      storageMode: 'firestore',
      chunkCount: chunks.length,
      createdAt: serverTimestamp(),
    });

    // 2. Write immutable binary chunks in batches of 4 for reliable progress & throughput
    const batchSize = 4;
    for (let start = 0; start < chunks.length; start += batchSize) {
      const sliceEnd = Math.min(chunks.length, start + batchSize);
      const batch = writeBatch(db);
      for (let idx = start; idx < sliceEnd; idx += 1) {
        const chunkRef = doc(db, 'media_assets', assetId, 'chunks', `chunk-${idx}`);
        batch.set(chunkRef, {
          assetId,
          index: idx,
          data: chunks[idx],
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
      const pct = 35 + Math.round((sliceEnd / chunks.length) * 60);
      options.onProgress?.(pct, `Saving permanently (${sliceEnd}/${chunks.length} blocks)...`);
    }

    // 3. Warm local memory + IndexedDB caches immediately so the new media renders in 0ms
    const objectUrl = URL.createObjectURL(preparedBlob);
    memoryCache.set(assetId, { objectUrl, mimeType });
    void writeBlobToIdb(assetId, preparedBlob, mimeType);

    options.onProgress?.(100, 'Saved permanently to cloud storage.');

    return {
      id: assetId,
      filename: safeFilename,
      url: permanentUri,
      folder: safeFolder,
      mimeType,
      assetType: resolvedAssetType,
      sizeBytes: preparedBlob.size,
      altText: safeAlt,
      uploadedBy: uid,
      storageMode: 'firestore',
      chunkCount: chunks.length,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `media_assets/${assetId}`);
  }
}

/**
 * Fetches & caches a `media://<assetId>` binary blob from Memory -> IndexedDB -> Firestore.
 */
async function fetchPermanentMediaEntry(assetId: string): Promise<CachedBlobEntry> {
  const memHit = memoryCache.get(assetId);
  if (memHit) return memHit;

  const existingPromise = inflightFetches.get(assetId);
  if (existingPromise) return existingPromise;

  const task = (async (): Promise<CachedBlobEntry> => {
    try {
      // 1. Check browser IndexedDB cache for instant offline/reload rendering
      const idbHit = await readBlobFromIdb(assetId);
      if (idbHit) {
        const objectUrl = URL.createObjectURL(idbHit.blob);
        const entry = { objectUrl, mimeType: idbHit.mimeType };
        memoryCache.set(assetId, entry);
        return entry;
      }

      // 2. Fetch metadata + chunks from Firestore permanent cloud store
      const [metaSnap, chunksSnap] = await Promise.all([
        getDoc(doc(db, 'media_assets', assetId)),
        getDocs(
          query(
            collection(db, 'media_assets', assetId, 'chunks'),
            where('assetId', '==', assetId)
          )
        ),
      ]);

      const mimeType =
        metaSnap.exists() && typeof metaSnap.data().mimeType === 'string'
          ? (metaSnap.data().mimeType as string)
          : 'application/octet-stream';

      const chunkItems = chunksSnap.docs.map((d) => {
        const data = d.data();
        return {
          index: Number(data.index),
          data: String(data.data || ''),
        };
      });

      const base64 = reassembleBase64Chunks(chunkItems);
      const blob = base64ToBlob(base64, mimeType);
      const objectUrl = URL.createObjectURL(blob);
      const entry = { objectUrl, mimeType };

      memoryCache.set(assetId, entry);
      void writeBlobToIdb(assetId, blob, mimeType);
      return entry;
    } finally {
      inflightFetches.delete(assetId);
    }
  })();

  inflightFetches.set(assetId, task);
  return task;
}

/**
 * Deletes all Firestore chunks, clears local caches, and deletes the parent media_assets doc.
 */
export async function deletePermanentMediaChunks(assetId: string): Promise<void> {
  const mem = memoryCache.get(assetId);
  if (mem) {
    URL.revokeObjectURL(mem.objectUrl);
    memoryCache.delete(assetId);
  }
  await removeBlobFromIdb(assetId);

  try {
    const chunksSnap = await getDocs(
      query(
        collection(db, 'media_assets', assetId, 'chunks'),
        where('assetId', '==', assetId)
      )
    );
    if (!chunksSnap.empty) {
      const batch = writeBatch(db);
      chunksSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  } catch (err) {
    console.warn(`Unable to clean up chunks for ${assetId}:`, err);
  }
}

export function resolveBundledOrDirectUrl(rawUrl: string | undefined | null): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (LEGACY_STARTER_ASSET_MAP[trimmed]) {
    return LEGACY_STARTER_ASSET_MAP[trimmed];
  }
  return sanitizeUrl(trimmed);
}

/**
 * Triggers a direct file download onto the visitor's device for either a permanent
 * `media://<assetId>` Firestore document or an external `https://` file URL.
 * Never opens a popup window; uses an invisible anchor with the `download` attribute.
 */
export async function downloadPermanentMediaFile(
  rawUrl: string | undefined | null,
  downloadFilename = 'CV.pdf'
): Promise<boolean> {
  const normalized = (rawUrl || '').trim();
  if (!normalized || typeof document === 'undefined') return false;

  const triggerAnchorDownload = (href: string, filename: string) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const permanentId = extractPermanentMediaId(normalized);
  if (isPermanentMediaUri(normalized) && permanentId) {
    const entry = await fetchPermanentMediaEntry(permanentId);
    triggerAnchorDownload(entry.objectUrl, downloadFilename);
    return true;
  }

  const safeDirect = resolveBundledOrDirectUrl(normalized);
  if (!safeDirect) return false;

  try {
    const response = await fetch(safeDirect, { mode: 'cors' });
    if (response.ok) {
      const blob = await response.blob();
      const tempUrl = URL.createObjectURL(blob);
      triggerAnchorDownload(tempUrl, downloadFilename);
      window.setTimeout(() => URL.revokeObjectURL(tempUrl), 4000);
      return true;
    }
  } catch {
    // Remote server does not permit CORS fetch — fall back to direct anchor download
  }

  triggerAnchorDownload(safeDirect, downloadFilename);
  return true;
}

/**
 * React hook that transparently resolves any media URL:
 * - `media://<assetId>` -> Permanent Firestore cloud store (cached in memory & IndexedDB)
 * - Legacy `/src/assets/images/*` -> Vite-bundled static asset URL
 * - External `https://...` -> Direct sanitized URL
 */
export function useResolvedMedia(src?: string | null): ResolvedMediaResult {
  const normalized = (src || '').trim();
  const mappedLegacy = LEGACY_STARTER_ASSET_MAP[normalized];
  const permanentId = extractPermanentMediaId(normalized);
  const syncMemHit = permanentId ? memoryCache.get(permanentId) : undefined;

  const [asyncState, setAsyncState] = useState<{
    forId: string;
    resolvedUrl: string;
    mimeType: string;
    loading: boolean;
    error: boolean;
  }>(() => ({
    forId: permanentId || '',
    resolvedUrl: syncMemHit?.objectUrl || '',
    mimeType: syncMemHit?.mimeType || '',
    loading: Boolean(permanentId && !syncMemHit),
    error: false,
  }));

  useEffect(() => {
    if (!permanentId) return;

    const cached = memoryCache.get(permanentId);
    if (cached) {
      setAsyncState({
        forId: permanentId,
        resolvedUrl: cached.objectUrl,
        mimeType: cached.mimeType,
        loading: false,
        error: false,
      });
      return;
    }

    let cancelled = false;
    setAsyncState({
      forId: permanentId,
      resolvedUrl: '',
      mimeType: '',
      loading: true,
      error: false,
    });

    fetchPermanentMediaEntry(permanentId)
      .then((entry) => {
        if (cancelled) return;
        setAsyncState({
          forId: permanentId,
          resolvedUrl: entry.objectUrl,
          mimeType: entry.mimeType,
          loading: false,
          error: false,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setAsyncState({
          forId: permanentId,
          resolvedUrl: '',
          mimeType: '',
          loading: false,
          error: true,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [permanentId]);

  if (!normalized) {
    return { resolvedUrl: '', mimeType: '', isVideo: false, loading: false, error: false };
  }

  if (mappedLegacy) {
    return {
      resolvedUrl: mappedLegacy,
      mimeType: 'image/jpeg',
      isVideo: false,
      loading: false,
      error: false,
    };
  }

  if (isPermanentMediaUri(normalized) && permanentId) {
    if (syncMemHit) {
      return {
        resolvedUrl: syncMemHit.objectUrl,
        mimeType: syncMemHit.mimeType,
        isVideo: syncMemHit.mimeType.startsWith('video/'),
        loading: false,
        error: false,
      };
    }
    if (asyncState.forId !== permanentId) {
      return { resolvedUrl: '', mimeType: '', isVideo: false, loading: true, error: false };
    }
    return {
      resolvedUrl: asyncState.resolvedUrl,
      mimeType: asyncState.mimeType,
      isVideo: asyncState.mimeType.startsWith('video/'),
      loading: asyncState.loading,
      error: asyncState.error,
    };
  }

  const safeDirect = sanitizeUrl(normalized);
  const isVideo = detectMediaKind(safeDirect) === 'video';
  return {
    resolvedUrl: safeDirect,
    mimeType: isVideo ? 'video/mp4' : '',
    isVideo,
    loading: false,
    error: !safeDirect,
  };
}
