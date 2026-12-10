export type ContactCloseAction =
  | { kind: 'history-back' }
  | { kind: 'route'; path: string };

export interface ContactCloseInput {
  historyIdx: number | null | undefined;
  historyLength: number;
  referrerUrl?: string;
  currentOrigin?: string;
  currentPathname?: string;
}

/**
 * Resolves where closing the Inquire/Contact page should navigate so clicking
 * Close always brings back the user's previous page without trapping direct visits.
 */
export function resolveContactCloseAction({
  historyIdx,
  historyLength,
  referrerUrl,
  currentOrigin,
  currentPathname = '/contact',
}: ContactCloseInput): ContactCloseAction {
  if (typeof historyIdx === 'number' && historyIdx > 0) {
    return { kind: 'history-back' };
  }

  if (referrerUrl && currentOrigin) {
    try {
      const ref = new URL(referrerUrl);
      if (ref.origin === currentOrigin && ref.pathname && ref.pathname !== currentPathname) {
        return {
          kind: 'route',
          path: `${ref.pathname}${ref.search}${ref.hash}`,
        };
      }
    } catch {
      // Ignore malformed referrer URL and use fallback
    }
  }

  if (historyLength > 1 && typeof historyIdx !== 'number') {
    return { kind: 'history-back' };
  }

  return { kind: 'route', path: '/' };
}
