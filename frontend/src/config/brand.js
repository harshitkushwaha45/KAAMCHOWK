/**
 * Configurable Brand Identity Registry.
 * Allows updating platform name, taglines, colors, and contact info centrally.
 */
export const BRAND_CONFIG = {
  name: import.meta.env.VITE_APP_NAME || 'KAAMCHOWK',
  nameHi: 'कामचौक',
  primaryTagline: 'Har Kaam, Ek Hi Jagah.',
  primaryTaglineHi: 'हर काम, एक ही जगह।',
  secondaryTagline: 'Find Local. Connect Directly.',
  secondaryTaglineHi: 'आसपास खोजें। सीधे जुड़ें।',
  colors: {
    primary: '#EA580C',
    navy: '#0F172A',
    whatsapp: '#059669',
    surface: '#F8FAFC',
  },
  supportEmail: 'support@kaamchowk.in',
  supportPhone: '+91 98000 00000',
  defaultCity: import.meta.env.VITE_DEFAULT_CITY || 'Indore',
  mapProvider: import.meta.env.VITE_MAP_PROVIDER || 'osm',
  showDemoBanner: import.meta.env.VITE_DEMO_BANNER !== 'false',
};
