import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CreditCard,
  Download,
  Heart,
  RotateCcw,
  Ruler,
  ShoppingBag,
  Upload,
  VideoOff,
} from 'lucide-react';
import { BLOUSE_SWATCHES, DRAPE_STYLES, HERO_IMAGE, type DrapeStyleId } from '../data/catalog';
import {
  formatINR,
  FREE_SHIPPING_THRESHOLD,
  type Sari,
  type StylistAdvice,
} from '../types';
import { SariImage } from './SariImage';

interface VirtualTryOnStudioProps {
  saris: Sari[];
  initialSariId?: string;
  wishlistedIds: Set<string>;
  onAddToBag: (sari: Sari) => void;
  onBuyNow: (sari: Sari) => void;
  onToggleWishlist: (sari: Sari) => void;
  onViewProvenance: (origin: string, sariName: string) => void;
  onOpenSizeGuide: (sari: Sari) => void;
  onBackToCollection?: () => void;
}

function drawSariDrape(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sari: Sari,
  drapeStyle: DrapeStyleId,
  blouseHex: string,
  opacity: number,
  scale: number,
  offsetX: number,
  offsetY: number
) {
  ctx.save();
  ctx.translate(width / 2 + offsetX, height * 0.56 + offsetY);
  ctx.scale(scale, scale);

  const primary = sari.colorHex;
  const zari = sari.accentHex;
  const blouse = blouseHex || primary;

  // 1. Subtle blouse bodice overlay
  ctx.globalAlpha = Math.min(0.88, opacity * 0.88);
  ctx.fillStyle = blouse;
  ctx.beginPath();
  ctx.moveTo(-width * 0.16, -height * 0.25);
  ctx.quadraticCurveTo(0, -height * 0.18, width * 0.16, -height * 0.25);
  ctx.lineTo(width * 0.14, -height * 0.05);
  ctx.lineTo(-width * 0.14, -height * 0.05);
  ctx.closePath();
  ctx.fill();

  // 2. Lower pleated sari skirt silhouette
  ctx.globalAlpha = opacity;
  const skirtGrad = ctx.createLinearGradient(-width * 0.25, 0, width * 0.25, height * 0.42);
  skirtGrad.addColorStop(0, primary);
  skirtGrad.addColorStop(0.5, primary);
  skirtGrad.addColorStop(1, '#1F1D1B');
  ctx.fillStyle = skirtGrad;

  ctx.beginPath();
  ctx.moveTo(-width * 0.17, -height * 0.04);
  ctx.lineTo(width * 0.17, -height * 0.04);
  ctx.quadraticCurveTo(width * 0.28, height * 0.18, width * 0.3, height * 0.43);
  ctx.lineTo(-width * 0.3, height * 0.43);
  ctx.quadraticCurveTo(-width * 0.28, height * 0.18, -width * 0.17, -height * 0.04);
  ctx.closePath();
  ctx.fill();

  // Vertical pleat crease shading
  ctx.save();
  ctx.clip();
  const pleats = 8;
  for (let i = -pleats; i <= pleats; i++) {
    const px = (i / pleats) * width * 0.15;
    const pleatGrad = ctx.createLinearGradient(px - 8, 0, px + 8, 0);
    pleatGrad.addColorStop(0, 'rgba(0,0,0,0.22)');
    pleatGrad.addColorStop(0.5, 'rgba(255,255,255,0.12)');
    pleatGrad.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = pleatGrad;
    ctx.beginPath();
    ctx.moveTo(px - 6, -height * 0.05);
    ctx.lineTo(px + 6, -height * 0.05);
    ctx.lineTo(px * 1.45 + 10, height * 0.44);
    ctx.lineTo(px * 1.45 - 10, height * 0.44);
    ctx.closePath();
    ctx.fill();
  }

  // Bottom woven zari border
  ctx.fillStyle = zari;
  ctx.fillRect(-width * 0.32, height * 0.36, width * 0.64, height * 0.032);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(-width * 0.32, height * 0.372, width * 0.64, height * 0.006);
  ctx.fillStyle = zari;
  ctx.fillRect(-width * 0.32, height * 0.352, width * 0.64, height * 0.004);
  ctx.restore();

  // 3. Diagonal Pallu according to selected drape style
  ctx.save();
  ctx.globalAlpha = Math.min(0.95, opacity * 1.02);
  ctx.fillStyle = primary;

  if (drapeStyle === 'nivi' || drapeStyle === 'modern') {
    ctx.beginPath();
    ctx.moveTo(-width * 0.18, -height * 0.03);
    ctx.lineTo(width * 0.09, -height * 0.27);
    ctx.lineTo(width * 0.21, -height * 0.21);
    ctx.lineTo(width * 0.04, height * 0.11);
    ctx.lineTo(-width * 0.18, height * 0.03);
    ctx.closePath();
    ctx.fill();

    // Flowing pallu end
    ctx.beginPath();
    ctx.moveTo(width * 0.09, -height * 0.27);
    ctx.lineTo(width * 0.22, -height * 0.21);
    ctx.lineTo(width * 0.28, height * 0.21);
    ctx.lineTo(width * 0.13, height * 0.24);
    ctx.closePath();
    ctx.fill();

    // Zari selvedge borders on pallu
    ctx.strokeStyle = zari;
    ctx.lineWidth = Math.max(4, width * 0.011);
    ctx.beginPath();
    ctx.moveTo(-width * 0.17, -height * 0.03);
    ctx.lineTo(width * 0.095, -height * 0.265);
    ctx.stroke();

    ctx.lineWidth = Math.max(3, width * 0.008);
    ctx.beginPath();
    ctx.moveTo(width * 0.04, height * 0.10);
    ctx.lineTo(width * 0.205, -height * 0.205);
    ctx.stroke();

    // Ornate pallu hem band
    ctx.strokeStyle = zari;
    ctx.lineWidth = Math.max(8, width * 0.02);
    ctx.beginPath();
    ctx.moveTo(width * 0.135, height * 0.21);
    ctx.lineTo(width * 0.275, height * 0.185);
    ctx.stroke();
  } else if (drapeStyle === 'gujarati') {
    // Seedha pallu cascading in front over right shoulder
    ctx.beginPath();
    ctx.moveTo(-width * 0.21, -height * 0.25);
    ctx.lineTo(-width * 0.04, -height * 0.26);
    ctx.lineTo(width * 0.14, height * 0.19);
    ctx.lineTo(-width * 0.2, height * 0.18);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = zari;
    ctx.lineWidth = Math.max(5, width * 0.012);
    ctx.beginPath();
    ctx.moveTo(-width * 0.2, -height * 0.25);
    ctx.lineTo(-width * 0.195, height * 0.18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-width * 0.04, -height * 0.26);
    ctx.lineTo(width * 0.135, height * 0.19);
    ctx.stroke();

    ctx.lineWidth = Math.max(9, width * 0.022);
    ctx.beginPath();
    ctx.moveTo(-width * 0.2, height * 0.16);
    ctx.lineTo(width * 0.14, height * 0.17);
    ctx.stroke();
  } else {
    // Bengali Atpoure draped over both shoulders
    ctx.beginPath();
    ctx.moveTo(-width * 0.2, -height * 0.24);
    ctx.lineTo(width * 0.2, -height * 0.24);
    ctx.lineTo(width * 0.19, height * 0.11);
    ctx.lineTo(-width * 0.19, height * 0.11);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = zari;
    ctx.lineWidth = Math.max(6, width * 0.014);
    ctx.beginPath();
    ctx.moveTo(-width * 0.19, height * 0.09);
    ctx.lineTo(width * 0.19, height * 0.09);
    ctx.stroke();

    ctx.lineWidth = Math.max(4, width * 0.01);
    ctx.beginPath();
    ctx.moveTo(-width * 0.19, -height * 0.23);
    ctx.lineTo(width * 0.19, -height * 0.23);
    ctx.stroke();
  }
  ctx.restore();

  // Optional kamarbandh belt for Modern Belted style
  if (drapeStyle === 'modern') {
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = zari;
    ctx.fillRect(-width * 0.175, -height * 0.052, width * 0.35, height * 0.02);
    ctx.strokeStyle = '#1F1D1B';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-width * 0.175, -height * 0.052, width * 0.35, height * 0.02);
  }

  ctx.restore();
}

export function VirtualTryOnStudio({
  saris,
  initialSariId,
  wishlistedIds,
  onAddToBag,
  onBuyNow,
  onToggleWishlist,
  onViewProvenance,
  onOpenSizeGuide,
  onBackToCollection,
}: VirtualTryOnStudioProps) {
  const [selectedId, setSelectedId] = useState(initialSariId || saris[0]?.id || '');
  const [mode, setMode] = useState<'lookbook' | 'photo' | 'camera'>('lookbook');
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);
  const [drapeStyle, setDrapeStyle] = useState<DrapeStyleId>('nivi');
  const [blouseHex, setBlouseHex] = useState('');
  const [opacity, setOpacity] = useState(0.76);
  const [scale, setScale] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const [customerNote, setCustomerNote] = useState('');
  const [advice, setAdvice] = useState<StylistAdvice | null>(null);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceError, setAdviceError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedSari = saris.find((s) => s.id === selectedId) || saris[0];

  useEffect(() => {
    if (initialSariId) {
      setSelectedId(initialSariId);
    }
  }, [initialSariId]);

  // Cleanup camera on unmount or mode change
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  // Render canvas whenever user photo + drape adjustments update
  useEffect(() => {
    if (mode !== 'photo' || !uploadedPhotoUrl || !canvasRef.current || !selectedSari) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const targetW = 600;
      const targetH = 800;
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.fillStyle = '#F3F1ED';
      ctx.fillRect(0, 0, targetW, targetH);

      // Cover-fit portrait photo
      const imgAspect = img.width / img.height;
      const boxAspect = targetW / targetH;
      let drawW = targetW;
      let drawH = targetH;
      let dx = 0;
      let dy = 0;
      if (imgAspect > boxAspect) {
        drawW = targetH * imgAspect;
        dx = -(drawW - targetW) / 2;
      } else {
        drawH = targetW / imgAspect;
        dy = -(drawH - targetH) / 2;
      }
      ctx.drawImage(img, dx, dy, drawW, drawH);

      drawSariDrape(
        ctx,
        targetW,
        targetH,
        selectedSari,
        drapeStyle,
        blouseHex,
        opacity,
        scale,
        offsetX,
        offsetY
      );
    };
    img.src = uploadedPhotoUrl;
  }, [mode, uploadedPhotoUrl, selectedSari, drapeStyle, blouseHex, opacity, scale, offsetX, offsetY]);

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    stopCamera();
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedPhotoUrl(reader.result);
        setMode('photo');
      }
    };
    reader.readAsDataURL(file);
  };

  const startCamera = async () => {
    setCameraError(null);
    setMode('camera');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 800 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        'Camera access is unavailable in this browser or blocked by permissions. Upload a photo instead to preview the drape.'
      );
      setCameraActive(false);
    }
  };

  const captureSnapshot = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const temp = document.createElement('canvas');
    temp.width = video.videoWidth;
    temp.height = video.videoHeight;
    const tctx = temp.getContext('2d');
    if (!tctx) return;
    tctx.drawImage(video, 0, 0);
    const dataUrl = temp.toDataURL('image/jpeg', 0.92);
    stopCamera();
    setUploadedPhotoUrl(dataUrl);
    setMode('photo');
  };

  const handleDownloadLook = () => {
    const canvas = canvasRef.current;
    if (!canvas || mode !== 'photo') return;
    const link = document.createElement('a');
    link.download = `karuja-saree-emporium-${selectedSari?.id || 'tryon'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleAskStylist = async () => {
    if (!selectedSari) return;
    setAdviceLoading(true);
    setAdviceError(null);
    try {
      const blouseName =
        BLOUSE_SWATCHES.find((b) => b.hex === blouseHex)?.name || 'Matching Tone';
      const drapeLabel =
        DRAPE_STYLES.find((d) => d.id === drapeStyle)?.label || 'Nivi Classic';

      const resp = await fetch('/api/stylist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sariName: selectedSari.name,
          fabric: selectedSari.fabric,
          occasion: selectedSari.occasion,
          drapeStyle: drapeLabel,
          blouseTone: blouseName,
          customerNote: customerNote.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || data.error) {
        throw new Error(data.error || 'Could not load styling advice.');
      }
      setAdvice(data.advice as StylistAdvice);
    } catch (err) {
      setAdviceError(err instanceof Error ? err.message : 'Unable to reach styling service.');
    } finally {
      setAdviceLoading(false);
    }
  };

  if (!selectedSari) return null;

  const inStock = selectedSari.stock > 0;
  const isWishlisted = wishlistedIds.has(selectedSari.id);
  const portraitCropClass = (url: string) =>
    url === HERO_IMAGE
      ? 'w-full h-full object-cover object-[74%_20%]'
      : 'w-full h-full object-cover object-top';

  return (
    <section className="max-w-7xl mx-auto px-4 md:px-6 pt-2 pb-10 md:py-12 lg:py-16">
      {/* Compact mobile top row: Back + Mode Switcher; full editorial header on md+ */}
      <div className="mb-3 md:mb-10 md:border-b md:border-[#1F1D1B]/10 md:pb-8 flex flex-col md:flex-row md:items-end justify-between gap-2.5 md:gap-4">
        <div className="flex items-center justify-between md:block">
          {onBackToCollection && (
            <button
              type="button"
              onClick={onBackToCollection}
              className="inline-flex items-center gap-1.5 min-h-[38px] md:mb-3 text-xs font-medium text-[#6B655E] hover:text-[#1F1D1B] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back</span>
              <span className="hidden md:inline">to Collection</span>
            </button>
          )}
          <span className="md:hidden text-[11px] font-medium tracking-[0.08em] uppercase text-[#6B655E]">
            {selectedSari.fabric}
          </span>
          <div className="hidden md:block">
            <p className="text-xs text-[#6B655E] mb-2">Interactive Studio &amp; Details</p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1F1D1B]">
              Virtual Sari Try-On
            </h1>
            <p className="text-sm text-[#6B655E] mt-1.5 max-w-xl">
              Review every craft detail, upload a photo or open your camera to layer the drape, and
              add directly to your bag.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1 bg-[#F3F1ED] border border-[#1F1D1B]/10">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMode('lookbook');
            }}
            className={`min-h-[38px] md:min-h-[42px] px-2.5 sm:px-3.5 py-1.5 md:py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'lookbook'
                ? 'bg-white text-[#1F1D1B] shadow-xs'
                : 'text-[#6B655E] hover:text-[#1F1D1B]'
            }`}
          >
            Studio
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] md:min-h-[42px] px-2.5 sm:px-3.5 py-1.5 md:py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'photo'
                ? 'bg-white text-[#1F1D1B] shadow-xs'
                : 'text-[#6B655E] hover:text-[#1F1D1B]'
            }`}
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Photo
          </button>
          <button
            type="button"
            onClick={() => void startCamera()}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] md:min-h-[42px] px-2.5 sm:px-3.5 py-1.5 md:py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'camera'
                ? 'bg-white text-[#1F1D1B] shadow-xs'
                : 'text-[#6B655E] hover:text-[#1F1D1B]'
            }`}
          >
            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            Camera
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-start">
        {/* Left: Preview Stage (edge-to-edge and height-bounded on mobile so CTA stays above the fold) */}
        <div className="lg:col-span-6 -mx-4 md:mx-0">
          <div className="relative bg-[#F3F1ED] border-y md:border border-[#1F1D1B]/10 aspect-[4/4.2] max-h-[52dvh] md:max-h-none md:aspect-[3/4] w-full overflow-hidden flex items-center justify-center">
            {mode === 'lookbook' && (
              <>
                <SariImage
                  src={selectedSari.imageUrl}
                  alt={selectedSari.name}
                  colorHex={selectedSari.colorHex}
                  accentHex={selectedSari.accentHex}
                  label={selectedSari.name}
                  className={portraitCropClass(selectedSari.imageUrl)}
                />
                {/* Mobile quick-wishlist button floating on image */}
                <button
                  type="button"
                  onClick={() => onToggleWishlist(selectedSari)}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  className="md:hidden absolute top-3 right-3 w-10 h-10 rounded-full bg-[#FAF9F7]/90 backdrop-blur-xs border border-[#1F1D1B]/10 flex items-center justify-center text-[#1F1D1B] active:scale-95 transition-transform cursor-pointer"
                >
                  <Heart
                    className={`w-[18px] h-[18px] ${isWishlisted ? 'fill-[#7A232E] text-[#7A232E]' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {/* Caption overlay on desktop only (mobile shows crisp title right below the image) */}
                <div className="hidden md:block absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-6 text-white">
                  <p className="text-xs opacity-90 mb-1">
                    {selectedSari.fabric} · {selectedSari.occasion}
                  </p>
                  <p className="font-serif text-2xl">{selectedSari.name}</p>
                </div>
              </>
            )}

            {mode === 'photo' && uploadedPhotoUrl && (
              <canvas
                ref={canvasRef}
                className="w-full h-full object-contain"
                aria-label="Virtual sari drape preview canvas"
              />
            )}

            {mode === 'camera' && (
              <div className="relative w-full h-full flex items-center justify-center bg-[#1F1D1B]">
                {cameraError ? (
                  <div className="text-center p-8 text-[#FAF9F7] max-w-sm">
                    <VideoOff className="w-8 h-8 mx-auto mb-3 opacity-80" />
                    <p className="text-sm leading-relaxed mb-5">{cameraError}</p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-5 py-2.5 text-xs font-medium bg-[#FAF9F7] text-[#1F1D1B] hover:bg-[#EFECE3] cursor-pointer"
                    >
                      Choose Photo Instead
                    </button>
                  </div>
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    {cameraActive && (
                      <div className="absolute inset-x-0 bottom-6 flex justify-center gap-3">
                        <button
                          type="button"
                          onClick={captureSnapshot}
                          className="px-6 py-2.5 text-xs font-medium bg-[#7A232E] text-white hover:bg-[#5E1A23] cursor-pointer"
                        >
                          Capture &amp; Drape Sari
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            stopCamera();
                            setMode('lookbook');
                          }}
                          className="px-4 py-2.5 text-xs font-medium bg-white/90 text-[#1F1D1B] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {mode === 'photo' && (
            <div className="mt-4 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => {
                  setOpacity(0.76);
                  setScale(1);
                  setOffsetX(0);
                  setOffsetY(0);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B655E] hover:text-[#1F1D1B] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Alignment
              </button>
              <button
                type="button"
                onClick={handleDownloadLook}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1F1D1B] text-white hover:bg-[#7A232E] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download Look
              </button>
            </div>
          )}
        </div>

        {/* Right: Full Sari Details + Picker + Drape Controls + Styling Advice */}
        <div className="lg:col-span-6 space-y-6 lg:space-y-8">
          {/* Complete Sari Details (seamless open layout on mobile, framed card on md+) */}
          <div className="md:bg-white md:border md:border-[#1F1D1B]/10 md:p-7">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] md:text-xs text-[#6B655E] mb-1.5 md:mb-2">
              <span>{selectedSari.style}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedSari.fabric}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedSari.occasion}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{selectedSari.sku}</span>
            </div>

            <div className="flex items-start justify-between gap-3 mb-1">
              <h2 className="font-serif text-[26px] leading-[1.15] sm:text-4xl font-semibold text-[#1F1D1B]">
                {selectedSari.name}
              </h2>
              <span className="md:hidden font-mono text-lg font-medium text-[#1F1D1B] tabular-nums shrink-0 pt-0.5">
                {formatINR(selectedSari.price)}
              </span>
            </div>
            <p className="text-xs md:text-sm text-[#6B655E] mb-3.5 md:mb-4">
              {selectedSari.subtitle}
            </p>

            {/* Mobile compact stock + CTA right above the fold */}
            <div className="md:hidden space-y-2 pb-4 mb-4 border-b border-[#1F1D1B]/10">
              <div className="flex items-center justify-between text-[11px]">
                <span className={inStock ? 'text-[#3F3A35]' : 'text-[#7A232E] font-medium'}>
                  {inStock ? `${selectedSari.stock} ready to ship` : 'Currently sold out'}
                </span>
                <span className="text-[#6B655E]">
                  {selectedSari.price >= FREE_SHIPPING_THRESHOLD
                    ? 'Free insured shipping'
                    : 'Insured delivery'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!inStock}
                  onClick={() => onBuyNow(selectedSari)}
                  className="min-h-[44px] py-2.5 px-3 bg-[#7A232E] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#5E1A23] disabled:bg-[#B8B1A8] active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
                >
                  <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                  {inStock ? 'Buy Now' : 'Sold Out'}
                </button>
                <button
                  type="button"
                  disabled={!inStock}
                  onClick={() => onAddToBag(selectedSari)}
                  className="min-h-[44px] py-2.5 px-3 bg-[#1F1D1B] text-[#FAF9F7] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#7A232E] disabled:bg-[#B8B1A8] active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                  {inStock ? 'Add to Bag' : 'Unavailable'}
                </button>
              </div>
            </div>

            <div className="hidden md:flex items-baseline justify-between border-y border-[#1F1D1B]/10 py-3.5 mb-5">
              <span className="font-mono text-xl font-medium text-[#1F1D1B] tabular-nums">
                {formatINR(selectedSari.price)}
              </span>
              <span
                className={`text-xs tabular-nums ${
                  inStock ? 'text-[#3F3A35]' : 'text-[#7A232E] font-medium'
                }`}
              >
                {inStock ? `${selectedSari.stock} ready to ship` : 'Currently sold out'}
              </span>
            </div>

            <p className="text-sm text-[#3F3A35] leading-relaxed mb-5">
              {selectedSari.description}
            </p>

            <dl className="grid grid-cols-2 gap-x-5 gap-y-4 text-xs border-t border-[#1F1D1B]/10 pt-5 mb-6">
              <div>
                <dt className="text-[#6B655E] mb-0.5">Colorway</dt>
                <dd className="text-[#1F1D1B] font-medium flex items-center gap-2">
                  <span
                    className="inline-block w-3 h-3 border border-[#1F1D1B]/20 shrink-0"
                    style={{ backgroundColor: selectedSari.colorHex }}
                    aria-hidden="true"
                  />
                  {selectedSari.colorName}
                </dd>
              </div>
              <div>
                <dt className="text-[#6B655E] mb-0.5">Weaving Origin</dt>
                <dd>
                  <button
                    type="button"
                    onClick={() => onViewProvenance(selectedSari.weaversOrigin, selectedSari.name)}
                    className="text-[#7A232E] font-medium underline underline-offset-4 decoration-[#7A232E]/45 hover:decoration-[#7A232E] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A232E]"
                  >
                    {selectedSari.weaversOrigin}
                  </button>
                </dd>
              </div>
              <div>
                <dt className="text-[#6B655E] mb-0.5">Drape Length</dt>
                <dd className="text-[#1F1D1B] font-medium">{selectedSari.drapeLength}</dd>
              </div>
              <div>
                <dt className="text-[#6B655E] mb-0.5">Blouse Piece</dt>
                <dd className="space-y-1">
                  <span className="block text-[#1F1D1B] font-medium">
                    {selectedSari.blouseIncluded ? 'Included (unstitched)' : 'Sari drape only'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenSizeGuide(selectedSari)}
                    className="inline-flex items-center gap-1 text-[#7A232E] font-medium underline underline-offset-4 decoration-[#7A232E]/45 hover:decoration-[#7A232E] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A232E]"
                  >
                    <Ruler className="w-3 h-3 shrink-0" aria-hidden="true" />
                    Size &amp; blouse guide
                  </button>
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#6B655E] mb-0.5">Garment Care</dt>
                <dd className="text-[#1F1D1B] font-medium">{selectedSari.care}</dd>
              </div>
            </dl>

            <div className="hidden md:block space-y-2.5">
              <button
                type="button"
                disabled={!inStock}
                onClick={() => onBuyNow(selectedSari)}
                className="w-full min-h-[48px] py-3 px-5 bg-[#7A232E] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#5E1A23] disabled:bg-[#B8B1A8] disabled:cursor-not-allowed active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
              >
                <CreditCard className="w-4 h-4" aria-hidden="true" />
                {inStock ? `Buy Now · ${formatINR(selectedSari.price)}` : 'Sold Out'}
              </button>
              <div className="flex items-stretch gap-2.5">
                <button
                  type="button"
                  disabled={!inStock}
                  onClick={() => onAddToBag(selectedSari)}
                  className="flex-1 min-h-[46px] py-2.5 px-5 bg-[#1F1D1B] text-[#FAF9F7] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#7A232E] disabled:bg-[#B8B1A8] disabled:cursor-not-allowed active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  {inStock ? 'Add to Bag' : 'Unavailable'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleWishlist(selectedSari)}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={`min-h-[46px] px-4 inline-flex items-center justify-center gap-2 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isWishlisted
                      ? 'border-[#7A232E] text-[#7A232E] bg-[#7A232E]/5'
                      : 'border-[#1F1D1B]/20 text-[#1F1D1B] bg-[#FAF9F7] hover:border-[#1F1D1B]'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${isWishlisted ? 'fill-[#7A232E]' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">{isWishlisted ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>
            <p className="hidden md:block text-[11px] text-[#6B655E] mt-3">
              Insured delivery across India · Complimentary shipping above{' '}
              {formatINR(FREE_SHIPPING_THRESHOLD)}
            </p>
          </div>

          {/* Sari Selector */}
          <div className="border-t border-[#1F1D1B]/10 pt-6">
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="font-serif text-2xl font-semibold text-[#1F1D1B]">
                1. Switch Sari
              </h2>
              <span className="font-mono text-sm text-[#6B655E] tabular-nums">
                {saris.length} styles
              </span>
            </div>
            <div className="flex -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-6 gap-2.5 overflow-x-auto no-scrollbar snap-x pb-1">
              {saris.map((sari) => {
                const active = sari.id === selectedSari.id;
                return (
                  <button
                    key={sari.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(sari.id);
                      setAdvice(null);
                    }}
                    title={sari.name}
                    className={`w-[72px] sm:w-auto shrink-0 snap-start group text-left cursor-pointer border p-1 transition-colors ${
                      active
                        ? 'border-[#7A232E] bg-white'
                        : 'border-[#1F1D1B]/10 hover:border-[#1F1D1B]/40'
                    }`}
                  >
                    <div className="aspect-[3/4] overflow-hidden bg-[#F3F1ED]">
                      <SariImage
                        src={sari.imageUrl}
                        alt={sari.name}
                        colorHex={sari.colorHex}
                        accentHex={sari.accentHex}
                        className={portraitCropClass(sari.imageUrl)}
                      />
                    </div>
                    <p className="text-[11px] text-[#1F1D1B] truncate mt-1.5 px-0.5">
                      {sari.colorName.split(' ')[0]}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Drape Style */}
          <div className="border-t border-[#1F1D1B]/10 pt-6">
            <h2 className="font-serif text-2xl font-semibold text-[#1F1D1B] mb-3">
              2. Drape Style
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {DRAPE_STYLES.map((style) => {
                const active = drapeStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => {
                      setDrapeStyle(style.id);
                      setAdvice(null);
                    }}
                    className={`p-3.5 text-left border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#7A232E] bg-[#7A232E]/5'
                        : 'border-[#1F1D1B]/10 bg-white hover:border-[#1F1D1B]/30'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#1F1D1B]">{style.label}</p>
                    <p className="text-[11px] text-[#6B655E] mt-0.5">{style.note}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Blouse Shade */}
          <div className="border-t border-[#1F1D1B]/10 pt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h2 className="font-serif text-2xl font-semibold text-[#1F1D1B]">
                3. Blouse Pairing
              </h2>
              <button
                type="button"
                onClick={() => onOpenSizeGuide(selectedSari)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A232E] underline underline-offset-4 decoration-[#7A232E]/45 hover:decoration-[#7A232E] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A232E]"
              >
                <Ruler className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Size &amp; Fitting Guide
              </button>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {BLOUSE_SWATCHES.map((swatch) => {
                const active = blouseHex === swatch.hex;
                return (
                  <button
                    key={swatch.name}
                    type="button"
                    onClick={() => setBlouseHex(swatch.hex)}
                    className={`inline-flex items-center gap-2 px-3 py-2 text-xs border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#7A232E] text-[#1F1D1B] bg-white font-medium'
                        : 'border-[#1F1D1B]/15 text-[#6B655E] hover:border-[#1F1D1B]/40'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 border border-[#1F1D1B]/20 shrink-0"
                      style={{ backgroundColor: swatch.hex || selectedSari.colorHex }}
                      aria-hidden="true"
                    />
                    <span className="whitespace-nowrap">{swatch.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fine Alignment Sliders (when photo is uploaded) */}
          {mode === 'photo' && (
            <div className="border-t border-[#1F1D1B]/10 pt-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#1F1D1B]">
                Fit &amp; Transparency
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <label className="block">
                  <span className="flex justify-between text-[#6B655E] mb-1">
                    <span>Fabric Opacity</span>
                    <span className="font-mono tabular-nums">{Math.round(opacity * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min="0.35"
                    max="0.96"
                    step="0.02"
                    value={opacity}
                    onChange={(e) => setOpacity(Number(e.target.value))}
                    className="w-full accent-[#7A232E]"
                  />
                </label>

                <label className="block">
                  <span className="flex justify-between text-[#6B655E] mb-1">
                    <span>Scale</span>
                    <span className="font-mono tabular-nums">{scale.toFixed(2)}×</span>
                  </span>
                  <input
                    type="range"
                    min="0.6"
                    max="1.5"
                    step="0.02"
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="w-full accent-[#7A232E]"
                  />
                </label>

                <label className="block">
                  <span className="flex justify-between text-[#6B655E] mb-1">
                    <span>Horizontal Position</span>
                    <span className="font-mono tabular-nums">{offsetX}px</span>
                  </span>
                  <input
                    type="range"
                    min="-140"
                    max="140"
                    step="2"
                    value={offsetX}
                    onChange={(e) => setOffsetX(Number(e.target.value))}
                    className="w-full accent-[#7A232E]"
                  />
                </label>

                <label className="block">
                  <span className="flex justify-between text-[#6B655E] mb-1">
                    <span>Vertical Position</span>
                    <span className="font-mono tabular-nums">{offsetY}px</span>
                  </span>
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    step="2"
                    value={offsetY}
                    onChange={(e) => setOffsetY(Number(e.target.value))}
                    className="w-full accent-[#7A232E]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Secondary quick-buy & add below drape controls */}
          <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!inStock}
              onClick={() => onBuyNow(selectedSari)}
              className="w-full min-h-[46px] py-3 px-5 bg-[#7A232E] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#5E1A23] disabled:bg-[#B8B1A8] disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <CreditCard className="w-4 h-4" aria-hidden="true" />
              {inStock ? `Buy Now · ${formatINR(selectedSari.price)}` : 'Sold Out'}
            </button>
            <button
              type="button"
              disabled={!inStock}
              onClick={() => onAddToBag(selectedSari)}
              className="w-full min-h-[46px] py-3 px-5 bg-[#1F1D1B] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#7A232E] disabled:bg-[#B8B1A8] disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              {inStock ? 'Add to Bag' : 'Unavailable'}
            </button>
          </div>

          {/* Styling Consultation (server-side gemini-helium) */}
          <div className="border-t border-[#1F1D1B]/10 pt-6 bg-white p-6 border">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#1F1D1B]">
                  Stylist Pairing Notes
                </h3>
                <p className="text-xs text-[#6B655E]">
                  Get custom blouse, jewelry, hair, and drape guidance for this sari.
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 mb-3">
              <input
                type="text"
                maxLength={200}
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Optional note (e.g., evening outdoor reception, silver jewelry)"
                className="flex-1 px-3.5 py-2 text-xs bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
              />
              <button
                type="button"
                disabled={adviceLoading}
                onClick={() => void handleAskStylist()}
                className="inline-flex items-center justify-center px-4 py-2 text-xs font-medium bg-[#1F1D1B] text-white hover:bg-[#7A232E] disabled:bg-[#B8B1A8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {adviceLoading ? 'Styling…' : 'Get Advice'}
              </button>
            </div>

            {adviceError && (
              <p className="text-xs text-[#7A232E] mt-2">{adviceError}</p>
            )}

            {advice && (
              <dl className="mt-4 pt-4 border-t border-[#1F1D1B]/10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="font-semibold text-[#1F1D1B] mb-0.5">Blouse Tailoring</dt>
                  <dd className="text-[#3F3A35] leading-relaxed">{advice.blousePairing}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#1F1D1B] mb-0.5">Jewelry</dt>
                  <dd className="text-[#3F3A35] leading-relaxed">{advice.jewelry}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#1F1D1B] mb-0.5">Drape Technique</dt>
                  <dd className="text-[#3F3A35] leading-relaxed">{advice.drapeTip}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#1F1D1B] mb-0.5">Hair &amp; Finish</dt>
                  <dd className="text-[#3F3A35] leading-relaxed">{advice.hairAndMakeup}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="font-semibold text-[#1F1D1B] mb-0.5">Footwear</dt>
                  <dd className="text-[#3F3A35] leading-relaxed">{advice.footwear}</dd>
                </div>
              </dl>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
