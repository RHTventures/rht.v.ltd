import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Download, Menu, X } from 'lucide-react';
import type { BrandEntity, SocialLink } from '../../types/cms';
import { downloadPermanentMediaFile, useResolvedMedia } from '../../lib/permanentMedia';
import { normalizeCvFilename } from '../../utils/cvDownload';
import { STARTER_ASSETS } from '../../data/starterData';
import { CV_PROFILE } from './BioCvContent';
import {
  buildBioNavGroups,
  buildBioSocialLinks,
  computeNotchOpticalState,
  computeNotchVanishProgress,
  formatFounderDisplayName,
  getFounderMonogram,
  type BioNavDropdownItem,
  type BioSocialPlatform,
} from './bioNavModel';

interface BioNavProps {
  founderName: string;
  location?: string;
  portraitUrl?: string | null;
  cvUrl?: string;
  cvFilename?: string;
  brands?: BrandEntity[];
  socialLinks?: SocialLink[];
  onScrollTo: (targetId: string) => void;
}

const SocialGlyph: React.FC<{ platform: BioSocialPlatform; className?: string }> = ({
  platform,
  className,
}) => {
  switch (platform) {
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM8.34 18.34H5.67V10.1h2.67v8.24ZM7 8.98a1.55 1.55 0 1 1 0-3.1 1.55 1.55 0 0 1 0 3.1Zm11.34 9.36h-2.66v-4.01c0-.96-.02-2.19-1.33-2.19-1.34 0-1.54 1.04-1.54 2.12v4.08h-2.66V10.1h2.56v1.13h.04c.36-.67 1.22-1.38 2.52-1.38 2.7 0 3.2 1.77 3.2 4.08v4.41Z" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M13.5 21v-8.2h2.76l.41-3.2H13.5V7.56c0-.93.26-1.56 1.59-1.56h1.7V3.14A22.8 22.8 0 0 0 14.32 3c-2.45 0-4.12 1.49-4.12 4.24V9.6H7.44v3.2h2.76V21h3.3Z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069ZM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0Zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881Z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
        </svg>
      );
  }
};

const ConcaveFilletLeft: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    width={24}
    height={24}
    aria-hidden="true"
    className={className}
    style={{ display: 'block', pointerEvents: 'none' }}
  >
    <path d="M0,0 L24,0 A24,24 0 0,0 0,24 Z" fill="var(--background)" />
  </svg>
);

const ConcaveFilletRight: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    width={24}
    height={24}
    aria-hidden="true"
    className={className}
    style={{ display: 'block', pointerEvents: 'none' }}
  >
    <path d="M24,0 L0,0 A24,24 0 0,1 24,24 Z" fill="var(--background)" />
  </svg>
);

export const BioNav: React.FC<BioNavProps> = ({
  founderName,
  portraitUrl,
  cvUrl,
  cvFilename,
  brands = [],
  socialLinks,
  onScrollTo,
}) => {
  const navigate = useNavigate();
  const headerRef = useRef<HTMLElement | null>(null);

  const [scrolled, setScrolled] = useState(false);
  const [notchesVanished, setNotchesVanished] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  const { resolvedUrl: resolvedPortrait } = useResolvedMedia(portraitUrl);

  const navGroups = useMemo(() => buildBioNavGroups(brands), [brands]);
  const displayName = useMemo(() => formatFounderDisplayName(founderName), [founderName]);
  const monogram = useMemo(() => getFounderMonogram(displayName), [displayName]);
  const socialItems = useMemo(
    () => buildBioSocialLinks(socialLinks, CV_PROFILE.linkedin),
    [socialLinks]
  );

  useEffect(() => {
    setAvatarFailed(false);
    setFallbackFailed(false);
  }, [resolvedPortrait, portraitUrl]);

  useEffect(() => {
    let rafId = 0;

    const updateScrollState = () => {
      rafId = 0;
      const y = window.scrollY;
      setScrolled(y > 24);
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      setScrollProgress(Math.max(0, Math.min(1, y / maxScroll)));

      const storyEl = document.getElementById('story');
      const profileTopDocumentY = storyEl
        ? y + storyEl.getBoundingClientRect().top
        : null;

      const vanish = mobileMenuOpen
        ? 0
        : computeNotchVanishProgress({
            scrollY: y,
            viewportHeight: window.innerHeight,
            profileTopDocumentY,
          });
      const optical = computeNotchOpticalState(vanish);
      const targetRoot =
        (headerRef.current?.closest('.bio-root') as HTMLElement | null) ?? headerRef.current;

      if (targetRoot) {
        targetRoot.style.setProperty('--bio-notch-vanish', optical.vanish.toFixed(4));
        targetRoot.style.setProperty('--bio-hero-expand', optical.heroExpand.toFixed(4));
        targetRoot.style.setProperty('--bio-bezel-opacity', optical.bezelOpacity.toFixed(4));
        targetRoot.style.setProperty('--bio-content-opacity', optical.contentOpacity.toFixed(4));
        targetRoot.style.setProperty('--bio-bezel-melt', optical.melt.toFixed(4));
      }

      setNotchesVanished(optical.contentOpacity <= 0.005);
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScrollState);
      }
    };

    updateScrollState();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!openMenuId && !mobileMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
        setMobileMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuId(null);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId, mobileMenuOpen]);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => setStatusMessage(null), 3600);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  const handleDownloadCv = async () => {
    if (downloading) return;
    const trimmedUrl = (cvUrl || '').trim();
    if (!trimmedUrl) {
      setStatusMessage('CV PDF has not been uploaded in Admin Dashboard yet.');
      return;
    }

    setDownloading(true);
    setStatusMessage(null);
    try {
      const targetFilename = normalizeCvFilename(cvFilename, founderName);
      const started = await downloadPermanentMediaFile(trimmedUrl, targetFilename);
      if (!started) {
        setStatusMessage('Unable to download CV PDF.');
      }
    } catch {
      setStatusMessage('Unable to download CV PDF right now.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDropdownItemSelect = (item: BioNavDropdownItem) => {
    setOpenMenuId(null);
    setMobileMenuOpen(false);
    if (item.kind === 'scroll') {
      onScrollTo(item.target);
    } else if (item.kind === 'route') {
      navigate(item.target);
    } else if (item.kind === 'download') {
      void handleDownloadCv();
    }
  };

  const useFallback = Boolean(
    STARTER_ASSETS.founderPortrait &&
      !fallbackFailed &&
      (!resolvedPortrait || avatarFailed)
  );
  const avatarSrc = useFallback ? STARTER_ASSETS.founderPortrait : resolvedPortrait;

  const vanishedClass = notchesVanished ? ' is-vanished' : '';

  return (
    <header
      ref={headerRef}
      className={`bio-colab-header${scrolled ? ' is-scrolled' : ''}${vanishedClass}`}
      data-testid="bio-top-nav"
    >
      {/* Unified composited upper bezel: upper border rail + left/right carved corner notches + 4 concave fillets */}
      <div
        className={`bio-colab-bezel-shell${vanishedClass}`}
        aria-hidden="true"
        data-testid="bio-upper-bezel"
      >
        <div className="bio-colab-bezel-rail" />
        <div className="bio-colab-bezel-left">
          <ConcaveFilletLeft className="bio-colab-fillet-right" />
          <ConcaveFilletLeft className="bio-colab-fillet-bottom" />
        </div>
        <div className="bio-colab-bezel-right">
          <ConcaveFilletRight className="bio-colab-fillet-left" />
          <ConcaveFilletRight className="bio-colab-fillet-bottom-right" />
        </div>
      </div>

      <div className="bio-colab-row">
        {/* Left: Symmetric Top-Left Brand Header aligned over the carved left bezel */}
        <div
          className={`bio-colab-notch${vanishedClass}`}
          aria-hidden={notchesVanished || undefined}
          data-testid="bio-left-corner-notch"
        >
          <button
            type="button"
            onClick={() => {
              setOpenMenuId(null);
              setMobileMenuOpen(false);
              onScrollTo('hero');
            }}
            className="bio-colab-brand-btn"
            aria-label={`${displayName} — scroll to top`}
          >
            <span className="bio-colab-avatar" aria-hidden="true">
              <span className="bio-colab-avatar-inner">
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt=""
                    loading="eager"
                    referrerPolicy="no-referrer"
                    onError={() => {
                      if (useFallback) {
                        setFallbackFailed(true);
                      } else {
                        setAvatarFailed(true);
                      }
                    }}
                  />
                ) : (
                  <span className="bio-colab-monogram">{monogram}</span>
                )}
              </span>
            </span>
            <span className="bio-colab-wordmark">{displayName}</span>
          </button>
        </div>

        {/* Center (Desktop): Floating Frosted Pill Navigation Bar */}
        <nav
          className="bio-colab-pill bio-nav-desktop"
          aria-label="Founder biography navigation"
        >
          {/* Subtle scroll-progress line embedded inside the bottom rim when scrolled */}
          <div
            aria-hidden="true"
            className="bio-colab-progress-track"
            style={{ opacity: scrolled ? 0.9 : 0 }}
          >
            <div
              className="bio-colab-progress-fill"
              style={{ transform: `scaleX(${scrollProgress})` }}
            />
          </div>

          <div className="bio-colab-links">
            {navGroups.map((group) => {
              const isOpen = openMenuId === group.id;
              return (
                <div
                  key={group.id}
                  className="bio-colab-dropdown-wrap"
                  onMouseEnter={() => {
                    if (openMenuId && openMenuId !== group.id) {
                      setOpenMenuId(group.id);
                    }
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    onClick={() => setOpenMenuId(isOpen ? null : group.id)}
                    className={`bio-colab-trigger${isOpen ? ' is-open' : ''}`}
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={`bio-colab-chevron${isOpen ? ' is-rotated' : ''}`}
                      aria-hidden="true"
                    />
                  </button>

                  {isOpen && (
                    <div
                      role="menu"
                      aria-label={`${group.label} navigation`}
                      className="bio-colab-menu"
                    >
                      {group.items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          role="menuitem"
                          onClick={() => handleDropdownItemSelect(item)}
                          className="bio-colab-menu-item"
                        >
                          <span className="bio-colab-menu-item-top">
                            <span className="bio-colab-menu-item-label">{item.label}</span>
                            {item.kind === 'route' && (
                              <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-65" aria-hidden="true" />
                            )}
                            {item.kind === 'download' && (
                              <Download className="w-3.5 h-3.5 shrink-0 opacity-75" aria-hidden="true" />
                            )}
                          </span>
                          {item.description && (
                            <span className="bio-colab-menu-item-desc">{item.description}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setOpenMenuId(null);
                onScrollTo('contact');
              }}
              className="bio-colab-trigger"
            >
              <span>Contact</span>
            </button>
          </div>
        </nav>

        {/* Right: Symmetric Top-Right Corner Header aligned over the carved right bezel */}
        <div
          className={`bio-colab-notch-right${vanishedClass}`}
          aria-hidden={notchesVanished || undefined}
          data-testid="bio-right-corner-menu"
        >
          {/* Desktop Right Corner Menu: Social Icons + Highlighted Download CV */}
          <div className="bio-colab-right-desktop">
            <div className="bio-colab-socials" role="group" aria-label="Social media profiles">
              {socialItems.map((item) => (
                <a
                  key={item.platform}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${item.label} profile`}
                  title={item.label}
                  className="bio-colab-social-btn"
                >
                  <SocialGlyph platform={item.platform} className="w-[15px] h-[15px]" />
                </a>
              ))}
            </div>

            <span className="bio-colab-right-divider" aria-hidden="true" />

            <button
              type="button"
              data-testid="download-cv-btn"
              disabled={downloading}
              onClick={() => void handleDownloadCv()}
              aria-label={downloading ? 'Downloading CV' : 'Download CV (PDF)'}
              className="bio-colab-cv-cta"
            >
              <Download className="w-[14px] h-[14px] shrink-0" aria-hidden="true" />
              <span>{downloading ? 'Saving…' : 'Download CV'}</span>
            </button>
          </div>

          {/* Mobile / Tablet Compact Controls inside the mirrored right carved notch */}
          <div className="bio-colab-right-mobile bio-nav-burger">
            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDownloadCv()}
              aria-label={downloading ? 'Downloading CV' : 'Download CV (PDF)'}
              className="bio-colab-cv-cta bio-colab-cv-cta--compact"
            >
              <Download className="w-[14px] h-[14px] shrink-0" aria-hidden="true" />
              <span>CV</span>
            </button>

            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="bio-colab-mobile-toggle"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{mobileMenuOpen ? 'Close' : 'Menu'}</span>
            </button>
          </div>

          {statusMessage && (
            <div role="status" className="bio-colab-toast">
              {statusMessage}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="bio-colab-mobile-drawer" role="dialog" aria-label="Mobile navigation">
          <div className="bio-colab-mobile-drawer-inner">
            {navGroups.map((group) => (
              <div key={group.id} className="bio-colab-mobile-group">
                <p className="bio-colab-mobile-group-label">{group.label}</p>
                <div className="bio-colab-mobile-group-links">
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleDropdownItemSelect(item)}
                      className="bio-colab-mobile-link"
                    >
                      <span>{item.label}</span>
                      {item.kind === 'route' && (
                        <ArrowUpRight className="w-3.5 h-3.5 opacity-65" aria-hidden="true" />
                      )}
                      {item.kind === 'download' && (
                        <Download className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div className="bio-colab-mobile-footer">
              <div className="bio-colab-mobile-actions">
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void handleDownloadCv();
                  }}
                  className="bio-colab-cv-cta"
                >
                  <Download className="w-[14px] h-[14px] shrink-0" aria-hidden="true" />
                  <span>{downloading ? 'Saving…' : 'Download CV'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onScrollTo('contact');
                  }}
                  className="bio-colab-mobile-contact-ghost"
                >
                  Contact
                </button>
              </div>

              <div className="bio-colab-mobile-socials" role="group" aria-label="Social media profiles">
                {socialItems.map((item) => (
                  <a
                    key={item.platform}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${item.label} profile`}
                    title={item.label}
                    className="bio-colab-social-btn"
                  >
                    <SocialGlyph platform={item.platform} className="w-[16px] h-[16px]" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
