import crypto from 'crypto';
import { env } from '../config/env.js';
import { OtpSession } from '../models/OtpSession.js';
import { normalizePhone } from '../utils/phone.js';

const hashOtp = (phone, code) =>
  crypto.createHmac('sha256', env.jwtSecret).update(`${phone}:${code}`).digest('hex');

async function dispatchViaProvider(phone, code) {
  if (env.otpProvider === 'msg91') {
    if (!env.msg91AuthKey || !env.msg91TemplateId) {
      throw new Error('MSG91 credentials are missing (MSG91_AUTH_KEY / MSG91_TEMPLATE_ID)');
    }
    const mobile = phone.replace(/^\+/, '');
    const resp = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        authkey: env.msg91AuthKey,
      },
      body: JSON.stringify({
        template_id: env.msg91TemplateId,
        mobile,
        otp: code,
      }),
    });
    if (!resp.ok) {
      throw new Error(`MSG91 dispatch failed with status ${resp.status}`);
    }
    return { providerMode: 'msg91', delivered: true };
  }

  if (env.otpProvider === 'twilio') {
    if (!env.twilioAccountSid || !env.twilioAuthToken || !env.twilioFromNumber) {
      throw new Error('Twilio credentials are missing');
    }
    const auth = Buffer.from(`${env.twilioAccountSid}:${env.twilioAuthToken}`).toString('base64');
    const body = new URLSearchParams({
      To: phone,
      From: env.twilioFromNumber,
      Body: `Your KaamChowk verification code is ${code}. Valid for ${env.otpExpiryMinutes} minutes.`,
    });
    const resp = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${env.twilioAccountSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
      }
    );
    if (!resp.ok) {
      throw new Error(`Twilio dispatch failed with status ${resp.status}`);
    }
    return { providerMode: 'twilio', delivered: true };
  }

  // Honest development fallback
  if (env.isProd) {
    throw new Error(
      'OTP SMS provider is not configured for production. Configure OTP_PROVIDER=msg91 or twilio.'
    );
  }

  console.info(`[OTP dev_fallback] Phone: ${phone} | Code: ${code}`);
  return {
    providerMode: 'dev_fallback',
    delivered: false,
    devOtp: code,
    notice: 'Development OTP fallback active (no SMS provider credentials configured).',
  };
}

export async function requestOtp({ rawPhone, purpose }) {
  const phone = normalizePhone(rawPhone);
  if (!phone) {
    const err = new Error('Please enter a valid 10-digit Indian mobile number.');
    err.statusCode = 400;
    throw err;
  }

  const code = String(crypto.randomInt(100000, 999999));
  const expiresAt = new Date(Date.now() + env.otpExpiryMinutes * 60 * 1000);

  await OtpSession.deleteMany({ phone, purpose });
  await OtpSession.create({
    phone,
    purpose,
    codeHash: hashOtp(phone, code),
    expiresAt,
  });

  const dispatchResult = await dispatchViaProvider(phone, code);
  return {
    phone,
    expiresInSeconds: env.otpExpiryMinutes * 60,
    ...dispatchResult,
  };
}

export async function verifyOtp({ rawPhone, purpose, code }) {
  const phone = normalizePhone(rawPhone);
  if (!phone) {
    const err = new Error('Invalid mobile number format.');
    err.statusCode = 400;
    throw err;
  }

  const session = await OtpSession.findOne({ phone, purpose }).sort({ createdAt: -1 });
  if (!session || session.expiresAt < new Date()) {
    const err = new Error('OTP expired or not requested. Please request a new OTP.');
    err.statusCode = 400;
    throw err;
  }

  if (session.attempts >= env.otpMaxAttempts) {
    const err = new Error('Too many failed OTP attempts. Please request a new OTP.');
    err.statusCode = 429;
    throw err;
  }

  const expectedHash = hashOtp(phone, String(code).trim());
  if (session.codeHash !== expectedHash) {
    session.attempts += 1;
    await session.save();
    const err = new Error('Incorrect OTP code. Please try again.');
    err.statusCode = 400;
    throw err;
  }

  session.verifiedAt = new Date();
  await session.save();
  // Clean up used session so it cannot be replayed
  await OtpSession.deleteOne({ _id: session._id });

  return { phone, verified: true };
}
