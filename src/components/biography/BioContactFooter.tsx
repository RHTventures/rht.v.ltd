import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Copy, Download } from 'lucide-react';
import type { ProfileDoc } from '../../types/cms';
import { Eyebrow } from './Eyebrow';
import { RevealText } from './RevealText';
import {
  CV_PDF_DEFAULT_FILENAME,
  CV_PROFILE,
  CV_REFERENCES,
  resolveCvDownloadUrl,
} from './cvPortfolioData';
import { BackToTopButton } from '../ui/BackToTopButton';

interface BioContactFooterProps {
  founder: ProfileDoc;
  corporateName: string;
  onScrollToTop: () => void;
}

export const BioContactFooter: React.FC<BioContactFooterProps> = ({
  founder,
  corporateName,
  onScrollToTop,
}) => {
  const currentYear = new Date().getFullYear();
  const [copiedEmail, setCopiedEmail] = useState(false);

  const resolvedCvUrl = resolveCvDownloadUrl(founder.cvUrl);
  const downloadFilename = (founder.cvFilename || '').trim() || CV_PDF_DEFAULT_FILENAME;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CV_PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <footer
      id="contact"
      className="bio-corp-footer"
      data-testid="bio-section-contact"
    >
      <div className="bio-container">
        <Eyebrow index="06" label="Contact" rightLabel="References & Direct Inquiry" />

        <div className="bio-corp-contact-grid">
          {/* Left: Verified References */}
          <div className="bio-corp-ref-column">
            <span className="bio-corp-subhead">Verified References</span>
            <div className="bio-corp-ref-stack">
              {CV_REFERENCES.map((refItem) => (
                <div key={refItem.name} className="bio-corp-ref-card bio-glass-tile">
                  <div className="bio-corp-ref-top">
                    <h3 className="bio-corp-ref-name">{refItem.name}</h3>
                    <span className="bio-corp-ref-org">{refItem.organization}</span>
                  </div>
                  <p className="bio-corp-ref-role">{refItem.role}</p>
                  <a
                    href={`tel:${refItem.phone.replace(/\s+/g, '')}`}
                    className="bio-corp-ref-phone"
                  >
                    {refItem.phone}
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Minimal Direct Corporate Contact */}
          <div className="bio-corp-direct-column">
            <RevealText
              text="DIRECT CONTACT."
              mode="words"
              as="h2"
              stagger={30}
              className="bio-display bio-corp-contact-heading"
            />

            <div className="bio-corp-contact-meta">
              <span>{CV_PROFILE.location}</span>
              <span aria-hidden="true">·</span>
              <a href={`tel:${CV_PROFILE.phone.replace(/\s+/g, '')}`}>
                {CV_PROFILE.phone}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={CV_PROFILE.linkedin}
                target="_blank"
                rel="noreferrer"
                className="bio-corp-accent-link"
              >
                linkedin.com/in/mr-rht
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>

            <a
              href={`mailto:${CV_PROFILE.email}`}
              className="bio-email-link bio-display bio-corp-email-cta"
            >
              <span>{CV_PROFILE.email}</span>
              <span className="bio-email-arrow" aria-hidden="true" style={{ color: 'var(--accent)' }}>
                ↗
              </span>
            </a>

            <div className="bio-corp-contact-actions">
              <button
                type="button"
                onClick={() => void handleCopyEmail()}
                className="bio-corp-secondary-btn"
              >
                {copiedEmail ? (
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{copiedEmail ? 'Email Copied' : 'Copy Email'}</span>
              </button>

              <a
                href={resolvedCvUrl}
                download={downloadFilename}
                className="bio-corp-secondary-btn"
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Download CV (PDF)</span>
              </a>
            </div>
          </div>
        </div>

        {/* Quiet Corporate Bottom Bar */}
        <div className="bio-corp-bottom-bar">
          <div>
            © {currentYear} {CV_PROFILE.fullName} · {corporateName}
          </div>

          <div className="bio-corp-bottom-links">
            <Link to="/" className="bio-corp-accent-link">
              <span>Explore Site</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </Link>

            <BackToTopButton onClick={onScrollToTop} />
          </div>
        </div>
      </div>
    </footer>
  );
};
