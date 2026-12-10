import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInAdminWithGoogle,
  signOutAdmin,
} from '../lib/firebase';
import {
  STARTER_ACHIEVEMENTS,
  STARTER_BRAND_METRICS,
  STARTER_BRANDS,
  STARTER_CORPORATE_PROFILE,
  STARTER_EXPERIENCES,
  STARTER_FOUNDER_PROFILE,
  STARTER_MEDIA_ASSETS,
  STARTER_NAVIGATION,
  STARTER_PAGES,
  STARTER_PROJECTS,
  STARTER_SITE_SETTINGS,
  STARTER_TESTIMONIALS,
} from '../data/starterData';
import {
  buildFilledCartstacksBrand,
  CARTSTACKS_BRAND_PROFILE,
} from '../data/cartstacksBrandProfile';
import type {
  AchievementItem,
  ActivityLog,
  BrandEntity,
  BrandMetric,
  CmsPage,
  ContentRevision,
  EnquiryItem,
  ExperienceItem,
  MediaAsset,
  NavigationItem,
  ProfileDoc,
  ProjectItem,
  SiteSettings,
  StaffRole,
  TestimonialItem,
  UserAccount,
} from '../types/cms';
import { slugify } from '../utils/ecosystem';
import { clampProgress, sanitizeMilestones } from '../utils/projectTracking';
import {
  classifyMediaStorage,
  extractPermanentMediaId,
  type SiteMediaSlot,
} from '../utils/mediaRegistry';
import { deletePermanentMediaChunks } from '../lib/permanentMedia';

const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = 'rahatiqbal420@gmail.com';

function tsToIso(val: unknown): string | undefined {
  if (!val) return undefined;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return undefined;
}

function cleanObject<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export interface EcosystemContextValue {
  // Auth & RBAC
  authUser: User | null;
  authReady: boolean;
  staffRole: StaffRole | null;
  isStaff: boolean;
  isSeededInFirestore: boolean;
  signInAdmin: () => Promise<void>;
  signOut: () => Promise<void>;

  // Public & CMS Data
  founderProfile: ProfileDoc;
  corporateProfile: ProfileDoc;
  experiences: ExperienceItem[];
  achievements: AchievementItem[];
  projects: ProjectItem[];
  brands: BrandEntity[];
  brandMetrics: BrandMetric[];
  pages: CmsPage[];
  navigationItems: NavigationItem[];
  mediaAssets: MediaAsset[];
  siteSettings: SiteSettings;
  testimonials: TestimonialItem[];

  // Admin-only collections
  enquiries: EnquiryItem[];
  users: UserAccount[];
  revisions: ContentRevision[];
  activityLogs: ActivityLog[];

  // Actions
  seedStarterData: () => Promise<void>;
  saveProfile: (profile: ProfileDoc, summary?: string) => Promise<void>;
  saveExperience: (item: Omit<ExperienceItem, 'id'> & { id?: string }) => Promise<void>;
  deleteExperience: (id: string) => Promise<void>;
  saveAchievement: (item: Omit<AchievementItem, 'id'> & { id?: string }) => Promise<void>;
  deleteAchievement: (id: string) => Promise<void>;
  saveProject: (item: Omit<ProjectItem, 'id'> & { id?: string }) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  saveBrand: (brand: Omit<BrandEntity, 'id'> & { id?: string }, isNew?: boolean) => Promise<string>;
  duplicateBrand: (brand: BrandEntity) => Promise<void>;
  archiveBrand: (brand: BrandEntity) => Promise<void>;
  restoreBrand: (brand: BrandEntity) => Promise<void>;
  deleteBrand: (brandId: string, brandName: string) => Promise<void>;
  saveBrandMetric: (metric: Omit<BrandMetric, 'id'> & { id?: string }) => Promise<void>;
  deleteBrandMetric: (brandId: string, metricId: string) => Promise<void>;
  savePage: (page: Omit<CmsPage, 'id'> & { id?: string }, isNew?: boolean) => Promise<void>;
  duplicatePage: (page: CmsPage) => Promise<void>;
  deletePage: (pageId: string, pageTitle: string) => Promise<void>;
  saveNavigationItem: (item: Omit<NavigationItem, 'id'> & { id?: string }) => Promise<void>;
  deleteNavigationItem: (id: string) => Promise<void>;
  saveMediaAsset: (asset: Omit<MediaAsset, 'id'> & { id?: string }) => Promise<void>;
  deleteMediaAsset: (id: string, assetUrl?: string) => Promise<void>;
  saveSiteMediaSlot: (slot: SiteMediaSlot, nextUrl: string) => Promise<void>;
  saveSiteSettings: (settings: SiteSettings) => Promise<void>;
  submitPublicEnquiry: (payload: {
    name: string;
    email: string;
    organization?: string;
    category: EnquiryItem['category'];
    brandSlug?: string;
    subject: string;
    message: string;
    honeypot?: string;
  }) => Promise<void>;
  updateEnquiryStatus: (id: string, status: EnquiryItem['status'], adminNotes: string) => Promise<void>;
  deleteEnquiry: (id: string) => Promise<void>;
  saveUserAccount: (user: Omit<UserAccount, 'id'> & { id?: string }, isNew?: boolean) => Promise<void>;
  deleteUserAccount: (uid: string) => Promise<void>;
  restoreRevision: (revision: ContentRevision) => Promise<void>;
}

const EcosystemContext = createContext<EcosystemContextValue | null>(null);

export const EcosystemProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [staffRole, setStaffRole] = useState<StaffRole | null>(null);

  const [remoteFounder, setRemoteFounder] = useState<ProfileDoc | null>(null);
  const [remoteCorporate, setRemoteCorporate] = useState<ProfileDoc | null>(null);
  const [remoteExperiences, setRemoteExperiences] = useState<ExperienceItem[]>([]);
  const [remoteAchievements, setRemoteAchievements] = useState<AchievementItem[]>([]);
  const [remoteProjects, setRemoteProjects] = useState<ProjectItem[]>([]);
  const [remoteBrands, setRemoteBrands] = useState<BrandEntity[]>([]);
  const [remoteMetricsMap, setRemoteMetricsMap] = useState<Record<string, BrandMetric[]>>({});
  const [remotePages, setRemotePages] = useState<CmsPage[]>([]);
  const [remoteNav, setRemoteNav] = useState<NavigationItem[]>([]);
  const [remoteMedia, setRemoteMedia] = useState<MediaAsset[]>([]);
  const [diskUploads, setDiskUploads] = useState<MediaAsset[]>([]);
  const [dismissedStarterMediaIds, setDismissedStarterMediaIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('rht_dismissed_starter_media');
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [remoteSettings, setRemoteSettings] = useState<SiteSettings | null>(null);

  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [revisions, setRevisions] = useState<ContentRevision[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);

  const isStaff = staffRole !== null;

  // Listen to Firebase Auth state and resolve RBAC role
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user || !user.emailVerified) {
        setStaffRole(null);
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data();
          if (data.status === 'active') {
            setStaffRole(data.role as StaffRole);
          } else {
            setStaffRole(null);
          }
        } else if (user.email === BOOTSTRAPPED_SUPER_ADMIN_EMAIL) {
          // Bootstrap initial Super Administrator profile cleanly
          await setDoc(userRef, {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || 'Rahat Iqbal (RHT)',
            role: 'super_admin',
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setStaffRole('super_admin');
        } else {
          setStaffRole(null);
        }
      } catch (err) {
        console.error('Role resolution error:', err);
        if (user.email === BOOTSTRAPPED_SUPER_ADMIN_EMAIL) {
          setStaffRole('super_admin');
        } else {
          setStaffRole(null);
        }
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  // Subscribe to public/CMS collections (filtered for public visitors, full for staff)
  useEffect(() => {
    if (!authReady) return;
    const unsubs: (() => void)[] = [];

    const profilesQuery = isStaff
      ? collection(db, 'profiles')
      : query(collection(db, 'profiles'), where('isVisible', '==', true));
    unsubs.push(
      onSnapshot(
        profilesQuery,
        (snap) => {
          let f: ProfileDoc | null = null;
          let c: ProfileDoc | null = null;
          snap.forEach((d) => {
            const raw = d.data();
            const parsed = { ...raw, id: d.id, updatedAt: tsToIso(raw.updatedAt) } as ProfileDoc;
            if (d.id === 'founder' || parsed.kind === 'founder') f = parsed;
            if (d.id === 'corporate' || parsed.kind === 'corporate') c = parsed;
          });
          setRemoteFounder(f);
          setRemoteCorporate(c);
        },
        (err) => console.warn('Profiles listener notice:', err.message)
      )
    );

    const expQuery = isStaff
      ? collection(db, 'experiences')
      : query(collection(db, 'experiences'), where('isVisible', '==', true));
    unsubs.push(
      onSnapshot(
        expQuery,
        (snap) => {
          const items = snap.docs
            .map((d) => ({ ...d.data(), id: d.id, updatedAt: tsToIso(d.data().updatedAt) }) as ExperienceItem)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          setRemoteExperiences(items);
        },
        (err) => console.warn('Experiences listener notice:', err.message)
      )
    );

    const achQuery = isStaff
      ? collection(db, 'achievements')
      : query(collection(db, 'achievements'), where('isVisible', '==', true));
    unsubs.push(
      onSnapshot(
        achQuery,
        (snap) => {
          const items = snap.docs
            .map((d) => ({ ...d.data(), id: d.id, updatedAt: tsToIso(d.data().updatedAt) }) as AchievementItem)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          setRemoteAchievements(items);
        },
        (err) => console.warn('Achievements listener notice:', err.message)
      )
    );

    const projQuery = isStaff
      ? collection(db, 'projects')
      : query(collection(db, 'projects'), where('status', '==', 'published'));
    unsubs.push(
      onSnapshot(
        projQuery,
        (snap) => {
          const items = snap.docs
            .map((d) => ({ ...d.data(), id: d.id, updatedAt: tsToIso(d.data().updatedAt) }) as ProjectItem)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          setRemoteProjects(items);
        },
        (err) => console.warn('Projects listener notice:', err.message)
      )
    );

    const brandQuery = isStaff
      ? collection(db, 'brands')
      : query(collection(db, 'brands'), where('status', '==', 'published'));
    unsubs.push(
      onSnapshot(
        brandQuery,
        (snap) => {
          const items = snap.docs
            .map((d) => ({
              ...d.data(),
              id: d.id,
              createdAt: tsToIso(d.data().createdAt),
              updatedAt: tsToIso(d.data().updatedAt),
            }) as BrandEntity)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          setRemoteBrands(items);
        },
        (err) => console.warn('Brands listener notice:', err.message)
      )
    );

    const pageQuery = isStaff
      ? collection(db, 'pages')
      : query(collection(db, 'pages'), where('status', '==', 'published'));
    unsubs.push(
      onSnapshot(
        pageQuery,
        (snap) => {
          const items = snap.docs
            .map((d) => ({
              ...d.data(),
              id: d.id,
              createdAt: tsToIso(d.data().createdAt),
              updatedAt: tsToIso(d.data().updatedAt),
            }) as CmsPage)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          setRemotePages(items);
        },
        (err) => console.warn('Pages listener notice:', err.message)
      )
    );

    const navQuery = isStaff
      ? collection(db, 'navigation_items')
      : query(collection(db, 'navigation_items'), where('isVisible', '==', true));
    unsubs.push(
      onSnapshot(
        navQuery,
        (snap) => {
          const items = snap.docs
            .map((d) => ({ ...d.data(), id: d.id, updatedAt: tsToIso(d.data().updatedAt) }) as NavigationItem)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          setRemoteNav(items);
        },
        (err) => console.warn('Navigation listener notice:', err.message)
      )
    );

    if (isStaff) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'media_assets'), where('sizeBytes', '>=', 0)),
          (snap) => {
            const items = snap.docs.map(
              (d) => ({ ...d.data(), id: d.id, createdAt: tsToIso(d.data().createdAt) }) as MediaAsset
            );
            setRemoteMedia(items);
          },
          (err) => console.warn('Media listener notice:', err.message)
        )
      );

      // Also sync any files stored in /uploads/ so previously uploaded assets always appear as cards
      void (async () => {
        try {
          const idToken = await auth.currentUser?.getIdToken();
          if (!idToken) return;
          const res = await fetch('/api/uploads', {
            headers: { Authorization: `Bearer ${idToken}` },
          });
          if (!res.ok) return;
          const json = (await res.json()) as {
            ok?: boolean;
            files?: Array<{
              filename: string;
              storedName: string;
              url: string;
              mimeType: string;
              assetType: MediaAsset['assetType'];
              sizeBytes: number;
              createdAt: string;
            }>;
          };
          if (json.ok && Array.isArray(json.files)) {
            setDiskUploads(
              json.files.map((f) => ({
                id: `disk-${f.storedName.replace(/[^a-zA-Z0-9_-]/g, '')}`,
                filename: f.filename,
                url: f.url,
                folder: 'uploads',
                mimeType: f.mimeType,
                assetType: f.assetType,
                sizeBytes: f.sizeBytes,
                altText: f.filename.replace(/\.[^.]+$/, ''),
                uploadedBy: auth.currentUser?.uid || 'admin',
                createdAt: f.createdAt,
              }))
            );
          }
        } catch {
          // Non-blocking fallback sync
        }
      })();
    } else {
      setRemoteMedia([]);
      setDiskUploads([]);
    }

    unsubs.push(
      onSnapshot(
        doc(db, 'site_settings', 'global'),
        (snap) => {
          if (snap.exists()) {
            const raw = snap.data();
            setRemoteSettings({ ...raw, id: snap.id, updatedAt: tsToIso(raw.updatedAt) } as SiteSettings);
          } else {
            setRemoteSettings(null);
          }
        },
        (err) => console.warn('Settings listener notice:', err.message)
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, isStaff]);

  // Subscribe to per-brand live telemetry metrics subcollections
  useEffect(() => {
    if (!authReady || remoteBrands.length === 0) return;
    const unsubs: (() => void)[] = [];

    for (const brand of remoteBrands) {
      const mQuery = isStaff
        ? collection(db, 'brands', brand.id, 'metrics')
        : query(collection(db, 'brands', brand.id, 'metrics'), where('brandPublished', '==', true));
      unsubs.push(
        onSnapshot(
          mQuery,
          (snap) => {
            const list = snap.docs
              .map((d) => ({ ...d.data(), id: d.id, updatedAt: tsToIso(d.data().updatedAt) }) as BrandMetric)
              .sort((a, b) => a.sortOrder - b.sortOrder);
            setRemoteMetricsMap((prev) => ({ ...prev, [brand.id]: list }));
          },
          (err) => console.warn(`Brand metrics notice (${brand.id}):`, err.message)
        )
      );
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, isStaff, remoteBrands]);

  // Subscribe to Staff-only private collections (PII / Audit / Revisions)
  useEffect(() => {
    if (!authReady || !isStaff) {
      setEnquiries([]);
      setUsers([]);
      setRevisions([]);
      setActivityLogs([]);
      return;
    }

    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        collection(db, 'enquiries'),
        (snap) => {
          const list = snap.docs
            .map(
              (d) =>
                ({
                  ...d.data(),
                  id: d.id,
                  createdAt: tsToIso(d.data().createdAt),
                  updatedAt: tsToIso(d.data().updatedAt),
                }) as EnquiryItem
            )
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setEnquiries(list);
        },
        (err) => console.warn('Enquiries listener:', err.message)
      )
    );

    if (staffRole === 'super_admin' || staffRole === 'admin') {
      unsubs.push(
        onSnapshot(
          collection(db, 'users'),
          (snap) => {
            const list = snap.docs.map(
              (d) =>
                ({
                  ...d.data(),
                  id: d.id,
                  createdAt: tsToIso(d.data().createdAt),
                  updatedAt: tsToIso(d.data().updatedAt),
                }) as UserAccount
            );
            setUsers(list);
          },
          (err) => console.warn('Users listener:', err.message)
        )
      );
    }

    unsubs.push(
      onSnapshot(
        collection(db, 'content_revisions'),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ ...d.data(), id: d.id, createdAt: tsToIso(d.data().createdAt) }) as ContentRevision)
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setRevisions(list);
        },
        (err) => console.warn('Revisions listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'activity_logs'),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ ...d.data(), id: d.id, createdAt: tsToIso(d.data().createdAt) }) as ActivityLog)
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setActivityLogs(list);
        },
        (err) => console.warn('Logs listener:', err.message)
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, isStaff, staffRole]);

  // Derived active state (Firestore takes precedence; starter templates render seamlessly before first seed)
  const isSeededInFirestore = remoteBrands.length > 0 || remoteFounder !== null || remoteSettings !== null;

  const founderProfile = remoteFounder || STARTER_FOUNDER_PROFILE;
  const corporateProfile = remoteCorporate || STARTER_CORPORATE_PROFILE;
  const experiences = remoteExperiences.length > 0 ? remoteExperiences : STARTER_EXPERIENCES;
  const achievements = remoteAchievements.length > 0 ? remoteAchievements : STARTER_ACHIEVEMENTS;
  const projects = remoteProjects.length > 0 ? remoteProjects : STARTER_PROJECTS;
  const brands = useMemo(() => {
    const source = remoteBrands.length > 0 ? remoteBrands : STARTER_BRANDS;
    let hasCartstacks = false;
    const normalized = source.map((b) => {
      if (b.slug === 'cartstacks') {
        hasCartstacks = true;
        const needsFill = !b.logoUrl || !b.offerings || b.offerings.length === 0;
        return needsFill ? buildFilledCartstacksBrand(b) : b;
      }
      return b;
    });
    if (!hasCartstacks && remoteBrands.length > 0) {
      return [CARTSTACKS_BRAND_PROFILE, ...normalized];
    }
    return normalized;
  }, [remoteBrands]);
  const brandMetrics = useMemo(() => {
    const flat = Object.values(remoteMetricsMap).flat();
    return flat.length > 0 ? flat : STARTER_BRAND_METRICS;
  }, [remoteMetricsMap]);
  const pages = remotePages.length > 0 ? remotePages : STARTER_PAGES;
  const navigationItems = remoteNav.length > 0 ? remoteNav : STARTER_NAVIGATION;
  const mediaAssets = useMemo(() => {
    const remoteUrls = new Set(remoteMedia.map((m) => m.url));
    const extraDiskAssets = diskUploads.filter((d) => !remoteUrls.has(d.url));
    if (isSeededInFirestore) {
      return [...remoteMedia, ...extraDiskAssets];
    }
    const remoteIds = new Set(remoteMedia.map((m) => m.id));
    const dismissed = new Set(dismissedStarterMediaIds);
    const visibleStarters = STARTER_MEDIA_ASSETS.filter(
      (s) => !remoteIds.has(s.id) && !dismissed.has(s.id)
    );
    return [...remoteMedia, ...extraDiskAssets, ...visibleStarters];
  }, [isSeededInFirestore, remoteMedia, diskUploads, dismissedStarterMediaIds]);
  const siteSettings = remoteSettings || STARTER_SITE_SETTINGS;
  const testimonials = STARTER_TESTIMONIALS;

  // Apply global theme mode and tokens safely (never overwrites brand-scoped variables)
  useEffect(() => {
    const root = document.documentElement;
    if (siteSettings.theme.mode === 'light') {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
    }
    root.style.setProperty('--rht-accent', siteSettings.theme.accentColor || '#C8A97E');
    root.style.setProperty('--rht-radius', `${siteSettings.theme.borderRadius || 12}px`);
    if (siteSettings.theme.mode === 'dark') {
      root.style.setProperty('--rht-bg', siteSettings.theme.primaryBackground || '#07080A');
      root.style.setProperty('--rht-surface', siteSettings.theme.secondaryBackground || '#0D0F14');
    }
  }, [siteSettings]);

  const recordAudit = useCallback(
    async (action: string, entityType: string, entityId: string, summary: string) => {
      if (!auth.currentUser?.uid || !auth.currentUser?.email) return;
      try {
        const id = makeDocId('log');
        await setDoc(doc(db, 'activity_logs', id), {
          actorUid: auth.currentUser.uid,
          actorEmail: auth.currentUser.email,
          action: action.slice(0, 120),
          entityType: entityType.slice(0, 80),
          entityId: entityId.slice(0, 128),
          summary: summary.slice(0, 400),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Audit log write skipped:', err);
      }
    },
    []
  );

  const recordRevision = useCallback(
    async (
      entityType: ContentRevision['entityType'],
      entityId: string,
      entityTitle: string,
      summary: string,
      snapshot: Record<string, unknown>
    ) => {
      if (!auth.currentUser?.uid) return;
      try {
        const id = makeDocId('rev');
        const safeSnapshot = JSON.parse(JSON.stringify(snapshot)) as Record<string, unknown>;
        delete safeSnapshot.createdAt;
        delete safeSnapshot.updatedAt;
        await setDoc(doc(db, 'content_revisions', id), {
          entityType,
          entityId: entityId.slice(0, 128),
          entityTitle: entityTitle.slice(0, 200),
          summary: summary.slice(0, 300),
          snapshot: safeSnapshot,
          editorUid: auth.currentUser.uid,
          editorEmail: auth.currentUser.email || '',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Revision snapshot write skipped:', err);
      }
    },
    []
  );

  const syncServerSeo = useCallback(async (robotsTxt: string, activeBrands: BrandEntity[], activePages: CmsPage[]) => {
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) return;
      await fetch('/api/seo/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          robotsTxt,
          brandSlugs: activeBrands.filter((b) => b.status === 'published').map((b) => b.slug),
          extraPaths: activePages
            .filter((p) => p.status === 'published' && p.routePath.startsWith('/'))
            .map((p) => p.routePath),
        }),
      });
    } catch {
      // Non-blocking sync
    }
  }, []);

  const seedStarterData = useCallback(async () => {
    if (!auth.currentUser?.uid) throw new Error('Sign in required to seed database.');
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();

      const { id: _fId, updatedAt: _fu, ...founderBody } = STARTER_FOUNDER_PROFILE;
      batch.set(doc(db, 'profiles', 'founder'), cleanObject({ ...founderBody, updatedAt: now }));

      const { id: _cId, updatedAt: _cu, ...corpBody } = STARTER_CORPORATE_PROFILE;
      batch.set(doc(db, 'profiles', 'corporate'), cleanObject({ ...corpBody, updatedAt: now }));

      for (const exp of STARTER_EXPERIENCES) {
        const { id, updatedAt: _u, ...body } = exp;
        batch.set(doc(db, 'experiences', id), cleanObject({ ...body, updatedAt: now }));
      }
      for (const ach of STARTER_ACHIEVEMENTS) {
        const { id, updatedAt: _u, ...body } = ach;
        batch.set(doc(db, 'achievements', id), cleanObject({ ...body, updatedAt: now }));
      }
      for (const proj of STARTER_PROJECTS) {
        const { id, updatedAt: _u, ...body } = proj;
        batch.set(doc(db, 'projects', id), cleanObject({ ...body, updatedAt: now }));
      }
      for (const brand of STARTER_BRANDS) {
        const { id, createdAt: _c, updatedAt: _u, ...body } = brand;
        batch.set(doc(db, 'brands', id), cleanObject({ ...body, createdAt: now, updatedAt: now }));
      }
      for (const pg of STARTER_PAGES) {
        const { id, createdAt: _c, updatedAt: _u, ...body } = pg;
        batch.set(doc(db, 'pages', id), cleanObject({ ...body, createdAt: now, updatedAt: now }));
      }
      for (const nav of STARTER_NAVIGATION) {
        const { id, updatedAt: _u, ...body } = nav;
        batch.set(doc(db, 'navigation_items', id), cleanObject({ ...body, updatedAt: now }));
      }
      for (const asset of STARTER_MEDIA_ASSETS) {
        const { id, createdAt: _c, ...body } = asset;
        batch.set(
          doc(db, 'media_assets', id),
          cleanObject({ ...body, uploadedBy: auth.currentUser.uid, createdAt: now })
        );
      }
      const { id: _sId, updatedAt: _su, ...settingsBody } = STARTER_SITE_SETTINGS;
      batch.set(doc(db, 'site_settings', 'global'), cleanObject({ ...settingsBody, updatedAt: now }));

      await batch.commit();

      // Seed brand metrics subcollections after parent brands exist (Master Gate requirement)
      const metricsBatch = writeBatch(db);
      for (const metric of STARTER_BRAND_METRICS) {
        const { id, updatedAt: _u, ...body } = metric;
        metricsBatch.set(doc(db, 'brands', metric.brandId, 'metrics', id), cleanObject({ ...body, updatedAt: now }));
      }
      await metricsBatch.commit();

      await recordAudit('seed_starter_data', 'system', 'global', 'Initialized editable starter templates in Firestore');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seedStarterData');
    }
  }, [recordAudit]);

  const saveProfile = useCallback(
    async (profile: ProfileDoc, summary = 'Updated profile details') => {
      const targetId = profile.id || profile.kind;
      try {
        const { id: _id, updatedAt: _u, ...body } = profile;
        await setDoc(doc(db, 'profiles', targetId), cleanObject({ ...body, updatedAt: serverTimestamp() }));
        await recordRevision('profile', targetId, profile.name, summary, body as Record<string, unknown>);
        await recordAudit('update_profile', 'profile', targetId, `${summary} (${profile.name})`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `profiles/${targetId}`);
      }
    },
    [recordAudit, recordRevision]
  );

  const saveExperience = useCallback(
    async (item: Omit<ExperienceItem, 'id'> & { id?: string }) => {
      const id = item.id || makeDocId('exp');
      try {
        const { id: _id, updatedAt: _u, ...body } = item;
        await setDoc(doc(db, 'experiences', id), cleanObject({ ...body, updatedAt: serverTimestamp() }));
        await recordAudit('save_experience', 'experience', id, `Saved timeline entry: ${item.title}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `experiences/${id}`);
      }
    },
    [recordAudit]
  );

  const deleteExperience = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(db, 'experiences', id));
        await recordAudit('delete_experience', 'experience', id, `Deleted timeline entry ${id}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `experiences/${id}`);
      }
    },
    [recordAudit]
  );

  const saveAchievement = useCallback(
    async (item: Omit<AchievementItem, 'id'> & { id?: string }) => {
      const id = item.id || makeDocId('ach');
      try {
        const { id: _id, updatedAt: _u, ...body } = item;
        await setDoc(doc(db, 'achievements', id), cleanObject({ ...body, updatedAt: serverTimestamp() }));
        await recordAudit('save_achievement', 'achievement', id, `Saved achievement: ${item.title}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `achievements/${id}`);
      }
    },
    [recordAudit]
  );

  const deleteAchievement = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(db, 'achievements', id));
        await recordAudit('delete_achievement', 'achievement', id, `Deleted achievement ${id}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `achievements/${id}`);
      }
    },
    [recordAudit]
  );

  const saveProject = useCallback(
    async (item: Omit<ProjectItem, 'id'> & { id?: string }) => {
      const id = item.id || makeDocId('proj');
      try {
        const { id: _id, updatedAt: _u, ...body } = item;
        const safeSlug = slugify(body.slug || body.title) || id;
        const payload = cleanObject({
          scope: body.scope === 'personal' ? 'personal' : 'corporate',
          slug: safeSlug,
          title: body.title.trim().slice(0, 180),
          category: (body.category || 'Initiative').trim().slice(0, 80),
          year: body.year?.trim() ? body.year.trim().slice(0, 24) : undefined,
          role: body.role?.trim() ? body.role.trim().slice(0, 120) : undefined,
          summary: body.summary.trim().slice(0, 1200),
          details: body.details?.trim() ? body.details.trim().slice(0, 5000) : undefined,
          coverImageUrl: body.coverImageUrl?.trim() ? body.coverImageUrl.trim().slice(0, 1200) : undefined,
          brandSlug: body.brandSlug?.trim() ? body.brandSlug.trim().slice(0, 120) : undefined,
          externalUrl: body.externalUrl?.trim() ? body.externalUrl.trim().slice(0, 500) : undefined,
          status: body.status,
          stage: body.stage || 'in_progress',
          progress: typeof body.progress === 'number' ? clampProgress(body.progress) : undefined,
          targetDate: body.targetDate?.trim() ? body.targetDate.trim().slice(0, 40) : undefined,
          lead: body.lead?.trim() ? body.lead.trim().slice(0, 120) : undefined,
          currentUpdate: body.currentUpdate?.trim() ? body.currentUpdate.trim().slice(0, 300) : undefined,
          milestones: sanitizeMilestones(body.milestones),
          featured: Boolean(body.featured),
          sortOrder: Number.isFinite(body.sortOrder) ? body.sortOrder : 1,
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'projects', id), payload);
        await recordRevision('project', id, body.title, 'Saved project record', {
          ...payload,
          updatedAt: undefined,
        });
        await recordAudit('save_project', 'project', id, `Saved project: ${body.title}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `projects/${id}`);
      }
    },
    [recordAudit, recordRevision]
  );

  const deleteProject = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(db, 'projects', id));
        await recordAudit('delete_project', 'project', id, `Deleted project ${id}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `projects/${id}`);
      }
    },
    [recordAudit]
  );

  const saveBrand = useCallback(
    async (brand: Omit<BrandEntity, 'id'> & { id?: string }, isNew = false): Promise<string> => {
      const id = brand.id || makeDocId('brand');
      const safeSlug = slugify(brand.slug || brand.name) || id;
      try {
        const { id: _id, createdAt: _c, updatedAt: _u, ...body } = brand;
        const ref = doc(db, 'brands', id);
        const existsSnap = isNew ? null : await getDoc(ref);
        if (!existsSnap || !existsSnap.exists()) {
          await setDoc(
            ref,
            cleanObject({ ...body, slug: safeSlug, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
          );
        } else {
          await updateDoc(ref, cleanObject({ ...body, slug: safeSlug, updatedAt: serverTimestamp() }));
        }
        await recordRevision('brand', id, brand.name, isNew ? 'Created brand' : 'Updated brand', {
          ...body,
          slug: safeSlug,
        });
        await recordAudit(isNew ? 'create_brand' : 'update_brand', 'brand', id, `Saved brand: ${brand.name}`);
        void syncServerSeo(siteSettings.robotsTxt || '', brands, pages);
        return id;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `brands/${id}`);
      }
    },
    [brands, pages, recordAudit, recordRevision, siteSettings.robotsTxt, syncServerSeo]
  );

  const duplicateBrand = useCallback(
    async (brand: BrandEntity) => {
      const copySlug = slugify(`${brand.slug}-copy-${Date.now().toString(36).slice(-3)}`);
      await saveBrand(
        {
          ...brand,
          id: undefined,
          slug: copySlug,
          name: `${brand.name} (Copy)`,
          status: 'draft',
          sortOrder: brands.length + 1,
        },
        true
      );
    },
    [brands.length, saveBrand]
  );

  const archiveBrand = useCallback(
    async (brand: BrandEntity) => {
      await saveBrand({ ...brand, status: 'archived' }, false);
    },
    [saveBrand]
  );

  const restoreBrand = useCallback(
    async (brand: BrandEntity) => {
      await saveBrand({ ...brand, status: 'draft' }, false);
    },
    [saveBrand]
  );

  const deleteBrand = useCallback(
    async (brandId: string, brandName: string) => {
      try {
        await deleteDoc(doc(db, 'brands', brandId));
        await recordAudit('delete_brand', 'brand', brandId, `Deleted brand: ${brandName}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `brands/${brandId}`);
      }
    },
    [recordAudit]
  );

  const saveBrandMetric = useCallback(
    async (metric: Omit<BrandMetric, 'id'> & { id?: string }) => {
      const id = metric.id || makeDocId('metric');
      try {
        const { id: _id, updatedAt: _u, ...body } = metric;
        await setDoc(
          doc(db, 'brands', metric.brandId, 'metrics', id),
          cleanObject({ ...body, updatedAt: serverTimestamp() })
        );
        await recordAudit(
          'save_brand_metric',
          'brand_metric',
          id,
          `Updated ${metric.brandSlug} telemetry (${metric.periodLabel}: ${metric.value}${metric.unit})`
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `brands/${metric.brandId}/metrics/${id}`);
      }
    },
    [recordAudit]
  );

  const deleteBrandMetric = useCallback(
    async (brandId: string, metricId: string) => {
      try {
        await deleteDoc(doc(db, 'brands', brandId, 'metrics', metricId));
        await recordAudit('delete_brand_metric', 'brand_metric', metricId, `Removed metric ${metricId} from ${brandId}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `brands/${brandId}/metrics/${metricId}`);
      }
    },
    [recordAudit]
  );

  const savePage = useCallback(
    async (page: Omit<CmsPage, 'id'> & { id?: string }, isNew = false) => {
      const id = page.id || makeDocId('page');
      try {
        const { id: _id, createdAt: _c, updatedAt: _u, ...body } = page;
        const ref = doc(db, 'pages', id);
        const snap = isNew ? null : await getDoc(ref);
        if (!snap || !snap.exists()) {
          await setDoc(ref, cleanObject({ ...body, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
        } else {
          await updateDoc(ref, cleanObject({ ...body, updatedAt: serverTimestamp() }));
        }
        await recordRevision('page', id, page.title, isNew ? 'Created CMS page' : 'Updated CMS page', body);
        await recordAudit(isNew ? 'create_page' : 'update_page', 'page', id, `Saved page: ${page.title}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `pages/${id}`);
      }
    },
    [recordAudit, recordRevision]
  );

  const duplicatePage = useCallback(
    async (page: CmsPage) => {
      const suffix = Date.now().toString(36).slice(-3);
      await savePage(
        {
          ...page,
          id: undefined,
          slug: `${page.slug}-copy-${suffix}`,
          title: `${page.title} (Copy)`,
          routePath: `/p/${page.slug}-copy-${suffix}`,
          status: 'draft',
          sortOrder: pages.length + 1,
        },
        true
      );
    },
    [pages.length, savePage]
  );

  const deletePage = useCallback(
    async (pageId: string, pageTitle: string) => {
      try {
        await deleteDoc(doc(db, 'pages', pageId));
        await recordAudit('delete_page', 'page', pageId, `Deleted page: ${pageTitle}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `pages/${pageId}`);
      }
    },
    [recordAudit]
  );

  const saveNavigationItem = useCallback(
    async (item: Omit<NavigationItem, 'id'> & { id?: string }) => {
      const id = item.id || makeDocId('nav');
      try {
        const { id: _id, updatedAt: _u, ...body } = item;
        await setDoc(doc(db, 'navigation_items', id), cleanObject({ ...body, updatedAt: serverTimestamp() }));
        await recordAudit('save_nav', 'navigation', id, `Saved ${item.location} menu link: ${item.label}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `navigation_items/${id}`);
      }
    },
    [recordAudit]
  );

  const deleteNavigationItem = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(db, 'navigation_items', id));
        await recordAudit('delete_nav', 'navigation', id, `Removed menu link ${id}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `navigation_items/${id}`);
      }
    },
    [recordAudit]
  );

  const saveMediaAsset = useCallback(
    async (asset: Omit<MediaAsset, 'id'> & { id?: string }) => {
      const isDiskOnlyUnsaved =
        Boolean(asset.id?.startsWith('disk-')) && !remoteMedia.some((m) => m.id === asset.id);
      const id = !asset.id || isDiskOnlyUnsaved ? makeDocId('media') : asset.id;
      const uid = auth.currentUser?.uid || 'system';
      try {
        const { id: _id, createdAt: _c, ...body } = asset;
        const safeFilename = (body.filename || 'asset').slice(0, 200);
        const safeUrl = (body.url || '').slice(0, 1200);
        const safeFolder = (body.folder || 'general').trim().slice(0, 80) || 'general';
        const safeMime = (body.mimeType || 'application/octet-stream').slice(0, 120);
        const safeAlt = (body.altText || '').slice(0, 260);
        const inferredMode = classifyMediaStorage(safeUrl);
        const storageMode =
          body.storageMode ||
          (inferredMode === 'empty' ? 'external' : inferredMode);
        const ref = doc(db, 'media_assets', id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(
            ref,
            cleanObject({
              filename: safeFilename,
              url: safeUrl,
              folder: safeFolder,
              mimeType: safeMime,
              assetType: body.assetType,
              sizeBytes: Math.max(0, Math.min(20000000, Number(body.sizeBytes) || 0)),
              altText: safeAlt,
              uploadedBy: uid,
              storageMode,
              chunkCount: typeof body.chunkCount === 'number' ? body.chunkCount : undefined,
              createdAt: serverTimestamp(),
            })
          );
        } else {
          await updateDoc(
            ref,
            cleanObject({
              filename: safeFilename,
              url: safeUrl,
              folder: safeFolder,
              altText: safeAlt,
              assetType: body.assetType,
              storageMode,
              chunkCount: typeof body.chunkCount === 'number' ? body.chunkCount : undefined,
            })
          );
        }
        await recordAudit('save_media', 'media', id, `Saved media asset: ${safeFilename}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `media_assets/${id}`);
      }
    },
    [recordAudit, remoteMedia]
  );

  const deleteMediaAsset = useCallback(
    async (id: string, assetUrl?: string) => {
      try {
        // Remove from local disk cache immediately so fallback cards never flicker back
        setDiskUploads((prev) =>
          prev.filter((item) => item.id !== id && (!assetUrl || item.url !== assetUrl))
        );

        // Delete the Firestore metadata document & any permanent cloud binary chunks
        const docIdsToDelete = new Set<string>([id]);
        const permanentIdFromUrl = extractPermanentMediaId(assetUrl);
        if (permanentIdFromUrl) docIdsToDelete.add(permanentIdFromUrl);
        if (assetUrl) {
          remoteMedia.forEach((item) => {
            if (item.url === assetUrl) docIdsToDelete.add(item.id);
          });
        }

        for (const docId of docIdsToDelete) {
          if (/^[a-zA-Z0-9_-]{1,128}$/.test(docId)) {
            await deletePermanentMediaChunks(docId);
            await deleteDoc(doc(db, 'media_assets', docId));
          }
        }

        // If unseeded local starter item, dismiss it persistently from fallback view
        if (STARTER_MEDIA_ASSETS.some((s) => s.id === id)) {
          setDismissedStarterMediaIds((prev) => {
            const next = prev.includes(id) ? prev : [...prev, id];
            try {
              window.localStorage.setItem('rht_dismissed_starter_media', JSON.stringify(next));
            } catch {
              // Ignore storage quota errors
            }
            return next;
          });
        }

        // If backed by a legacy uploaded file on disk, remove the physical file as well
        if (assetUrl && assetUrl.startsWith('/uploads/')) {
          const storedName = assetUrl.replace(/^\/uploads\//, '');
          const idToken = await auth.currentUser?.getIdToken();
          if (idToken && storedName) {
            await fetch(`/api/uploads/${encodeURIComponent(storedName)}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${idToken}` },
            }).catch(() => undefined);
          }
        }

        await recordAudit('delete_media', 'media', id, `Deleted media asset ${id}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `media_assets/${id}`);
      }
    },
    [recordAudit, remoteMedia]
  );

  const saveSiteSettings = useCallback(
    async (settings: SiteSettings) => {
      try {
        const { id: _id, updatedAt: _u, ...body } = settings;
        await setDoc(doc(db, 'site_settings', 'global'), cleanObject({ ...body, updatedAt: serverTimestamp() }));
        await recordRevision('settings', 'global', settings.siteName, 'Updated global settings & theme', body);
        await recordAudit('update_settings', 'settings', 'global', 'Updated global site settings & theme');
        void syncServerSeo(settings.robotsTxt || '', brands, pages);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'site_settings/global');
      }
    },
    [brands, pages, recordAudit, recordRevision, syncServerSeo]
  );

  const saveSiteMediaSlot = useCallback(
    async (slot: SiteMediaSlot, nextUrl: string) => {
      const cleanUrl = nextUrl.trim();
      const now = serverTimestamp();

      // If Firestore hasn't been seeded yet for a multi-doc collection, seed its siblings once so
      // saving a single brand/project/page image never hides the other starter entries.
      if (
        (slot.entityType === 'brand' || slot.entityType === 'brand_gallery' || slot.entityType === 'brand_seo') &&
        remoteBrands.length === 0
      ) {
        const batch = writeBatch(db);
        for (const b of STARTER_BRANDS) {
          if (b.id === slot.entityId) continue;
          const { id, createdAt: _c, updatedAt: _u, ...body } = b;
          batch.set(doc(db, 'brands', id), cleanObject({ ...body, createdAt: now, updatedAt: now }));
        }
        await batch.commit();
      } else if (slot.entityType === 'project' && remoteProjects.length === 0) {
        const batch = writeBatch(db);
        for (const p of STARTER_PROJECTS) {
          if (p.id === slot.entityId) continue;
          const { id, updatedAt: _u, ...body } = p;
          batch.set(doc(db, 'projects', id), cleanObject({ ...body, updatedAt: now }));
        }
        await batch.commit();
      } else if (
        (slot.entityType === 'page_section' || slot.entityType === 'page_seo') &&
        remotePages.length === 0
      ) {
        const batch = writeBatch(db);
        for (const pg of STARTER_PAGES) {
          if (pg.id === slot.entityId) continue;
          const { id, createdAt: _c, updatedAt: _u, ...body } = pg;
          batch.set(doc(db, 'pages', id), cleanObject({ ...body, createdAt: now, updatedAt: now }));
        }
        await batch.commit();
      }

      if (slot.entityType === 'profile') {
        const target = slot.entityId === 'corporate' ? corporateProfile : founderProfile;
        await saveProfile(
          { ...target, [slot.fieldName]: cleanUrl },
          `Updated media slot: ${slot.label}`
        );
        return;
      }

      if (slot.entityType === 'profile_leadership') {
        const target = slot.entityId === 'corporate' ? corporateProfile : founderProfile;
        const nextLeadership = (target.leadership || []).map((member, idx) =>
          (slot.itemId && member.id === slot.itemId) || idx === slot.itemIndex
            ? { ...member, avatarUrl: cleanUrl }
            : member
        );
        await saveProfile(
          { ...target, leadership: nextLeadership },
          `Updated leadership avatar: ${slot.label}`
        );
        return;
      }

      if (slot.entityType === 'profile_gallery') {
        const target = slot.entityId === 'corporate' ? corporateProfile : founderProfile;
        const nextGallery = (target.mediaGallery || []).map((item, idx) =>
          (slot.itemId && item.id === slot.itemId) || idx === slot.itemIndex
            ? { ...item, url: cleanUrl }
            : item
        );
        await saveProfile(
          { ...target, mediaGallery: nextGallery },
          `Updated gallery media: ${slot.label}`
        );
        return;
      }

      if (slot.entityType === 'brand') {
        const target = brands.find((b) => b.id === slot.entityId);
        if (!target) throw new Error(`Brand "${slot.entityId}" could not be found.`);
        await saveBrand({ ...target, [slot.fieldName]: cleanUrl }, false);
        return;
      }

      if (slot.entityType === 'brand_gallery') {
        const target = brands.find((b) => b.id === slot.entityId);
        if (!target) throw new Error(`Brand "${slot.entityId}" could not be found.`);
        const nextGallery = (target.gallery || []).map((item, idx) =>
          (slot.itemId && item.id === slot.itemId) || idx === slot.itemIndex
            ? { ...item, url: cleanUrl }
            : item
        );
        await saveBrand({ ...target, gallery: nextGallery }, false);
        return;
      }

      if (slot.entityType === 'brand_seo') {
        const target = brands.find((b) => b.id === slot.entityId);
        if (!target) throw new Error(`Brand "${slot.entityId}" could not be found.`);
        await saveBrand(
          {
            ...target,
            seo: {
              title: target.seo?.title || `${target.name} — RHT Ventures Ltd.`,
              description: target.seo?.description || target.description,
              ...target.seo,
              ogImage: cleanUrl,
            },
          },
          false
        );
        return;
      }

      if (slot.entityType === 'project') {
        const target = projects.find((p) => p.id === slot.entityId);
        if (!target) throw new Error(`Project "${slot.entityId}" could not be found.`);
        await saveProject({ ...target, coverImageUrl: cleanUrl });
        return;
      }

      if (slot.entityType === 'page_section') {
        const target = pages.find((p) => p.id === slot.entityId);
        if (!target) throw new Error(`Page "${slot.entityId}" could not be found.`);
        const nextSections = (target.sections || []).map((sec, idx) =>
          (slot.itemId && sec.id === slot.itemId) || idx === slot.itemIndex
            ? { ...sec, mediaUrl: cleanUrl }
            : sec
        );
        await savePage({ ...target, sections: nextSections }, false);
        return;
      }

      if (slot.entityType === 'page_seo') {
        const target = pages.find((p) => p.id === slot.entityId);
        if (!target) throw new Error(`Page "${slot.entityId}" could not be found.`);
        await savePage(
          {
            ...target,
            seo: {
              title: target.seo?.title || target.title,
              description: target.seo?.description || '',
              ...target.seo,
              ogImage: cleanUrl,
            },
          },
          false
        );
        return;
      }

      if (slot.entityType === 'site_settings') {
        await saveSiteSettings({
          ...siteSettings,
          seoDefaults: {
            ...siteSettings.seoDefaults,
            ogImage: cleanUrl,
          },
        });
      }
    },
    [
      brands,
      corporateProfile,
      founderProfile,
      pages,
      projects,
      remoteBrands.length,
      remotePages.length,
      remoteProjects.length,
      saveBrand,
      savePage,
      saveProfile,
      saveProject,
      saveSiteSettings,
      siteSettings,
    ]
  );

  const submitPublicEnquiry = useCallback(
    async (payload: {
      name: string;
      email: string;
      organization?: string;
      category: EnquiryItem['category'];
      brandSlug?: string;
      subject: string;
      message: string;
      honeypot?: string;
    }) => {
      // Step 1: Server-side spam check, sliding-window rate limit, and Zod validation
      const res = await fetch('/api/enquiries/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Enquiry validation failed.');
      }

      // Step 2: Persist validated enquiry to Firestore (public create-only collection)
      const id = makeDocId('enq');
      try {
        await setDoc(
          doc(db, 'enquiries', id),
          cleanObject({
            name: json.data.name,
            email: json.data.email,
            organization: json.data.organization || '',
            category: json.data.category,
            brandSlug: json.data.brandSlug || '',
            subject: json.data.subject,
            message: json.data.message,
            status: 'new',
            adminNotes: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `enquiries/${id}`);
      }
    },
    []
  );

  const updateEnquiryStatus = useCallback(
    async (id: string, status: EnquiryItem['status'], adminNotes: string) => {
      try {
        await updateDoc(doc(db, 'enquiries', id), {
          status,
          adminNotes: adminNotes.slice(0, 2000),
          updatedAt: serverTimestamp(),
        });
        await recordAudit('update_enquiry', 'enquiry', id, `Updated enquiry status to ${status}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `enquiries/${id}`);
      }
    },
    [recordAudit]
  );

  const deleteEnquiry = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(db, 'enquiries', id));
        await recordAudit('delete_enquiry', 'enquiry', id, `Deleted enquiry ${id}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `enquiries/${id}`);
      }
    },
    [recordAudit]
  );

  const saveUserAccount = useCallback(
    async (user: Omit<UserAccount, 'id'> & { id?: string }, isNew = false) => {
      const uid = user.uid.trim();
      try {
        const ref = doc(db, 'users', uid);
        const snap = isNew ? null : await getDoc(ref);
        if (!snap || !snap.exists()) {
          await setDoc(ref, {
            uid,
            email: user.email.trim(),
            displayName: user.displayName.trim(),
            role: user.role,
            status: user.status,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            displayName: user.displayName.trim(),
            email: user.email.trim(),
            role: user.role,
            status: user.status,
            updatedAt: serverTimestamp(),
          });
        }
        await recordAudit('save_user', 'user', uid, `Assigned role ${user.role} (${user.status}) to ${user.email}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
      }
    },
    [recordAudit]
  );

  const deleteUserAccount = useCallback(
    async (uid: string) => {
      try {
        await deleteDoc(doc(db, 'users', uid));
        await recordAudit('delete_user', 'user', uid, `Removed staff account ${uid}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
      }
    },
    [recordAudit]
  );

  const restoreRevision = useCallback(
    async (revision: ContentRevision) => {
      const snap = revision.snapshot;
      if (revision.entityType === 'profile') {
        await saveProfile({ ...(snap as unknown as ProfileDoc), id: revision.entityId }, `Restored revision ${revision.id}`);
      } else if (revision.entityType === 'brand') {
        await saveBrand({ ...(snap as unknown as BrandEntity), id: revision.entityId }, false);
      } else if (revision.entityType === 'page') {
        await savePage({ ...(snap as unknown as CmsPage), id: revision.entityId }, false);
      } else if (revision.entityType === 'project') {
        await saveProject({ ...(snap as unknown as ProjectItem), id: revision.entityId });
      } else if (revision.entityType === 'settings') {
        await saveSiteSettings({ ...(snap as unknown as SiteSettings), id: 'global' });
      }
    },
    [saveBrand, savePage, saveProfile, saveProject, saveSiteSettings]
  );

  const signInAdmin = useCallback(async () => {
    await signInAdminWithGoogle();
  }, []);

  const signOut = useCallback(async () => {
    await signOutAdmin();
  }, []);

  const value: EcosystemContextValue = {
    authUser,
    authReady,
    staffRole,
    isStaff,
    isSeededInFirestore,
    signInAdmin,
    signOut,
    founderProfile,
    corporateProfile,
    experiences,
    achievements,
    projects,
    brands,
    brandMetrics,
    pages,
    navigationItems,
    mediaAssets,
    siteSettings,
    testimonials,
    enquiries,
    users,
    revisions,
    activityLogs,
    seedStarterData,
    saveProfile,
    saveExperience,
    deleteExperience,
    saveAchievement,
    deleteAchievement,
    saveProject,
    deleteProject,
    saveBrand,
    duplicateBrand,
    archiveBrand,
    restoreBrand,
    deleteBrand,
    saveBrandMetric,
    deleteBrandMetric,
    savePage,
    duplicatePage,
    deletePage,
    saveNavigationItem,
    deleteNavigationItem,
    saveMediaAsset,
    deleteMediaAsset,
    saveSiteMediaSlot,
    saveSiteSettings,
    submitPublicEnquiry,
    updateEnquiryStatus,
    deleteEnquiry,
    saveUserAccount,
    deleteUserAccount,
    restoreRevision,
  };

  return <EcosystemContext.Provider value={value}>{children}</EcosystemContext.Provider>;
};

export function useEcosystem(): EcosystemContextValue {
  const ctx = useContext(EcosystemContext);
  if (!ctx) throw new Error('useEcosystem must be used within EcosystemProvider');
  return ctx;
}
