import React, { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useEcosystem } from '../../context/EcosystemContext';
import { normalizePublicNavHref, sanitizeUrl, selectHeaderNavigation } from '../../utils/ecosystem';

interface PublicLayoutProps {
  children?: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  const { navigationItems, siteSettings, brands, founderProfile, isStaff } = useEcosystem();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isRootHero = location.pathname === '/';
  const headerLinks = selectHeaderNavigation(navigationItems);

  const footerLinks = navigationItems
    .filter((n) => n.location === 'footer' && n.isVisible)
    .map((n) => ({
      ...n,
      href: n.isExternal ? n.href : normalizePublicNavHref(n.href),
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const publishedBrands = brands.filter((b) => b.status === 'published');

  if (siteSettings.maintenanceMode && !isStaff) {
    return (
      <div className="min-h-screen bg-[#07080A] text-[#F4F5F7] flex items-center justify-center p-6">
        <div className="max-w-lg w-full border border-white/10 bg-[#0D0F14] rounded-xl p-10 text-center space-y-5">
          <p className="text-xs tracking-widest uppercase text-[#C8A97E]">Scheduled Maintenance</p>
          <h1 className="text-3xl font-display font-medium">{siteSettings.siteName}</h1>
          <p className="text-sm text-[#98A0AE] leading-relaxed">
            {siteSettings.maintenanceMessage ||
              'RHT Ventures Ltd. is currently performing scheduled platform maintenance.'}
          </p>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-xs text-[#C8A97E] hover:text-[#DEC29B] transition-colors"
          >
            Administrator Access <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--rht-bg)] text-[var(--rht-text)]">
      {/* Strict 3-Zone Top Bar Contract: [Wordmark] — [Single-line nav links] — [1 primary CTA] */}
      <header
        className={`${
          siteSettings.theme.headerSticky ? 'sticky top-0' : 'relative'
        } z-40 border-b border-[var(--rht-border)] bg-[var(--rht-bg)]/92 backdrop-blur-md`}
      >
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <Link
            to="/"
            className="text-lg font-display font-semibold tracking-tight text-[var(--rht-text)] whitespace-nowrap shrink-0"
          >
            {siteSettings.siteName}
          </Link>

          {/* Zone 2: Clean single-line text nav links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm">
            {headerLinks.map((item) => {
              const active =
                item.href === '/'
                  ? location.pathname === '/'
                  : item.href === '/home'
                    ? location.pathname === '/home' ||
                      location.pathname.startsWith('/about') ||
                      location.pathname === '/ventures'
                    : item.href === '/brands'
                      ? location.pathname === '/brands' ||
                        location.pathname.startsWith('/brands/') ||
                        location.pathname.startsWith('/ventures/brands')
                      : location.pathname.startsWith(item.href);
              const safeHref = sanitizeUrl(item.href) || '/';
              return item.isExternal ? (
                <a
                  key={item.id}
                  href={safeHref}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--rht-text-muted)] hover:text-[var(--rht-text)] transition-colors whitespace-nowrap shrink-0"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.id}
                  to={safeHref}
                  className={`transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                    active
                      ? 'text-[var(--rht-text)] border-b border-[var(--rht-accent)]'
                      : 'text-[var(--rht-text-muted)] hover:text-[var(--rht-text)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA + mobile menu trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/contact"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-medium bg-[var(--rht-accent)] text-[#07080A] hover:bg-[var(--rht-accent-hover)] transition-colors whitespace-nowrap shrink-0"
              style={{ borderRadius: `${Math.min(12, siteSettings.theme.borderRadius)}px` }}
            >
              Inquire
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="md:hidden p-2.5 rounded-lg border border-[var(--rht-border)] text-[var(--rht-text)]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[var(--rht-border)] bg-[var(--rht-surface)] px-6 py-5 space-y-3">
            {headerLinks.map((item) => (
              <Link
                key={item.id}
                to={sanitizeUrl(item.href) || '/'}
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-base font-medium text-[var(--rht-text)] hover:text-[var(--rht-accent)]"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-3 border-t border-[var(--rht-border)] flex items-center justify-between gap-4">
              <Link
                to="/contact"
                onClick={() => setMobileOpen(false)}
                className="px-4 py-2.5 text-sm font-medium rounded-lg bg-[var(--rht-accent)] text-[#07080A]"
              >
                Inquire
              </Link>
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="text-xs text-[var(--rht-text-muted)] hover:text-[var(--rht-text)]"
              >
                Admin CMS
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children ?? <Outlet />}</main>

      {/* Quiet Editorial Corporate Footer (omitted on / so root shows solely the hero front section) */}
      {!isRootHero && (
      <footer className="border-t border-[var(--rht-border)] bg-[var(--rht-surface)]">
        <div className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-12 gap-12">
          <div className="md:col-span-5 space-y-4">
            <Link to="/" className="text-xl font-display font-semibold tracking-tight text-[var(--rht-text)]">
              {siteSettings.siteName}
            </Link>
            <p className="text-sm text-[var(--rht-text-muted)] max-w-md leading-relaxed">
              {founderProfile.tagline ||
                'Parent holding company and multi-brand entrepreneurial ecosystem.'}
            </p>
            {siteSettings.contactEmail && (
              <a
                href={`mailto:${siteSettings.contactEmail}`}
                className="inline-block text-sm text-[var(--rht-accent)] hover:underline"
              >
                {siteSettings.contactEmail}
              </a>
            )}
          </div>

          <div className="md:col-span-3 space-y-3">
            <h2 className="text-xs font-medium tracking-wider text-[var(--rht-text-muted)]">Ecosystem</h2>
            <ul className="space-y-2.5 text-sm">
              {footerLinks.map((item) => (
                <li key={item.id}>
                  <Link
                    to={sanitizeUrl(item.href) || '/'}
                    className="text-[var(--rht-text-muted)] hover:text-[var(--rht-text)] transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {siteSettings.theme.footerShowBrands && (
            <div className="md:col-span-4 space-y-3">
              <h2 className="text-xs font-medium tracking-wider text-[var(--rht-text-muted)]">
                Operating Brands
              </h2>
              <ul className="space-y-2.5 text-sm">
                {publishedBrands.map((brand) => (
                  <li key={brand.id} className="flex items-center justify-between gap-3">
                    <Link
                      to={`/ventures/brands/${brand.slug}`}
                      className="text-[var(--rht-text-muted)] hover:text-[var(--rht-text)] transition-colors inline-flex items-center gap-2"
                    >
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ backgroundColor: brand.theme.accent }}
                        aria-hidden="true"
                      />
                      {brand.name}
                    </Link>
                    <span className="text-xs text-[var(--rht-text-muted)]/70 truncate max-w-[140px]">
                      {brand.category}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="border-t border-[var(--rht-border)]">
          <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--rht-text-muted)]">
            <p>© {new Date().getFullYear()} {siteSettings.siteName} — All rights reserved.</p>
            <div className="flex items-center gap-6">
              <a href="/sitemap.xml" className="hover:text-[var(--rht-text)] transition-colors">
                Sitemap
              </a>
              <Link to="/admin" className="hover:text-[var(--rht-accent)] transition-colors">
                Admin Control Centre
              </Link>
            </div>
          </div>
        </div>
      </footer>
      )}
    </div>
  );
};
