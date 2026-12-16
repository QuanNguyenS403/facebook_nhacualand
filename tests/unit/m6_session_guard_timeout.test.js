'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

function makeWorkspaceTmp(prefix) {
  const base = path.resolve(__dirname, '../.m6_tmp');
  fs.mkdirSync(base, { recursive: true });
  return fs.mkdtempSync(path.join(base, prefix));
}

describe('M6 — Session Isolation, Instagram Brand Guard Precheck & Instant Fallback', () => {
  it('ai_pipeline.callGemini falls back instantly on timeout without waiting for 2nd model', async () => {
    const genaiPath = require.resolve('@google/genai');
    const originalGenai = require.cache[genaiPath];
    const pipelinePath = require.resolve('../../services/ai_pipeline');
    delete require.cache[pipelinePath];

    let callCount = 0;
    require.cache[genaiPath] = {
      id: genaiPath,
      filename: genaiPath,
      loaded: true,
      exports: {
        GoogleGenAI: class MockGoogleGenAI {
          constructor() {
            this.interactions = {
              create: () => {
                callCount += 1;
                return new Promise(() => {}); // Never resolves -> triggers timeout
              }
            };
          }
        }
      }
    };

    const prevKey = process.env.GEMINI_API_KEY;
    const prevOffline = process.env.OFFLINE_MODE;
    const prevTimeout = process.env.GEMINI_TEXT_TIMEOUT_MS;
    process.env.GEMINI_API_KEY = 'mock-key';
    process.env.OFFLINE_MODE = 'false';
    process.env.GEMINI_TEXT_TIMEOUT_MS = '1000';

    try {
      const { callGemini } = require('../../services/ai_pipeline');
      const start = Date.now();
      const raw = await callGemini('Phòng trọ buổi tối và ánh sáng ban ngày');
      const elapsed = Date.now() - start;

      const parsed = JSON.parse(raw);
      assert.ok(parsed.facebook_caption);
      assert.equal(callCount, 1, 'Should break after first timeout and fallback immediately');
      assert.ok(elapsed < 1800, `Expected fast fallback (<1800ms), got ${elapsed}ms`);
    } finally {
      process.env.GEMINI_API_KEY = prevKey;
      process.env.OFFLINE_MODE = prevOffline;
      if (prevTimeout === undefined) delete process.env.GEMINI_TEXT_TIMEOUT_MS;
      else process.env.GEMINI_TEXT_TIMEOUT_MS = prevTimeout;
      delete require.cache[pipelinePath];
      if (originalGenai) require.cache[genaiPath] = originalGenai;
      else delete require.cache[genaiPath];
    }
  });

  it('ImageEngine falls back immediately after Google Flow & Gemini API timeout', async () => {
    const tmpDir = makeWorkspaceTmp('m6_img_');
    const prevDataDir = process.env.DATA_DIR;
    const prevDryRun = process.env.DRY_RUN;
    const prevFlowEnabled = process.env.GOOGLE_FLOW_ENABLED;
    const prevKey = process.env.GEMINI_API_KEY;
    const prevFlowTimeout = process.env.GOOGLE_FLOW_IMAGE_TIMEOUT_MS;
    const prevImgTimeout = process.env.GEMINI_IMAGE_TIMEOUT_MS;
    const prevSkipZeroQuota = process.env.GEMINI_SKIP_ZERO_QUOTA_MODELS;

    process.env.DATA_DIR = tmpDir;
    process.env.DRY_RUN = 'false';
    process.env.GOOGLE_FLOW_ENABLED = 'true';
    process.env.GEMINI_API_KEY = 'mock-key';
    process.env.GOOGLE_FLOW_IMAGE_TIMEOUT_MS = '5000';
    process.env.GEMINI_IMAGE_TIMEOUT_MS = '3000';
    process.env.GEMINI_SKIP_ZERO_QUOTA_MODELS = 'false';

    const flowAgent = require('../../services/google_flow_agent');
    const origFlowGen = flowAgent.generateImage;
    flowAgent.generateImage = () => new Promise(() => {}); // Simulate Flow hang

    const genaiPath = require.resolve('@google/genai');
    const originalGenai = require.cache[genaiPath];
    const enginePath = require.resolve('../../services/image_engine');
    delete require.cache[enginePath];

    let apiCalls = 0;
    require.cache[genaiPath] = {
      id: genaiPath,
      filename: genaiPath,
      loaded: true,
      exports: {
        GoogleGenAI: class MockGenAI {
          constructor() {
            this.interactions = {
              create: () => {
                apiCalls += 1;
                return new Promise(() => {}); // Simulate Gemini Image hang
              }
            };
          }
        }
      }
    };

    try {
      const imageEngine = require('../../services/image_engine');
      const res = await imageEngine.generateImage({
        prompt: 'Bright studio apartment',
        aspectRatio: '3:4',
        mode: 'AUTO'
      });
      assert.equal(res.success, true);
      assert.equal(res.engine, 'FFMPEG_ARCHITECTURAL_FALLBACK');
      assert.equal(apiCalls, 1, 'Should stop after first API timeout and render fallback');
      assert.ok(fs.existsSync(res.filePath));
    } finally {
      flowAgent.generateImage = origFlowGen;
      if (prevDataDir === undefined) delete process.env.DATA_DIR;
      else process.env.DATA_DIR = prevDataDir;
      if (prevDryRun === undefined) delete process.env.DRY_RUN;
      else process.env.DRY_RUN = prevDryRun;
      if (prevFlowEnabled === undefined) delete process.env.GOOGLE_FLOW_ENABLED;
      else process.env.GOOGLE_FLOW_ENABLED = prevFlowEnabled;
      if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = prevKey;
      if (prevFlowTimeout === undefined) delete process.env.GOOGLE_FLOW_IMAGE_TIMEOUT_MS;
      else process.env.GOOGLE_FLOW_IMAGE_TIMEOUT_MS = prevFlowTimeout;
      if (prevImgTimeout === undefined) delete process.env.GEMINI_IMAGE_TIMEOUT_MS;
      else process.env.GEMINI_IMAGE_TIMEOUT_MS = prevImgTimeout;
      if (prevSkipZeroQuota === undefined) delete process.env.GEMINI_SKIP_ZERO_QUOTA_MODELS;
      else process.env.GEMINI_SKIP_ZERO_QUOTA_MODELS = prevSkipZeroQuota;
      delete require.cache[enginePath];
      if (originalGenai) require.cache[genaiPath] = originalGenai;
      else delete require.cache[genaiPath];
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('ImageEngine aborts Google Flow and closes its browser sessions on timeout before fallback', async () => {
    const tmpDir = makeWorkspaceTmp('m6_abort_');
    const prevDataDir = process.env.DATA_DIR;
    const prevDryRun = process.env.DRY_RUN;
    const prevFlowEnabled = process.env.GOOGLE_FLOW_ENABLED;
    const prevKey = process.env.GEMINI_API_KEY;
    const prevFlowTimeout = process.env.GOOGLE_FLOW_IMAGE_TIMEOUT_MS;

    process.env.DATA_DIR = tmpDir;
    process.env.DRY_RUN = 'false';
    process.env.GOOGLE_FLOW_ENABLED = 'true';
    delete process.env.GEMINI_API_KEY;
    process.env.GOOGLE_FLOW_IMAGE_TIMEOUT_MS = '5000';

    const flowAgent = require('../../services/google_flow_agent');
    const origFlowGen = flowAgent.generateImage;
    const origClose = flowAgent.closeActiveSessions;
    let capturedSignal = null;
    let closeCalls = 0;
    let abortedWhenClosed = null;
    flowAgent.generateImage = ({ signal }) => {
      capturedSignal = signal;
      return new Promise(() => {});
    };
    flowAgent.closeActiveSessions = async () => {
      closeCalls += 1;
      abortedWhenClosed = Boolean(capturedSignal && capturedSignal.aborted);
      return 0;
    };

    const enginePath = require.resolve('../../services/image_engine');
    delete require.cache[enginePath];

    try {
      const imageEngine = require('../../services/image_engine');
      const res = await imageEngine.generateImage({
        prompt: 'Bright studio apartment',
        aspectRatio: '3:4',
        mode: 'AUTO'
      });
      assert.equal(res.success, true);
      assert.equal(res.engine, 'FFMPEG_ARCHITECTURAL_FALLBACK');
      assert.ok(capturedSignal, 'AbortSignal must be passed to googleFlowAgent.generateImage');
      assert.equal(capturedSignal.aborted, true);
      assert.equal(closeCalls, 1, 'closeActiveSessions must be called once on timeout');
      assert.equal(abortedWhenClosed, true, 'signal must be aborted before sessions are closed');
    } finally {
      flowAgent.generateImage = origFlowGen;
      flowAgent.closeActiveSessions = origClose;
      if (prevDataDir === undefined) delete process.env.DATA_DIR;
      else process.env.DATA_DIR = prevDataDir;
      if (prevDryRun === undefined) delete process.env.DRY_RUN;
      else process.env.DRY_RUN = prevDryRun;
      if (prevFlowEnabled === undefined) delete process.env.GOOGLE_FLOW_ENABLED;
      else process.env.GOOGLE_FLOW_ENABLED = prevFlowEnabled;
      if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = prevKey;
      if (prevFlowTimeout === undefined) delete process.env.GOOGLE_FLOW_IMAGE_TIMEOUT_MS;
      else process.env.GOOGLE_FLOW_IMAGE_TIMEOUT_MS = prevFlowTimeout;
      delete require.cache[enginePath];
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('publishDirect isolates SESSION_EXPIRED on Facebook/Threads while Instagram succeeds', async () => {
    const tmpDir = makeWorkspaceTmp('m6_pub_');
    const imgPath = path.join(tmpDir, 'sample.png');
    fs.writeFileSync(imgPath, Buffer.from('fake-png-bytes'));

    const prevDataDir = process.env.DATA_DIR;
    const prevDryRun = process.env.DRY_RUN;
    const prevOffline = process.env.OFFLINE_MODE;
    process.env.DATA_DIR = tmpDir;
    process.env.DRY_RUN = 'false';
    process.env.OFFLINE_MODE = 'false';

    const fbApi = require('../../lib/facebook-api');
    const metaPub = require('../../services/meta_playwright_publisher');
    const igPub = require('../../services/instagram_playwright_publisher');
    const thPub = require('../../services/threads_playwright_publisher');
    const pwMgr = require('../../services/playwright_manager');

    const origVerifyToken = fbApi.verifyToken;
    const origMetaPublish = metaPub.publish;
    const origIgPublish = igPub.publish;
    const origThPublish = thPub.publish;
    const origBeginBatch = pwMgr.beginBatchSession;
    const origEndBatch = pwMgr.endBatchSession;

    fbApi.verifyToken = async () => ({ valid: false });
    pwMgr.beginBatchSession = async () => ({ isBatchShared: true });
    pwMgr.endBatchSession = async () => {};
    metaPub.publish = async () => ({
      success: false,
      platform: 'facebook',
      sessionExpired: true,
      remedyCommand: 'npm run social:session',
      error: 'Phiên Facebook trong Profile 38 đã hết hạn.'
    });
    igPub.publish = async () => ({
      success: true,
      platform: 'instagram',
      engine: 'PLAYWRIGHT_IG',
      postId: 'ig_ok_123'
    });
    thPub.publish = async () => ({
      success: false,
      platform: 'threads',
      sessionExpired: true,
      remedyCommand: 'npm run social:session',
      error: 'Phiên Threads (@nhacualand) trong Profile 38 đã hết hạn.'
    });

    try {
      const { publishDirect } = require('../../services/publish-executor');
      const res = await publishDirect({
        platform: 'all',
        contentType: 'photo',
        message: 'Đi xem phòng nhớ kiểm tra cửa sổ ban ngày. Tối về ngủ một giấc cho thoải mái.',
        media_url: imgPath,
        force: true
      });

      assert.equal(res.partialSuccess, true);
      assert.equal(res.success, false);
      assert.deepEqual(res.successfulTargets, ['instagram']);
      assert.deepEqual(res.sessionExpiredTargets, ['facebook', 'threads']);
      assert.equal(res.facebook.status, 'SESSION_EXPIRED');
      assert.equal(res.facebook.remedyCommand, 'npm run social:session');
      assert.equal(res.threads.status, 'SESSION_EXPIRED');
      assert.equal(res.instagram.status, 'VERIFIED');
    } finally {
      fbApi.verifyToken = origVerifyToken;
      metaPub.publish = origMetaPublish;
      igPub.publish = origIgPublish;
      thPub.publish = origThPublish;
      pwMgr.beginBatchSession = origBeginBatch;
      pwMgr.endBatchSession = origEndBatch;
      if (prevDataDir === undefined) delete process.env.DATA_DIR;
      else process.env.DATA_DIR = prevDataDir;
      if (prevDryRun === undefined) delete process.env.DRY_RUN;
      else process.env.DRY_RUN = prevDryRun;
      if (prevOffline === undefined) delete process.env.OFFLINE_MODE;
      else process.env.OFFLINE_MODE = prevOffline;
      const { closeAllDbs } = require('../../lib/db');
      closeAllDbs();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('company_orchestrator aborts before media rendering when Instagram Brand Guard precheck fails', async () => {
    const tmpDir = makeWorkspaceTmp('m6_orch_');
    const prevDataDir = process.env.DATA_DIR;
    const prevDryRun = process.env.DRY_RUN;
    const prevOffline = process.env.OFFLINE_MODE;
    const prevAutoPub = process.env.AUTO_PUBLISH;
    const prevPrecheck = process.env.PRECHECK_INSTAGRAM_SESSION;

    process.env.DATA_DIR = tmpDir;
    process.env.DRY_RUN = 'false';
    process.env.OFFLINE_MODE = 'false';
    process.env.AUTO_PUBLISH = 'true';
    process.env.PRECHECK_INSTAGRAM_SESSION = 'true';

    const fbApi = require('../../lib/facebook-api');
    const igPub = require('../../services/instagram_playwright_publisher');
    const imgEngine = require('../../services/image_engine');
    const researchAgent = require('../../services/research_agent');
    const council = require('../../services/agent_council');

    const origVerifyToken = fbApi.verifyToken;
    const origPrecheck = igPub.precheckSession;
    const origImgGen = imgEngine.generateImage;
    const origResearch = researchAgent.conductResearch;
    const origCouncil = council.runMultiAgentRoundtable;

    let renderCalled = false;
    fbApi.verifyToken = async () => ({ valid: false, can_auto_publish_instagram: false });
    igPub.precheckSession = async () => ({
      ok: false,
      loggedIn: true,
      matched: false,
      expected: 'nhacualand',
      detectedHandle: 'other_brand',
      sessionExpired: false,
      blockedByBrandAssetGuard: true,
      remedyCommand: 'npm run social:session',
      reason: 'Brand Asset Guard: Instagram đang đăng nhập "@other_brand", khác với "@nhacualand".'
    });
    imgEngine.generateImage = async () => {
      renderCalled = true;
      return {};
    };
    researchAgent.conductResearch = async ({ topic }) => ({
      briefId: 'brief_test',
      insights: [topic],
      painPoints: [],
      renterTips: [],
      domainFacts: [],
      evidenceRefs: ['ev_1']
    });
    council.runMultiAgentRoundtable = async () => ({
      workOrderId: 'wo_test',
      generatedCopy: {
        title: 'Phòng sáng thoáng',
        facebook_caption: 'Đi xem phòng nhớ mở cửa sổ vào ban ngày. Đừng chỉ xem qua vài tấm ảnh chụp buổi tối.',
        instagram_caption: 'Đi xem phòng nhớ mở cửa sổ vào ban ngày. Đừng chỉ xem qua vài tấm ảnh chụp buổi tối.',
        threads_caption: 'Đi xem phòng nhớ mở cửa sổ vào ban ngày. Đừng chỉ xem qua vài tấm ảnh chụp buổi tối.',
        visual_prompt: 'Bright sunlit studio room'
      }
    });

    try {
      const { runAutonomousCycle } = require('../../scripts/company_orchestrator');
      const res = await runAutonomousCycle({
        customTopic: 'Kiểm tra ánh sáng ban ngày',
        mediaMode: 'image',
        platform: 'instagram',
        dryRun: false,
        offline: false
      });

      assert.equal(renderCalled, false, 'Should abort BEFORE rendering media');
      assert.equal(res.abortedBeforeRender, true);
      assert.equal(res.media, null);
      assert.equal(res.publishResult.instagram.status, 'BRAND_GUARD_BLOCKED');
      assert.deepEqual(res.publishResult.brandBlockedTargets, ['instagram']);
    } finally {
      fbApi.verifyToken = origVerifyToken;
      igPub.precheckSession = origPrecheck;
      imgEngine.generateImage = origImgGen;
      researchAgent.conductResearch = origResearch;
      council.runMultiAgentRoundtable = origCouncil;
      if (prevDataDir === undefined) delete process.env.DATA_DIR;
      else process.env.DATA_DIR = prevDataDir;
      if (prevDryRun === undefined) delete process.env.DRY_RUN;
      else process.env.DRY_RUN = prevDryRun;
      if (prevOffline === undefined) delete process.env.OFFLINE_MODE;
      else process.env.OFFLINE_MODE = prevOffline;
      if (prevAutoPub === undefined) delete process.env.AUTO_PUBLISH;
      else process.env.AUTO_PUBLISH = prevAutoPub;
      if (prevPrecheck === undefined) delete process.env.PRECHECK_INSTAGRAM_SESSION;
      else process.env.PRECHECK_INSTAGRAM_SESSION = prevPrecheck;
      const { closeAllDbs } = require('../../lib/db');
      closeAllDbs();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('CUSTOMER_MEDIA_QA_GATE blocks flat synthetic gradient placeholders while passing rich visual media', async () => {
    const tmpDir = makeWorkspaceTmp('m6_qa_');
    const prevDataDir = process.env.DATA_DIR;
    process.env.DATA_DIR = tmpDir;
    const hf = require('../../services/hyperframes_ffmpeg');
    const imgEngine = require('../../services/image_engine');
    const flowAgent = require('../../services/google_flow_agent');
    const { execFileSync } = require('child_process');

    try {
      const flatPng = path.join(tmpDir, 'images', 'flat_placeholder.png');
      await imgEngine.renderCleanArchitecturalFallback({ outputPath: flatPng, aspectRatio: '3:4' });
      const flatImgGate = await hf.verifyCustomerPublishableMedia(flatPng, { type: 'image' });
      assert.equal(flatImgGate.passed, false, 'Must block flat gradient placeholder PNG');

      const flatMp4 = path.join(tmpDir, 'videos', 'flat_placeholder.mp4');
      flowAgent.renderFallbackCinematic({ outputPath: flatMp4, title: 'Test', aspectRatio: '9:16', duration: 3 });
      const flatVidGate = await hf.verifyCustomerPublishableMedia(flatMp4, { type: 'video' });
      assert.equal(flatVidGate.passed, false, 'Must block flat gradient placeholder MP4');

      const engineBlocked = await hf.verifyCustomerPublishableMedia(flatPng, {
        type: 'image',
        engine: 'FFMPEG_ARCHITECTURAL_FALLBACK'
      });
      assert.equal(engineBlocked.passed, false);

      const richPng = path.join(tmpDir, 'images', 'rich_scene.png');
      execFileSync('ffmpeg', [
        '-y', '-f', 'lavfi', '-i', 'nullsrc=s=1080x1440:d=1',
        '-vf', 'geq=random(1)*255:128:128',
        '-frames:v', '1', richPng
      ], { stdio: 'pipe', timeout: 20000 });
      const richGate = await hf.verifyCustomerPublishableMedia(richPng, {
        type: 'image',
        engine: 'GOOGLE_FLOW_IMAGE_PLAYWRIGHT'
      });
      assert.equal(richGate.passed, true, `Rich visual media should pass QA gate: ${richGate.reason}`);
    } finally {
      if (prevDataDir === undefined) delete process.env.DATA_DIR;
      else process.env.DATA_DIR = prevDataDir;
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('PromptArchitect strips dirty/mouldy/messy words and VideoEngine accepts timeline storyboard beats', async () => {
    const promptArchitect = require('../../services/prompt_architect');
    const arch = promptArchitect.buildArchitecturalPrompt({
      prompt: 'A dirty mouldy rental room with stained peeling paint and messy unmade bed near window',
      aspectRatio: '3:4'
    });
    assert.equal(/\b(dirty|mouldy|moldy|stained|peeling paint|messy|unmade)\b/i.test(arch.prompt), false);

    const veo = promptArchitect.buildVeoVideoPrompt({
      topic: 'Kiểm tra ánh sáng ban ngày',
      scenes: [
        { start_sec: 0, end_sec: 3, visual_action: 'Doorway reveal into bright window with clean oak floor' },
        { start_sec: 3, end_sec: 6, visual_action: 'Smooth pan past dirty stained wall to tidy desk' }
      ],
      aspectRatio: '9:16'
    });
    assert.match(veo, /Doorway reveal into bright window/i);
    assert.equal(/\b(dirty|stained)\b/i.test(veo), false);

    const tmpDir = makeWorkspaceTmp('m6_timeline_');
    const prevDataDir = process.env.DATA_DIR;
    const prevDryRun = process.env.DRY_RUN;
    const prevFlow = process.env.GOOGLE_FLOW_ENABLED;
    process.env.DATA_DIR = tmpDir;
    process.env.DRY_RUN = 'true';
    process.env.GOOGLE_FLOW_ENABLED = 'false';

    const veoEngine = require('../../services/veo_video_engine');
    const origCreate = veoEngine.createRealisticVideo;
    let capturedScenes = null;
    veoEngine.createRealisticVideo = async (opts) => {
      capturedScenes = opts.scenes;
      return origCreate.call(veoEngine, opts);
    };

    try {
      const videoEngine = require('../../services/video-engine');
      const res = await videoEngine.renderReel({
        title: 'Phòng thoáng sáng',
        hook: 'Kiểm tra ánh sáng ban ngày',
        timeline: [
          { start_sec: 0, end_sec: 3, visual_action: 'Beat 1 sunlit window reveal' },
          { start_sec: 3, end_sec: 6, visual_action: 'Beat 2 tidy desk and wardrobe' }
        ],
        duration: 3,
        aspectRatio: '9:16',
        dryRun: true
      });
      assert.equal(res.success, true);
      assert.ok(Array.isArray(capturedScenes) && capturedScenes.length === 2);
      assert.match(capturedScenes[0].visual_action, /Beat 1/);
    } finally {
      veoEngine.createRealisticVideo = origCreate;
      if (prevDataDir === undefined) delete process.env.DATA_DIR;
      else process.env.DATA_DIR = prevDataDir;
      if (prevDryRun === undefined) delete process.env.DRY_RUN;
      else process.env.DRY_RUN = prevDryRun;
      if (prevFlow === undefined) delete process.env.GOOGLE_FLOW_ENABLED;
      else process.env.GOOGLE_FLOW_ENABLED = prevFlow;
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
