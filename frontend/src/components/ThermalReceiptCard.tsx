import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';
import type { Order } from '../types';
import { downloadThermalReceiptPdf } from '../lib/receiptPdf';

interface ThermalReceiptCardProps {
  order: Order;
}

export function ThermalReceiptCard({ order }: ThermalReceiptCardProps) {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    if (order.paymentMethod === 'UPI_QR' && order.upiUri) {
      QRCode.toDataURL(order.upiUri, {
        width: 160,
        margin: 1,
        color: { dark: '#151515', light: '#FCFCF8' },
      })
        .then((url) => {
          if (active) setQrUrl(url);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [order.paymentMethod, order.upiUri]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadThermalReceiptPdf(order);
    } finally {
      setDownloading(false);
    }
  };

  const formattedDate = (() => {
    const d = new Date(order.createdAt);
    if (Number.isNaN(d.getTime())) return order.createdAt;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  })();

  const barWidths = Array.from({ length: 40 }, (_, i) => {
    const seed = order.orderNumber.charCodeAt(i % order.orderNumber.length) + i * 7;
    return seed % 3 === 0 ? 3 : seed % 2 === 0 ? 2 : 1;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="thermal-paper anim-sheet" style={{ fontSize: 11.5, lineHeight: 1.45 }}>
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <div style={{ fontWeight: 700, fontSize: 13.5, letterSpacing: '0.03em' }}>
            MAATI KA SWEETS &amp; SNACKS
          </div>
          <div style={{ fontSize: 10 }}>A Taste of Maharashtra, All Year Round</div>
          <div style={{ fontSize: 10 }}>Kitchen: Vijay Nagar, Indore (MP)</div>
          <div style={{ fontSize: 10 }}>Prop: Atharv Khare | +91 9238393961</div>
          <div style={{ fontSize: 9.5 }}>Homemade Maharashtrian Kitchen (Batch-Dated)</div>
        </div>

        <div style={{ borderTop: '1px dashed #333', margin: '8px 0' }} />

        <div style={{ display: 'grid', gap: 2, fontSize: 10.5 }}>
          <div>
            <strong>BILL NO :</strong> {order.orderNumber}
          </div>
          <div>
            <strong>DATE    :</strong> {formattedDate}
          </div>
          <div>
            <strong>TYPE    :</strong> {order.orderType === 'BULK_OFFICE' ? 'BULK OFFICE' : 'RETAIL / HOME'}
          </div>
          <div>
            <strong>CUST    :</strong> {order.customerName}
          </div>
          <div>
            <strong>PHONE   :</strong> {order.customerPhone}
          </div>
          <div style={{ wordBreak: 'break-word' }}>
            <strong>ADDR    :</strong> {order.deliveryAddress}
          </div>
        </div>

        <div style={{ borderTop: '1px dashed #333', margin: '8px 0' }} />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 34px 54px 60px',
            fontWeight: 700,
            fontSize: 10.5,
            paddingBottom: 4,
            borderBottom: '1px dashed #333',
          }}
        >
          <span>ITEM</span>
          <span style={{ textAlign: 'right' }}>QTY</span>
          <span style={{ textAlign: 'right' }}>RATE</span>
          <span style={{ textAlign: 'right' }}>AMT</span>
        </div>

        <div style={{ display: 'grid', gap: 6, marginTop: 6 }}>
          {order.items.map((item) => (
            <div key={item.id}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 34px 54px 60px',
                  fontSize: 11,
                }}
              >
                <span style={{ fontWeight: 600 }}>{item.productName}</span>
                <span style={{ textAlign: 'right' }}>{item.quantity}</span>
                <span style={{ textAlign: 'right' }}>{item.unitPrice.toFixed(2)}</span>
                <span style={{ textAlign: 'right' }}>{item.lineTotal.toFixed(2)}</span>
              </div>
              <div style={{ fontSize: 9.5, color: '#444', paddingLeft: 4 }}>
                {item.weightLabel} | Batch {item.batchCode}
              </div>
            </div>
          ))}
        </div>

        <div style={{ borderTop: '1px dashed #333', margin: '8px 0' }} />

        <div style={{ display: 'grid', gap: 3, fontSize: 11 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>SUBTOTAL</span>
            <span>{order.subtotal.toFixed(2)}</span>
          </div>
          {order.discountAmount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{order.discountLabel || 'DISCOUNT'}</span>
              <span>-{order.discountAmount.toFixed(2)}</span>
            </div>
          )}
          {(() => {
            const gstAmt = order.gstAmount ?? 0;
            const cgst = Number((gstAmt / 2).toFixed(2));
            const sgst = Number((gstAmt - cgst).toFixed(2));
            return (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>CGST (2.5%)</span>
                  <span>{cgst.toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>SGST (2.5%)</span>
                  <span>{sgst.toFixed(2)}</span>
                </div>
              </>
            );
          })()}
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{order.deliveryFee === 0 ? 'DELIVERY (FREE)' : 'DELIVERY CHARGE'}</span>
            <span>{order.deliveryFee.toFixed(2)}</span>
          </div>
        </div>

        <div
          style={{
            borderTop: '2px dashed #111',
            borderBottom: '2px dashed #111',
            margin: '8px 0',
            padding: '5px 0',
            display: 'flex',
            justifyContent: 'space-between',
            fontWeight: 700,
            fontSize: 13.5,
          }}
        >
          <span>GRAND TOTAL</span>
          <span>Rs. {order.totalAmount.toFixed(2)}</span>
        </div>

        <div style={{ fontSize: 10.5, display: 'grid', gap: 2 }}>
          <div>
            <strong>PAY MODE :</strong> {order.paymentMethod === 'UPI_QR' ? 'DYNAMIC UPI QR' : 'CASH ON DELIVERY'}
          </div>
          <div>
            <strong>STATUS   :</strong>{' '}
            {order.paymentStatus === 'PAID_VERIFIED'
              ? 'PAID VERIFIED'
              : order.paymentStatus === 'COD_PENDING'
                ? 'PAY ON DELIVERY'
                : 'AWAITING UPI SCAN'}
          </div>
          {order.upiReference && (
            <div>
              <strong>UPI REF  :</strong> {order.upiReference}
            </div>
          )}
        </div>

        {qrUrl && (
          <div style={{ textAlign: 'center', marginTop: 10 }}>
            <img
              src={qrUrl}
              alt="Dynamic UPI QR"
              style={{ width: 92, height: 92, display: 'inline-block', border: '1px solid #ddd' }}
            />
            <div style={{ fontSize: 9.5, marginTop: 2 }}>
              Scan UPI QR for exact Rs. {order.totalAmount.toFixed(2)}
            </div>
          </div>
        )}

        <div style={{ borderTop: '1px dashed #333', margin: '10px 0 8px' }} />

        <div
          aria-hidden="true"
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 1.5,
            height: 26,
          }}
        >
          {barWidths.map((w, idx) => (
            <span
              key={idx}
              style={{
                width: w,
                height: '100%',
                background: '#151515',
                display: 'inline-block',
              }}
            />
          ))}
        </div>
        <div style={{ textAlign: 'center', fontSize: 10, fontWeight: 700, marginTop: 4 }}>
          {order.orderNumber}
        </div>
        <div style={{ textAlign: 'center', fontSize: 9.5, marginTop: 2 }}>
          Packed fresh in sealed, dated pouches.
        </div>
        <div style={{ textAlign: 'center', fontSize: 10.5, fontWeight: 700, marginTop: 3 }}>
          *** THANK YOU! VISIT AGAIN ***
        </div>
      </div>

      <button
        type="button"
        className="pill-btn pill-btn-primary"
        onClick={handleDownload}
        disabled={downloading}
        style={{ width: '100%' }}
      >
        <Download size={18} />
        {downloading ? 'Generating Thermal PDF...' : 'Download Thermal Bill (PDF)'}
      </button>
    </div>
  );
}
