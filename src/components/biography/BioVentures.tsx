import React from 'react';
import { Link } from 'react-router-dom';
import type { BrandEntity } from '../../types/cms';
import { Eyebrow } from './Eyebrow';
import { LiquidImage } from './LiquidImage';
import { RevealText } from './RevealText';
import { useInView } from './useInView';

interface BioVenturesProps {
  brands: BrandEntity[];
}

const VentureRow: React.FC<{ brand: BrandEntity; index: number }> = ({ brand, index }) => {
  const { ref, inView } = useInView<HTMLElement>();
  const reversed = index % 2 === 1;
  const yearLabel = brand.createdAt ? new Date(brand.createdAt).getFullYear().toString() : 'Active';
  const statusLabel = brand.status === 'published' ? 'Operating Venture' : brand.status;

  return (
    <article
      ref={ref}
      className={`bio-venture-row ${reversed ? 'is-reversed' : ''}`}
      style={{
        paddingTop: 'calc(3.25 * var(--u))',
        paddingBottom: 'calc(3.25 * var(--u))',
        borderBottom: '1px solid var(--border)',
        opacity: inView ? 1 : 0,
        transform: inView ? 'translate3d(0, 0, 0)' : 'translate3d(0, calc(2 * var(--u)), 0)',
        transition: 'opacity 0.8s ease, transform 0.9s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <div className="bio-venture-media">
        <Link
          to={`/ventures/brands/${brand.slug}`}
          style={{ display: 'block', textDecoration: 'none' }}
          aria-label={`Inspect ${brand.name}`}
        >
          <LiquidImage
            src={brand.coverImageUrl}
            alt={`${brand.name} venture showcase`}
            aspectRatio="16 / 10"
          />
        </Link>
      </div>

      <div
        className="bio-venture-copy"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'calc(1.35 * var(--u))',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'calc(1 * var(--u))',
            fontSize: 'var(--t-xs)',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
          }}
        >
          <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
            0{index + 1} · {brand.category}
          </span>
          <span style={{ color: 'var(--muted)' }}>
            {yearLabel} / {statusLabel}
          </span>
        </div>

        <h3
          className="bio-display"
          style={{
            fontSize: 'calc(3.6 * var(--u))',
            lineHeight: 0.96,
            color: 'var(--foreground)',
            margin: 0,
          }}
        >
          {brand.name}
        </h3>

        <p
          style={{
            fontSize: 'var(--t-base)',
            lineHeight: 1.65,
            color: 'var(--muted)',
            margin: 0,
          }}
        >
          {brand.tagline || brand.description}
        </p>

        {brand.story && (
          <p
            style={{
              fontSize: 'var(--t-sm)',
              lineHeight: 1.65,
              color: 'var(--muted)',
              opacity: 0.85,
              margin: 0,
            }}
          >
            {brand.story}
          </p>
        )}

        <div
          style={{
            paddingTop: 'calc(0.85 * var(--u))',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 'calc(1.75 * var(--u))',
          }}
        >
          <Link
            to={`/ventures/brands/${brand.slug}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'calc(0.55 * var(--u))',
              fontSize: 'var(--t-xs)',
              fontWeight: 600,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: 'var(--foreground)',
              textDecoration: 'none',
              paddingBottom: 'calc(0.35 * var(--u))',
              borderBottom: '1px solid var(--accent)',
              transition: 'color 0.25s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = 'var(--accent)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'var(--foreground)';
            }}
          >
            <span>Explore Venture</span>
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
    </article>
  );
};

export const BioVentures: React.FC<BioVenturesProps> = ({ brands }) => {
  const published = brands
    .filter((b) => b.status === 'published')
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <section
      id="ventures"
      className="bio-section"
      style={{
        backgroundColor: 'transparent',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <div className="bio-container">
        <Eyebrow
          index="02"
          label="Ventures"
          rightLabel={`${String(published.length).padStart(2, '0')} Operating Brands`}
        />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 'calc(2 * var(--u))',
            marginBottom: 'calc(2.5 * var(--u))',
          }}
        >
          <RevealText
            text="COMPANIES BUILT TO STAND ALONE."
            mode="words"
            as="h2"
            stagger={30}
            className="bio-display"
            style={{
              fontSize: 'calc(4.6 * var(--u))',
              lineHeight: 0.94,
              color: 'var(--foreground)',
              margin: 0,
              maxWidth: 'calc(46 * var(--u))',
            }}
          />

          <p
            style={{
              fontSize: 'var(--t-sm)',
              lineHeight: 1.65,
              color: 'var(--muted)',
              maxWidth: 'calc(26 * var(--u))',
              margin: 0,
            }}
          >
            Each business operates with an independent visual identity and dedicated category focus
            under unified parent stewardship.
          </p>
        </div>

        <div style={{ borderTop: '1px solid var(--border)' }}>
          {published.map((brand, idx) => (
            <VentureRow key={brand.id} brand={brand} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
};
