export function isEmail(val) {
  return typeof val === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}

export function isNonEmptyString(val, minLen = 1, maxLen = 500) {
  return typeof val === 'string' && val.trim().length >= minLen && val.trim().length <= maxLen;
}

export function isPhone(val) {
  return typeof val === 'string' && /^[+\d\s\-()]{7,20}$/.test(val.trim());
}

export function isDateStr(val) {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim());
}

export function isPositiveNumber(val) {
  return typeof val === 'number' && Number.isFinite(val) && val > 0;
}

export function isNonNegativeInt(val) {
  return typeof val === 'number' && Number.isInteger(val) && val >= 0;
}

export function cleanString(val) {
  return typeof val === 'string' ? val.trim() : '';
}

export function toNumber(val, fallback = NaN) {
  if (typeof val === 'number') return val;
  if (typeof val === 'string' && val.trim() !== '') return Number(val);
  return fallback;
}

export function assertFields(body, rules) {
  const errors = [];
  for (const [field, check, msg] of rules) {
    if (!check(body[field])) {
      errors.push(`${field}: ${msg}`);
    }
  }
  return errors;
}

export function computeFeeStatus(totalFee, paidAmount) {
  const pending = Math.max(0, Number((totalFee - paidAmount).toFixed(2)));
  if (paidAmount <= 0) return { pendingAmount: totalFee, paymentStatus: 'Unpaid' };
  if (pending === 0) return { pendingAmount: 0, paymentStatus: 'Paid' };
  return { pendingAmount: pending, paymentStatus: 'Partial' };
}

export function computeInitials(name) {
  const parts = cleanString(name).split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
