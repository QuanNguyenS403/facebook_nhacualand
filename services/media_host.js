'use strict';

/**
 * PUBLIC MEDIA BRIDGE SERVICE (D:\Facebook)
 * Chuyển đổi file ảnh/video cục bộ trong D:\Facebook\data\ thành Public HTTPS URL
 * để Make.com / Instagram Graph API / Threads API kéo trực tiếp mà không cần Chrome.
 *
 * Hỗ trợ 3 provider không cần cài thêm thư viện ngoài:
 * 1. r2 / s3       : Cloudflare R2 hoặc AWS S3-compatible (AWS SigV4 thuần Node.js crypto)
 * 2. cloudinary    : Cloudinary Upload API (signed hoặc unsigned preset)
 * 3. http_upload   : Endpoint upload tùy chỉnh trên server riêng (vd: https://nhacualand.com/api/media-upload)
 */

require('../lib/env-loader');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { assertInsideWorkspace } = require('../lib/governance');

const MIME_MAP = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm'
};

function getMimeType(filePath) {
  const ext = path.extname(String(filePath || '')).toLowerCase();
  return MIME_MAP[ext] || 'application/octet-stream';
}

function getProvider() {
  return String(process.env.MEDIA_HOST_PROVIDER || 'none').trim().toLowerCase();
}

function getMediaHostStatus() {
  const provider = getProvider();
  const missing = [];

  if (provider === 'r2' || provider === 's3') {
    if (!process.env.MEDIA_S3_ENDPOINT) missing.push('MEDIA_S3_ENDPOINT');
    if (!process.env.MEDIA_S3_BUCKET) missing.push('MEDIA_S3_BUCKET');
    if (!process.env.MEDIA_S3_ACCESS_KEY_ID) missing.push('MEDIA_S3_ACCESS_KEY_ID');
    if (!process.env.MEDIA_S3_SECRET_ACCESS_KEY) missing.push('MEDIA_S3_SECRET_ACCESS_KEY');
    if (!process.env.MEDIA_PUBLIC_BASE_URL) missing.push('MEDIA_PUBLIC_BASE_URL');
  } else if (provider === 'cloudinary') {
    if (!process.env.CLOUDINARY_CLOUD_NAME) missing.push('CLOUDINARY_CLOUD_NAME');
    const hasUnsigned = Boolean(process.env.CLOUDINARY_UPLOAD_PRESET);
    const hasSigned = Boolean(process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
    if (!hasUnsigned && !hasSigned) {
      missing.push('CLOUDINARY_UPLOAD_PRESET (hoặc CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET)');
    }
  } else if (provider === 'http_upload') {
    if (!process.env.MEDIA_UPLOAD_ENDPOINT) missing.push('MEDIA_UPLOAD_ENDPOINT');
  }

  const configured = provider !== 'none' && missing.length === 0;
  return { provider, configured, missing };
}

function hmacSha256(key, data, encoding) {
  const h = crypto.createHmac('sha256', key).update(data);
  return encoding ? h.digest(encoding) : h.digest();
}

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function encodeS3Key(key) {
  return key.split('/').map(seg => encodeURIComponent(seg)).join('/');
}

async function uploadToS3Compatible(filePath, options = {}) {
  const endpoint = String(process.env.MEDIA_S3_ENDPOINT || '').replace(/\/+$/, '');
  const bucket = String(process.env.MEDIA_S3_BUCKET || '').trim();
  const region = String(process.env.MEDIA_S3_REGION || 'auto').trim();
  const accessKeyId = String(process.env.MEDIA_S3_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = String(process.env.MEDIA_S3_SECRET_ACCESS_KEY || '').trim();
  const publicBase = String(process.env.MEDIA_PUBLIC_BASE_URL || '').replace(/\/+$/, '');
  const prefix = String(process.env.MEDIA_S3_PREFIX || 'nhacualand-temp').replace(/^\/+|\/+$/g, '');

  const fileBuffer = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const safeBase = path.basename(filePath).replace(/[^a-zA-Z0-9._-]/g, '_');
  const objectKey = options.objectKey || `${prefix}/${Date.now()}_${safeBase}`;
  const mime = getMimeType(filePath);

  const endpointUrl = new URL(endpoint);
  const canonicalUri = `/${bucket}/${encodeS3Key(objectKey)}`;
  const uploadUrl = `${endpointUrl.origin}${canonicalUri}`;

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(fileBuffer);

  const canonicalHeaders =
    `content-type:${mime}\n` +
    `host:${endpointUrl.host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(Buffer.from(canonicalRequest, 'utf8'))
  ].join('\n');

  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, 's3');
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = hmacSha256(kSigning, stringToSign, 'hex');

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': mime,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      'Authorization': authorization
    },
    body: fileBuffer
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`S3/R2 Upload Error (HTTP ${res.status}): ${errText.slice(0, 300)}`);
  }

  return {
    url: `${publicBase}/${encodeS3Key(objectKey)}`,
    provider: getProvider(),
    objectKey,
    mime,
    ext,
    uploaded: true
  };
}

async function uploadToCloudinary(filePath) {
  const cloudName = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const uploadPreset = String(process.env.CLOUDINARY_UPLOAD_PRESET || '').trim();
  const apiKey = String(process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = String(process.env.CLOUDINARY_API_SECRET || '').trim();
  const folder = String(process.env.CLOUDINARY_FOLDER || 'nhacualand_temp').trim();

  const fileBuffer = fs.readFileSync(filePath);
  const mime = getMimeType(filePath);
  const isVideo = mime.startsWith('video/');
  const resourceType = isVideo ? 'video' : 'image';

  const form = new FormData();
  form.append('file', new Blob([fileBuffer], { type: mime }), path.basename(filePath));
  if (folder) form.append('folder', folder);

  if (uploadPreset) {
    form.append('upload_preset', uploadPreset);
  } else {
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');
    form.append('api_key', apiKey);
    form.append('timestamp', String(timestamp));
    form.append('signature', signature);
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`;
  const res = await fetch(endpoint, { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error || !data.secure_url) {
    const msg = data.error ? data.error.message : `HTTP ${res.status}`;
    throw new Error(`Cloudinary Upload Error: ${msg}`);
  }

  return {
    url: data.secure_url,
    provider: 'cloudinary',
    publicId: data.public_id || null,
    mime,
    uploaded: true
  };
}

async function uploadToCustomHttpEndpoint(filePath) {
  const endpoint = String(process.env.MEDIA_UPLOAD_ENDPOINT || '').trim();
  const token = String(process.env.MEDIA_UPLOAD_TOKEN || '').trim();
  const fieldName = String(process.env.MEDIA_UPLOAD_FIELD || 'file').trim();

  const fileBuffer = fs.readFileSync(filePath);
  const mime = getMimeType(filePath);
  const form = new FormData();
  form.append(fieldName, new Blob([fileBuffer], { type: mime }), path.basename(filePath));

  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(endpoint, { method: 'POST', headers, body: form });
  const data = await res.json().catch(() => ({}));
  const resolvedUrl = data.url || data.secure_url || data.public_url || (data.data && data.data.url);
  if (!res.ok || !resolvedUrl) {
    throw new Error(`HTTP Media Upload Error (HTTP ${res.status}): ${data.error || data.message || 'Thiếu trường url trong phản hồi'}`);
  }

  return {
    url: resolvedUrl,
    provider: 'http_upload',
    mime,
    uploaded: true
  };
}

/**
 * Chuyển đổi đầu vào media (URL từ xa hoặc file cục bộ) thành Public HTTPS URL
 */
async function resolvePublicMediaUrl(mediaInput, options = {}) {
  if (!mediaInput || typeof mediaInput !== 'string') {
    return { url: null, provider: 'none', uploaded: false };
  }

  const trimmed = mediaInput.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return { url: trimmed, provider: 'remote_passthrough', uploaded: false };
  }

  const resolvedPath = assertInsideWorkspace(trimmed);
  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`Không tìm thấy file media cục bộ để upload: ${resolvedPath}`);
  }

  const status = getMediaHostStatus();
  if (!status.configured) {
    return {
      url: null,
      provider: status.provider,
      uploaded: false,
      reason: status.provider === 'none'
        ? 'MEDIA_HOST_PROVIDER=none (chưa cấu hình host media công khai)'
        : `Thiếu biến cấu hình ${status.provider}: ${status.missing.join(', ')}`
    };
  }

  if (status.provider === 'r2' || status.provider === 's3') {
    return await uploadToS3Compatible(resolvedPath, options);
  }
  if (status.provider === 'cloudinary') {
    return await uploadToCloudinary(resolvedPath);
  }
  if (status.provider === 'http_upload') {
    return await uploadToCustomHttpEndpoint(resolvedPath);
  }

  return { url: null, provider: status.provider, uploaded: false, reason: `Provider không hỗ trợ: ${status.provider}` };
}

module.exports = {
  getProvider,
  getMediaHostStatus,
  resolvePublicMediaUrl,
  getMimeType
};
