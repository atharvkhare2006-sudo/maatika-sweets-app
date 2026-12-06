import { useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Download,
  Edit3,
  Package,
  Plus,
  Receipt,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import type {
  AdminAnalytics,
  DeliveryMode,
  Offer,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
} from '../types';
import { downloadThermalReceiptPdf } from '../lib/receiptPdf';
import { downloadAdminAnalyticsPdf } from '../lib/analyticsPdf';
import { generateBatchCode } from '../lib/api';

interface AdminDashboardProps {
  products: Product[];
  offers: Offer[];
  orders: Order[];
  analytics: AdminAnalytics;
  liveBackend: boolean;
  onSaveProduct: (product: Omit<Product, 'id'>, existingId?: number) => Promise<void>;
  onDeleteProduct: (id: number) => Promise<void>;
  onSuggestCopy: (
    name: string,
    category: ProductCategory,
    festivalTag: string,
    weightLabel: string
  ) => Promise<string>;
  onCreateOffer: (offer: Omit<Offer, 'id'>) => Promise<void>;
  onToggleOffer: (offer: Offer) => Promise<void>;
  onDeleteOffer: (id: number) => Promise<void>;
  onUpdateOrderStatus: (orderId: number, status: OrderStatus) => Promise<void>;
  onRefresh: () => Promise<void>;
  onSwitchToMobile: () => void;
}

const EMPTY_FORM: Omit<Product, 'id'> = {
  slug: '',
  name: '',
  category: 'SWEETS',
  festivalTag: 'Festive Special',
  description: '',
  weightLabel: '250g Sealed',
  price: 250,
  deliveryMode: 'COURIER_READY',
  prepTimeLabel: '14-day Shelf Life',
  batchCode: '',
  fssaiBadge: 'Sealed Kitchen Pack',
  imageUrl: '/images/gift-box.jpg',
  popular: true,
  available: true,
  stockPacks: 40,
};

const EMPTY_OFFER: Omit<Offer, 'id'> = {
  code: '',
  title: '',
  subtitle: '',
  badgeText: 'GIFT 15%',
  discountPercent: 15,
  minOrderAmount: 300,
  offerType: 'PROMO_CODE',
  active: true,
};

const ORDER_STATUSES: OrderStatus[] = [
  'PLACED',
  'PREPARING',
  'PACKED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image canvas unavailable'));
          return;
        }
        ctx.fillStyle = '#F7F9F4';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Unable to read image'));
    reader.readAsDataURL(file);
  });
}

export function AdminDashboard({
  products,
  offers,
  orders,
  analytics,
  liveBackend,
  onSaveProduct,
  onDeleteProduct,
  onSuggestCopy,
  onCreateOffer,
  onToggleOffer,
  onDeleteOffer,
  onUpdateOrderStatus,
  onRefresh,
  onSwitchToMobile,
}: AdminDashboardProps) {
  const [section, setSection] = useState<'products' | 'orders' | 'offers' | 'insights'>('products');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Omit<Product, 'id'>>(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copyLoading, setCopyLoading] = useState(false);
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [offerForm, setOfferForm] = useState<Omit<Offer, 'id'>>(EMPTY_OFFER);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [feedback, setFeedback] = useState('');

  const totalRevenue = orders
    .filter((o) => o.orderStatus !== 'CANCELLED')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const lowStockCount = products.filter((p) => p.stockPacks <= 15).length;

  const startCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, batchCode: generateBatchCode('Maati Ka') });
    setShowForm(true);
    setFeedback('');
  };

  const startEdit = (product: Product) => {
    setEditingId(product.id);
    const { id: _id, ...rest } = product;
    setForm(rest);
    setShowForm(true);
    setFeedback('');
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setForm((prev) => ({ ...prev, imageUrl: dataUrl }));
      setFeedback('Photo uploaded and optimized cleanly.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to upload photo');
    }
  };

  const handleSuggestCopy = async () => {
    if (!form.name.trim()) {
      setFeedback('Enter a product name first to generate copy.');
      return;
    }
    setCopyLoading(true);
    try {
      const suggestion = await onSuggestCopy(
        form.name,
        form.category,
        form.festivalTag,
        form.weightLabel
      );
      setForm((prev) => ({ ...prev, description: suggestion }));
    } finally {
      setCopyLoading(false);
    }
  };

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      const slug =
        form.slug.trim() ||
        form.name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
      const batchCode = form.batchCode.trim() || generateBatchCode(form.name);
      await onSaveProduct({ ...form, slug, batchCode }, editingId ?? undefined);
      setShowForm(false);
      setEditingId(null);
      setFeedback('Catalog updated instantly & synced with customer app.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save item');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateOfferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreateOffer({
        ...offerForm,
        code: offerForm.code.trim().toUpperCase(),
        badgeText: offerForm.badgeText.trim() || `${offerForm.discountPercent}% OFF`,
      });
      setOfferForm(EMPTY_OFFER);
      setShowOfferForm(false);
      setFeedback('Custom gift/promo code created and live in Customer App.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not create promo code');
    } finally {
      setSaving(false);
    }
  };

  const handleExportReport = async () => {
    setExportingPdf(true);
    try {
      await downloadAdminAnalyticsPdf(products, orders, offers, analytics);
      setFeedback('Business & Analytics PDF downloaded.');
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="admin-shell anim-screen">
      <div
        className="surface-card"
        style={{
          padding: 20,
          marginBottom: 18,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>
            Maati Ka Founder Admin Console
          </h1>
          <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)', marginTop: 4 }}>
            Instant catalog updates, auto-batch codes, live dispatch, and 1-click business PDF analytics.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              padding: '6px 12px',
              borderRadius: 999,
              background: liveBackend ? 'var(--green-pale)' : 'var(--saffron-soft)',
              color: liveBackend ? 'var(--green-deep)' : '#8f4f06',
            }}
          >
            {liveBackend ? 'Connected: Spring Boot API' : 'Offline Preview Mode'}
          </span>

          <button
            type="button"
            onClick={handleExportReport}
            disabled={exportingPdf}
            className="pill-btn pill-btn-primary"
            style={{ minHeight: 40, fontSize: 13 }}
          >
            <Download size={15} />
            {exportingPdf ? 'Generating PDF...' : '1-Click Business PDF'}
          </button>

          <button type="button" onClick={onRefresh} className="pill-btn pill-btn-outline" style={{ minHeight: 40 }}>
            <RefreshCw size={15} />
            Sync
          </button>

          <button
            type="button"
            onClick={onSwitchToMobile}
            className="pill-btn pill-btn-soft"
            style={{ minHeight: 40 }}
          >
            Customer App View
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 14,
          marginBottom: 18,
        }}
      >
        <div className="surface-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ink-secondary)', fontSize: 13 }}>
            <TrendingUp size={16} color="#4e8a20" />
            Total Sales Volume
          </div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>
            ₹{totalRevenue.toFixed(2)}
          </div>
        </div>

        <div className="surface-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ink-secondary)', fontSize: 13 }}>
            <Receipt size={16} color="#4e8a20" />
            Orders &amp; Delivery Rate
          </div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>
            {orders.length} ({analytics.onTimeRatePct}%)
          </div>
        </div>

        <div className="surface-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ink-secondary)', fontSize: 13 }}>
            <Package size={16} color="#4e8a20" />
            Menu Products
          </div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>
            {products.length}
          </div>
        </div>

        <div className="surface-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ink-secondary)', fontSize: 13 }}>
            <ShieldAlert size={16} color="#d97e1c" />
            Low Stock Batches
          </div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>
            {lowStockCount}
          </div>
        </div>
      </div>

      {feedback && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'var(--green-pale)',
            color: 'var(--green-deep)',
            padding: '10px 14px',
            borderRadius: 14,
            fontSize: 13.5,
            fontWeight: 600,
            marginBottom: 14,
          }}
        >
          <CheckCircle2 size={16} />
          {feedback}
        </div>
      )}

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setSection('products')}
          className={`pill-btn ${section === 'products' ? 'pill-btn-primary' : 'pill-btn-outline'}`}
        >
          <Package size={16} />
          Products &amp; Pricing ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('orders')}
          className={`pill-btn ${section === 'orders' ? 'pill-btn-primary' : 'pill-btn-outline'}`}
        >
          <Receipt size={16} />
          Orders &amp; Dispatch ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('offers')}
          className={`pill-btn ${section === 'offers' ? 'pill-btn-primary' : 'pill-btn-outline'}`}
        >
          <Tag size={16} />
          Offers &amp; Gift Codes ({offers.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('insights')}
          className={`pill-btn ${section === 'insights' ? 'pill-btn-primary' : 'pill-btn-outline'}`}
        >
          <BarChart3 size={16} />
          Analytics &amp; AI Insights
        </button>
      </div>

      {section === 'products' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Catalog &amp; Batch Inventory</h2>
            <button type="button" onClick={startCreate} className="pill-btn pill-btn-primary">
              <Plus size={16} />
              Add Sweet / Box
            </button>
          </div>

          {showForm && (
            <form
              onSubmit={handleSubmitProduct}
              className="surface-card anim-sheet"
              style={{ padding: 20, display: 'grid', gap: 14 }}
            >
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                {editingId ? 'Edit Product' : 'Add New Maati Ka Product'}
              </h3>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                  gap: 12,
                }}
              >
                <label style={labelStyle}>
                  Product Name
                  <input
                    required
                    value={form.name}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name: nextName,
                        batchCode: editingId ? prev.batchCode : generateBatchCode(nextName || 'Maati Ka'),
                      }));
                    }}
                    style={inputStyle}
                    placeholder="e.g. Besan Ladoo"
                  />
                </label>

                <label style={labelStyle}>
                  Category
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as ProductCategory })}
                    style={inputStyle}
                  >
                    <option value="SWEETS">Sweets</option>
                    <option value="SNACKS">Snacks</option>
                    <option value="GIFT_BOXES">Gift Boxes</option>
                  </select>
                </label>

                <label style={labelStyle}>
                  Price (Rs.)
                  <input
                    required
                    type="number"
                    min={1}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    style={inputStyle}
                  />
                </label>

                <label style={labelStyle}>
                  Weight / Pack Size
                  <input
                    required
                    value={form.weightLabel}
                    onChange={(e) => setForm({ ...form, weightLabel: e.target.value })}
                    style={inputStyle}
                  />
                </label>

                <label style={labelStyle}>
                  Festival / Occasion Tag
                  <input
                    required
                    value={form.festivalTag}
                    onChange={(e) => setForm({ ...form, festivalTag: e.target.value })}
                    style={inputStyle}
                  />
                </label>

                <label style={labelStyle}>
                  Unique Batch Code (Auto-Generated)
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      required
                      value={form.batchCode}
                      onChange={(e) => setForm({ ...form, batchCode: e.target.value.toUpperCase() })}
                      style={inputStyle}
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, batchCode: generateBatchCode(form.name || 'MK') })}
                      className="pill-btn pill-btn-soft"
                      style={{ minHeight: 38, padding: '0 10px', fontSize: 11.5 }}
                    >
                      New
                    </button>
                  </div>
                </label>

                <label style={labelStyle}>
                  Delivery Mode
                  <select
                    value={form.deliveryMode}
                    onChange={(e) => setForm({ ...form, deliveryMode: e.target.value as DeliveryMode })}
                    style={inputStyle}
                  >
                    <option value="LOCAL_FRESH">Local Fresh (Indore)</option>
                    <option value="COURIER_READY">Courier Ready</option>
                  </select>
                </label>

                <label style={labelStyle}>
                  Stock Packs
                  <input
                    required
                    type="number"
                    min={0}
                    value={form.stockPacks}
                    onChange={(e) => setForm({ ...form, stockPacks: Number(e.target.value) })}
                    style={inputStyle}
                  />
                </label>

                <label style={labelStyle}>
                  Prep / Shelf Life Label
                  <input
                    required
                    value={form.prepTimeLabel}
                    onChange={(e) => setForm({ ...form, prepTimeLabel: e.target.value })}
                    style={inputStyle}
                  />
                </label>

                <label style={labelStyle}>
                  Preset Studio Photo
                  <select
                    value={form.imageUrl.startsWith('data:') ? 'CUSTOM' : form.imageUrl}
                    onChange={(e) => {
                      if (e.target.value !== 'CUSTOM') {
                        setForm({ ...form, imageUrl: e.target.value });
                      }
                    }}
                    style={inputStyle}
                  >
                    {form.imageUrl.startsWith('data:') && <option value="CUSTOM">Uploaded Custom Photo</option>}
                    <option value="/images/puran-poli.jpg">Puran Poli</option>
                    <option value="/images/modak.jpg">Modak</option>
                    <option value="/images/anarse.jpg">Anarse</option>
                    <option value="/images/chakli.jpg">Chakli</option>
                    <option value="/images/shankarpali.jpg">Shankarpali</option>
                    <option value="/images/bhakarwadi.jpg">Bhakarwadi</option>
                    <option value="/images/faral-box.jpg">Diwali Faral Box</option>
                    <option value="/images/gift-box.jpg">Maharashtra Gift Box</option>
                  </select>
                </label>
              </div>

              {/* Custom Image Upload */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  flexWrap: 'wrap',
                  padding: 12,
                  borderRadius: 14,
                  background: 'var(--surface-soft)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <img
                  src={form.imageUrl}
                  alt="Preview"
                  style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover', background: '#fff' }}
                />
                <div style={{ display: 'grid', gap: 4 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700 }}>Upload Real Photo (Optional)</div>
                  <label
                    className="pill-btn pill-btn-outline"
                    style={{ minHeight: 36, fontSize: 12.5, padding: '0 14px', width: 'fit-content' }}
                  >
                    <Upload size={14} />
                    Choose Photo File
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFile}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
              </div>

              <label style={labelStyle}>
                <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Description</span>
                  <button
                    type="button"
                    onClick={handleSuggestCopy}
                    disabled={copyLoading}
                    className="pill-btn pill-btn-soft"
                    style={{ minHeight: 30, fontSize: 11.5, padding: '0 10px' }}
                  >
                    <Sparkles size={13} />
                    {copyLoading ? 'Writing...' : 'Auto-Write Copy'}
                  </button>
                </span>
                <textarea
                  required
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  style={inputStyle}
                />
              </label>

              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={form.available}
                    onChange={(e) => setForm({ ...form, available: e.target.checked })}
                  />
                  Visible in Customer App
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={form.popular}
                    onChange={(e) => setForm({ ...form, popular: e.target.checked })}
                  />
                  Featured in Popular Strip
                </label>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="pill-btn pill-btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Update Product' : 'Create Product'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="pill-btn pill-btn-outline"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
              gap: 14,
            }}
          >
            {products.map((product) => (
              <div key={product.id} className="surface-card" style={{ padding: 14, display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 14,
                      objectFit: 'contain',
                      background: 'var(--surface-soft)',
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{product.name}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                      {product.weightLabel} · {product.batchCode}
                    </div>
                    <div className="tabular" style={{ fontWeight: 800, color: 'var(--green-deep)', marginTop: 2 }}>
                      ₹{product.price.toFixed(0)} · Stock: {product.stockPacks}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: product.available ? 'var(--green-pale)' : '#fde7e4',
                      color: product.available ? 'var(--green-deep)' : '#942318',
                    }}
                  >
                    {product.available ? 'Live' : 'Hidden'}
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => startEdit(product)}
                      className="pill-btn pill-btn-soft"
                      style={{ minHeight: 36, padding: '0 12px', fontSize: 12.5 }}
                    >
                      <Edit3 size={14} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProduct(product.id)}
                      aria-label={`Delete ${product.name}`}
                      className="pill-btn pill-btn-outline"
                      style={{ minHeight: 36, padding: '0 10px', color: 'var(--danger)' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'orders' && (
        <div style={{ display: 'grid', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Customer &amp; Live Dispatch Desk</h2>
          {orders.length === 0 ? (
            <div className="surface-card" style={{ padding: 24, textAlign: 'center', color: 'var(--ink-secondary)' }}>
              No orders placed yet. Place an order from the Customer App to test live dispatch tracking &amp; PDF billing.
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="surface-card"
                style={{
                  padding: 16,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                }}
              >
                <div style={{ minWidth: 220 }}>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>
                    {order.orderNumber} · ₹{order.totalAmount.toFixed(2)}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 2 }}>
                    {order.customerName} ({order.customerPhone}) · {order.deliveryAddress}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 3 }}>
                    {order.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}
                    {order.deliveryBoyName ? ` · Rider: ${order.deliveryBoyName}` : ''}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <select
                    value={order.orderStatus}
                    onChange={(e) => onUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                    style={{ ...inputStyle, width: 'auto', minHeight: 38, padding: '6px 12px' }}
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => downloadThermalReceiptPdf(order)}
                    className="pill-btn pill-btn-soft"
                    style={{ minHeight: 38, fontSize: 12.5, padding: '0 14px' }}
                  >
                    <Receipt size={14} />
                    Bill PDF
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {section === 'offers' && (
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Offers &amp; Custom Gift Codes</h2>
            <button
              type="button"
              onClick={() => setShowOfferForm(!showOfferForm)}
              className="pill-btn pill-btn-primary"
            >
              <Plus size={16} />
              Add Custom Gift Code
            </button>
          </div>

          {showOfferForm && (
            <form
              onSubmit={handleCreateOfferSubmit}
              className="surface-card anim-sheet"
              style={{ padding: 18, display: 'grid', gap: 12 }}
            >
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Create Custom Gift / Promo Code</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                <label style={labelStyle}>
                  Gift / Coupon Code
                  <input
                    required
                    value={offerForm.code}
                    onChange={(e) => setOfferForm({ ...offerForm, code: e.target.value.toUpperCase() })}
                    placeholder="e.g. MAATI20"
                    style={inputStyle}
                  />
                </label>
                <label style={labelStyle}>
                  Offer Title
                  <input
                    required
                    value={offerForm.title}
                    onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                    placeholder="e.g. Festive Gift Box Voucher"
                    style={inputStyle}
                  />
                </label>
                <label style={labelStyle}>
                  Discount %
                  <input
                    required
                    type="number"
                    min={1}
                    max={80}
                    value={offerForm.discountPercent}
                    onChange={(e) => setOfferForm({ ...offerForm, discountPercent: Number(e.target.value) })}
                    style={inputStyle}
                  />
                </label>
                <label style={labelStyle}>
                  Minimum Order (Rs.)
                  <input
                    required
                    type="number"
                    min={0}
                    value={offerForm.minOrderAmount}
                    onChange={(e) => setOfferForm({ ...offerForm, minOrderAmount: Number(e.target.value) })}
                    style={inputStyle}
                  />
                </label>
                <label style={labelStyle}>
                  Badge Label
                  <input
                    required
                    value={offerForm.badgeText}
                    onChange={(e) => setOfferForm({ ...offerForm, badgeText: e.target.value.toUpperCase() })}
                    placeholder="e.g. GIFT 20%"
                    style={inputStyle}
                  />
                </label>
              </div>
              <label style={labelStyle}>
                Description
                <input
                  required
                  value={offerForm.subtitle}
                  onChange={(e) => setOfferForm({ ...offerForm, subtitle: e.target.value })}
                  placeholder="Share with family or corporate clients"
                  style={inputStyle}
                />
              </label>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="pill-btn pill-btn-primary" disabled={saving}>
                  Save Gift Code
                </button>
                <button type="button" onClick={() => setShowOfferForm(false)} className="pill-btn pill-btn-outline">
                  Cancel
                </button>
              </div>
            </form>
          )}

          {offers.map((offer) => (
            <div
              key={offer.id}
              className="surface-card"
              style={{
                padding: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: 15 }}>
                  {offer.code} — {offer.title} ({offer.discountPercent}% OFF)
                </div>
                <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 2 }}>
                  {offer.subtitle} (Min ₹{offer.minOrderAmount})
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => onToggleOffer(offer)}
                  className={`pill-btn ${offer.active ? 'pill-btn-primary' : 'pill-btn-outline'}`}
                  style={{ minHeight: 38, fontSize: 12.5 }}
                >
                  {offer.active ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteOffer(offer.id)}
                  aria-label={`Delete ${offer.code}`}
                  className="pill-btn pill-btn-outline"
                  style={{ minHeight: 38, padding: '0 10px', color: 'var(--danger)' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'insights' && (
        <div style={{ display: 'grid', gap: 16 }}>
          {/* Delivery Performance Analytics */}
          <div className="surface-card" style={{ padding: 18, display: 'grid', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Delivery Performance Analytics</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
              <div style={miniMetric}>
                <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>Delivered Orders</div>
                <div className="tabular" style={{ fontSize: 20, fontWeight: 800 }}>{analytics.deliveredOrders}</div>
              </div>
              <div style={miniMetric}>
                <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>Active Riders Out</div>
                <div className="tabular" style={{ fontSize: 20, fontWeight: 800 }}>{analytics.outForDeliveryOrders}</div>
              </div>
              <div style={miniMetric}>
                <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>Average ETA</div>
                <div className="tabular" style={{ fontSize: 20, fontWeight: 800 }}>{analytics.avgEtaMinutes} mins</div>
              </div>
              <div style={miniMetric}>
                <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>On-Time Rate</div>
                <div className="tabular" style={{ fontSize: 20, fontWeight: 800 }}>{analytics.onTimeRatePct}%</div>
              </div>
            </div>
          </div>

          {/* Inventory Forecasting */}
          <div className="surface-card" style={{ padding: 18, display: 'grid', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Inventory Forecasting &amp; Reorder Alerts</h2>
            <div style={{ display: 'grid', gap: 8 }}>
              {analytics.inventoryForecasts.map((item) => (
                <div
                  key={item.productId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    borderRadius: 14,
                    background: 'var(--surface-soft)',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{item.productName}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                      Batch {item.batchCode} · Sold: {item.unitsSold} · Stock: {item.stockPacks} packs
                    </div>
                  </div>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      fontSize: 11.5,
                      fontWeight: 700,
                      background:
                        item.alertLevel === 'URGENT'
                          ? '#fde7e4'
                          : item.alertLevel === 'WATCH'
                            ? 'var(--saffron-soft)'
                            : 'var(--green-pale)',
                      color:
                        item.alertLevel === 'URGENT'
                          ? '#942318'
                          : item.alertLevel === 'WATCH'
                            ? '#8f4f06'
                            : 'var(--green-deep)',
                    }}
                  >
                    {item.alertLevel} · ~{item.estimatedDaysLeft}d left
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Customer Segmentation & Automated Promotions */}
          <div className="surface-card" style={{ padding: 18, display: 'grid', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
              Customer Segmentation &amp; Targeted Promotions
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 10 }}>
              {analytics.customerSegments.map((seg) => (
                <div
                  key={seg.segmentName}
                  style={{
                    padding: 14,
                    borderRadius: 16,
                    background: 'var(--surface-soft)',
                    border: '1px solid var(--border-subtle)',
                    display: 'grid',
                    gap: 8,
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: 14 }}>{seg.segmentName}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>{seg.description}</div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--green-deep)' }}>
                    {seg.customerCount} customers · Suggest {seg.suggestedPromoCode} ({seg.suggestedDiscountPercent}% OFF)
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await onCreateOffer({
                        code: seg.suggestedPromoCode,
                        title: `${seg.segmentName} Reward`,
                        subtitle: seg.description,
                        badgeText: `${seg.suggestedDiscountPercent}% OFF`,
                        discountPercent: seg.suggestedDiscountPercent,
                        minOrderAmount: 250,
                        offerType: 'PROMO_CODE',
                        active: true,
                      });
                      setFeedback(`Launched ${seg.suggestedPromoCode} promo for ${seg.segmentName}`);
                    }}
                    className="pill-btn pill-btn-soft"
                    style={{ minHeight: 36, fontSize: 12 }}
                  >
                    Launch {seg.suggestedPromoCode}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Feedback Sentiment Dashboard */}
          <div className="surface-card" style={{ padding: 18, display: 'grid', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Customer Sentiment Dashboard</h2>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ padding: '6px 12px', borderRadius: 999, background: 'var(--green-pale)', color: 'var(--green-deep)', fontWeight: 700, fontSize: 12.5 }}>
                Positive: {analytics.positiveReviews}
              </span>
              <span style={{ padding: '6px 12px', borderRadius: 999, background: 'var(--saffron-soft)', color: '#8f4f06', fontWeight: 700, fontSize: 12.5 }}>
                Neutral: {analytics.neutralReviews}
              </span>
              <span style={{ padding: '6px 12px', borderRadius: 999, background: '#fde7e4', color: '#942318', fontWeight: 700, fontSize: 12.5 }}>
                Needs Attention: {analytics.attentionReviews}
              </span>
            </div>

            {analytics.recentReviews.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                No customer feedback submitted yet. Customers can rate orders directly inside the Live Order Tracker.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                {analytics.recentReviews.map((rev) => (
                  <div
                    key={rev.orderNumber}
                    style={{
                      padding: 12,
                      borderRadius: 14,
                      background: 'var(--surface-soft)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>
                        {rev.customerName} ({rev.orderNumber}) · {rev.rating}/5 Stars
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>{rev.comment}</div>
                    </div>
                    <span style={{ fontWeight: 700, fontSize: 11.5 }}>{rev.sentiment}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: 'grid',
  gap: 5,
  fontSize: 12.5,
  fontWeight: 600,
  color: 'var(--ink-secondary)',
};

const inputStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderRadius: 12,
  border: '1px solid var(--border-subtle)',
  fontSize: 13.5,
  background: '#ffffff',
  width: '100%',
};

const miniMetric: React.CSSProperties = {
  padding: 12,
  borderRadius: 14,
  background: 'var(--surface-soft)',
  border: '1px solid var(--border-subtle)',
};
