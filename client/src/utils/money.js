export const MAX_AMOUNT_PAISE = 100000000; // ₹10,00,000

const rupeeFormat = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
});

// 1200000 -> "₹12,000.00"
export function formatPaise(paise) {
  return rupeeFormat.format(paise / 100);
}

// Reads what the user typed: "12000" -> 1200000, "99.5" -> 9950.
// Returns null if it is not a plain amount with at most 2 decimal places.
// We never do Number(text) * 100, because 1.15 * 100 = 114.99999999999999.
export function rupeesToPaise(text) {
  const clean = String(text).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;

  const [rupees, decimals = ''] = clean.split('.');
  return Number(rupees) * 100 + Number(decimals.padEnd(2, '0'));
}

// Checks an amount typed by the user. Returns { paise } or { error }.
export function checkAmount(text, { allowZero = false } = {}) {
  const paise = rupeesToPaise(text);
  if (paise === null) return { error: 'Enter an amount like 250 or 99.50' };
  if (paise === 0 && !allowZero) return { error: 'Amount must be more than ₹0' };
  if (paise > MAX_AMOUNT_PAISE) return { error: 'Amount cannot be more than ₹10,00,000' };
  return { paise };
}
