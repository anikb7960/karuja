import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import type { AppView } from '../types';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView, anchorId?: string) => void;
  bagCount: number;
  onOpenBag: () => void;
}

export function Navbar({ activeView, onNavigate, bagCount, onOpenBag }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const links: { label: string; view: AppView; anchor?: string }[] = [
    { label: 'Collection', view: 'collection' },
    { label: 'Try-On', view: 'tryon' },
    { label: 'Reviews', view: 'collection', anchor: 'reviews-section' },
    { label: 'My Orders', view: 'orders' },
    { label: 'Admin', view: 'admin' },
  ];

  const handleLinkClick = (view: AppView, anchor?: string) => {
    setMobileOpen(false);
    onNavigate(view, anchor);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-[#1F1D1B]/10">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('collection')}
          className="font-serif text-2xl font-semibold tracking-tight text-[#1F1D1B] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7A232E]"
        >
          Katha &amp; Loom
        </button>

        {/* Zone 2: 5 clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6B655E]" aria-label="Primary">
          {links.map((item) => {
            const isActive = !item.anchor && activeView === item.view;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.view, item.anchor)}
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

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium tracking-wide bg-[#1F1D1B] text-[#FAF9F7] hover:bg-[#7A232E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A232E]"
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="tabular-nums">Bag ({bagCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#1F1D1B] hover:text-[#7A232E] cursor-pointer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#1F1D1B]/10 bg-[#FAF9F7] px-6 py-4 flex flex-col gap-3">
          {links.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleLinkClick(item.view, item.anchor)}
              className={`text-left py-2 text-sm font-medium border-b border-[#1F1D1B]/5 cursor-pointer ${
                !item.anchor && activeView === item.view ? 'text-[#7A232E]' : 'text-[#1F1D1B]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
