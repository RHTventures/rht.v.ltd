import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { ProjectItem } from '../../types/cms';
import { SafeImage } from '../shared/SafeImage';
import { RelayHeading } from './RelayHeading';
import { RevealOnScroll } from './RevealOnScroll';

interface BrandProjectsProps {
  brandName: string;
  projects: ProjectItem[];
}

export const BrandProjects: React.FC<BrandProjectsProps> = ({ brandName, projects }) => {
  if (!projects || projects.length === 0) return null;

  return (
    <section
      id="initiatives"
      className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-20 lg:py-24 border-t"
      style={{ borderColor: 'var(--relay-border)' }}
    >
      <RevealOnScroll className="space-y-3 mb-12">
        <p
          className="inline-flex items-center gap-2 text-xs font-mono-tabular"
          style={{ color: 'var(--relay-accent-text)' }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: 'var(--relay-accent)' }}
            aria-hidden="true"
          />
          linked initiatives · {projects.length}
        </p>
        <RelayHeading
          as="h2"
          text={`Selected Work Under ${brandName}`}
          className="text-3xl sm:text-4xl lg:text-5xl font-medium tracking-[-0.03em] leading-[1.06]"
          style={{ color: 'var(--relay-text)' }}
        />
      </RevealOnScroll>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {projects.map((project, idx) => (
          <RevealOnScroll key={project.id} delayMs={idx * 75}>
            <Link
              to={`/projects?project=${encodeURIComponent(project.slug)}`}
              className="group h-full border overflow-hidden flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4"
              style={{
                backgroundColor: 'var(--relay-glass)',
                borderColor: 'var(--relay-glass-border)',
                borderRadius: '20px',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                outlineColor: 'var(--relay-accent)',
              }}
            >
              {project.coverImageUrl && (
                <div className="aspect-[16/9] overflow-hidden border-b" style={{ borderColor: 'var(--relay-border)' }}>
                  <SafeImage
                    src={project.coverImageUrl}
                    alt={project.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              )}

              <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div
                    className="flex items-center justify-between gap-3 text-xs font-mono-tabular"
                    style={{ color: 'var(--relay-muted)' }}
                  >
                    <span className="truncate">{project.category}</span>
                    <span className="shrink-0">{project.year || 'Active'}</span>
                  </div>
                  <h3
                    className="text-xl font-medium tracking-tight"
                    style={{
                      fontFamily: 'var(--relay-display-font)',
                      color: 'var(--relay-text)',
                    }}
                  >
                    {project.title}
                  </h3>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: 'var(--relay-muted)' }}
                  >
                    {project.summary}
                  </p>
                </div>

                <span
                  className="inline-flex items-center gap-1.5 text-xs font-medium"
                  style={{ color: 'var(--relay-accent-text)' }}
                >
                  View Initiative
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          </RevealOnScroll>
        ))}
      </div>
    </section>
  );
};
