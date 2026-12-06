import { useState } from 'react';
import { Bike, CheckCircle2, Clock, MapPin, PackageCheck, Phone, Star, Store, X } from 'lucide-react';
import type { Order, OrderStatus } from '../types';

interface DeliveryTrackerModalProps {
  order: Order;
  onSubmitFeedback: (orderId: number, rating: number, comment: string) => Promise<void>;
  onClose: () => void;
}

const STEPS: { key: OrderStatus; label: string; subtitle: string }[] = [
  { key: 'PLACED', label: 'Order Confirmed', subtitle: 'Kitchen received your small-batch order' },
  { key: 'PREPARING', label: 'Fresh Batch Preparing', subtitle: 'Prepared hygienically in Vijay Nagar kitchen' },
  { key: 'PACKED', label: 'Sealed & Batch-Dated', subtitle: 'Tamper-evident pouch sealed hygienically' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', subtitle: 'Delivery partner is on the way in Indore' },
  { key: 'DELIVERED', label: 'Delivered', subtitle: 'Enjoy fresh Maharashtrian taste!' },
];

export function DeliveryTrackerModal({
  order,
  onSubmitFeedback,
  onClose,
}: DeliveryTrackerModalProps) {
  const [rating, setRating] = useState<number>(order.feedbackRating || 5);
  const [comment, setComment] = useState<string>(order.feedbackComment || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const currentIdx =
    order.orderStatus === 'CANCELLED'
      ? -1
      : Math.max(
          0,
          STEPS.findIndex((s) => s.key === order.orderStatus)
        );
  const progressPct =
    order.orderStatus === 'CANCELLED'
      ? 0
      : Math.round(((currentIdx + 1) / STEPS.length) * 100);

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSaving(true);
    try {
      await onSubmitFeedback(order.id, rating, comment.trim());
      setSavedMsg('Thank you! Feedback synced to Maati Ka.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live Delivery Tracking"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(18, 29, 14, 0.58)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        zIndex: 65,
        padding: 12,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="surface-card anim-sheet"
        style={{
          width: '100%',
          maxWidth: 420,
          maxHeight: '90dvh',
          overflowY: 'auto',
          padding: 20,
          borderRadius: 28,
          display: 'grid',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Live Order Tracking</h2>
            <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
              {order.orderNumber} · ₹{order.totalAmount.toFixed(2)}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close live tracker"
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              border: '1px solid var(--border-subtle)',
              background: 'var(--surface-soft)',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Route Visualization Strip */}
        <div
          className="hero-gradient"
          style={{ borderRadius: 22, padding: 16, display: 'grid', gap: 12 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 13.5 }}>
              {order.orderStatus === 'DELIVERED'
                ? 'Order Delivered'
                : order.orderStatus === 'CANCELLED'
                  ? 'Order Cancelled'
                  : `Est. Arrival: ${order.etaMinutes ?? 28} mins`}
            </span>
            <span
              style={{
                background: 'rgba(255,255,255,0.22)',
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 11.5,
                fontWeight: 700,
              }}
            >
              <Clock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Live Sync
            </span>
          </div>

          <div style={{ position: 'relative', padding: '14px 4px 6px' }}>
            <div
              style={{
                height: 6,
                borderRadius: 999,
                background: 'rgba(255,255,255,0.28)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${progressPct}%`,
                  height: '100%',
                  background: '#dff978',
                  borderRadius: 999,
                  transition: 'width 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 10,
                fontSize: 11.5,
                fontWeight: 600,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Store size={14} /> Kitchen (Vijay Nagar)
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Bike size={15} /> {order.orderStatus === 'OUT_FOR_DELIVERY' ? 'En route' : `${progressPct}%`}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <MapPin size={14} /> Your Doorstep
              </span>
            </div>
          </div>
        </div>

        {/* Assigned Delivery Partner Card */}
        {(order.orderStatus === 'OUT_FOR_DELIVERY' || order.deliveryBoyName) && (
          <div
            className="surface-card"
            style={{
              padding: 14,
              background: 'var(--surface-soft)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  background: 'var(--green-pale)',
                  color: 'var(--green-deep)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Bike size={20} />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  {order.deliveryBoyName || 'Rohan Deshmukh'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                  Maati Ka Delivery Partner · Sealed Pack
                </div>
              </div>
            </div>
            <a
              href={`tel:${order.deliveryBoyPhone || '+919826044110'}`}
              className="pill-btn pill-btn-primary"
              style={{ minHeight: 38, padding: '0 12px', fontSize: 12.5, textDecoration: 'none' }}
            >
              <Phone size={14} />
              Call
            </a>
          </div>
        )}

        {/* Stepper Timeline */}
        <div style={{ display: 'grid', gap: 10 }}>
          {STEPS.map((step, idx) => {
            const done = idx <= currentIdx;
            const active = idx === currentIdx;
            return (
              <div
                key={step.key}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  opacity: done ? 1 : 0.48,
                }}
              >
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: done ? 'var(--green-primary)' : 'var(--surface-soft)',
                    color: done ? '#ffffff' : 'var(--ink-muted)',
                    border: done ? 'none' : '1px solid var(--border-subtle)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                    marginTop: 1,
                  }}
                >
                  {done ? <CheckCircle2 size={14} /> : <PackageCheck size={13} />}
                </span>
                <div>
                  <div style={{ fontWeight: active ? 800 : 700, fontSize: 13.5 }}>
                    {step.label}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>{step.subtitle}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Customer Order Feedback (Feeds Admin Sentiment Dashboard) */}
        <form
          onSubmit={handleFeedback}
          className="surface-card"
          style={{ padding: 14, background: 'var(--surface-soft)', display: 'grid', gap: 10 }}
        >
          <div style={{ fontWeight: 700, fontSize: 13.5 }}>Rate Taste &amp; Delivery</div>
          <div style={{ display: 'flex', gap: 6 }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`Rate ${star} stars`}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  border: '1px solid var(--border-subtle)',
                  background: '#ffffff',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  color: star <= rating ? '#df8821' : '#b7c2af',
                }}
              >
                <Star size={17} fill={star <= rating ? '#df8821' : 'none'} />
              </button>
            ))}
          </div>
          <input
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share feedback on freshness, packaging, or delivery..."
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              border: '1px solid var(--border-subtle)',
              fontSize: 13,
              background: '#ffffff',
            }}
          />
          {savedMsg && (
            <div style={{ fontSize: 12, color: 'var(--green-deep)', fontWeight: 700 }}>{savedMsg}</div>
          )}
          <button type="submit" className="pill-btn pill-btn-soft" disabled={saving} style={{ minHeight: 38 }}>
            {saving ? 'Saving...' : 'Submit Feedback'}
          </button>
        </form>
      </div>
    </div>
  );
}
