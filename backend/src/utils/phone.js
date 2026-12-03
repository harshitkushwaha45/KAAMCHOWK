/**
 * Normalizes Indian 10-digit mobiles or E.164 international phone numbers.
 * Returns e.g. '+919826011001' or null if invalid.
 */
export function normalizePhone(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[\s\-()]/g, '').trim();
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  if (/^0[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned.slice(1)}`;
  }
  if (/^91[6-9]\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  if (/^\+[1-9]\d{9,14}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

export function formatWhatsAppNumber(phone) {
  const norm = normalizePhone(phone);
  return norm ? norm.replace(/^\+/, '') : '';
}

export function maskPhone(phone) {
  if (!phone || phone.length < 6) return '****';
  return `${phone.slice(0, 4)}****${phone.slice(-3)}`;
}
