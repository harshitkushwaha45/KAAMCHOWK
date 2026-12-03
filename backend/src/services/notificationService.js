import { env } from '../config/env.js';

/**
 * Modular Notification Service Adapter (Phase 2 / Future Readiness).
 * Prepared for SMS, WhatsApp Cloud API, and IVR voice notifications.
 * When credentials are unconfigured, logs cleanly without pretending messages were delivered.
 */
export async function sendWorkerInquiryAlert({ phone, message }) {
  if (!env.whatsappToken || !env.whatsappPhoneId) {
    return {
      sent: false,
      mode: 'not_configured',
      reason: 'WHATSAPP_CLOUD_API_TOKEN / WHATSAPP_PHONE_NUMBER_ID not configured.',
      target: phone,
    };
  }

  const resp = await fetch(
    `https://graph.facebook.com/v19.0/${env.whatsappPhoneId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.whatsappToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: phone.replace(/^\+/, ''),
        type: 'text',
        text: { body: message },
      }),
    }
  );
  return { sent: resp.ok, mode: 'whatsapp_cloud_api', status: resp.status };
}
