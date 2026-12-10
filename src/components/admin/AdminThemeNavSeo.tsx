import React, { useEffect, useState } from 'react';
import { ExternalLink, Globe, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { useEcosystem } from '../../context/EcosystemContext';
import type { GlobalThemeSettings, NavigationItem, SiteSettings } from '../../types/cms';

interface AdminThemeNavSeoProps {
  section: 'theme' | 'navigation' | 'seo';
}

export const AdminThemeNavSeo: React.FC<AdminThemeNavSeoProps> = ({ section }) => {
  const {
    siteSettings,
    navigationItems,
    saveSiteSettings,
    saveNavigationItem,
    deleteNavigationItem,
  } = useEcosystem();

  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [newNav, setNewNav] = useState<Omit<NavigationItem, 'id'>>({
    location: 'header',
    label: '',
    href: '/',
    isExternal: false,
    isVisible: true,
    sortOrder: navigationItems.length + 1,
    children: [],
  });

  useEffect(() => {
    setSettingsDraft(JSON.parse(JSON.stringify(siteSettings)) as SiteSettings);
    setNotice(null);
  }, [siteSettings, section]);

  const handleSaveSettings = async () => {
    setSaving(true);
    setNotice(null);
    try {
      await saveSiteSettings(settingsDraft);
      setNotice('Global configuration saved & synced.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (section === 'theme') {
    const theme = settingsDraft.theme;
    const patchTheme = (patch: Partial<GlobalThemeSettings>) =>
      setSettingsDraft({ ...settingsDraft, theme: { ...theme, ...patch } });

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-1">
              Module H · Global Design System
            </p>
            <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
              UI & Global Theme Control
            </h1>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveSettings}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92] self-start"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Apply Theme Tokens'}
          </button>
        </div>

        <div className="p-4 rounded-xl border border-[#C8A97E]/30 bg-[#C8A97E]/8 flex items-start gap-3 text-xs text-[#E5CFA8]">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <p>
            Brand Theme Isolation Guarantee: Modifying global RHT Ventures tokens below updates the parent shell and portfolio routes only. Individual portfolio brand themes under <code>/ventures/brands/:slug</code> remain completely untouched.
          </p>
        </div>

        {notice && (
          <p className="text-xs text-[#C8A97E] bg-[#C8A97E]/10 border border-[#C8A97E]/25 rounded-lg px-4 py-2">
            {notice}
          </p>
        )}

        <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                Appearance Mode
              </label>
              <select
                value={theme.mode}
                onChange={(e) => patchTheme({ mode: e.target.value as 'dark' | 'light' })}
                className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              >
                <option value="dark">Dark Futuristic Luxury</option>
                <option value="light">Editorial Light Mode</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                Display Typography
              </label>
              <select
                value={theme.displayFont}
                onChange={(e) =>
                  patchTheme({ displayFont: e.target.value as GlobalThemeSettings['displayFont'] })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              >
                <option value="Outfit">Outfit</option>
                <option value="Cormorant Garamond">Cormorant Garamond</option>
                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                Spacing Scale
              </label>
              <select
                value={theme.spacingScale}
                onChange={(e) =>
                  patchTheme({ spacingScale: e.target.value as GlobalThemeSettings['spacingScale'] })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              >
                <option value="compact">Compact</option>
                <option value="comfortable">Comfortable</option>
                <option value="editorial">Editorial Spacious</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
                Button Geometry
              </label>
              <select
                value={theme.buttonStyle}
                onChange={(e) =>
                  patchTheme({ buttonStyle: e.target.value as GlobalThemeSettings['buttonStyle'] })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              >
                <option value="rounded">Architectural Rounded</option>
                <option value="sharp">Precision Sharp</option>
                <option value="outlined">Minimal Outlined</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-white/8">
            {(
              [
                { key: 'primaryBackground', label: 'Primary Canvas' },
                { key: 'secondaryBackground', label: 'Surface Panel' },
                { key: 'accentColor', label: 'Signature Accent' },
              ] as const
            ).map((c) => (
              <label key={c.key} className="space-y-1.5 block">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[#98A0AE]">
                  {c.label}
                </span>
                <div className="flex items-center gap-3 p-2 rounded-lg bg-[#07080A] border border-white/12">
                  <input
                    type="color"
                    value={theme[c.key]}
                    onChange={(e) => patchTheme({ [c.key]: e.target.value })}
                    className="w-7 h-7 rounded bg-transparent border-0 cursor-pointer"
                  />
                  <span className="text-xs font-mono text-[#F4F5F7]">{theme[c.key]}</span>
                </div>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-white/8">
            <label className="flex items-center gap-2.5 text-xs text-[#D4D8E0]">
              <input
                type="checkbox"
                checked={theme.headerSticky}
                onChange={(e) => patchTheme({ headerSticky: e.target.checked })}
                className="accent-[#C8A97E]"
              />
              Sticky Executive Header
            </label>
            <label className="flex items-center gap-2.5 text-xs text-[#D4D8E0]">
              <input
                type="checkbox"
                checked={theme.footerShowBrands}
                onChange={(e) => patchTheme({ footerShowBrands: e.target.checked })}
                className="accent-[#C8A97E]"
              />
              Display Brand Links in Footer
            </label>
            <label className="flex items-center gap-2.5 text-xs text-[#D4D8E0]">
              <input
                type="checkbox"
                checked={theme.animationsEnabled}
                onChange={(e) => patchTheme({ animationsEnabled: e.target.checked })}
                className="accent-[#C8A97E]"
              />
              Enable Editorial Transitions
            </label>
          </div>
        </div>
      </div>
    );
  }

  if (section === 'navigation') {
    const headerLinks = navigationItems
      .filter((n) => n.location === 'header')
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const footerLinks = navigationItems
      .filter((n) => n.location === 'footer')
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-1">
            Module I · Site Architecture
          </p>
          <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
            Navigation Management
          </h1>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-5 space-y-4">
          <p className="text-xs uppercase tracking-[0.14em] text-[#C8A97E]">Add Navigation Link</p>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <select
              value={newNav.location}
              onChange={(e) => setNewNav({ ...newNav, location: e.target.value as 'header' | 'footer' })}
              className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
            >
              <option value="header">Header</option>
              <option value="footer">Footer</option>
            </select>
            <input
              type="text"
              value={newNav.label}
              onChange={(e) => setNewNav({ ...newNav, label: e.target.value })}
              placeholder="Menu label"
              className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
            />
            <input
              type="text"
              value={newNav.href}
              onChange={(e) => setNewNav({ ...newNav, href: e.target.value })}
              placeholder="/route or https://..."
              className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs font-mono text-[#F4F5F7]"
            />
            <input
              type="number"
              value={newNav.sortOrder}
              onChange={(e) => setNewNav({ ...newNav, sortOrder: Number(e.target.value) || 0 })}
              placeholder="Order"
              className="px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
            />
            <button
              type="button"
              onClick={async () => {
                if (!newNav.label.trim() || !newNav.href.trim()) return;
                await saveNavigationItem({
                  ...newNav,
                  isExternal: newNav.href.startsWith('http'),
                });
                setNewNav({
                  location: 'header',
                  label: '',
                  href: '/',
                  isExternal: false,
                  isVisible: true,
                  sortOrder: navigationItems.length + 2,
                  children: [],
                });
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" /> Add Link
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[
            { title: 'Header Links', list: headerLinks },
            { title: 'Footer Links', list: footerLinks },
          ].map((group) => (
            <div key={group.title} className="rounded-xl border border-white/10 bg-[#0D0F14] overflow-hidden">
              <div className="px-4 py-3 border-b border-white/8 text-xs uppercase tracking-[0.14em] text-[#98A0AE]">
                {group.title} ({group.list.length})
              </div>
              <div className="divide-y divide-white/8">
                {group.list.map((item) => (
                  <div key={item.id} className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-[#F4F5F7]">
                        {item.label}{' '}
                        <span className="text-[11px] font-mono text-[#7A8291]">#{item.sortOrder}</span>
                      </p>
                      <p className="text-xs font-mono text-[#98A0AE]">{item.href}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void saveNavigationItem({ ...item, isVisible: !item.isVisible })}
                        className="px-2.5 py-1 rounded border border-white/12 text-[11px] text-[#D4D8E0]"
                      >
                        {item.isVisible ? 'Visible' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteNavigationItem(item.id)}
                        className="p-1.5 text-[#98A0AE] hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // SEO Section (Module J)
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-1">
            Module J · Search Visibility
          </p>
          <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
            SEO, Sitemap & Robots Control
          </h1>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSaveSettings}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92] self-start"
        >
          <Save className="w-4 h-4" /> {saving ? 'Syncing...' : 'Save & Sync Sitemap'}
        </button>
      </div>

      {notice && (
        <p className="text-xs text-[#C8A97E] bg-[#C8A97E]/10 border border-[#C8A97E]/25 rounded-lg px-4 py-2">
          {notice}
        </p>
      )}

      <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
              Default Meta Title
            </label>
            <input
              type="text"
              value={settingsDraft.seoDefaults.title}
              onChange={(e) =>
                setSettingsDraft({
                  ...settingsDraft,
                  seoDefaults: { ...settingsDraft.seoDefaults, title: e.target.value },
                })
              }
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
              Default OpenGraph Image URL
            </label>
            <input
              type="text"
              value={settingsDraft.seoDefaults.ogImage || ''}
              onChange={(e) =>
                setSettingsDraft({
                  ...settingsDraft,
                  seoDefaults: { ...settingsDraft.seoDefaults, ogImage: e.target.value },
                })
              }
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
            Default Meta Description
          </label>
          <textarea
            rows={2}
            value={settingsDraft.seoDefaults.description}
            onChange={(e) =>
              setSettingsDraft({
                ...settingsDraft,
                seoDefaults: { ...settingsDraft.seoDefaults, description: e.target.value },
              })
            }
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#07080A] border border-white/12 text-sm text-[#F4F5F7]"
          />
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-[0.14em] text-[#98A0AE] mb-1.5">
            robots.txt Policy
          </label>
          <textarea
            rows={5}
            value={settingsDraft.robotsTxt || 'User-agent: *\nAllow: /\nDisallow: /admin\n'}
            onChange={(e) => setSettingsDraft({ ...settingsDraft, robotsTxt: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#07080A] border border-white/12 text-xs font-mono text-[#F4F5F7]"
          />
        </div>

        <div className="pt-3 border-t border-white/8 flex flex-wrap items-center gap-4 text-xs">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[#C8A97E] hover:underline"
          >
            <Globe className="w-3.5 h-3.5" /> Inspect Live /sitemap.xml <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[#C8A97E] hover:underline"
          >
            Inspect Live /robots.txt <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};
