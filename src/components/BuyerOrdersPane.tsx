import { useState } from 'react';
import { Heart, LogOut, MessageSquareQuote, Package, Scissors, ShoppingBag, Trash2, Truck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  formatBlouseSummary,
  formatINR,
  formatOrderDate,
  ORDER_STATUS_STEPS,
  type Order,
  type Sari,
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
    <section className="max-w-6xl mx-auto px-4 md:px-6 py-8 md:py-12 lg:py-16">
      {/* Account header (hidden on Wishlist tab) */}
      {tab !== 'wishlist' && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-6 border-b border-[#1F1D1B]/10 pb-6 md:pb-8 mb-6 md:mb-8">
          <div>
            <p className="text-xs text-[#6B655E] mb-1.5">Buyer Pane</p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1F1D1B]">
              {user.displayName || 'Welcome back'}
            </h1>
            <p className="text-xs text-[#6B655E] mt-1">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => void logOut()}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 text-xs font-medium border border-[#1F1D1B]/20 text-[#1F1D1B] hover:bg-[#F3F1ED] transition-colors self-start sm:self-auto cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-[#F3F1ED] border border-[#1F1D1B]/10 w-full sm:w-fit mb-8 md:mb-10">
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'orders'
              ? 'bg-white text-[#1F1D1B] shadow-xs'
              : 'text-[#6B655E] hover:text-[#1F1D1B]'
          }`}
        >
          <Package className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('wishlist')}
          className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'wishlist'
              ? 'bg-white text-[#1F1D1B] shadow-xs'
              : 'text-[#6B655E] hover:text-[#1F1D1B]'
          }`}
        >
          <Heart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Wishlist ({wishlist.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('account')}
          className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'account'
              ? 'bg-white text-[#1F1D1B] shadow-xs'
              : 'text-[#6B655E] hover:text-[#1F1D1B]'
          }`}
        >
          <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Account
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
                  className="bg-white border border-[#1F1D1B]/10 p-6 sm:p-8 space-y-6"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1F1D1B]/10">
                    <div>
                      <p className="font-mono text-xs text-[#6B655E]">
                        {order.orderNumber} · {formatOrderDate(order.createdAt)}
                      </p>
                      <h2 className="font-serif text-2xl font-semibold text-[#1F1D1B] mt-0.5">
                        Status: {order.status}
                      </h2>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="font-mono text-base font-medium text-[#1F1D1B] tabular-nums">
                        {formatINR(order.total)}
                      </p>
                      <p className="text-xs text-[#6B655E]">
                        {order.paymentMethod} · {order.paymentStatus}
                      </p>
                    </div>
                  </div>

                  {/* 4-step fulfillment progress */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {ORDER_STATUS_STEPS.map((stepName, idx) => {
                      const done = idx <= currentIdx;
                      return (
                        <div key={stepName} className="space-y-1.5">
                          <div
                            className={`h-1 w-full ${done ? 'bg-[#7A232E]' : 'bg-[#E5E1DA]'}`}
                          />
                          <p
                            className={`text-xs ${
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
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 bg-[#F3F1ED] px-4 py-3 text-xs border border-[#1F1D1B]/10">
                      <span className="inline-flex items-center gap-2 font-medium text-[#1F1D1B]">
                        <Truck className="w-3.5 h-3.5 text-[#7A232E]" aria-hidden="true" />
                        Dispatched via {order.courierName || 'Courier'}
                      </span>
                      <span className="font-mono text-[#3F3A35]">
                        Tracking: {order.trackingNumber || 'Pending'}
                      </span>
                    </div>
                  )}

                  {/* Line items */}
                  <ul className="divide-y divide-[#1F1D1B]/10">
                    {order.items.map((item) => (
                      <li key={`${order.id}-${item.sariId}`} className="py-4 flex items-center gap-4">
                        <div className="w-16 h-20 bg-[#F3F1ED] shrink-0 overflow-hidden">
                          <SariImage src={item.imageUrl} alt={item.name} label={item.name} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[#1F1D1B] truncate">{item.name}</p>
                          <p className="text-xs text-[#6B655E]">
                            {item.fabric} · Qty {item.quantity} · {formatINR(item.price)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenReviewForSari(item.sariId)}
                          className="text-xs font-medium text-[#7A232E] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          Write Review
                        </button>
                      </li>
                    ))}
                  </ul>

                  {order.blouseStitching && (
                    <div className="flex items-start gap-2 bg-[#FAF9F7] border border-[#1F1D1B]/10 px-3.5 py-2.5 text-xs">
                      <Scissors className="w-3.5 h-3.5 text-[#7A232E] shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="text-[#3F3A35]">
                        <strong className="text-[#1F1D1B] font-medium">Blouse:</strong>{' '}
                        {formatBlouseSummary(order.blouseStitching)}
                      </span>
                    </div>
                  )}

                  <p className="text-xs text-[#6B655E] pt-2 border-t border-[#1F1D1B]/10">
                    Delivering to {order.buyerName} · {order.shippingAddress}, {order.city}{' '}
                    {order.postalCode} · {order.phone}
                  </p>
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
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#6B655E] mb-1">{item.fabric}</p>
                        <h3 className="text-sm font-semibold text-[#1F1D1B]">{item.name}</h3>
                        <p className="font-mono text-sm text-[#1F1D1B] tabular-nums mt-1">
                          {formatINR(item.price)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {liveSari && (
                          <button
                            type="button"
                            onClick={() => onAddToBag(liveSari)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-medium bg-[#1F1D1B] text-white hover:bg-[#7A232E] transition-colors cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                            Add to Bag
                          </button>
                        )}
                        {liveSari && (
                          <button
                            type="button"
                            onClick={() => onTryOn(liveSari)}
                            className="py-2.5 px-3 text-xs font-medium border border-[#1F1D1B]/20 text-[#1F1D1B] hover:bg-[#F3F1ED] cursor-pointer"
                          >
                            Try On
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void onRemoveWishlist(item.sariId)}
                          aria-label={`Remove ${item.name} from wishlist`}
                          className="p-2.5 border border-[#1F1D1B]/15 text-[#6B655E] hover:text-[#7A232E] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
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
        </div>
      )}
    </section>
  );
}
