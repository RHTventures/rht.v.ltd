import React, { useMemo, useState } from 'react';
import { Check, Gift, Plus, Sparkles } from 'lucide-react';
import { SafeImage } from '../shared/SafeImage';
import {
  GIFT_BOX_FINISHES,
  GIFT_PACIFIC_CATALOG,
  MAX_CUSTOM_BOX_ITEMS,
  calculateCustomBoxSummary,
  formatBdtPrice,
  toggleComboProduct,
  type CustomGiftBoxDraft,
  type GiftProduct,
} from './giftPacificCatalog';

interface GiftBoxCuratorProps {
  onAddCustomBox: (draft: CustomGiftBoxDraft) => void;
}

const SERIF_STYLE: React.CSSProperties = {
  fontFamily: "'Cormorant Garamond', Georgia, serif",
};

export const GiftBoxCurator: React.FC<GiftBoxCuratorProps> = ({ onAddCustomBox }) => {
  const comboProducts = useMemo(
    () => GIFT_PACIFIC_CATALOG.filter((item) => item.comboEligible),
    []
  );

  const [finishId, setFinishId] = useState<string>(GIFT_BOX_FINISHES[0].id);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([
    comboProducts[0]?.id || 'gp-aurelia-box',
    comboProducts[2]?.id || 'gp-marina-pearls',
  ]);
  const [recipientName, setRecipientName] = useState<string>('');
  const [noteMessage, setNoteMessage] = useState<string>('');
  const [justAdded, setJustAdded] = useState<boolean>(false);

  const draft: CustomGiftBoxDraft = useMemo(
    () => ({
      finishId,
      selectedProductIds,
      recipientName,
      noteMessage,
    }),
    [finishId, selectedProductIds, recipientName, noteMessage]
  );

  const summary = useMemo(
    () => calculateCustomBoxSummary(draft, GIFT_PACIFIC_CATALOG, GIFT_BOX_FINISHES),
    [draft]
  );

  const handleToggleItem = (product: GiftProduct) => {
    setSelectedProductIds((prev) => toggleComboProduct(prev, product.id, MAX_CUSTOM_BOX_ITEMS));
  };

  const handleCommitBox = () => {
    if (!summary.canAddToBag) return;
    onAddCustomBox(draft);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <section
      id="curator"
      aria-labelledby="curator-heading"
      className="relative z-10 border-t"
      style={{ borderColor: 'var(--relay-border)' }}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-20 lg:py-28">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 lg:mb-14">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-mono-tabular tracking-[0.14em] text-[#D8DDD0]">
              02 · Interactive Box Studio
            </p>
            <h2
              id="curator-heading"
              style={SERIF_STYLE}
              className="text-3xl sm:text-5xl font-normal tracking-[-0.02em] leading-[1.06] text-[#F4F5F7] text-balance"
            >
              Compose a bespoke gift combo in three quiet steps
            </h2>
          </div>
          <p className="text-sm sm:text-base leading-relaxed max-w-md text-[#C9CEC2]">
            Pair up to three keepsakes inside a signature presentation box, finish it with a
            handwritten linen card, and unlock an 8% full-box curation saving.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left 7 columns: Finish Selector + Curated Product Picker */}
          <div
            className="lg:col-span-7 p-6 sm:p-8 border flex flex-col justify-between gap-8"
            style={{
              backgroundColor: 'rgba(32, 31, 31, 0.86)',
              borderColor: 'rgba(244, 245, 247, 0.14)',
              borderRadius: '16px',
            }}
          >
            {/* Step 1: Presentation Box Finish */}
            <div className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-sm font-medium tracking-[0.02em] text-[#F4F5F7]">
                  1. Choose Presentation Box
                </h3>
                <span className="text-xs font-mono-tabular text-[#B6BCB0]">
                  {summary.finish.name}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {GIFT_BOX_FINISHES.map((finish) => {
                  const active = finish.id === finishId;
                  return (
                    <button
                      key={finish.id}
                      type="button"
                      onClick={() => setFinishId(finish.id)}
                      aria-pressed={active}
                      className="text-left p-4 rounded-xl border transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F5F7]"
                      style={{
                        backgroundColor: active
                          ? 'rgba(244, 245, 247, 0.11)'
                          : 'rgba(244, 245, 247, 0.03)',
                        borderColor: active
                          ? 'rgba(244, 245, 247, 0.65)'
                          : 'rgba(244, 245, 247, 0.12)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span
                          className="w-5 h-5 rounded-full border border-white/25 inline-flex items-center justify-center shrink-0"
                          style={{ backgroundColor: finish.swatchHex }}
                          aria-hidden="true"
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: finish.ribbonHex }}
                          />
                        </span>
                        <span className="text-xs font-mono-tabular text-[#C9CEC2]">
                          {finish.surchargeBdt === 0
                            ? 'Included'
                            : `+${formatBdtPrice(finish.surchargeBdt)}`}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[#F4F5F7] leading-snug">
                        {finish.name}
                      </p>
                      <p className="text-xs text-[#AEB4A8] mt-1 leading-relaxed">
                        {finish.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Select up to 3 Keepsakes */}
            <div className="space-y-4 pt-6 border-t border-white/10">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-sm font-medium tracking-[0.02em] text-[#F4F5F7]">
                  2. Select Keepsakes
                </h3>
                <span className="text-xs font-mono-tabular text-[#D8DDD0]">
                  {selectedProductIds.length} / {MAX_CUSTOM_BOX_ITEMS} selected
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {comboProducts.map((product) => {
                  const isSelected = selectedProductIds.includes(product.id);
                  const isFull =
                    !isSelected && selectedProductIds.length >= MAX_CUSTOM_BOX_ITEMS;
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => handleToggleItem(product)}
                      disabled={isFull}
                      aria-pressed={isSelected}
                      className={`group flex items-center gap-3.5 p-3 rounded-xl border text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F5F7] ${
                        isFull ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                      style={{
                        backgroundColor: isSelected
                          ? 'rgba(244, 245, 247, 0.1)'
                          : 'rgba(244, 245, 247, 0.025)',
                        borderColor: isSelected
                          ? 'rgba(244, 245, 247, 0.62)'
                          : 'rgba(244, 245, 247, 0.12)',
                      }}
                    >
                      <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0 bg-[#171717]">
                        <SafeImage
                          src={product.imageUrl}
                          alt={product.imageAlt}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#F4F5F7] truncate">
                          {product.name}
                        </p>
                        <p className="text-xs font-mono-tabular text-[#BFC5B9] mt-0.5">
                          {formatBdtPrice(product.priceBdt)} · {product.categoryLabel}
                        </p>
                      </div>
                      <span
                        className="w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors"
                        style={{
                          backgroundColor: isSelected ? '#F4F5F7' : 'transparent',
                          borderColor: isSelected
                            ? '#F4F5F7'
                            : 'rgba(244, 245, 247, 0.25)',
                          color: isSelected ? '#201F1F' : '#F4F5F7',
                        }}
                        aria-hidden="true"
                      >
                        {isSelected ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Keepsake Note */}
            <div className="space-y-4 pt-6 border-t border-white/10">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-sm font-medium tracking-[0.02em] text-[#F4F5F7]">
                  3. Personal Linen Card (Optional)
                </h3>
                <span className="text-xs text-[#AEB4A8]">Complimentary hand-lettered print</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5">
                  <label htmlFor="curator-recipient" className="sr-only">
                    Recipient name
                  </label>
                  <input
                    id="curator-recipient"
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Recipient name (e.g. Nadia)"
                    maxLength={40}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#161616] border border-white/15 text-sm text-[#F4F5F7] placeholder:text-[#8E9489] focus:outline-none focus:border-[#F4F5F7]/65"
                  />
                </div>
                <div className="sm:col-span-7">
                  <label htmlFor="curator-note" className="sr-only">
                    Gift card message
                  </label>
                  <input
                    id="curator-note"
                    type="text"
                    value={noteMessage}
                    onChange={(e) => setNoteMessage(e.target.value)}
                    placeholder="Short keepsake message for the ivory card..."
                    maxLength={120}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#161616] border border-white/15 text-sm text-[#F4F5F7] placeholder:text-[#8E9489] focus:outline-none focus:border-[#F4F5F7]/65"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 columns: Live Architectural Box Assembly Preview */}
          <div
            className="lg:col-span-5 p-6 sm:p-8 border flex flex-col justify-between gap-6"
            style={{
              backgroundColor: 'rgba(26, 26, 25, 0.92)',
              borderColor: 'rgba(244, 245, 247, 0.16)',
              borderRadius: '16px',
            }}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <p className="text-xs font-mono-tabular tracking-[0.12em] text-[#BFC5B9]">
                    Live Box Preview
                  </p>
                  <h3
                    style={SERIF_STYLE}
                    className="text-2xl font-normal text-[#F4F5F7] mt-0.5"
                  >
                    {recipientName.trim()
                      ? `Curated for ${recipientName.trim()}`
                      : 'Your Custom Gift Box'}
                  </h3>
                </div>
                <span
                  className="w-9 h-9 rounded-xl border border-white/15 inline-flex items-center justify-center shrink-0"
                  style={{ backgroundColor: summary.finish.swatchHex }}
                  aria-hidden="true"
                >
                  <Gift
                    className="w-4 h-4"
                    style={{
                      color:
                        summary.finish.id === 'alabaster-pearl' ? '#201F1F' : '#F4F5F7',
                    }}
                  />
                </span>
              </div>

              {/* 3 Visual Compartment Slots */}
              <div className="grid grid-cols-3 gap-3" data-testid="curator-slots">
                {Array.from({ length: MAX_CUSTOM_BOX_ITEMS }).map((_, slotIdx) => {
                  const item = summary.selectedProducts[slotIdx];
                  return (
                    <div
                      key={slotIdx}
                      className="aspect-[4/3] rounded-xl overflow-hidden border flex flex-col items-center justify-center text-center relative"
                      style={{
                        borderColor: item
                          ? 'rgba(244, 245, 247, 0.25)'
                          : 'rgba(244, 245, 247, 0.1)',
                        backgroundColor: item
                          ? '#161616'
                          : 'rgba(244, 245, 247, 0.025)',
                      }}
                    >
                      {item ? (
                        <>
                          <SafeImage
                            src={item.imageUrl}
                            alt={item.imageAlt}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-x-0 bottom-0 px-2 py-1.5 bg-gradient-to-t from-black/85 via-black/45 to-transparent">
                            <p className="text-[11px] font-medium text-[#F4F5F7] truncate">
                              {item.name}
                            </p>
                          </div>
                        </>
                      ) : (
                        <span className="text-[11px] font-mono-tabular text-[#8F958A]">
                          Slot 0{slotIdx + 1}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Selected Contents Ledger */}
              <div className="space-y-2.5">
                {summary.selectedProducts.length === 0 ? (
                  <p className="text-sm text-[#AEB4A8] py-2">
                    Select one to three pieces on the left to assemble your gift box.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {summary.selectedProducts.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="text-[#E3E6DF] truncate">{item.name}</span>
                        <span className="font-mono-tabular text-[#BFC5B9] shrink-0">
                          {formatBdtPrice(item.priceBdt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Linen Note Card Preview */}
              <div
                className="p-4 rounded-xl border"
                style={{
                  backgroundColor: 'rgba(244, 245, 247, 0.05)',
                  borderColor: 'rgba(244, 245, 247, 0.12)',
                }}
              >
                <p className="text-[11px] font-mono-tabular tracking-[0.1em] text-[#AEB4A8] mb-1.5">
                  Ivory Linen Card · {summary.finish.name}
                </p>
                <p
                  style={SERIF_STYLE}
                  className="text-lg italic leading-snug text-[#F4F5F7]"
                >
                  &ldquo;
                  {noteMessage.trim() ||
                    'Chosen with thoughtfulness—crafted to make the moment endure.'}
                  &rdquo;
                </p>
              </div>
            </div>

            {/* Pricing Summary + Commit CTA */}
            <div className="space-y-4 pt-5 border-t border-white/10">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-[#BFC5B9]">
                  <span>Presentation Box ({summary.finish.name})</span>
                  <span className="font-mono-tabular">
                    {summary.boxSurchargeBdt === 0
                      ? 'Complimentary'
                      : formatBdtPrice(summary.boxSurchargeBdt)}
                  </span>
                </div>
                {summary.bundleSavingsBdt > 0 && (
                  <div className="flex justify-between text-[#DCE5C4]">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      3-Piece Combo Privilege (8%)
                    </span>
                    <span className="font-mono-tabular">
                      −{formatBdtPrice(summary.bundleSavingsBdt)}
                    </span>
                  </div>
                )}
                <div className="flex items-baseline justify-between pt-2 text-[#F4F5F7]">
                  <span className="text-sm font-medium">Custom Box Total</span>
                  <span className="text-2xl font-mono-tabular font-medium">
                    {formatBdtPrice(summary.totalBdt)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCommitBox}
                disabled={!summary.canAddToBag}
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F5F7]"
                style={{
                  backgroundColor: '#F4F5F7',
                  color: '#201F1F',
                }}
              >
                {justAdded ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    Added Custom Box to Gift Bag
                  </>
                ) : (
                  <>
                    <Gift className="w-4 h-4" aria-hidden="true" />
                    Add Custom Box to Gift Bag
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
