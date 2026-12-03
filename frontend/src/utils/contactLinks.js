export function buildTelLink(phone) {
  if (!phone) return '#';
  const cleaned = String(phone).replace(/[^\d+]/g, '');
  return `tel:${cleaned}`;
}

export function buildWhatsAppLink({ whatsappNumber, phone, serviceName, lang = 'en', locality = '' }) {
  const target = (whatsappNumber || phone || '').replace(/[^\d]/g, '');
  if (!target) return '#';
  const serviceText = serviceName || (lang === 'hi' ? 'स्थानीय सेवा' : 'your service');
  const locPart = locality ? ` (${locality})` : '';
  const message =
    lang === 'hi'
      ? `नमस्ते, मैंने आपका नंबर कामचौक (KaamChowk) पर देखा। मुझे ${serviceText}${locPart} के लिए मदद चाहिए। क्या आप उपलब्ध हैं?`
      : `Hello, I found your contact on KaamChowk. I need ${serviceText} services${locPart}. Are you available?`;
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}

export function formatPricingDisplay(pricing, lang = 'en') {
  if (!pricing || pricing.pricingType === 'not_provided') {
    return null;
  }
  const amountText = pricing.amount !== null && pricing.amount !== undefined ? `₹${pricing.amount}` : '';
  switch (pricing.pricingType) {
    case 'visit_charge':
      return {
        label: lang === 'hi' ? `विजिट चार्ज: ${amountText}` : `Visit Charge: ${amountText}`,
        note: pricing.labourNote || pricing.materialSeparateNote || '',
      };
    case 'starting_price':
      return {
        label: lang === 'hi' ? `शुरुआती शुल्क: ${amountText}+` : `Starting from ${amountText}`,
        note: pricing.labourNote || '',
      };
    case 'hourly':
      return {
        label: lang === 'hi' ? `प्रति घंटा: ${amountText}/hr` : `Hourly Rate: ${amountText}/hr`,
        note: pricing.labourNote || '',
      };
    case 'fixed':
      return {
        label: lang === 'hi' ? `निश्चित शुल्क: ${amountText}` : `Standard Charge: ${amountText}`,
        note: pricing.labourNote || '',
      };
    case 'quotation':
      return {
        label:
          lang === 'hi'
            ? 'अनुमान (Quotation) के लिए संपर्क करें'
            : 'Contact professional for quotation',
        note: pricing.labourNote || '',
      };
    default:
      return null;
  }
}
