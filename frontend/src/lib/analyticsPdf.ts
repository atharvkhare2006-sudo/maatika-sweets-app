import type { AdminAnalytics, Offer, Order, Product } from '../types';

export async function downloadAdminAnalyticsPdf(
  products: Product[],
  orders: Order[],
  offers: Offer[],
  analytics: AdminAnalytics
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const margin = 14;
  let y = 16;

  const ensureSpace = (needed: number) => {
    if (y + needed > 280) {
      doc.addPage();
      y = 16;
    }
  };

  // Header Band
  doc.setFillColor(47, 90, 28);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 26, 4, 4, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('MAATI KA SWEETS & SNACKS — BUSINESS & REVENUE REPORT', margin + 6, y + 10);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `A Taste of Maharashtra, All Year Round | Indore | Generated ${new Date().toLocaleString('en-IN')}`,
    margin + 6,
    y + 18
  );
  y += 34;

  // Executive KPI Summary
  doc.setTextColor(22, 35, 16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Executive KPI Summary', margin, y);
  y += 6;

  const avgOrder =
    analytics.totalOrders > 0 ? analytics.totalRevenue / Math.max(1, analytics.totalOrders) : 0;
  const kpis = [
    ['Total Revenue', `Rs. ${analytics.totalRevenue.toFixed(2)}`],
    ['Total Orders', `${analytics.totalOrders}`],
    ['Avg Order Value', `Rs. ${avgOrder.toFixed(2)}`],
    ['On-Time Delivery', `${analytics.onTimeRatePct}% (Avg ${analytics.avgEtaMinutes}m)`],
  ];

  const boxW = (pageWidth - margin * 2 - 9) / 4;
  kpis.forEach(([label, val], idx) => {
    const x = margin + idx * (boxW + 3);
    doc.setFillColor(244, 247, 240);
    doc.roundedRect(x, y, boxW, 18, 2.5, 2.5, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(83, 99, 74);
    doc.text(label, x + 3, y + 6.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(22, 35, 16);
    doc.text(val, x + 3, y + 13.5);
  });
  y += 26;

  // Delivery & Sentiment Insights
  ensureSpace(26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Delivery Performance & Customer Sentiment', margin, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Delivered: ${analytics.deliveredOrders}  |  Out for Delivery: ${analytics.outForDeliveryOrders}  |  ` +
      `Sentiment — Positive: ${analytics.positiveReviews}, Neutral: ${analytics.neutralReviews}, Needs Attention: ${analytics.attentionReviews}`,
    margin,
    y
  );
  y += 10;

  // Product Catalog & Inventory Forecast Table
  ensureSpace(30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Product Catalog, Batch Codes & Stock Forecast', margin, y);
  y += 6;

  doc.setFillColor(235, 243, 223);
  doc.rect(margin, y, pageWidth - margin * 2, 7.5, 'F');
  doc.setFontSize(8.5);
  doc.setTextColor(44, 84, 25);
  doc.text('Product', margin + 2, y + 5.2);
  doc.text('Batch Code', margin + 62, y + 5.2);
  doc.text('Price (Rs.)', margin + 96, y + 5.2);
  doc.text('Stock', margin + 124, y + 5.2);
  doc.text('Sold', margin + 144, y + 5.2);
  doc.text('Status', margin + 162, y + 5.2);
  y += 9.5;

  const forecastMap = new Map(analytics.inventoryForecasts.map((f) => [f.productId, f]));
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(22, 35, 16);

  for (const p of products) {
    ensureSpace(8);
    const f = forecastMap.get(p.id);
    doc.setFontSize(8.5);
    doc.text(p.name.slice(0, 28), margin + 2, y);
    doc.text(p.batchCode, margin + 62, y);
    doc.text(p.price.toFixed(2), margin + 96, y);
    doc.text(String(p.stockPacks), margin + 124, y);
    doc.text(String(f?.unitsSold ?? 0), margin + 144, y);
    doc.text(`${f?.alertLevel || 'HEALTHY'} (${p.available ? 'Live' : 'Hidden'})`, margin + 162, y);
    y += 6.2;
    doc.setDrawColor(230, 234, 225);
    doc.line(margin, y - 2, pageWidth - margin, y - 2);
  }
  y += 6;

  // Customer Segments
  ensureSpace(28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Customer Segmentation & Targeted Offers', margin, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  for (const seg of analytics.customerSegments) {
    ensureSpace(7);
    doc.text(
      `• ${seg.segmentName} (${seg.customerCount} users) — Recommended: ${seg.suggestedPromoCode} (${seg.suggestedDiscountPercent}% OFF)`,
      margin + 2,
      y
    );
    y += 5.5;
  }
  y += 4;

  // Active Offers & Recent Orders Summary
  ensureSpace(24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Active Offers & Gift Codes (${offers.length})`, margin, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  for (const o of offers) {
    ensureSpace(6);
    doc.text(
      `• ${o.code}: ${o.title} — ${o.discountPercent}% OFF (Min Rs. ${o.minOrderAmount}) [${o.active ? 'Active' : 'Paused'}]`,
      margin + 2,
      y
    );
    y += 5.5;
  }

  if (orders.length > 0) {
    y += 4;
    ensureSpace(22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`Recent Orders (${orders.length})`, margin, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    for (const ord of orders.slice(0, 12)) {
      ensureSpace(6);
      doc.text(
        `${ord.orderNumber}  |  ${ord.customerName}  |  Rs. ${ord.totalAmount.toFixed(2)}  |  ${ord.orderStatus} (${ord.paymentStatus})`,
        margin + 2,
        y
      );
      y += 5.2;
    }
  }

  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`MaatiKa-Business-Report-${stamp}.pdf`);
}
