'use strict';

/**
 * MAKE.COM WEBHOOK PUBLISHER (ZERO-BROWSER 24/7 BRIDGE)
 * Chỉ duy nhất tại D:\Facebook — Thương hiệu: Nhà Của Land (nhacualand.com)
 *
 * Gửi yêu cầu xuất bản chuẩn hóa sang Make.com Custom Webhook (nơi App của Make đã được Meta duyệt sẵn,
 * không cần Business Verification và không cần mở Chrome Profile 38).
 */

require('../lib/env-loader');

function getWebhookUrl(platform = null) {
  const keyMap = {
    facebook: process.env.MAKE_WEBHOOK_FACEBOOK_URL,
    instagram: process.env.MAKE_WEBHOOK_INSTAGRAM_URL,
    threads: process.env.MAKE_WEBHOOK_THREADS_URL
  };
  const specific = platform && keyMap[String(platform).toLowerCase()];
  const chosen = (specific && specific.trim()) || (process.env.MAKE_WEBHOOK_URL && process.env.MAKE_WEBHOOK_URL.trim()) || '';
  return chosen;
}

function isMakeWebhookEnabled(platform = null) {
  if (process.env.MAKE_WEBHOOK_ENABLED !== 'true') return false;
  return Boolean(getWebhookUrl(platform));
}

function getMakeStatus() {
  const enabled = process.env.MAKE_WEBHOOK_ENABLED === 'true';
  const defaultUrl = (process.env.MAKE_WEBHOOK_URL || '').trim();
  const perPlatform = {
    facebook: Boolean(getWebhookUrl('facebook')),
    instagram: Boolean(getWebhookUrl('instagram')),
    threads: Boolean(getWebhookUrl('threads'))
  };
  const anyConfigured = Boolean(defaultUrl || perPlatform.facebook || perPlatform.instagram || perPlatform.threads);
  return {
    enabled,
    anyConfigured,
    hasSharedUrl: Boolean(defaultUrl),
    hasSecret: Boolean((process.env.MAKE_WEBHOOK_SECRET || '').trim()),
    perPlatform
  };
}

function detectMediaType(mediaUrl, contentType) {
  if (!mediaUrl) return 'none';
  if (contentType === 'reel' || /\.(mp4|mov|webm)(\?|$)/i.test(mediaUrl)) return 'video';
  return 'image';
}

async function publishViaMakeWebhook({
  platform,
  contentType = 'feed',
  message = '',
  mediaUrl = null,
  link = process.env.BRAND_WEBSITE || 'https://nhacualand.com',
  slotId = null,
  spaceArchetype = null,
  variantId = null,
  isTest = false
}) {
  const webhookUrl = getWebhookUrl(platform);
  if (!webhookUrl) {
    throw new Error(`Chưa cấu hình MAKE_WEBHOOK_URL (hoặc URL riêng cho ${platform}) trong .env`);
  }

  const timeoutMs = Number(process.env.MAKE_WEBHOOK_TIMEOUT_MS || 30000);
  const secret = (process.env.MAKE_WEBHOOK_SECRET || '').trim();
  const mediaType = detectMediaType(mediaUrl, contentType);

  const payload = {
    brand: process.env.BRAND_ID || 'nhacualand',
    platform: String(platform || '').toLowerCase(),
    content_type: contentType,
    caption: message,
    media_url: mediaUrl || null,
    media_type: mediaType,
    link: link || null,
    slot_id: slotId || null,
    space_archetype: spaceArchetype || null,
    variant_id: variantId || null,
    is_test: Boolean(isTest),
    timestamp: new Date().toISOString()
  };

  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json, text/plain'
  };
  if (secret) {
    headers['x-make-apikey'] = secret;
    headers['x-webhook-secret'] = secret;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } catch (netErr) {
    clearTimeout(timer);
    netErr.isAmbiguous = true;
    throw netErr;
  }
  clearTimeout(timer);

  const rawText = await res.text().catch(() => '');
  let parsed = null;
  try {
    parsed = rawText ? JSON.parse(rawText) : null;
  } catch (_) {
    parsed = null;
  }

  if (!res.ok) {
    const errMsg = (parsed && (parsed.error || parsed.message)) || rawText || `HTTP ${res.status}`;
    const err = new Error(`Make.com Webhook Error (HTTP ${res.status}): ${String(errMsg).slice(0, 300)}`);
    if (res.status >= 500) err.isAmbiguous = true;
    throw err;
  }

  if (parsed && parsed.success === false) {
    throw new Error(`Make.com Scenario Error: ${parsed.error || parsed.message || 'Scenario trả về success=false'}`);
  }

  const postId = (parsed && (parsed.post_id || parsed.postId || parsed.id)) || `make_${platform}_${Date.now()}`;
  const permalink = (parsed && parsed.permalink) || null;

  return {
    success: true,
    engine: 'MAKE_WEBHOOK',
    platform,
    contentType,
    postId,
    permalink,
    raw: parsed || { accepted: rawText || 'Accepted' },
    timestamp: new Date().toISOString()
  };
}

module.exports = {
  getWebhookUrl,
  isMakeWebhookEnabled,
  getMakeStatus,
  publishViaMakeWebhook
};
