'use strict';

/**
 * KIỂM TRA CẤU HÌNH MAKE.COM WEBHOOK BRIDGE & PUBLIC MEDIA HOST (24/7 ZERO-BROWSER)
 * Chạy kiểm tra cấu hình:  npm run test:make
 * Gửi 1 payload test thật: node scripts/test_make_webhook.js --send-test
 */

require('../lib/env-loader');
const makeWebhookPublisher = require('../services/make_webhook_publisher');
const mediaHost = require('../services/media_host');

async function main() {
  const sendTest = process.argv.includes('--send-test');
  const makeStatus = makeWebhookPublisher.getMakeStatus();
  const mediaStatus = mediaHost.getMediaHostStatus();

  console.log('================================================================');
  console.log('🔗 KIỂM TRA MAKE.COM WEBHOOK BRIDGE & PUBLIC MEDIA HOST');
  console.log('================================================================');
  console.log(`- API_ONLY_MODE:        ${process.env.API_ONLY_MODE === 'true' ? '✅ true (Không mở Chrome Profile 38)' : 'ℹ️ false'}`);
  console.log(`- GOOGLE_FLOW_ENABLED:  ${process.env.GOOGLE_FLOW_ENABLED === 'true' ? '⚠️ true (Vẫn dùng Chrome)' : '✅ false (Không mở Chrome)'}`);
  console.log(`- MAKE_WEBHOOK_ENABLED: ${makeStatus.enabled ? '✅ true' : '❌ false'}`);
  console.log(`- Webhook Facebook:     ${makeStatus.perPlatform.facebook ? '✅ Đã cấu hình' : '⚠️ Chưa có URL'}`);
  console.log(`- Webhook Instagram:    ${makeStatus.perPlatform.instagram ? '✅ Đã cấu hình' : '⚠️ Chưa có URL'}`);
  console.log(`- Webhook Threads:      ${makeStatus.perPlatform.threads ? '✅ Đã cấu hình' : '⚠️ Chưa có URL'}`);
  console.log(`- Public Media Host:    ${mediaStatus.configured ? `✅ ${mediaStatus.provider}` : `⚠️ ${mediaStatus.provider} (Thiếu: ${mediaStatus.missing.join(', ') || 'chưa chọn provider'})`}`);

  if (sendTest) {
    if (!makeStatus.enabled || !makeStatus.anyConfigured) {
      console.error('\n❌ Chưa thể gửi test vì MAKE_WEBHOOK_ENABLED != true hoặc chưa điền MAKE_WEBHOOK_URL trong .env.');
      process.exit(1);
    }
    console.log('\n🚀 Đang gửi test payload tới Make.com Webhook...');
    const res = await makeWebhookPublisher.publishViaMakeWebhook({
      platform: 'facebook',
      contentType: 'feed',
      message: 'Test kết nối AI Agent Nhà Của Land tới Make.com Webhook.',
      isTest: true
    });
    console.log('✅ Make.com Webhook phản hồi thành công:', JSON.stringify(res, null, 2));
  }
}

main().catch(err => {
  console.error('❌ Lỗi:', err.message);
  process.exit(1);
});
