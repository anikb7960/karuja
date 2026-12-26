import {
  Camera,
  Heart,
  LayoutGrid,
  LogIn,
  LogOut,
  Package,
  PlusSquare,
  ShoppingBag,
  Store,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppView } from '../types';
import { BrandLogo } from './BrandMark';

export type AdminTab = 'orders' | 'catalog';
export type BuyerTab = 'orders' | 'wishlist' | 'account';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView, anchorId?: string) => void;
  bagCount: number;
  onOpenBag: () => void;
  adminTab: AdminTab;
  onSelectAdminTab: (tab: AdminTab) => void;
  onTriggerAddSari: () => void;
  buyerTab: BuyerTab;
  onSelectBuyerTab: (tab: BuyerTab) => void;
}

interface MobileTabItem {
  id: string;
  label: string;
  icon: typeof Store;
  isActive: boolean;
  onPress: () => void;
}

export function Navbar({
  activeView,
  onNavigate,
  bagCount,
  onOpenBag,
  adminTab,
  onSelectAdminTab,
  onTriggerAddSari,
  buyerTab,
  onSelectBuyerTab,
}: NavbarProps) {
  const { user, adminSession, adminLogOut } = useAuth();

  const desktopLinks: { label: string; view: AppView; anchor?: string }[] = [
    { label: 'Collection', view: 'collection' },
    { label: 'Try-On', view: 'tryon' },
    { label: 'Reviews', view: 'collection', anchor: 'reviews-section' },
    { label: 'My Orders', view: 'orders' },
    adminSession
      ? { label: 'Admin', view: 'admin' }
      : { label: 'Login', view: 'login' },
  ];

  // Role-specific mobile bottom navigation bar
  const mobileTabs: MobileTabItem[] = adminSession
    ? [
        {
          id: 'admin-orders',
          label: 'Orders',
          icon: Package,
          isActive: activeView === 'admin' && adminTab === 'orders',
          onPress: () => onSelectAdminTab('orders'),
        },
        {
          id: 'admin-catalog',
          label: 'Catalog',
          icon: LayoutGrid,
          isActive: activeView === 'admin' && adminTab === 'catalog',
          onPress: () => onSelectAdminTab('catalog'),
        },
        {
          id: 'admin-add',
          label: 'Add Sari',
          icon: PlusSquare,
          isActive: false,
          onPress: onTriggerAddSari,
        },
        {
          id: 'admin-store',
          label: 'Store',
          icon: Store,
          isActive: activeView === 'collection' || activeView === 'tryon',
          onPress: () => onNavigate('collection'),
        },
        {
          id: 'admin-logout',
          label: 'Sign Out',
          icon: LogOut,
          isActive: false,
          onPress: () => {
            void adminLogOut();
            onNavigate('collection');
          },
        },
      ]
    : user
      ? [
          {
            id: 'user-shop',
            label: 'Shop',
            icon: Store,
            isActive: activeView === 'collection',
            onPress: () => onNavigate('collection'),
          },
          {
            id: 'user-tryon',
            label: 'Try-On',
            icon: Camera,
            isActive: activeView === 'tryon',
            onPress: () => onNavigate('tryon'),
          },
          {
            id: 'user-wishlist',
            label: 'Wishlist',
            icon: Heart,
            isActive: activeView === 'orders' && buyerTab === 'wishlist',
            onPress: () => onSelectBuyerTab('wishlist'),
          },
          {
            id: 'user-orders',
            label: 'Orders',
            icon: Package,
            isActive: activeView === 'orders' && buyerTab === 'orders',
            onPress: () => onSelectBuyerTab('orders'),
          },
          {
            id: 'user-account',
            label: 'Account',
            icon: User,
            isActive: activeView === 'orders' && buyerTab === 'account',
            onPress: () => onSelectBuyerTab('account'),
          },
        ]
      : [
          {
            id: 'guest-shop',
            label: 'Shop',
            icon: Store,
            isActive: activeView === 'collection',
            onPress: () => onNavigate('collection'),
          },
          {
            id: 'guest-tryon',
            label: 'Try-On',
            icon: Camera,
            isActive: activeView === 'tryon',
            onPress: () => onNavigate('tryon'),
          },
          {
            id: 'guest-orders',
            label: 'Orders',
            icon: Package,
            isActive: activeView === 'orders',
            onPress: () => onNavigate('orders'),
          },
          {
            id: 'guest-login',
            label: 'Login',
            icon: LogIn,
            isActive: activeView === 'login' || activeView === 'admin',
            onPress: () => onNavigate('login'),
          },
        ];

  const navLabel = adminSession
    ? 'Admin navigation'
    : user
      ? 'Customer navigation'
      : 'Mobile navigation';

  return (
    <>
      {/* Top App Bar: Compact 48px on mobile, full 64px 3-zone header on desktop */}
      <header className="sticky top-0 z-40 pt-safe bg-[#FAF9F7]/95 backdrop-blur-md border-b border-[#1F1D1B]/10">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-12 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Brand logo & wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('collection')}
            className="inline-flex items-center gap-2 md:gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7A232E]"
          >
            <BrandLogo size="sm" />
            <span className="flex flex-col leading-none">
              <span className="font-serif text-[16px] md:text-[19px] font-bold tracking-[0.06em] text-[#1F1D1B]">
                KARUJA
              </span>
              <span className="text-[8px] md:text-[9px] font-medium tracking-[0.14em] text-[#6B655E] mt-0.5">
                SAREE EMPORIUM
              </span>
            </span>
          </button>

          {/* Zone 2: Desktop 5 clean single-line text links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6B655E]"
            aria-label="Primary"
          >
            {desktopLinks.map((item) => {
              const isActive = !item.anchor && activeView === item.view;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onNavigate(item.view, item.anchor)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7A232E] ${
                    isActive
                      ? 'text-[#1F1D1B] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-px after:bg-[#7A232E]'
                      : 'hover:text-[#1F1D1B]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action (Bag for shoppers; compact Admin indicator inside Admin pane) */}
          <div className="flex items-center shrink-0">
            {adminSession && activeView === 'admin' ? (
              <span className="text-xs font-medium text-[#6B655E] whitespace-nowrap">
                {adminSession.username}
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenBag}
                className="inline-flex items-center gap-1.5 px-3.5 md:px-4 min-h-[36px] md:min-h-0 py-1.5 md:py-2 text-xs font-medium tracking-wide bg-[#1F1D1B] text-[#FAF9F7] hover:bg-[#7A232E] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A232E]"
              >
                <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="tabular-nums">Bag ({bagCount})</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Tab Bar (Role-adaptive, 56px + safe-area) */}
      <nav
        aria-label={navLabel}
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe bg-[#FAF9F7]/95 backdrop-blur-md border-t border-[#1F1D1B]/12"
      >
        <div
          className={`grid h-14 ${
            mobileTabs.length === 4 ? 'grid-cols-4' : 'grid-cols-5'
          }`}
        >
          {mobileTabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onPress}
                className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors active:bg-[#F3F1ED] cursor-pointer ${
                  item.isActive ? 'text-[#7A232E]' : 'text-[#6B655E]'
                }`}
              >
                {item.isActive && (
                  <span
                    className="absolute top-0 left-3 right-3 h-[2px] bg-[#7A232E]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className="w-[18px] h-[18px]"
                  strokeWidth={item.isActive ? 2.2 : 1.75}
                  aria-hidden="true"
                />
                <span className="text-[10px] font-medium tracking-tight mt-0.5 leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
