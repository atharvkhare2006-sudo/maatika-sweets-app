import { Heart, Minus, Plus, ShieldCheck, Truck, X } from 'lucide-react';
import type { Product } from '../types';

interface ProductDetailSheetProps {
  product: Product;
  quantityInCart: number;
  isSaved: boolean;
  onToggleSave: () => void;
  onAdd: () => void;
  onChangeQty: (qty: number) => void;
  onClose: () => void;
}

export function ProductDetailSheet({
  product,
  quantityInCart,
  isSaved,
  onToggleSave,
  onAdd,
  onChangeQty,
  onClose,
}: ProductDetailSheetProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(18, 29, 14, 0.52)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        zIndex: 55,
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
          borderRadius: 28,
          overflow: 'hidden',
        }}
      >
        <div style={{ position: 'relative', background: 'var(--surface-soft)', padding: '18px 18px 8px' }}>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            style={{
              position: 'absolute',
              top: 14,
              right: 14,
              width: 40,
              height: 40,
              borderRadius: '50%',
              border: '1px solid var(--border-subtle)',
              background: '#ffffff',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>

          <button
            type="button"
            onClick={onToggleSave}
            aria-label={isSaved ? 'Remove from saved' : 'Save item'}
            style={{
              position: 'absolute',
              top: 14,
              left: 14,
              width: 40,
              height: 40,
              borderRadius: '50%',
              border: '1px solid var(--border-subtle)',
              background: '#ffffff',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              color: isSaved ? '#d63b3b' : 'var(--ink-muted)',
            }}
          >
            <Heart size={18} fill={isSaved ? '#d63b3b' : 'none'} />
          </button>

          <img
            src={product.imageUrl}
            alt={product.name}
            style={{
              width: '100%',
              height: 190,
              objectFit: 'contain',
              borderRadius: 18,
              display: 'block',
            }}
          />
        </div>

        <div style={{ padding: 20, display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{product.name}</h2>
              <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 3 }}>
                {product.weightLabel} · {product.festivalTag}
              </div>
            </div>
            <div className="tabular" style={{ fontSize: 20, fontWeight: 800, color: 'var(--green-deep)' }}>
              ₹{product.price.toFixed(0)}
            </div>
          </div>

          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: 'var(--ink-secondary)' }}>
            {product.description}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 11px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                background: 'var(--green-pale)',
                color: 'var(--green-deep)',
              }}
            >
              <ShieldCheck size={14} />
              {(product.fssaiBadge || 'Fresh Kitchen Batch').replace(/FSSAI\s*/gi, '').trim() || 'Fresh Kitchen Batch'} · {product.batchCode}
            </span>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 11px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                background: 'var(--saffron-soft)',
                color: '#8f4f06',
              }}
            >
              <Truck size={14} />
              {product.deliveryMode === 'LOCAL_FRESH' ? 'Indore Local Fresh' : 'All-India Courier Ready'} ·{' '}
              {product.prepTimeLabel}
            </span>
          </div>

          <div style={{ paddingTop: 6 }}>
            {quantityInCart === 0 ? (
              <button
                type="button"
                className="pill-btn pill-btn-primary"
                onClick={onAdd}
                style={{ width: '100%' }}
              >
                <Plus size={18} />
                Add to Cart — ₹{product.price.toFixed(0)}
              </button>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'var(--green-pale)',
                  borderRadius: 999,
                  padding: '4px 8px',
                }}
              >
                <button
                  type="button"
                  onClick={() => onChangeQty(quantityInCart - 1)}
                  aria-label="Decrease quantity"
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    border: 'none',
                    background: '#ffffff',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Minus size={16} />
                </button>
                <span className="tabular" style={{ fontWeight: 800, fontSize: 16, color: 'var(--green-deep)' }}>
                  {quantityInCart} in Cart · ₹{(product.price * quantityInCart).toFixed(0)}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeQty(quantityInCart + 1)}
                  aria-label="Increase quantity"
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    border: 'none',
                    background: 'var(--green-primary)',
                    color: '#ffffff',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={16} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
