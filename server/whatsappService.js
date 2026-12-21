/**
 * Serviço de Envio Automático WhatsApp Business Cloud API (Meta Graph v21.0)
 * - Ativa automaticamente quando WHATSAPP_ACCESS_TOKEN e WHATSAPP_PHONE_NUMBER_ID estão nos secrets.
 * - Normaliza contactos de Angola (+244 9XX XXX XXX -> 2449XXXXXXXX).
 * - Caso não esteja configurado, devolve fallbackUrl (wa.me) sem gerar erros.
 */

export function normalizeAngolaPhone(raw) {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('244') && digits.length >= 12) return digits.slice(0, 12);
  if (digits.length === 9 && digits.startsWith('9')) return `244${digits}`;
  return digits.length >= 9 ? digits : '';
}

export function isWhatsAppCloudConfigured(env = {}) {
  const proc = typeof process !== 'undefined' && process.env ? process.env : {};
  const token = env.WHATSAPP_ACCESS_TOKEN || proc.WHATSAPP_ACCESS_TOKEN || '';
  const phoneId = env.WHATSAPP_PHONE_NUMBER_ID || proc.WHATSAPP_PHONE_NUMBER_ID || '';
  return Boolean(token && phoneId);
}

export async function sendWhatsAppMessage({ env = {}, to = '', text = '', fetchImpl = globalThis.fetch }) {
  const cleanText = String(text || '').trim().slice(0, 1800);
  const phone = normalizeAngolaPhone(to);
  const fallbackUrl = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(cleanText)}`
    : `https://wa.me/?text=${encodeURIComponent(cleanText)}`;

  const proc = typeof process !== 'undefined' && process.env ? process.env : {};
  const token = env.WHATSAPP_ACCESS_TOKEN || proc.WHATSAPP_ACCESS_TOKEN || '';
  const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID || proc.WHATSAPP_PHONE_NUMBER_ID || '';

  if (!token || !phoneNumberId || !phone || typeof fetchImpl !== 'function') {
    return {
      sent: false,
      mode: 'fallback_link',
      reason: !phone ? 'missing_phone' : 'whatsapp_api_not_configured',
      fallbackUrl,
    };
  }

  try {
    const res = await fetchImpl(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: phone,
          type: 'text',
          text: { preview_url: false, body: cleanText },
        }),
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        sent: false,
        mode: 'fallback_link',
        reason: data?.error?.message || `HTTP ${res.status}`,
        fallbackUrl,
      };
    }
    return {
      sent: true,
      mode: 'whatsapp_cloud_api',
      messageId: data?.messages?.[0]?.id || '',
      fallbackUrl,
    };
  } catch (err) {
    return {
      sent: false,
      mode: 'fallback_link',
      reason: err?.message || 'network_error',
      fallbackUrl,
    };
  }
}
