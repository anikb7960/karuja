import { useEffect } from 'react';
import { Award, Clock, MapPin, Users, X } from 'lucide-react';
import { getWeaverProvenance, WEAVER_PROVENANCE_ARCHIVE } from '../data/weavers';

interface WeaverProvenanceModalProps {
  origin: string | null;
  sariName?: string;
  onSelectOrigin?: (nextOrigin: string) => void;
  onClose: () => void;
}

export function WeaverProvenanceModal({
  origin,
  sariName,
  onSelectOrigin,
  onClose,
}: WeaverProvenanceModalProps) {
  useEffect(() => {
    if (!origin) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [origin, onClose]);

  if (!origin) return null;

  const provenance = getWeaverProvenance(origin);
  const initials = provenance.artisanName
    .split(/[\s&]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div
      className="fixed inset-0 z-[60] bg-[#1F1D1B]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="provenance-title"
      onClick={onClose}
    >
      <div
        className="relative bg-[#FAF9F7] w-full max-w-2xl max-h-[90dvh] rounded-t-2xl sm:rounded-none overflow-hidden flex flex-col border border-[#1F1D1B]/15"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Woven Palette Header Banner with subtle loom geometry SVG */}
        <div
          className="relative px-5 sm:px-8 pt-6 pb-6 sm:pt-8 sm:pb-7 text-[#FAF9F7] shrink-0 overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${provenance.primaryHex} 0%, #1F1D1B 100%)`,
          }}
        >
          {/* Mobile grab handle */}
          <div
            className="sm:hidden w-10 h-1 bg-white/35 rounded-full mx-auto -mt-3 mb-4"
            aria-hidden="true"
          />

          {/* Subtle woven warp-and-weft background motif */}
          <svg
            className="absolute right-0 top-0 h-full w-48 opacity-15 pointer-events-none"
            viewBox="0 0 160 160"
            fill="none"
            aria-hidden="true"
          >
            <path d="M20 0V160M50 0V160M80 0V160M110 0V160M140 0V160" stroke={provenance.accentHex} strokeWidth="0.8" />
            <path d="M0 25H160M0 55H160M0 85H160M0 115H160M0 145H160" stroke={provenance.accentHex} strokeWidth="0.8" />
            <polygon points="80,25 110,55 80,85 50,55" stroke={provenance.accentHex} strokeWidth="1.2" />
            <polygon points="80,75 110,105 80,135 50,105" stroke={provenance.accentHex} strokeWidth="1.2" />
          </svg>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close weaver provenance"
            className="absolute top-3.5 right-3.5 w-10 h-10 bg-black/25 hover:bg-black/45 text-white flex items-center justify-center rounded-full sm:rounded-none transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative pr-10">
            <p className="text-[11px] text-[#FAF9F7]/85 mb-2 tracking-wide">
              {provenance.heritageMark} · {provenance.established}
            </p>
            <h2
              id="provenance-title"
              className="font-serif text-3xl sm:text-4xl font-semibold leading-tight text-white"
            >
              {provenance.cooperativeName}
            </h2>
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#FAF9F7]/90">
              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{provenance.region}</span>
              {sariName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-[240px]">{sariName}</span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 space-y-7">
          {/* Cluster Switcher when browsing directly from storefront */}
          {onSelectOrigin && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b border-[#1F1D1B]/10">
              {WEAVER_PROVENANCE_ARCHIVE.map((cluster) => {
                const isActive = cluster.originKey === provenance.originKey;
                return (
                  <button
                    key={cluster.originKey}
                    type="button"
                    onClick={() => onSelectOrigin(cluster.originLabel)}
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'text-[#7A232E] border-b-2 border-[#7A232E]'
                        : 'text-[#6B655E] hover:text-[#1F1D1B]'
                    }`}
                  >
                    {cluster.originLabel.split(',')[0]}
                  </button>
                );
              })}
            </div>
          )}

          {/* Loom Provenance Specs */}
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-4 text-xs pb-6 border-b border-[#1F1D1B]/10">
            <div>
              <dt className="text-[#6B655E] flex items-center gap-1.5 mb-1">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                Weaving Duration
              </dt>
              <dd className="text-[#1F1D1B] font-medium tabular-nums">
                {provenance.weavingDays}
              </dd>
            </div>
            <div>
              <dt className="text-[#6B655E] flex items-center gap-1.5 mb-1">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                Active Guild
              </dt>
              <dd className="text-[#1F1D1B] font-medium tabular-nums">
                {provenance.familiesCount} weaver households
              </dd>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <dt className="text-[#6B655E] flex items-center gap-1.5 mb-1">
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
                Signature Motif
              </dt>
              <dd className="text-[#1F1D1B] font-medium">{provenance.signatureMotif}</dd>
            </div>
            <div className="col-span-2 sm:col-span-3 pt-1">
              <dt className="text-[#6B655E] mb-0.5">Loom Technique</dt>
              <dd className="text-[#1F1D1B] font-medium">{provenance.loomTechnique}</dd>
            </div>
          </dl>

          {/* Master Artisan Bio */}
          <div className="flex items-start gap-4 pb-6 border-b border-[#1F1D1B]/10">
            <div
              className="w-12 h-12 shrink-0 flex items-center justify-center font-serif text-lg font-semibold text-[#FAF9F7]"
              style={{ backgroundColor: provenance.primaryHex }}
              aria-hidden="true"
            >
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-[#6B655E] mb-0.5">Master Artisan</p>
              <h3 className="font-serif text-2xl font-semibold text-[#1F1D1B] leading-snug">
                {provenance.artisanName}
              </h3>
              <p className="text-xs text-[#6B655E] mb-2">{provenance.artisanRole}</p>
              <p className="text-sm text-[#3F3A35] leading-relaxed">{provenance.artisanBio}</p>
            </div>
          </div>

          {/* Traditional Cluster Lore */}
          <div>
            <p className="text-[11px] text-[#6B655E] mb-1.5">Traditional Cluster Lore</p>
            <h3 className="font-serif text-2xl font-semibold text-[#1F1D1B] mb-2.5">
              Stories from the {provenance.originLabel.split(',')[0]} Looms
            </h3>
            <p className="text-sm text-[#3F3A35] leading-relaxed mb-5">
              {provenance.clusterLore}
            </p>
            <p className="text-xs text-[#6B655E] leading-relaxed bg-[#F3F1ED] border border-[#1F1D1B]/10 p-4">
              <strong className="text-[#1F1D1B] font-medium">Provenance record: </strong>
              {provenance.provenanceNote}
            </p>
          </div>
        </div>

        {/* Footer Action */}
        <div className="px-5 sm:px-8 py-4 pb-safe border-t border-[#1F1D1B]/10 bg-white flex items-center justify-between gap-4 shrink-0">
          <span className="text-[11px] text-[#6B655E] truncate">
            Direct from {provenance.originLabel}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-6 bg-[#1F1D1B] text-[#FAF9F7] text-xs font-medium hover:bg-[#7A232E] transition-colors cursor-pointer shrink-0"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
