import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { Heart, Search, ShoppingBag, SlidersHorizontal, X } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { BRAND_NAME, BrandLogo } from './components/BrandMark';
import { BuyerOrdersPane } from './components/BuyerOrdersPane';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { LoginPage } from './components/LoginPage';
import { Navbar, type AdminTab, type BuyerTab } from './components/Navbar';
import { ReviewsSection } from './components/ReviewsSection';
import { SariImage } from './components/SariImage';
import { SizeAndBlouseGuideModal } from './components/SizeAndBlouseGuideModal';
import { VirtualTryOnStudio } from './components/VirtualTryOnStudio';
import { WeaverProvenanceModal } from './components/WeaverProvenanceModal';
import { useAuth } from './context/AuthContext';
import { HERO_IMAGE, STARTER_REVIEWS, STARTER_SARIS } from './data/catalog';
import { db, handleFirestoreError, isOfflineError } from './lib/firebase';
import {
  FLAT_SHIPPING_FEE,
  formatINR,
  FREE_SHIPPING_THRESHOLD,
  OperationType,
  SARI_FABRICS,
  SARI_OCCASIONS,
  type AddressLabel,
  type AppView,
  type BlouseMeasurements,
  type CartItem,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type Review,
  type Sari,
  type SavedAddress,
  type WishlistItem,
} from './types';

const LEGACY_BAG_STORAGE_KEY = 'katha_loom_bag_v1';

function getUserBagKey(uid: string): string {
  return `katha_loom_bag_v1_${uid}`;
}

function loadUserBag(uid: string): CartItem[] {
  try {
    const raw = window.localStorage.getItem(getUserBagKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const { user, authReady, isAdmin, signInWithGoogle } = useAuth();

  const [activeView, setActiveView] = useState<AppView>('collection');
  const [bagOpen, setBagOpen] = useState(false);
  const [directBuyItem, setDirectBuyItem] = useState<CartItem | null>(null);
  const [bagItems, setBagItems] = useState<CartItem[]>([]);
  const [loadedBagUid, setLoadedBagUid] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Catalog & reviews from Firestore (falls back cleanly to curated starter set before admin seeds)
  const [cloudSaris, setCloudSaris] = useState<Sari[]>([]);
  const [cloudReviews, setCloudReviews] = useState<Review[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);

  // Private buyer & admin Firestore state
  const [buyerOrders, setBuyerOrders] = useState<Order[]>([]);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);

  // Filter state
  const [styleFilter, setStyleFilter] = useState<'All' | 'Traditional' | 'Modern'>('All');
  const [fabricFilter, setFabricFilter] = useState<string>('All');
  const [occasionFilter, setOccasionFilter] = useState<string>('All');
  const [searchText, setSearchText] = useState('');
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Active modals / focus targets
  const [provenanceTarget, setProvenanceTarget] = useState<{
    origin: string;
    sariName?: string;
    showSwitcher?: boolean;
  } | null>(null);
  const [sizeGuideSari, setSizeGuideSari] = useState<Sari | null>(null);
  const [tryOnSariId, setTryOnSariId] = useState<string | undefined>(undefined);
  const [reviewSariId, setReviewSariId] = useState<string | undefined>(undefined);
  const [adminTab, setAdminTab] = useState<AdminTab>('orders');
  const [openAddSariRequest, setOpenAddSariRequest] = useState(false);
  const [buyerTab, setBuyerTab] = useState<BuyerTab>('orders');

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2800);
  }, []);

  // Load strictly the signed-in user's bag; clear completely when signed out
  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_BAG_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }

    if (!authReady) return;

    if (!user) {
      setBagItems([]);
      setLoadedBagUid(null);
      setWishlistOnly(false);
      return;
    }

    setBagItems(loadUserBag(user.uid));
    setLoadedBagUid(user.uid);
  }, [authReady, user]);

  // Persist shopping bag strictly under the matching authenticated user's UID
  useEffect(() => {
    if (!user || loadedBagUid !== user.uid) return;
    try {
      window.localStorage.setItem(getUserBagKey(user.uid), JSON.stringify(bagItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [user, loadedBagUid, bagItems]);

  // Fetch public catalog & reviews once auth readiness settles
  const fetchCatalogAndReviews = useCallback(async () => {
    try {
      const sarisQuery = isAdmin
        ? query(collection(db, 'saris'), limit(100))
        : query(collection(db, 'saris'), where('active', '==', true), limit(50));
      const sarisSnap = await getDocs(sarisQuery);
      const nextSaris = sarisSnap.docs.map((d) => ({ ...(d.data() as Sari), id: d.id }));
      setCloudSaris(nextSaris);
    } catch (error) {
      console.error('Could not load Firestore saris:', error);
    } finally {
      setCatalogLoaded(true);
    }

    try {
      const reviewsQuery = query(
        collection(db, 'reviews'),
        where('rating', '>=', 1),
        where('rating', '<=', 5),
        limit(50)
      );
      const reviewsSnap = await getDocs(reviewsQuery);
      const nextReviews = reviewsSnap.docs.map((d) => ({ ...(d.data() as Review), id: d.id }));
      setCloudReviews(nextReviews);
    } catch (error) {
      console.error('Could not load Firestore reviews:', error);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!authReady) return;
    void fetchCatalogAndReviews();
  }, [authReady, fetchCatalogAndReviews]);

  // Fetch private user wishlist and orders (and all orders when verified admin)
  const fetchUserScopedData = useCallback(async () => {
    if (!user) {
      setBuyerOrders([]);
      setAdminOrders([]);
      setWishlist([]);
      setSavedAddresses([]);
      return;
    }

    setOrdersLoading(true);
    try {
      const wishQuery = query(
        collection(db, 'users', user.uid, 'wishlist'),
        where('userId', '==', user.uid),
        limit(50)
      );
      const wishSnap = await getDocs(wishQuery);
      setWishlist(wishSnap.docs.map((d) => d.data() as WishlistItem));
    } catch (error) {
      if (isOfflineError(error)) {
        console.warn('Firestore unavailable while loading wishlist:', error);
      } else {
        handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/wishlist`);
      }
    }

    try {
      const addrQuery = query(
        collection(db, 'users', user.uid, 'addresses'),
        where('userId', '==', user.uid),
        limit(10)
      );
      const addrSnap = await getDocs(addrQuery);
      const loadedAddresses = addrSnap.docs.map((d) => ({
        ...(d.data() as SavedAddress),
        id: d.id,
      }));
      setSavedAddresses(loadedAddresses);
    } catch (error) {
      if (isOfflineError(error)) {
        console.warn('Firestore unavailable while loading saved addresses:', error);
      } else {
        handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/addresses`);
      }
    }

    try {
      const myOrdersQuery = query(
        collection(db, 'orders'),
        where('buyerId', '==', user.uid),
        limit(50)
      );
      const myOrdersSnap = await getDocs(myOrdersQuery);
      const loadedMine = myOrdersSnap.docs.map((d) => ({ ...(d.data() as Order), id: d.id }));
      setBuyerOrders(loadedMine.reverse());

      if (isAdmin) {
        const allOrdersQuery = query(collection(db, 'orders'), limit(100));
        const allOrdersSnap = await getDocs(allOrdersQuery);
        const loadedAll = allOrdersSnap.docs.map((d) => ({ ...(d.data() as Order), id: d.id }));
        setAdminOrders(loadedAll.reverse());
      } else {
        setAdminOrders([]);
      }
    } catch (error) {
      if (isOfflineError(error)) {
        console.warn('Firestore unavailable while loading orders:', error);
        showToast('Connection to store backend timed out. Check your internet and retry.');
      } else {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    } finally {
      setOrdersLoading(false);
    }
  }, [user, isAdmin, showToast]);

  useEffect(() => {
    if (!authReady) return;
    void fetchUserScopedData();
  }, [authReady, fetchUserScopedData]);

  // Combine cloud saris with curated starter catalog when DB is empty
  const displaySaris = useMemo(() => {
    if (cloudSaris.length > 0) {
      return isAdmin ? cloudSaris : cloudSaris.filter((s) => s.active);
    }
    return STARTER_SARIS;
  }, [cloudSaris, isAdmin]);

  const displayReviews = useMemo(() => {
    return cloudReviews.length > 0 ? [...cloudReviews, ...STARTER_REVIEWS] : STARTER_REVIEWS;
  }, [cloudReviews]);

  const wishlistedIds = useMemo(() => new Set(wishlist.map((w) => w.sariId)), [wishlist]);

  const purchasedSariIds = useMemo(() => {
    const ids = new Set<string>();
    buyerOrders.forEach((order) => {
      order.items.forEach((item) => ids.add(item.sariId));
    });
    return ids;
  }, [buyerOrders]);

  // Filtered storefront list
  const filteredSaris = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return displaySaris.filter((sari) => {
      if (!sari.active && activeView === 'collection') return false;
      if (styleFilter !== 'All' && sari.style !== styleFilter) return false;
      if (fabricFilter !== 'All' && sari.fabric !== fabricFilter) return false;
      if (occasionFilter !== 'All' && sari.occasion !== occasionFilter) return false;
      if (wishlistOnly && !wishlistedIds.has(sari.id)) return false;
      if (q) {
        const hay = `${sari.name} ${sari.fabric} ${sari.occasion} ${sari.colorName} ${sari.weaversOrigin}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [displaySaris, activeView, styleFilter, fabricFilter, occasionFilter, wishlistOnly, wishlistedIds, searchText]);

  const bagCount = bagItems.reduce((sum, item) => sum + item.quantity, 0);

  // Navigation handler
  const handleNavigate = (view: AppView, anchorId?: string) => {
    setActiveView(view);
    if (anchorId) {
      window.setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Shopping bag actions (strictly scoped to signed-in user)
  const addItemForUser = (uid: string, sari: Sari) => {
    setBagItems((prev) => {
      const base = loadedBagUid === uid ? prev : loadUserBag(uid);
      const existing = base.find((i) => i.sariId === sari.id);
      const next = existing
        ? base.map((i) =>
            i.sariId === sari.id ? { ...i, quantity: Math.min(10, i.quantity + 1) } : i
          )
        : [
            ...base,
            {
              sariId: sari.id,
              sku: sari.sku,
              name: sari.name,
              fabric: sari.fabric,
              colorName: sari.colorName,
              price: sari.price,
              quantity: 1,
              imageUrl: sari.imageUrl,
            },
          ];
      try {
        window.localStorage.setItem(getUserBagKey(uid), JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
    setLoadedBagUid(uid);
    showToast(`Added ${sari.name} to bag`);
  };

  const handleAddToBag = (sari: Sari) => {
    if (!user) {
      void (async () => {
        const signedIn = await signInWithGoogle();
        if (!signedIn) {
          showToast('Sign in with Google to add items to your bag');
          return;
        }
        addItemForUser(signedIn.uid, sari);
      })();
      return;
    }
    addItemForUser(user.uid, sari);
  };

  const startDirectBuy = (sari: Sari) => {
    setDirectBuyItem({
      sariId: sari.id,
      sku: sari.sku,
      name: sari.name,
      fabric: sari.fabric,
      colorName: sari.colorName,
      price: sari.price,
      quantity: 1,
      imageUrl: sari.imageUrl,
    });
    setBagOpen(true);
  };

  const handleBuyNow = (sari: Sari) => {
    if (!user) {
      void (async () => {
        const signedIn = await signInWithGoogle();
        if (!signedIn) {
          showToast('Sign in with Google to buy directly');
          return;
        }
        startDirectBuy(sari);
      })();
      return;
    }
    startDirectBuy(sari);
  };

  const handleUpdateQty = (sariId: string, delta: number) => {
    if (!user) return;
    setBagItems((prev) =>
      prev
        .map((item) =>
          item.sariId === sariId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (sariId: string) => {
    if (!user) return;
    setBagItems((prev) => prev.filter((item) => item.sariId !== sariId));
  };

  // Wishlist toggle (Firestore owner-isolated)
  const handleToggleWishlist = async (sari: Sari) => {
    let activeUser = user;
    if (!activeUser) {
      activeUser = await signInWithGoogle();
      if (!activeUser) return;
    }

    const refPath = `users/${activeUser.uid}/wishlist/${sari.id}`;
    const docRef = doc(db, 'users', activeUser.uid, 'wishlist', sari.id);

    if (wishlistedIds.has(sari.id)) {
      try {
        await deleteDoc(docRef);
        setWishlist((prev) => prev.filter((w) => w.sariId !== sari.id));
        showToast('Removed from wishlist');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, refPath);
      }
      return;
    }

    const payload: WishlistItem = {
      sariId: sari.id,
      userId: activeUser.uid,
      name: sari.name.slice(0, 120),
      price: sari.price,
      fabric: sari.fabric.slice(0, 60),
      imageUrl: sari.imageUrl.slice(0, 500),
      createdAt: serverTimestamp(),
    };

    try {
      await setDoc(docRef, payload);
      setWishlist((prev) => [{ ...payload, createdAt: new Date() }, ...prev]);
      showToast(`Saved ${sari.name} to wishlist`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, refPath);
    }
  };

  // Saved delivery addresses (Firestore owner-isolated)
  const handleSaveAddress = async (addr: {
    label: AddressLabel;
    recipientName: string;
    phone: string;
    shippingAddress: string;
    city: string;
    postalCode: string;
  }): Promise<SavedAddress | null> => {
    if (!user) return null;
    const trimmedStreet = addr.shippingAddress.trim().slice(0, 280);
    const trimmedPin = addr.postalCode.trim().slice(0, 24);
    const trimmedPhone = addr.phone.trim().slice(0, 30);

    // Avoid saving duplicate exact address entries
    const duplicate = savedAddresses.find(
      (a) =>
        a.shippingAddress.toLowerCase() === trimmedStreet.toLowerCase() &&
        a.postalCode.toLowerCase() === trimmedPin.toLowerCase() &&
        a.phone === trimmedPhone
    );
    if (duplicate) return duplicate;

    const addressId = `addr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const refPath = `users/${user.uid}/addresses/${addressId}`;
    const payload: SavedAddress = {
      id: addressId,
      userId: user.uid,
      label: addr.label,
      recipientName: addr.recipientName.trim().slice(0, 100),
      phone: trimmedPhone,
      shippingAddress: trimmedStreet,
      city: addr.city.trim().slice(0, 80),
      postalCode: trimmedPin,
      createdAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'users', user.uid, 'addresses', addressId), payload);
      const clientCopy: SavedAddress = { ...payload, createdAt: new Date() };
      setSavedAddresses((prev) => [clientCopy, ...prev].slice(0, 10));
      showToast(`Saved ${addr.label} address`);
      return clientCopy;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, refPath);
      return null;
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (!user) return;
    const refPath = `users/${user.uid}/addresses/${addressId}`;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'addresses', addressId));
      setSavedAddresses((prev) => prev.filter((a) => a.id !== addressId));
      showToast('Address removed');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, refPath);
    }
  };

  // Place Order (Firestore /orders)
  const handlePlaceOrder = async (shipping: {
    buyerName: string;
    buyerEmail: string;
    phone: string;
    shippingAddress: string;
    city: string;
    postalCode: string;
    paymentMethod: PaymentMethod;
    blouseStitching: BlouseMeasurements;
  }): Promise<Order> => {
    if (!user) throw new Error('Please sign in to complete your order.');
    const orderId = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const orderNumber = `KL-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const checkoutItems = directBuyItem ? [directBuyItem] : bagItems;
    const subtotal = checkoutItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
    const total = subtotal + shippingFee;

    const sanitizedBlouse: BlouseMeasurements = {
      blousePieceSelection: shipping.blouseStitching.blousePieceSelection,
      bust:
        shipping.blouseStitching.blousePieceSelection === 'Custom Stitched Blouse'
          ? shipping.blouseStitching.bust.trim().slice(0, 16)
          : '',
      sleeveLength:
        shipping.blouseStitching.blousePieceSelection === 'Custom Stitched Blouse'
          ? shipping.blouseStitching.sleeveLength.trim().slice(0, 16)
          : '',
      unit: shipping.blouseStitching.unit === 'cm' ? 'cm' : 'in',
      notes:
        shipping.blouseStitching.blousePieceSelection === 'Custom Stitched Blouse'
          ? shipping.blouseStitching.notes.trim().slice(0, 240)
          : '',
    };

    const orderDoc: Order = {
      id: orderId,
      orderNumber,
      buyerId: user.uid,
      buyerName: shipping.buyerName.slice(0, 100),
      buyerEmail: (shipping.buyerEmail || user.email || 'customer@example.com').slice(0, 160),
      phone: shipping.phone.slice(0, 30),
      shippingAddress: shipping.shippingAddress.slice(0, 280),
      city: shipping.city.slice(0, 80),
      postalCode: shipping.postalCode.slice(0, 24),
      paymentMethod: shipping.paymentMethod,
      paymentStatus: shipping.paymentMethod === 'Cash on Delivery' ? 'COD Pending' : 'Paid',
      items: checkoutItems.slice(0, 20),
      subtotal,
      shippingFee,
      total,
      status: 'Confirmed',
      trackingNumber: '',
      courierName: '',
      labelPrinted: false,
      blouseStitching: sanitizedBlouse,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'orders', orderId), orderDoc);
      const clientCopy = { ...orderDoc, createdAt: new Date(), updatedAt: new Date() };
      setBuyerOrders((prev) => [clientCopy, ...prev]);
      if (isAdmin) {
        setAdminOrders((prev) => [clientCopy, ...prev]);
      }
      if (!directBuyItem) {
        setBagItems([]);
      }
      return clientCopy;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
    }
  };

  // Reviews
  const handleAddReview = async (payload: {
    sariId: string;
    sariName: string;
    rating: number;
    title: string;
    comment: string;
    verifiedPurchase: boolean;
  }) => {
    if (!user) throw new Error('Please sign in to post a review.');
    const reviewId = `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const reviewDoc: Review = {
      id: reviewId,
      sariId: payload.sariId,
      sariName: payload.sariName.slice(0, 120),
      authorId: user.uid,
      authorName: (user.displayName || user.email?.split('@')[0] || 'Customer').slice(0, 80),
      rating: Math.max(1, Math.min(5, Math.round(payload.rating))),
      title: payload.title.slice(0, 100),
      comment: payload.comment.slice(0, 800),
      verifiedPurchase: payload.verifiedPurchase,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'reviews', reviewId), reviewDoc);
      setCloudReviews((prev) => [{ ...reviewDoc, createdAt: new Date() }, ...prev]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `reviews/${reviewId}`);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      await deleteDoc(doc(db, 'reviews', reviewId));
      setCloudReviews((prev) => prev.filter((r) => r.id !== reviewId));
      showToast('Review deleted');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
    }
  };

  // Admin actions
  const handlePublishStarterCatalog = async () => {
    if (!user || !isAdmin) return;
    const batch = writeBatch(db);
    STARTER_SARIS.forEach((sari) => {
      const ref = doc(db, 'saris', sari.id);
      batch.set(ref, {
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
        active: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    try {
      await batch.commit();
      await fetchCatalogAndReviews();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'saris');
    }
  };

  const handleSaveSari = async (
    data: Omit<Sari, 'createdAt' | 'updatedAt' | 'createdBy' | 'isStarterLocal'>,
    isEdit: boolean
  ) => {
    if (!user || !isAdmin) throw new Error('Admin access required.');
    const docRef = doc(db, 'saris', data.id);
    const existsInCloud = cloudSaris.some((s) => s.id === data.id);

    try {
      if (isEdit && existsInCloud) {
        await updateDoc(docRef, {
          sku: data.sku,
          name: data.name,
          subtitle: data.subtitle,
          style: data.style,
          fabric: data.fabric,
          occasion: data.occasion,
          price: data.price,
          stock: data.stock,
          colorName: data.colorName,
          colorHex: data.colorHex,
          accentHex: data.accentHex,
          imageUrl: data.imageUrl,
          description: data.description,
          weaversOrigin: data.weaversOrigin,
          blouseIncluded: data.blouseIncluded,
          drapeLength: data.drapeLength,
          care: data.care,
          active: data.active,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(docRef, {
          ...data,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await fetchCatalogAndReviews();
    } catch (error) {
      handleFirestoreError(
        error,
        isEdit && existsInCloud ? OperationType.UPDATE : OperationType.CREATE,
        `saris/${data.id}`
      );
    }
  };

  const handleDeleteSari = async (sariId: string) => {
    try {
      await deleteDoc(doc(db, 'saris', sariId));
      setCloudSaris((prev) => prev.filter((s) => s.id !== sariId));
      showToast('Sari listing deleted');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `saris/${sariId}`);
    }
  };

  const handleMarkLabelPrinted = async (orderId: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        labelPrinted: true,
        updatedAt: serverTimestamp(),
      });
      setAdminOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, labelPrinted: true } : o))
      );
      setBuyerOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, labelPrinted: true } : o))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleUpdateOrderFulfillment = async (
    orderId: string,
    payload: { status: OrderStatus; courierName: string; trackingNumber: string }
  ) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status: payload.status,
        courierName: payload.courierName,
        trackingNumber: payload.trackingNumber,
        updatedAt: serverTimestamp(),
      });
      setAdminOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, ...payload } : o))
      );
      setBuyerOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, ...payload } : o))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const openTryOnWithSari = (sari: Sari) => {
    setTryOnSariId(sari.id);
    setActiveView('tryon');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openReviewForSari = (sariId: string) => {
    setReviewSariId(sariId);
    handleNavigate('collection', 'reviews-section');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1F1D1B] pb-20 md:pb-0">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        bagCount={bagCount}
        onOpenBag={() => {
          setDirectBuyItem(null);
          setBagOpen(true);
        }}
        adminTab={adminTab}
        onSelectAdminTab={(nextTab) => {
          setAdminTab(nextTab);
          handleNavigate('admin');
        }}
        onTriggerAddSari={() => {
          setActiveView('admin');
          setOpenAddSariRequest(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        buyerTab={buyerTab}
        onSelectBuyerTab={(nextTab) => {
          setBuyerTab(nextTab);
          handleNavigate('orders');
        }}
      />

      <main className="flex-1">
        {activeView === 'collection' && (
          <>
            {/* Filterable Sari Catalog */}
            <section
              id="catalog-section"
              className="max-w-7xl mx-auto px-4 md:px-6 pt-6 pb-12 md:pt-10 md:pb-16"
            >
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 md:gap-6 mb-7 md:mb-10">
                <div>
                  <p className="text-xs text-[#6B655E] mb-1.5 md:mb-2">Curated Archive</p>
                  <h1 className="font-serif text-3xl md:text-4xl font-semibold text-[#1F1D1B]">
                    Featured Drapes
                  </h1>
                </div>

                {/* Mobile Compact Filter Toolbar (< md) */}
                <div className="md:hidden space-y-2.5">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search
                        className="w-4 h-4 text-[#6B655E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        placeholder="Search weaves, silk…"
                        aria-label="Search saris"
                        className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm bg-white border border-[#1F1D1B]/15 text-[#1F1D1B] focus:outline-none focus:border-[#7A232E]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen(true)}
                      className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${
                        fabricFilter !== 'All' || occasionFilter !== 'All' || wishlistOnly
                          ? 'border-[#7A232E] bg-[#7A232E]/5 text-[#7A232E]'
                          : 'border-[#1F1D1B]/15 bg-white text-[#1F1D1B]'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        Filters
                        {(() => {
                          const count =
                            (fabricFilter !== 'All' ? 1 : 0) +
                            (occasionFilter !== 'All' ? 1 : 0) +
                            (wishlistOnly ? 1 : 0);
                          return count > 0 ? ` (${count})` : '';
                        })()}
                      </span>
                    </button>
                  </div>

                  {/* Swipeable style segmented tabs */}
                  <div className="grid grid-cols-3 p-1 bg-[#F3F1ED] border border-[#1F1D1B]/10">
                    {(['All', 'Traditional', 'Modern'] as const).map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => setStyleFilter(style)}
                        className={`min-h-[38px] text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          styleFilter === style
                            ? 'bg-white text-[#1F1D1B] shadow-xs'
                            : 'text-[#6B655E]'
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Desktop Inline Filter Controls (md+) */}
                <div className="hidden md:flex flex-wrap items-center gap-3">
                  {/* Style segmented buttons */}
                  <div className="inline-flex items-center p-1 bg-[#F3F1ED] border border-[#1F1D1B]/10">
                    {(['All', 'Traditional', 'Modern'] as const).map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => setStyleFilter(style)}
                        className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          styleFilter === style
                            ? 'bg-white text-[#1F1D1B] shadow-xs'
                            : 'text-[#6B655E] hover:text-[#1F1D1B]'
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>

                  {/* Fabric filter */}
                  <select
                    aria-label="Filter by fabric"
                    value={fabricFilter}
                    onChange={(e) => setFabricFilter(e.target.value)}
                    className="px-3.5 py-2 text-xs font-medium bg-white border border-[#1F1D1B]/15 text-[#1F1D1B] focus:outline-none focus:border-[#7A232E]"
                  >
                    <option value="All">All Fabrics</option>
                    {SARI_FABRICS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>

                  {/* Occasion filter */}
                  <select
                    aria-label="Filter by occasion"
                    value={occasionFilter}
                    onChange={(e) => setOccasionFilter(e.target.value)}
                    className="px-3.5 py-2 text-xs font-medium bg-white border border-[#1F1D1B]/15 text-[#1F1D1B] focus:outline-none focus:border-[#7A232E]"
                  >
                    <option value="All">All Occasions</option>
                    {SARI_OCCASIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>

                  {/* Wishlist toggle */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        void signInWithGoogle();
                        return;
                      }
                      setWishlistOnly((prev) => !prev);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                      wishlistOnly
                        ? 'border-[#7A232E] bg-[#7A232E]/5 text-[#7A232E]'
                        : 'border-[#1F1D1B]/15 bg-white text-[#1F1D1B] hover:border-[#1F1D1B]/40'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${wishlistOnly ? 'fill-[#7A232E]' : ''}`}
                      aria-hidden="true"
                    />
                    Saved ({wishlist.length})
                  </button>

                  {/* Search */}
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 text-[#6B655E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      placeholder="Search weaves…"
                      aria-label="Search saris"
                      className="pl-8 pr-3 py-2 text-xs bg-white border border-[#1F1D1B]/15 text-[#1F1D1B] w-44 focus:outline-none focus:border-[#7A232E]"
                    />
                  </div>
                </div>
              </div>

              {!catalogLoaded ? (
                <p className="text-sm text-[#6B655E] py-16">Preparing catalog…</p>
              ) : filteredSaris.length === 0 ? (
                <div className="py-14 text-center bg-white border border-[#1F1D1B]/10 px-4">
                  <p className="font-serif text-2xl text-[#1F1D1B] mb-2">No matching saris found</p>
                  <p className="text-sm text-[#6B655E] mb-5">
                    Try clearing one of your fabric or occasion filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStyleFilter('All');
                      setFabricFilter('All');
                      setOccasionFilter('All');
                      setWishlistOnly(false);
                      setSearchText('');
                    }}
                    className="min-h-[44px] px-6 py-2.5 text-xs font-medium bg-[#1F1D1B] text-white hover:bg-[#7A232E] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-3.5 gap-y-7 sm:gap-x-6 sm:gap-y-10 lg:gap-x-7 lg:gap-y-12">
                  {filteredSaris.map((sari) => {
                    const wishlisted = wishlistedIds.has(sari.id);
                    return (
                      <article
                        key={sari.id}
                        className="group flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <div className="relative aspect-[3/4] bg-[#F3F1ED] overflow-hidden border border-[#1F1D1B]/10 mb-2.5 sm:mb-4">
                          <button
                            type="button"
                            onClick={() => openTryOnWithSari(sari)}
                            aria-label={`Open ${sari.name} in virtual try-on with full details`}
                            className="w-full h-full block cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7A232E]"
                          >
                            <SariImage
                              src={sari.imageUrl}
                              alt={sari.name}
                              colorHex={sari.colorHex}
                              accentHex={sari.accentHex}
                              label={sari.name}
                              className={`w-full h-full object-cover ${
                                sari.imageUrl === HERO_IMAGE
                                  ? 'object-[74%_20%]'
                                  : 'object-top'
                              } transition-transform duration-300 group-hover:scale-[1.02]`}
                            />
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleToggleWishlist(sari)}
                            aria-label={
                              wishlisted
                                ? `Remove ${sari.name} from wishlist`
                                : `Save ${sari.name} to wishlist`
                            }
                            className="absolute top-2 right-2 sm:top-3 sm:right-3 w-10 h-10 sm:w-9 sm:h-9 bg-white/92 hover:bg-white flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Heart
                              className={`w-4 h-4 ${
                                wishlisted ? 'fill-[#7A232E] text-[#7A232E]' : 'text-[#1F1D1B]'
                              }`}
                            />
                          </button>
                        </div>

                        <div className="flex-1 flex flex-col justify-between">
                          <div>
                            <p className="text-[11px] text-[#6B655E] mb-0.5 sm:mb-1 truncate">
                              {sari.fabric} · {sari.occasion}
                            </p>
                            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-3">
                              <h3 className="text-[13px] sm:text-base font-semibold text-[#1F1D1B] leading-snug line-clamp-1 sm:line-clamp-none">
                                <button
                                  type="button"
                                  onClick={() => openTryOnWithSari(sari)}
                                  className="text-left hover:text-[#7A232E] transition-colors cursor-pointer"
                                >
                                  {sari.name}
                                </button>
                              </h3>
                              <span className="font-mono text-xs sm:text-sm font-medium text-[#1F1D1B] tabular-nums shrink-0">
                                {formatINR(sari.price)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 sm:gap-2.5 mt-3 sm:mt-4">
                            <button
                              type="button"
                              onClick={() => handleAddToBag(sari)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] py-2 px-2 sm:px-3 text-[11px] sm:text-xs font-medium bg-[#1F1D1B] text-[#FAF9F7] hover:bg-[#7A232E] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                            >
                              <ShoppingBag className="w-3.5 h-3.5 hidden sm:inline" aria-hidden="true" />
                              Add
                              <span className="hidden sm:inline"> to Bag</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openTryOnWithSari(sari)}
                              className="min-h-[40px] py-2 px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-medium border border-[#1F1D1B]/20 text-[#1F1D1B] hover:border-[#1F1D1B] hover:bg-[#F3F1ED] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                            >
                              Try On
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Mobile Filter Bottom Sheet */}
            {mobileFiltersOpen && (
              <div
                className="md:hidden fixed inset-0 z-50 bg-[#1F1D1B]/50 backdrop-blur-[2px] flex items-end"
                onClick={() => setMobileFiltersOpen(false)}
              >
                <div
                  className="w-full bg-[#FAF9F7] rounded-t-2xl border-t border-[#1F1D1B]/10 pb-safe max-h-[82dvh] overflow-y-auto"
                  onClick={(e) => e.stopPropagation()}
                  role="dialog"
                  aria-modal="true"
                  aria-label="Filter saris"
                >
                  <div className="w-10 h-1 bg-[#1F1D1B]/20 rounded-full mx-auto mt-3 mb-2" aria-hidden="true" />
                  <div className="px-5 py-3 flex items-center justify-between border-b border-[#1F1D1B]/10">
                    <h3 className="font-serif text-2xl font-semibold text-[#1F1D1B]">Filter Collection</h3>
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen(false)}
                      aria-label="Close filters"
                      className="w-10 h-10 flex items-center justify-center text-[#1F1D1B] cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="p-5 space-y-5">
                    <div>
                      <label className="block text-xs font-medium text-[#1F1D1B] mb-2" htmlFor="m-fabric">
                        Fabric
                      </label>
                      <select
                        id="m-fabric"
                        value={fabricFilter}
                        onChange={(e) => setFabricFilter(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-[#1F1D1B]/20"
                      >
                        <option value="All">All Fabrics</option>
                        {SARI_FABRICS.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#1F1D1B] mb-2" htmlFor="m-occasion">
                        Occasion
                      </label>
                      <select
                        id="m-occasion"
                        value={occasionFilter}
                        onChange={(e) => setOccasionFilter(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-[#1F1D1B]/20"
                      >
                        <option value="All">All Occasions</option>
                        {SARI_OCCASIONS.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          setMobileFiltersOpen(false);
                          void signInWithGoogle();
                          return;
                        }
                        setWishlistOnly((prev) => !prev);
                      }}
                      className={`w-full min-h-[46px] px-4 flex items-center justify-between text-sm font-medium border cursor-pointer ${
                        wishlistOnly
                          ? 'border-[#7A232E] bg-[#7A232E]/5 text-[#7A232E]'
                          : 'border-[#1F1D1B]/20 bg-white text-[#1F1D1B]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Heart className={`w-4 h-4 ${wishlistOnly ? 'fill-[#7A232E]' : ''}`} />
                        Saved Wishlist Only
                      </span>
                      <span className="font-mono text-xs tabular-nums">{wishlist.length}</span>
                    </button>

                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setStyleFilter('All');
                          setFabricFilter('All');
                          setOccasionFilter('All');
                          setWishlistOnly(false);
                          setSearchText('');
                        }}
                        className="min-h-[46px] px-5 border border-[#1F1D1B]/20 text-xs font-medium text-[#1F1D1B] cursor-pointer"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setMobileFiltersOpen(false)}
                        className="flex-1 min-h-[46px] bg-[#7A232E] text-white text-sm font-medium cursor-pointer"
                      >
                        Show {filteredSaris.length} Sari{filteredSaris.length === 1 ? '' : 's'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Editorial Campaign Hero (placed below the sari catalog) */}
            <section className="max-w-7xl mx-auto px-4 md:px-6 py-10 lg:py-16 border-t border-[#1F1D1B]/10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-stretch">
                <div className="lg:col-span-5 order-2 lg:order-1 flex flex-col justify-center py-2 lg:py-8">
                  <p className="text-xs text-[#6B655E] mb-2.5 lg:mb-4">
                    Handloom Heritage · Contemporary Drape
                  </p>
                  <h2 className="font-serif text-[clamp(2.15rem,4.4vw,4rem)] font-semibold leading-[1.06] tracking-tight text-[#1F1D1B] mb-3.5 lg:mb-5">
                    Timeless Six Yards, Woven for Today
                  </h2>
                  <p className="text-sm sm:text-base text-[#6B655E] leading-relaxed max-w-md mb-6 lg:mb-8">
                    Discover heirloom Banarasi and Kanjeevaram silks alongside fluid modern
                    organzas. Preview every weave in our virtual try-on studio before you order.
                  </p>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5">
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById('catalog-section')
                          ?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="w-full sm:w-auto min-h-[46px] px-7 py-3 text-sm font-medium bg-[#7A232E] text-white hover:bg-[#5E1A23] active:scale-[0.99] transition-all whitespace-nowrap cursor-pointer"
                    >
                      Explore Collection
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavigate('tryon')}
                      className="inline-flex items-center justify-center sm:justify-start min-h-[44px] text-sm font-medium text-[#1F1D1B] underline underline-offset-4 hover:text-[#7A232E] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Open Virtual Try-On
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 order-1 lg:order-2 bg-[#F3F1ED] aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[460px] overflow-hidden border border-[#1F1D1B]/10">
                  <SariImage
                    src={HERO_IMAGE}
                    alt="Woman draped in a deep garnet crimson and antique gold Banarasi silk sari inside a sunlit sandstone courtyard"
                    colorHex="#631D28"
                    accentHex="#D1A95A"
                    label={BRAND_NAME}
                    className="w-full h-full object-cover object-[center_20%]"
                  />
                </div>
              </div>

              {/* Clean 4-column quiet strip below editorial section */}
              <div className="mt-8 lg:mt-10 pt-5 lg:pt-6 border-t border-[#1F1D1B]/10 grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-5 lg:gap-6 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setProvenanceTarget({
                      origin: 'Varanasi, Uttar Pradesh',
                      showSwitcher: true,
                    })
                  }
                  className="text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A232E]"
                >
                  <p className="font-medium text-[#1F1D1B] group-hover:text-[#7A232E] transition-colors underline underline-offset-4 decoration-[#1F1D1B]/25 group-hover:decoration-[#7A232E]">
                    Direct Weaver Clusters
                  </p>
                  <p className="text-[#6B655E] mt-0.5">Varanasi · Kanchipuram · Shantipur</p>
                </button>
                <div>
                  <p className="font-medium text-[#1F1D1B]">Virtual Drape Preview</p>
                  <p className="text-[#6B655E] mt-0.5">Photo upload &amp; live camera fit</p>
                </div>
                <div>
                  <p className="font-medium text-[#1F1D1B]">Complimentary Shipping</p>
                  <p className="text-[#6B655E] mt-0.5">On orders above {formatINR(FREE_SHIPPING_THRESHOLD)}</p>
                </div>
                <div>
                  <p className="font-medium text-[#1F1D1B]">Tracked Dispatch</p>
                  <p className="text-[#6B655E] mt-0.5">Printed labels &amp; live courier AWB</p>
                </div>
              </div>
            </section>

            {/* Craftsmanship Story */}
            <section className="max-w-7xl mx-auto px-6 py-20 border-t border-[#1F1D1B]/10">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-14">
                <div>
                  <p className="font-mono text-xs text-[#7A232E] mb-3">01.</p>
                  <h3 className="font-serif text-2xl font-semibold text-[#1F1D1B] mb-2">
                    Loom-Certified Craft
                  </h3>
                  <p className="text-sm text-[#6B655E] leading-relaxed">
                    Each traditional sari is sourced directly from weaving households in Varanasi,
                    Kanchipuram, Shantipur, and Chanderi with full provenance documented on your
                    order receipt.
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs text-[#7A232E] mb-3">02.</p>
                  <h3 className="font-serif text-2xl font-semibold text-[#1F1D1B] mb-2">
                    Modern Drape Ease
                  </h3>
                  <p className="text-sm text-[#6B655E] leading-relaxed">
                    Alongside heirloom silks, our contemporary organza and fluid satin editions are
                    cut to fall effortlessly for cocktail evenings, receptions, and destination
                    celebrations.
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs text-[#7A232E] mb-3">03.</p>
                  <h3 className="font-serif text-2xl font-semibold text-[#1F1D1B] mb-2">
                    Atelier Dispatch Care
                  </h3>
                  <p className="text-sm text-[#6B655E] leading-relaxed">
                    Every order is folded in unbleached muslin, tagged with a printed courier label,
                    and tracked live from our Kala Ghoda atelier to your doorstep.
                  </p>
                </div>
              </div>
            </section>

            {/* Customer Reviews */}
            <ReviewsSection
              saris={displaySaris}
              reviews={displayReviews}
              purchasedSariIds={purchasedSariIds}
              defaultSariId={reviewSariId}
              onAddReview={handleAddReview}
              onDeleteReview={handleDeleteReview}
            />
          </>
        )}

        {activeView === 'tryon' && (
          <VirtualTryOnStudio
            saris={displaySaris}
            initialSariId={tryOnSariId}
            wishlistedIds={wishlistedIds}
            onAddToBag={handleAddToBag}
            onBuyNow={handleBuyNow}
            onToggleWishlist={(s) => void handleToggleWishlist(s)}
            onViewProvenance={(origin, sariName) =>
              setProvenanceTarget({ origin, sariName, showSwitcher: false })
            }
            onOpenSizeGuide={(sari) => setSizeGuideSari(sari)}
            onBackToCollection={() => handleNavigate('collection')}
          />
        )}

        {activeView === 'orders' && (
          <BuyerOrdersPane
            orders={buyerOrders}
            ordersLoading={ordersLoading}
            wishlist={wishlist}
            saris={displaySaris}
            onAddToBag={handleAddToBag}
            onRemoveWishlist={async (sariId) => {
              const target = displaySaris.find((s) => s.id === sariId);
              if (target) {
                await handleToggleWishlist(target);
              } else if (user) {
                await deleteDoc(doc(db, 'users', user.uid, 'wishlist', sariId));
                setWishlist((prev) => prev.filter((w) => w.sariId !== sariId));
              }
            }}
            onTryOn={openTryOnWithSari}
            onOpenReviewForSari={openReviewForSari}
            onOpenReviews={() => handleNavigate('collection', 'reviews-section')}
            savedAddresses={savedAddresses}
            onDeleteAddress={handleDeleteAddress}
            activeTab={buyerTab}
            onTabChange={setBuyerTab}
          />
        )}

        {activeView === 'login' && (
          <LoginPage
            initialRole="customer"
            onCustomerAuthenticated={() => {
              setBuyerTab('account');
              handleNavigate('orders');
            }}
            onAdminAuthenticated={() => {
              handleNavigate('admin');
            }}
          />
        )}

        {activeView === 'admin' && (
          <AdminDashboard
            saris={displaySaris}
            orders={adminOrders}
            hasCloudSaris={cloudSaris.length > 0}
            ordersLoading={ordersLoading}
            onPublishStarterCatalog={handlePublishStarterCatalog}
            onSaveSari={handleSaveSari}
            onDeleteSari={handleDeleteSari}
            onMarkLabelPrinted={handleMarkLabelPrinted}
            onUpdateOrderFulfillment={handleUpdateOrderFulfillment}
            activeTab={adminTab}
            onTabChange={setAdminTab}
            openAddSariRequest={openAddSariRequest}
            onClearAddSariRequest={() => setOpenAddSariRequest(false)}
            onCustomerAuthenticated={() => {
              setBuyerTab('account');
              handleNavigate('orders');
            }}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#1F1D1B]/10 bg-[#FAF9F7] py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-[#6B655E]">
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <div>
              <p className="font-serif text-lg font-bold tracking-[0.05em] text-[#1F1D1B] leading-tight">
                {BRAND_NAME}
              </p>
              <p className="mt-0.5">© {new Date().getFullYear()} {BRAND_NAME}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('collection')}
              className="hover:text-[#1F1D1B] cursor-pointer"
            >
              Collection
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('tryon')}
              className="hover:text-[#1F1D1B] cursor-pointer"
            >
              Virtual Try-On
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('orders')}
              className="hover:text-[#1F1D1B] cursor-pointer"
            >
              My Orders
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className="hover:text-[#1F1D1B] cursor-pointer"
            >
              Admin
            </button>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <WeaverProvenanceModal
        origin={provenanceTarget?.origin ?? null}
        sariName={provenanceTarget?.sariName}
        onSelectOrigin={
          provenanceTarget?.showSwitcher
            ? (nextOrigin) =>
                setProvenanceTarget({ origin: nextOrigin, showSwitcher: true })
            : undefined
        }
        onClose={() => setProvenanceTarget(null)}
      />

      <SizeAndBlouseGuideModal
        open={Boolean(sizeGuideSari)}
        sari={sizeGuideSari}
        onClose={() => setSizeGuideSari(null)}
      />

      <CartCheckoutDrawer
        open={bagOpen}
        items={directBuyItem ? [directBuyItem] : bagItems}
        isDirectBuy={Boolean(directBuyItem)}
        onClose={() => {
          setBagOpen(false);
          setDirectBuyItem(null);
        }}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        savedAddresses={savedAddresses}
        onSaveAddress={handleSaveAddress}
        onDeleteAddress={handleDeleteAddress}
        onPlaceOrder={handlePlaceOrder}
        onViewOrders={() => handleNavigate('orders')}
      />

      {/* Quiet Toast Feedback (clears mobile bottom tab bar) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 z-50 bg-[#1F1D1B] text-[#FAF9F7] px-5 py-3 text-xs font-medium text-center md:text-left shadow-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
