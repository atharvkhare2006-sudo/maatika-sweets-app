import { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Package,
  Plus,
  Receipt,
  RefreshCw,
  ShieldAlert,
  Tag,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { DeliveryMode, Offer, Order, OrderStatus, Product, ProductCategory } from '../types';
import { downloadThermalReceiptPdf } from '../lib/receiptPdf';

interface AdminDashboardProps {
  products: Product[];
  offers: Offer[];
  orders: Order[];
  liveBackend: boolean;
  onSaveProduct: (product: Omit<Product, 'id'>, existingId?: number) => Promise<void>;
  onDeleteProduct: (id: number) => Promise<void>;
  onToggleOffer: (offer: Offer) => Promise<void>;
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
  batchCode: 'MK-NEW-101',
  fssaiBadge: 'FSSAI Sealed Pack',
  imageUrl: '/images/gift-box.jpg',
  popular: true,
  available: true,
  stockPacks: 40,
};

const ORDER_STATUSES: OrderStatus[] = [
  'PLACED',
  'PREPARING',
  'PACKED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

export function AdminDashboard({
  products,
  offers,
  orders,
  liveBackend,
  onSaveProduct,
  onDeleteProduct,
  onToggleOffer,
  onUpdateOrderStatus,
  onRefresh,
  onSwitchToMobile,
}: AdminDashboardProps) {
  const [section, setSection] = useState<'products' | 'orders' | 'offers'>('products');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Omit<Product, 'id'>>(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const totalRevenue = orders
    .filter((o) => o.orderStatus !== 'CANCELLED')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const lowStockCount = products.filter((p) => p.stockPacks <= 15).length;

  const startCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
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
      await onSaveProduct({ ...form, slug }, editingId ?? undefined);
      setShowForm(false);
      setEditingId(null);
      setFeedback('Catalog updated and synced with customer app.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save item');
    } finally {
      setSaving(false);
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
            Changes here update MySQL and sync directly to the customer Android app.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span
            style={{
              padding: '6px 12px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 700,
              background: liveBackend ? 'var(--green-pale)' : 'var(--saffron-soft)',
              color: liveBackend ? 'var(--green-deep)' : '#8f4f06',
            }}
          >
            {liveBackend ? 'Connected: Spring Boot + MySQL' : 'Offline Preview Mode'}
          </span>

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
            Total Orders
          </div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>
            {orders.length}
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
          Orders &amp; Bills ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('offers')}
          className={`pill-btn ${section === 'offers' ? 'pill-btn-primary' : 'pill-btn-outline'}`}
        >
          <Tag size={16} />
          Offers &amp; Promos ({offers.length})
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
              style={{ padding: 20, display: 'grid', gap: 12 }}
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
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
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
                  Batch Code
                  <input
                    required
                    value={form.batchCode}
                    onChange={(e) => setForm({ ...form, batchCode: e.target.value })}
                    style={inputStyle}
                  />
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
                  Image Path
                  <select
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    style={inputStyle}
                  >
                    <option value="/images/puran-poli.jpg">Puran Poli</option>
                    <option value="/images/modak.jpg">Modak</option>
                    <option value="/images/anarse.svg">Anarse</option>
                    <option value="/images/chakli.jpg">Chakli</option>
                    <option value="/images/shankarpali.jpg">Shankarpali</option>
                    <option value="/images/bhakarwadi.jpg">Bhakarwadi</option>
                    <option value="/images/faral-box.jpg">Diwali Faral Box</option>
                    <option value="/images/gift-box.jpg">Maharashtra Gift Box</option>
                  </select>
                </label>
              </div>

              <label style={labelStyle}>
                Description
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
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Customer &amp; Bulk Office Orders</h2>
          {orders.length === 0 ? (
            <div className="surface-card" style={{ padding: 24, textAlign: 'center', color: 'var(--ink-secondary)' }}>
              No orders placed yet. Place an order from the Customer App tab to test live dispatch &amp; PDF billing.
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
        <div style={{ display: 'grid', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Festive &amp; Loyalty Offers</h2>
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
                  {offer.code} — {offer.title}
                </div>
                <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 2 }}>
                  {offer.subtitle} (Min ₹{offer.minOrderAmount})
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleOffer(offer)}
                className={`pill-btn ${offer.active ? 'pill-btn-primary' : 'pill-btn-outline'}`}
                style={{ minHeight: 38, fontSize: 12.5 }}
              >
                {offer.active ? 'Active (Tap to Pause)' : 'Paused (Tap to Activate)'}
              </button>
            </div>
          ))}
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
