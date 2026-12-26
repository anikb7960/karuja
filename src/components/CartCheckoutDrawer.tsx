import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Scissors,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  ADDRESS_LABELS,
  BLOUSE_PIECE_OPTIONS,
  FLAT_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  formatBlouseSummary,
  formatINR,
  type AddressLabel,
  type BlouseMeasurements,
  type BlousePieceSelection,
  type CartItem,
  type MeasurementUnit,
  type Order,
  type PaymentMethod,
  type SavedAddress,
} from '../types';
import { useAuth } from '../context/AuthContext';
import { getReadableErrorMessage } from '../lib/firebase';
import { GoogleSignInButton } from './GoogleSignInButton';
import { SariImage } from './SariImage';

interface CartCheckoutDrawerProps {
  open: boolean;
  items: CartItem[];
  isDirectBuy?: boolean;
  savedAddresses: SavedAddress[];
  onSaveAddress: (addr: {
    label: AddressLabel;
    recipientName: string;
    phone: string;
    shippingAddress: string;
    city: string;
    postalCode: string;
  }) => Promise<SavedAddress | null>;
  onDeleteAddress: (addressId: string) => Promise<void>;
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

const BLOUSE_OPTION_META: Record<
  BlousePieceSelection,
  { shortTitle: string; helper: string }
> = {
  'Unstitched Blouse Piece (Included)': {
    shortTitle: 'Unstitched Blouse Piece',
    helper: 'Included · folded with sari',
  },
  'Custom Stitched Blouse': {
    shortTitle: 'Custom Stitched Blouse',
    helper: 'Tailored to your measurements',
  },
  'No Blouse Piece Needed': {
    shortTitle: 'No Blouse Piece',
    helper: 'Sari drape only',
  },
};

export function CartCheckoutDrawer({
  open,
  items,
  isDirectBuy = false,
  savedAddresses,
  onSaveAddress,
  onDeleteAddress,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  onViewOrders,
}: CartCheckoutDrawerProps) {
  const { user, signInWithGoogle } = useAuth();
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [useNewAddress, setUseNewAddress] = useState(true);
  const [saveNewAddress, setSaveNewAddress] = useState(true);
  const [addressLabel, setAddressLabel] = useState<AddressLabel>('Home');
  const [savingAddressOnly, setSavingAddressOnly] = useState(false);

  const [buyerName, setBuyerName] = useState('');
  const [phone, setPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [pinStatus, setPinStatus] = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle');
  const [pinMessage, setPinMessage] = useState<string | null>(null);
  const [verifiedPin, setVerifiedPin] = useState('');
  const [verifiedPinCity, setVerifiedPinCity] = useState('');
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
    setSelectedAddressId(null);
    setUseNewAddress(true);
    setSaveNewAddress(true);
    setAddressLabel('Home');
    setBuyerName(user?.displayName || '');
    setPhone('');
    setShippingAddress('');
    setCity('');
    setPostalCode('');
    setPinStatus('idle');
    setPinMessage(null);
    setVerifiedPin('');
    setVerifiedPinCity('');
    setCardLast4('');
    setBlousePieceSelection('Unstitched Blouse Piece (Included)');
    setMeasurementUnit('in');
    setBust('');
    setSleeveLength('');
    setStitchingNotes('');
    setError(null);
    setConfirmedOrder(null);
  }, [user?.uid, user?.displayName]);

  // Auto-select first saved address when saved addresses load during checkout
  useEffect(() => {
    if (!open || step !== 'checkout') return;
    if (savedAddresses.length > 0 && !selectedAddressId && !shippingAddress.trim()) {
      const first = savedAddresses[0];
      setSelectedAddressId(first.id);
      setUseNewAddress(false);
      setBuyerName(first.recipientName);
      setPhone(first.phone);
      setShippingAddress(first.shippingAddress);
      setCity(first.city);
      setPostalCode(first.postalCode);
    } else if (savedAddresses.length === 0) {
      setSelectedAddressId(null);
      setUseNewAddress(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, step, savedAddresses.length]);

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

  // Verify 6-digit Indian PIN code against /api/pincode/:pin
  const verifyPinCode = async (rawPin: string): Promise<boolean> => {
    const cleanPin = rawPin.replace(/\D/g, '').slice(0, 6);
    if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
      setPinStatus('invalid');
      setPinMessage('Enter a valid 6-digit Indian PIN code (cannot start with 0).');
      setVerifiedPin('');
      setVerifiedPinCity('');
      return false;
    }

    if (pinStatus === 'valid' && verifiedPin === cleanPin) {
      return true;
    }

    setPinStatus('checking');
    setPinMessage(null);
    try {
      const response = await fetch(`/api/pincode/${cleanPin}`);
      const data = (await response.json()) as {
        valid?: boolean;
        district?: string;
        state?: string;
        error?: string;
      };
      if (!response.ok || !data.valid) {
        setPinStatus('invalid');
        setPinMessage(data.error || `PIN code ${cleanPin} could not be verified.`);
        setVerifiedPin('');
        setVerifiedPinCity('');
        return false;
      }

      const locationParts = [data.district, data.state].filter(Boolean);
      const locationText = locationParts.length > 0 ? locationParts.join(', ') : 'India';
      setPinStatus('valid');
      setVerifiedPin(cleanPin);
      setVerifiedPinCity(data.district || '');
      setPinMessage(`Verified · ${locationText}`);
      setCity((prev) => (prev.trim() ? prev : data.district || prev));
      return true;
    } catch {
      setPinStatus('invalid');
      setPinMessage('Could not verify PIN code. Please check your connection and retry.');
      setVerifiedPin('');
      setVerifiedPinCity('');
      return false;
    }
  };

  // Auto-verify as soon as 6 digits are entered for a new address
  useEffect(() => {
    if (!open || step !== 'checkout' || !useNewAddress) return;
    if (postalCode.length === 0) {
      setPinStatus('idle');
      setPinMessage(null);
      setVerifiedPin('');
      setVerifiedPinCity('');
      return;
    }
    if (postalCode.length < 6) {
      setPinStatus('idle');
      setPinMessage(null);
      setVerifiedPin('');
      setVerifiedPinCity('');
      return;
    }
    if (verifiedPin === postalCode && pinStatus === 'valid') return;
    const timer = window.setTimeout(() => {
      void verifyPinCode(postalCode);
    }, 250);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postalCode, open, step, useNewAddress]);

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

  const applySavedAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    setUseNewAddress(false);
    setBuyerName(addr.recipientName);
    setPhone(addr.phone);
    setShippingAddress(addr.shippingAddress);
    setCity(addr.city);
    setPostalCode(addr.postalCode);
    setError(null);
  };

  const switchToNewAddress = () => {
    setSelectedAddressId(null);
    setUseNewAddress(true);
    setBuyerName(user?.displayName || '');
    setPhone('');
    setShippingAddress('');
    setCity('');
    setPostalCode('');
    setPinStatus('idle');
    setPinMessage(null);
    setVerifiedPin('');
    setVerifiedPinCity('');
    setSaveNewAddress(true);
    setError(null);
  };

  const handleDeleteSavedAddress = async (addressId: string) => {
    await onDeleteAddress(addressId);
    if (selectedAddressId === addressId) {
      const remaining = savedAddresses.filter((a) => a.id !== addressId);
      if (remaining.length > 0) {
        applySavedAddress(remaining[0]);
      } else {
        switchToNewAddress();
      }
    }
  };

  const validateDeliveryFields = (): string | null => {
    if (buyerName.trim().length < 2) return 'Enter the recipient’s full name.';
    if (phone.trim().length < 6) return 'Enter a valid contact phone number.';
    if (shippingAddress.trim().length < 5) return 'Enter your complete delivery street address.';
    if (city.trim().length < 2) return 'Enter your city.';
    if (!/^[1-9][0-9]{5}$/.test(postalCode.trim())) {
      return 'Enter a valid 6-digit Indian PIN code (cannot start with 0).';
    }
    return null;
  };

  const handleSaveAddressNow = async () => {
    setError(null);
    const validationError = validateDeliveryFields();
    if (validationError) {
      setError(validationError);
      return;
    }
    setSavingAddressOnly(true);
    try {
      const isPinVerified = await verifyPinCode(postalCode);
      if (!isPinVerified) {
        setError('Please enter a verified 6-digit Indian PIN code before saving this address.');
        return;
      }
      const saved = await onSaveAddress({
        label: addressLabel,
        recipientName: buyerName.trim(),
        phone: phone.trim(),
        shippingAddress: shippingAddress.trim(),
        city: city.trim(),
        postalCode: postalCode.trim(),
      });
      if (saved) {
        setSelectedAddressId(saved.id);
        setUseNewAddress(false);
      }
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setSavingAddressOnly(false);
    }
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

    const deliveryError = validateDeliveryFields();
    if (deliveryError) return setError(deliveryError);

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
      if (useNewAddress) {
        const isPinVerified = await verifyPinCode(postalCode);
        if (!isPinVerified) {
          setError('Please enter a verified 6-digit Indian PIN code to continue.');
          return;
        }
      }

      if (useNewAddress && saveNewAddress && user) {
        await onSaveAddress({
          label: addressLabel,
          recipientName: buyerName.trim(),
          phone: phone.trim(),
          shippingAddress: shippingAddress.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
        });
      }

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
        className="w-full sm:max-w-lg bg-[#FAF9F7] h-[96dvh] sm:h-full rounded-t-2xl sm:rounded-none flex flex-col border-t sm:border-t-0 sm:border-l border-[#1F1D1B]/10 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Bag and Checkout"
      >
        {/* Mobile grab handle */}
        <div
          className="sm:hidden w-10 h-1 bg-[#1F1D1B]/20 rounded-full mx-auto mt-2 mb-0.5 shrink-0"
          aria-hidden="true"
        />

        {/* Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-5 border-b border-[#1F1D1B]/10 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1F1D1B]">
              {step === 'bag' && 'Shopping Bag'}
              {step === 'checkout' && 'Secure Checkout'}
              {step === 'confirmed' && 'Order Confirmed'}
            </h2>
            {step === 'bag' && user && (
              <p className="text-xs text-[#6B655E] tabular-nums">
                {items.reduce((sum, i) => sum + i.quantity, 0)} item(s) selected
              </p>
            )}
            {step === 'checkout' && user && (
              <p className="text-[11px] text-[#6B655E]">
                {items.reduce((sum, i) => sum + i.quantity, 0)} item(s) · Verified checkout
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
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-6">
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
                        <li key={item.sariId} className="py-4 sm:py-5 flex gap-3.5 sm:gap-4">
                          <div className="w-20 h-26 sm:h-28 bg-[#F3F1ED] shrink-0 overflow-hidden">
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
                <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-5 pb-2">
                  {/* Compact direct-buy preview */}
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
                        <p className="text-xs font-semibold text-[#1F1D1B] truncate">
                          {items[0].name}
                        </p>
                        <p className="text-[11px] text-[#6B655E]">
                          {items[0].fabric} · {items[0].colorName} · Qty {items[0].quantity}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#1F1D1B] tabular-nums shrink-0">
                        {formatINR(items[0].price * items[0].quantity)}
                      </span>
                    </div>
                  )}

                  {/* Section 1: Delivery Address (with Saved Addresses) */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#7A232E] shrink-0" aria-hidden="true" />
                        <p className="text-xs font-semibold text-[#1F1D1B]">Delivery Address</p>
                      </div>
                      {savedAddresses.length > 0 && !useNewAddress && (
                        <button
                          type="button"
                          onClick={switchToNewAddress}
                          className="text-[11px] font-medium text-[#7A232E] hover:underline cursor-pointer"
                        >
                          + Add new
                        </button>
                      )}
                    </div>

                    {/* Saved Addresses list */}
                    {savedAddresses.length > 0 && (
                      <div className="space-y-2">
                        {savedAddresses.map((addr) => {
                          const selected = !useNewAddress && selectedAddressId === addr.id;
                          return (
                            <div
                              key={addr.id}
                              onClick={() => applySavedAddress(addr)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  applySavedAddress(addr);
                                }
                              }}
                              className={`p-3.5 border transition-colors cursor-pointer flex items-start gap-3 ${
                                selected
                                  ? 'border-[#7A232E] bg-[#7A232E]/5'
                                  : 'border-[#1F1D1B]/15 bg-white hover:border-[#1F1D1B]/40'
                              }`}
                            >
                              <span
                                className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                  selected
                                    ? 'border-[#7A232E] bg-[#7A232E]'
                                    : 'border-[#1F1D1B]/30 bg-white'
                                }`}
                                aria-hidden="true"
                              >
                                {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                              </span>
                              <div className="min-w-0 flex-1 text-xs">
                                <div className="flex items-center gap-2 mb-0.5">
                                  <span className="font-semibold text-[#1F1D1B]">
                                    {addr.recipientName}
                                  </span>
                                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B655E]">
                                    {addr.label}
                                  </span>
                                </div>
                                <p className="text-[#3F3A35] leading-snug">
                                  {addr.shippingAddress}, {addr.city} –{' '}
                                  <span className="font-mono">{addr.postalCode}</span>
                                </p>
                                <p className="text-[#6B655E] font-mono text-[11px] mt-0.5">
                                  {addr.phone}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleDeleteSavedAddress(addr.id);
                                }}
                                aria-label={`Delete ${addr.label} address`}
                                className="p-1.5 text-[#6B655E] hover:text-[#7A232E] shrink-0 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}

                        {!useNewAddress && (
                          <button
                            type="button"
                            onClick={switchToNewAddress}
                            className="w-full min-h-[42px] px-3.5 py-2 text-xs font-medium border border-dashed border-[#1F1D1B]/25 text-[#3F3A35] bg-white hover:border-[#7A232E] hover:text-[#7A232E] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            Use a different address
                          </button>
                        )}
                      </div>
                    )}

                    {/* New Address Form */}
                    {useNewAddress && (
                      <div className="space-y-3.5 p-3.5 sm:p-4 bg-white border border-[#1F1D1B]/10">
                        {savedAddresses.length > 0 && (
                          <div className="flex items-center justify-between border-b border-[#1F1D1B]/10 pb-2">
                            <span className="text-xs font-medium text-[#1F1D1B]">New Address</span>
                            <button
                              type="button"
                              onClick={() => applySavedAddress(savedAddresses[0])}
                              className="text-[11px] font-medium text-[#6B655E] hover:text-[#1F1D1B] cursor-pointer"
                            >
                              Use saved
                            </button>
                          </div>
                        )}

                        <div>
                          <label
                            className="block text-xs font-medium text-[#1F1D1B] mb-1"
                            htmlFor="co-name"
                          >
                            Recipient Full Name
                          </label>
                          <input
                            id="co-name"
                            required
                            autoComplete="name"
                            maxLength={100}
                            value={buyerName}
                            onChange={(e) => setBuyerName(e.target.value)}
                            placeholder="Priya Sharma"
                            className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                          />
                        </div>

                        <div>
                          <label
                            className="block text-xs font-medium text-[#1F1D1B] mb-1"
                            htmlFor="co-phone"
                          >
                            Mobile Number
                          </label>
                          <input
                            id="co-phone"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            required
                            maxLength={30}
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+91 98201 44510"
                            className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                          />
                        </div>

                        <div>
                          <label
                            className="block text-xs font-medium text-[#1F1D1B] mb-1"
                            htmlFor="co-address"
                          >
                            Street Address &amp; Landmark
                          </label>
                          <textarea
                            id="co-address"
                            autoComplete="street-address"
                            required
                            rows={2}
                            maxLength={280}
                            value={shippingAddress}
                            onChange={(e) => setShippingAddress(e.target.value)}
                            placeholder="14B Heritage Lane, Near Park Circle"
                            className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label
                              className="block text-xs font-medium text-[#1F1D1B] mb-1"
                              htmlFor="co-city"
                            >
                              City
                            </label>
                            <input
                              id="co-city"
                              autoComplete="address-level2"
                              required
                              maxLength={80}
                              value={city}
                              onChange={(e) => setCity(e.target.value)}
                              placeholder="Mumbai"
                              className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                            />
                          </div>
                          <div>
                            <label
                              className="block text-xs font-medium text-[#1F1D1B] mb-1"
                              htmlFor="co-pin"
                            >
                              PIN Code
                            </label>
                            <div className="relative">
                              <input
                                id="co-pin"
                                inputMode="numeric"
                                autoComplete="postal-code"
                                required
                                maxLength={6}
                                value={postalCode}
                                onChange={(e) => {
                                  const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                                  setPostalCode(digits);
                                  if (digits !== verifiedPin) {
                                    setPinStatus('idle');
                                    setPinMessage(null);
                                  }
                                }}
                                onBlur={() => {
                                  if (postalCode.length > 0 && pinStatus !== 'valid') {
                                    void verifyPinCode(postalCode);
                                  }
                                }}
                                placeholder="400001"
                                className={`w-full min-h-[44px] pl-3.5 pr-9 py-2.5 text-base sm:text-sm font-mono bg-[#FAF9F7] border focus:outline-none ${
                                  pinStatus === 'invalid'
                                    ? 'border-[#7A232E] focus:border-[#7A232E]'
                                    : pinStatus === 'valid'
                                      ? 'border-[#105B3D] focus:border-[#105B3D]'
                                      : 'border-[#1F1D1B]/20 focus:border-[#7A232E]'
                                }`}
                              />
                              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                                {pinStatus === 'checking' && (
                                  <Loader2
                                    className="w-4 h-4 text-[#6B655E] animate-spin"
                                    aria-label="Verifying PIN code"
                                  />
                                )}
                                {pinStatus === 'valid' && (
                                  <CheckCircle2
                                    className="w-4 h-4 text-[#105B3D]"
                                    aria-label="PIN code verified"
                                  />
                                )}
                                {pinStatus === 'invalid' && (
                                  <AlertCircle
                                    className="w-4 h-4 text-[#7A232E]"
                                    aria-label="Invalid PIN code"
                                  />
                                )}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* PIN Verification status feedback */}
                        {(pinStatus === 'checking' || pinMessage) && (
                          <div
                            role="status"
                            aria-live="polite"
                            className={`flex flex-wrap items-center justify-between gap-2 text-[11px] ${
                              pinStatus === 'valid'
                                ? 'text-[#105B3D]'
                                : pinStatus === 'invalid'
                                  ? 'text-[#7A232E]'
                                  : 'text-[#6B655E]'
                            }`}
                          >
                            <span>
                              {pinStatus === 'checking' ? 'Verifying PIN code…' : pinMessage}
                            </span>
                            {pinStatus === 'valid' &&
                              verifiedPinCity &&
                              city.trim().toLowerCase() !== verifiedPinCity.toLowerCase() && (
                                <button
                                  type="button"
                                  onClick={() => setCity(verifiedPinCity)}
                                  className="underline underline-offset-2 font-medium cursor-pointer"
                                >
                                  Use {verifiedPinCity}
                                </button>
                              )}
                          </div>
                        )}

                        {/* Save Address controls */}
                        <div className="pt-2 border-t border-[#1F1D1B]/10 space-y-2.5">
                          <div className="flex items-center justify-between gap-3">
                            <label className="inline-flex items-center gap-2 text-xs text-[#1F1D1B] cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={saveNewAddress}
                                onChange={(e) => setSaveNewAddress(e.target.checked)}
                                className="w-4 h-4 accent-[#7A232E] cursor-pointer"
                              />
                              Save address for next time
                            </label>
                            <button
                              type="button"
                              disabled={savingAddressOnly}
                              onClick={() => void handleSaveAddressNow()}
                              className="text-[11px] font-medium text-[#7A232E] hover:underline disabled:text-[#9A938A] whitespace-nowrap cursor-pointer"
                            >
                              {savingAddressOnly ? 'Saving…' : 'Save now'}
                            </button>
                          </div>

                          {saveNewAddress && (
                            <div
                              role="group"
                              aria-label="Address label"
                              className="grid grid-cols-3 gap-1.5"
                            >
                              {ADDRESS_LABELS.map((lbl) => (
                                <button
                                  key={lbl}
                                  type="button"
                                  onClick={() => setAddressLabel(lbl)}
                                  className={`min-h-[34px] text-[11px] font-medium border transition-colors cursor-pointer ${
                                    addressLabel === lbl
                                      ? 'border-[#1F1D1B] bg-[#1F1D1B] text-[#FAF9F7]'
                                      : 'border-[#1F1D1B]/15 bg-[#FAF9F7] text-[#6B655E] hover:text-[#1F1D1B]'
                                  }`}
                                >
                                  {lbl}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Section 2: Blouse Piece & Custom Stitching (mobile-optimized cards) */}
                  <div className="pt-4 border-t border-[#1F1D1B]/10 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Scissors className="w-3.5 h-3.5 text-[#7A232E] shrink-0" aria-hidden="true" />
                        <p className="text-xs font-semibold text-[#1F1D1B]">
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
                        const selected = blousePieceSelection === option;
                        const meta = BLOUSE_OPTION_META[option];
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setBlousePieceSelection(option)}
                            className={`w-full px-3.5 py-3 text-left border flex items-center gap-3 transition-colors cursor-pointer ${
                              selected
                                ? 'border-[#7A232E] bg-[#7A232E]/5'
                                : 'border-[#1F1D1B]/15 bg-white hover:border-[#1F1D1B]/40'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                selected
                                  ? 'border-[#7A232E] bg-[#7A232E]'
                                  : 'border-[#1F1D1B]/30 bg-white'
                              }`}
                              aria-hidden="true"
                            >
                              {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            <span className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-2">
                              <span
                                className={`text-xs font-medium ${
                                  selected ? 'text-[#1F1D1B]' : 'text-[#3F3A35]'
                                }`}
                              >
                                {meta.shortTitle}
                              </span>
                              <span className="text-[11px] text-[#6B655E] sm:text-right">
                                {meta.helper}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {blousePieceSelection === 'Custom Stitched Blouse' && (
                      <div className="p-3.5 sm:p-4 bg-white border border-[#1F1D1B]/15 space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label
                              className="block text-xs font-medium text-[#1F1D1B] mb-1"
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
                                className="w-full min-h-[44px] pl-3.5 pr-9 py-2.5 text-base sm:text-sm font-mono bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-[#6B655E]">
                                {measurementUnit}
                              </span>
                            </div>
                          </div>
                          <div>
                            <label
                              className="block text-xs font-medium text-[#1F1D1B] mb-1"
                              htmlFor="co-sleeve"
                            >
                              Sleeve ({measurementUnit})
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
                                className="w-full min-h-[44px] pl-3.5 pr-9 py-2.5 text-base sm:text-sm font-mono bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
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
                            Tailoring notes (optional)
                          </label>
                          <input
                            id="co-stitch-notes"
                            type="text"
                            maxLength={240}
                            value={stitchingNotes}
                            onChange={(e) => setStitchingNotes(e.target.value)}
                            placeholder="Sweetheart front, deep U back, padded"
                            className="w-full min-h-[42px] px-3.5 py-2 text-base sm:text-xs bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Section 3: Payment Method (mobile-optimized cards) */}
                  <div className="pt-4 border-t border-[#1F1D1B]/10 space-y-2.5">
                    <p className="text-xs font-semibold text-[#1F1D1B]">Payment Method</p>
                    <div className="grid grid-cols-1 gap-2">
                      {(
                        ['UPI Instant', 'Card (Verified)', 'Cash on Delivery'] as PaymentMethod[]
                      ).map((method) => {
                        const selected = paymentMethod === method;
                        const helper =
                          method === 'Cash on Delivery'
                            ? 'Pay at doorstep'
                            : 'Instant verification';
                        return (
                          <button
                            key={method}
                            type="button"
                            onClick={() => setPaymentMethod(method)}
                            className={`w-full px-3.5 py-3 text-left border flex items-center gap-3 transition-colors cursor-pointer ${
                              selected
                                ? 'border-[#7A232E] bg-[#7A232E]/5'
                                : 'border-[#1F1D1B]/15 bg-white hover:border-[#1F1D1B]/40'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                selected
                                  ? 'border-[#7A232E] bg-[#7A232E]'
                                  : 'border-[#1F1D1B]/30 bg-white'
                              }`}
                              aria-hidden="true"
                            >
                              {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            <span className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-2">
                              <span
                                className={`text-xs font-medium ${
                                  selected ? 'text-[#1F1D1B]' : 'text-[#3F3A35]'
                                }`}
                              >
                                {method}
                              </span>
                              <span className="text-[11px] text-[#6B655E]">{helper}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {paymentMethod === 'Card (Verified)' && (
                      <div className="p-3.5 bg-white border border-[#1F1D1B]/10">
                        <label className="block text-[11px] text-[#6B655E] mb-1.5" htmlFor="co-card">
                          Card ending digits (reference only — no real card is charged)
                        </label>
                        <input
                          id="co-card"
                          inputMode="numeric"
                          maxLength={4}
                          value={cardLast4}
                          onChange={(e) =>
                            setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))
                          }
                          placeholder="4242"
                          className="w-28 min-h-[42px] px-3 py-1.5 text-base sm:text-sm font-mono bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-[#6B655E] pt-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#7A232E] shrink-0" aria-hidden="true" />
                    <span>Orders and saved addresses are stored privately to your Google account.</span>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="text-xs text-[#7A232E] bg-[#7A232E]/10 px-3.5 py-2.5 border border-[#7A232E]/20"
                    >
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
                    <p className="text-xs text-[#6B655E] mb-1 font-mono">
                      {confirmedOrder.orderNumber}
                    </p>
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
                    <div className="flex justify-between gap-4">
                      <span className="text-[#6B655E] shrink-0">Ship To</span>
                      <span className="text-[#1F1D1B] font-medium text-right max-w-[220px]">
                        {confirmedOrder.shippingAddress}, {confirmedOrder.city}{' '}
                        {confirmedOrder.postalCode}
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

        {/* Footer Totals (compact single-row summary on mobile checkout so form has maximum scroll space) */}
        {user && step !== 'confirmed' && items.length > 0 && (
          <div className="px-4 sm:px-6 pt-3 sm:pt-4 pb-3 sm:pb-4 pb-safe border-t border-[#1F1D1B]/10 bg-white space-y-2.5 sm:space-y-3.5 shrink-0">
            {/* Full breakdown on sm+ or bag step */}
            <div className={`${step === 'checkout' ? 'hidden sm:block' : 'block'} space-y-1.5 text-xs`}>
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

            {/* Compact single-line summary on mobile checkout */}
            {step === 'checkout' && (
              <div className="sm:hidden flex items-baseline justify-between text-xs">
                <span className="text-[#6B655E]">
                  {shippingFee === 0
                    ? 'Free insured shipping'
                    : `Includes ${formatINR(shippingFee)} shipping`}
                </span>
                <span className="font-mono text-sm font-semibold text-[#1F1D1B] tabular-nums">
                  {formatINR(total)}
                </span>
              </div>
            )}

            {step === 'bag' ? (
              <button
                type="button"
                onClick={proceedToCheckout}
                className="w-full min-h-[48px] py-3.5 bg-[#7A232E] text-white text-sm font-medium hover:bg-[#5E1A23] transition-colors cursor-pointer"
              >
                Proceed to Secure Checkout
              </button>
            ) : (
              <div className="flex gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => (isDirectBuy ? handleClose() : setStep('bag'))}
                  className="px-4 min-h-[48px] py-3 border border-[#1F1D1B]/20 text-xs font-medium text-[#1F1D1B] hover:bg-[#F3F1ED] cursor-pointer"
                >
                  {isDirectBuy ? 'Cancel' : 'Back'}
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 min-h-[48px] py-3 bg-[#7A232E] text-white text-sm font-medium hover:bg-[#5E1A23] disabled:bg-[#B8B1A8] transition-colors cursor-pointer"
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
