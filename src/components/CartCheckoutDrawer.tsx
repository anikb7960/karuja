import { useEffect, useState, type FormEvent } from 'react';
import { Check, Minus, Plus, Scissors, ShieldCheck, Trash2, X } from 'lucide-react';
import {
  BLOUSE_PIECE_OPTIONS,
  FLAT_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  formatBlouseSummary,
  formatINR,
  type BlouseMeasurements,
  type BlousePieceSelection,
  type CartItem,
  type MeasurementUnit,
  type Order,
  type PaymentMethod,
} from '../types';
import { useAuth } from '../context/AuthContext';
import { getReadableErrorMessage } from '../lib/firebase';
import { GoogleSignInButton } from './GoogleSignInButton';
import { SariImage } from './SariImage';

interface CartCheckoutDrawerProps {
  open: boolean;
  items: CartItem[];
  isDirectBuy?: boolean;
  onClose: () => void;
  onUpdateQty: (sariId: string, delta: number) => void;
  onRemoveItem: (sariId: string) => void;
  onPlaceOrder: (payload: {
    buyerName: string;
    buyerEmail: string;
    phone: string;
    shippingAddress: string;
    city: string;
    postalCode: string;
    paymentMethod: PaymentMethod;
    blouseStitching: BlouseMeasurements;
  }) => Promise<Order>;
  onViewOrders: () => void;
}

export function CartCheckoutDrawer({
  open,
  items,
  isDirectBuy = false,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  onViewOrders,
}: CartCheckoutDrawerProps) {
  const { user, signInWithGoogle } = useAuth();
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [buyerName, setBuyerName] = useState('');
  const [phone, setPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI Instant');
  const [cardLast4, setCardLast4] = useState('');
  const [blousePieceSelection, setBlousePieceSelection] = useState<BlousePieceSelection>(
    'Unstitched Blouse Piece (Included)'
  );
  const [measurementUnit, setMeasurementUnit] = useState<MeasurementUnit>('in');
  const [bust, setBust] = useState('');
  const [sleeveLength, setSleeveLength] = useState('');
  const [stitchingNotes, setStitchingNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // Reset checkout draft and receipt whenever the authenticated account changes
  useEffect(() => {
    setStep('bag');
    setBuyerName(user?.displayName || '');
    setPhone('');
    setShippingAddress('');
    setCity('');
    setPostalCode('');
    setCardLast4('');
    setBlousePieceSelection('Unstitched Blouse Piece (Included)');
    setMeasurementUnit('in');
    setBust('');
    setSleeveLength('');
    setStitchingNotes('');
    setError(null);
    setConfirmedOrder(null);
  }, [user?.uid, user?.displayName]);

  // Open straight on Checkout step when triggered via direct Buy Now
  useEffect(() => {
    if (!open) return;
    if (isDirectBuy && items.length > 0 && !confirmedOrder) {
      setStep('checkout');
      setError(null);
    } else if (!isDirectBuy && !confirmedOrder) {
      setStep('bag');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isDirectBuy]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const total = subtotal + shippingFee;

  const handleClose = () => {
    setError(null);
    if (step === 'confirmed') {
      setStep('bag');
      setConfirmedOrder(null);
    }
    onClose();
  };

  const proceedToCheckout = () => {
    setError(null);
    if (user?.displayName && !buyerName) {
      setBuyerName(user.displayName);
    }
    setStep('checkout');
  };

  const handleSubmitOrder = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      const signedIn = await signInWithGoogle();
      if (!signedIn) {
        setError('Please sign in with Google to place a verified order.');
        return;
      }
    }

    if (buyerName.trim().length < 2) return setError('Enter the recipient’s full name.');
    if (phone.trim().length < 6) return setError('Enter a valid contact phone number.');
    if (shippingAddress.trim().length < 5) return setError('Enter your complete delivery street address.');
    if (city.trim().length < 2) return setError('Enter your city.');
    if (postalCode.trim().length < 3) return setError('Enter a valid postal / PIN code.');

    const cleanBust = bust.trim();
    const cleanSleeve = sleeveLength.trim();
    if (blousePieceSelection === 'Custom Stitched Blouse') {
      const bustNum = Number(cleanBust);
      const sleeveNum = Number(cleanSleeve);
      const [bustMin, bustMax] = measurementUnit === 'in' ? [24, 60] : [60, 155];
      const [sleeveMin, sleeveMax] = measurementUnit === 'in' ? [1, 30] : [2, 76];

      if (!cleanBust || Number.isNaN(bustNum) || bustNum < bustMin || bustNum > bustMax) {
        return setError(
          `Enter a valid bust measurement between ${bustMin} and ${bustMax} ${measurementUnit}.`
        );
      }
      if (!cleanSleeve || Number.isNaN(sleeveNum) || sleeveNum < sleeveMin || sleeveNum > sleeveMax) {
        return setError(
          `Enter a valid sleeve length between ${sleeveMin} and ${sleeveMax} ${measurementUnit}.`
        );
      }
    }

    const blouseStitching: BlouseMeasurements = {
      blousePieceSelection,
      bust: blousePieceSelection === 'Custom Stitched Blouse' ? cleanBust.slice(0, 16) : '',
      sleeveLength:
        blousePieceSelection === 'Custom Stitched Blouse' ? cleanSleeve.slice(0, 16) : '',
      unit: measurementUnit,
      notes:
        blousePieceSelection === 'Custom Stitched Blouse'
          ? stitchingNotes.trim().slice(0, 240)
          : '',
    };

    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        buyerName: buyerName.trim(),
        buyerEmail: user?.email || '',
        phone: phone.trim(),
        shippingAddress: shippingAddress.trim(),
        city: city.trim(),
        postalCode: postalCode.trim(),
        paymentMethod,
        blouseStitching,
      });
      setConfirmedOrder(order);
      setStep('confirmed');
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F1D1B]/50 backdrop-blur-[2px] flex items-end sm:items-stretch sm:justify-end"
      onClick={handleClose}
    >
      <aside
        className="w-full sm:max-w-lg bg-[#FAF9F7] h-[94dvh] sm:h-full rounded-t-2xl sm:rounded-none flex flex-col border-t sm:border-t-0 sm:border-l border-[#1F1D1B]/10 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Bag and Checkout"
      >
        {/* Mobile grab handle */}
        <div
          className="sm:hidden w-10 h-1 bg-[#1F1D1B]/20 rounded-full mx-auto mt-2.5 mb-0.5 shrink-0"
          aria-hidden="true"
        />

        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#1F1D1B]/10 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#1F1D1B]">
              {step === 'bag' && 'Shopping Bag'}
              {step === 'checkout' && 'Secure Checkout'}
              {step === 'confirmed' && 'Order Confirmed'}
            </h2>
            {step === 'bag' && user && (
              <p className="text-xs text-[#6B655E] tabular-nums">
                {items.reduce((sum, i) => sum + i.quantity, 0)} item(s) selected
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bag"
            className="w-10 h-10 flex items-center justify-center text-[#1F1D1B] hover:text-[#7A232E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {!user ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <p className="text-xs text-[#6B655E] mb-2">Customer Bag</p>
              <h3 className="font-serif text-3xl font-semibold text-[#1F1D1B] mb-2.5">
                Sign in to view your bag
              </h3>
              <p className="text-sm text-[#6B655E] max-w-xs leading-relaxed mb-7">
                Sign in with your Google account so your selected saris and checkout details stay
                private to your account.
              </p>
              <div className="w-full max-w-[260px]">
                <GoogleSignInButton
                  label="Continue with Google"
                  onClick={() => void signInWithGoogle()}
                />
              </div>
            </div>
          ) : (
            <>
              {step === 'bag' && (
                <>
                  {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <p className="font-serif text-2xl text-[#1F1D1B] mb-2">Your bag is empty</p>
                  <p className="text-sm text-[#6B655E] max-w-xs mb-6">
                    Explore our handloom silks and modern drapes to begin curating your look.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-6 py-2.5 text-xs font-medium bg-[#1F1D1B] text-white hover:bg-[#7A232E] transition-colors cursor-pointer"
                  >
                    Continue Browsing
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#1F1D1B]/10">
                  {items.map((item) => (
                    <li key={item.sariId} className="py-5 flex gap-4">
                      <div className="w-20 h-28 bg-[#F3F1ED] shrink-0 overflow-hidden">
                        <SariImage src={item.imageUrl} alt={item.name} label={item.name} />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-semibold text-[#1F1D1B] leading-snug">
                              {item.name}
                            </h3>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.sariId)}
                              aria-label={`Remove ${item.name}`}
                              className="text-[#6B655E] hover:text-[#7A232E] p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-xs text-[#6B655E] mt-1">
                            {item.fabric} · {item.colorName}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-3">
                          <div className="inline-flex items-center border border-[#1F1D1B]/15 bg-white">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.sariId, -1)}
                              aria-label="Decrease quantity"
                              className="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center hover:bg-[#F3F1ED] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                            </button>
                            <span className="w-9 sm:w-8 text-center text-xs font-mono tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.sariId, 1)}
                              aria-label="Increase quantity"
                              className="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center hover:bg-[#F3F1ED] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                            </button>
                          </div>
                          <span className="font-mono text-sm font-medium text-[#1F1D1B] tabular-nums">
                            {formatINR(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-5">
              <div className="flex items-center gap-2 text-xs text-[#1F1D1B] bg-[#F3F1ED] p-3.5 border border-[#1F1D1B]/10">
                <ShieldCheck className="w-4 h-4 text-[#7A232E] shrink-0" aria-hidden="true" />
                <span>
                  Verified boutique checkout. Orders are recorded securely to your account.
                </span>
              </div>

              {isDirectBuy && items.length > 0 && (
                <div className="flex items-center gap-3 p-3 bg-white border border-[#1F1D1B]/10">
                  <div className="w-12 h-16 bg-[#F3F1ED] shrink-0 overflow-hidden">
                    <SariImage
                      src={items[0].imageUrl}
                      alt={items[0].name}
                      label={items[0].name}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-medium tracking-wider uppercase text-[#7A232E]">
                      Direct Purchase
                    </p>
                    <p className="text-xs font-semibold text-[#1F1D1B] truncate">{items[0].name}</p>
                    <p className="text-[11px] text-[#6B655E]">
                      {items[0].fabric} · {items[0].colorName} · Qty {items[0].quantity}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#1F1D1B] tabular-nums shrink-0">
                    {formatINR(items[0].price * items[0].quantity)}
                  </span>
                </div>
              )}

              {!user && (
                <div className="p-4 bg-white border border-[#1F1D1B]/15 flex items-center justify-between gap-4">
                  <p className="text-xs text-[#3F3A35]">
                    Sign in with Google to verify your order and track dispatch.
                  </p>
                  <GoogleSignInButton
                    label="Continue with Google"
                    fullWidth={false}
                    onClick={() => void signInWithGoogle()}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#1F1D1B] mb-1.5" htmlFor="co-name">
                  Recipient Full Name
                </label>
                <input
                  id="co-name"
                  required
                  maxLength={100}
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Priya Sharma"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1F1D1B] mb-1.5" htmlFor="co-phone">
                  Mobile Number
                </label>
                <input
                  id="co-phone"
                  required
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98201 44510"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1F1D1B] mb-1.5" htmlFor="co-address">
                  Street Address &amp; Landmark
                </label>
                <textarea
                  id="co-address"
                  required
                  rows={2}
                  maxLength={280}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="14B Heritage Lane, Near Park Circle"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1F1D1B] mb-1.5" htmlFor="co-city">
                    City
                  </label>
                  <input
                    id="co-city"
                    required
                    maxLength={80}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Mumbai"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1F1D1B] mb-1.5" htmlFor="co-pin">
                    PIN / Postal Code
                  </label>
                  <input
                    id="co-pin"
                    required
                    maxLength={24}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="400001"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                  />
                </div>
              </div>

              {/* Blouse Piece & Custom Stitching Section */}
              <div className="pt-2 border-t border-[#1F1D1B]/10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Scissors className="w-3.5 h-3.5 text-[#7A232E] shrink-0" aria-hidden="true" />
                    <p className="text-xs font-medium text-[#1F1D1B]">
                      Blouse Piece &amp; Stitching
                    </p>
                  </div>
                  {blousePieceSelection === 'Custom Stitched Blouse' && (
                    <div
                      role="group"
                      aria-label="Measurement unit"
                      className="inline-flex border border-[#1F1D1B]/15 bg-white text-[11px] font-mono"
                    >
                      {(['in', 'cm'] as MeasurementUnit[]).map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setMeasurementUnit(u)}
                          className={`px-2.5 py-1 transition-colors cursor-pointer ${
                            measurementUnit === u
                              ? 'bg-[#1F1D1B] text-[#FAF9F7]'
                              : 'text-[#6B655E] hover:text-[#1F1D1B]'
                          }`}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {BLOUSE_PIECE_OPTIONS.map((option) => {
                    const helperText =
                      option === 'Unstitched Blouse Piece (Included)'
                        ? 'Folded with sari'
                        : option === 'Custom Stitched Blouse'
                          ? 'Tailored to measure'
                          : 'Sari drape only';
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setBlousePieceSelection(option)}
                        className={`w-full px-4 py-3 text-left text-xs font-medium border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          blousePieceSelection === option
                            ? 'border-[#7A232E] bg-[#7A232E]/5 text-[#1F1D1B]'
                            : 'border-[#1F1D1B]/15 bg-white text-[#6B655E] hover:border-[#1F1D1B]/40'
                        }`}
                      >
                        <span>{option}</span>
                        <span className="font-mono text-[11px] shrink-0">{helperText}</span>
                      </button>
                    );
                  })}
                </div>

                {blousePieceSelection === 'Custom Stitched Blouse' && (
                  <div className="p-4 bg-white border border-[#1F1D1B]/15 space-y-3.5">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          className="block text-xs font-medium text-[#1F1D1B] mb-1.5"
                          htmlFor="co-bust"
                        >
                          Bust ({measurementUnit})
                        </label>
                        <div className="relative">
                          <input
                            id="co-bust"
                            type="text"
                            inputMode="decimal"
                            required
                            maxLength={16}
                            value={bust}
                            onChange={(e) =>
                              setBust(e.target.value.replace(/[^0-9.]/g, '').slice(0, 6))
                            }
                            placeholder={measurementUnit === 'in' ? '34' : '86'}
                            className="w-full pl-3.5 pr-9 py-2.5 text-sm font-mono bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-[#6B655E]">
                            {measurementUnit}
                          </span>
                        </div>
                      </div>
                      <div>
                        <label
                          className="block text-xs font-medium text-[#1F1D1B] mb-1.5"
                          htmlFor="co-sleeve"
                        >
                          Sleeve Length ({measurementUnit})
                        </label>
                        <div className="relative">
                          <input
                            id="co-sleeve"
                            type="text"
                            inputMode="decimal"
                            required
                            maxLength={16}
                            value={sleeveLength}
                            onChange={(e) =>
                              setSleeveLength(e.target.value.replace(/[^0-9.]/g, '').slice(0, 6))
                            }
                            placeholder={measurementUnit === 'in' ? '10' : '25'}
                            className="w-full pl-3.5 pr-9 py-2.5 text-sm font-mono bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-[#6B655E]">
                            {measurementUnit}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        className="block text-[11px] text-[#6B655E] mb-1"
                        htmlFor="co-stitch-notes"
                      >
                        Tailoring notes (optional — neckline, padding, fit preference)
                      </label>
                      <input
                        id="co-stitch-notes"
                        type="text"
                        maxLength={240}
                        value={stitchingNotes}
                        onChange={(e) => setStitchingNotes(e.target.value)}
                        placeholder="e.g. Sweetheart front, deep U back, padded"
                        className="w-full px-3.5 py-2 text-xs bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-[#1F1D1B]/10">
                <p className="text-xs font-medium text-[#1F1D1B] mb-2">Payment Method</p>
                <div className="grid grid-cols-1 gap-2">
                  {(['UPI Instant', 'Card (Verified)', 'Cash on Delivery'] as PaymentMethod[]).map(
                    (method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`w-full px-4 py-3 text-left text-xs font-medium border flex items-center justify-between transition-colors cursor-pointer ${
                          paymentMethod === method
                            ? 'border-[#7A232E] bg-[#7A232E]/5 text-[#1F1D1B]'
                            : 'border-[#1F1D1B]/15 bg-white text-[#6B655E] hover:border-[#1F1D1B]/40'
                        }`}
                      >
                        <span>{method}</span>
                        <span className="font-mono text-[11px]">
                          {method === 'Cash on Delivery' ? 'Pay at doorstep' : 'Instant verification'}
                        </span>
                      </button>
                    )
                  )}
                </div>

                {paymentMethod === 'Card (Verified)' && (
                  <div className="mt-3 p-3.5 bg-white border border-[#1F1D1B]/10">
                    <label className="block text-[11px] text-[#6B655E] mb-1" htmlFor="co-card">
                      Card ending digits (reference only — no real card is charged)
                    </label>
                    <input
                      id="co-card"
                      maxLength={4}
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="4242"
                      className="w-28 px-3 py-1.5 text-sm font-mono bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                    />
                  </div>
                )}
              </div>

              {error && (
                <p className="text-xs text-[#7A232E] bg-[#7A232E]/10 px-3.5 py-2.5 border border-[#7A232E]/20">
                  {error}
                </p>
              )}
            </form>
          )}

          {step === 'confirmed' && confirmedOrder && (
            <div className="py-6 space-y-6">
              <div className="w-12 h-12 bg-[#105B3D]/10 text-[#105B3D] flex items-center justify-center">
                <Check className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-[#6B655E] mb-1 font-mono">{confirmedOrder.orderNumber}</p>
                <h3 className="font-serif text-3xl text-[#1F1D1B] mb-2">
                  Thank you, {confirmedOrder.buyerName}
                </h3>
                <p className="text-sm text-[#6B655E] leading-relaxed">
                  Order {confirmedOrder.orderNumber} is confirmed and queued for packing at our
                  atelier. You can track label generation and courier dispatch in My Orders.
                </p>
              </div>

              <div className="border-y border-[#1F1D1B]/10 py-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6B655E]">Payment</span>
                  <span className="text-[#1F1D1B] font-medium">
                    {confirmedOrder.paymentMethod} · {confirmedOrder.paymentStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B655E]">Ship To</span>
                  <span className="text-[#1F1D1B] font-medium text-right max-w-[220px]">
                    {confirmedOrder.shippingAddress}, {confirmedOrder.city} {confirmedOrder.postalCode}
                  </span>
                </div>
                {confirmedOrder.blouseStitching && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#6B655E] shrink-0">Blouse</span>
                    <span className="text-[#1F1D1B] font-medium text-right max-w-[240px]">
                      {formatBlouseSummary(confirmedOrder.blouseStitching)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-[#1F1D1B]/10">
                  <span className="text-[#1F1D1B] font-semibold">Total Amount</span>
                  <span className="font-mono font-semibold text-[#1F1D1B] tabular-nums">
                    {formatINR(confirmedOrder.total)}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onViewOrders();
                  }}
                  className="w-full py-3 bg-[#7A232E] text-white text-sm font-medium hover:bg-[#5E1A23] transition-colors cursor-pointer"
                >
                  Track in My Orders
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-3 border border-[#1F1D1B]/20 text-sm font-medium text-[#1F1D1B] hover:bg-[#F3F1ED] transition-colors cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          )}
            </>
          )}
        </div>

        {/* Footer Totals */}
        {user && step !== 'confirmed' && items.length > 0 && (
          <div className="px-5 sm:px-6 pt-4 pb-4 pb-safe border-t border-[#1F1D1B]/10 bg-white space-y-3.5 shrink-0">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#6B655E]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6B655E]">
                <span>Insured Shipping</span>
                <span className="font-mono tabular-nums">
                  {shippingFee === 0 ? 'Complimentary' : formatINR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#1F1D1B] pt-2 border-t border-[#1F1D1B]/10">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatINR(total)}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={proceedToCheckout}
                className="w-full py-3.5 bg-[#7A232E] text-white text-sm font-medium hover:bg-[#5E1A23] transition-colors cursor-pointer"
              >
                Proceed to Secure Checkout
              </button>
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => (isDirectBuy ? handleClose() : setStep('bag'))}
                  className="px-4 py-3.5 border border-[#1F1D1B]/20 text-xs font-medium text-[#1F1D1B] hover:bg-[#F3F1ED] cursor-pointer"
                >
                  {isDirectBuy ? 'Cancel' : 'Back'}
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 py-3.5 bg-[#7A232E] text-white text-sm font-medium hover:bg-[#5E1A23] disabled:bg-[#B8B1A8] transition-colors cursor-pointer"
                >
                  {submitting ? 'Confirming Order…' : `Place Order · ${formatINR(total)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
