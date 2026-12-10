import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  X,
} from 'lucide-react';
import { useEcosystem } from '../context/EcosystemContext';
import type { EnquiryItem } from '../types/cms';
import { validateEnquiryDraft } from '../utils/ecosystem';
import { resolveContactCloseAction } from '../utils/contactCloseNavigation';
import { hexToRgba, resolveContactChannels } from '../utils/contactChannelDetails';
import { SeoHead } from '../components/shared/SeoHead';

export const ContactPage: React.FC = () => {
  const {
    brands,
    corporateProfile,
    founderProfile,
    siteSettings,
    submitPublicEnquiry,
  } = useEcosystem();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const publishedBrands = useMemo(
    () => brands.filter((b) => b.status === 'published'),
    [brands]
  );

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState<EnquiryItem['category']>('general');
  const [brandSlug, setBrandSlug] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<{ subject: string; email: string } | null>(
    null
  );

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    const queryBrand = searchParams.get('brand');
    if (queryBrand) {
      setBrandSlug(queryBrand);
      setCategory('brand');
    }
  }, [searchParams]);

  const channels = useMemo(
    () =>
      resolveContactChannels({
        siteEmail: siteSettings.contactEmail,
        corporateEmail: corporateProfile.contactEmail,
        founderEmail: founderProfile.contactEmail,
        corporateLocation: corporateProfile.location,
        founderLocation: founderProfile.location,
      }),
    [
      siteSettings.contactEmail,
      corporateProfile.contactEmail,
      founderProfile.contactEmail,
      corporateProfile.location,
      founderProfile.location,
    ]
  );

  const activeAccent = siteSettings.theme.accentColor || '#C8A97E';
  const spotlightColorStrong = hexToRgba(activeAccent, 0.25);
  const spotlightColorSoft = hexToRgba(activeAccent, 0.09);
  const traceGlowColor = hexToRgba(activeAccent, 0.48);
  const wordmarkTint = hexToRgba(activeAccent, 0.18);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const validationError = validateEnquiryDraft({ name, email, subject, message });
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await submitPublicEnquiry({
        name: name.trim(),
        email: email.trim(),
        category,
        brandSlug: brandSlug || undefined,
        subject: subject.trim(),
        message: message.trim(),
        honeypot,
      });
      setSubmittedRef({ subject: subject.trim(), email: email.trim() });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to submit enquiry right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    const state = window.history.state as { idx?: unknown } | null;
    const historyIdx = typeof state?.idx === 'number' ? state.idx : null;
    const action = resolveContactCloseAction({
      historyIdx,
      historyLength: window.history.length,
      referrerUrl: document.referrer,
      currentOrigin: window.location.origin,
      currentPathname: window.location.pathname,
    });

    if (action.kind === 'history-back') {
      navigate(-1);
    } else {
      navigate(action.path, { replace: true });
    }
  };

  const showBrandSelect =
    publishedBrands.length > 0 && (category === 'brand' || Boolean(brandSlug));

  return (
    <div className="relative isolate min-h-[calc(100svh-65px)] overflow-hidden bg-[var(--rht-bg)] text-[var(--rht-text)]">
      <SeoHead
        fallbackTitle={`Contact — ${siteSettings.siteName}`}
        fallbackDescription="Get in touch with RHT Ventures Ltd. for strategic partnerships, operating brand inquiries, advisory mandates, or direct correspondence."
      />

      {/* Atmospheric top-center ambient glow synced to the active theme color */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] -z-10"
        style={{
          background: `radial-gradient(64% 58% at 50% 0%, ${spotlightColorStrong} 0%, ${spotlightColorSoft} 44%, rgba(7, 8, 10, 0) 82%)`,
        }}
      />

      {/* Left & right delicate architectural trace lines framing the upper stage */}
      <svg
        aria-hidden="true"
        viewBox="0 0 260 190"
        fill="none"
        className="pointer-events-none hidden md:block absolute top-10 lg:top-12 left-0 w-44 lg:w-64 h-auto opacity-85 -z-10"
      >
        <defs>
          <linearGradient id="rht-trace-left" x1="0" y1="0" x2="220" y2="145" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F4F5F7" stopOpacity="0.65" />
            <stop offset="52%" stopColor={activeAccent} stopOpacity="0.45" />
            <stop offset="100%" stopColor="#98A0AE" stopOpacity="0.12" />
          </linearGradient>
        </defs>
        <path
          d="M-10 18 L56 122 C63 132 72 136 86 136 L220 136"
          stroke="url(#rht-trace-left)"
          strokeWidth="1.25"
        />
        <circle cx="224" cy="136" r="3.25" stroke={traceGlowColor} strokeWidth="1.2" />
        <path
          d="M12 0 L66 84 C72 93 80 96 92 96 L112 96"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1"
        />
        <circle cx="116" cy="96" r="2.75" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 260 190"
        fill="none"
        className="pointer-events-none hidden md:block absolute top-16 lg:top-20 right-0 w-44 lg:w-64 h-auto opacity-85 -z-10"
      >
        <defs>
          <linearGradient id="rht-trace-right" x1="260" y1="150" x2="35" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F4F5F7" stopOpacity="0.6" />
            <stop offset="48%" stopColor={activeAccent} stopOpacity="0.4" />
            <stop offset="100%" stopColor="#98A0AE" stopOpacity="0.14" />
          </linearGradient>
        </defs>
        <path
          d="M270 164 L182 44 C175 35 166 32 154 32 L38 32"
          stroke="url(#rht-trace-right)"
          strokeWidth="1.25"
        />
        <circle cx="34" cy="32" r="3.25" stroke={traceGlowColor} strokeWidth="1.2" />
        <path
          d="M270 112 L212 80 C204 76 196 74 186 74 L92 74"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1"
        />
        <circle cx="88" cy="74" r="2.75" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      </svg>

      {/* Top-right close button returning user cleanly to their previous page */}
      <div className="relative z-20 max-w-7xl mx-auto px-6 lg:px-10 pt-5 lg:pt-6 flex justify-end">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close inquire page and return to previous page"
          data-testid="contact-close-btn"
          className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-white/12 bg-[#0D0F14]/88 backdrop-blur-md text-xs font-medium tracking-wide text-[var(--rht-text)] hover:border-[var(--rht-accent)] hover:text-[var(--rht-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rht-accent)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <X className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Close</span>
        </button>
      </div>

      <section className="relative max-w-6xl mx-auto px-6 lg:px-10 pt-2 pb-20 lg:pb-24">
        {/* Oversized sculpted backdrop wordmark anchoring the upper spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none text-center -mt-4 sm:-mt-6 -mb-5 sm:-mb-10 lg:-mb-14 overflow-hidden"
        >
          <span
            className="inline-block font-display font-bold uppercase tracking-[-0.025em] leading-[0.86] text-[clamp(4.1rem,15vw,10.25rem)] bg-clip-text text-transparent"
            style={{
              backgroundImage: `linear-gradient(180deg, rgba(244,245,247,0.22) 0%, ${wordmarkTint} 52%, rgba(7,8,10,0) 94%)`,
            }}
          >
            CONTACT
          </span>
        </div>

        {/* Two-column editorial split matching the attached UI reference */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-stretch">
          {/* Left Column: Eyebrow badge, headline, lead, and 3 interactive channel cards */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-white/12 bg-[#0F1219]/92 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                <span className="w-5 h-5 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center">
                  <HelpCircle className="w-3 h-3 text-[var(--rht-accent)]" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium tracking-wide text-[#E6E8ED]">
                  Contact
                </span>
              </div>

              <h1 className="font-display text-4xl sm:text-[46px] font-medium tracking-[-0.03em] leading-[1.06] text-[var(--rht-text)]">
                Get in touch
              </h1>

              <p className="text-sm sm:text-[15px] text-[var(--rht-text-muted)] leading-relaxed max-w-sm">
                Have questions about strategic partnerships, portfolio brands, or advisory mandates? Reach the {siteSettings.siteName} desk directly.
              </p>
            </div>

            {/* 3 Stacked Contact Channel Cards */}
            <div className="space-y-3">
              {/* Email us */}
              <a
                href={channels.mailtoHref}
                data-testid="contact-card-email"
                className="group flex items-center justify-between gap-4 p-4 sm:p-[18px] rounded-2xl border border-white/[0.09] bg-[#0D0F14]/92 hover:border-[var(--rht-accent)]/45 hover:bg-[#13161E]/95 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rht-accent)]"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="w-11 h-11 rounded-xl border border-white/[0.1] bg-[#14171F] flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                    <Mail
                      className="w-4 h-4 text-[#E6E8ED] group-hover:text-[var(--rht-accent)] transition-colors"
                      aria-hidden="true"
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-[var(--rht-text)] leading-snug">
                      Email us
                    </p>
                    <p className="text-xs sm:text-[13px] text-[var(--rht-text-muted)] truncate mt-0.5">
                      {channels.email}
                    </p>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className="w-9 h-9 rounded-full bg-white/[0.06] border border-white/[0.08] group-hover:bg-[var(--rht-accent)] group-hover:border-[var(--rht-accent)] flex items-center justify-center shrink-0 transition-colors duration-200"
                >
                  <ArrowUpRight className="w-4 h-4 text-[#D8DCE3] group-hover:text-[#07080A] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </a>

              {/* Call us */}
              <a
                href={channels.telHref}
                data-testid="contact-card-phone"
                className="group flex items-center justify-between gap-4 p-4 sm:p-[18px] rounded-2xl border border-white/[0.09] bg-[#0D0F14]/92 hover:border-[var(--rht-accent)]/45 hover:bg-[#13161E]/95 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rht-accent)]"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="w-11 h-11 rounded-xl border border-white/[0.1] bg-[#14171F] flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                    <Phone
                      className="w-4 h-4 text-[#E6E8ED] group-hover:text-[var(--rht-accent)] transition-colors"
                      aria-hidden="true"
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-[var(--rht-text)] leading-snug">
                      Call us
                    </p>
                    <p className="text-xs sm:text-[13px] text-[var(--rht-text-muted)] tabular-nums truncate mt-0.5">
                      {channels.phone}
                    </p>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className="w-9 h-9 rounded-full bg-white/[0.06] border border-white/[0.08] group-hover:bg-[var(--rht-accent)] group-hover:border-[var(--rht-accent)] flex items-center justify-center shrink-0 transition-colors duration-200"
                >
                  <ArrowUpRight className="w-4 h-4 text-[#D8DCE3] group-hover:text-[#07080A] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </a>

              {/* Our location */}
              <a
                href={channels.mapsHref}
                target="_blank"
                rel="noreferrer"
                data-testid="contact-card-location"
                className="group flex items-center justify-between gap-4 p-4 sm:p-[18px] rounded-2xl border border-white/[0.09] bg-[#0D0F14]/92 hover:border-[var(--rht-accent)]/45 hover:bg-[#13161E]/95 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rht-accent)]"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="w-11 h-11 rounded-xl border border-white/[0.1] bg-[#14171F] flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                    <MapPin
                      className="w-4 h-4 text-[#E6E8ED] group-hover:text-[var(--rht-accent)] transition-colors"
                      aria-hidden="true"
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-[var(--rht-text)] leading-snug">
                      Our location
                    </p>
                    <p className="text-xs sm:text-[13px] text-[var(--rht-text-muted)] truncate mt-0.5">
                      {channels.location}
                    </p>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className="w-9 h-9 rounded-full bg-white/[0.06] border border-white/[0.08] group-hover:bg-[var(--rht-accent)] group-hover:border-[var(--rht-accent)] flex items-center justify-center shrink-0 transition-colors duration-200"
                >
                  <ArrowUpRight className="w-4 h-4 text-[#D8DCE3] group-hover:text-[#07080A] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </a>
            </div>
          </div>

          {/* Right Column: Frosted dark double-bezel form matching the UI reference */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="flex-1 rounded-2xl p-3 sm:p-4 border border-white/[0.11] bg-[#0B0D12]/88 backdrop-blur-2xl shadow-[0_28px_80px_-22px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.08)] flex flex-col">
              {submittedRef ? (
                <div
                  data-testid="contact-success-panel"
                  className="flex-1 flex flex-col items-center justify-center py-14 px-6 text-center space-y-5 rounded-xl bg-[#111319]/90 border border-white/[0.07]"
                >
                  <CheckCircle2 className="w-11 h-11 text-[var(--rht-accent)]" aria-hidden="true" />
                  <h2 className="font-display text-2xl font-medium text-[var(--rht-text)]">
                    Enquiry Logged Successfully
                  </h2>
                  <p className="text-sm text-[var(--rht-text-muted)] max-w-md leading-relaxed">
                    Thank you. Your message regarding{' '}
                    <span className="text-[var(--rht-text)]">"{submittedRef.subject}"</span> has been recorded for executive review. Updates will be sent to{' '}
                    <span className="text-[var(--rht-text)]">{submittedRef.email}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedRef(null)}
                    className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-white/15 bg-white/[0.05] text-xs font-medium text-[var(--rht-text)] hover:border-[var(--rht-accent)] hover:text-[var(--rht-accent)] transition-colors cursor-pointer"
                  >
                    Submit Another Enquiry
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="flex-1 flex flex-col gap-2.5"
                  noValidate
                >
                  {/* Invisible honeypot field for spam mitigation */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="rht-website-field">Website</label>
                    <input
                      id="rht-website-field"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  {/* Name */}
                  <div className="rounded-xl bg-[#111319]/95 border border-white/[0.08] focus-within:border-[var(--rht-accent)]/70 transition-colors">
                    <label htmlFor="enq-name" className="sr-only">
                      Full Name
                    </label>
                    <input
                      id="enq-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Name"
                      className="w-full px-4 py-3.5 bg-transparent text-sm text-[var(--rht-text)] placeholder:text-[#7C8494] focus:outline-none"
                    />
                  </div>

                  {/* Email */}
                  <div className="rounded-xl bg-[#111319]/95 border border-white/[0.08] focus-within:border-[var(--rht-accent)]/70 transition-colors">
                    <label htmlFor="enq-email" className="sr-only">
                      Email Address
                    </label>
                    <input
                      id="enq-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email"
                      className="w-full px-4 py-3.5 bg-transparent text-sm text-[var(--rht-text)] placeholder:text-[#7C8494] focus:outline-none"
                    />
                  </div>

                  {/* Subject & Enquiry Desk */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-[#111319]/95 border border-white/[0.08] focus-within:border-[var(--rht-accent)]/70 transition-colors">
                      <label htmlFor="enq-subject" className="sr-only">
                        Subject
                      </label>
                      <input
                        id="enq-subject"
                        type="text"
                        required
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Subject"
                        className="w-full px-4 py-3.5 bg-transparent text-sm text-[var(--rht-text)] placeholder:text-[#7C8494] focus:outline-none"
                      />
                    </div>

                    <div className="relative rounded-xl bg-[#111319]/95 border border-white/[0.08] focus-within:border-[var(--rht-accent)]/70 transition-colors">
                      <label htmlFor="enq-category" className="sr-only">
                        Enquiry Desk
                      </label>
                      <select
                        id="enq-category"
                        aria-label="Enquiry Desk"
                        value={category}
                        onChange={(e) => setCategory(e.target.value as EnquiryItem['category'])}
                        className="w-full h-full appearance-none pl-4 pr-10 py-3.5 bg-[#111319] rounded-xl text-sm text-[#C8CED9] focus:outline-none cursor-pointer"
                      >
                        <option value="general">General Executive Enquiry</option>
                        <option value="partnership">Strategic Partnership</option>
                        <option value="investment">Venture / Capital Dialogue</option>
                        <option value="brand">Specific Portfolio Brand</option>
                        <option value="media">Media & Speaking</option>
                      </select>
                      <ChevronDown
                        className="w-4 h-4 text-[#7C8494] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  {/* Optional Portfolio Brand selector (visible when Brand category or ?brand= deep link is active) */}
                  {showBrandSelect && (
                    <div className="relative rounded-xl bg-[#111319]/95 border border-white/[0.08] focus-within:border-[var(--rht-accent)]/70 transition-colors">
                      <label htmlFor="enq-brand" className="sr-only">
                        Portfolio Brand
                      </label>
                      <select
                        id="enq-brand"
                        aria-label="Portfolio Brand"
                        value={brandSlug}
                        onChange={(e) => setBrandSlug(e.target.value)}
                        className="w-full appearance-none pl-4 pr-10 py-3.5 bg-[#111319] rounded-xl text-sm text-[#C8CED9] focus:outline-none cursor-pointer"
                      >
                        <option value="">RHT Ventures Ltd. (Parent Company)</option>
                        {publishedBrands.map((b) => (
                          <option key={b.id} value={b.slug}>
                            {b.name} — {b.category}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="w-4 h-4 text-[#7C8494] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                    </div>
                  )}

                  {/* Message */}
                  <div className="flex-1 flex flex-col rounded-xl bg-[#111319]/95 border border-white/[0.08] focus-within:border-[var(--rht-accent)]/70 transition-colors">
                    <label htmlFor="enq-message" className="sr-only">
                      Message
                    </label>
                    <textarea
                      id="enq-message"
                      rows={7}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Message"
                      className="w-full flex-1 px-4 py-3.5 bg-transparent text-sm text-[var(--rht-text)] placeholder:text-[#7C8494] focus:outline-none resize-y min-h-[178px]"
                    />
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="px-4 py-3 rounded-xl border border-red-500/35 bg-red-500/10 text-xs text-red-200"
                    >
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    data-testid="contact-submit-btn"
                    className="w-full h-13 inline-flex items-center justify-center px-6 rounded-xl bg-[var(--rht-accent)] hover:bg-[var(--rht-accent-hover)] text-[#07080A] text-sm font-semibold tracking-[0.01em] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_12px_30px_-10px_rgba(200,169,126,0.45)] disabled:opacity-50 transition-all duration-200 cursor-pointer"
                  >
                    {submitting ? 'Submitting...' : 'Submit'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
