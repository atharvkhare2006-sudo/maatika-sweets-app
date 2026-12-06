export const MERCHANT_UPI_VPA = '9238393961@fam';
export const MERCHANT_UPI_NAME = 'Maati Ka Sweets and Snacks';

export function buildDynamicUpiUri(amount: number, orderNumber: string): string {
  const formatted = amount.toFixed(2);
  return (
    `upi://pay?pa=${encodeURIComponent(MERCHANT_UPI_VPA)}` +
    `&pn=${encodeURIComponent(MERCHANT_UPI_NAME)}` +
    `&am=${formatted}&cu=INR&tn=${encodeURIComponent(`Order ${orderNumber}`)}`
  );
}

export function extractUpiVpa(upiUri?: string | null): string {
  if (!upiUri) return MERCHANT_UPI_VPA;
  try {
    const query = upiUri.split('?')[1] || '';
    const params = new URLSearchParams(query);
    const pa = params.get('pa');
    if (pa && pa !== 'maatika.indore@upi') {
      return pa;
    }
  } catch {
    // ignore malformed URI
  }
  return MERCHANT_UPI_VPA;
}
