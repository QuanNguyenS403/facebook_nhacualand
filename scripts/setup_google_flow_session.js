'use strict';

/**
 * GOOGLE FLOW / VEO SESSION SETUP & VERIFICATION
 * 
 * Script hỗ trợ thiết lập phiên đăng nhập vĩnh viễn cho Google Flow:
 * - Mở trình duyệt Chrome với profile kiên định `D:\Facebook\data\browser_profile`.
 * - Điều hướng tới `https://flow.google.com/`.
 * - Sau khi người dùng đăng nhập 1 lần duy nhất, toàn bộ Cookie, Token và LocalStorage
 *   sẽ được lưu vĩnh viễn trong máy.
 * - Mọi lần tạo video sau đó, AI Agent sẽ tự động chạy ngầm (headless) mà không cần hỏi lại.
 */

const googleFlowAgent = require('../services/google_flow_agent');
const playwrightManager = require('../services/playwright_manager');

async function setup() {
  const args = process.argv.slice(2);
  const switchAccount = args.includes('--switch') || args.includes('--force');

  console.log('================================================================');
  console.log('🔑 THIẾT LẬP / ĐỔI TÀI KHOẢN GOOGLE FLOW & VEO (PROFILE 38)');
  console.log('================================================================\n');

  if (!switchAccount) {
    console.log('1. Đang kiểm tra phiên hiện tại...');
    try {
      const session = await googleFlowAgent.checkSession();
      if (session.ready) {
        console.log('🎉 Phiên làm việc Google Flow ĐÃ SẴN SÀNG! AI Agent có thể tự động tạo video ngầm.');
        console.log('👉 Nếu muốn đổi sang tài khoản Google khác nhiều tín dụng hơn, chạy: npm run video:switch');
        return;
      }
    } catch (e) {
      console.log('   Chưa có phiên đăng nhập hợp lệ.');
    }
  } else {
    console.log('🔄 Chế độ đổi tài khoản Google Flow (--switch): đang mở trình duyệt toàn màn hình...');
  }

  console.log('\n2. Đang mở trình duyệt Chrome (tỉ lệ hiển thị chuẩn theo màn hình)...');
  console.log('👉 Cửa sổ Chrome sẽ mở tối đa (maximized) để không bị cắt góc phải.');
  console.log('👉 Bạn có thể bấm vào ảnh đại diện góc phải trên Flow hoặc dùng tab AccountChooser để đổi sang tài khoản Google nhiều tín dụng hơn.');
  console.log('👉 Khi đã vào được giao diện Flow với tài khoản mới, hãy đóng cửa sổ trình duyệt để lưu vĩnh viễn.\n');

  const flowUrl = process.env.GOOGLE_FLOW_URL || 'https://flow.google.com/';
  const targetUrl = switchAccount
    ? `https://accounts.google.com/AccountChooser?continue=${encodeURIComponent(flowUrl)}`
    : flowUrl;

  const { context, page } = await googleFlowAgent.openInteractiveSessionLogin({ targetUrl });

  if (switchAccount) {
    const flowTab = await playwrightManager.newPage(context);
    await flowTab.goto(flowUrl, { waitUntil: 'domcontentloaded' }).catch(() => {});
  }

  // Lắng nghe điều hướng để thông báo khi đăng nhập thành công
  page.on('framenavigated', async (frame) => {
    if (frame === page.mainFrame()) {
      const url = frame.url();
      if (!url.includes('/about') && !url.includes('accounts.google.com') && !url.includes('ServiceLogin')) {
        console.log('🎉 XÁC NHẬN THÀNH CÔNG: Đã đăng nhập vào Google Flow!');
        console.log('💾 Phiên làm việc đã được lưu vĩnh viễn vào profile hệ thống.');
      }
    }
  });

  console.log('⏳ Trình duyệt đang mở. Đóng cửa sổ khi bạn hoàn tất đổi tài khoản...');
  await new Promise((resolve) => {
    context.on('close', () => {
      console.log('\n🎉 ĐÃ LƯU PHIÊN GOOGLE FLOW MỚI VÀO PROFILE 38!');
      resolve();
    });
  });
}

setup().catch(err => {
  console.error('Lỗi thiết lập:', err.message);
});
