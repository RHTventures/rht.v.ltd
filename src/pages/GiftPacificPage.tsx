import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Eye,
  Gift,
  Mail,
  Menu,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { useEcosystem } from '../context/EcosystemContext';
import type { BrandEntity } from '../types/cms';
import { sanitizeUrl } from '../utils/ecosystem';
import { SeoHead } from '../components/shared/SeoHead';
import { SafeImage } from '../components/shared/SafeImage';
import { resolveRelayTheme } from '../components/brand-template/brandTheme';
import { LightStream } from '../components/brand-template/LightStream';
import { BrandLogoMark } from '../components/brand-template/BrandLogoMark';
import { BrandFooter } from '../components/brand-template/BrandFooter';
import { GiftBoxCurator } from '../components/gift-pacific/GiftBoxCurator';
import { GiftProductModal } from '../components/gift-pacific/GiftProductModal';
import { GiftBagDrawer } from '../components/gift-pacific/GiftBagDrawer';
import {
  GIFT_CATEGORIES,
  GIFT_PACIFIC_CATALOG,
  GIFT_PACIFIC_FALLBACK_THEME,
  HERO_SHOWCASE_SLIDES,
  addCustomBoxToBag,
  addProductToBag,
  computeBagTotals,
  filterGiftCatalog,
  formatBdtPrice,
  removeBagEntry,
  updateBagQuantity,
  type CustomGiftBoxDraft,
  type GiftBagEntry,
  type GiftCategoryId,
  type GiftProduct,
} from '../components/gift-pacific/giftPacificCatalog';

const SERIF_STYLE: React.CSSProperties = {
  fontFamily: "'Cormorant Garamond', Georgia, serif",
};

const GIFT_PACIFIC_FALLBACK_BRAND: BrandEntity = {
  id: 'gift-pacific-fallback',
  slug: 'gift-pacific',
  name: 'Gift Pacific',
  tagline: 'Jewellery Gifting, Made Simple!',
  category: 'E-Commerce',
  description:
    "Gift Pacific is a gifting store that helps you find something thoughtful for the people who matter. Whether it's a single present, a ready-made gift box, or a combo you put together yourself, we want choosing and sending a gift to feel easy. Where a product can be personalized, you'll see the options on its page.",
  mission: 'To make sure the gift is actually a gift!',
  vision: 'To Become a Pioneer in Gift Industry of Bangladesh',
  story: '',
  contactEmail: 'rahatiqbal420@gmail.com',
  websiteUrl: '',
  logoText: 'GP',
  theme: {
    ...GIFT_PACIFIC_FALLBACK_THEME,
    displayFont: 'Cormorant Garamond',
    bodyFont: 'Outfit',
  },
  offerings: [
    {
      id: 'gp-off-1',
      title: 'Single Fine Jewellery Presents',
      category: 'Fine Jewellery',
      description: 'Signature brushed-vermeil pendants, signet rings, and freshwater pearl drops.',
    },
    {
      id: 'gp-off-2',
      title: 'Ready-Made Presentation Boxes',
      category: 'Ready-Made Boxes',
      description: 'Pre-curated silk-lined olive and obsidian hampers ready for immediate dispatch.',
    },
    {
      id: 'gp-off-3',
      title: 'Bespoke Combos & Personalization',
      category: 'Personalized',
      description: 'Custom 3-piece box curation with engraving and hand-lettered ivory cotton cards.',
    },
  ],
  socialLinks: [],
  gallery: [],
  customSections: [],
  status: 'published',
  sortOrder: 2,
  createdAt: '',
  updatedAt: '',
};

const GIFTING_PILLARS = [
  {
    index: '01',
    title: 'Thoughtful Curation',
    detail:
      'Every piece—from 18k brushed gold vermeil to botanical home scents—is vetted for lasting finish and quiet everyday wearability.',
  },
  {
    index: '02',
    title: 'Personalization on Request',
    detail:
      'Where a piece supports engraving, monogramming, or bespoke notes, the option lives directly on the item page with zero friction.',
  },
  {
    index: '03',
    title: 'Signature Presentation & Delivery',
    detail:
      'Arrives in our heritage olive or smoked obsidian rigid box with a complimentary ivory cotton card, ready to hand directly to someone who matters.',
  },
] as const;

export const GiftPacificPage: React.FC = () => {
  const { brands, projects, siteSettings, isStaff } = useEcosystem();
  const pageRef = useRef<HTMLDivElement | null>(null);

  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);
  const [selectedCategory, setSelectedCategory] = useState<GiftCategoryId>('all');
  const [inspectProduct, setInspectProduct] = useState<GiftProduct | null>(null);
  const [bag, setBag] = useState<GiftBagEntry[]>([]);
  const [bagOpen, setBagOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState<boolean>(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const liveBrand = useMemo(
    () =>
      brands.find(
        (b) => b.slug === 'gift-pacific' && (b.status === 'published' || isStaff)
      ),
    [brands, isStaff]
  );

  const activeBrand: BrandEntity = useMemo(() => {
    if (!liveBrand) return GIFT_PACIFIC_FALLBACK_BRAND;
    return {
      ...GIFT_PACIFIC_FALLBACK_BRAND,
      ...liveBrand,
      tagline: liveBrand.tagline?.trim() || GIFT_PACIFIC_FALLBACK_BRAND.tagline,
      description: liveBrand.description?.trim() || GIFT_PACIFIC_FALLBACK_BRAND.description,
      mission: liveBrand.mission?.trim() || GIFT_PACIFIC_FALLBACK_BRAND.mission,
      vision: liveBrand.vision?.trim() || GIFT_PACIFIC_FALLBACK_BRAND.vision,
      theme: {
        ...GIFT_PACIFIC_FALLBACK_THEME,
        ...(liveBrand.theme || {}),
      },
    };
  }, [liveBrand]);

  const otherBrands = useMemo(
    () =>
      brands
        .filter((b) => b.status === 'published' && b.slug !== 'gift-pacific')
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [brands]
  );

  const relatedProjects = useMemo(
    () =>
      projects.filter(
        (p) => p.brandSlug === 'gift-pacific' && (p.status === 'published' || isStaff)
      ),
    [projects, isStaff]
  );

  const resolvedTheme = useMemo(
    () => resolveRelayTheme(activeBrand.theme, siteSettings.theme),
    [activeBrand.theme, siteSettings.theme]
  );

  const filteredProducts = useMemo(
    () => filterGiftCatalog(GIFT_PACIFIC_CATALOG, selectedCategory),
    [selectedCategory]
  );

  const bagTotals = useMemo(() => computeBagTotals(bag), [bag]);
  const activeSlide = HERO_SHOWCASE_SLIDES[activeSlideIdx] || HERO_SHOWCASE_SLIDES[0];

  const safeWebsiteUrl = sanitizeUrl(activeBrand.websiteUrl);
  const safeEmail = activeBrand.contactEmail?.trim() || siteSettings.contactEmail || '';

  const handleQuickAddProduct = (
    product: GiftProduct,
    options?: { personalization?: string; giftNote?: string },
    openDrawer = false
  ) => {
    setBag((prev) => addProductToBag(prev, product, options));
    setRecentlyAddedId(product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((current) => (current === product.id ? null : current));
    }, 1500);
    if (openDrawer) {
      setBagOpen(true);
    }
  };

  const handleAddCustomBox = (draft: CustomGiftBoxDraft) => {
    setBag((prev) => addCustomBoxToBag(prev, draft));
    setBagOpen(true);
  };

  const handleUpdateBagQty = (entryId: string, delta: number) => {
    setBag((prev) => updateBagQuantity(prev, entryId, delta));
  };

  const handleRemoveBagEntry = (entryId: string) => {
    setBag((prev) => removeBagEntry(prev, entryId));
  };

  const handleClearBag = () => {
    setBag([]);
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      ref={pageRef}
      data-brand-theme="gift-pacific"
      data-brand-layout="gift-pacific-atelier"
      style={{
        ...(resolvedTheme.cssVars as React.CSSProperties),
        backgroundColor: 'var(--relay-bg)',
        backgroundImage: resolvedTheme.isLight
          ? 'radial-gradient(ellipse 80% 50% at 22% -5%, color-mix(in srgb, var(--relay-accent) 10%, transparent), transparent 62%)'
          : 'radial-gradient(ellipse 80% 52% at 22% -6%, color-mix(in srgb, var(--relay-accent) 12%, transparent), transparent 64%), radial-gradient(ellipse 60% 42% at 84% 24%, color-mix(in srgb, var(--relay-accent) 7%, transparent), transparent 62%)',
        color: 'var(--relay-text)',
        fontFamily: 'var(--relay-body-font)',
        colorScheme: resolvedTheme.isLight ? 'light' : 'dark',
      }}
      className="relay-brand-root relative min-h-screen overflow-x-clip transition-colors duration-500"
    >
      <SeoHead
        seo={activeBrand.seo}
        fallbackTitle={`${activeBrand.name} — Curated Gifting & Jewellery · RHT Ventures Ltd.`}
        fallbackDescription={activeBrand.description}
        jsonLd={{
          '@type': 'Store',
          name: activeBrand.name,
          description: activeBrand.description,
          parentOrganization: {
            '@type': 'Organization',
            name: 'RHT Ventures Ltd.',
          },
          url: safeWebsiteUrl || undefined,
        }}
      />

      {/* Exact signature flowing volumetric background rays preserved from the brand theme */}
      <LightStream
        key="stream-gift-pacific"
        containerRef={pageRef}
        accentHex={resolvedTheme.accent}
        isLight={resolvedTheme.isLight}
      />

      {/* Minimal 3-Zone Top Header */}
      <header
        className="fixed top-0 inset-x-0 z-40 transition-all duration-300 border-b"
        style={{
          backgroundColor: scrolled
            ? 'color-mix(in srgb, var(--relay-surface) 88%, transparent)'
            : 'color-mix(in srgb, var(--relay-bg) 72%, transparent)',
          borderColor: scrolled
            ? 'rgba(244, 245, 247, 0.14)'
            : 'rgba(244, 245, 247, 0.08)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
        }}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 h-16 lg:h-[72px] flex items-center justify-between gap-4">
          {/* Left Zone: Brand Identity */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-3 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F4F5F7] rounded"
          >
            <BrandLogoMark brand={activeBrand} size="sm" />
            <span
              style={SERIF_STYLE}
              className="text-xl font-medium tracking-[0.01em] text-[#F4F5F7] whitespace-nowrap"
            >
              {activeBrand.name}
            </span>
          </a>

          {/* Center Zone: Clean Single-Line Navigation */}
          <nav
            aria-label="Gift Pacific navigation"
            className="hidden md:flex items-center gap-7 text-sm"
          >
            <Link
              to="/ventures/brands"
              className="inline-flex items-center gap-1.5 text-[#D5D9D0] hover:text-[#F4F5F7] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              All brands
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('collections')}
              className="text-[#D5D9D0] hover:text-[#F4F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Collections
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('curator')}
              className="text-[#D5D9D0] hover:text-[#F4F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Box Studio
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('mandate')}
              className="text-[#D5D9D0] hover:text-[#F4F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Philosophy
            </button>
          </nav>

          {/* Right Zone: Primary Gift Bag Action + Mobile Menu Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              data-testid="gift-bag-trigger"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-transform duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F5F7]"
              style={{
                backgroundColor: '#F4F5F7',
                color: '#201F1F',
              }}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Gift Bag</span>
              <span
                data-testid="gift-bag-count"
                className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#201F1F] text-[#F4F5F7] text-[11px] leading-none"
              >
                {bagTotals.itemCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden w-9 h-9 rounded-lg border border-white/15 inline-flex items-center justify-center text-[#F4F5F7]"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Panel */}
        {mobileMenuOpen && (
          <div
            className="md:hidden border-t px-5 py-4 space-y-3"
            style={{
              backgroundColor: 'rgba(32, 31, 31, 0.96)',
              borderColor: 'rgba(244, 245, 247, 0.12)',
            }}
          >
            <Link
              to="/ventures/brands"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 py-2 text-sm text-[#D5D9D0] hover:text-[#F4F5F7]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to All Brands
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('collections')}
              className="block w-full text-left py-2 text-sm text-[#F4F5F7]"
            >
              Curated Collections
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('curator')}
              className="block w-full text-left py-2 text-sm text-[#F4F5F7]"
            >
              Interactive Box Studio
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('mandate')}
              className="block w-full text-left py-2 text-sm text-[#F4F5F7]"
            >
              Gifting Philosophy
            </button>
          </div>
        )}
      </header>

      <main id="top" className="relative z-10">
        {/* SECTION 1: Editorial Split-Stage E-Commerce Hero */}
        <section className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 pt-28 pb-16 lg:pt-32 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Editorial Column (7 cols) */}
            <div className="lg:col-span-7 space-y-7">
              <p className="text-xs font-mono-tabular tracking-[0.14em] text-[#DDE2D5]">
                {activeBrand.category} · Curated Consumer Gifting · RHT Ventures Ltd.
              </p>

              <div className="space-y-4">
                <h1
                  style={{
                    ...SERIF_STYLE,
                    fontSize: 'clamp(3.15rem, 6vw, 5.35rem)',
                  }}
                  className="font-normal tracking-[-0.025em] leading-[0.98] text-[#F4F5F7] text-balance"
                >
                  {activeBrand.name}
                </h1>
                <p
                  style={SERIF_STYLE}
                  className="text-2xl sm:text-3xl italic font-normal text-[#E5E9DF] leading-snug"
                >
                  {activeBrand.tagline}
                </p>
              </div>

              <p className="text-sm sm:text-base leading-[1.75] text-[#DFE4D8] max-w-xl [text-shadow:0_1px_14px_rgba(24,25,18,0.55)]">
                {activeBrand.description}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => scrollToSection('collections')}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold transition-transform duration-200 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F5F7]"
                  style={{
                    backgroundColor: '#F4F5F7',
                    color: '#201F1F',
                  }}
                >
                  Explore Curations
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('curator')}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-medium border transition-colors whitespace-nowrap cursor-pointer hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F5F7]"
                  style={{
                    backgroundColor: 'rgba(32, 31, 31, 0.62)',
                    borderColor: 'rgba(244, 245, 247, 0.24)',
                    color: '#F4F5F7',
                  }}
                >
                  <Gift className="w-4 h-4" aria-hidden="true" />
                  Compose a Gift Box
                </button>
              </div>

              {/* Clean Architectural Hairline Strip (No Boxes / No Pills) */}
              <div
                className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-7 border-t"
                style={{ borderColor: 'rgba(244, 245, 247, 0.16)' }}
              >
                <div>
                  <p className="text-xs font-mono-tabular text-[#C7CDC0]">01 · Single Presents</p>
                  <p className="text-sm text-[#F4F5F7] mt-1">
                    Fine jewellery &amp; home keepsakes
                  </p>
                </div>
                <div>
                  <p className="text-xs font-mono-tabular text-[#C7CDC0]">02 · Ready-Made Boxes</p>
                  <p className="text-sm text-[#F4F5F7] mt-1">
                    Silk-lined &amp; ribboned to send
                  </p>
                </div>
                <div>
                  <p className="text-xs font-mono-tabular text-[#C7CDC0]">03 · Custom Combos</p>
                  <p className="text-sm text-[#F4F5F7] mt-1">
                    3-piece studio &amp; engraving
                  </p>
                </div>
              </div>
            </div>

            {/* Right Interactive Studio Showcase Frame (5 cols) */}
            <div className="lg:col-span-5">
              <div
                className="p-3 sm:p-4 rounded-2xl border"
                style={{
                  backgroundColor: 'rgba(32, 31, 31, 0.84)',
                  borderColor: 'rgba(244, 245, 247, 0.16)',
                  backdropFilter: 'blur(14px)',
                  WebkitBackdropFilter: 'blur(14px)',
                }}
              >
                <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#161616]">
                  <SafeImage
                    src={activeSlide.imageUrl}
                    alt={activeSlide.imageAlt}
                    className="w-full h-full object-cover transition-opacity duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 bg-gradient-to-t from-[#141414]/92 via-[#141414]/45 to-transparent">
                    <div className="flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono-tabular tracking-[0.12em] text-[#D8DDD0]">
                          0{activeSlideIdx + 1} / 0{HERO_SHOWCASE_SLIDES.length} · Atelier Edit
                        </p>
                        <p className="text-sm sm:text-base font-medium text-[#F4F5F7] mt-0.5 truncate">
                          {activeSlide.caption}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3-Segment Studio Switcher */}
                <div
                  className="grid grid-cols-3 gap-2 mt-3"
                  role="tablist"
                  aria-label="Featured gift showcase"
                >
                  {HERO_SHOWCASE_SLIDES.map((slide, idx) => {
                    const isCurrent = idx === activeSlideIdx;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        onClick={() => setActiveSlideIdx(idx)}
                        className="px-3 py-2.5 rounded-lg text-xs font-medium transition-colors text-center truncate cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F5F7]"
                        style={{
                          backgroundColor: isCurrent
                            ? '#F4F5F7'
                            : 'rgba(244, 245, 247, 0.05)',
                          color: isCurrent ? '#201F1F' : '#D5D9D0',
                        }}
                      >
                        {slide.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Curated Gift Collections */}
        <section
          id="collections"
          aria-labelledby="collections-heading"
          className="border-t"
          style={{ borderColor: 'rgba(244, 245, 247, 0.14)' }}
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-20 lg:py-28">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 lg:mb-12">
              <div className="space-y-3 max-w-xl">
                <p className="text-xs font-mono-tabular tracking-[0.14em] text-[#D8DDD0]">
                  01 · Curated Collections
                </p>
                <h2
                  id="collections-heading"
                  style={SERIF_STYLE}
                  className="text-3xl sm:text-5xl font-normal tracking-[-0.02em] leading-[1.06] text-[#F4F5F7] text-balance"
                >
                  Signature presents &amp; ready-made gift boxes
                </h2>
              </div>

              {/* Clean Segmented Category Filter — stays single-row on desktop */}
              <div
                role="tablist"
                aria-label="Filter gift collections by category"
                className="flex flex-wrap lg:flex-nowrap items-center gap-1.5 p-1.5 rounded-xl border shrink-0"
                style={{
                  backgroundColor: 'rgba(32, 31, 31, 0.86)',
                  borderColor: 'rgba(244, 245, 247, 0.14)',
                }}
              >
                {GIFT_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat.id)}
                      className="px-3 py-2 rounded-lg text-xs sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F5F7]"
                      style={{
                        backgroundColor: active ? '#F4F5F7' : 'transparent',
                        color: active ? '#201F1F' : '#D5D9D0',
                      }}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Uniform 3-Column E-Commerce Product Grid */}
            <div
              data-testid="gift-catalog-grid"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
            >
              {filteredProducts.map((product) => {
                const isJustAdded = recentlyAddedId === product.id;
                return (
                  <article
                    key={product.id}
                    data-testid={`gift-product-${product.id}`}
                    className="group rounded-2xl border overflow-hidden flex flex-col transition-all duration-300 hover:border-white/30"
                    style={{
                      backgroundColor: 'rgba(32, 31, 31, 0.88)',
                      borderColor: 'rgba(244, 245, 247, 0.14)',
                    }}
                  >
                    {/* 4:3 Studio Product Photography */}
                    <button
                      type="button"
                      onClick={() => setInspectProduct(product)}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-[#151515] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F5F7]"
                      aria-label={`Inspect ${product.name}`}
                    >
                      <SafeImage
                        src={product.imageUrl}
                        alt={product.imageAlt}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </button>

                    {/* Clean Typographic Metadata + Purchase Controls */}
                    <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                      <div className="space-y-2.5">
                        <p className="text-xs font-mono-tabular tracking-[0.1em] text-[#BFC5B9]">
                          {product.categoryLabel} · {product.editionNote}
                        </p>

                        <div className="flex items-baseline justify-between gap-3">
                          <h3
                            style={SERIF_STYLE}
                            className="text-2xl font-normal text-[#F4F5F7] leading-snug"
                          >
                            {product.name}
                          </h3>
                          <span className="text-base font-mono-tabular font-medium text-[#F4F5F7] shrink-0">
                            {formatBdtPrice(product.priceBdt)}
                          </span>
                        </div>

                        <p className="text-sm leading-relaxed text-[#C7CCC0] line-clamp-2">
                          {product.summary}
                        </p>

                        {product.personalizable && (
                          <p className="inline-flex items-center gap-1.5 text-xs text-[#DCE5C4] pt-1">
                            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{product.personalizationHint || 'Personalization available'}</span>
                          </p>
                        )}
                      </div>

                      <div className="pt-4 border-t border-white/10 flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setInspectProduct(product)}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border text-xs sm:text-sm font-medium text-[#E5E9DF] hover:text-[#F4F5F7] hover:border-white/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          style={{
                            borderColor: 'rgba(244, 245, 247, 0.18)',
                            backgroundColor: 'rgba(244, 245, 247, 0.03)',
                          }}
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          Inspect
                        </button>

                        <button
                          type="button"
                          onClick={() => handleQuickAddProduct(product)}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                          style={{
                            backgroundColor: isJustAdded ? '#DCE5C4' : '#F4F5F7',
                            color: '#201F1F',
                          }}
                        >
                          {isJustAdded ? (
                            <>
                              <Check className="w-4 h-4" aria-hidden="true" />
                              Added to Bag
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                              Add to Bag
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 3: Interactive 3-Step Custom Gift Box Studio */}
        <GiftBoxCurator onAddCustomBox={handleAddCustomBox} />

        {/* SECTION 4: Gifting Philosophy, Live Brand Mandate & Direct Desk */}
        <section
          id="mandate"
          aria-labelledby="mandate-heading"
          className="border-t"
          style={{ borderColor: 'rgba(244, 245, 247, 0.14)' }}
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-20 lg:py-28 space-y-16">
            {/* 3-Column Hairline Gifting Craft Architecture */}
            <div className="space-y-10">
              <div className="max-w-2xl space-y-3">
                <p className="text-xs font-mono-tabular tracking-[0.14em] text-[#D8DDD0]">
                  03 · Gifting Philosophy
                </p>
                <h2
                  id="mandate-heading"
                  style={SERIF_STYLE}
                  className="text-3xl sm:text-5xl font-normal tracking-[-0.02em] leading-[1.06] text-[#F4F5F7] text-balance"
                >
                  Built so giving feels effortless from selection to unboxing
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {GIFTING_PILLARS.map((pillar) => (
                  <div
                    key={pillar.index}
                    className="p-6 sm:p-7 rounded-2xl border space-y-3"
                    style={{
                      backgroundColor: 'rgba(32, 31, 31, 0.84)',
                      borderColor: 'rgba(244, 245, 247, 0.14)',
                    }}
                  >
                    <p className="text-xs font-mono-tabular text-[#C7CDC0]">
                      {pillar.index} · Standard
                    </p>
                    <h3
                      style={SERIF_STYLE}
                      className="text-2xl font-normal text-[#F4F5F7]"
                    >
                      {pillar.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#CDD2C7]">
                      {pillar.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Brand Mission & Vision Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div
                className="lg:col-span-6 p-7 sm:p-9 rounded-2xl border space-y-3"
                style={{
                  backgroundColor: 'rgba(32, 31, 31, 0.88)',
                  borderColor: 'rgba(244, 245, 247, 0.14)',
                }}
              >
                <p className="text-xs font-mono-tabular tracking-[0.12em] text-[#BFC5B9]">
                  Brand Mission
                </p>
                <p
                  style={SERIF_STYLE}
                  className="text-2xl sm:text-3xl font-normal leading-snug text-[#F4F5F7]"
                >
                  &ldquo;
                  {(activeBrand.mission || '').replace(/^[\s"'“”]+|[\s"'“”]+$/g, '')}
                  &rdquo;
                </p>
              </div>

              <div
                className="lg:col-span-6 p-7 sm:p-9 rounded-2xl border space-y-3"
                style={{
                  backgroundColor: 'rgba(32, 31, 31, 0.86)',
                  borderColor: 'rgba(244, 245, 247, 0.14)',
                }}
              >
                <p className="text-xs font-mono-tabular tracking-[0.12em] text-[#BFC5B9]">
                  Long-Term Vision
                </p>
                <p
                  style={SERIF_STYLE}
                  className="text-2xl sm:text-3xl font-normal leading-snug text-[#F4F5F7]"
                >
                  {activeBrand.vision}
                </p>
              </div>
            </div>

            {/* Optional CMS Story */}
            {activeBrand.story && activeBrand.story.trim().length > 0 && (
              <div
                className="p-7 sm:p-9 rounded-2xl border space-y-3"
                style={{
                  backgroundColor: 'rgba(32, 31, 31, 0.82)',
                  borderColor: 'rgba(244, 245, 247, 0.12)',
                }}
              >
                <p className="text-xs font-mono-tabular tracking-[0.12em] text-[#BFC5B9]">
                  Brand Story
                </p>
                <p className="text-sm sm:text-base leading-relaxed text-[#D7DCD0] max-w-4xl whitespace-pre-line">
                  {activeBrand.story}
                </p>
              </div>
            )}

            {/* Linked Live Initiatives (rendered when Gift Pacific has published projects) */}
            {relatedProjects.length > 0 && (
              <div className="space-y-6">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-xs font-mono-tabular tracking-[0.14em] text-[#D8DDD0]">
                    Active Brand Initiatives
                  </p>
                  <span className="text-xs font-mono-tabular text-[#BFC5B9]">
                    {relatedProjects.length} live
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {relatedProjects.map((proj) => (
                    <div
                      key={proj.id}
                      className="p-6 rounded-2xl border space-y-2.5"
                      style={{
                        backgroundColor: 'rgba(32, 31, 31, 0.84)',
                        borderColor: 'rgba(244, 245, 247, 0.14)',
                      }}
                    >
                      <p className="text-xs font-mono-tabular text-[#BFC5B9]">
                        {proj.category} · {proj.year || 'Active'}
                      </p>
                      <h3
                        style={SERIF_STYLE}
                        className="text-2xl font-normal text-[#F4F5F7]"
                      >
                        {proj.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[#C9CEC2]">
                        {proj.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Direct Concierge & Corporate Gifting Desk */}
            <div
              className="rounded-2xl border overflow-hidden grid grid-cols-1 lg:grid-cols-12"
              style={{
                borderColor: 'rgba(244, 245, 247, 0.16)',
              }}
            >
              <div
                className="lg:col-span-7 p-8 sm:p-10 space-y-4"
                style={{ backgroundColor: 'rgba(32, 31, 31, 0.92)' }}
              >
                <p className="text-xs font-mono-tabular tracking-[0.14em] text-[#C7CDC0]">
                  Personal &amp; Corporate Gifting Desk
                </p>
                <h3
                  style={SERIF_STYLE}
                  className="text-3xl sm:text-4xl font-normal text-[#F4F5F7] leading-tight"
                >
                  Planning bespoke event favours or executive gift boxes?
                </h3>
                <p className="text-sm sm:text-base text-[#C9CEC2] leading-relaxed max-w-xl">
                  Connect directly with the Gift Pacific team for bulk corporate runs, custom ribbon
                  branding, or concierge assistance with a personalized order.
                </p>
              </div>

              <div
                className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-center gap-3.5"
                style={{ backgroundColor: '#F4F5F7', color: '#201F1F' }}
              >
                <Link
                  to="/contact?brand=gift-pacific"
                  className="inline-flex items-center justify-between gap-3 px-5 py-3.5 rounded-xl bg-[#201F1F] text-[#F4F5F7] text-sm font-medium hover:opacity-95 transition-opacity"
                >
                  <span>Start a Gifting Inquiry</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>

                {safeEmail && (
                  <a
                    href={`mailto:${safeEmail}`}
                    className="inline-flex items-center justify-between gap-3 px-5 py-3.5 rounded-xl border border-[#201F1F]/20 text-[#201F1F] text-sm font-medium hover:bg-[#201F1F]/5 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{safeEmail}</span>
                    </span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                )}

                {safeWebsiteUrl && (
                  <a
                    href={safeWebsiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-between gap-3 px-5 py-3.5 rounded-xl border border-[#201F1F]/20 text-[#201F1F] text-sm font-medium hover:bg-[#201F1F]/5 transition-colors"
                  >
                    <span>Visit Storefront</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <BrandFooter brand={activeBrand} otherBrands={otherBrands} />

      {/* Product Quick-Inspect & Personalization Modal */}
      <GiftProductModal
        product={inspectProduct}
        onClose={() => setInspectProduct(null)}
        onAddToBag={(product, opts) => handleQuickAddProduct(product, opts, true)}
      />

      {/* Slide-Over Gift Bag & Order Verification Drawer */}
      <GiftBagDrawer
        open={bagOpen}
        bag={bag}
        onClose={() => setBagOpen(false)}
        onUpdateQuantity={handleUpdateBagQty}
        onRemoveEntry={handleRemoveBagEntry}
        onClearBag={handleClearBag}
      />
    </div>
  );
};
