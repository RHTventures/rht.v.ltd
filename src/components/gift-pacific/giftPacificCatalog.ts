export type GiftCategoryId =
  | 'all'
  | 'jewellery'
  | 'gift-boxes'
  | 'lifestyle'
  | 'personalized';

export interface GiftProduct {
  id: string;
  slug: string;
  name: string;
  category: Exclude<GiftCategoryId, 'all'>;
  categoryLabel: string;
  priceBdt: number;
  summary: string;
  materialNote: string;
  personalizable: boolean;
  personalizationHint?: string;
  editionNote: string;
  imageUrl: string;
  imageAlt: string;
  comboEligible: boolean;
  contents: string[];
}

export interface GiftBoxFinish {
  id: string;
  name: string;
  subtitle: string;
  swatchHex: string;
  ribbonHex: string;
  surchargeBdt: number;
}

export interface CustomGiftBoxDraft {
  finishId: string;
  selectedProductIds: string[];
  recipientName: string;
  noteMessage: string;
}

export interface GiftBagEntry {
  entryId: string;
  kind: 'product' | 'custom-box';
  title: string;
  subtitle: string;
  unitPriceBdt: number;
  quantity: number;
  imageUrl: string;
  personalization?: string;
  giftNote?: string;
  includedItems?: string[];
}

export interface GiftOrderPayload {
  customerName: string;
  phone: string;
  deliveryAddress: string;
  city: string;
  paymentMethod: 'cod' | 'corporate-invoice';
}

export interface GiftOrderReceipt {
  orderNumber: string;
  placedAtIso: string;
  customerName: string;
  city: string;
  paymentMethod: 'cod' | 'corporate-invoice';
  itemCount: number;
  subtotalBdt: number;
  deliveryFeeBdt: number;
  totalBdt: number;
  items: GiftBagEntry[];
}

export const COMPLIMENTARY_DELIVERY_THRESHOLD_BDT = 5000;
export const STANDARD_DELIVERY_FEE_BDT = 180;
export const MAX_CUSTOM_BOX_ITEMS = 3;

export const GIFT_PACIFIC_FALLBACK_THEME = {
  background: '#3A3F2B',
  surface: '#201F1F',
  accent: '#F4F5F7',
  text: '#CDCFD0',
  mutedText: '#848887',
  borderRadius: 12,
};

export const GIFT_CATEGORIES: ReadonlyArray<{ id: GiftCategoryId; label: string }> = [
  { id: 'all', label: 'All Curations' },
  { id: 'jewellery', label: 'Fine Jewellery' },
  { id: 'gift-boxes', label: 'Ready-Made Boxes' },
  { id: 'lifestyle', label: 'Home & Scent' },
  { id: 'personalized', label: 'Personalized' },
];

export const GIFT_BOX_FINISHES: readonly GiftBoxFinish[] = [
  {
    id: 'heritage-olive',
    name: 'Heritage Olive Linen',
    subtitle: 'Signature matte moss rigid box · ivory silk cushion',
    swatchHex: '#3A3F2B',
    ribbonHex: '#F4F5F7',
    surchargeBdt: 0,
  },
  {
    id: 'smoked-obsidian',
    name: 'Smoked Obsidian Matte',
    subtitle: 'Deep charcoal presentation case · olive grosgrain ribbon',
    swatchHex: '#201F1F',
    ribbonHex: '#6E7755',
    surchargeBdt: 250,
  },
  {
    id: 'alabaster-pearl',
    name: 'Alabaster Pearl Silk',
    subtitle: 'Soft ivory weave lid · wax-sealed linen message folio',
    swatchHex: '#E8E9E4',
    ribbonHex: '#3A3F2B',
    surchargeBdt: 350,
  },
];

export const GIFT_PACIFIC_CATALOG: readonly GiftProduct[] = [
  {
    id: 'gp-aurelia-box',
    slug: 'aurelia-signature-jewellery-box',
    name: 'Aurelia Signature Pendant Box',
    category: 'gift-boxes',
    categoryLabel: 'Ready-Made Box',
    priceBdt: 4850,
    summary:
      'Brushed 18k gold-vermeil medallion pendant presented inside our heritage olive linen box with an ivory silk cushion and handwritten linen card.',
    materialNote: '18k gold vermeil over sterling silver · matte linen box',
    personalizable: true,
    personalizationHint: 'Up to 3 engraved initials on pendant reverse',
    editionNote: 'Signature Edition',
    imageUrl: '/src/assets/images/gift_pacific_hero_box_1796818912203.jpg',
    imageAlt: 'Minimalist olive matte rigid gift box opened to reveal a brushed gold pendant necklace on ivory silk',
    comboEligible: true,
    contents: [
      '18k gold-vermeil brushed medallion pendant (18" chain)',
      'Heritage olive rigid presentation box & silk cushion',
      'Hand-lettered ivory cotton keepsake card',
    ],
  },
  {
    id: 'gp-solstice-duo',
    slug: 'solstice-disc-pendant-signet-duo',
    name: 'Solstice Pendant & Signet Duo',
    category: 'jewellery',
    categoryLabel: 'Fine Jewellery',
    priceBdt: 5400,
    summary:
      'Architectural satin-brushed disc pendant paired with a sleek low-profile signet ring crafted for everyday elegance and milestone gifting.',
    materialNote: 'Hypoallergenic 18k brushed vermeil · anti-tarnish finish',
    personalizable: true,
    personalizationHint: 'Custom date or single initial micro-engraving',
    editionNote: 'Engraving Available',
    imageUrl: '/src/assets/images/gift_pacific_pendant_1796818912232.jpg',
    imageAlt: 'Brushed gold disc pendant necklace and minimalist gold signet ring displayed on dark basalt stone',
    comboEligible: true,
    contents: [
      'Satin-brushed disc pendant necklace',
      'Matching minimalist oval signet ring',
      'Suede travel pouch & authenticity care card',
    ],
  },
  {
    id: 'gp-marina-pearls',
    slug: 'marina-baroque-pearl-drops',
    name: 'Marina Baroque Pearl Drops',
    category: 'jewellery',
    categoryLabel: 'Fine Jewellery',
    priceBdt: 3950,
    summary:
      'Hand-matched natural freshwater baroque pearls suspended from brushed champagne-gold hinged hoops—subtle movement with timeless luster.',
    materialNote: 'Natural freshwater pearls · brushed gold-plated sterling clasps',
    personalizable: false,
    editionNote: 'Small-Batch Pair',
    imageUrl: '/src/assets/images/gift_pacific_pearl_earrings_1796818911818.jpg',
    imageAlt: 'Freshwater baroque pearl drop earrings with brushed gold clasps on honed travertine stone',
    comboEligible: true,
    contents: [
      'Pair of natural freshwater baroque pearl drop earrings',
      'Brushed satin gold hinged huggie clasps',
      'Ivory velvet jewellery case',
    ],
  },
  {
    id: 'gp-pacific-atelier-hamper',
    slug: 'pacific-atelier-complete-gift-set',
    name: 'Pacific Atelier Gift Hamper',
    category: 'gift-boxes',
    categoryLabel: 'Ready-Made Box',
    priceBdt: 6900,
    summary:
      'A complete ready-to-send ritual box uniting our botanical soy candle, speckled stoneware tumbler, wax-sealed jewellery pouch, and olive ribbon.',
    materialNote: 'Matte charcoal magnetic box · hand-poured botanical soy wax',
    personalizable: true,
    personalizationHint: 'Custom recipient name & wax-seal keepsake note',
    editionNote: 'Complete Gift Box',
    imageUrl: '/src/assets/images/gift_pacific_curated_hamper_1796818914595.jpg',
    imageAlt: 'Smoked charcoal gift box containing an amber botanical candle, speckled ceramic cup, satin jewellery pouch, and olive ribbon',
    comboEligible: true,
    contents: [
      'Botanical wood-wick soy candle in amber glass (220g)',
      'Hand-thrown speckled ivory stoneware tumbler',
      'Wax-sealed satin keepsake jewellery pouch',
      'Woven heritage olive grosgrain presentation ribbon',
    ],
  },
  {
    id: 'gp-cedar-amber-ritual',
    slug: 'cedar-amber-scent-ritual-set',
    name: 'Cedar & Amber Scent Ritual',
    category: 'lifestyle',
    categoryLabel: 'Home & Scent',
    priceBdt: 3250,
    summary:
      'Quietly grounding notes of smoked cedarwood, warm amber resin, and bergamot peel across a hand-poured glass candle and matte stoneware diffuser.',
    materialNote: '100% botanical soy wax · matte obsidian stoneware vessel',
    personalizable: false,
    editionNote: 'Home Keepsake',
    imageUrl: '/src/assets/images/gift_pacific_scent_candle_1796818913940.jpg',
    imageAlt: 'Amber glass scented candle and matte dark charcoal ceramic reed diffuser on dark slate plinth',
    comboEligible: true,
    contents: [
      'Amber glass botanical candle with natural cork lid',
      'Matte charcoal ceramic diffuser vessel & rattan reeds',
      '100ml Cedar & Amber botanical fragrance oil',
    ],
  },
  {
    id: 'gp-monogram-timepiece-valet',
    slug: 'monogram-timepiece-valet-edition',
    name: 'Monogram Watch & Valet Set',
    category: 'personalized',
    categoryLabel: 'Personalized',
    priceBdt: 7600,
    summary:
      'Sunburst moss-green minimalist dress timepiece paired with a full-grain espresso leather valet tray and custom brass wax-sealed linen folio.',
    materialNote: '316L brushed steel · olive Italian calfskin · full-grain leather tray',
    personalizable: true,
    personalizationHint: 'Monogram embossing on leather tray & wax seal initials',
    editionNote: 'Bespoke Monogram',
    imageUrl: '/src/assets/images/gift_pacific_engraved_keepsake_1796818914033.jpg',
    imageAlt: 'Minimalist olive-dial wristwatch resting in a stitched espresso leather valet tray beside a wax-sealed linen gift envelope',
    comboEligible: true,
    contents: [
      'Brushed steel minimalist dress watch with olive leather strap',
      'Snap-corner full-grain espresso leather valet tray',
      'Monogrammed brass wax-sealed ivory linen envelope',
    ],
  },
];

export const HERO_SHOWCASE_SLIDES = [
  {
    id: 'signature-box',
    label: 'Signature Box',
    caption: 'Aurelia Pendant · Heritage Olive Linen Box',
    imageUrl: '/src/assets/images/gift_pacific_hero_box_1796818912203.jpg',
    imageAlt: 'Gift Pacific signature olive linen jewellery gift box with brushed gold pendant',
  },
  {
    id: 'fine-jewellery',
    label: 'Fine Jewellery',
    caption: 'Solstice Duo · 18k Brushed Gold Vermeil',
    imageUrl: '/src/assets/images/gift_pacific_pendant_1796818912232.jpg',
    imageAlt: 'Brushed gold pendant and minimalist signet ring on dark stone',
  },
  {
    id: 'custom-keepsake',
    label: 'Bespoke Keepsake',
    caption: 'Monogram Watch & Valet · Wax-Sealed Folio',
    imageUrl: '/src/assets/images/gift_pacific_engraved_keepsake_1796818914033.jpg',
    imageAlt: 'Olive-dial dress watch and leather valet tray with monogrammed wax seal',
  },
] as const;

export function formatBdtPrice(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  return `৳${safe.toLocaleString('en-US')}`;
}

export function filterGiftCatalog(
  catalog: readonly GiftProduct[],
  category: GiftCategoryId
): GiftProduct[] {
  if (category === 'all') return [...catalog];
  return catalog.filter((item) => item.category === category);
}

export function toggleComboProduct(
  selectedIds: readonly string[],
  productId: string,
  maxItems: number = MAX_CUSTOM_BOX_ITEMS
): string[] {
  if (selectedIds.includes(productId)) {
    return selectedIds.filter((id) => id !== productId);
  }
  if (selectedIds.length >= maxItems) {
    return [...selectedIds];
  }
  return [...selectedIds, productId];
}

export function calculateCustomBoxSummary(
  draft: CustomGiftBoxDraft,
  catalog: readonly GiftProduct[] = GIFT_PACIFIC_CATALOG,
  finishes: readonly GiftBoxFinish[] = GIFT_BOX_FINISHES
): {
  finish: GiftBoxFinish;
  selectedProducts: GiftProduct[];
  itemsSubtotalBdt: number;
  boxSurchargeBdt: number;
  bundleSavingsBdt: number;
  totalBdt: number;
  canAddToBag: boolean;
} {
  const finish = finishes.find((f) => f.id === draft.finishId) || finishes[0];
  const selectedProducts = draft.selectedProductIds
    .map((id) => catalog.find((p) => p.id === id))
    .filter((p): p is GiftProduct => Boolean(p));

  const itemsSubtotalBdt = selectedProducts.reduce((sum, p) => sum + p.priceBdt, 0);
  // 8% curated combo advantage when assembling a full 3-piece gift box
  const bundleSavingsBdt =
    selectedProducts.length >= MAX_CUSTOM_BOX_ITEMS
      ? Math.round(itemsSubtotalBdt * 0.08)
      : 0;
  const boxSurchargeBdt = finish ? finish.surchargeBdt : 0;
  const totalBdt = Math.max(0, itemsSubtotalBdt + boxSurchargeBdt - bundleSavingsBdt);

  return {
    finish,
    selectedProducts,
    itemsSubtotalBdt,
    boxSurchargeBdt,
    bundleSavingsBdt,
    totalBdt,
    canAddToBag: selectedProducts.length > 0,
  };
}

export function addProductToBag(
  bag: readonly GiftBagEntry[],
  product: GiftProduct,
  options?: { personalization?: string; giftNote?: string }
): GiftBagEntry[] {
  const cleanPersonalization = options?.personalization?.trim() || undefined;
  const cleanNote = options?.giftNote?.trim() || undefined;
  const matchKey = `${product.id}::${cleanPersonalization || ''}::${cleanNote || ''}`;

  const existingIndex = bag.findIndex((entry) => entry.entryId === matchKey);
  if (existingIndex >= 0) {
    return bag.map((entry, idx) =>
      idx === existingIndex ? { ...entry, quantity: entry.quantity + 1 } : entry
    );
  }

  return [
    ...bag,
    {
      entryId: matchKey,
      kind: 'product',
      title: product.name,
      subtitle: product.categoryLabel,
      unitPriceBdt: product.priceBdt,
      quantity: 1,
      imageUrl: product.imageUrl,
      personalization: cleanPersonalization,
      giftNote: cleanNote,
    },
  ];
}

export function addCustomBoxToBag(
  bag: readonly GiftBagEntry[],
  draft: CustomGiftBoxDraft,
  catalog: readonly GiftProduct[] = GIFT_PACIFIC_CATALOG,
  finishes: readonly GiftBoxFinish[] = GIFT_BOX_FINISHES
): GiftBagEntry[] {
  const summary = calculateCustomBoxSummary(draft, catalog, finishes);
  if (!summary.canAddToBag) return [...bag];

  const cleanRecipient = draft.recipientName.trim();
  const cleanNote = draft.noteMessage.trim();
  const itemIdsKey = summary.selectedProducts.map((p) => p.id).join('+');
  const entryId = `custom-box::${summary.finish.id}::${itemIdsKey}::${cleanRecipient}::${cleanNote}`;

  const existingIndex = bag.findIndex((entry) => entry.entryId === entryId);
  if (existingIndex >= 0) {
    return bag.map((entry, idx) =>
      idx === existingIndex ? { ...entry, quantity: entry.quantity + 1 } : entry
    );
  }

  return [
    ...bag,
    {
      entryId,
      kind: 'custom-box',
      title: cleanRecipient ? `Custom Gift Box for ${cleanRecipient}` : 'Custom Curated Gift Box',
      subtitle: `${summary.finish.name} · ${summary.selectedProducts.length} ${
        summary.selectedProducts.length === 1 ? 'item' : 'items'
      }`,
      unitPriceBdt: summary.totalBdt,
      quantity: 1,
      imageUrl: summary.selectedProducts[0]?.imageUrl || GIFT_PACIFIC_CATALOG[0].imageUrl,
      giftNote: cleanNote || undefined,
      includedItems: summary.selectedProducts.map((p) => p.name),
    },
  ];
}

export function updateBagQuantity(
  bag: readonly GiftBagEntry[],
  entryId: string,
  delta: number
): GiftBagEntry[] {
  return bag
    .map((entry) =>
      entry.entryId === entryId ? { ...entry, quantity: entry.quantity + delta } : entry
    )
    .filter((entry) => entry.quantity > 0);
}

export function removeBagEntry(
  bag: readonly GiftBagEntry[],
  entryId: string
): GiftBagEntry[] {
  return bag.filter((entry) => entry.entryId !== entryId);
}

export function computeBagTotals(bag: readonly GiftBagEntry[]): {
  itemCount: number;
  subtotalBdt: number;
  deliveryFeeBdt: number;
  totalBdt: number;
  qualifiesForFreeDelivery: boolean;
  amountToFreeDeliveryBdt: number;
} {
  const itemCount = bag.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalBdt = bag.reduce((sum, item) => sum + item.unitPriceBdt * item.quantity, 0);
  const qualifiesForFreeDelivery =
    subtotalBdt >= COMPLIMENTARY_DELIVERY_THRESHOLD_BDT || subtotalBdt === 0;
  const deliveryFeeBdt =
    subtotalBdt === 0 || qualifiesForFreeDelivery ? 0 : STANDARD_DELIVERY_FEE_BDT;
  const totalBdt = subtotalBdt + deliveryFeeBdt;
  const amountToFreeDeliveryBdt = Math.max(
    0,
    COMPLIMENTARY_DELIVERY_THRESHOLD_BDT - subtotalBdt
  );

  return {
    itemCount,
    subtotalBdt,
    deliveryFeeBdt,
    totalBdt,
    qualifiesForFreeDelivery,
    amountToFreeDeliveryBdt,
  };
}

export function validateGiftOrderForm(
  payload: GiftOrderPayload,
  bag: readonly GiftBagEntry[]
): string | null {
  if (bag.length === 0) return 'Add at least one gift or custom box before placing an order.';
  if (payload.customerName.trim().length < 2) return 'Please enter the recipient or sender name.';
  if (payload.phone.trim().replace(/[^0-9+]/g, '').length < 7) {
    return 'Please enter a valid contact phone number.';
  }
  if (payload.deliveryAddress.trim().length < 6) {
    return 'Please enter a complete delivery street address.';
  }
  if (payload.city.trim().length < 2) {
    return 'Please enter the delivery city.';
  }
  return null;
}

export function createGiftOrderReceipt(
  payload: GiftOrderPayload,
  bag: readonly GiftBagEntry[],
  now: Date = new Date()
): GiftOrderReceipt {
  const totals = computeBagTotals(bag);
  const seed = Math.abs(
    (now.getTime() % 9000) + payload.customerName.trim().length * 37 + totals.itemCount * 13
  );
  const orderCode = String(1000 + (seed % 8999));

  return {
    orderNumber: `GP-${orderCode}`,
    placedAtIso: now.toISOString(),
    customerName: payload.customerName.trim(),
    city: payload.city.trim(),
    paymentMethod: payload.paymentMethod,
    itemCount: totals.itemCount,
    subtotalBdt: totals.subtotalBdt,
    deliveryFeeBdt: totals.deliveryFeeBdt,
    totalBdt: totals.totalBdt,
    items: bag.map((item) => ({ ...item })),
  };
}
