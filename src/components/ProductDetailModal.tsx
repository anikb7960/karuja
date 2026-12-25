import { Heart, Sparkles, X } from 'lucide-react';
import { formatINR, type Sari } from '../types';
import { SariImage } from './SariImage';

interface ProductDetailModalProps {
  sari: Sari | null;
  isWishlisted: boolean;
  onClose: () => void;
  onAddToBag: (sari: Sari) => void;
  onToggleWishlist: (sari: Sari) => void;
  onTryOn: (sari: Sari) => void;
}

export function ProductDetailModal({
  sari,
  isWishlisted,
  onClose,
  onAddToBag,
  onToggleWishlist,
  onTryOn,
}: ProductDetailModalProps) {
  if (!sari) return null;

  const inStock = sari.stock > 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F1D1B]/55 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="relative bg-[#FAF9F7] w-full max-w-5xl max-h-[92vh] overflow-y-auto border border-[#1F1D1B]/10 grid grid-cols-1 md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/90 text-[#1F1D1B] hover:bg-[#1F1D1B] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left: Editorial Photography */}
        <div className="md:col-span-6 bg-[#F3F1ED] aspect-[3/4] md:aspect-auto md:min-h-[560px]">
          <SariImage
            src={sari.imageUrl}
            alt={sari.name}
            colorHex={sari.colorHex}
            accentHex={sari.accentHex}
            label={sari.name}
          />
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="md:col-span-6 p-6 sm:p-10 flex flex-col justify-between bg-[#FAF9F7]">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#6B655E] mb-3">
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
            <p className="text-sm text-[#6B655E] mb-5">{sari.subtitle}</p>

            <div className="flex items-baseline justify-between border-y border-[#1F1D1B]/10 py-4 mb-6">
              <span className="font-mono text-xl font-medium text-[#1F1D1B] tabular-nums">
                {formatINR(sari.price)}
              </span>
              <span className="text-xs text-[#6B655E] tabular-nums">
                {inStock ? `${sari.stock} pieces ready to ship` : 'Currently sold out'}
              </span>
            </div>

            <p className="text-sm text-[#3F3A35] leading-relaxed mb-6">{sari.description}</p>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-xs border-t border-[#1F1D1B]/10 pt-5 mb-8">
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
                <dd className="text-[#1F1D1B] font-medium">{sari.weaversOrigin}</dd>
              </div>
              <div>
                <dt className="text-[#6B655E] mb-0.5">Drape Length</dt>
                <dd className="text-[#1F1D1B] font-medium">{sari.drapeLength}</dd>
              </div>
              <div>
                <dt className="text-[#6B655E] mb-0.5">Blouse Piece</dt>
                <dd className="text-[#1F1D1B] font-medium">
                  {sari.blouseIncluded ? 'Included (unstitched)' : 'Sari drape only'}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#6B655E] mb-0.5">Garment Care</dt>
                <dd className="text-[#1F1D1B] font-medium">{sari.care}</dd>
              </div>
            </dl>
          </div>

          <div className="space-y-3">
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
                className="inline-flex items-center justify-center gap-2 py-3 px-4 border border-[#1F1D1B]/20 text-xs font-medium text-[#1F1D1B] hover:border-[#1F1D1B] hover:bg-[#F3F1ED] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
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
    </div>
  );
}
