import { useState } from 'react';
import {
  Heart,
  LogOut,
  MapPin,
  MessageSquareQuote,
  Package,
  Scissors,
  ShoppingBag,
  Trash2,
  Truck,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  formatBlouseSummary,
  formatINR,
  formatOrderDate,
  ORDER_STATUS_STEPS,
  type Order,
  type Sari,
  type SavedAddress,
  type WishlistItem,
} from '../types';
import { GoogleSignInButton } from './GoogleSignInButton';
import { SariImage } from './SariImage';

interface BuyerOrdersPaneProps {
  orders: Order[];
  ordersLoading: boolean;
  wishlist: WishlistItem[];
  saris: Sari[];
  onAddToBag: (sari: Sari) => void;
  onRemoveWishlist: (sariId: string) => Promise<void>;
  onTryOn: (sari: Sari) => void;
  onOpenReviewForSari: (sariId: string) => void;
  onOpenReviews?: () => void;
  savedAddresses?: SavedAddress[];
  onDeleteAddress?: (addressId: string) => Promise<void>;
  activeTab?: 'orders' | 'wishlist' | 'account';
  onTabChange?: (tab: 'orders' | 'wishlist' | 'account') => void;
}

export function BuyerOrdersPane({
  orders,
  ordersLoading,
  wishlist,
  saris,
  onAddToBag,
  onRemoveWishlist,
  onTryOn,
  onOpenReviewForSari,
  onOpenReviews,
  savedAddresses = [],
  onDeleteAddress,
  activeTab,
  onTabChange,
}: BuyerOrdersPaneProps) {
  const { user, signInWithGoogle, logOut, authError } = useAuth();
  const [internalTab, setInternalTab] = useState<'orders' | 'wishlist' | 'account'>('orders');
  const tab = activeTab ?? internalTab;
  const setTab = (next: 'orders' | 'wishlist' | 'account') => {
    setInternalTab(next);
    onTabChange?.(next);
  };

  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-6 py-24 text-center">
        <p className="text-xs text-[#6B655E] mb-2">Customer Sign-In · Google Account Only</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1F1D1B] mb-4">
          Orders &amp; Saved Drapes
        </h1>
        <p className="text-sm text-[#6B655E] leading-relaxed max-w-md mx-auto mb-8">
          Customers sign in with a Google account to view purchased saris, track dispatch and
          courier numbers, and manage a private wishlist across devices.
        </p>
        <div className="max-w-[280px] mx-auto">
          <GoogleSignInButton
            label="Sign in with Google"
            onClick={() => void signInWithGoogle()}
          />
        </div>
        {authError && <p className="mt-4 text-xs text-[#7A232E]">{authError}</p>}
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 md:px-6 pt-5 pb-10 md:py-12 lg:py-16 overflow-x-clip">
      {/* Account header (hidden on Wishlist tab; compact single row on mobile) */}
      {tab !== 'wishlist' && (
        <div className="flex items-center sm:items-end justify-between gap-3 sm:gap-6 border-b border-[#1F1D1B]/10 pb-4 md:pb-8 mb-4 md:mb-8">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-[#6B655E] mb-0.5 sm:mb-1.5">My Account</p>
            <h1 className="font-serif text-2xl sm:text-4xl font-semibold text-[#1F1D1B] truncate">
              {user.displayName || 'Welcome back'}
            </h1>
            <p className="text-[11px] sm:text-xs text-[#6B655E] mt-0.5 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => void logOut()}
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[42px] px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-medium border border-[#1F1D1B]/20 text-[#1F1D1B] hover:bg-[#F3F1ED] transition-colors shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Sign Out</span>
            <span className="sm:hidden">Exit</span>
          </button>
        </div>
      )}

      {/* Tabs (guaranteed zero overflow on narrow 320px phones) */}
      <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-[#F3F1ED] border border-[#1F1D1B]/10 w-full sm:w-fit mb-5 md:mb-10">
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`min-w-0 min-h-[40px] inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-4 py-2 text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'orders'
              ? 'bg-white text-[#1F1D1B] shadow-xs'
              : 'text-[#6B655E] hover:text-[#1F1D1B]'
          }`}
        >
          <Package className="w-3.5 h-3.5 shrink-0 hidden min-[370px]:inline" aria-hidden="true" />
          <span className="truncate">Orders ({orders.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('wishlist')}
          className={`min-w-0 min-h-[40px] inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-4 py-2 text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'wishlist'
              ? 'bg-white text-[#1F1D1B] shadow-xs'
              : 'text-[#6B655E] hover:text-[#1F1D1B]'
          }`}
        >
          <Heart className="w-3.5 h-3.5 shrink-0 hidden min-[370px]:inline" aria-hidden="true" />
          <span className="truncate">Saved ({wishlist.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('account')}
          className={`min-w-0 min-h-[40px] inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-4 py-2 text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'account'
              ? 'bg-white text-[#1F1D1B] shadow-xs'
              : 'text-[#6B655E] hover:text-[#1F1D1B]'
          }`}
        >
          <User className="w-3.5 h-3.5 shrink-0 hidden min-[370px]:inline" aria-hidden="true" />
          <span className="truncate">Account</span>
        </button>
      </div>

      {tab === 'orders' && (
        <div className="space-y-6">
          {ordersLoading ? (
            <p className="text-sm text-[#6B655E] py-12">Loading your order history…</p>
          ) : orders.length === 0 ? (
            <div className="bg-white border border-[#1F1D1B]/10 p-12 text-center">
              <p className="font-serif text-2xl text-[#1F1D1B] mb-2">No orders yet</p>
              <p className="text-sm text-[#6B655E]">
                Once you place an order through checkout, live dispatch tracking will appear here.
              </p>
            </div>
          ) : (
            orders.map((order) => {
              const currentIdx = Math.max(0, ORDER_STATUS_STEPS.indexOf(order.status));
              return (
                <article
                  key={order.id}
                  className="bg-white border border-[#1F1D1B]/10 p-4 sm:p-8 space-y-4 sm:space-y-6"
                >
                  <div className="flex items-start justify-between gap-3 pb-3.5 sm:pb-4 border-b border-[#1F1D1B]/10">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] sm:text-xs text-[#6B655E]">
                        {order.orderNumber} · {formatOrderDate(order.createdAt)}
                      </p>
                      <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1F1D1B] mt-0.5 leading-snug">
                        {order.status}
                      </h2>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm sm:text-base font-semibold text-[#1F1D1B] tabular-nums">
                        {formatINR(order.total)}
                      </p>
                      <p className="text-[11px] sm:text-xs text-[#6B655E] leading-snug">
                        {order.paymentStatus}
                      </p>
                    </div>
                  </div>

                  {/* Single-row 4-step fulfillment progress */}
                  <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
                    {ORDER_STATUS_STEPS.map((stepName, idx) => {
                      const done = idx <= currentIdx;
                      return (
                        <div key={stepName} className="space-y-1.5 min-w-0">
                          <div
                            className={`h-1 w-full ${done ? 'bg-[#7A232E]' : 'bg-[#E5E1DA]'}`}
                          />
                          <p
                            className={`text-[10px] sm:text-xs truncate ${
                              done ? 'text-[#1F1D1B] font-medium' : 'text-[#9A938A]'
                            }`}
                          >
                            {stepName}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Tracking banner */}
                  {(order.trackingNumber || order.courierName) && (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 bg-[#F3F1ED] px-3.5 py-2.5 text-xs border border-[#1F1D1B]/10">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#1F1D1B]">
                        <Truck className="w-3.5 h-3.5 text-[#7A232E] shrink-0" aria-hidden="true" />
                        {order.courierName || 'Courier'}
                      </span>
                      <span className="font-mono text-[11px] sm:text-xs text-[#3F3A35] break-all">
                        {order.trackingNumber || 'Pending'}
                      </span>
                    </div>
                  )}

                  {/* Line items */}
                  <ul className="divide-y divide-[#1F1D1B]/10">
                    {order.items.map((item) => (
                      <li
                        key={`${order.id}-${item.sariId}`}
                        className="py-3 sm:py-4 flex items-start sm:items-center gap-3 sm:gap-4"
                      >
                        <div className="w-14 h-18 sm:w-16 sm:h-20 bg-[#F3F1ED] shrink-0 overflow-hidden">
                          <SariImage src={item.imageUrl} alt={item.name} label={item.name} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs sm:text-sm font-medium text-[#1F1D1B] leading-snug line-clamp-2">
                            {item.name}
                          </p>
                          <p className="text-[11px] sm:text-xs text-[#6B655E] mt-0.5">
                            {item.fabric} · Qty {item.quantity} · {formatINR(item.price)}
                          </p>
                          <button
                            type="button"
                            onClick={() => onOpenReviewForSari(item.sariId)}
                            className="sm:hidden mt-1.5 text-[11px] font-medium text-[#7A232E] underline underline-offset-2 cursor-pointer"
                          >
                            Write Review
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenReviewForSari(item.sariId)}
                          className="hidden sm:inline-block text-xs font-medium text-[#7A232E] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          Write Review
                        </button>
                      </li>
                    ))}
                  </ul>

                  {order.blouseStitching && (
                    <div className="flex items-start gap-2 bg-[#FAF9F7] border border-[#1F1D1B]/10 px-3 py-2 text-[11px] sm:text-xs">
                      <Scissors className="w-3.5 h-3.5 text-[#7A232E] shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="text-[#3F3A35] leading-snug">
                        <strong className="text-[#1F1D1B] font-medium">Blouse:</strong>{' '}
                        {formatBlouseSummary(order.blouseStitching)}
                      </span>
                    </div>
                  )}

                  <div className="text-[11px] sm:text-xs text-[#6B655E] pt-2.5 border-t border-[#1F1D1B]/10 leading-relaxed space-y-0.5">
                    <p>
                      <span className="text-[#1F1D1B] font-medium">{order.paymentMethod}</span> ·{' '}
                      {order.buyerName} · {order.phone}
                    </p>
                    <p className="break-words">
                      {order.shippingAddress}, {order.city} {order.postalCode}
                    </p>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {tab === 'wishlist' && (
        <div>
          {wishlist.length === 0 ? (
            <div className="bg-white border border-[#1F1D1B]/10 p-12 text-center">
              <p className="font-serif text-2xl text-[#1F1D1B] mb-2">Your wishlist is quiet</p>
              <p className="text-sm text-[#6B655E]">
                Tap the heart icon on any sari in the collection to save it here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
              {wishlist.map((item) => {
                const liveSari = saris.find((s) => s.id === item.sariId);
                return (
                  <article
                    key={item.sariId}
                    className="bg-white border border-[#1F1D1B]/10 flex flex-col"
                  >
                    <div className="aspect-[3/4] bg-[#F3F1ED] overflow-hidden">
                      <SariImage src={item.imageUrl} alt={item.name} label={item.name} />
                    </div>
                    <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between gap-3 sm:gap-4">
                      <div>
                        <p className="text-[11px] sm:text-xs text-[#6B655E] mb-0.5 truncate">
                          {item.fabric}
                        </p>
                        <h3 className="text-xs sm:text-sm font-semibold text-[#1F1D1B] leading-snug line-clamp-2">
                          {item.name}
                        </h3>
                        <p className="font-mono text-xs sm:text-sm text-[#1F1D1B] tabular-nums mt-1">
                          {formatINR(item.price)}
                        </p>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
                        {liveSari && (
                          <button
                            type="button"
                            onClick={() => onAddToBag(liveSari)}
                            className="w-full sm:flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-[11px] sm:text-xs font-medium bg-[#1F1D1B] text-white hover:bg-[#7A232E] transition-colors cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Add to Bag</span>
                          </button>
                        )}
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          {liveSari && (
                            <button
                              type="button"
                              onClick={() => onTryOn(liveSari)}
                              className="flex-1 sm:flex-none min-h-[36px] py-2 px-2.5 text-[11px] sm:text-xs font-medium border border-[#1F1D1B]/20 text-[#1F1D1B] hover:bg-[#F3F1ED] cursor-pointer whitespace-nowrap"
                            >
                              Try On
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void onRemoveWishlist(item.sariId)}
                            aria-label={`Remove ${item.name} from wishlist`}
                            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center p-2 border border-[#1F1D1B]/15 text-[#6B655E] hover:text-[#7A232E] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
      {tab === 'account' && (
        <div className="max-w-2xl space-y-6">
          <div className="bg-white border border-[#1F1D1B]/10 p-6 sm:p-8 flex items-center gap-4">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Account avatar'}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border border-[#1F1D1B]/10 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#F3F1ED] border border-[#1F1D1B]/10 flex items-center justify-center font-serif text-2xl font-semibold text-[#7A232E] shrink-0">
                {(user.displayName || user.email || 'K').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs text-[#6B655E]">Verified Google Account</p>
              <h2 className="font-serif text-2xl font-semibold text-[#1F1D1B] truncate">
                {user.displayName || 'Valued Guest'}
              </h2>
              <p className="text-xs text-[#3F3A35] truncate mt-0.5">{user.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-px bg-[#1F1D1B]/10 border border-[#1F1D1B]/10">
            <div className="bg-white p-5">
              <p className="text-xs text-[#6B655E] mb-1">Orders Placed</p>
              <p className="font-mono text-2xl font-medium text-[#1F1D1B] tabular-nums">
                {orders.length}
              </p>
            </div>
            <div className="bg-white p-5">
              <p className="text-xs text-[#6B655E] mb-1">Saved Drapes</p>
              <p className="font-mono text-2xl font-medium text-[#1F1D1B] tabular-nums">
                {wishlist.length}
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#1F1D1B]/10 divide-y divide-[#1F1D1B]/10">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className="w-full min-h-[52px] px-5 py-3 flex items-center justify-between text-left hover:bg-[#FAF9F7] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-3 text-sm font-medium text-[#1F1D1B]">
                <Package className="w-4 h-4 text-[#6B655E]" aria-hidden="true" />
                Order History &amp; Tracking
              </span>
              <span className="font-mono text-xs text-[#6B655E] tabular-nums">{orders.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('wishlist')}
              className="w-full min-h-[52px] px-5 py-3 flex items-center justify-between text-left hover:bg-[#FAF9F7] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-3 text-sm font-medium text-[#1F1D1B]">
                <Heart className="w-4 h-4 text-[#6B655E]" aria-hidden="true" />
                Saved Wishlist
              </span>
              <span className="font-mono text-xs text-[#6B655E] tabular-nums">{wishlist.length}</span>
            </button>

            {onOpenReviews && (
              <button
                type="button"
                onClick={onOpenReviews}
                className="w-full min-h-[52px] px-5 py-3 flex items-center justify-between text-left hover:bg-[#FAF9F7] transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-3 text-sm font-medium text-[#1F1D1B]">
                  <MessageSquareQuote className="w-4 h-4 text-[#6B655E]" aria-hidden="true" />
                  Customer Reviews
                </span>
                <span className="text-xs text-[#7A232E]">View</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void logOut()}
              className="w-full min-h-[52px] px-5 py-3 flex items-center gap-3 text-left text-sm font-medium text-[#7A232E] hover:bg-[#7A232E]/5 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Sign Out of Google Account
            </button>
          </div>

          {savedAddresses.length > 0 && (
            <div className="bg-white border border-[#1F1D1B]/10">
              <div className="px-5 py-3.5 border-b border-[#1F1D1B]/10 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F1D1B]">
                  <MapPin className="w-3.5 h-3.5 text-[#7A232E]" aria-hidden="true" />
                  Saved Addresses ({savedAddresses.length})
                </span>
              </div>
              <ul className="divide-y divide-[#1F1D1B]/10">
                {savedAddresses.map((addr) => (
                  <li key={addr.id} className="px-5 py-4 flex items-start justify-between gap-3">
                    <div className="text-xs min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-semibold text-[#1F1D1B]">{addr.recipientName}</span>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B655E]">
                          {addr.label}
                        </span>
                      </div>
                      <p className="text-[#3F3A35] leading-snug">
                        {addr.shippingAddress}, {addr.city} –{' '}
                        <span className="font-mono">{addr.postalCode}</span>
                      </p>
                      <p className="text-[#6B655E] font-mono text-[11px] mt-0.5">{addr.phone}</p>
                    </div>
                    {onDeleteAddress && (
                      <button
                        type="button"
                        onClick={() => void onDeleteAddress(addr.id)}
                        aria-label={`Remove ${addr.label} address`}
                        className="p-2 text-[#6B655E] hover:text-[#7A232E] shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
