import dotenv from 'dotenv';
dotenv.config();

const parseOrigins = (raw) => {
  if (!raw) return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 5000),
  appName: process.env.APP_NAME || 'KAAMCHOWK',
  frontendUrls: parseOrigins(process.env.FRONTEND_URL),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/kaamchowk',
  jwtSecret: process.env.JWT_SECRET || (() => {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be set in production');
    }
    return 'kaamchowk_dev_only_fallback_secret';
  })(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminJwtExpiresIn: process.env.ADMIN_JWT_EXPIRES_IN || '12h',
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  cookieSameSite: process.env.COOKIE_SAME_SITE || 'lax',
  otpProvider: process.env.OTP_PROVIDER || 'dev_fallback',
  otpExpiryMinutes: Number(process.env.OTP_EXPIRY_MINUTES || 10),
  otpMaxAttempts: Number(process.env.OTP_MAX_ATTEMPTS || 5),
  msg91AuthKey: process.env.MSG91_AUTH_KEY || '',
  msg91TemplateId: process.env.MSG91_TEMPLATE_ID || '',
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID || '',
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN || '',
  twilioFromNumber: process.env.TWILIO_FROM_NUMBER || '',
  whatsappToken: process.env.WHATSAPP_CLOUD_API_TOKEN || '',
  whatsappPhoneId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
  adminSeedName: process.env.ADMIN_SEED_NAME || 'KaamChowk Admin',
  adminSeedEmail: process.env.ADMIN_SEED_EMAIL || 'admin@kaamchowk.in',
  adminSeedPassword: process.env.ADMIN_SEED_PASSWORD || 'Admin@KaamChowk2026',
};
