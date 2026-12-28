import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, Ruler, Scissors, Sparkles, X } from 'lucide-react';
import type { MeasurementUnit, Sari } from '../types';

export type GuideTab = 'chart' | 'measure' | 'styles' | 'finder';
type FitPreference = 'snug' | 'classic' | 'relaxed';

interface SizeRow {
  code: string;
  label: string;
  bustIn: [number, number];
  underbustIn: [number, number];
  waistIn: [number, number];
  shoulderIn: number;
  armholeIn: number;
  lengthIn: number;
}

const SIZE_ROWS: SizeRow[] = [
  {
    code: 'XS',
    label: '32',
    bustIn: [31, 32.5],
    underbustIn: [26, 27.5],
    waistIn: [25, 26.5],
    shoulderIn: 13.5,
    armholeIn: 15,
    lengthIn: 13.5,
  },
  {
    code: 'S',
    label: '34',
    bustIn: [33, 34.5],
    underbustIn: [28, 29.5],
    waistIn: [27, 28.5],
    shoulderIn: 14,
    armholeIn: 15.5,
    lengthIn: 14,
  },
  {
    code: 'M',
    label: '36',
    bustIn: [35, 36.5],
    underbustIn: [30, 31.5],
    waistIn: [29, 30.5],
    shoulderIn: 14.5,
    armholeIn: 16.5,
    lengthIn: 14.5,
  },
  {
    code: 'L',
    label: '38',
    bustIn: [37, 38.5],
    underbustIn: [32, 33.5],
    waistIn: [31, 32.5],
    shoulderIn: 15,
    armholeIn: 17.5,
    lengthIn: 14.5,
  },
  {
    code: 'XL',
    label: '40',
    bustIn: [39, 40.5],
    underbustIn: [34, 35.5],
    waistIn: [33, 34.5],
    shoulderIn: 15.5,
    armholeIn: 18.5,
    lengthIn: 15,
  },
  {
    code: '2XL',
    label: '42',
    bustIn: [41, 42.5],
    underbustIn: [36, 37.5],
    waistIn: [35, 36.5],
    shoulderIn: 16,
    armholeIn: 19.5,
    lengthIn: 15.5,
  },
  {
    code: '3XL',
    label: '44',
    bustIn: [43, 45],
    underbustIn: [38, 40],
    waistIn: [37, 39],
    shoulderIn: 16.5,
    armholeIn: 20.5,
    lengthIn: 16,
  },
];

interface SleeveGuideItem {
  id: string;
  name: string;
  rangeIn: [number, number];
  fabricNote: string;
  fitsStandardPiece: boolean;
  path: string;
}

const SLEEVE_GUIDE: SleeveGuideItem[] = [
  {
    id: 'sleeveless',
    name: 'Sleeveless',
    rangeIn: [0, 0],
    fabricNote: 'Ideal with wide straps or halter cuts.',
    fitsStandardPiece: true,
    path: 'M24 14L36 14L40 46L20 46Z',
  },
  {
    id: 'cap',
    name: 'Cap',
    rangeIn: [3, 4],
    fabricNote: 'Softly covers the shoulder cap.',
    fitsStandardPiece: true,
    path: 'M20 14L40 14L47 23L41 26L40 46L20 46L19 26L13 23Z',
  },
  {
    id: 'short',
    name: 'Short Classic',
    rangeIn: [5, 6],
    fabricNote: 'Timeless pairing for all handlooms.',
    fitsStandardPiece: true,
    path: 'M20 14L40 14L49 28L42 32L40 46L20 46L18 32L11 28Z',
  },
  {
    id: 'elbow',
    name: 'Elbow Heritage',
    rangeIn: [10, 11],
    fabricNote: 'Refined zari-border framing.',
    fitsStandardPiece: true,
    path: 'M20 14L40 14L51 37L43 39L40 46L20 46L17 39L9 37Z',
  },
  {
    id: 'three-quarter',
    name: 'Three-Quarter',
    rangeIn: [16, 17],
    fabricNote: 'May need 1.0 m for XL–3XL sizes.',
    fitsStandardPiece: false,
    path: 'M20 14L40 14L53 45L45 47L40 31L40 46L20 46L20 31L15 47L7 45Z',
  },
  {
    id: 'full',
    name: 'Full Fitted',
    rangeIn: [22, 23],
    fabricNote: 'Requires 1.2 m blouse fabric.',
    fitsStandardPiece: false,
    path: 'M20 14L40 14L54 54L46 56L40 30L40 46L20 46L20 30L14 56L6 54Z',
  },
];

interface NecklineGuideItem {
  id: string;
  name: string;
  depthNote: string;
  drapePairing: string;
  path: string;
}

const NECKLINE_GUIDE: NecklineGuideItem[] = [
  {
    id: 'round',
    name: 'Classic Round',
    depthNote: '6.5 in front · 9 in back',
    drapePairing: 'Suits Nivi & everyday silk drapes.',
    path: 'M14 14L22 14C22 25 38 25 38 14L46 14L48 44L12 44Z',
  },
  {
    id: 'boat',
    name: 'Boat Neck',
    depthNote: '4 in front · 4.5 in back',
    drapePairing: 'Ideal for Organza & sheer Jamdani.',
    path: 'M14 14L19 14C24 19 36 19 41 14L46 14L48 44L12 44Z',
  },
  {
    id: 'sweetheart',
    name: 'Sweetheart',
    depthNote: '7 in front · 9.5 in back',
    drapePairing: 'Frames Kanjeevaram & bridal chokers.',
    path: 'M14 14L21 14C21 22 27 21 30 26C33 21 39 22 39 14L46 14L48 44L12 44Z',
  },
  {
    id: 'v-neck',
    name: 'Tailored V-Neck',
    depthNote: '7.5 in front · 8 in back',
    drapePairing: 'Elongates modern belted silhouettes.',
    path: 'M14 14L21 14L30 29L39 14L46 14L48 44L12 44Z',
  },
  {
    id: 'deep-u',
    name: 'Deep U + Dori',
    depthNote: 'Back 10–11 in with tassel tie',
    drapePairing: 'Celebratory Banarasi & Bengali Atpoure.',
    path: 'M14 14L20 14C20 34 40 34 40 14L46 14L48 44L12 44Z',
  },
  {
    id: 'collar',
    name: 'High / Mandarin',
    depthNote: 'Closed collar · front slit',
    drapePairing: 'Crisp for daytime Chanderi & receptions.',
    path: 'M14 14L24 14L24 10L36 10L36 14L46 14L48 44L12 44ZM30 14L30 22',
  },
];

const MEASURE_STEPS = [
  {
    num: 1,
    title: 'Full Bust',
    body: 'Wrap a soft tape around the fullest part of your bust, keeping it level across your back. Breathe naturally—do not pull tight.',
  },
  {
    num: 2,
    title: 'Underbust',
    body: 'Measure snugly directly beneath your bust line where the blouse band sits. This anchors dart shaping and prevents riding up.',
  },
  {
    num: 3,
    title: 'Blouse Waist',
    body: 'Measure around your upper waist where your blouse hem will rest (typically 1–2 in above the navel).',
  },
  {
    num: 4,
    title: 'Shoulder Width',
    body: 'Measure flat across your upper back from one shoulder seam bone directly to the opposite shoulder seam bone.',
  },
  {
    num: 5,
    title: 'Sleeve Length',
    body: 'Relax your arm at your side and measure from the shoulder seam tip straight down to your desired cuff point (short, elbow, or 3/4).',
  },
  {
    num: 6,
    title: 'Armhole & Length',
    body: 'Loop the tape lightly under your arm over the shoulder tip for armhole, and measure from highest shoulder point down to your hem.',
  },
];

const IN_TO_CM = 2.54;

function toCm(inches: number): number {
  return Math.round(inches * IN_TO_CM * 2) / 2;
}

function fmtNum(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1).replace(/\.0$/, '');
}

function formatSingle(inches: number, unit: MeasurementUnit): string {
  if (unit === 'cm') return `${fmtNum(toCm(inches))} cm`;
  return `${fmtNum(inches)}"`;
}

function formatRange(rangeIn: [number, number], unit: MeasurementUnit, includeUnit = false): string {
  const [low, high] = rangeIn;
  if (low === 0 && high === 0) return '0';
  if (unit === 'cm') {
    const out = `${fmtNum(toCm(low))}–${fmtNum(toCm(high))}`;
    return includeUnit ? `${out} cm` : out;
  }
  const out = `${fmtNum(low)}–${fmtNum(high)}`;
  return includeUnit ? `${out} in` : `${out}"`;
}

interface SizeAndBlouseGuideModalProps {
  open: boolean;
  sari?: Sari | null;
  initialTab?: GuideTab;
  onClose: () => void;
}

export function SizeAndBlouseGuideModal({
  open,
  sari,
  initialTab = 'chart',
  onClose,
}: SizeAndBlouseGuideModalProps) {
  const [activeTab, setActiveTab] = useState<GuideTab>(initialTab);
  const [unit, setUnit] = useState<MeasurementUnit>('in');

  // Interactive Fit Finder state
  const [finderBust, setFinderBust] = useState('');
  const [finderWaist, setFinderWaist] = useState('');
  const [fitPreference, setFitPreference] = useState<FitPreference>('classic');
  const [selectedSleeveId, setSelectedSleeveId] = useState('short');

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const finderResult = useMemo(() => {
    const rawBust = Number(finderBust.trim());
    const minBust = unit === 'in' ? 24 : 60;
    const maxBust = unit === 'in' ? 60 : 155;
    if (!finderBust.trim() || Number.isNaN(rawBust) || rawBust < minBust || rawBust > maxBust) {
      return null;
    }

    const bustIn = unit === 'cm' ? rawBust / IN_TO_CM : rawBust;
    const rawWaist = Number(finderWaist.trim());
    const hasWaist = finderWaist.trim() !== '' && !Number.isNaN(rawWaist) && rawWaist > 0;
    const waistIn = hasWaist ? (unit === 'cm' ? rawWaist / IN_TO_CM : rawWaist) : null;

    // Apply subtle ease offset based on fit preference
    const easeOffset = fitPreference === 'snug' ? -0.4 : fitPreference === 'relaxed' ? 0.8 : 0;
    const targetBust = bustIn + easeOffset;

    let bestIndex = 0;
    let bestDist = Infinity;
    SIZE_ROWS.forEach((row, idx) => {
      const mid = (row.bustIn[0] + row.bustIn[1]) / 2;
      const d = Math.abs(targetBust - mid);
      if (d < bestDist) {
        bestDist = d;
        bestIndex = idx;
      }
    });

    const row = SIZE_ROWS[bestIndex];
    const aboveMax = targetBust > 45.25;
    const belowMin = targetBust < 30.75;

    // Flag if user is near a boundary between two standard sizes
    let betweenTip: string | null = null;
    if (aboveMax) {
      betweenTip =
        'Your bust measurement sits above our ready 3XL chart—select Custom Stitched Blouse at checkout and enter your exact bust and sleeve measurements for made-to-measure tailoring.';
    } else if (belowMin) {
      betweenTip =
        'Your bust measurement sits below our ready XS chart—select Custom Stitched Blouse at checkout for a petite, tailored pattern cut to your exact numbers.';
    } else if (
      bestIndex < SIZE_ROWS.length - 1 &&
      targetBust > row.bustIn[1] - 0.35
    ) {
      const next = SIZE_ROWS[bestIndex + 1];
      betweenTip = `You are right between ${row.code} (${row.label}) and ${next.code} (${next.label}). For heavy silk or structured non-stretch weaves, we recommend sizing up to ${next.code} (${next.label})—our tailors leave a 2 in seam allowance for effortless fine-tuning.`;
    } else if (waistIn !== null && waistIn > row.waistIn[1] + 1) {
      betweenTip = `Your waist sits slightly fuller than our standard ${row.code} waist proportion. Enter this note during checkout so our master tailor grades the lower dart smoothly without pulling at the bust.`;
    }

    const sleeve = SLEEVE_GUIDE.find((s) => s.id === selectedSleeveId) || SLEEVE_GUIDE[2];
    const sleeveSuggestedIn =
      sleeve.rangeIn[0] === 0 && sleeve.rangeIn[1] === 0
        ? 1
        : (sleeve.rangeIn[0] + sleeve.rangeIn[1]) / 2;

    const checkoutBust = unit === 'cm' ? `${Math.round(rawBust)}` : fmtNum(Math.round(rawBust * 2) / 2);
    const checkoutSleeve =
      unit === 'cm' ? `${Math.round(toCm(sleeveSuggestedIn))}` : fmtNum(sleeveSuggestedIn);

    return {
      row,
      betweenTip,
      aboveMax,
      belowMin,
      checkoutBust,
      checkoutSleeve,
      sleeveName: sleeve.name,
    };
  }, [finderBust, finderWaist, fitPreference, selectedSleeveId, unit]);

  if (!open) return null;

  const tabs: { id: GuideTab; label: string; shortLabel: string }[] = [
    { id: 'chart', label: 'Size Chart', shortLabel: 'Chart' },
    { id: 'measure', label: 'How to Measure', shortLabel: 'Measure' },
    { id: 'styles', label: 'Sleeves & Necklines', shortLabel: 'Styles' },
    { id: 'finder', label: 'Fit Finder', shortLabel: 'Fit Finder' },
  ];

  const handleUnitChange = (nextUnit: MeasurementUnit) => {
    if (nextUnit === unit) return;
    if (finderBust.trim()) {
      const val = Number(finderBust);
      if (!Number.isNaN(val) && val > 0) {
        setFinderBust(
          nextUnit === 'cm'
            ? String(Math.round(val * IN_TO_CM * 2) / 2)
            : String(Math.round((val / IN_TO_CM) * 2) / 2)
        );
      }
    }
    if (finderWaist.trim()) {
      const val = Number(finderWaist);
      if (!Number.isNaN(val) && val > 0) {
        setFinderWaist(
          nextUnit === 'cm'
            ? String(Math.round(val * IN_TO_CM * 2) / 2)
            : String(Math.round((val / IN_TO_CM) * 2) / 2)
        );
      }
    }
    setUnit(nextUnit);
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-[#1F1D1B]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-guide-title"
      onClick={onClose}
    >
      <div
        className="relative bg-[#FAF9F7] w-full max-w-3xl max-h-[92dvh] rounded-t-2xl sm:rounded-none overflow-hidden flex flex-col border border-[#1F1D1B]/15 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 bg-white border-b border-[#1F1D1B]/10 px-5 sm:px-7 pt-3 sm:pt-6 pb-0">
          {/* Mobile grab handle */}
          <div
            className="sm:hidden w-10 h-1 bg-[#1F1D1B]/20 rounded-full mx-auto mb-3"
            aria-hidden="true"
          />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.06em] uppercase text-[#7A232E] mb-1">
                <Ruler className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Karuja Tailoring Atelier
                  {sari ? ` · ${sari.fabric}` : ''}
                </span>
              </p>
              <h2
                id="size-guide-title"
                className="font-serif text-2xl sm:text-3xl font-semibold text-[#1F1D1B] leading-tight"
              >
                Size &amp; Blouse Fitting Guide
              </h2>
              {sari && (
                <p className="text-xs text-[#6B655E] mt-1 truncate">
                  {sari.name} · {sari.drapeLength}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Unit Toggle */}
              <div
                className="hidden sm:inline-flex items-center bg-[#F3F1ED] border border-[#1F1D1B]/10 p-0.5"
                role="group"
                aria-label="Measurement unit"
              >
                <button
                  type="button"
                  onClick={() => handleUnitChange('in')}
                  className={`px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    unit === 'in'
                      ? 'bg-white text-[#1F1D1B] shadow-2xs'
                      : 'text-[#6B655E] hover:text-[#1F1D1B]'
                  }`}
                >
                  IN
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitChange('cm')}
                  className={`px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    unit === 'cm'
                      ? 'bg-white text-[#1F1D1B] shadow-2xs'
                      : 'text-[#6B655E] hover:text-[#1F1D1B]'
                  }`}
                >
                  CM
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close size and blouse fitting guide"
                className="w-9 h-9 flex items-center justify-center border border-[#1F1D1B]/15 text-[#1F1D1B] hover:bg-[#1F1D1B] hover:text-white rounded-full sm:rounded-none transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mobile Unit Toggle + Tab Row */}
          <div className="mt-4 flex items-center justify-between gap-2">
            <div
              className="flex items-center gap-1 sm:gap-5 overflow-x-auto no-scrollbar -mb-px"
              role="tablist"
              aria-label="Size guide sections"
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`sg-tab-${tab.id}`}
                    aria-selected={isActive}
                    aria-controls={`sg-panel-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[40px] px-2.5 sm:px-0 py-2 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#7A232E] text-[#7A232E]'
                        : 'border-transparent text-[#6B655E] hover:text-[#1F1D1B]'
                    }`}
                  >
                    <span className="sm:hidden">{tab.shortLabel}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              className="sm:hidden inline-flex items-center bg-[#F3F1ED] border border-[#1F1D1B]/10 p-0.5 shrink-0 mb-1.5"
              role="group"
              aria-label="Measurement unit"
            >
              <button
                type="button"
                onClick={() => handleUnitChange('in')}
                className={`px-2 py-1 text-[11px] font-medium cursor-pointer ${
                  unit === 'in' ? 'bg-white text-[#1F1D1B]' : 'text-[#6B655E]'
                }`}
              >
                IN
              </button>
              <button
                type="button"
                onClick={() => handleUnitChange('cm')}
                className={`px-2 py-1 text-[11px] font-medium cursor-pointer ${
                  unit === 'cm' ? 'bg-white text-[#1F1D1B]' : 'text-[#6B655E]'
                }`}
              >
                CM
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 sm:py-6">
          {/* TAB 1: SIZE CHART */}
          {activeTab === 'chart' && (
            <div
              role="tabpanel"
              id="sg-panel-chart"
              aria-labelledby="sg-tab-chart"
              className="space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B655E]">
                <p>
                  Standard Indian blouse body measurements in{' '}
                  <strong className="text-[#1F1D1B] font-medium">
                    {unit === 'in' ? 'inches (in)' : 'centimeters (cm)'}
                  </strong>
                  .
                </p>
                <span className="font-mono text-[11px] text-[#7A232E]">
                  + {unit === 'in' ? '2 in' : '5 cm'} alteration margin inside
                </span>
              </div>

              <div className="bg-white border border-[#1F1D1B]/10 overflow-x-auto">
                <table className="w-full min-w-[540px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1F1D1B]/15 bg-[#F3F1ED]/70 text-[11px] uppercase tracking-[0.05em] text-[#6B655E]">
                      <th className="sticky left-0 z-10 bg-[#F3F1ED] px-3.5 py-3 font-medium">
                        Size
                      </th>
                      <th className="px-3 py-3 font-medium">Bust</th>
                      <th className="px-3 py-3 font-medium">Underbust</th>
                      <th className="px-3 py-3 font-medium">Waist</th>
                      <th className="px-3 py-3 font-medium">Shoulder</th>
                      <th className="px-3 py-3 font-medium">Armhole</th>
                      <th className="px-3 py-3 font-medium">Blouse Len</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1F1D1B]/10 text-xs">
                    {SIZE_ROWS.map((row) => (
                      <tr
                        key={row.code}
                        className="hover:bg-[#FAF9F7] transition-colors"
                      >
                        <td className="sticky left-0 z-10 bg-white px-3.5 py-3 whitespace-nowrap border-r border-[#1F1D1B]/5">
                          <span className="font-semibold text-[#1F1D1B]">{row.code}</span>
                          <span className="ml-1.5 font-mono text-[11px] text-[#6B655E]">
                            ({row.label})
                          </span>
                        </td>
                        <td className="px-3 py-3 font-mono tabular-nums text-[#1F1D1B] font-medium">
                          {formatRange(row.bustIn, unit)}
                        </td>
                        <td className="px-3 py-3 font-mono tabular-nums text-[#3F3A35]">
                          {formatRange(row.underbustIn, unit)}
                        </td>
                        <td className="px-3 py-3 font-mono tabular-nums text-[#3F3A35]">
                          {formatRange(row.waistIn, unit)}
                        </td>
                        <td className="px-3 py-3 font-mono tabular-nums text-[#3F3A35]">
                          {formatSingle(row.shoulderIn, unit)}
                        </td>
                        <td className="px-3 py-3 font-mono tabular-nums text-[#3F3A35]">
                          {formatSingle(row.armholeIn, unit)}
                        </td>
                        <td className="px-3 py-3 font-mono tabular-nums text-[#3F3A35]">
                          {formatSingle(row.lengthIn, unit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Sari & Included Blouse Piece Spec */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-white border border-[#1F1D1B]/10 p-4">
                  <p className="text-[11px] text-[#6B655E] uppercase tracking-[0.04em] mb-1">
                    Standard Sari Drape
                  </p>
                  <p className="font-serif text-xl font-semibold text-[#1F1D1B]">5.5 meters</p>
                  <p className="text-[11px] text-[#6B655E] mt-1">
                    44–46 in width; suits heights 4&apos;11&quot; to 5&apos;10&quot; with fall.
                  </p>
                </div>
                <div className="bg-white border border-[#1F1D1B]/10 p-4">
                  <p className="text-[11px] text-[#6B655E] uppercase tracking-[0.04em] mb-1">
                    Blouse Fabric Piece
                  </p>
                  <p className="font-serif text-xl font-semibold text-[#1F1D1B]">
                    {sari && !sari.blouseIncluded ? 'Not Included' : '0.8 – 0.9 m'}
                  </p>
                  <p className="text-[11px] text-[#6B655E] mt-1">
                    {sari && !sari.blouseIncluded
                      ? 'Sari drape only—pair with a contrast Karuja blouse.'
                      : 'Unstitched running piece folded neatly with the sari.'}
                  </p>
                </div>
                <div className="bg-white border border-[#1F1D1B]/10 p-4">
                  <p className="text-[11px] text-[#6B655E] uppercase tracking-[0.04em] mb-1">
                    Custom Stitching Margin
                  </p>
                  <p className="font-serif text-xl font-semibold text-[#1F1D1B]">
                    {unit === 'in' ? '2 in each side' : '5 cm each side'}
                  </p>
                  <p className="text-[11px] text-[#6B655E] mt-1">
                    Generous internal seams allow easy letting out later.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 bg-[#F3F1ED] border border-[#1F1D1B]/10 p-3.5 text-xs text-[#3F3A35] leading-relaxed">
                <Info className="w-4 h-4 text-[#7A232E] shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  <strong className="text-[#1F1D1B] font-medium">Between sizes?</strong> Handloom
                  silks like Banarasi, Kanjeevaram, and Chanderi have zero stretch. Choose the
                  larger size—or select <span className="font-medium">Custom Stitched Blouse</span>{' '}
                  at checkout and enter your exact bust and sleeve measurements.
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: HOW TO MEASURE */}
          {activeTab === 'measure' && (
            <div
              role="tabpanel"
              id="sg-panel-measure"
              aria-labelledby="sg-tab-measure"
              className="space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                {/* Bespoke Architectural Blouse Measurement SVG Diagram */}
                <div className="md:col-span-5 bg-white border border-[#1F1D1B]/10 p-4 sm:p-5">
                  <p className="text-[11px] uppercase tracking-[0.05em] text-[#6B655E] mb-3 text-center">
                    Tailor&apos;s Measurement Map
                  </p>
                  <svg
                    viewBox="0 0 260 220"
                    className="w-full max-w-[260px] mx-auto h-auto"
                    role="img"
                    aria-label="Diagram showing six blouse measurement points: Bust, Underbust, Waist, Shoulder, Sleeve Length, and Armhole"
                  >
                    {/* Subtle backdrop grid hairline */}
                    <line x1="130" y1="16" x2="130" y2="200" stroke="#1F1D1B" strokeOpacity="0.06" strokeDasharray="3 4" />

                    {/* Blouse Bodice Outline */}
                    <path
                      d="M72 44 C82 38 96 34 106 34 C112 58 148 58 154 34 C164 34 178 38 188 44 L214 82 L190 98 L178 78 L172 174 C150 178 110 178 88 174 L82 78 L70 98 L46 82 Z"
                      fill="#FAF9F7"
                      stroke="#1F1D1B"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                    {/* Front Princess Dart hints */}
                    <path d="M106 86 Q104 128 102 175" fill="none" stroke="#1F1D1B" strokeOpacity="0.2" strokeWidth="1" />
                    <path d="M154 86 Q156 128 158 175" fill="none" stroke="#1F1D1B" strokeOpacity="0.2" strokeWidth="1" />

                    {/* 4. Shoulder Width */}
                    <line x1="72" y1="30" x2="188" y2="30" stroke="#7A232E" strokeWidth="1.3" strokeDasharray="3 3" />
                    <circle cx="72" cy="30" r="2.2" fill="#7A232E" />
                    <circle cx="188" cy="30" r="2.2" fill="#7A232E" />
                    <circle cx="130" cy="30" r="8" fill="#7A232E" />
                    <text x="130" y="33.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">4</text>

                    {/* 1. Full Bust */}
                    <line x1="82" y1="104" x2="178" y2="104" stroke="#7A232E" strokeWidth="1.5" />
                    <circle cx="82" cy="104" r="2.5" fill="#7A232E" />
                    <circle cx="178" cy="104" r="2.5" fill="#7A232E" />
                    <circle cx="130" cy="104" r="8" fill="#7A232E" />
                    <text x="130" y="107.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">1</text>

                    {/* 2. Underbust */}
                    <line x1="85" y1="138" x2="175" y2="138" stroke="#7A232E" strokeWidth="1.3" strokeDasharray="4 3" />
                    <circle cx="130" cy="138" r="8" fill="#7A232E" />
                    <text x="130" y="141.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">2</text>

                    {/* 3. Blouse Waist */}
                    <line x1="88" y1="173" x2="172" y2="173" stroke="#7A232E" strokeWidth="1.5" />
                    <circle cx="130" cy="173" r="8" fill="#7A232E" />
                    <text x="130" y="176.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">3</text>

                    {/* 5. Sleeve Length (right sleeve) */}
                    <line x1="194" y1="40" x2="221" y2="79" stroke="#7A232E" strokeWidth="1.3" strokeDasharray="3 3" />
                    <circle cx="215" cy="56" r="8" fill="#7A232E" />
                    <text x="215" y="59.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">5</text>

                    {/* 6. Armhole & Blouse Length (left side) */}
                    <path d="M82 78 C64 76 62 50 74 44" fill="none" stroke="#7A232E" strokeWidth="1.3" strokeDasharray="2 2" />
                    <line x1="56" y1="36" x2="56" y2="175" stroke="#1F1D1B" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="2 3" />
                    <circle cx="56" cy="126" r="8" fill="#1F1D1B" />
                    <text x="56" y="129.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">6</text>

                    {/* Legend strip */}
                    <text x="130" y="206" textAnchor="middle" fill="#6B655E" fontSize="9.5" fontFamily="Plus Jakarta Sans, sans-serif">
                      Keep measuring tape flat &amp; parallel to the floor
                    </text>
                  </svg>
                </div>

                {/* Numbered Steps */}
                <ol className="md:col-span-7 space-y-3">
                  {MEASURE_STEPS.map((step) => (
                    <li
                      key={step.num}
                      className="flex items-start gap-3 bg-white border border-[#1F1D1B]/10 p-3.5"
                    >
                      <span
                        className={`w-6 h-6 shrink-0 rounded-full text-[11px] font-semibold flex items-center justify-center mt-0.5 ${
                          step.num === 6
                            ? 'bg-[#1F1D1B] text-white'
                            : 'bg-[#7A232E] text-white'
                        }`}
                      >
                        {step.num}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1F1D1B] mb-0.5">
                          {step.title}
                        </p>
                        <p className="text-xs text-[#3F3A35] leading-relaxed">{step.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Tailor's Tips */}
              <div className="bg-[#F3F1ED] border border-[#1F1D1B]/10 p-4">
                <p className="text-xs font-semibold text-[#1F1D1B] mb-2 inline-flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5 text-[#7A232E]" aria-hidden="true" />
                  Master Tailor&apos;s Tips
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-[#3F3A35] leading-relaxed">
                  <li>
                    <span className="font-medium text-[#1F1D1B]">1. Right base:</span> Wear the
                    same style bra you plan to pair with your sari before measuring.
                  </li>
                  <li>
                    <span className="font-medium text-[#1F1D1B]">2. Two-finger rule:</span> Slide
                    one finger under the tape so your silk blouse never pinches when seated.
                  </li>
                  <li>
                    <span className="font-medium text-[#1F1D1B]">3. Copy a favorite:</span> Lay an
                    existing well-fitted blouse flat to double-check shoulder &amp; sleeve length.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 3: SLEEVES & NECKLINES */}
          {activeTab === 'styles' && (
            <div
              role="tabpanel"
              id="sg-panel-styles"
              aria-labelledby="sg-tab-styles"
              className="space-y-7"
            >
              {/* Sleeve Styles */}
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                  <h3 className="font-serif text-2xl font-semibold text-[#1F1D1B]">
                    Sleeve Length Guide
                  </h3>
                  <span className="text-[11px] text-[#6B655E]">
                    Values shown in {unit === 'in' ? 'inches' : 'centimeters'}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {SLEEVE_GUIDE.map((sleeve) => (
                    <div
                      key={sleeve.id}
                      className="bg-white border border-[#1F1D1B]/10 p-3.5 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <svg
                            viewBox="0 0 60 60"
                            className="w-11 h-11 shrink-0"
                            aria-hidden="true"
                          >
                            <path
                              d={sleeve.path}
                              fill="#FAF9F7"
                              stroke="#1F1D1B"
                              strokeWidth="1.5"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span className="font-mono text-[11px] text-[#7A232E] font-medium tabular-nums text-right">
                            {formatRange(sleeve.rangeIn, unit, true)}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#1F1D1B]">{sleeve.name}</p>
                        <p className="text-[11px] text-[#6B655E] mt-1 leading-snug">
                          {sleeve.fabricNote}
                        </p>
                      </div>
                      <p
                        className={`text-[10px] font-medium mt-2.5 pt-2 border-t border-[#1F1D1B]/5 ${
                          sleeve.fitsStandardPiece ? 'text-[#2D6A4F]' : 'text-[#7A232E]'
                        }`}
                      >
                        {sleeve.fitsStandardPiece
                          ? 'Fits 0.8–0.9 m included piece'
                          : 'Extra fabric recommended'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Necklines */}
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#1F1D1B] mb-3">
                  Popular Necklines &amp; Drape Pairings
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {NECKLINE_GUIDE.map((neck) => (
                    <div
                      key={neck.id}
                      className="bg-white border border-[#1F1D1B]/10 p-3.5"
                    >
                      <svg
                        viewBox="0 0 60 52"
                        className="w-12 h-10 mb-2"
                        aria-hidden="true"
                      >
                        <path
                          d={neck.path}
                          fill="#FAF9F7"
                          stroke="#1F1D1B"
                          strokeWidth="1.5"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <p className="text-xs font-semibold text-[#1F1D1B]">{neck.name}</p>
                      <p className="font-mono text-[10px] text-[#6B655E] mt-0.5">
                        {neck.depthNote}
                      </p>
                      <p className="text-[11px] text-[#3F3A35] mt-1.5 leading-snug">
                        {neck.drapePairing}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: INTERACTIVE FIT FINDER */}
          {activeTab === 'finder' && (
            <div
              role="tabpanel"
              id="sg-panel-finder"
              aria-labelledby="sg-tab-finder"
              className="space-y-5"
            >
              <div className="bg-white border border-[#1F1D1B]/10 p-4 sm:p-6 space-y-4">
                <div>
                  <h3 className="font-serif text-2xl font-semibold text-[#1F1D1B]">
                    Find Your Recommended Size
                  </h3>
                  <p className="text-xs text-[#6B655E] mt-0.5">
                    Enter your body measurements in {unit === 'in' ? 'inches' : 'centimeters'} to
                    get your closest Karuja size and checkout tailoring numbers.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="block">
                    <span className="block text-xs font-medium text-[#1F1D1B] mb-1">
                      Bust ({unit}) <span className="text-[#7A232E]">*</span>
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      min={unit === 'in' ? 24 : 60}
                      max={unit === 'in' ? 60 : 155}
                      value={finderBust}
                      onChange={(e) => setFinderBust(e.target.value)}
                      placeholder={unit === 'in' ? 'e.g. 36' : 'e.g. 91'}
                      className="w-full min-h-[42px] px-3.5 py-2 text-base sm:text-sm bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-xs font-medium text-[#1F1D1B] mb-1">
                      Blouse Waist ({unit}) <span className="text-[#6B655E] font-normal">(optional)</span>
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      min={unit === 'in' ? 20 : 50}
                      max={unit === 'in' ? 56 : 145}
                      value={finderWaist}
                      onChange={(e) => setFinderWaist(e.target.value)}
                      placeholder={unit === 'in' ? 'e.g. 30' : 'e.g. 76'}
                      className="w-full min-h-[42px] px-3.5 py-2 text-base sm:text-sm bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                    />
                  </label>
                </div>

                {/* Preferred Fit */}
                <div>
                  <span className="block text-xs font-medium text-[#1F1D1B] mb-1.5">
                    Preferred Fit
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'snug', label: 'Snug', note: 'Sculpted bridal' },
                        { id: 'classic', label: 'Classic', note: 'Balanced drape' },
                        { id: 'relaxed', label: 'Relaxed', note: 'Extra breathing' },
                      ] as const
                    ).map((opt) => {
                      const active = fitPreference === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFitPreference(opt.id)}
                          className={`p-2.5 text-left border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#7A232E] bg-[#7A232E]/5'
                              : 'border-[#1F1D1B]/15 bg-[#FAF9F7] hover:border-[#1F1D1B]/40'
                          }`}
                        >
                          <p className="text-xs font-semibold text-[#1F1D1B]">{opt.label}</p>
                          <p className="text-[10px] text-[#6B655E] mt-0.5">{opt.note}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Preferred Sleeve */}
                <div>
                  <span className="block text-xs font-medium text-[#1F1D1B] mb-1.5">
                    Preferred Sleeve Style
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SLEEVE_GUIDE.map((sleeve) => {
                      const active = selectedSleeveId === sleeve.id;
                      return (
                        <button
                          key={sleeve.id}
                          type="button"
                          onClick={() => setSelectedSleeveId(sleeve.id)}
                          className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#7A232E] bg-[#7A232E] text-white'
                              : 'border-[#1F1D1B]/15 bg-[#FAF9F7] text-[#3F3A35] hover:border-[#1F1D1B]/40'
                          }`}
                        >
                          {sleeve.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Recommendation Card */}
              {finderResult ? (
                <div className="bg-white border border-[#7A232E]/35 p-4 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#7A232E] uppercase tracking-[0.05em] mb-1">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Recommended Size
                      </p>
                      <p className="font-serif text-3xl sm:text-4xl font-semibold text-[#1F1D1B] leading-none">
                        {finderResult.aboveMax || finderResult.belowMin
                          ? 'Custom Tailored'
                          : `${finderResult.row.code} · Size ${finderResult.row.label}`}
                      </p>
                    </div>
                    <div className="text-left sm:text-right text-xs text-[#6B655E]">
                      <p>Chart bust range</p>
                      <p className="font-mono font-medium text-[#1F1D1B] tabular-nums">
                        {formatRange(finderResult.row.bustIn, unit, true)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs border-t border-[#1F1D1B]/10 pt-4">
                    <div className="bg-[#FAF9F7] p-3">
                      <p className="text-[11px] text-[#6B655E]">Checkout Bust</p>
                      <p className="font-mono font-semibold text-[#1F1D1B] mt-0.5 tabular-nums">
                        {finderResult.checkoutBust} {unit}
                      </p>
                    </div>
                    <div className="bg-[#FAF9F7] p-3">
                      <p className="text-[11px] text-[#6B655E]">
                        Sleeve ({finderResult.sleeveName})
                      </p>
                      <p className="font-mono font-semibold text-[#1F1D1B] mt-0.5 tabular-nums">
                        {finderResult.checkoutSleeve} {unit}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1 bg-[#FAF9F7] p-3">
                      <p className="text-[11px] text-[#6B655E]">Suggested Shoulder</p>
                      <p className="font-mono font-semibold text-[#1F1D1B] mt-0.5 tabular-nums">
                        {formatSingle(finderResult.row.shoulderIn, unit)}
                      </p>
                    </div>
                  </div>

                  {finderResult.betweenTip && (
                    <p className="text-xs text-[#3F3A35] leading-relaxed bg-[#F3F1ED] border border-[#1F1D1B]/10 p-3">
                      <strong className="text-[#1F1D1B] font-medium">Tailoring note: </strong>
                      {finderResult.betweenTip}
                    </p>
                  )}
                </div>
              ) : (
                <div className="bg-[#F3F1ED] border border-[#1F1D1B]/10 p-5 text-center text-xs text-[#6B655E]">
                  <Sparkles className="w-4 h-4 mx-auto mb-1.5 text-[#7A232E]" aria-hidden="true" />
                  Enter a bust measurement between{' '}
                  <span className="font-mono text-[#1F1D1B]">
                    {unit === 'in' ? '24–60 in' : '60–155 cm'}
                  </span>{' '}
                  to see your instant size recommendation and custom stitching checkout values.
                </div>
              )}

              <p className="text-[11px] text-[#6B655E] leading-relaxed">
                At checkout, choose <strong className="text-[#1F1D1B]">Custom Stitched Blouse</strong>{' '}
                to enter these exact bust and sleeve numbers (plus any neckline or pad notes) for our
                tailors.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 bg-white border-t border-[#1F1D1B]/10 px-5 sm:px-7 py-3.5 pb-safe flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#6B655E] truncate">
            {activeTab === 'finder'
              ? 'Custom stitching fields appear at checkout'
              : `Complimentary ${unit === 'in' ? '2 in' : '5 cm'} alteration seam on stitched blouses`}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 bg-[#1F1D1B] text-[#FAF9F7] text-xs font-medium hover:bg-[#7A232E] transition-colors cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
