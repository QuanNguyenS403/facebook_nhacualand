'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const makeWebhookPublisher = require('../../services/make_webhook_publisher');
const mediaHost = require('../../services/media_host');
const { publishDirect } = require('../../services/publish-executor');
const playwrightManager = require('../../services/playwright_manager');

function startMockServer(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('make_webhook_publisher: resolves per-platform URL and handles Accepted & JSON responses', async (t) => {
  const received = [];
  const { server, baseUrl } = await startMockServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    received.push({ headers: req.headers, body, url: req.url });

    if (req.url === '/json') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, post_id: 'fb_999', permalink: 'https://facebook.com/999' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Accepted');
  });

  t.after(() => server.close());

  const prevEnabled = process.env.MAKE_WEBHOOK_ENABLED;
  const prevUrl = process.env.MAKE_WEBHOOK_URL;
  const prevFbUrl = process.env.MAKE_WEBHOOK_FACEBOOK_URL;
  const prevSecret = process.env.MAKE_WEBHOOK_SECRET;

  process.env.MAKE_WEBHOOK_ENABLED = 'true';
  process.env.MAKE_WEBHOOK_URL = `${baseUrl}/accepted`;
  process.env.MAKE_WEBHOOK_FACEBOOK_URL = `${baseUrl}/json`;
  process.env.MAKE_WEBHOOK_SECRET = 'sec_123';

  t.after(() => {
    process.env.MAKE_WEBHOOK_ENABLED = prevEnabled;
    process.env.MAKE_WEBHOOK_URL = prevUrl;
    process.env.MAKE_WEBHOOK_FACEBOOK_URL = prevFbUrl;
    process.env.MAKE_WEBHOOK_SECRET = prevSecret;
  });

  assert.equal(makeWebhookPublisher.isMakeWebhookEnabled('facebook'), true);
  assert.equal(makeWebhookPublisher.getWebhookUrl('facebook'), `${baseUrl}/json`);
  assert.equal(makeWebhookPublisher.getWebhookUrl('threads'), `${baseUrl}/accepted`);

  const fbRes = await makeWebhookPublisher.publishViaMakeWebhook({
    platform: 'facebook',
    contentType: 'photo',
    message: 'Phòng sáng thoáng, gần chỗ làm, tối về ngủ ngon.',
    mediaUrl: 'https://media.nhacualand.com/test.png'
  });
  assert.equal(fbRes.success, true);
  assert.equal(fbRes.postId, 'fb_999');
  assert.equal(fbRes.permalink, 'https://facebook.com/999');

  const thRes = await makeWebhookPublisher.publishViaMakeWebhook({
    platform: 'threads',
    contentType: 'text',
    message: 'Tìm phòng buổi tối dễ bị ánh đèn đánh lừa lắm.'
  });
  assert.equal(thRes.success, true);
  assert.match(thRes.postId, /^make_threads_/);
  assert.equal(received[0].headers['x-make-apikey'], 'sec_123');
});

test('media_host: remote passthrough, config validation, and workspace guard', async () => {
  const remote = await mediaHost.resolvePublicMediaUrl('https://cdn.example.com/room.png');
  assert.equal(remote.url, 'https://cdn.example.com/room.png');
  assert.equal(remote.provider, 'remote_passthrough');

  await assert.rejects(
    () => mediaHost.resolvePublicMediaUrl(path.join(os.tmpdir(), 'outside.png')),
    /Workspace isolation violation/i
  );
});

test('publishDirect with MAKE_WEBHOOK + API_ONLY_MODE publishes 3 channels without launching Chrome', async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(path.resolve(__dirname, '../../data'), 'm7_test_'));
  const imgFile = path.join(tmpDir, 'sample.png');
  // Minimal valid 1x1 PNG
  fs.writeFileSync(imgFile, Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
    'hex'
  ));

  const webhookCalls = [];
  const { server, baseUrl } = await startMockServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    if (req.url === '/upload') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ url: 'https://media.nhacualand.com/uploaded_sample.png' }));
      return;
    }
    const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    webhookCalls.push(payload);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, post_id: `mk_${payload.platform}_1` }));
  });

  const origBeginBatch = playwrightManager.beginBatchSession;
  let browserInvoked = false;
  playwrightManager.beginBatchSession = async () => {
    browserInvoked = true;
    throw new Error('Chrome must NOT be invoked in API_ONLY_MODE');
  };

  const envBackup = {
    API_ONLY_MODE: process.env.API_ONLY_MODE,
    MAKE_WEBHOOK_ENABLED: process.env.MAKE_WEBHOOK_ENABLED,
    MAKE_WEBHOOK_URL: process.env.MAKE_WEBHOOK_URL,
    MEDIA_HOST_PROVIDER: process.env.MEDIA_HOST_PROVIDER,
    MEDIA_UPLOAD_ENDPOINT: process.env.MEDIA_UPLOAD_ENDPOINT,
    ALLOW_SYNTHETIC_FALLBACK_PUBLISH: process.env.ALLOW_SYNTHETIC_FALLBACK_PUBLISH,
    DRY_RUN: process.env.DRY_RUN
  };

  process.env.API_ONLY_MODE = 'true';
  process.env.MAKE_WEBHOOK_ENABLED = 'true';
  process.env.MAKE_WEBHOOK_URL = `${baseUrl}/hook`;
  process.env.MEDIA_HOST_PROVIDER = 'http_upload';
  process.env.MEDIA_UPLOAD_ENDPOINT = `${baseUrl}/upload`;
  process.env.ALLOW_SYNTHETIC_FALLBACK_PUBLISH = 'true';
  process.env.DRY_RUN = 'false';

  t.after(() => {
    server.close();
    playwrightManager.beginBatchSession = origBeginBatch;
    for (const [k, v] of Object.entries(envBackup)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  const result = await publishDirect({
    platform: 'all',
    contentType: 'photo',
    message: 'Phòng thoáng có cửa sổ đón gió mát cả ngày. Tối đi làm về mệt chỉ cần ngủ một giấc thật sâu là đủ.',
    media_url: imgFile,
    force: true
  });

  assert.equal(browserInvoked, false);
  assert.equal(result.success, true);
  assert.equal(result.facebook.engine, 'MAKE_WEBHOOK');
  assert.equal(result.instagram.engine, 'MAKE_WEBHOOK');
  assert.equal(result.threads.engine, 'MAKE_WEBHOOK');
  assert.equal(webhookCalls.length, 3);
  assert.equal(webhookCalls[1].media_url, 'https://media.nhacualand.com/uploaded_sample.png');
});
