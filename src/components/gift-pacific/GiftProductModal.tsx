import React, { useEffect, useState } from 'react';
import { Check, ShoppingBag, X } from 'lucide-react';
import { SafeImage } from '../shared/SafeImage';
import { formatBdtPrice, type GiftProduct } from './giftPacificCatalog';

interface GiftProductModalProps {
  product: GiftProduct | null;
  onClose: () => void;
  onAddToBag: (
    product: GiftProduct,
    options: { personalization?: string; giftNote?: string }
  ) => void;
}

const SERIF_STYLE: React.CSSProperties = {
  fontFamily: "'Cormorant Garamond', Georgia, serif",
};

export const GiftProductModal: React.FC<GiftProductModalProps> = ({
  product,
  onClose,
  onAddToBag,
}) => {
  const [personalization, setPersonalization] = useState('');
  const [giftNote, setGiftNote] = useState('');

  useEffect(() => {
    setPersonalization('');
    setGiftNote('');
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddToBag(product, {
      personalization: product.personalizable ? personalization : undefined,
      giftNote,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gift-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border grid grid-cols-1 lg:grid-cols-12"
        style={{
          backgroundColor: '#1E1E1D',
          borderColor: 'rgba(244, 245, 247, 0.18)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Studio Photography */}
        <div className="lg:col-span-6 bg-[#141414] flex flex-col justify-between">
          <div className="aspect-[4/3] lg:h-full w-full overflow-hidden">
            <SafeImage
              src={product.imageUrl}
              alt={product.imageAlt}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Right Contiguous Purchase & Personalization Panel */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6"
        >
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-mono-tabular tracking-[0.12em] text-[#BFC5B9]">
                  {product.categoryLabel} · {product.editionNote}
                </p>
                <h2
                  id="gift-modal-title"
                  style={SERIF_STYLE}
                  className="text-3xl font-normal text-[#F4F5F7] leading-tight"
                >
                  {product.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close product preview"
                className="w-9 h-9 rounded-lg border border-white/15 inline-flex items-center justify-center text-[#D5D9D0] hover:text-white hover:border-white/40 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-2xl font-mono-tabular font-medium text-[#F4F5F7]">
              {formatBdtPrice(product.priceBdt)}
            </p>

            <p className="text-sm leading-relaxed text-[#C9CEC2]">{product.summary}</p>

            <div className="pt-4 border-t border-white/10 space-y-2">
              <p className="text-xs font-mono-tabular tracking-[0.1em] text-[#AEB4A8]">
                Inside the Presentation
              </p>
              <ul className="space-y-1.5">
                {product.contents.map((line) => (
                  <li
                    key={line}
                    className="flex items-start gap-2.5 text-sm text-[#DDE0D9]"
                  >
                    <Check
                      className="w-4 h-4 mt-0.5 text-[#D8DDD0] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            {product.personalizable && (
              <div className="space-y-1.5 pt-2">
                <label
                  htmlFor="product-personalization-input"
                  className="block text-xs font-medium text-[#E3E6DF]"
                >
                  Personalization / Engraving (Optional)
                </label>
                <input
                  id="product-personalization-input"
                  type="text"
                  value={personalization}
                  onChange={(e) => setPersonalization(e.target.value)}
                  placeholder={product.personalizationHint || 'Initials or short date'}
                  maxLength={32}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#141414] border border-white/15 text-sm text-[#F4F5F7] placeholder:text-[#888E83] focus:outline-none focus:border-[#F4F5F7]/65"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="product-gift-note-input"
                className="block text-xs font-medium text-[#E3E6DF]"
              >
                Complimentary Gift Card Message (Optional)
              </label>
              <textarea
                id="product-gift-note-input"
                rows={2}
                value={giftNote}
                onChange={(e) => setGiftNote(e.target.value)}
                placeholder="Write a personal note to be printed on our ivory cotton card..."
                maxLength={140}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#141414] border border-white/15 text-sm text-[#F4F5F7] placeholder:text-[#888E83] focus:outline-none focus:border-[#F4F5F7]/65 resize-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 space-y-2.5">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F5F7]"
              style={{
                backgroundColor: '#F4F5F7',
                color: '#201F1F',
              }}
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              Add to Gift Bag · {formatBdtPrice(product.priceBdt)}
            </button>
            <p className="text-xs text-center text-[#A9AEA4]">
              {product.materialNote}
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};
