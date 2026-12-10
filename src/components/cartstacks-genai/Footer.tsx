import React from 'react';
import { BRAND_LOGO_URL, footer } from './data';
import { resolveFooterLinkHref } from './genaiLogic';

const SocialIcon: React.FC<{ name: string }> = ({ name }) => {
  if (name === 'X') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  if (name === 'LinkedIn') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93zM6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2" />
    </svg>
  );
};

export const Footer: React.FC = () => {
  return (
    <footer
      className="border-t pt-16 pb-12 sm:pt-20 sm:pb-14"
      style={{
        borderColor: 'var(--border)',
        backgroundColor: 'var(--bg)',
      }}
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <nav
          aria-label="Footer navigation"
          className="grid grid-cols-2 sm:grid-cols-4 gap-10 pb-14 border-b"
          style={{ borderColor: 'var(--border)' }}
        >
          {footer.columns.map((col) => (
            <div key={col.title}>
              <h3
                className="text-sm font-semibold"
                style={{ color: 'var(--text)' }}
              >
                {col.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((label) => {
                  const href = resolveFooterLinkHref(col.title, label);
                  return (
                    <li key={label}>
                      <a
                        href={href}
                        className="text-sm transition-colors hover:text-[#f2f7f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399] rounded"
                        style={{ color: 'var(--muted)' }}
                      >
                        {label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-5">
            <a
              href="#top"
              aria-label="CartStacks back to top"
              className="relative block h-8 w-[132px] overflow-hidden opacity-90 hover:opacity-100 transition-opacity"
            >
              <img
                src={BRAND_LOGO_URL}
                alt="CartStacks"
                className="h-full w-full object-cover object-center scale-[1.52] mix-blend-screen select-none"
              />
            </a>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              {footer.copyright}
            </p>
          </div>

          <ul className="flex items-center gap-3">
            {footer.social.map((item) => (
              <li key={item.n}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`CartStacks on ${item.n}`}
                  className="flex h-10 w-10 items-center justify-center rounded-full border transition-colors hover:border-white/25 hover:text-[#f2f7f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]"
                  style={{
                    borderColor: 'var(--border)',
                    color: 'var(--muted)',
                  }}
                >
                  <SocialIcon name={item.n} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
};
