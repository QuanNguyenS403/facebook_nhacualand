'use strict';

/**
 * CLI EXECUTOR: PUBLISH NOW OMNICHANNEL FOR NHÀ CỦA LAND (nhacualand.com)
 * Phạm vi: Cô lập trong thư mục dự án Nhà Của Land.
 */

require('../lib/env-loader');
const fs = require('fs');
const path = require('path');
const { publishDirect } = require('../services/publish-executor');
const imageEngine = require('../services/image_engine');
const videoEngine = require('../services/video-engine');

function parsePublishNowArgs(args = []) {
  let contentType = 'feed';
  let message = '';
  let mediaUrl = null;
  let platform = process.env.PUBLISH_TARGETS || 'all';
  let force = false;
  let autoImage = false;
  let autoVideo = false;
  let dryRun = false;

  const takeValue = (idx, flag) => {
    if (idx + 1 >= args.length || String(args[idx + 1]).startsWith('-')) {
      throw new Error(`Thiếu giá trị cho tham số ${flag}.`);
    }
    return args[idx + 1];
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--type' || arg === '-t') {
      contentType = takeValue(i, arg);
      i++;
    } else if (arg === '--message' || arg === '-m') {
      message = takeValue(i, arg);
      i++;
    } else if (arg === '--media' || arg === '-f') {
      mediaUrl = takeValue(i, arg);
      i++;
    } else if (arg === '--platform' || arg === '-p') {
      platform = takeValue(i, arg);
      i++;
    } else if (arg === '--force') {
      force = true;
    } else if (arg === '--auto-image') {
      autoImage = true;
    } else if (arg === '--auto-video') {
      autoVideo = true;
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else {
      throw new Error(`Tham số không hợp lệ: ${arg}`);
    }
  }

  if (!String(message || '').trim()) {
    throw new Error('Bắt buộc truyền nội dung qua --message (-m). Không còn caption mặc định.');
  }

  return { contentType, message, mediaUrl, platform, force, autoImage, autoVideo, dryRun };
}

async function main(argv = process.argv.slice(2)) {
  const parsed = parsePublishNowArgs(argv);
  let { contentType, message, mediaUrl, platform, force, autoImage, autoVideo, dryRun } = parsed;

  if (!dryRun) {
    if (autoVideo && !mediaUrl) {
      const vid = await videoEngine.renderReel({ title: message.slice(0, 48) });
      mediaUrl = vid.file_path;
      contentType = 'reel';
    } else if (autoImage && !mediaUrl) {
      const img = await imageEngine.generateImage({ prompt: message.slice(0, 120), title: message.slice(0, 65) });
      mediaUrl = img.file_path;
      contentType = 'photo';
    }
  }

  console.log('================================================================');
  console.log('🚀 NHÀ CỦA LAND — XUẤT BẢN ĐA KÊNH (FANPAGE + IG + THREADS)');
  console.log('================================================================');
  console.log(`📌 Kênh đích: ${platform.toUpperCase()}`);
  console.log(`📝 Định dạng: ${contentType.toUpperCase()} | DryRun: ${dryRun}`);
  console.log(`💬 Nội dung: "${message.slice(0, 120)}..."`);
  if (mediaUrl) console.log(`🎬 File Media: ${mediaUrl}`);
  console.log('----------------------------------------------------------------\n');

  if (dryRun) {
    const outDir = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'), 'outputs');
    fs.mkdirSync(outDir, { recursive: true });
    const stagingPath = path.join(outDir, `dry_run_publish_${Date.now()}.json`);
    const payload = {
      dryRun: true,
      platform,
      contentType,
      message,
      media_url: mediaUrl,
      timestamp: new Date().toISOString()
    };
    fs.writeFileSync(stagingPath, JSON.stringify(payload, null, 2), 'utf8');
    console.log(`🧪 [DRY-RUN] Không thực hiện đăng thật. Đã ghi staging: ${stagingPath}`);
    return payload;
  }

  const res = await publishDirect({
    platform,
    contentType,
    message,
    media_url: mediaUrl,
    force
  });

  console.log('\n🎉 KẾT QUẢ XUẤT BẢN ĐA KÊNH:');
  console.log(JSON.stringify(res, null, 2));
  return res;
}

if (require.main === module) {
  main()
    .then(() => {
      process.exitCode = 0;
      const drainTimer = setTimeout(() => process.exit(0), 500);
      if (drainTimer.unref) drainTimer.unref();
    })
    .catch(err => {
      console.error('❌ Lỗi xuất bản:', err.message);
      process.exit(1);
    });
}

module.exports = { parsePublishNowArgs, main };
