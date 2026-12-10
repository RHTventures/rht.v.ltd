export type BillingCycle = 'monthly' | 'yearly';

export interface PricingTierData {
  name: string;
  popular?: boolean;
  monthly: number;
  yearly: number;
  unit: string;
  note?: string;
  features: string[];
  cta: { label: string; href: string };
}

export function getTierPrice(tier: PricingTierData, billing: BillingCycle): number {
  return billing === 'yearly' ? tier.yearly : tier.monthly;
}

export function getTierBillingNote(tier: PricingTierData, billing: BillingCycle): string {
  if (tier.monthly === 0 && tier.yearly === 0) return '';
  return billing === 'yearly' ? tier.note || 'billed yearly' : 'billed monthly';
}

export function formatStatValue(
  currentValue: number,
  suffix: string,
  decimals = 0
): string {
  const safe = Number.isFinite(currentValue) ? currentValue : 0;
  const formatted =
    decimals > 0
      ? safe.toFixed(decimals)
      : Math.round(safe).toLocaleString('en-US');
  return `${formatted}${suffix}`;
}

export function getInitials(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const FOOTER_ANCHOR_MAP: Record<string, string> = {
  Overview: '#top',
  'Service catalog': '#product',
  'How it works': '#how-it-works',
  Integrations: '#integrations',
  'Tech stack': '#integrations',
  Ownership: '#privacy',
  Security: '#privacy',
  Pricing: '#pricing',
  Questions: '#faq',
  Clients: '#customers',
  Contact: '#get-started',
};

export function resolveFooterLinkHref(columnTitle: string, label: string): string {
  if (columnTitle === 'Legal' && label === 'Privacy') {
    return '#';
  }
  return FOOTER_ANCHOR_MAP[label] || '#';
}
