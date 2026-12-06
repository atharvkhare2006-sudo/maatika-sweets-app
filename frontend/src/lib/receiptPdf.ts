import QRCode from 'qrcode';
import type { Order } from '../types';
import { MERCHANT_UPI_VPA } from './upi';

function padRight(value: string, len: number): string {
  const s = value.slice(0, len);
  return s + ' '.repeat(Math.max(0, len - s.length));
}

function padLeft(value: string, len: number): string {
  const s = value.slice(0, len);
  return ' '.repeat(Math.max(0, len - s.length)) + s;
}

function formatMoney(amount: number): string {
  return Number(amount || 0).toFixed(2);
}

function formatReceiptDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  const day = String(d.getDate()).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mon = months[d.getMonth()];
  const year = d.getFullYear();
  let hours = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${day}-${mon}-${year} ${String(hours).padStart(2, '0')}:${mins} ${ampm}`;
}

function wrapText(text: string, maxCols: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if ((current + ' ' + w).length <= maxCols) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function downloadThermalReceiptPdf(order: Order): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const paperWidthMm = 80;
  const marginMm = 4.5;
  const lineHeight = 3.7;
  const cols = 42;
  const dashLine = '-'.repeat(cols);
  const eqLine = '='.repeat(cols);

  const addressLines = wrapText(order.deliveryAddress || 'Indore Local', 31);
  const itemLinesCount = order.items.reduce((acc, item) => acc + (item.productName.length > 20 ? 3 : 2), 0);
  const extraDiscountLine = order.discountAmount > 0 ? 1 : 0;
  const extraUtrLine = order.upiReference ? 1 : 0;

  const estimatedHeightMm =
    72 +
    addressLines.length * lineHeight +
    itemLinesCount * lineHeight +
    extraDiscountLine * lineHeight +
    extraUtrLine * lineHeight +
    48;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [paperWidthMm, Math.max(155, estimatedHeightMm)],
  });

  doc.setTextColor(15, 15, 15);
  let y = 7;
  const centerX = paperWidthMm / 2;

  const drawCenter = (text: string, size = 8.5, bold = false, gap = lineHeight) => {
    doc.setFont('courier', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.text(text, centerX, y, { align: 'center' });
    y += gap;
  };

  const drawLeft = (text: string, size = 8, bold = false, gap = lineHeight) => {
    doc.setFont('courier', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.text(text, marginMm, y);
    y += gap;
  };

  drawCenter('MAATI KA SWEETS & SNACKS', 10.5, true, 4.2);
  drawCenter('A Taste of Maharashtra, All Year Round', 7.3, false, 3.4);
  drawCenter('Kitchen: Vijay Nagar, Indore (MP)', 7.3, false, 3.4);
  drawCenter('Prop: Atharv Khare | Ph: +91 9238393961', 7.1, false, 3.4);
  drawCenter('Homemade Maharashtrian Kitchen (Batch-Dated)', 7.0, false, 4.0);

  drawLeft(dashLine, 8, false, 3.6);
  drawLeft(`BILL NO : ${order.orderNumber}`, 8, true);
  drawLeft(`DATE    : ${formatReceiptDate(order.createdAt)}`, 8);
  drawLeft(`TYPE    : ${order.orderType === 'BULK_OFFICE' ? 'BULK OFFICE ORDER' : 'RETAIL / HOME'}`, 8);
  drawLeft(`CUST    : ${order.customerName.slice(0, 31)}`, 8);
  drawLeft(`PHONE   : ${order.customerPhone}`, 8);
  addressLines.forEach((line, idx) => {
    drawLeft(`${idx === 0 ? 'ADDR    : ' : '          '}${line}`, 7.7);
  });
  drawLeft(dashLine, 8, false, 3.6);

  drawLeft(
    `${padRight('ITEM', 20)} ${padLeft('QTY', 3)} ${padLeft('RATE', 7)} ${padLeft('AMT', 9)}`,
    7.8,
    true,
    3.4
  );
  drawLeft(dashLine, 8, false, 3.6);

  for (const item of order.items) {
    const nameLines = wrapText(item.productName, 20);
    const firstLine = `${padRight(nameLines[0] || '', 20)} ${padLeft(String(item.quantity), 3)} ${padLeft(
      formatMoney(item.unitPrice),
      7
    )} ${padLeft(formatMoney(item.lineTotal), 9)}`;
    drawLeft(firstLine, 7.8, false, 3.5);
    for (let i = 1; i < nameLines.length; i++) {
      drawLeft(nameLines[i], 7.8, false, 3.4);
    }
    drawLeft(`  ${item.weightLabel} | Batch ${item.batchCode}`, 6.9, false, 3.5);
  }

  drawLeft(dashLine, 8, false, 3.6);
  drawLeft(`${padRight('SUBTOTAL', 28)} ${padLeft(formatMoney(order.subtotal), 13)}`, 8);
  if (order.discountAmount > 0) {
    const label = (order.discountLabel || 'DISCOUNT').slice(0, 27);
    drawLeft(`${padRight(label, 28)} ${padLeft('-' + formatMoney(order.discountAmount), 13)}`, 8);
  }
  const gstAmt = order.gstAmount ?? 0;
  const cgst = Number((gstAmt / 2).toFixed(2));
  const sgst = Number((gstAmt - cgst).toFixed(2));
  drawLeft(`${padRight('CGST (2.5%)', 28)} ${padLeft(formatMoney(cgst), 13)}`, 8);
  drawLeft(`${padRight('SGST (2.5%)', 28)} ${padLeft(formatMoney(sgst), 13)}`, 8);
  const delivLabel = order.deliveryFee === 0 ? 'DELIVERY (FREE)' : 'DELIVERY CHARGE';
  drawLeft(`${padRight(delivLabel, 28)} ${padLeft(formatMoney(order.deliveryFee), 13)}`, 8);

  drawLeft(eqLine, 8, true, 3.8);
  drawLeft(
    `${padRight('GRAND TOTAL', 22)} ${padLeft('Rs. ' + formatMoney(order.totalAmount), 19)}`,
    9.4,
    true,
    4.2
  );
  drawLeft(eqLine, 8, true, 4.0);

  const payLabel = order.paymentMethod === 'UPI_QR' ? 'DYNAMIC UPI QR' : 'CASH ON DELIVERY';
  const statusLabel =
    order.paymentStatus === 'PAID_VERIFIED'
      ? 'PAID'
      : order.paymentStatus === 'COD_PENDING'
        ? 'PAY ON DELIVERY'
        : 'AWAITING UPI SCAN';
  drawLeft(`PAY MODE : ${payLabel}`, 7.9, true);
  drawLeft(`STATUS   : ${statusLabel}`, 7.9);
  if (order.upiReference) {
    drawLeft(`UPI REF  : ${order.upiReference}`, 7.9);
  }
  drawLeft(dashLine, 8, false, 3.8);

  if (order.paymentMethod === 'UPI_QR' && order.upiUri) {
    try {
      const qrDataUrl = await QRCode.toDataURL(order.upiUri, {
        width: 220,
        margin: 1,
        color: { dark: '#111111', light: '#FFFFFF' },
      });
      const qrSize = 23;
      doc.addImage(qrDataUrl, 'PNG', (paperWidthMm - qrSize) / 2, y, qrSize, qrSize);
      y += qrSize + 2.8;
      drawCenter(`Scan UPI QR for exact Rs. ${formatMoney(order.totalAmount)}`, 7.2, false, 3.6);
    } catch {
      drawCenter(`UPI ID: ${MERCHANT_UPI_VPA}`, 7.4, false, 3.6);
    }
  }

  drawLeft(dashLine, 8, false, 3.5);

  // Crisp vector POS barcode derived deterministically from orderNumber
  const barSeed = order.orderNumber || 'MK-20261206-0001';
  const barcodeWidth = 52;
  let bx = (paperWidthMm - barcodeWidth) / 2;
  const barTop = y;
  const barHeight = 8.5;
  doc.setFillColor(18, 18, 18);
  for (let i = 0; i < 42; i++) {
    const code = barSeed.charCodeAt(i % barSeed.length) + i * 7;
    const w = (code % 3 === 0 ? 0.95 : code % 2 === 0 ? 0.65 : 0.4);
    const gap = (code % 4 === 0 ? 0.8 : 0.55);
    if (bx + w < (paperWidthMm + barcodeWidth) / 2) {
      doc.rect(bx, barTop, w, barHeight, 'F');
    }
    bx += w + gap;
  }
  y += barHeight + 3.4;

  drawCenter(order.orderNumber, 7.6, true, 3.8);
  drawCenter('Sealed & batch-dated in hygienic kitchen.', 7.0, false, 3.3);
  drawCenter('*** THANK YOU! VISIT AGAIN ***', 8.0, true, 4.0);

  doc.save(`MaatiKa-Bill-${order.orderNumber}.pdf`);
}
