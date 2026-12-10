export interface ResolvedContactChannels {
  email: string;
  phone: string;
  location: string;
  mailtoHref: string;
  telHref: string;
  mapsHref: string;
}

const DEFAULT_PUBLIC_EMAIL = 'rahat.iqbal.bd@gmail.com';
const DEFAULT_PUBLIC_PHONE = '+880 1308 050 850';
const DEFAULT_PUBLIC_LOCATION = 'Rampura, Dhaka, Bangladesh';

function isPlaceholderCmsCopy(value: string | undefined | null): boolean {
  if (!value) return true;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return true;
  return (
    normalized.includes('editable in admin') ||
    normalized.includes('template') ||
    normalized.includes('placeholder')
  );
}

/**
 * Resolves real public contact channels from CMS settings and profiles,
 * never exposing internal template placeholders to public visitors.
 */
export function resolveContactChannels(input: {
  siteEmail?: string;
  corporateEmail?: string;
  founderEmail?: string;
  corporateLocation?: string;
  founderLocation?: string;
  phone?: string;
}): ResolvedContactChannels {
  const emailCandidate = [input.siteEmail, input.corporateEmail, input.founderEmail].find(
    (candidate) => !isPlaceholderCmsCopy(candidate)
  );
  const email = (emailCandidate || DEFAULT_PUBLIC_EMAIL).trim();

  const phone = !isPlaceholderCmsCopy(input.phone)
    ? input.phone!.trim()
    : DEFAULT_PUBLIC_PHONE;

  const locationCandidate = [input.corporateLocation, input.founderLocation].find(
    (candidate) => !isPlaceholderCmsCopy(candidate)
  );
  const location = (locationCandidate || DEFAULT_PUBLIC_LOCATION).trim();

  const compactTel = phone.replace(/[^\d+]/g, '');

  return {
    email,
    phone,
    location,
    mailtoHref: `mailto:${email}`,
    telHref: `tel:${compactTel}`,
    mapsHref: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`,
  };
}

/**
 * Converts a 3-digit or 6-digit hex color to an rgba() string for ambient
 * spotlights and SVG edge glints that stay synced with the active site theme.
 */
export function hexToRgba(hex: string | undefined | null, alpha: number, fallbackHex = '#C8A97E'): string {
  const clampedAlpha = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
  const raw = (hex || fallbackHex).trim().replace(/^#/, '');
  const expanded =
    raw.length === 3 && /^[0-9a-fA-F]{3}$/.test(raw)
      ? raw
          .split('')
          .map((ch) => `${ch}${ch}`)
          .join('')
      : /^[0-9a-fA-F]{6}$/.test(raw)
        ? raw
        : fallbackHex.replace(/^#/, '');

  const r = Number.parseInt(expanded.slice(0, 2), 16);
  const g = Number.parseInt(expanded.slice(2, 4), 16);
  const b = Number.parseInt(expanded.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${clampedAlpha})`;
}
