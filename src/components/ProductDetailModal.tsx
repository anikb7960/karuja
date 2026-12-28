import { useState } from 'react';
import { Camera, Heart, Ruler, X } from 'lucide-react';
import { formatINR, type Sari } from '../types';
import { SariImage } from './SariImage';
import { SizeAndBlouseGuideModal } from './SizeAndBlouseGuideModal';

interface ProductDetailModalProps {
  sari: Sari | null;
  isWishlisted: boolean;
  onClose: () => void;
  onAddToBag: (sari: Sari) => void;
  onToggleWishlist: (sari: Sari) => void;
  onTryOn: (sari: Sari) => void;
  onViewProvenance: (origin: string, sariName: string) => void;
  onOpenSizeGuide?: (sari: Sari) => void;
}

export function ProductDetailModal({
  sari,
  isWishlisted,
  onClose,
  onAddToBag,
  onToggleWishlist,
  onTryOn,
  onViewProvenance,
  onOpenSizeGuide,
}: ProductDetailModalProps) {
  const [localSizeGuideOpen, setLocalSizeGuideOpen] = useState(false);

  if (!sari) return null;

  const inStock = sari.stock > 0;
  const handleOpenSizeGuide = () => {
    if (onOpenSizeGuide) {
      onOpenSizeGuide(sari);
    } else {
      setLocalSizeGuideOpen(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F1D1B]/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="relative bg-[#FAF9F7] w-full max-w-5xl max-h-[92dvh] flex flex-col md:grid md:grid-cols-12 rounded-t-2xl sm:rounded-none overflow-hidden border border-[#1F1D1B]/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div
          className="md:hidden w-10 h-1 bg-[#1F1D1B]/20 rounded-full mx-auto mt-2.5 mb-1 shrink-0"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 w-10 h-10 bg-white/95 text-[#1F1D1B] hover:bg-[#1F1D1B] hover:text-white flex items-center justify-center transition-colors rounded-full sm:rounded-none shadow-sm sm:shadow-none cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Scrollable body on mobile, split layout on desktop */}
        <div className="flex-1 overflow-y-auto md:contents">
          {/* Left: Editorial Photography */}
          <div className="md:col-span-6 bg-[#F3F1ED] aspect-[4/5] sm:aspect-[3/4] md:aspect-auto md:min-h-[560px]">
            <SariImage
              src={sari.imageUrl}
              alt={sari.name}
              colorHex={sari.colorHex}
              accentHex={sari.accentHex}
              label={sari.name}
            />
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="md:col-span-6 p-5 sm:p-10 flex flex-col justify-between bg-[#FAF9F7] md:overflow-y-auto md:max-h-[92dvh]">
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B655E] mb-2.5 sm:mb-3">
                <span>{sari.style}</span>
                <span aria-hidden="true">·</span>
                <span>{sari.fabric}</span>
                <span aria-hidden="true">·</span>
                <span>{sari.occasion}</span>
              </div>

              <h2
                id="pdp-title"
                className="font-serif text-3xl sm:text-4xl font-semibold text-[#1F1D1B] leading-tight mb-2"
              >
                {sari.name}
              </h2>
              <p className="text-sm text-[#6B655E] mb-4 sm:mb-5">{sari.subtitle}</p>

              <div className="flex items-baseline justify-between border-y border-[#1F1D1B]/10 py-3.5 sm:py-4 mb-5 sm:mb-6">
                <span className="font-mono text-xl font-medium text-[#1F1D1B] tabular-nums">
                  {formatINR(sari.price)}
                </span>
                <span className="text-xs text-[#6B655E] tabular-nums">
                  {inStock ? `${sari.stock} ready to ship` : 'Currently sold out'}
                </span>
              </div>

              <p className="text-sm text-[#3F3A35] leading-relaxed mb-5 sm:mb-6">
                {sari.description}
              </p>

              <dl className="grid grid-cols-2 gap-x-5 gap-y-4 text-xs border-t border-[#1F1D1B]/10 pt-5 mb-6 md:mb-8">
                <div>
                  <dt className="text-[#6B655E] mb-0.5">Colorway</dt>
                  <dd className="text-[#1F1D1B] font-medium flex items-center gap-2">
                    <span
                      className="inline-block w-3 h-3 border border-[#1F1D1B]/20 shrink-0"
                      style={{ backgroundColor: sari.colorHex }}
                      aria-hidden="true"
                    />
                    {sari.colorName}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6B655E] mb-0.5">Weaving Origin</dt>
                  <dd>
                    <button
                      type="button"
                      onClick={() => onViewProvenance(sari.weaversOrigin, sari.name)}
                      className="text-[#7A232E] font-medium underline underline-offset-4 decoration-[#7A232E]/45 hover:decoration-[#7A232E] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A232E]"
                    >
                      {sari.weaversOrigin}
                    </button>
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6B655E] mb-0.5">Drape Length</dt>
                  <dd className="text-[#1F1D1B] font-medium">{sari.drapeLength}</dd>
                </div>
                <div>
                  <dt className="text-[#6B655E] mb-0.5">Blouse Piece</dt>
                  <dd className="space-y-1">
                    <span className="block text-[#1F1D1B] font-medium">
                      {sari.blouseIncluded ? 'Included (unstitched)' : 'Sari drape only'}
                    </span>
                    <button
                      type="button"
                      onClick={handleOpenSizeGuide}
                      className="inline-flex items-center gap-1 text-[#7A232E] font-medium underline underline-offset-4 decoration-[#7A232E]/45 hover:decoration-[#7A232E] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A232E]"
                    >
                      <Ruler className="w-3 h-3 shrink-0" aria-hidden="true" />
                      Size &amp; blouse guide
                    </button>
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[#6B655E] mb-0.5">Garment Care</dt>
                  <dd className="text-[#1F1D1B] font-medium">{sari.care}</dd>
                </div>
              </dl>
            </div>

            {/* Desktop inline actions */}
            <div className="hidden md:block space-y-3">
              <button
                type="button"
                disabled={!inStock}
                onClick={() => {
                  onAddToBag(sari);
                  onClose();
                }}
                className="w-full py-3.5 px-6 bg-[#7A232E] text-white text-sm font-medium hover:bg-[#5E1A23] disabled:bg-[#B8B1A8] disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {inStock ? `Add to Bag · ${formatINR(sari.price)}` : 'Sold Out'}
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onTryOn(sari);
                    onClose();
                  }}
                  className="inline-flex items-center justify-center py-3 px-4 border border-[#1F1D1B]/20 text-xs font-medium text-[#1F1D1B] hover:border-[#1F1D1B] hover:bg-[#F3F1ED] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Virtual Try-On
                </button>
                <button
                  type="button"
                  onClick={() => onToggleWishlist(sari)}
                  className={`inline-flex items-center justify-center gap-2 py-3 px-4 border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isWishlisted
                      ? 'border-[#7A232E] text-[#7A232E] bg-[#7A232E]/5'
                      : 'border-[#1F1D1B]/20 text-[#1F1D1B] hover:border-[#1F1D1B] hover:bg-[#F3F1ED]'
                  }`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-[#7A232E]' : ''}`}
                    aria-hidden="true"
                  />
                  {isWishlisted ? 'Saved to Wishlist' : 'Save to Wishlist'}
                </button>
              </div>
              <p className="text-[11px] text-[#6B655E] text-center pt-1">
                SKU <span className="font-mono">{sari.sku}</span> · Insured delivery across India · Free above {formatINR(15000)}
              </p>
            </div>
          </div>
        </div>

        {/* Sticky Bottom Thumb Purchase Bar (mobile only) */}
        <div className="md:hidden shrink-0 border-t border-[#1F1D1B]/10 bg-[#FAF9F7] px-4 py-3 pb-safe flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleWishlist(sari)}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            className={`w-12 h-12 shrink-0 flex items-center justify-center border cursor-pointer ${
              isWishlisted
                ? 'border-[#7A232E] text-[#7A232E] bg-[#7A232E]/5'
                : 'border-[#1F1D1B]/20 text-[#1F1D1B] bg-white'
            }`}
          >
            <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-[#7A232E]' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              onTryOn(sari);
              onClose();
            }}
            aria-label="Try on virtual drape"
            className="w-12 h-12 shrink-0 flex items-center justify-center border border-[#1F1D1B]/20 bg-white text-[#1F1D1B] cursor-pointer"
          >
            <Camera className="w-4.5 h-4.5" />
          </button>
          <button
            type="button"
            disabled={!inStock}
            onClick={() => {
              onAddToBag(sari);
              onClose();
            }}
            className="flex-1 min-h-[48px] px-4 bg-[#7A232E] text-white text-sm font-medium disabled:bg-[#B8B1A8] active:scale-[0.99] transition-transform cursor-pointer whitespace-nowrap"
          >
            {inStock ? `Add · ${formatINR(sari.price)}` : 'Sold Out'}
          </button>
        </div>
      </div>

      {!onOpenSizeGuide && (
        <SizeAndBlouseGuideModal
          open={localSizeGuideOpen}
          sari={sari}
          onClose={() => setLocalSizeGuideOpen(false)}
        />
      )}
    </div>
  );
}
