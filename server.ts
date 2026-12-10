import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { z } from 'zod';
import { createServer as createViteServer, type ViteDevServer } from 'vite';

const PORT = 3000;
const ROOT_DIR = process.cwd();
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// --- Permanent Cloud Media Proxy Config (Firestore REST API backed) ---
interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

let firebaseMediaConfig: FirebaseAppletConfig = {};
try {
  const cfgPath = path.resolve(ROOT_DIR, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    firebaseMediaConfig = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as FirebaseAppletConfig;
  }
} catch {
  firebaseMediaConfig = {};
}

const SAFE_SERVE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/svg+xml',
  'image/x-icon',
  'image/vnd.microsoft.icon',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
  'application/pdf',
  'model/gltf-binary',
  'model/gltf+json',
]);

interface CachedPermanentBinary {
  buffer: Buffer;
  mimeType: string;
  cachedAt: number;
}

const permanentMediaCache = new Map<string, CachedPermanentBinary>();
const PERMANENT_CACHE_MAX_ITEMS = 24;

function cachePermanentMedia(assetId: string, entry: CachedPermanentBinary): void {
  if (permanentMediaCache.size >= PERMANENT_CACHE_MAX_ITEMS) {
    const oldestKey = permanentMediaCache.keys().next().value;
    if (oldestKey) permanentMediaCache.delete(oldestKey);
  }
  permanentMediaCache.set(assetId, entry);
}

async function fetchPermanentMediaFromFirestore(
  assetId: string
): Promise<CachedPermanentBinary | null> {
  const cached = permanentMediaCache.get(assetId);
  if (cached) return cached;

  const projectId = firebaseMediaConfig.projectId;
  const dbId = firebaseMediaConfig.firestoreDatabaseId || '(default)';
  if (!projectId) return null;

  const baseDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(dbId)}/documents/media_assets/${encodeURIComponent(assetId)}`;
  const metaRes = await fetch(baseDocUrl);
  if (!metaRes.ok) return null;

  const metaJson = (await metaRes.json()) as {
    fields?: {
      mimeType?: { stringValue?: string };
      chunkCount?: { integerValue?: string; doubleValue?: number };
    };
  };

  const rawMime = metaJson.fields?.mimeType?.stringValue || 'application/octet-stream';
  const chunkCountRaw =
    metaJson.fields?.chunkCount?.integerValue !== undefined
      ? Number(metaJson.fields.chunkCount.integerValue)
      : Number(metaJson.fields?.chunkCount?.doubleValue || 0);

  if (!Number.isInteger(chunkCountRaw) || chunkCountRaw <= 0 || chunkCountRaw > 40) {
    return null;
  }

  const chunkParts: string[] = new Array(chunkCountRaw);
  for (let i = 0; i < chunkCountRaw; i += 1) {
    const chunkRes = await fetch(`${baseDocUrl}/chunks/chunk-${i}`);
    if (!chunkRes.ok) return null;
    const chunkJson = (await chunkRes.json()) as {
      fields?: { data?: { stringValue?: string } };
    };
    const dataStr = chunkJson.fields?.data?.stringValue;
    if (!dataStr) return null;
    chunkParts[i] = dataStr;
  }

  const buffer = Buffer.from(chunkParts.join(''), 'base64');
  const entry: CachedPermanentBinary = {
    buffer,
    mimeType: SAFE_SERVE_MIMES.has(rawMime) ? rawMime : 'application/octet-stream',
    cachedAt: Date.now(),
  };
  cachePermanentMedia(assetId, entry);
  return entry;
}

// --- In-memory sliding-window rate limiter for public enquiry pre-checks ---
const rateLimitMap = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_MAX_REQUESTS = 5;

function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const history = (rateLimitMap.get(clientKey) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (history.length >= RATE_MAX_REQUESTS) {
    const oldest = history[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000));
    rateLimitMap.set(clientKey, history);
    return { allowed: false, retryAfterSec };
  }
  history.push(now);
  rateLimitMap.set(clientKey, history);
  return { allowed: true, retryAfterSec: 0 };
}

// --- Allowed upload MIME types and extensions ---
const ALLOWED_UPLOAD_TYPES: Record<string, { ext: string; assetType: 'image' | 'video' | 'logo' | 'document' | 'model3d' }> = {
  'image/jpeg': { ext: '.jpg', assetType: 'image' },
  'image/jpg': { ext: '.jpg', assetType: 'image' },
  'image/png': { ext: '.png', assetType: 'image' },
  'image/webp': { ext: '.webp', assetType: 'image' },
  'image/avif': { ext: '.avif', assetType: 'image' },
  'image/gif': { ext: '.gif', assetType: 'image' },
  'image/svg+xml': { ext: '.svg', assetType: 'logo' },
  'image/x-icon': { ext: '.ico', assetType: 'logo' },
  'image/vnd.microsoft.icon': { ext: '.ico', assetType: 'logo' },
  'video/mp4': { ext: '.mp4', assetType: 'video' },
  'video/webm': { ext: '.webm', assetType: 'video' },
  'application/pdf': { ext: '.pdf', assetType: 'document' },
  'model/gltf-binary': { ext: '.glb', assetType: 'model3d' },
  'model/gltf+json': { ext: '.gltf', assetType: 'model3d' },
  'application/octet-stream': { ext: '.glb', assetType: 'model3d' },
};

const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const typeInfo = ALLOWED_UPLOAD_TYPES[file.mimetype];
    const origExt = path.extname(file.originalname).toLowerCase();
    const safeExt =
      file.mimetype === 'application/octet-stream'
        ? origExt === '.glb' || origExt === '.gltf'
          ? origExt
          : '.bin'
        : typeInfo?.ext || '.bin';
    const randomId = crypto.randomBytes(12).toString('hex');
    cb(null, `${Date.now()}-${randomId}${safeExt}`);
  },
});

const upload = multer({
  storage: uploadStorage,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15MB strict ceiling
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.mimetype === 'application/octet-stream' && ext !== '.glb' && ext !== '.gltf') {
      cb(new Error('Unsupported binary file type. Only .glb/.gltf 3D models are accepted.'));
      return;
    }
    if (!ALLOWED_UPLOAD_TYPES[file.mimetype]) {
      cb(new Error(`Unsupported file type: ${file.mimetype}`));
      return;
    }
    cb(null, true);
  },
});

// --- Dynamic sitemap/robots runtime cache updated by CMS ---
let seoRuntimeState = {
  baseUrl: process.env.APP_URL || 'http://localhost:3000',
  robotsTxt: `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${(process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '')}/sitemap.xml`,
  brandSlugs: ['aether-systems', 'veridian-infrastructure', 'solstice-advisory'],
  extraPaths: [] as string[],
};

const enquiryValidationSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
  email: z.string().trim().email('Please provide a valid email address.').max(200),
  organization: z.string().trim().max(160).optional().default(''),
  category: z.enum(['general', 'partnership', 'investment', 'brand', 'media']),
  brandSlug: z.string().trim().max(120).optional().default(''),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters.').max(200),
  message: z.string().trim().min(10, 'Message must be at least 10 characters.').max(4000),
  honeypot: z.string().optional().default(''),
});

function getUploadsFootprint(): { fileCount: number; totalBytes: number } {
  try {
    const entries = fs.readdirSync(UPLOADS_DIR);
    let totalBytes = 0;
    let fileCount = 0;
    for (const entry of entries) {
      const resolved = path.resolve(UPLOADS_DIR, entry);
      if (!resolved.startsWith(UPLOADS_DIR + path.sep)) continue;
      const stat = fs.statSync(resolved);
      if (stat.isFile()) {
        fileCount += 1;
        totalBytes += stat.size;
      }
    }
    return { fileCount, totalBytes };
  } catch {
    return { fileCount: 0, totalBytes: 0 };
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Permanent cloud media endpoint backed by Firestore chunks (survives all restarts & deployments)
  app.get('/api/media/:assetId', async (req, res) => {
    const assetId = String(req.params.assetId || '');
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(assetId)) {
      res.status(400).json({ error: 'Invalid media asset ID' });
      return;
    }
    try {
      const entry = await fetchPermanentMediaFromFirestore(assetId);
      if (!entry) {
        res.status(404).json({ error: 'Permanent media asset not found' });
        return;
      }

      res.setHeader('Content-Type', entry.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('Accept-Ranges', 'bytes');
      if (entry.mimeType === 'image/svg+xml') {
        res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'");
      }

      const rangeHeader = req.headers.range;
      const total = entry.buffer.length;
      if (rangeHeader && rangeHeader.startsWith('bytes=')) {
        const [startStr, endStr] = rangeHeader.replace(/^bytes=/, '').split('-');
        const start = Math.max(0, parseInt(startStr || '0', 10) || 0);
        const end = Math.min(total - 1, endStr ? parseInt(endStr, 10) : total - 1);
        if (start > end || start >= total) {
          res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
          return;
        }
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
        res.setHeader('Content-Length', String(end - start + 1));
        res.send(entry.buffer.subarray(start, end + 1));
        return;
      }

      res.setHeader('Content-Length', String(total));
      res.send(entry.buffer);
    } catch {
      res.status(502).json({ error: 'Unable to retrieve permanent media asset' });
    }
  });

  // Serve verified uploads safely with strict path confinement and no-sniff headers
  app.get('/uploads/:filename', (req, res) => {
    const requested = path.basename(req.params.filename || '');
    if (!/^[a-zA-Z0-9._\-]+$/.test(requested)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    const resolvedPath = path.resolve(UPLOADS_DIR, requested);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolvedPath);
  });

  // Real system health endpoint (for Admin System Settings)
  app.get('/api/health', (_req, res) => {
    const storage = getUploadsFootprint();
    res.json({
      status: 'operational',
      uptimeSeconds: Math.floor(process.uptime()),
      nodeVersion: process.version,
      uploads: storage,
      timestamp: new Date().toISOString(),
    });
  });

  // Server-side enquiry spam check, rate limit & Zod validation
  app.post('/api/enquiries/validate', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const parsed = enquiryValidationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message || 'Invalid enquiry input.',
      });
      return;
    }
    if (parsed.data.honeypot && parsed.data.honeypot.trim().length > 0) {
      res.status(400).json({ ok: false, error: 'Spam filter triggered.' });
      return;
    }
    const limit = checkRateLimit(clientIp);
    if (!limit.allowed) {
      res.status(429).json({
        ok: false,
        error: `Too many enquiries submitted recently. Please retry in ${limit.retryAfterSec}s.`,
      });
      return;
    }
    const { honeypot: _h, ...cleanData } = parsed.data;
    res.json({ ok: true, data: cleanData });
  });

  // List uploaded files currently stored in local uploads directory (for Admin Media Library sync)
  app.get('/api/uploads', (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ') || authHeader.length < 32) {
      res.status(401).json({ ok: false, error: 'Unauthorized: Admin sign-in required.' });
      return;
    }
    try {
      const extToMime: Record<string, { mimeType: string; assetType: 'image' | 'video' | 'logo' | 'document' | 'model3d' }> = {
        '.jpg': { mimeType: 'image/jpeg', assetType: 'image' },
        '.jpeg': { mimeType: 'image/jpeg', assetType: 'image' },
        '.png': { mimeType: 'image/png', assetType: 'image' },
        '.webp': { mimeType: 'image/webp', assetType: 'image' },
        '.avif': { mimeType: 'image/avif', assetType: 'image' },
        '.gif': { mimeType: 'image/gif', assetType: 'image' },
        '.svg': { mimeType: 'image/svg+xml', assetType: 'logo' },
        '.ico': { mimeType: 'image/x-icon', assetType: 'logo' },
        '.mp4': { mimeType: 'video/mp4', assetType: 'video' },
        '.webm': { mimeType: 'video/webm', assetType: 'video' },
        '.pdf': { mimeType: 'application/pdf', assetType: 'document' },
        '.glb': { mimeType: 'model/gltf-binary', assetType: 'model3d' },
        '.gltf': { mimeType: 'model/gltf+json', assetType: 'model3d' },
      };
      const entries = fs.readdirSync(UPLOADS_DIR);
      const files = entries
        .map((entry) => {
          const safeName = path.basename(entry);
          const resolved = path.resolve(UPLOADS_DIR, safeName);
          if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return null;
          const stat = fs.statSync(resolved);
          if (!stat.isFile()) return null;
          const ext = path.extname(safeName).toLowerCase();
          const meta = extToMime[ext] || { mimeType: 'application/octet-stream', assetType: 'document' as const };
          return {
            filename: safeName,
            storedName: safeName,
            url: `/uploads/${safeName}`,
            mimeType: meta.mimeType,
            assetType: meta.assetType,
            sizeBytes: stat.size,
            createdAt: stat.mtime.toISOString(),
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      res.json({ ok: true, files });
    } catch {
      res.status(500).json({ ok: false, error: 'Unable to list uploaded files.' });
    }
  });

  // Authenticated multipart file upload for Admin Media Library
  // Note: Requires a Firebase ID token header present; metadata persistence is enforced by Firestore rules.
  app.post('/api/uploads', (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ') || authHeader.length < 32) {
      res.status(401).json({ ok: false, error: 'Unauthorized: Admin sign-in required for uploads.' });
      return;
    }
    upload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ ok: false, error: err.message || 'Upload validation failed.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ ok: false, error: 'No file attached.' });
        return;
      }
      const typeMeta = ALLOWED_UPLOAD_TYPES[req.file.mimetype] || { ext: '.bin', assetType: 'document' as const };
      const filePayload = {
        filename: req.file.originalname.slice(0, 200),
        storedName: req.file.filename,
        url: `/uploads/${req.file.filename}`,
        mimeType: req.file.mimetype,
        assetType: typeMeta.assetType,
        sizeBytes: req.file.size,
      };
      res.status(201).json({
        ok: true,
        file: filePayload,
        ...filePayload,
      });
    });
  });

  // Delete an uploaded file from local uploads storage when removed from Admin Media Library
  app.delete('/api/uploads/:filename', (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ') || authHeader.length < 32) {
      res.status(401).json({ ok: false, error: 'Unauthorized: Admin sign-in required.' });
      return;
    }
    const requested = path.basename(req.params.filename || '');
    if (!/^[a-zA-Z0-9._\-]+$/.test(requested)) {
      res.status(400).json({ ok: false, error: 'Invalid filename.' });
      return;
    }
    const resolvedPath = path.resolve(UPLOADS_DIR, requested);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ ok: false, error: 'Invalid path.' });
      return;
    }
    try {
      if (fs.existsSync(resolvedPath)) {
        fs.unlinkSync(resolvedPath);
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ ok: false, error: 'Could not delete uploaded file from disk.' });
    }
  });

  // Sync dynamic SEO sitemap/robots state from Admin CMS
  app.post('/api/seo/sync', (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ') || authHeader.length < 32) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const schema = z.object({
      robotsTxt: z.string().max(2000).optional(),
      brandSlugs: z.array(z.string().regex(/^[a-z0-9-]+$/).max(120)).max(100).optional(),
      extraPaths: z.array(z.string().startsWith('/').max(160)).max(100).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid SEO sync payload' });
      return;
    }
    if (parsed.data.robotsTxt !== undefined) seoRuntimeState.robotsTxt = parsed.data.robotsTxt;
    if (parsed.data.brandSlugs !== undefined) seoRuntimeState.brandSlugs = parsed.data.brandSlugs;
    if (parsed.data.extraPaths !== undefined) seoRuntimeState.extraPaths = parsed.data.extraPaths;
    res.json({ ok: true });
  });

  // Dynamic robots.txt
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(seoRuntimeState.robotsTxt);
  });

  // Dynamic sitemap.xml
  app.get('/sitemap.xml', (req, res) => {
    const origin = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const staticPaths = [
      '/',
      '/home',
      '/brands',
      '/projects',
      '/Md.Rahat.Iqbal',
      '/contact',
    ];
    const brandPaths = seoRuntimeState.brandSlugs.map((slug) => `/ventures/brands/${slug}`);
    const allPaths = Array.from(new Set([...staticPaths, ...brandPaths, ...seoRuntimeState.extraPaths]));
    const now = new Date().toISOString().split('T')[0];
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...allPaths.map(
        (p) =>
          `  <url>\n    <loc>${origin}${p}</loc>\n    <lastmod>${now}</lastmod>\n    <changefreq>${p === '/' ? 'weekly' : 'monthly'}</changefreq>\n  </url>`
      ),
      '</urlset>',
    ].join('\n');
    res.type('application/xml').send(xml);
  });

  // Serve crisp inline RHT Ventures SVG favicon so browsers never log 404 on /favicon.ico
  const RHT_FAVICON_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#07080a"/><rect x="4" y="4" width="56" height="56" rx="11" fill="none" stroke="#c8a97e" stroke-opacity="0.45" stroke-width="2"/><text x="32" y="41" text-anchor="middle" font-family="system-ui,sans-serif" font-size="24" font-weight="700" letter-spacing="1.5" fill="#c8a97e">RHT</text></svg>';

  app.get('/favicon.ico', (_req, res) => {
    res
      .status(200)
      .setHeader('Content-Type', 'image/svg+xml; charset=utf-8')
      .setHeader('Cache-Control', 'public, max-age=86400')
      .send(RHT_FAVICON_SVG);
  });

  // Redirect common space-encoded or differently cased founder biography URLs cleanly
  app.get(/^\/md\.rahat(?:%20|\s+)iqbal\/?$/i, (req, res) => {
    const queryIdx = req.originalUrl.indexOf('?');
    const search = queryIdx >= 0 ? req.originalUrl.slice(queryIdx) : '';
    res.redirect(302, `/Md.Rahat.Iqbal${search}`);
  });

  // Ensure unknown /api/* routes return JSON 404 instead of falling through to SPA HTML
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ ok: false, error: 'API endpoint not found.' });
  });

  const DARK_RECOVERY_HTML = (heading: string, autoRetryMs?: number) => `<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>RHT Ventures Ltd.</title>
    <style>
      html, body { margin: 0; min-height: 100vh; background: #07080a; color: #f4f5f7; font-family: system-ui, -apple-system, sans-serif; display: grid; place-items: center; }
      .card { text-align: center; padding: 28px 24px; max-width: 420px; border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; background: #0d0f14; }
      .eyebrow { color: #c8a97e; font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; margin: 0 0 10px; }
      h1 { font-weight: 500; font-size: 20px; margin: 0 0 12px; }
      p { color: #98a0ae; font-size: 13px; line-height: 1.5; margin: 0 0 18px; }
      button { padding: 10px 20px; border-radius: 8px; border: 0; background: #c8a97e; color: #07080a; font-weight: 600; font-size: 13px; cursor: pointer; }
    </style>
  </head>
  <body>
    <div class="card">
      <p class="eyebrow">RHT Ventures Ltd.</p>
      <h1>${heading}</h1>
      <p>Preparing the application environment. If the page does not refresh automatically, click below.</p>
      <button type="button" onclick="location.reload()">Reload Application</button>
    </div>
    ${autoRetryMs ? `<script>setTimeout(function(){location.reload();},${autoRetryMs});</script>` : ''}
  </body>
</html>`;

  // Mount Vite middleware in development or static dist in production.
  // Start listening immediately so readiness probes succeed without waiting on Vite cold boot.
  if (process.env.NODE_ENV !== 'production') {
    let viteServer: ViteDevServer | null = null;
    let viteInitPromise: Promise<ViteDevServer | null> | null = null;

    const ensureViteServer = (): Promise<ViteDevServer | null> => {
      if (viteServer) return Promise.resolve(viteServer);
      if (viteInitPromise) return viteInitPromise;

      viteInitPromise = createViteServer({
        server: { middlewareMode: true, allowedHosts: true, cors: true },
        appType: 'spa',
      })
        .then((vite) => {
          viteServer = vite;
          return vite;
        })
        .catch((err: unknown) => {
          console.error('Vite middleware initialization failed (will retry on next request):', err);
          // Clear promise so subsequent requests automatically retry instead of staying wedged
          viteInitPromise = null;
          return null;
        });

      return viteInitPromise;
    };

    // Kick off Vite startup immediately in the background
    void ensureViteServer();

    app.use(async (req, res, next) => {
      const vite = await ensureViteServer();
      if (!vite) {
        res
          .status(503)
          .setHeader('Content-Type', 'text/html; charset=utf-8')
          .setHeader('Cache-Control', 'no-store')
          .send(DARK_RECOVERY_HTML('Starting application server…', 2000));
        return;
      }

      // Prevent stale HTML caching on navigation requests so browsers never reference outdated Vite dep hashes
      const isHtmlNav =
        req.method === 'GET' &&
        !req.path.startsWith('/src/') &&
        !req.path.startsWith('/@') &&
        !req.path.startsWith('/node_modules/') &&
        !req.path.startsWith('/assets/') &&
        !req.path.startsWith('/uploads/') &&
        (req.headers.accept || '').includes('text/html');

      if (isHtmlNav) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      }

      // Explicit SPA fallback for dotted client route `/Md.Rahat.Iqbal`
      // (Vite's default history fallback skips URLs containing dots).
      if (req.method === 'GET' && /^\/md\.rahat\.iqbal\/?$/i.test(req.path)) {
        try {
          const rawHtml = fs.readFileSync(path.resolve(ROOT_DIR, 'index.html'), 'utf8');
          const html = await vite.transformIndexHtml(req.originalUrl, rawHtml);
          res
            .status(200)
            .setHeader('Content-Type', 'text/html; charset=utf-8')
            .setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
            .send(html);
          return;
        } catch (err) {
          next(err);
          return;
        }
      }

      vite.middlewares(req, res, next);
    });
  } else {
    const distPath = path.resolve(ROOT_DIR, 'dist');
    const distIndex = path.resolve(distPath, 'index.html');
    app.use(
      express.static(distPath, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      if (!fs.existsSync(distIndex)) {
        res
          .status(503)
          .setHeader('Content-Type', 'text/html; charset=utf-8')
          .setHeader('Cache-Control', 'no-store')
          .send(DARK_RECOVERY_HTML('Application build not ready', 3000));
        return;
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(distIndex);
    });
  }

  // Global Express error handler — never expose default white plain-text error pages
  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error('Express request error:', err);
      if (res.headersSent) return;
      if (req.path.startsWith('/api/')) {
        res.status(500).json({ ok: false, error: 'Internal server error.' });
        return;
      }
      res
        .status(500)
        .setHeader('Content-Type', 'text/html; charset=utf-8')
        .setHeader('Cache-Control', 'no-store')
        .send(DARK_RECOVERY_HTML('Reconnecting to application…', 2500));
    }
  );

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RHT Ventures ecosystem server running on http://localhost:${PORT}`);
  });
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled server promise rejection:', reason);
});

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
