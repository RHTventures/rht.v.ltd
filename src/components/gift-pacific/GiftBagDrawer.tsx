import React, { useEffect, useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { SafeImage } from '../shared/SafeImage';
import {
  COMPLIMENTARY_DELIVERY_THRESHOLD_BDT,
  computeBagTotals,
  createGiftOrderReceipt,
  formatBdtPrice,
  validateGiftOrderForm,
  type GiftBagEntry,
  type GiftOrderPayload,
  type GiftOrderReceipt,
} from './giftPacificCatalog';

interface GiftBagDrawerProps {
  open: boolean;
  bag: GiftBagEntry[];
  onClose: () => void;
  onUpdateQuantity: (entryId: string, delta: number) => void;
  onRemoveEntry: (entryId: string) => void;
  onClearBag: () => void;
}

const SERIF_STYLE: React.CSSProperties = {
  fontFamily: "'Cormorant Garamond', Georgia, serif",
};

export const GiftBagDrawer: React.FC<GiftBagDrawerProps> = ({
  open,
  bag,
  onClose,
  onUpdateQuantity,
  onRemoveEntry,
  onClearBag,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'corporate-invoice'>('cod');
  const [formError, setFormError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<GiftOrderReceipt | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const totals = computeBagTotals(bag);

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: GiftOrderPayload = {
      customerName,
      phone,
      deliveryAddress,
      city,
      paymentMethod,
    };
    const error = validateGiftOrderForm(payload, bag);
    if (error) {
      setFormError(error);
      return;
    }
    setFormError(null);
    const created = createGiftOrderReceipt(payload, bag);
    setReceipt(created);
    onClearBag();
  };

  const handleCloseAndResetReceipt = () => {
    setReceipt(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gift-bag-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/70"
      onClick={handleCloseAndResetReceipt}
    >
      <aside
        className="w-full max-w-lg h-full flex flex-col border-l overflow-hidden"
        style={{
          backgroundColor: '#1B1B1A',
          borderColor: 'rgba(244, 245, 247, 0.16)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono-tabular tracking-[0.12em] text-[#BFC5B9]">
              Gift Pacific Atelier
            </p>
            <h2
              id="gift-bag-title"
              style={SERIF_STYLE}
              className="text-2xl font-normal text-[#F4F5F7]"
            >
              {receipt ? 'Order Confirmed' : `Gift Bag (${totals.itemCount})`}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCloseAndResetReceipt}
            aria-label="Close gift bag"
            className="w-9 h-9 rounded-lg border border-white/15 inline-flex items-center justify-center text-[#D5D9D0] hover:text-white hover:border-white/40 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {receipt ? (
            <div className="space-y-6" data-testid="gift-order-receipt">
              <div className="p-5 rounded-xl border border-white/15 bg-white/[0.04] space-y-3">
                <div className="flex items-center gap-2.5 text-[#E5EBD6]">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="text-sm font-medium">
                    Order #{receipt.orderNumber} Confirmed — Preparing Signature Wrapping
                  </span>
                </div>
                <p className="text-sm text-[#C9CEC2] leading-relaxed">
                  Thank you, {receipt.customerName}. Our Dhaka gifting desk will verify delivery
                  timing for {receipt.city} shortly.
                </p>
              </div>

              <div className="space-y-2.5 text-sm border-t border-white/10 pt-5">
                <div className="flex justify-between text-[#BFC5B9]">
                  <span>Payment Terms</span>
                  <span className="text-[#F4F5F7]">
                    {receipt.paymentMethod === 'cod'
                      ? 'Cash on Delivery'
                      : 'Corporate Gifting Invoice'}
                  </span>
                </div>
                <div className="flex justify-between text-[#BFC5B9]">
                  <span>Items Reserved</span>
                  <span className="font-mono-tabular text-[#F4F5F7]">{receipt.itemCount}</span>
                </div>
                <div className="flex justify-between text-[#BFC5B9]">
                  <span>Delivery</span>
                  <span className="font-mono-tabular text-[#F4F5F7]">
                    {receipt.deliveryFeeBdt === 0
                      ? 'Complimentary'
                      : formatBdtPrice(receipt.deliveryFeeBdt)}
                  </span>
                </div>
                <div className="flex justify-between pt-3 border-t border-white/10 text-base font-medium text-[#F4F5F7]">
                  <span>Total Payable</span>
                  <span className="font-mono-tabular">{formatBdtPrice(receipt.totalBdt)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseAndResetReceipt}
                className="w-full py-3.5 px-6 rounded-xl text-sm font-semibold bg-[#F4F5F7] text-[#201F1F] hover:opacity-95 transition-opacity"
              >
                Continue Exploring Curations
              </button>
            </div>
          ) : bag.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl border border-white/15 mx-auto flex items-center justify-center text-[#BFC5B9]">
                <ShoppingBag className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <p className="text-base font-medium text-[#F4F5F7]">Your gift bag is empty</p>
                <p className="text-sm text-[#AEB4A8] max-w-xs mx-auto leading-relaxed">
                  Select a signature present from our curations or compose a bespoke 3-piece box in
                  the studio.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#F4F5F7] text-[#201F1F] text-sm font-medium"
              >
                Browse Curations
              </button>
            </div>
          ) : (
            <>
              {/* Free Delivery Notice */}
              <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#D5D9D0]">
                {totals.qualifiesForFreeDelivery ? (
                  <span>
                    Complimentary signature gift wrapping and express delivery unlocked (orders over{' '}
                    <span className="font-mono-tabular">
                      {formatBdtPrice(COMPLIMENTARY_DELIVERY_THRESHOLD_BDT)}
                    </span>
                    ).
                  </span>
                ) : (
                  <span>
                    Add{' '}
                    <span className="font-mono-tabular font-medium text-[#F4F5F7]">
                      {formatBdtPrice(totals.amountToFreeDeliveryBdt)}
                    </span>{' '}
                    more for complimentary express delivery across Bangladesh.
                  </span>
                )}
              </div>

              {/* Line Items */}
              <ul className="divide-y divide-white/10">
                {bag.map((entry) => (
                  <li key={entry.entryId} className="py-4 first:pt-0 flex gap-4">
                    <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#121212] shrink-0">
                      <SafeImage
                        src={entry.imageUrl}
                        alt={entry.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-[#F4F5F7] leading-snug">
                          {entry.title}
                        </p>
                        <button
                          type="button"
                          onClick={() => onRemoveEntry(entry.entryId)}
                          aria-label={`Remove ${entry.title}`}
                          className="text-[#9FA59A] hover:text-[#F4F5F7] p-1 transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-[#AEB4A8]">{entry.subtitle}</p>
                      {entry.includedItems && entry.includedItems.length > 0 && (
                        <p className="text-xs text-[#C7CCC0]">
                          Includes: {entry.includedItems.join(' · ')}
                        </p>
                      )}
                      {entry.personalization && (
                        <p className="text-xs text-[#DCE5C4]">
                          Engraving: {entry.personalization}
                        </p>
                      )}
                      {entry.giftNote && (
                        <p className="text-xs italic text-[#C9CEC2]">
                          Card: &ldquo;{entry.giftNote}&rdquo;
                        </p>
                      )}

                      <div className="pt-2 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center rounded-lg border border-white/15 bg-[#141414]">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(entry.entryId, -1)}
                            aria-label={`Decrease quantity of ${entry.title}`}
                            className="w-8 h-8 inline-flex items-center justify-center text-[#D5D9D0] hover:text-white"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-mono-tabular text-[#F4F5F7]">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(entry.entryId, 1)}
                            aria-label={`Increase quantity of ${entry.title}`}
                            className="w-8 h-8 inline-flex items-center justify-center text-[#D5D9D0] hover:text-white"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-mono-tabular font-medium text-[#F4F5F7]">
                          {formatBdtPrice(entry.unitPriceBdt * entry.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Delivery & Order Verification Form */}
              <form
                onSubmit={handlePlaceOrder}
                className="pt-5 border-t border-white/10 space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-medium text-[#F4F5F7]">
                    Delivery &amp; Order Confirmation
                  </h3>
                  <div className="inline-flex p-0.5 rounded-lg bg-[#141414] border border-white/10">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cod')}
                      className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                        paymentMethod === 'cod'
                          ? 'bg-[#F4F5F7] text-[#201F1F] font-medium'
                          : 'text-[#BFC5B9] hover:text-white'
                      }`}
                    >
                      Cash on Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('corporate-invoice')}
                      className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                        paymentMethod === 'corporate-invoice'
                          ? 'bg-[#F4F5F7] text-[#201F1F] font-medium'
                          : 'text-[#BFC5B9] hover:text-white'
                      }`}
                    >
                      Corporate Invoice
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="order-name" className="block text-xs text-[#C9CEC2] mb-1">
                      Full Name
                    </label>
                    <input
                      id="order-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your name"
                      className="w-full px-3 py-2.5 rounded-lg bg-[#131313] border border-white/15 text-sm text-[#F4F5F7] placeholder:text-[#848A80] focus:outline-none focus:border-[#F4F5F7]/65"
                    />
                  </div>
                  <div>
                    <label htmlFor="order-phone" className="block text-xs text-[#C9CEC2] mb-1">
                      Phone Number
                    </label>
                    <input
                      id="order-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+880 17XX-XXXXXX"
                      className="w-full px-3 py-2.5 rounded-lg bg-[#131313] border border-white/15 text-sm text-[#F4F5F7] placeholder:text-[#848A80] focus:outline-none focus:border-[#F4F5F7]/65"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-8">
                    <label htmlFor="order-address" className="block text-xs text-[#C9CEC2] mb-1">
                      Delivery Address
                    </label>
                    <input
                      id="order-address"
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="House, road, sector / area"
                      className="w-full px-3 py-2.5 rounded-lg bg-[#131313] border border-white/15 text-sm text-[#F4F5F7] placeholder:text-[#848A80] focus:outline-none focus:border-[#F4F5F7]/65"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label htmlFor="order-city" className="block text-xs text-[#C9CEC2] mb-1">
                      City
                    </label>
                    <input
                      id="order-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Dhaka"
                      className="w-full px-3 py-2.5 rounded-lg bg-[#131313] border border-white/15 text-sm text-[#F4F5F7] placeholder:text-[#848A80] focus:outline-none focus:border-[#F4F5F7]/65"
                    />
                  </div>
                </div>

                {formError && (
                  <p role="alert" className="text-xs text-[#F5C2B8]">
                    {formError}
                  </p>
                )}

                <div className="pt-3 border-t border-white/10 space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#BFC5B9]">
                    <span>Subtotal</span>
                    <span className="font-mono-tabular">{formatBdtPrice(totals.subtotalBdt)}</span>
                  </div>
                  <div className="flex justify-between text-[#BFC5B9]">
                    <span>Gift Wrapping &amp; Linen Card</span>
                    <span className="font-mono-tabular">Complimentary</span>
                  </div>
                  <div className="flex justify-between text-[#BFC5B9]">
                    <span>Delivery</span>
                    <span className="font-mono-tabular">
                      {totals.deliveryFeeBdt === 0
                        ? 'Complimentary'
                        : formatBdtPrice(totals.deliveryFeeBdt)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 text-base font-medium text-[#F4F5F7]">
                    <span>Total</span>
                    <span className="font-mono-tabular">{formatBdtPrice(totals.totalBdt)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 px-6 rounded-xl text-sm font-semibold bg-[#F4F5F7] text-[#201F1F] hover:opacity-95 transition-opacity"
                >
                  Confirm Gift Order · {formatBdtPrice(totals.totalBdt)}
                </button>
              </form>
            </>
          )}
        </div>
      </aside>
    </div>
  );
};
