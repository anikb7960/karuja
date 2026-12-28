import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  Check,
  Edit3,
  Loader2,
  LogOut,
  Plus,
  Printer,
  Trash2,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { BrandLogo, BRAND_NAME } from './BrandMark';
import { LoginPage } from './LoginPage';
import { useAuth } from '../context/AuthContext';
import { STUDIO_IMAGE_PRESETS } from '../data/catalog';
import { getReadableErrorMessage } from '../lib/firebase';
import {
  ADMIN_EMAIL,
  formatBlouseSummary,
  formatINR,
  formatOrderDate,
  SARI_FABRICS,
  SARI_OCCASIONS,
  type Order,
  type OrderStatus,
  type Sari,
  type SariFabric,
  type SariOccasion,
  type SariStyle,
} from '../types';
import { SariImage } from './SariImage';

interface AdminDashboardProps {
  saris: Sari[];
  orders: Order[];
  hasCloudSaris: boolean;
  ordersLoading: boolean;
  onPublishStarterCatalog: () => Promise<void>;
  onSaveSari: (
    sari: Omit<Sari, 'createdAt' | 'updatedAt' | 'createdBy' | 'isStarterLocal'>,
    isEdit: boolean
  ) => Promise<void>;
  onDeleteSari: (sariId: string) => Promise<void>;
  onMarkLabelPrinted: (orderId: string) => Promise<void>;
  onUpdateOrderFulfillment: (
    orderId: string,
    payload: { status: OrderStatus; courierName: string; trackingNumber: string }
  ) => Promise<void>;
  activeTab?: 'orders' | 'catalog';
  onTabChange?: (tab: 'orders' | 'catalog') => void;
  openAddSariRequest?: boolean;
  onClearAddSariRequest?: () => void;
  onCustomerAuthenticated?: () => void;
}

const EMPTY_SARI_FORM = {
  id: '',
  sku: '',
  name: '',
  subtitle: '',
  style: 'Traditional' as SariStyle,
  fabric: 'Banarasi Silk' as SariFabric,
  occasion: 'Festive' as SariOccasion,
  price: 24000,
  stock: 8,
  colorName: 'Deep Garnet',
  colorHex: '#7A232E',
  accentHex: '#C79F56',
  imageUrl: '',
  description: '',
  weaversOrigin: 'Varanasi, Uttar Pradesh',
  blouseIncluded: true,
  drapeLength: '5.5m sari + 0.9m blouse',
  care: 'Dry clean only. Store folded in muslin.',
  active: true,
};

function BarcodeSvg({ value }: { value: string }) {
  const bars: number[] = [];
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    bars.push((code % 3) + 1, ((code >> 2) % 2) + 1, ((code >> 4) % 3) + 1);
  }
  let x = 0;
  return (
    <svg
      width="220"
      height="48"
      viewBox={`0 0 ${bars.reduce((a, b) => a + b + 2, 0)} 48`}
      aria-label={`Shipping barcode ${value}`}
      className="max-w-full"
    >
      {bars.map((w, idx) => {
        const currentX = x;
        x += w + 2;
        return idx % 2 === 0 ? (
          <rect key={idx} x={currentX} y={0} width={w + 1} height={48} fill="#1F1D1B" />
        ) : null;
      })}
    </svg>
  );
}

const ACCEPTED_UPLOAD_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_CLIENT_FILE_BYTES = 10 * 1024 * 1024; // 10 MB before compression

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Could not read the selected image file.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('The selected file is not a valid image.'));
      img.onload = () => {
        const maxW = 1000;
        const maxH = 1333;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        const ratio = Math.min(1, maxW / width, maxH / height);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Unable to process image in this browser.'));
          return;
        }
        // White backdrop so transparent PNGs stay clean when saved as JPEG
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const outputMime = file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
        resolve(canvas.toDataURL(outputMime, 0.85));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function AdminDashboard({
  saris,
  orders,
  hasCloudSaris,
  ordersLoading,
  onPublishStarterCatalog,
  onSaveSari,
  onDeleteSari,
  onMarkLabelPrinted,
  onUpdateOrderFulfillment,
  activeTab,
  onTabChange,
  openAddSariRequest = false,
  onClearAddSariRequest,
  onCustomerAuthenticated,
}: AdminDashboardProps) {
  const {
    user,
    isAdmin,
    signInWithGoogle,
    logOut,
    adminSession,
    adminAuthReady,
    adminLogOut,
  } = useAuth();
  const [internalTab, setInternalTab] = useState<'orders' | 'catalog'>('orders');
  const tab = activeTab ?? internalTab;
  const setTab = (next: 'orders' | 'catalog') => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Listing form state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState(EMPTY_SARI_FORM);
  const [savingSari, setSavingSari] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Print label modal state
  const [labelOrder, setLabelOrder] = useState<Order | null>(null);

  // Dispatch modal state
  const [dispatchOrder, setDispatchOrder] = useState<Order | null>(null);
  const [dispatchStatus, setDispatchStatus] = useState<OrderStatus>('Dispatched');
  const [courierName, setCourierName] = useState('BlueDart Express');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [dispatching, setDispatching] = useState(false);

  // Open new sari form when triggered from the mobile admin bottom bar
  useEffect(() => {
    if (openAddSariRequest && adminSession) {
      setEditingId(null);
      setFormState({
        ...EMPTY_SARI_FORM,
        sku: `KL-NEW-${String(saris.length + 1).padStart(2, '0')}`,
      });
      setErrorMessage(null);
      setUploadError(null);
      setFormOpen(true);
      onClearAddSariRequest?.();
    }
  }, [openAddSariRequest, adminSession, saris.length, onClearAddSariRequest]);

  if (!adminAuthReady) {
    return (
      <section className="max-w-md mx-auto px-4 md:px-6 py-24 text-center">
        <p className="text-sm text-[#6B655E]">Checking administrator session…</p>
      </section>
    );
  }

  if (!adminSession) {
    return (
      <LoginPage
        initialRole="admin"
        onCustomerAuthenticated={() => onCustomerAuthenticated?.()}
        onAdminAuthenticated={() => {
          // Admin session state updates in AuthContext and renders the console automatically.
        }}
      />
    );
  }

  const awaitingDispatch = orders.filter(
    (o) => o.status === 'Confirmed' || o.status === 'Packed'
  ).length;
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);

  const openNewSariForm = () => {
    setEditingId(null);
    setFormState({
      ...EMPTY_SARI_FORM,
      sku: `KL-NEW-${String(saris.length + 1).padStart(2, '0')}`,
    });
    setErrorMessage(null);
    setUploadError(null);
    setFormOpen(true);
  };

  const openEditSariForm = (sari: Sari) => {
    setEditingId(sari.id);
    setFormState({
      id: sari.id,
      sku: sari.sku,
      name: sari.name,
      subtitle: sari.subtitle,
      style: sari.style,
      fabric: sari.fabric,
      occasion: sari.occasion,
      price: sari.price,
      stock: sari.stock,
      colorName: sari.colorName,
      colorHex: sari.colorHex,
      accentHex: sari.accentHex,
      imageUrl: sari.imageUrl,
      description: sari.description,
      weaversOrigin: sari.weaversOrigin,
      blouseIncluded: sari.blouseIncluded,
      drapeLength: sari.drapeLength,
      care: sari.care,
      active: sari.active,
    });
    setErrorMessage(null);
    setUploadError(null);
    setFormOpen(true);
  };

  const handlePhotoFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    if (!ACCEPTED_UPLOAD_TYPES.has(file.type)) {
      setUploadError('Please upload a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_CLIENT_FILE_BYTES) {
      setUploadError('Image is too large. Please pick a photo under 10 MB.');
      return;
    }
    setUploadingImage(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const resp = await fetch('/api/admin/upload-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminSession.token}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const payload = (await resp.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!resp.ok || !payload.url) {
        throw new Error(payload.error || 'Could not upload photo. Please try again.');
      }
      setFormState((prev) => ({ ...prev, imageUrl: payload.url || '' }));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingImage(false);
      if (photoInputRef.current) {
        photoInputRef.current.value = '';
      }
    }
  };

  const handlePhotoDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingImage(false);
    const file = e.dataTransfer.files?.[0];
    void handlePhotoFile(file);
  };

  const handleSariSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!isAdmin) {
      setErrorMessage(
        `Please link the store database (${ADMIN_EMAIL}) using the notice above before publishing or editing sari listings.`
      );
      return;
    }

    if (formState.name.trim().length < 2) {
      setErrorMessage('Sari name must be at least 2 characters.');
      return;
    }
    if (formState.description.trim().length < 10) {
      setErrorMessage('Description must be at least 10 characters.');
      return;
    }

    const generatedId =
      editingId ||
      formState.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48) +
        '-' +
        String(Date.now()).slice(-4);

    setSavingSari(true);
    try {
      await onSaveSari(
        {
          ...formState,
          id: generatedId,
          sku: formState.sku.trim(),
          name: formState.name.trim(),
          subtitle: formState.subtitle.trim(),
          price: Number(formState.price),
          stock: Math.max(0, Math.round(Number(formState.stock))),
          colorName: formState.colorName.trim(),
          description: formState.description.trim(),
          weaversOrigin: formState.weaversOrigin.trim(),
          drapeLength: formState.drapeLength.trim(),
          care: formState.care.trim(),
        },
        Boolean(editingId)
      );
      setFormOpen(false);
      setEditingId(null);
      setStatusMessage(editingId ? 'Sari listing updated.' : 'New sari published to storefront.');
    } catch (err) {
      setErrorMessage(getReadableErrorMessage(err));
    } finally {
      setSavingSari(false);
    }
  };

  const handleOpenLabel = async (order: Order) => {
    setLabelOrder(order);
    if (!order.labelPrinted && isAdmin) {
      try {
        await onMarkLabelPrinted(order.id);
      } catch (err) {
        setErrorMessage(getReadableErrorMessage(err));
      }
    }
  };

  const handleTriggerPrint = () => {
    window.print();
  };

  const handleOpenDispatch = (order: Order) => {
    setDispatchOrder(order);
    setDispatchStatus(order.status === 'Confirmed' ? 'Dispatched' : order.status);
    setCourierName(order.courierName || 'BlueDart Express');
    setTrackingNumber(
      order.trackingNumber || `BD${order.orderNumber.replace(/[^0-9]/g, '')}IN`
    );
  };

  const handleDispatchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!dispatchOrder) return;
    if (!isAdmin) {
      setErrorMessage(
        `Please link the store database (${ADMIN_EMAIL}) using the notice above before updating order fulfillment.`
      );
      return;
    }
    setDispatching(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await onUpdateOrderFulfillment(dispatchOrder.id, {
        status: dispatchStatus,
        courierName: courierName.trim(),
        trackingNumber: trackingNumber.trim(),
      });
      setStatusMessage(`Order ${dispatchOrder.orderNumber} updated to ${dispatchStatus}.`);
      setDispatchOrder(null);
    } catch (err) {
      setErrorMessage(getReadableErrorMessage(err));
    } finally {
      setDispatching(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await onPublishStarterCatalog();
      setStatusMessage('Published 6 starter saris and sample reviews to Firestore.');
    } catch (err) {
      setErrorMessage(getReadableErrorMessage(err));
    } finally {
      setSeeding(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-6 py-12 lg:py-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#1F1D1B]/10 pb-8 mb-6">
        <div>
          <p className="text-xs text-[#6B655E] mb-1.5">Admin Pane</p>
          <h1 className="font-serif text-4xl font-semibold text-[#1F1D1B]">
            Catalog &amp; Fulfillment
          </h1>
          <p className="text-xs text-[#6B655E] mt-1">
            Admin: <span className="font-medium text-[#1F1D1B]">{adminSession.username}</span>
            {isAdmin ? ` · Database synced (${user?.email})` : ' · Local session active'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {!hasCloudSaris && isAdmin && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeed()}
              className="min-h-[40px] px-4 py-2 text-xs font-medium border border-[#7A232E] text-[#7A232E] hover:bg-[#7A232E]/5 cursor-pointer"
            >
              {seeding ? 'Publishing…' : 'Publish Starter Catalog'}
            </button>
          )}
          <button
            type="button"
            onClick={openNewSariForm}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-5 py-2 text-xs font-medium bg-[#7A232E] text-white hover:bg-[#5E1A23] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add Sari Listing
          </button>
          <button
            type="button"
            onClick={() => void adminLogOut()}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-medium border border-[#1F1D1B]/20 text-[#1F1D1B] hover:bg-[#F3F1ED] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Database Sync Notice when browser is not connected to verified store owner */}
      {!isAdmin && (
        <div className="mb-8 p-4 bg-[#F3F1ED] border border-[#1F1D1B]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#3F3A35] leading-relaxed">
            {user
              ? `Storefront session is currently ${user.email}. To sync live cloud orders and publish catalog edits, switch the database link to ${ADMIN_EMAIL}.`
              : `Connect the verified store owner account (${ADMIN_EMAIL}) to sync live Firestore orders, update dispatch tracking, and publish catalog changes.`}
          </p>
          <button
            type="button"
            onClick={() => {
              if (user) {
                void logOut();
              } else {
                void signInWithGoogle();
              }
            }}
            className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#1F1D1B] text-white hover:bg-[#7A232E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user ? 'Disconnect Customer Session' : 'Link Store Database'}
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#1F1D1B]/10 border border-[#1F1D1B]/10 mb-10">
        <div className="bg-white p-6">
          <p className="text-xs text-[#6B655E] mb-1">Active Listings</p>
          <p className="font-mono text-2xl font-medium text-[#1F1D1B] tabular-nums">
            {saris.length}
          </p>
        </div>
        <div className="bg-white p-6">
          <p className="text-xs text-[#6B655E] mb-1">Total Orders</p>
          <p className="font-mono text-2xl font-medium text-[#1F1D1B] tabular-nums">
            {orders.length}
          </p>
        </div>
        <div className="bg-white p-6">
          <p className="text-xs text-[#6B655E] mb-1">Awaiting Dispatch</p>
          <p className="font-mono text-2xl font-medium text-[#7A232E] tabular-nums">
            {awaitingDispatch}
          </p>
        </div>
        <div className="bg-white p-6">
          <p className="text-xs text-[#6B655E] mb-1">Gross Revenue</p>
          <p className="font-mono text-2xl font-medium text-[#1F1D1B] tabular-nums">
            {formatINR(totalRevenue)}
          </p>
        </div>
      </div>

      {statusMessage && (
        <div className="mb-6 flex items-center gap-2 text-xs text-[#105B3D] bg-[#105B3D]/10 px-4 py-3 border border-[#105B3D]/20">
          <Check className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="mb-6 text-xs text-[#7A232E] bg-[#7A232E]/10 px-4 py-3 border border-[#7A232E]/20">
          {errorMessage}
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-[#F3F1ED] border border-[#1F1D1B]/10 w-full sm:w-fit mb-6 md:mb-8">
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'orders'
              ? 'bg-white text-[#1F1D1B] shadow-xs'
              : 'text-[#6B655E] hover:text-[#1F1D1B]'
          }`}
        >
          Orders &amp; Dispatch ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('catalog')}
          className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'catalog'
              ? 'bg-white text-[#1F1D1B] shadow-xs'
              : 'text-[#6B655E] hover:text-[#1F1D1B]'
          }`}
        >
          Sari Listings ({saris.length})
        </button>
      </div>

      {/* Tab 1: Orders & Dispatch (Mobile Cards + Desktop Table) */}
      {tab === 'orders' && (
        <div className="bg-transparent md:bg-white md:border md:border-[#1F1D1B]/10">
          {ordersLoading ? (
            <p className="p-8 text-sm text-[#6B655E] bg-white border border-[#1F1D1B]/10 md:border-0">
              Loading customer orders…
            </p>
          ) : orders.length === 0 ? (
            <div className="p-10 md:p-12 text-center bg-white border border-[#1F1D1B]/10 md:border-0">
              <p className="font-serif text-2xl text-[#1F1D1B] mb-2">No orders placed yet</p>
              <p className="text-sm text-[#6B655E]">
                Customer purchases will appear here with buyer address, printable shipping labels,
                and courier dispatch controls.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Order Cards (< md) */}
              <div className="md:hidden space-y-4">
                {orders.map((order) => (
                  <article
                    key={`m-${order.id}`}
                    className="bg-white border border-[#1F1D1B]/10 p-4 space-y-3.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#1F1D1B]/10">
                      <div>
                        <p className="font-mono font-medium text-[#1F1D1B]">{order.orderNumber}</p>
                        <p className="text-[#6B655E] mt-0.5">{formatOrderDate(order.createdAt)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-sm font-semibold text-[#1F1D1B] tabular-nums">
                          {formatINR(order.total)}
                        </p>
                        <p className="text-[#6B655E]">
                          {order.status} · {order.labelPrinted ? 'Printed' : 'Label pending'}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <p className="font-semibold text-[#1F1D1B]">{order.buyerName}</p>
                      <a
                        href={`tel:${order.phone}`}
                        className="font-mono text-[#7A232E] underline underline-offset-2 inline-block"
                      >
                        {order.phone}
                      </a>
                      <p className="text-[#6B655E] leading-snug">
                        {order.shippingAddress}, {order.city} {order.postalCode}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#1F1D1B]/10 space-y-1">
                      {order.items.map((item) => (
                        <p key={item.sariId} className="text-[#1F1D1B]">
                          {item.quantity}× {item.name}
                        </p>
                      ))}
                      <p className="text-[#6B655E]">
                        {order.paymentMethod} · {order.paymentStatus}
                        {order.trackingNumber ? ` · AWB ${order.trackingNumber}` : ''}
                      </p>
                      {order.blouseStitching && (
                        <p className="text-[#7A232E] leading-snug pt-0.5">
                          Blouse: {formatBlouseSummary(order.blouseStitching)}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => void handleOpenLabel(order)}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 border border-[#1F1D1B]/20 text-[#1F1D1B] font-medium hover:bg-[#F3F1ED] cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                        Print Label
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenDispatch(order)}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 bg-[#1F1D1B] text-white font-medium hover:bg-[#7A232E] cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                        Dispatch
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {/* Desktop Orders Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[900px]">
                  <thead className="border-b border-[#1F1D1B]/10 bg-[#F3F1ED] text-[#6B655E]">
                    <tr>
                      <th className="py-3.5 px-4 font-medium">Order</th>
                      <th className="py-3.5 px-4 font-medium">Buyer &amp; Shipping</th>
                      <th className="py-3.5 px-4 font-medium">Items</th>
                      <th className="py-3.5 px-4 font-medium text-right">Total</th>
                      <th className="py-3.5 px-4 font-medium">Status</th>
                      <th className="py-3.5 px-4 font-medium">Label</th>
                      <th className="py-3.5 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1F1D1B]/10">
                    {orders.map((order) => (
                      <tr key={order.id} className="align-top hover:bg-[#FAF9F7]">
                        <td className="py-4 px-4">
                          <p className="font-mono font-medium text-[#1F1D1B]">{order.orderNumber}</p>
                          <p className="text-[#6B655E] mt-0.5">{formatOrderDate(order.createdAt)}</p>
                        </td>
                        <td className="py-4 px-4 max-w-[240px]">
                          <p className="font-medium text-[#1F1D1B]">{order.buyerName}</p>
                          <p className="text-[#6B655E] mt-0.5">{order.phone}</p>
                          <p className="text-[#6B655E] mt-0.5 leading-snug">
                            {order.shippingAddress}, {order.city} {order.postalCode}
                          </p>
                        </td>
                        <td className="py-4 px-4">
                          {order.items.map((item) => (
                            <p key={item.sariId} className="text-[#1F1D1B] whitespace-nowrap">
                              {item.quantity}× {item.name}
                            </p>
                          ))}
                          <p className="text-[#6B655E] mt-0.5">
                            {order.paymentMethod} · {order.paymentStatus}
                          </p>
                          {order.blouseStitching && (
                            <p className="text-[#7A232E] mt-1 max-w-[260px] leading-snug">
                              Blouse: {formatBlouseSummary(order.blouseStitching)}
                            </p>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right font-mono font-medium text-[#1F1D1B] tabular-nums">
                          {formatINR(order.total)}
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-medium text-[#1F1D1B]">{order.status}</p>
                          {order.trackingNumber && (
                            <p className="font-mono text-[11px] text-[#6B655E] mt-0.5">
                              {order.trackingNumber}
                            </p>
                          )}
                        </td>
                        <td className="py-4 px-4 text-[#6B655E]">
                          {order.labelPrinted ? 'Printed' : 'Pending'}
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleOpenLabel(order)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#1F1D1B]/20 text-[#1F1D1B] hover:bg-[#F3F1ED] whitespace-nowrap cursor-pointer"
                            >
                              <Printer className="w-3 h-3" aria-hidden="true" />
                              Print Label
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenDispatch(order)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1F1D1B] text-white hover:bg-[#7A232E] whitespace-nowrap cursor-pointer"
                            >
                              <Truck className="w-3 h-3" aria-hidden="true" />
                              Dispatch
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Tab 2: Sari Listings Grid */}
      {tab === 'catalog' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {saris.map((sari) => (
            <article key={sari.id} className="bg-white border border-[#1F1D1B]/10 flex flex-col">
              <div className="aspect-[4/3] bg-[#F3F1ED] overflow-hidden">
                <SariImage
                  src={sari.imageUrl}
                  alt={sari.name}
                  colorHex={sari.colorHex}
                  accentHex={sari.accentHex}
                  label={sari.name}
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B655E] mb-1">
                    <span className="font-mono">{sari.sku}</span>
                    <span>{sari.active ? 'Visible' : 'Hidden'}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#1F1D1B]">{sari.name}</h3>
                  <p className="text-xs text-[#6B655E] mt-0.5">
                    {sari.style} · {sari.fabric} · {sari.occasion}
                  </p>
                  <div className="flex items-center justify-between mt-3 text-xs">
                    <span className="font-mono font-medium text-[#1F1D1B] tabular-nums">
                      {formatINR(sari.price)}
                    </span>
                    <span className="text-[#6B655E] tabular-nums">Stock: {sari.stock}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-[#1F1D1B]/10">
                  <button
                    type="button"
                    onClick={() => openEditSariForm(sari)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium border border-[#1F1D1B]/20 text-[#1F1D1B] hover:bg-[#F3F1ED] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  {!sari.isStarterLocal && (
                    <button
                      type="button"
                      onClick={() => void onDeleteSari(sari.id)}
                      aria-label={`Delete ${sari.name}`}
                      className="p-2 border border-[#1F1D1B]/15 text-[#6B655E] hover:text-[#7A232E] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal: Add / Edit Sari Listing */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1F1D1B]/55 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="bg-[#FAF9F7] border border-[#1F1D1B]/15 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#1F1D1B]/10">
              <h2 className="font-serif text-3xl font-semibold text-[#1F1D1B]">
                {editingId ? 'Edit Sari Listing' : 'New Sari Listing'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-2 hover:text-[#7A232E] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSariSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-[#1F1D1B] mb-1">Sari Title</label>
                  <input
                    required
                    maxLength={120}
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#1F1D1B]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#1F1D1B] mb-1">SKU</label>
                  <input
                    required
                    maxLength={32}
                    value={formState.sku}
                    onChange={(e) => setFormState({ ...formState, sku: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#1F1D1B]/20 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#1F1D1B] mb-1">Short Subtitle</label>
                <input
                  maxLength={160}
                  value={formState.subtitle}
                  onChange={(e) => setFormState({ ...formState, subtitle: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#1F1D1B]/20 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-medium text-[#1F1D1B] mb-1">Design Style</label>
                  <select
                    value={formState.style}
                    onChange={(e) =>
                      setFormState({ ...formState, style: e.target.value as SariStyle })
                    }
                    className="w-full px-3 py-2 bg-white border border-[#1F1D1B]/20 text-sm"
                  >
                    <option value="Traditional">Traditional</option>
                    <option value="Modern">Modern</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#1F1D1B] mb-1">Fabric</label>
                  <select
                    value={formState.fabric}
                    onChange={(e) =>
                      setFormState({ ...formState, fabric: e.target.value as SariFabric })
                    }
                    className="w-full px-3 py-2 bg-white border border-[#1F1D1B]/20 text-sm"
                  >
                    {SARI_FABRICS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#1F1D1B] mb-1">Occasion</label>
                  <select
                    value={formState.occasion}
                    onChange={(e) =>
                      setFormState({ ...formState, occasion: e.target.value as SariOccasion })
                    }
                    className="w-full px-3 py-2 bg-white border border-[#1F1D1B]/20 text-sm"
                  >
                    {SARI_OCCASIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block font-medium text-[#1F1D1B] mb-1">Price (INR)</label>
                  <input
                    required
                    type="number"
                    min={0}
                    max={1000000}
                    value={formState.price}
                    onChange={(e) => setFormState({ ...formState, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-white border border-[#1F1D1B]/20 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#1F1D1B] mb-1">Stock</label>
                  <input
                    required
                    type="number"
                    min={0}
                    max={10000}
                    value={formState.stock}
                    onChange={(e) => setFormState({ ...formState, stock: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-white border border-[#1F1D1B]/20 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#1F1D1B] mb-1">Base Swatch</label>
                  <input
                    type="color"
                    value={formState.colorHex}
                    onChange={(e) => setFormState({ ...formState, colorHex: e.target.value })}
                    className="w-full h-[38px] bg-white border border-[#1F1D1B]/20 p-1 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#1F1D1B] mb-1">Zari Accent</label>
                  <input
                    type="color"
                    value={formState.accentHex}
                    onChange={(e) => setFormState({ ...formState, accentHex: e.target.value })}
                    className="w-full h-[38px] bg-white border border-[#1F1D1B]/20 p-1 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-[#1F1D1B] mb-1">Color Name</label>
                  <input
                    required
                    maxLength={40}
                    value={formState.colorName}
                    onChange={(e) => setFormState({ ...formState, colorName: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#1F1D1B]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#1F1D1B] mb-1">Weaving Origin</label>
                  <input
                    required
                    maxLength={80}
                    value={formState.weaversOrigin}
                    onChange={(e) =>
                      setFormState({ ...formState, weaversOrigin: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-[#1F1D1B]/20 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block font-medium text-[#1F1D1B]">Studio Photograph</label>
                  {formState.imageUrl && !uploadingImage && (
                    <button
                      type="button"
                      onClick={() => {
                        setFormState((prev) => ({ ...prev, imageUrl: '' }));
                        setUploadError(null);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7A232E] hover:underline cursor-pointer"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                      Remove photo
                    </button>
                  )}
                </div>

                {/* Hidden file input triggered by clicking the image preview or upload area */}
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => void handlePhotoFile(e.target.files?.[0])}
                />

                {/* Click-to-Upload / Click-over-Image-to-Replace Dropzone */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (!uploadingImage) photoInputRef.current?.click();
                  }}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !uploadingImage) {
                      e.preventDefault();
                      photoInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingImage(true);
                  }}
                  onDragLeave={() => setIsDraggingImage(false)}
                  onDrop={handlePhotoDrop}
                  aria-label={
                    formState.imageUrl
                      ? 'Click to replace studio photograph'
                      : 'Click to upload studio photograph'
                  }
                  className={`relative w-full overflow-hidden border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A232E] ${
                    isDraggingImage
                      ? 'border-[#7A232E] bg-[#7A232E]/5'
                      : formState.imageUrl
                        ? 'border-[#1F1D1B]/20 bg-[#F3F1ED]'
                        : 'border-dashed border-[#1F1D1B]/30 bg-white hover:border-[#7A232E] hover:bg-[#FAF9F7]'
                  }`}
                >
                  {formState.imageUrl ? (
                    <div className="group relative flex items-center justify-center h-56 sm:h-64 bg-[#F3F1ED]">
                      <SariImage
                        src={formState.imageUrl}
                        alt={formState.name || 'Uploaded sari photograph'}
                        colorHex={formState.colorHex}
                        accentHex={formState.accentHex}
                        label={formState.name || 'Preview'}
                        className="w-full h-full object-contain"
                      />
                      <div className="absolute inset-0 bg-[#1F1D1B]/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 text-white">
                        <Upload className="w-5 h-5" aria-hidden="true" />
                        <span className="text-xs font-medium">Click photo to upload another</span>
                      </div>
                      <span className="sm:hidden absolute bottom-2 right-2 bg-[#1F1D1B]/80 text-white text-[10px] font-medium px-2.5 py-1 inline-flex items-center gap-1">
                        <Upload className="w-3 h-3" aria-hidden="true" />
                        Tap to replace
                      </span>
                    </div>
                  ) : (
                    <div className="h-44 sm:h-48 px-6 flex flex-col items-center justify-center text-center gap-2">
                      <div className="w-11 h-11 rounded-full bg-[#F3F1ED] border border-[#1F1D1B]/10 flex items-center justify-center text-[#7A232E]">
                        <Upload className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[#1F1D1B]">
                          Click to upload sari photograph
                        </p>
                        <p className="text-[11px] text-[#6B655E] mt-0.5">
                          Drag &amp; drop or browse · JPEG, PNG, or WebP (auto-optimized)
                        </p>
                      </div>
                    </div>
                  )}

                  {uploadingImage && (
                    <div className="absolute inset-0 bg-[#FAF9F7]/85 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-[#1F1D1B]">
                      <Loader2 className="w-5 h-5 animate-spin text-[#7A232E]" aria-hidden="true" />
                      <span className="text-xs font-medium">Uploading photograph…</span>
                    </div>
                  )}
                </div>

                {uploadError && (
                  <p className="text-[11px] text-[#7A232E]" role="alert">
                    {uploadError}
                  </p>
                )}

                <input
                  maxLength={500}
                  value={formState.imageUrl}
                  onChange={(e) => {
                    setUploadError(null);
                    setFormState({ ...formState, imageUrl: e.target.value });
                  }}
                  placeholder="Or paste custom image URL"
                  className="w-full px-3 py-2 bg-white border border-[#1F1D1B]/20 text-xs font-mono"
                />

                {/* Optional studio sample thumbnails (none selected by default) */}
                <div>
                  <p className="text-[11px] text-[#6B655E] mb-1.5">
                    Or pick an optional studio sample (click main image above to upload your own)
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    {STUDIO_IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => {
                          setUploadError(null);
                          setFormState({ ...formState, imageUrl: preset.url });
                        }}
                        className={`p-0.5 border cursor-pointer transition-colors ${
                          formState.imageUrl === preset.url
                            ? 'border-[#7A232E]'
                            : 'border-[#1F1D1B]/10 hover:border-[#1F1D1B]/35'
                        }`}
                        title={`Use ${preset.label}`}
                      >
                        <div className="aspect-[3/4] overflow-hidden bg-[#F3F1ED]">
                          <SariImage src={preset.url} alt={preset.label} />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#1F1D1B] mb-1">Description</label>
                <textarea
                  required
                  rows={3}
                  minLength={10}
                  maxLength={1200}
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#1F1D1B]/20 text-sm"
                />
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.blouseIncluded}
                    onChange={(e) =>
                      setFormState({ ...formState, blouseIncluded: e.target.checked })
                    }
                    className="accent-[#7A232E]"
                  />
                  <span>Includes matching blouse piece</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.active}
                    onChange={(e) => setFormState({ ...formState, active: e.target.checked })}
                    className="accent-[#7A232E]"
                  />
                  <span>Active on storefront</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#1F1D1B]/10">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-5 py-2.5 border border-[#1F1D1B]/20 text-[#1F1D1B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSari || uploadingImage}
                  className="px-6 py-2.5 bg-[#7A232E] text-white font-medium hover:bg-[#5E1A23] disabled:bg-[#B8B1A8] cursor-pointer"
                >
                  {uploadingImage
                    ? 'Uploading Photo…'
                    : savingSari
                      ? 'Saving…'
                      : editingId
                        ? 'Save Changes'
                        : 'Publish Sari'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Printable Shipping Label */}
      {labelOrder && (
        <div
          className="fixed inset-0 z-50 bg-[#1F1D1B]/60 flex items-center justify-center p-4"
          onClick={() => setLabelOrder(null)}
        >
          <div
            className="bg-white w-full max-w-xl border border-[#1F1D1B]/20 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#1F1D1B]/10 flex items-center justify-between">
              <span className="text-xs font-medium text-[#6B655E]">Shipping Label Preview</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTriggerPrint}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium bg-[#7A232E] text-white hover:bg-[#5E1A23] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  Print Label
                </button>
                <button
                  type="button"
                  onClick={() => setLabelOrder(null)}
                  className="p-1.5 hover:text-[#7A232E] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div id="printable-shipping-label" className="p-8 text-[#1F1D1B] bg-white space-y-6">
              <div className="flex items-start justify-between border-b-2 border-[#1F1D1B] pb-4 gap-3">
                <div className="flex items-center gap-3">
                  <BrandLogo size="md" />
                  <div>
                    <h2 className="font-serif text-xl sm:text-2xl font-bold tracking-[0.04em] leading-tight">
                      {BRAND_NAME}
                    </h2>
                    <p className="text-[11px] text-[#6B655E]">
                      Atelier Dispatch · 12 Kala Ghoda Fort, Mumbai 400001
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-bold">
                    {labelOrder.paymentStatus === 'Paid' ? 'PREPAID' : 'COLLECT COD'}
                  </p>
                  <p className="font-mono text-xs text-[#6B655E]">
                    {labelOrder.orderNumber}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 border-b border-[#1F1D1B]/20 pb-5">
                <div>
                  <p className="text-[10px] font-mono text-[#6B655E] mb-1">DELIVER TO</p>
                  <p className="text-sm font-bold">{labelOrder.buyerName}</p>
                  <p className="text-xs leading-relaxed mt-0.5">
                    {labelOrder.shippingAddress}
                    <br />
                    {labelOrder.city} — {labelOrder.postalCode}
                  </p>
                  <p className="text-xs font-mono mt-1.5">Tel: {labelOrder.phone}</p>
                </div>
                <div className="border-l border-[#1F1D1B]/15 pl-6">
                  <p className="text-[10px] font-mono text-[#6B655E] mb-1">SHIPMENT INFO</p>
                  <p className="text-xs">
                    Courier: <strong>{labelOrder.courierName || 'BlueDart Express'}</strong>
                  </p>
                  <p className="text-xs mt-1">
                    AWB: <span className="font-mono">{labelOrder.trackingNumber || 'PENDING'}</span>
                  </p>
                  <p className="text-xs mt-1">
                    Total: <span className="font-mono font-bold">{formatINR(labelOrder.total)}</span>
                  </p>
                </div>
              </div>

              <div className="border-b border-[#1F1D1B]/20 pb-4">
                <p className="text-[10px] font-mono text-[#6B655E] mb-2">CONTENTS</p>
                {labelOrder.items.map((item) => (
                  <p key={item.sariId} className="text-xs flex justify-between">
                    <span>
                      {item.quantity}× {item.name} ({item.sku})
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </p>
                ))}
                {labelOrder.blouseStitching && (
                  <p className="text-[11px] text-[#3F3A35] mt-2 pt-2 border-t border-[#1F1D1B]/10">
                    <span className="font-semibold">Blouse:</span>{' '}
                    {formatBlouseSummary(labelOrder.blouseStitching)}
                  </p>
                )}
              </div>

              <div className="flex flex-col items-center pt-1">
                <BarcodeSvg value={labelOrder.trackingNumber || labelOrder.orderNumber} />
                <p className="font-mono text-xs tracking-widest mt-1.5">
                  {labelOrder.trackingNumber || labelOrder.orderNumber}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Dispatch Order */}
      {dispatchOrder && (
        <div
          className="fixed inset-0 z-50 bg-[#1F1D1B]/55 flex items-center justify-center p-4"
          onClick={() => setDispatchOrder(null)}
        >
          <div
            className="bg-[#FAF9F7] border border-[#1F1D1B]/15 w-full max-w-md p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#1F1D1B]/10">
              <div>
                <p className="font-mono text-[11px] text-[#6B655E]">{dispatchOrder.orderNumber}</p>
                <h2 className="font-serif text-2xl font-semibold text-[#1F1D1B]">
                  Update &amp; Dispatch
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDispatchOrder(null)}
                className="p-1.5 hover:text-[#7A232E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDispatchSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-[#1F1D1B] mb-1">Fulfillment Status</label>
                <select
                  value={dispatchStatus}
                  onChange={(e) => setDispatchStatus(e.target.value as OrderStatus)}
                  className="w-full px-3 py-2.5 bg-white border border-[#1F1D1B]/20 text-sm"
                >
                  <option value="Confirmed">Confirmed</option>
                  <option value="Packed">Packed</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="Delivered">Delivered</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#1F1D1B] mb-1">Courier Partner</label>
                <input
                  required
                  maxLength={64}
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  placeholder="BlueDart Express"
                  className="w-full px-3 py-2.5 bg-white border border-[#1F1D1B]/20 text-sm"
                />
              </div>

              <div>
                <label className="block font-medium text-[#1F1D1B] mb-1">
                  Tracking / AWB Number
                </label>
                <input
                  required
                  maxLength={64}
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="BD1042IN"
                  className="w-full px-3 py-2.5 bg-white border border-[#1F1D1B]/20 text-sm font-mono"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setDispatchOrder(null)}
                  className="px-4 py-2.5 border border-[#1F1D1B]/20 text-[#1F1D1B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={dispatching}
                  className="px-6 py-2.5 bg-[#7A232E] text-white font-medium hover:bg-[#5E1A23] disabled:bg-[#B8B1A8] cursor-pointer"
                >
                  {dispatching ? 'Saving…' : 'Confirm Dispatch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
