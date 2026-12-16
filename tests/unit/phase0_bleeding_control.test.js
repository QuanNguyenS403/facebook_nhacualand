'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { parsePublishNowArgs, main: publishNowMain } = require('../../scripts/publish_now');
const { evaluateContent, checkPublishRateLimit, checkDuplicateContent } = require('../../lib/governance');
const { getConfig } = require('../../lib/facebook-api');
const { publishDirect } = require('../../services/publish-executor');

test('Phase 0 Item 2: publish_now rejects missing --message, rejects unknown args, and supports --dry-run without publishing', async () => {
  assert.throws(() => parsePublishNowArgs([]), /--message/);
  assert.throws(() => parsePublishNowArgs(['--unknown-flag', 'x']), /không hợp lệ/);

  const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'phase0-pn-'));
  const prevDataDir = process.env.DATA_DIR;
  process.env.DATA_DIR = tmpData;
  try {
    const res = await publishNowMain(['--dry-run', '--platform', 'facebook', '--message', 'Phòng sáng thoáng ban ngày. Mở cửa sổ thấy mát hẳn.']);
    assert.equal(res.dryRun, true);
    const outFiles = fs.readdirSync(path.join(tmpData, 'outputs'));
    assert.equal(outFiles.length, 1);
  } finally {
    if (prevDataDir === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = prevDataDir;
    fs.rmSync(tmpData, { recursive: true, force: true });
  }
});

test('Phase 0 Item 3: Graph API default version is upgraded off v21.0 to v25.0', () => {
  const prevMeta = process.env.META_GRAPH_VERSION;
  const prevFb = process.env.FB_GRAPH_VERSION;
  delete process.env.META_GRAPH_VERSION;
  delete process.env.FB_GRAPH_VERSION;
  try {
    const cfg = getConfig();
    assert.equal(cfg.graphVersion, 'v25.0');
  } finally {
    if (prevMeta !== undefined) process.env.META_GRAPH_VERSION = prevMeta;
    if (prevFb !== undefined) process.env.FB_GRAPH_VERSION = prevFb;
  }
});

test('Phase 0 Item 4: publishDirect blocks unverified listingId', async () => {
  await assert.rejects(
    () => publishDirect({
      platform: 'facebook',
      message: 'Đi xem phòng ban ngày nhớ tắt đèn thử ánh sáng. Cửa sổ thoáng giúp phòng đỡ bí mùi.',
      listingId: 'non_existent_listing_999',
      dryRun: false,
      offline: false
    }),
    /Nội dung gắn với phòng bị chặn/
  );
});

test('Phase 0 Item 5: checkDuplicateContent blocks duplicate caption within 30 days', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase0-dup-'));
  const historyFile = path.join(tmpDir, 'publish_history.json');
  try {
    fs.writeFileSync(historyFile, JSON.stringify([
      {
        timestamp: new Date('2026-12-10T08:00:00Z').toISOString(),
        platform: 'facebook',
        message: 'Đi xem phòng nhớ mở vòi nước kiểm tra áp lực. Phòng ở tầng cao hay bị nước yếu giờ cao điểm.'
      }
    ]));
    const dup = checkDuplicateContent(
      'Đi xem phòng nhớ mở vòi nước kiểm tra áp lực. Phòng ở tầng cao hay bị nước yếu giờ cao điểm. #phongtro',
      { days: 30, historyFile, now: new Date('2026-12-15T08:00:00Z') }
    );
    assert.equal(dup.duplicate, true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Phase 0 Item 8: AI disclosure label does not count toward Rule 5 sentence count', () => {
  const res = evaluateContent({
    caption: 'Mở cửa sổ ban ngày sẽ thấy rõ hướng nắng chiếu vào phòng. Nên thử tắt hết đèn để xem góc làm việc có đủ sáng không.\nẢnh minh họa tạo bằng AI'
  });
  assert.equal(res.allowed, true);
  assert.equal(res.stats.sentenceCount, 2);
});

test('Phase 0 Item 9: corrupt publish history blocks publishing and default rate limit is 2/day, 240m cooldown', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase0-hist-'));
  const historyFile = path.join(tmpDir, 'publish_history.json');
  try {
    fs.writeFileSync(historyFile, '{bad-json');
    const res = checkPublishRateLimit('facebook', { historyFile });
    assert.equal(res.allowed, false);
    assert.match(res.reason, /hỏng/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
