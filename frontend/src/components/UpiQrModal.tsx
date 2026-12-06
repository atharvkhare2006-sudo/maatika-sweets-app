import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CheckCircle2, Copy, ExternalLink, Receipt, Smartphone, X } from 'lucide-react';
import type { Order } from '../types';
import { extractUpiVpa, MERCHANT_UPI_NAME } from '../lib/upi';
import { ThermalReceiptCard } from './ThermalReceiptCard';

interface UpiQrModalProps {
  order: Order;
  onConfirmUpi: (orderId: number, utr: string) => Promise<void>;
  onClose: () => void;
}

export function UpiQrModal({ order, onConfirmUpi, onClose }: UpiQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [utrInput, setUtrInput] = useState(order.upiReference || '');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'qr' | 'receipt'>(order.paymentMethod === 'UPI_QR' ? 'qr' : 'receipt');

  useEffect(() => {
    let mounted = true;
    if (order.upiUri) {
      QRCode.toDataURL(order.upiUri, {
        width: 280,
        margin: 2,
        color: { dark: '#162310', light: '#FFFFFF' },
      })
        .then((url) => {
          if (mounted) setQrDataUrl(url);
        })
        .catch(() => {});
    }
    return () => {
      mounted = false;
    };
  }, [order.upiUri]);

  const activeVpa = extractUpiVpa(order.upiUri);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(activeVpa);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // fallback ignored
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (utrInput.trim().length < 4) {
      setError('Enter your 4+ character UPI transaction or demo ref.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onConfirmUpi(order.id, utrInput.trim());
      setTab('receipt');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save UPI reference');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order Payment and Thermal Bill"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(18, 29, 14, 0.58)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        zIndex: 60,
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
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Order {order.orderNumber}</h2>
            <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 2 }}>
              Total Payable: <strong className="tabular">Rs. {order.totalAmount.toFixed(2)}</strong>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order modal"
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

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            background: 'var(--surface-soft)',
            padding: 4,
            borderRadius: 999,
            marginBottom: 16,
          }}
        >
          <button
            type="button"
            onClick={() => setTab('qr')}
            className="pill-btn"
            style={{
              minHeight: 38,
              fontSize: 13,
              background: tab === 'qr' ? '#ffffff' : 'transparent',
              color: tab === 'qr' ? 'var(--green-deep)' : 'var(--ink-secondary)',
              boxShadow: tab === 'qr' ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            <Smartphone size={15} />
            Dynamic UPI QR
          </button>
          <button
            type="button"
            onClick={() => setTab('receipt')}
            className="pill-btn"
            style={{
              minHeight: 38,
              fontSize: 13,
              background: tab === 'receipt' ? '#ffffff' : 'transparent',
              color: tab === 'receipt' ? 'var(--green-deep)' : 'var(--ink-secondary)',
              boxShadow: tab === 'receipt' ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            <Receipt size={15} />
            Thermal Bill PDF
          </button>
        </div>

        {tab === 'qr' ? (
          <div style={{ display: 'grid', gap: 14 }}>
            <div
              style={{
                background: 'var(--surface-soft)',
                borderRadius: 22,
                padding: 18,
                textAlign: 'center',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'var(--green-pale)',
                  color: 'var(--green-deep)',
                  padding: '5px 12px',
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 700,
                  marginBottom: 10,
                }}
              >
                Auto-fills exact Rs. {order.totalAmount.toFixed(2)} on scan
              </div>

              {qrDataUrl && (
                <div style={{ display: 'flex', justifyContent: 'center', margin: '4px 0 8px' }}>
                  <img
                    src={qrDataUrl}
                    alt="Dynamic amount UPI QR code"
                    style={{
                      width: 176,
                      height: 176,
                      borderRadius: 14,
                      border: '5px solid #ffffff',
                      boxShadow: '0 8px 20px -10px rgba(0,0,0,0.22)',
                    }}
                  />
                </div>
              )}

              <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                {MERCHANT_UPI_NAME} · <strong className="tabular">{activeVpa}</strong>
              </div>

              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="pill-btn pill-btn-outline"
                  style={{ minHeight: 38, fontSize: 12.5, padding: '0 14px' }}
                >
                  <Copy size={14} />
                  {copied ? 'UPI Copied' : 'Copy UPI ID'}
                </button>
                <a
                  href={order.upiUri}
                  className="pill-btn pill-btn-soft"
                  style={{ minHeight: 38, fontSize: 12.5, padding: '0 14px', textDecoration: 'none' }}
                >
                  <ExternalLink size={14} />
                  Open UPI App
                </a>
              </div>
            </div>

            {order.paymentStatus === 'PAID_VERIFIED' ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  background: 'var(--green-pale)',
                  color: 'var(--green-deep)',
                  padding: '12px 14px',
                  borderRadius: 16,
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <CheckCircle2 size={18} />
                Payment recorded (Ref: {order.upiReference})
              </div>
            ) : (
              <form onSubmit={handleVerifySubmit} style={{ display: 'grid', gap: 10 }}>
                <label style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-secondary)' }}>
                  After scanning &amp; paying, enter UTR / Transaction Ref:
                </label>
                <input
                  type="text"
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                  placeholder="e.g. 432981209412"
                  style={{
                    padding: '12px 14px',
                    borderRadius: 14,
                    border: '1px solid var(--border-subtle)',
                    fontSize: 14,
                    background: '#ffffff',
                  }}
                />
                {error && <div style={{ fontSize: 12.5, color: 'var(--danger)' }}>{error}</div>}
                <button type="submit" className="pill-btn pill-btn-primary" disabled={submitting}>
                  {submitting ? 'Confirming...' : 'Confirm Payment & View Bill'}
                </button>
              </form>
            )}
          </div>
        ) : (
          <ThermalReceiptCard order={order} />
        )}
      </div>
    </div>
  );
}
