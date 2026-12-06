import { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import {
  ArrowRight,
  Bell,
  Bike,
  Clock,
  Heart,
  Home,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Mic,
  Minus,
  PackageCheck,
  Phone,
  Plus,
  Receipt,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tag,
  User as UserIcon,
} from 'lucide-react';
import { api, authStorage } from './lib/api';
import { downloadThermalReceiptPdf } from './lib/receiptPdf';
import type {
  AdminAnalytics,
  CartSummary,
  Offer,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  User,
} from './types';

const VoiceSearch = registerPlugin<{
  startListening: () => Promise<{ transcript?: string; cancelled?: boolean }>;
}>('VoiceSearch');
import { ProductDetailSheet } from './components/ProductDetailSheet';
import { UpiQrModal } from './components/UpiQrModal';
import { DeliveryTrackerModal } from './components/DeliveryTrackerModal';
import { AdminDashboard } from './components/AdminDashboard';

type TabKey = 'home' | 'saved' | 'cart' | 'offers' | 'profile';
type CategoryFilter = 'ALL' | 'SWEETS' | 'SNACKS' | 'GIFT_BOXES' | 'FESTIVE';

const EMPTY_ANALYTICS: AdminAnalytics = {
  totalRevenue: 0,
  totalOrders: 0,
  deliveredOrders: 0,
  outForDeliveryOrders: 0,
  avgEtaMinutes: 25,
  onTimeRatePct: 100,
  statusBreakdown: {},
  inventoryForecasts: [],
  customerSegments: [],
  positiveReviews: 0,
  neutralReviews: 0,
  attentionReviews: 0,
  recentReviews: [],
};

export function App() {
  const isNative = Capacitor.isNativePlatform();
  const isAdminRoute =
    !isNative &&
    (import.meta.env.VITE_DEFAULT_SURFACE === 'admin' ||
      window.location.pathname.startsWith('/admin') ||
      new URLSearchParams(window.location.search).get('mode') === 'admin');
  const [surfaceMode, setSurfaceMode] = useState<'mobile' | 'admin'>(() =>
    isAdminRoute ? 'admin' : 'mobile'
  );
  const [user, setUser] = useState<User | null>(() => authStorage.getUser());
  const [authScreenMode, setAuthScreenMode] = useState<'login' | 'register'>('login');
  const [showAuthScreen, setShowAuthScreen] = useState<boolean>(() => !authStorage.getUser());

  const [loginEmail, setLoginEmail] = useState(() =>
    isAdminRoute ? 'admin@maatika.in' : 'guest@maatika.in'
  );
  const [loginPassword, setLoginPassword] = useState(() =>
    isAdminRoute ? 'MaatiAdmin@2026' : 'MaatiUser@2026'
  );
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('Vijay Nagar, Indore, MP');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [listeningVoice, setListeningVoice] = useState(false);
  const [deliveryLocation, setDeliveryLocation] = useState('Vijay Nagar, Indore');
  const [editingLocation, setEditingLocation] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [recommended, setRecommended] = useState<Product[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [cart, setCart] = useState<CartSummary>({ items: [], subtotal: 0, totalUnits: 0 });
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [adminOffers, setAdminOffers] = useState<Offer[]>([]);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalytics>(EMPTY_ANALYTICS);

  const [liveBackend, setLiveBackend] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeOrderModal, setActiveOrderModal] = useState<Order | null>(null);
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [heartPulseId, setHeartPulseId] = useState<number | null>(null);
  const [badgePulse, setBadgePulse] = useState(false);

  // Checkout state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI_QR');
  const [promoCode, setPromoCode] = useState('');
  const [checkoutName, setCheckoutName] = useState(user?.fullName || 'Aarav Joshi');
  const [checkoutPhone, setCheckoutPhone] = useState(user?.phone || '9826012345');
  const [checkoutAddress, setCheckoutAddress] = useState(
    user?.defaultAddress || '12 Vijay Nagar, Scheme 54, Indore'
  );
  const [checkoutNotes, setCheckoutNotes] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  const [toast, setToast] = useState('');
  const [savedCustomerSession, setSavedCustomerSession] = useState<{
    token: string;
    user: User;
  } | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const syncCatalogAndOrders = async (currentUser: User | null = user) => {
    const [catalogRes, recs] = await Promise.all([api.getCatalog(), api.getRecommendations()]);
    setProducts(catalogRes.data.products);
    setOffers(catalogRes.data.offers);
    setRecommended(recs);
    setLiveBackend(catalogRes.liveBackend);

    if (currentUser) {
      const userOrders = await api.getOrders();
      setOrders(userOrders);
      setTrackingOrder((prev) =>
        prev ? userOrders.find((o) => o.id === prev.id) || prev : null
      );
    }
  };

  const loadAll = async (currentUser: User | null = user) => {
    const [catalogRes, recs, cartRes, savedList, userOrders] = await Promise.all([
      api.getCatalog(),
      api.getRecommendations(),
      api.getCart(Boolean(currentUser)),
      api.getSavedIds(),
      currentUser ? api.getOrders() : Promise.resolve([]),
    ]);
    setProducts(catalogRes.data.products);
    setOffers(catalogRes.data.offers);
    setRecommended(recs);
    setLiveBackend(catalogRes.liveBackend);
    setCart(cartRes.data);
    setSavedIds(savedList);
    setOrders(userOrders);

    if (currentUser?.role === 'ADMIN') {
      const [aProd, aOff, aOrd, aStats] = await Promise.all([
        api.adminGetProducts(),
        api.adminGetOffers(),
        api.adminGetOrders(),
        api.adminGetAnalytics(),
      ]);
      setAdminProducts(aProd);
      setAdminOffers(aOff);
      setAdminOrders(aOrd);
      setAnalytics(aStats);
    }
  };

  useEffect(() => {
    loadAll(user).catch(() => {});
  }, []);

  // Background synchronization so Admin updates and Live Order status reflect in open Customer App
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncCatalogAndOrders(user).catch(() => {});
      }
    }, 12000);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        syncCatalogAndOrders(user).catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    let appStateHandle: { remove: () => void } | null = null;
    if (isNative) {
      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          syncCatalogAndOrders(user).catch(() => {});
        }
      }).then((h) => {
        appStateHandle = h;
      });
    }

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      appStateHandle?.remove();
    };
  }, [user, isNative]);

  // Android hardware Back button handling
  const backStateRef = useRef({
    trackingOrder,
    activeOrderModal,
    selectedProduct,
    showNotifications,
    activeTab,
    categoryFilter,
    searchQuery,
    showAuthScreen,
  });
  backStateRef.current = {
    trackingOrder,
    activeOrderModal,
    selectedProduct,
    showNotifications,
    activeTab,
    categoryFilter,
    searchQuery,
    showAuthScreen,
  };

  useEffect(() => {
    if (!isNative) return;
    let listener: { remove: () => void } | null = null;
    CapApp.addListener('backButton', () => {
      const st = backStateRef.current;
      if (st.trackingOrder) {
        setTrackingOrder(null);
        return;
      }
      if (st.activeOrderModal) {
        setActiveOrderModal(null);
        return;
      }
      if (st.selectedProduct) {
        setSelectedProduct(null);
        return;
      }
      if (st.showNotifications) {
        setShowNotifications(false);
        return;
      }
      if (!st.showAuthScreen && st.activeTab !== 'home') {
        setActiveTab('home');
        return;
      }
      if (st.categoryFilter !== 'ALL' || st.searchQuery.trim()) {
        setCategoryFilter('ALL');
        setSearchQuery('');
        return;
      }
      CapApp.exitApp();
    }).then((h) => {
      listener = h;
    });
    return () => {
      listener?.remove();
    };
  }, [isNative]);

  useEffect(() => {
    if (user) {
      setCheckoutName(user.fullName);
      setCheckoutPhone(user.phone);
      setCheckoutAddress(user.defaultAddress || 'Vijay Nagar, Indore');
      setDeliveryLocation(user.defaultAddress || 'Vijay Nagar, Indore');
    }
  }, [user]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res =
        authScreenMode === 'login'
          ? await api.login(loginEmail, loginPassword)
          : await api.register({
              fullName: regName,
              email: loginEmail,
              phone: regPhone,
              password: loginPassword,
              defaultAddress: regAddress,
            });
      setUser(res.data.user);
      setLiveBackend(res.liveBackend);
      setShowAuthScreen(false);
      await loadAll(res.data.user);
      if (res.data.user.role === 'ADMIN') {
        showToast('Signed in as Founder Admin');
      } else if (authScreenMode === 'register') {
        showToast('Account added on server & signed in!');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleContinueGuest = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await api.login('guest@maatika.in', 'MaatiUser@2026');
      setUser(res.data.user);
      setLiveBackend(res.liveBackend);
      setShowAuthScreen(false);
      await loadAll(res.data.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in demo customer');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    authStorage.clear();
    setUser(null);
    setOrders([]);
    setSurfaceMode(isAdminRoute ? 'admin' : 'mobile');
    setShowAuthScreen(true);
  };

  // Instant Optimistic Cart update (eliminates perceived latency)
  const handleCartAction = async (productId: number, mode: 'add' | 'set', qty: number) => {
    const prevCart = cart;
    const targetProduct = products.find((p) => p.id === productId);

    if (targetProduct) {
      const existing = prevCart.items.find((i) => i.product.id === productId);
      const nextQty = mode === 'add' ? (existing?.quantity || 0) + qty : qty;
      const nextItems =
        nextQty <= 0
          ? prevCart.items.filter((i) => i.product.id !== productId)
          : existing
            ? prevCart.items.map((i) =>
                i.product.id === productId
                  ? {
                      ...i,
                      quantity: nextQty,
                      lineTotal: Number((targetProduct.price * nextQty).toFixed(2)),
                    }
                  : i
              )
            : [
                ...prevCart.items,
                {
                  id: productId,
                  product: targetProduct,
                  quantity: nextQty,
                  lineTotal: Number((targetProduct.price * nextQty).toFixed(2)),
                },
              ];

      setCart({
        items: nextItems,
        subtotal: Number(nextItems.reduce((s, i) => s + i.lineTotal, 0).toFixed(2)),
        totalUnits: nextItems.reduce((s, i) => s + i.quantity, 0),
      });
      setBadgePulse(true);
      setTimeout(() => setBadgePulse(false), 360);
    }

    try {
      const synced = await api.updateCart(productId, { mode, qty });
      setCart(synced);
    } catch (err) {
      setCart(prevCart);
      showToast(err instanceof Error ? err.message : 'Could not update cart');
    }
  };

  const handleToggleSave = async (productId: number) => {
    setHeartPulseId(productId);
    setTimeout(() => setHeartPulseId(null), 380);
    setSavedIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [productId, ...prev]
    );
    const updated = await api.toggleSaved(productId);
    setSavedIds(updated);
  };

  const handleVoiceSearch = async () => {
    if (isNative) {
      setListeningVoice(true);
      try {
        const res = await VoiceSearch.startListening();
        const spoken = (res.transcript || '').trim();
        if (spoken) {
          setSearchQuery(spoken);
          showToast(`Searched: "${spoken}"`);
        } else if (!res.cancelled) {
          showToast('Could not hear voice clearly.');
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to start voice search.');
      } finally {
        setListeningVoice(false);
      }
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: (ev: { error?: string }) => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: (ev: { error?: string }) => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('Voice search is unavailable on this browser; type to search.');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    setListeningVoice(true);
    rec.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript || '';
      if (spoken) {
        setSearchQuery(spoken.trim());
        showToast(`Searched: "${spoken.trim()}"`);
      }
    };
    rec.onerror = (event) => {
      setListeningVoice(false);
      if (event?.error === 'aborted') return;
      if (event?.error === 'not-allowed' || event?.error === 'service-not-allowed') {
        showToast('Please allow microphone permission for voice search.');
      } else {
        showToast('Could not hear voice clearly.');
      }
    };
    rec.onend = () => setListeningVoice(false);
    try {
      rec.start();
    } catch {
      setListeningVoice(false);
      showToast('Unable to start microphone.');
    }
  };

  const cartQtyMap = useMemo(() => {
    const map: Record<number, number> = {};
    for (const item of cart.items) {
      map[item.product.id] = item.quantity;
    }
    return map;
  }, [cart]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.festivalTag.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;
      if (categoryFilter === 'ALL') return true;
      if (categoryFilter === 'FESTIVE') {
        return /diwali|ganesh|gudi|festive/i.test(p.festivalTag);
      }
      return p.category === categoryFilter;
    });
  }, [products, categoryFilter, searchQuery]);

  const savedProducts = useMemo(
    () => products.filter((p) => savedIds.includes(p.id)),
    [products, savedIds]
  );

  const activeOrdersCount = orders.filter((o) => o.orderStatus !== 'CANCELLED').length;
  const isThirdOrderLoyalty = (activeOrdersCount + 1) % 3 === 0;

  const checkoutPreview = useMemo(() => {
    const subtotal = cart.subtotal;
    let discountAmount = 0;
    let discountLabel = '';

    if (isThirdOrderLoyalty && subtotal > 0) {
      discountAmount = Number((subtotal * 0.1).toFixed(2));
      discountLabel = '3rd Order Loyalty (10% OFF)';
    }

    if (subtotal >= 1500) {
      const bulkAmt = Number((subtotal * 0.12).toFixed(2));
      if (bulkAmt > discountAmount) {
        discountAmount = bulkAmt;
        discountLabel = 'Bulk Order Offer (12% OFF)';
      }
    }

    const matchedPromo = promoCode.trim()
      ? offers.find((o) => o.code.toUpperCase() === promoCode.trim().toUpperCase() && o.active)
      : undefined;

    if (matchedPromo && subtotal >= matchedPromo.minOrderAmount) {
      const promoAmt = Number(((subtotal * matchedPromo.discountPercent) / 100).toFixed(2));
      if (promoAmt > discountAmount) {
        discountAmount = promoAmt;
        discountLabel = `${matchedPromo.code} (${matchedPromo.discountPercent}% OFF)`;
      }
    }

    const discounted = Math.max(0, subtotal - discountAmount);
    const gstAmount = Number((discounted * 0.05).toFixed(2));
    const deliveryFee = subtotal === 0 ? 0 : discounted >= 499 ? 0 : 30;
    const total = Number((discounted + gstAmount + deliveryFee).toFixed(2));
    return { subtotal, discountAmount, discountLabel, gstAmount, deliveryFee, total };
  }, [cart.subtotal, isThirdOrderLoyalty, offers, promoCode]);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.items.length === 0) return;
    setCheckoutError('');
    setPlacingOrder(true);
    try {
      const res = await api.placeOrder({
        customerName: checkoutName,
        customerPhone: checkoutPhone,
        deliveryAddress: checkoutAddress,
        orderType: cart.subtotal >= 1500 ? 'BULK_OFFICE' : 'RETAIL',
        paymentMethod,
        promoCode: promoCode.trim() || undefined,
        notes: checkoutNotes.trim() || undefined,
        cartItems: cart.items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
      });
      setLiveBackend(res.liveBackend);
      setCart({ items: [], subtotal: 0, totalUnits: 0 });
      setOrders((prev) => [res.data, ...prev]);
      setActiveOrderModal(res.data);
      setPromoCode('');
      setCheckoutNotes('');
      syncCatalogAndOrders(user).catch(() => {});
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Unable to place order');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleConfirmUpi = async (orderId: number, utr: string) => {
    const updated = await api.confirmUpi(orderId, utr);
    setActiveOrderModal(updated);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
  };

  const handleSubmitFeedback = async (orderId: number, rating: number, comment: string) => {
    const updated = await api.submitFeedback(orderId, rating, comment);
    setTrackingOrder(updated);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
  };

  // Optimistic Admin handlers (zero lag!)
  const refreshAnalyticsQuiet = () => {
    api.adminGetAnalytics().then(setAnalytics).catch(() => {});
  };

  const handleAdminSaveProduct = async (p: Omit<Product, 'id'>, id?: number) => {
    const saved = await api.adminSaveProduct(p, id);
    setAdminProducts((prev) =>
      id ? prev.map((item) => (item.id === id ? saved : item)) : [saved, ...prev]
    );
    setProducts((prev) => {
      const filtered = prev.filter((item) => item.id !== saved.id);
      return saved.available ? [saved, ...filtered] : filtered;
    });
    refreshAnalyticsQuiet();
  };

  const handleAdminDeleteProduct = async (id: number) => {
    const prevAdmin = adminProducts;
    const prevPublic = products;
    setAdminProducts((p) => p.filter((item) => item.id !== id));
    setProducts((p) => p.filter((item) => item.id !== id));
    try {
      await api.adminDeleteProduct(id);
      refreshAnalyticsQuiet();
    } catch (err) {
      setAdminProducts(prevAdmin);
      setProducts(prevPublic);
      showToast(err instanceof Error ? err.message : 'Unable to delete product');
    }
  };

  const handleAdminCreateOffer = async (offer: Omit<Offer, 'id'>) => {
    const created = await api.adminCreateOffer(offer);
    setAdminOffers((prev) => [created, ...prev.filter((o) => o.code !== created.code)]);
    setOffers((prev) =>
      created.active ? [created, ...prev.filter((o) => o.code !== created.code)] : prev
    );
    refreshAnalyticsQuiet();
  };

  const handleAdminToggleOffer = async (offer: Offer) => {
    const optimistic = { ...offer, active: !offer.active };
    setAdminOffers((prev) => prev.map((o) => (o.id === offer.id ? optimistic : o)));
    const saved = await api.adminToggleOffer(offer);
    setAdminOffers((prev) => prev.map((o) => (o.id === offer.id ? saved : o)));
    setOffers((prev) =>
      saved.active
        ? prev.some((o) => o.id === saved.id)
          ? prev.map((o) => (o.id === saved.id ? saved : o))
          : [saved, ...prev]
        : prev.filter((o) => o.id !== saved.id)
    );
  };

  const handleAdminDeleteOffer = async (id: number) => {
    setAdminOffers((prev) => prev.filter((o) => o.id !== id));
    setOffers((prev) => prev.filter((o) => o.id !== id));
    await api.adminDeleteOffer(id);
    refreshAnalyticsQuiet();
  };

  const handleAdminUpdateOrderStatus = async (orderId: number, status: OrderStatus) => {
    const updated = await api.adminUpdateOrderStatus(orderId, status);
    setAdminOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    refreshAnalyticsQuiet();
  };

  return (
    <div className={`stage-shell ${isNative ? 'native-shell' : ''}`}>
      {!isNative && (
        <header className="desktop-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              className="hero-gradient"
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: 16,
              }}
            >
              M
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>Maati Ka Sweets and Snacks</div>
              <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                Atharv Khare · SICA College Indore · Android &amp; Web Admin
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                fontSize: 11.5,
                fontWeight: 700,
                padding: '6px 12px',
                borderRadius: 999,
                whiteSpace: 'nowrap',
                background: liveBackend ? 'var(--green-pale)' : 'var(--saffron-soft)',
                color: liveBackend ? 'var(--green-deep)' : '#8f4f06',
              }}
            >
              {liveBackend ? 'API: Live Spring Boot' : 'API: Local Preview'}
            </span>

            <button
              type="button"
              onClick={async () => {
                if (savedCustomerSession) {
                  authStorage.saveSession(savedCustomerSession.token, savedCustomerSession.user);
                  setUser(savedCustomerSession.user);
                  setSavedCustomerSession(null);
                  await loadAll(savedCustomerSession.user);
                }
                setSurfaceMode('mobile');
              }}
              className={`pill-btn ${surfaceMode === 'mobile' ? 'pill-btn-primary' : 'pill-btn-outline'}`}
              style={{ minHeight: 36, fontSize: 12.5, padding: '0 14px' }}
            >
              <Smartphone size={14} />
              Customer App
            </button>

            <button
              type="button"
              onClick={async () => {
                try {
                  if (user?.role !== 'ADMIN') {
                    const tok = authStorage.getToken();
                    if (user && tok) {
                      setSavedCustomerSession({ token: tok, user });
                    }
                    const res = await api.login('admin@maatika.in', 'MaatiAdmin@2026');
                    setUser(res.data.user);
                    setLiveBackend(res.liveBackend);
                    setShowAuthScreen(false);
                    await loadAll(res.data.user);
                  }
                  setSurfaceMode('admin');
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'Unable to open Admin Panel');
                }
              }}
              className={`pill-btn ${surfaceMode === 'admin' ? 'pill-btn-primary' : 'pill-btn-outline'}`}
              style={{ minHeight: 36, fontSize: 12.5, padding: '0 14px' }}
            >
              <LayoutDashboard size={14} />
              Web Admin
            </button>
          </div>
        </header>
      )}

      <main className={`stage-body ${surfaceMode === 'mobile' ? 'mobile-mode' : ''}`}>
        {surfaceMode === 'admin' && !isNative ? (
          user?.role === 'ADMIN' ? (
            <AdminDashboard
              products={adminProducts.length ? adminProducts : products}
              offers={adminOffers.length ? adminOffers : offers}
              orders={adminOrders.length ? adminOrders : orders}
              analytics={analytics}
              liveBackend={liveBackend}
              onSaveProduct={handleAdminSaveProduct}
              onDeleteProduct={handleAdminDeleteProduct}
              onSuggestCopy={api.adminSuggestCopy}
              onCreateOffer={handleAdminCreateOffer}
              onToggleOffer={handleAdminToggleOffer}
              onDeleteOffer={handleAdminDeleteOffer}
              onUpdateOrderStatus={handleAdminUpdateOrderStatus}
              onRefresh={() => loadAll(user)}
              onSwitchToMobile={async () => {
                if (savedCustomerSession) {
                  authStorage.saveSession(savedCustomerSession.token, savedCustomerSession.user);
                  setUser(savedCustomerSession.user);
                  setSavedCustomerSession(null);
                  await loadAll(savedCustomerSession.user);
                }
                setSurfaceMode('mobile');
              }}
            />
          ) : (
            <div className="admin-shell anim-screen" style={{ maxWidth: 440, paddingTop: 42 }}>
              <div className="surface-card" style={{ padding: 24, display: 'grid', gap: 14 }}>
                <div>
                  <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Maati Ka Web Admin</h1>
                  <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4 }}>
                    Sign in with Founder Admin credentials to manage menu, offers, and live orders.
                  </div>
                </div>
                <form onSubmit={handleAuthSubmit} style={{ display: 'grid', gap: 11 }}>
                  <input
                    required
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="Admin Email"
                    style={fieldBox}
                  />
                  <input
                    required
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Admin Password"
                    style={fieldBox}
                  />
                  {authError && (
                    <div style={{ fontSize: 12.5, color: 'var(--danger)', fontWeight: 600 }}>
                      {authError}
                    </div>
                  )}
                  <button type="submit" className="pill-btn pill-btn-primary" disabled={authLoading}>
                    {authLoading ? 'Signing in...' : 'Sign In to Web Admin'}
                  </button>
                </form>
              </div>
            </div>
          )
        ) : (
          <div className={`phone-frame ${isNative ? 'native-frame' : ''}`}>
            {toast && (
              <div
                className="anim-sheet"
                style={{
                  position: 'sticky',
                  top: 10,
                  zIndex: 70,
                  margin: '10px 14px -44px',
                  background: '#172310',
                  color: '#ffffff',
                  padding: '10px 14px',
                  borderRadius: 999,
                  fontSize: 12.5,
                  fontWeight: 600,
                  textAlign: 'center',
                  boxShadow: 'var(--shadow-float)',
                }}
              >
                {toast}
              </div>
            )}

            {showAuthScreen ? (
              <section
                className="anim-screen phone-scroll"
                style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}
              >
                <div
                  className="hero-gradient"
                  style={{
                    borderRadius: 26,
                    padding: 20,
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: 'var(--shadow-float)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em' }}>
                      Maati <span style={{ color: '#dff978' }}>Ka.</span>
                    </div>
                    <span
                      style={{
                        background: 'rgba(255,255,255,0.18)',
                        padding: '5px 11px',
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 600,
                      }}
                    >
                      Indore Kitchen
                    </span>
                  </div>

                  <p style={{ margin: '8px 0 12px', fontSize: 14, opacity: 0.94, maxWidth: 230, lineHeight: 1.45 }}>
                    A taste of Maharashtra, all year round. Fresh small-batch sweets &amp; faral.
                  </p>

                  <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        background: 'rgba(22, 35, 16, 0.28)',
                        padding: '6px 12px',
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 600,
                      }}
                    >
                      <Clock size={13} />
                      Fresh batches · Sealed packs
                    </span>

                    <img
                      src="/images/delivery-hero.jpg"
                      alt="Maati Ka delivery rider"
                      className="anim-float"
                      style={{
                        width: 112,
                        height: 86,
                        objectFit: 'cover',
                        borderRadius: 18,
                        border: '2px solid rgba(255,255,255,0.45)',
                      }}
                    />
                  </div>
                </div>

                <div className="surface-card" style={{ padding: 20, display: 'grid', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>
                      {authScreenMode === 'login' ? 'Welcome Back' : 'Create Account'}
                    </h1>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthError('');
                        setAuthScreenMode(authScreenMode === 'login' ? 'register' : 'login');
                      }}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--green-primary)',
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: 'pointer',
                      }}
                    >
                      {authScreenMode === 'login' ? 'New here? Sign Up' : 'Have account? Log In'}
                    </button>
                  </div>

                  <form onSubmit={handleAuthSubmit} style={{ display: 'grid', gap: 11 }}>
                    {authScreenMode === 'register' && (
                      <>
                        <div style={iconInputWrap}>
                          <UserIcon size={16} color="#53634a" />
                          <input
                            required
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            placeholder="Full Name"
                            style={cleanInput}
                          />
                        </div>
                        <div style={iconInputWrap}>
                          <Phone size={16} color="#53634a" />
                          <input
                            required
                            minLength={10}
                            value={regPhone}
                            onChange={(e) => setRegPhone(e.target.value)}
                            placeholder="Phone Number (10 digits)"
                            style={cleanInput}
                          />
                        </div>
                        <div style={iconInputWrap}>
                          <MapPin size={16} color="#53634a" />
                          <input
                            required
                            value={regAddress}
                            onChange={(e) => setRegAddress(e.target.value)}
                            placeholder="Indore Delivery Address"
                            style={cleanInput}
                          />
                        </div>
                      </>
                    )}

                    <div style={iconInputWrap}>
                      <Mail size={16} color="#53634a" />
                      <input
                        required
                        type="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="Email Address"
                        style={cleanInput}
                      />
                    </div>

                    <div style={iconInputWrap}>
                      <Lock size={16} color="#53634a" />
                      <input
                        required
                        minLength={authScreenMode === 'register' ? 6 : undefined}
                        type="password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder={authScreenMode === 'register' ? 'Password (min 6 chars)' : 'Password'}
                        style={cleanInput}
                      />
                    </div>

                    {authError && (
                      <div style={{ fontSize: 12.5, color: 'var(--danger)', fontWeight: 600 }}>
                        {authError}
                      </div>
                    )}

                    <button type="submit" className="pill-btn pill-btn-primary" disabled={authLoading}>
                      {authLoading
                        ? 'Signing in...'
                        : authScreenMode === 'login'
                          ? 'Log In to Maati Ka'
                          : 'Create Account'}
                    </button>
                  </form>

                  <div style={{ display: 'grid', gap: 8, paddingTop: 4 }}>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', textAlign: 'center' }}>
                      Quick Presentation Access
                    </div>
                    <button
                      type="button"
                      onClick={handleContinueGuest}
                      className="pill-btn pill-btn-soft"
                      style={{ minHeight: 40, fontSize: 12.5 }}
                    >
                      Continue as Demo Customer
                    </button>
                  </div>
                </div>
              </section>
            ) : (
              <>
                <div className="phone-scroll" style={{ padding: '14px 16px 20px' }}>
                  {activeTab === 'home' && (
                    <div
                      className="anim-screen"
                      style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}
                    >
                      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                        <button
                          type="button"
                          onClick={() => setEditingLocation(!editingLocation)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            padding: 0,
                            textAlign: 'left',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                          }}
                        >
                          <span
                            style={{
                              width: 40,
                              height: 40,
                              borderRadius: '50%',
                              background: 'var(--green-pale)',
                              color: 'var(--green-deep)',
                              display: 'grid',
                              placeItems: 'center',
                            }}
                          >
                            <MapPin size={18} />
                          </span>
                          <div>
                            <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 600 }}>
                              Deliver to
                            </div>
                            <div style={{ fontSize: 14.5, fontWeight: 800, color: 'var(--ink)' }}>
                              {deliveryLocation}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowNotifications(!showNotifications)}
                          aria-label="Notifications"
                          style={{
                            width: 42,
                            height: 42,
                            borderRadius: '50%',
                            border: '1px solid var(--border-subtle)',
                            background: '#ffffff',
                            display: 'grid',
                            placeItems: 'center',
                            cursor: 'pointer',
                            position: 'relative',
                          }}
                        >
                          <Bell size={18} />
                          <span
                            style={{
                              position: 'absolute',
                              top: 9,
                              right: 10,
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: 'var(--green-lime)',
                            }}
                          />
                        </button>
                      </header>

                      {editingLocation && (
                        <div className="surface-card anim-sheet" style={{ padding: 12, display: 'flex', gap: 8 }}>
                          <input
                            value={deliveryLocation}
                            onChange={(e) => {
                              setDeliveryLocation(e.target.value);
                              setCheckoutAddress(e.target.value);
                            }}
                            placeholder="Enter Indore address"
                            style={{
                              ...cleanInput,
                              border: '1px solid var(--border-subtle)',
                              borderRadius: 12,
                              padding: '8px 12px',
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => setEditingLocation(false)}
                            className="pill-btn pill-btn-primary"
                            style={{ minHeight: 38, padding: '0 14px', fontSize: 12.5 }}
                          >
                            Save
                          </button>
                        </div>
                      )}

                      {showNotifications && (
                        <div className="surface-card anim-sheet" style={{ padding: 14, display: 'grid', gap: 8 }}>
                          <div style={{ fontWeight: 700, fontSize: 13.5 }}>Kitchen &amp; Loyalty Alerts</div>
                          <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                            Today&apos;s morning batch of Puran Poli &amp; Modak is sealed and ready for Indore delivery.
                          </div>
                          <div style={{ fontSize: 12.5, color: 'var(--green-deep)', fontWeight: 600 }}>
                            {isThirdOrderLoyalty
                              ? 'Temp Loyalty Coupon THIRD10 (10% OFF) unlocked!'
                              : `Loyalty progress: ${activeOrdersCount % 3}/3 towards 10% OFF.`}
                          </div>
                        </div>
                      )}

                      {/* Active Live Order Banner */}
                      {orders.some((o) => ['PLACED', 'PREPARING', 'PACKED', 'OUT_FOR_DELIVERY'].includes(o.orderStatus)) && (
                        <button
                          type="button"
                          onClick={() => {
                            const activeOrd = orders.find((o) =>
                              ['PLACED', 'PREPARING', 'PACKED', 'OUT_FOR_DELIVERY'].includes(o.orderStatus)
                            );
                            if (activeOrd) setTrackingOrder(activeOrd);
                          }}
                          className="surface-card interactive"
                          style={{
                            padding: '11px 14px',
                            background: 'var(--green-pale)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Bike size={18} color="#2c5419" />
                            <div>
                              <div style={{ fontWeight: 800, fontSize: 13, color: 'var(--green-deep)' }}>
                                Live Order Active · Track Rider
                              </div>
                              <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                                Tap to view kitchen &amp; delivery progress
                              </div>
                            </div>
                          </div>
                          <ArrowRight size={16} color="#2c5419" />
                        </button>
                      )}

                      {/* Promo Banner */}
                      <div
                        className="hero-gradient"
                        style={{
                          borderRadius: 24,
                          padding: 18,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 12,
                          boxShadow: 'var(--shadow-card)',
                        }}
                      >
                        <div style={{ display: 'grid', gap: 6 }}>
                          <span
                            style={{
                              display: 'inline-block',
                              width: 'fit-content',
                              padding: '3px 10px',
                              borderRadius: 999,
                              background: 'rgba(255,255,255,0.2)',
                              fontSize: 10.5,
                              fontWeight: 700,
                            }}
                          >
                            FRESH SMALL BATCHES
                          </span>
                          <div style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.2 }}>
                            Maharashtra Gift Boxes
                          </div>
                          <div style={{ fontSize: 12.5, opacity: 0.92 }}>
                            Sealed, batch-dated · Free Indore delivery ₹499+
                          </div>
                          <button
                            type="button"
                            onClick={() => setCategoryFilter('GIFT_BOXES')}
                            style={{
                              marginTop: 4,
                              width: 'fit-content',
                              border: 'none',
                              background: '#ffffff',
                              color: 'var(--green-deep)',
                              fontWeight: 700,
                              fontSize: 12.5,
                              padding: '8px 14px',
                              borderRadius: 999,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              cursor: 'pointer',
                            }}
                          >
                            Explore Boxes <ArrowRight size={14} />
                          </button>
                        </div>

                        <img
                          src="/images/gift-box.jpg"
                          alt="Maharashtra Gift Box"
                          style={{
                            width: 92,
                            height: 92,
                            borderRadius: 18,
                            objectFit: 'cover',
                            flexShrink: 0,
                            border: '2px solid rgba(255,255,255,0.45)',
                          }}
                        />
                      </div>

                      {/* Search Bar with Voice Search */}
                      <div
                        className="surface-card"
                        style={{
                          padding: '6px 10px 6px 14px',
                          borderRadius: 999,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          boxShadow: '0 6px 18px -12px rgba(0,0,0,0.22)',
                        }}
                      >
                        <Search size={18} color="#53634a" />
                        <input
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search Puran Poli, Modak, Chakli..."
                          style={{ ...cleanInput, padding: '8px 0', fontSize: 14 }}
                        />
                        <button
                          type="button"
                          onClick={handleVoiceSearch}
                          aria-label="Voice search sweets"
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: '50%',
                            border: 'none',
                            background: listeningVoice ? 'var(--green-primary)' : 'var(--surface-soft)',
                            color: listeningVoice ? '#ffffff' : 'var(--green-deep)',
                            display: 'grid',
                            placeItems: 'center',
                            cursor: 'pointer',
                            flexShrink: 0,
                          }}
                        >
                          <Mic size={16} />
                        </button>
                      </div>

                      {/* Category Chips */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {(
                          [
                            ['ALL', 'All'],
                            ['SWEETS', 'Sweets'],
                            ['SNACKS', 'Snacks'],
                            ['GIFT_BOXES', 'Gift Boxes'],
                            ['FESTIVE', 'Festive'],
                          ] as [CategoryFilter, string][]
                        ).map(([key, label]) => {
                          const active = categoryFilter === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setCategoryFilter(key)}
                              className="pill-btn"
                              style={{
                                minHeight: 34,
                                padding: '0 12px',
                                fontSize: 12.5,
                                whiteSpace: 'nowrap',
                                background: active ? 'var(--green-primary)' : '#ffffff',
                                color: active ? '#ffffff' : 'var(--ink-secondary)',
                                border: active ? 'none' : '1px solid var(--border-subtle)',
                                boxShadow: active ? '0 8px 18px -10px rgba(78,138,32,0.75)' : 'none',
                              }}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Recommended for You */}
                      {categoryFilter === 'ALL' && !searchQuery && recommended.length > 0 && (
                        <div style={{ minWidth: 0 }}>
                          <h2 style={{ margin: '0 0 10px', fontSize: 16.5, fontWeight: 800 }}>
                            Recommended for You
                          </h2>
                          <div className="no-scrollbar" style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
                            {recommended.map((item) => (
                              <div
                                key={item.id}
                                className="surface-card interactive"
                                onClick={() => setSelectedProduct(item)}
                                style={{
                                  minWidth: 168,
                                  padding: 10,
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 10,
                                  cursor: 'pointer',
                                }}
                              >
                                <img
                                  src={item.imageUrl}
                                  alt={item.name}
                                  style={{
                                    width: 48,
                                    height: 48,
                                    borderRadius: 12,
                                    objectFit: 'contain',
                                    background: 'var(--surface-soft)',
                                  }}
                                />
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {item.name}
                                  </div>
                                  <div className="tabular" style={{ fontSize: 12, color: 'var(--green-deep)', fontWeight: 700 }}>
                                    ₹{item.price.toFixed(0)}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Deals for You */}
                      {categoryFilter === 'ALL' && !searchQuery && (
                        <div style={{ minWidth: 0 }}>
                          <h2 style={{ margin: '0 0 10px', fontSize: 16.5, fontWeight: 800 }}>Deals for You</h2>
                          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 10 }}>
                            <button
                              type="button"
                              onClick={() => setActiveTab('offers')}
                              className="surface-card interactive"
                              style={{
                                padding: 12,
                                textAlign: 'left',
                                cursor: 'pointer',
                                background: 'linear-gradient(135deg, #ebf5dd 0%, #ffffff 100%)',
                              }}
                            >
                              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--green-deep)' }}>
                                3RD ORDER COUPON
                              </div>
                              <div style={{ fontSize: 15, fontWeight: 800, marginTop: 2 }}>
                                {isThirdOrderLoyalty ? 'THIRD10 READY' : '10% OFF'}
                              </div>
                              <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
                                {isThirdOrderLoyalty
                                  ? 'Unlocked! Auto-applies now'
                                  : `${activeOrdersCount % 3}/3 orders placed`}
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab('cart');
                                showToast('Bulk 12% OFF applies automatically on orders of Rs. 1500+');
                              }}
                              className="surface-card interactive"
                              style={{
                                padding: 12,
                                textAlign: 'left',
                                cursor: 'pointer',
                                background: 'linear-gradient(135deg, #fdf1df 0%, #ffffff 100%)',
                              }}
                            >
                              <div style={{ fontSize: 11, fontWeight: 800, color: '#9c5207' }}>
                                BULK OFFICE AUTO
                              </div>
                              <div style={{ fontSize: 15, fontWeight: 800, marginTop: 2 }}>12% OFF</div>
                              <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
                                Auto on ₹1500+ Bulk Boxes
                              </div>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* 2-Column Product Grid */}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                          <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 800 }}>Fresh Kitchen Menu</h2>
                          <span style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600 }}>
                            {filteredProducts.length} items
                          </span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 10 }}>
                          {filteredProducts.map((product, index) => {
                            const qty = cartQtyMap[product.id] || 0;
                            const isSaved = savedIds.includes(product.id);
                            return (
                              <article
                                key={product.id}
                                className="surface-card interactive anim-card"
                                style={{
                                  padding: 11,
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'space-between',
                                  gap: 8,
                                  animationDelay: `${Math.min(index * 45, 280)}ms`,
                                  cursor: 'pointer',
                                }}
                                onClick={() => setSelectedProduct(product)}
                              >
                                <div style={{ position: 'relative' }}>
                                  <img
                                    src={product.imageUrl}
                                    alt={product.name}
                                    style={{
                                      width: '100%',
                                      height: 112,
                                      objectFit: 'contain',
                                      borderRadius: 14,
                                      background: 'var(--surface-soft)',
                                      display: 'block',
                                    }}
                                  />
                                  <button
                                    type="button"
                                    aria-label={isSaved ? 'Remove favorite' : 'Favorite item'}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleToggleSave(product.id);
                                    }}
                                    className={heartPulseId === product.id ? 'anim-heart' : ''}
                                    style={{
                                      position: 'absolute',
                                      top: 6,
                                      right: 6,
                                      width: 32,
                                      height: 32,
                                      borderRadius: '50%',
                                      border: '1px solid var(--border-subtle)',
                                      background: 'rgba(255,255,255,0.92)',
                                      display: 'grid',
                                      placeItems: 'center',
                                      cursor: 'pointer',
                                      color: isSaved ? '#d63b3b' : 'var(--ink-muted)',
                                    }}
                                  >
                                    <Heart size={15} fill={isSaved ? '#d63b3b' : 'none'} />
                                  </button>
                                </div>

                                <div>
                                  <div style={{ fontWeight: 700, fontSize: 14, lineHeight: 1.25 }}>
                                    {product.name}
                                  </div>
                                  <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
                                    {product.weightLabel}
                                  </div>
                                  <div style={{ fontSize: 11, color: 'var(--green-deep)', fontWeight: 600, marginTop: 3 }}>
                                    {product.prepTimeLabel}
                                  </div>
                                </div>

                                <div
                                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <span className="tabular" style={{ fontWeight: 800, fontSize: 15.5 }}>
                                    ₹{product.price.toFixed(0)}
                                  </span>

                                  {qty === 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => handleCartAction(product.id, 'add', 1)}
                                      aria-label={`Add ${product.name} to cart`}
                                      style={{
                                        width: 36,
                                        height: 36,
                                        borderRadius: '50%',
                                        border: 'none',
                                        background: 'var(--green-primary)',
                                        color: '#ffffff',
                                        display: 'grid',
                                        placeItems: 'center',
                                        cursor: 'pointer',
                                        boxShadow: '0 6px 14px -6px rgba(78,138,32,0.75)',
                                      }}
                                    >
                                      <Plus size={17} />
                                    </button>
                                  ) : (
                                    <div
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 4,
                                        background: 'var(--green-pale)',
                                        borderRadius: 999,
                                        padding: '2px 4px',
                                      }}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => handleCartAction(product.id, 'set', qty - 1)}
                                        aria-label="Decrease quantity"
                                        style={miniStepBtn}
                                      >
                                        <Minus size={12} />
                                      </button>
                                      <span className="tabular" style={{ fontSize: 12.5, fontWeight: 800, padding: '0 3px' }}>
                                        {qty}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleCartAction(product.id, 'add', 1)}
                                        aria-label="Increase quantity"
                                        style={{ ...miniStepBtn, background: 'var(--green-primary)', color: '#fff' }}
                                      >
                                        <Plus size={12} />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'saved' && (
                    <div className="anim-screen" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Saved Favourites</h1>
                      {savedProducts.length === 0 ? (
                        <div className="surface-card" style={{ padding: 26, textAlign: 'center', display: 'grid', gap: 10 }}>
                          <Heart size={30} color="#76866d" style={{ margin: '0 auto' }} />
                          <div style={{ fontWeight: 700 }}>No saved items yet</div>
                          <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                            Tap the heart icon on any sweet or gift box to keep it ready for festivals.
                          </div>
                          <button type="button" onClick={() => setActiveTab('home')} className="pill-btn pill-btn-primary">
                            Browse Menu
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'grid', gap: 10 }}>
                          {savedProducts.map((product) => (
                            <div
                              key={product.id}
                              className="surface-card"
                              style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 12 }}
                            >
                              <img
                                src={product.imageUrl}
                                alt={product.name}
                                style={{ width: 62, height: 62, borderRadius: 14, objectFit: 'contain', background: 'var(--surface-soft)' }}
                              />
                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 700, fontSize: 14.5 }}>{product.name}</div>
                                <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                                  {product.weightLabel} · ₹{product.price.toFixed(0)}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCartAction(product.id, 'add', 1)}
                                className="pill-btn pill-btn-primary"
                                style={{ minHeight: 38, padding: '0 14px', fontSize: 12.5 }}
                              >
                                Add
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'cart' && (
                    <div className="anim-screen" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Cart &amp; UPI Checkout</h1>
                      {cart.items.length === 0 ? (
                        <div className="surface-card" style={{ padding: 26, textAlign: 'center', display: 'grid', gap: 10 }}>
                          <ShoppingBag size={30} color="#76866d" style={{ margin: '0 auto' }} />
                          <div style={{ fontWeight: 700 }}>Your Maati Ka basket is empty</div>
                          <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                            Add fresh Maharashtrian sweets, faral, or festive gift boxes to generate your UPI QR and thermal bill.
                          </div>
                          <button type="button" onClick={() => setActiveTab('home')} className="pill-btn pill-btn-primary">
                            Explore Sweets &amp; Snacks
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={handlePlaceOrder} style={{ display: 'grid', gap: 14 }}>
                          <div className="surface-card" style={{ padding: 14, display: 'grid', gap: 12 }}>
                            {cart.items.map((item) => (
                              <div
                                key={item.id}
                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                                  <img
                                    src={item.product.imageUrl}
                                    alt={item.product.name}
                                    style={{ width: 48, height: 48, borderRadius: 12, objectFit: 'contain', background: 'var(--surface-soft)' }}
                                  />
                                  <div style={{ minWidth: 0 }}>
                                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{item.product.name}</div>
                                    <div className="tabular" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                                      ₹{item.product.price.toFixed(0)} · Batch {item.product.batchCode}
                                    </div>
                                  </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <div
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 4,
                                      background: 'var(--green-pale)',
                                      borderRadius: 999,
                                      padding: '3px 5px',
                                    }}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => handleCartAction(item.product.id, 'set', item.quantity - 1)}
                                      style={miniStepBtn}
                                    >
                                      <Minus size={12} />
                                    </button>
                                    <span className="tabular" style={{ fontWeight: 800, fontSize: 12.5, padding: '0 4px' }}>
                                      {item.quantity}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleCartAction(item.product.id, 'add', 1)}
                                      style={{ ...miniStepBtn, background: 'var(--green-primary)', color: '#fff' }}
                                    >
                                      <Plus size={12} />
                                    </button>
                                  </div>
                                  <span className="tabular" style={{ fontWeight: 800, fontSize: 13.5, minWidth: 48, textAlign: 'right' }}>
                                    ₹{item.lineTotal.toFixed(0)}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="surface-card" style={{ padding: 14, display: 'grid', gap: 10 }}>
                            <input
                              value={promoCode}
                              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                              placeholder="Promo / Gift code (e.g. FARAL15)"
                              style={{ ...cleanInput, border: '1px solid var(--border-subtle)', borderRadius: 12, padding: '9px 12px', fontSize: 13 }}
                            />

                            {cart.subtotal >= 1500 && (
                              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--green-deep)' }}>
                                <Sparkles size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                                Bulk Order Offer (12% OFF on ₹1500+) applied automatically!
                              </div>
                            )}

                            {isThirdOrderLoyalty && (
                              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--green-deep)' }}>
                                <Sparkles size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                                3rd Order Loyalty Coupon (10% OFF) auto-applied!
                              </div>
                            )}
                          </div>

                          <div className="surface-card" style={{ padding: 14, display: 'grid', gap: 9 }}>
                            <input
                              required
                              value={checkoutName}
                              onChange={(e) => setCheckoutName(e.target.value)}
                              placeholder="Recipient Name"
                              style={fieldBox}
                            />
                            <input
                              required
                              value={checkoutPhone}
                              onChange={(e) => setCheckoutPhone(e.target.value)}
                              placeholder="Phone Number"
                              style={fieldBox}
                            />
                            <input
                              required
                              value={checkoutAddress}
                              onChange={(e) => setCheckoutAddress(e.target.value)}
                              placeholder="Indore Delivery Address"
                              style={fieldBox}
                            />
                            <input
                              value={checkoutNotes}
                              onChange={(e) => setCheckoutNotes(e.target.value)}
                              placeholder="Gift message / office note (optional)"
                              style={fieldBox}
                            />

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, paddingTop: 2 }}>
                              <button
                                type="button"
                                onClick={() => setPaymentMethod('UPI_QR')}
                                className={`pill-btn ${paymentMethod === 'UPI_QR' ? 'pill-btn-primary' : 'pill-btn-outline'}`}
                                style={{ minHeight: 38, fontSize: 12.5 }}
                              >
                                Dynamic UPI QR
                              </button>
                              <button
                                type="button"
                                onClick={() => setPaymentMethod('COD')}
                                className={`pill-btn ${paymentMethod === 'COD' ? 'pill-btn-primary' : 'pill-btn-outline'}`}
                                style={{ minHeight: 38, fontSize: 12.5 }}
                              >
                                Cash on Delivery
                              </button>
                            </div>
                          </div>

                          <div className="surface-card" style={{ padding: 14, display: 'grid', gap: 6, fontSize: 13.5 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span>Subtotal</span>
                              <span className="tabular">₹{checkoutPreview.subtotal.toFixed(2)}</span>
                            </div>
                            {checkoutPreview.discountAmount > 0 && (
                              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--green-deep)', fontWeight: 700 }}>
                                <span>{checkoutPreview.discountLabel}</span>
                                <span className="tabular">-₹{checkoutPreview.discountAmount.toFixed(2)}</span>
                              </div>
                            )}
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span>GST (5% · CGST 2.5% + SGST 2.5%)</span>
                              <span className="tabular">₹{checkoutPreview.gstAmount.toFixed(2)}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span>Delivery {checkoutPreview.deliveryFee === 0 ? '(Free ₹499+)' : ''}</span>
                              <span className="tabular">₹{checkoutPreview.deliveryFee.toFixed(2)}</span>
                            </div>
                            <div
                              style={{
                                borderTop: '1px solid var(--border-subtle)',
                                paddingTop: 8,
                                marginTop: 4,
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontWeight: 800,
                                fontSize: 16,
                              }}
                            >
                              <span>Payable Total</span>
                              <span className="tabular">₹{checkoutPreview.total.toFixed(2)}</span>
                            </div>
                          </div>

                          {checkoutError && (
                            <div style={{ fontSize: 12.5, color: 'var(--danger)', fontWeight: 600 }}>
                              {checkoutError}
                            </div>
                          )}

                          <button type="submit" className="pill-btn pill-btn-primary" disabled={placingOrder}>
                            {placingOrder
                              ? 'Generating Order & Bill...'
                              : paymentMethod === 'UPI_QR'
                                ? `Generate Dynamic UPI QR (₹${checkoutPreview.total.toFixed(0)})`
                                : `Place COD Order (₹${checkoutPreview.total.toFixed(0)})`}
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  {activeTab === 'offers' && (
                    <div className="anim-screen" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Maati Ka Offers &amp; Coupons</h1>

                      <div
                        className="hero-gradient"
                        style={{ borderRadius: 20, padding: 14, display: 'grid', gap: 4 }}
                      >
                        <div style={{ fontWeight: 800, fontSize: 14.5 }}>
                          {isThirdOrderLoyalty
                            ? '3rd Order Temporary Loyalty Coupon Unlocked!'
                            : `Place ${3 - (activeOrdersCount % 3)} more order(s) to unlock 3rd Order Coupon`}
                        </div>
                        <div style={{ fontSize: 12.5, opacity: 0.92 }}>
                          Completed orders: {activeOrdersCount} · Code THIRD10 applies automatically on every 3rd order.
                        </div>
                      </div>

                      {offers.map((offer) => (
                        <div key={offer.id} className="surface-card" style={{ padding: 16, display: 'grid', gap: 8 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span
                              style={{
                                background: 'var(--green-pale)',
                                color: 'var(--green-deep)',
                                padding: '4px 10px',
                                borderRadius: 999,
                                fontSize: 11.5,
                                fontWeight: 800,
                              }}
                            >
                              {offer.badgeText}
                            </span>
                            <span className="tabular" style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 12.5 }}>
                              {offer.code}
                            </span>
                          </div>
                          <div style={{ fontWeight: 800, fontSize: 16 }}>{offer.title}</div>
                          <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>{offer.subtitle}</div>
                          <button
                            type="button"
                            onClick={() => {
                              setPromoCode(
                                offer.offerType === 'THIRD_ORDER_LOYALTY' || offer.offerType === 'BULK_OFFICE'
                                  ? ''
                                  : offer.code
                              );
                              setActiveTab('cart');
                              showToast(
                                offer.offerType === 'BULK_OFFICE'
                                  ? 'Auto-applies on orders of Rs. 1500+'
                                  : `Applied ${offer.code}`
                              );
                            }}
                            className="pill-btn pill-btn-soft"
                            style={{ minHeight: 38, width: 'fit-content', fontSize: 12.5 }}
                          >
                            Apply in Cart
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'profile' && (
                    <div className="anim-screen" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div className="surface-card" style={{ padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 17 }}>{user?.fullName || 'Guest User'}</div>
                          <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>{user?.email || 'Not signed in'}</div>
                          <div style={{ fontSize: 12, color: 'var(--green-deep)', fontWeight: 700, marginTop: 4 }}>
                            <ShieldCheck size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                            Loyalty Progress: {activeOrdersCount % 3}/3 orders
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleLogout}
                          aria-label="Log out"
                          className="pill-btn pill-btn-outline"
                          style={{ minHeight: 38, padding: '0 12px', fontSize: 12.5 }}
                        >
                          <LogOut size={15} />
                          Log Out
                        </button>
                      </div>

                      <div>
                        <h2 style={{ margin: '0 0 10px', fontSize: 16.5, fontWeight: 800 }}>
                          Orders, Live Tracking &amp; Bills ({orders.length})
                        </h2>
                        {orders.length === 0 ? (
                          <div className="surface-card" style={{ padding: 18, fontSize: 13, color: 'var(--ink-secondary)' }}>
                            No orders placed yet. Checkout from your Cart to inspect live tracking, dynamic UPI QR, and Thermal PDF bills.
                          </div>
                        ) : (
                          <div style={{ display: 'grid', gap: 10 }}>
                            {orders.map((order) => {
                              const isDelivered = order.orderStatus === 'DELIVERED';
                              const isCancelled = order.orderStatus === 'CANCELLED';
                              const isClosed = isDelivered || isCancelled;
                              const badgeLabel = isDelivered
                                ? 'Completed'
                                : isCancelled
                                  ? 'Cancelled'
                                  : order.paymentStatus === 'PAID_VERIFIED'
                                    ? 'Paid'
                                    : 'Pending';
                              const badgeBg =
                                isDelivered || order.paymentStatus === 'PAID_VERIFIED'
                                  ? 'var(--green-pale)'
                                  : isCancelled
                                    ? '#fde7e4'
                                    : 'var(--saffron-soft)';
                              const badgeColor =
                                isDelivered || order.paymentStatus === 'PAID_VERIFIED'
                                  ? 'var(--green-deep)'
                                  : isCancelled
                                    ? '#942318'
                                    : '#8f4f06';
                              return (
                                <div key={order.id} className="surface-card" style={{ padding: 14, display: 'grid', gap: 10 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                      <div style={{ fontWeight: 800, fontSize: 14.5 }}>{order.orderNumber}</div>
                                      <div className="tabular" style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                                        ₹{order.totalAmount.toFixed(2)} · {isDelivered ? 'Delivered' : isCancelled ? 'Cancelled' : order.orderStatus}
                                      </div>
                                    </div>
                                    <span
                                      style={{
                                        fontSize: 11,
                                        fontWeight: 700,
                                        padding: '4px 9px',
                                        borderRadius: 999,
                                        background: badgeBg,
                                        color: badgeColor,
                                      }}
                                    >
                                      {badgeLabel}
                                    </span>
                                  </div>

                                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                    {!isClosed && (
                                      <button
                                        type="button"
                                        onClick={() => setTrackingOrder(order)}
                                        className="pill-btn pill-btn-soft"
                                        style={{ flex: 1, minHeight: 38, fontSize: 12, padding: '0 10px' }}
                                      >
                                        <Bike size={14} />
                                        Track Live
                                      </button>
                                    )}
                                    {!isClosed && order.paymentStatus !== 'PAID_VERIFIED' && (
                                      <button
                                        type="button"
                                        onClick={() => setActiveOrderModal(order)}
                                        className="pill-btn pill-btn-outline"
                                        style={{ flex: 1, minHeight: 38, fontSize: 12, padding: '0 10px' }}
                                      >
                                        <PackageCheck size={14} />
                                        UPI QR
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => downloadThermalReceiptPdf(order)}
                                      className="pill-btn pill-btn-primary"
                                      style={{ flex: 1, minHeight: 38, fontSize: 12, padding: '0 10px' }}
                                    >
                                      <Receipt size={14} />
                                      {isDelivered ? 'Print Bill PDF' : 'Bill PDF'}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* 5-Tab Bottom Navigation Bar */}
                <nav className="bottom-nav" aria-label="Main navigation">
                  {(
                    [
                      ['home', 'Home', Home],
                      ['saved', 'Saved', Heart],
                      ['cart', 'Cart', ShoppingBag],
                      ['offers', 'Offers', Tag],
                      ['profile', 'Profile', UserIcon],
                    ] as [TabKey, string, typeof Home][]
                  ).map(([key, label, Icon]) => {
                    const active = activeTab === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveTab(key)}
                        className={`bottom-nav-btn ${active ? 'active' : ''}`}
                      >
                        <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
                        <span>{label}</span>
                        {key === 'cart' && cart.totalUnits > 0 && (
                          <span
                            className={badgePulse ? 'anim-badge' : ''}
                            style={{
                              position: 'absolute',
                              top: 4,
                              right: 12,
                              minWidth: 18,
                              height: 18,
                              padding: '0 5px',
                              borderRadius: 999,
                              background: 'var(--green-primary)',
                              color: '#ffffff',
                              fontSize: 10.5,
                              fontWeight: 800,
                              display: 'grid',
                              placeItems: 'center',
                            }}
                          >
                            {cart.totalUnits}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </>
            )}
          </div>
        )}
      </main>

      {selectedProduct && (
        <ProductDetailSheet
          product={selectedProduct}
          quantityInCart={cartQtyMap[selectedProduct.id] || 0}
          isSaved={savedIds.includes(selectedProduct.id)}
          onToggleSave={() => handleToggleSave(selectedProduct.id)}
          onAdd={() => handleCartAction(selectedProduct.id, 'add', 1)}
          onChangeQty={(qty) => handleCartAction(selectedProduct.id, 'set', qty)}
          onClose={() => setSelectedProduct(null)}
        />
      )}

      {activeOrderModal && (
        <UpiQrModal
          order={activeOrderModal}
          onConfirmUpi={handleConfirmUpi}
          onClose={() => setActiveOrderModal(null)}
        />
      )}

      {trackingOrder && (
        <DeliveryTrackerModal
          order={trackingOrder}
          onSubmitFeedback={handleSubmitFeedback}
          onClose={() => setTrackingOrder(null)}
        />
      )}
    </div>
  );
}

const iconInputWrap: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '10px 14px',
  borderRadius: 16,
  border: '1px solid var(--border-subtle)',
  background: 'var(--surface-soft)',
};

const cleanInput: React.CSSProperties = {
  border: 'none',
  background: 'transparent',
  width: '100%',
  fontSize: 14,
  color: 'var(--ink)',
  outline: 'none',
};

const fieldBox: React.CSSProperties = {
  padding: '10px 12px',
  borderRadius: 12,
  border: '1px solid var(--border-subtle)',
  fontSize: 13.5,
  background: 'var(--surface-soft)',
  width: '100%',
};

const miniStepBtn: React.CSSProperties = {
  width: 26,
  height: 26,
  borderRadius: '50%',
  border: 'none',
  background: '#ffffff',
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
};

export default App;
