'use strict';

/**
 * MULTI-AGENT SEQUENTIAL ROUNDTABLE COUNCIL — NHÀ CỦA LAND (D:\Facebook)
 * Hợp đồng F7:
 * Thực thi tuần tự 6 vai trò:
 *   Researcher -> Strategist -> Copywriter -> Rule5Critic -> MediaDirector -> PublisherCoordinator
 * Lưu biên bản cuộc họp vào DATA_DIR/meetings/ và đồng bộ Work Order.
 */

require('../lib/env-loader');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { generatePost, generateVideoScript } = require('./ai_pipeline');
const { evaluateOmnichannelCaptions } = require('../lib/governance');
const { openDb } = require('../lib/db');
const {
  SKILL_VERSION,
  getSkillPromptContext,
  evaluateUtility,
  buildEducationFallbackBrief
} = require('../lib/social-editor-skill');
const workOrderGateway = require('./work-order-gateway');

const COUNCIL_ROLES = [
  'Researcher',
  'Strategist',
  'Copywriter',
  'Rule5Critic',
  'MediaDirector',
  'PublisherCoordinator'
];

function getMeetingsDir() {
  const dataDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.resolve(__dirname, '../data');
  const dir = path.join(dataDir, 'meetings');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function nextMonotonicIso(prevMs) {
  const nowMs = Date.now();
  const ts = nowMs >= prevMs ? nowMs : prevMs;
  return { ms: ts, iso: new Date(ts).toISOString() };
}

async function runMultiAgentRoundtable({
  slot = {},
  researchBrief = null,
  dryRun = false,
  offline = process.env.OFFLINE_MODE === 'true'
} = {}) {
  const meetingId = `mtg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const format = String(slot.format || 'OMNICHANNEL_POST').toUpperCase();
  const isVideo = format.includes('REELS') || format.includes('VIDEO');
  const pillar = slot.pillar_id || slot.pillar_name || 'P1_STUDIO_LIGHT_LIVING';
  const topic = slot.concept_hook || 'Kinh nghiệm đi xem phòng thực tế ban ngày';
  const phases = [];
  let cursorMs = Date.now();

  const pushPhase = (role, decision, evidenceUsed = [], handoffCondition = 'PASS') => {
    const t = nextMonotonicIso(cursorMs);
    cursorMs = t.ms;
    phases.push({
      role,
      timestamp: t.iso,
      decision,
      evidenceUsed,
      handoffCondition
    });
  };

  // Phase 1: Researcher (S1)
  const researchSkill = getSkillPromptContext('research');
  const briefSummary = researchBrief
    ? {
        briefId: researchBrief.briefId || 'brief_inline',
        insights: researchBrief.insights || [],
        painPoints: researchBrief.painPoints || [],
        renterTips: researchBrief.renterTips || [],
        domainFacts: researchBrief.domainFacts || [],
        evidenceRefs: researchBrief.evidenceRefs || [],
        patternRef: researchBrief.patternRef || null,
        patternMechanic: researchBrief.patternMechanic || null,
        renterQuestion: researchBrief.renterQuestion || topic
      }
    : {
        briefId: 'brief_none',
        insights: [topic],
        painPoints: [],
        renterTips: [],
        domainFacts: [],
        evidenceRefs: [],
        patternRef: null,
        patternMechanic: null,
        renterQuestion: topic
      };

  const evidenceRefs = Array.isArray(slot.evidence_refs) && slot.evidence_refs.length > 0
    ? slot.evidence_refs
    : (briefSummary.evidenceRefs.length > 0 ? briefSummary.evidenceRefs : [briefSummary.briefId]);

  pushPhase(
    'Researcher',
    `Xác nhận góc tiếp cận từ brief ${briefSummary.briefId} (${researchSkill.skillVersion})`,
    evidenceRefs,
    'Brief đủ dữ kiện cho biên tập'
  );

  // Phase 2: Strategist (S2)
  const strategistSkill = getSkillPromptContext('strategist');
  const patternRef = slot.pattern_ref || briefSummary.patternRef || 'P01@1';
  const patternMechanic = slot.pattern_mechanic || briefSummary.patternMechanic || 'Cùng một góc phòng, thay một điều kiện và giải thích điều còn chưa biết.';
  const renterQuestion = slot.renter_question || briefSummary.renterQuestion || topic;
  const allowedClaims = Array.isArray(slot.listing_claims) ? slot.listing_claims : [];
  const requiredAsset = slot.required_asset || 'Hai cảnh cùng góc hoặc sơ đồ minh họa có nhãn rõ ràng';
  const channelStrategy = slot.channels || {
    facebook: 'Kể một tình huống đi xem phòng thực tế và cách xử lý',
    instagram: 'Nhấn mạnh một chi tiết trực quan dễ quan sát trong phòng',
    threads: 'Mở một câu hỏi ngắn để người đi thuê chia sẻ kinh nghiệm'
  };
  const angle = (briefSummary.painPoints && briefSummary.painPoints[0]) || topic;
  pushPhase(
    'Strategist',
    `Chốt trụ cột ${pillar}, mô típ ${patternRef} và chiến lược 3 kênh`,
    [pillar, patternRef, ...evidenceRefs.slice(0, 3)],
    'Chuyển sang Copywriter viết 3 biến thể'
  );

  // Phase 3: Copywriter (S3)
  const copySkill = getSkillPromptContext('copywriter');
  const prevOffline = process.env.OFFLINE_MODE;
  if (offline) process.env.OFFLINE_MODE = 'true';
  let generatedCopy;
  try {
    if (isVideo) {
      const script = await generateVideoScript({
        concept: topic,
        channelBrief: channelStrategy,
        renterQuestion,
        patternRef,
        patternMechanic,
        evidenceRefs,
        requiredAsset,
        skillContext: copySkill
      });
      const post = await generatePost({
        topic,
        pillar,
        format: 'REELS_ROOM_TOUR',
        channelBrief: channelStrategy,
        renterQuestion,
        patternRef,
        patternMechanic,
        allowedClaims,
        evidenceRefs,
        skillContext: copySkill
      });
      generatedCopy = { ...post, script };
    } else {
      generatedCopy = await generatePost({
        topic,
        pillar,
        format,
        channelBrief: channelStrategy,
        renterQuestion,
        patternRef,
        patternMechanic,
        allowedClaims,
        evidenceRefs,
        skillContext: copySkill
      });
    }
  } finally {
    if (offline) {
      if (prevOffline === undefined) delete process.env.OFFLINE_MODE;
      else process.env.OFFLINE_MODE = prevOffline;
    }
  }
  pushPhase(
    'Copywriter',
    `Hoàn thiện 3 biến thể caption cho Facebook, Instagram, Threads (${copySkill.skillVersion})`,
    ['ai_pipeline', patternRef],
    'Chuyển Rule5Critic kiểm định'
  );

  // Phase 4: Rule5Critic (S3 + S7 + REVISE_UTILITY)
  let gov = evaluateOmnichannelCaptions({
    facebook_caption: generatedCopy.facebook_caption || generatedCopy.body,
    instagram_caption: generatedCopy.instagram_caption || generatedCopy.body,
    threads_caption: generatedCopy.threads_caption || generatedCopy.body,
    title: generatedCopy.title
  });
  let utility = evaluateUtility({
    facebook_caption: generatedCopy.facebook_caption || generatedCopy.body,
    instagram_caption: generatedCopy.instagram_caption || generatedCopy.body,
    threads_caption: generatedCopy.threads_caption || generatedCopy.body
  });
  let revisionRounds = 0;
  while ((!gov.allowed || !utility.ok) && !offline && !dryRun && revisionRounds < 2) {
    revisionRounds++;
    const revisedCopy = await generatePost({
      topic: `${topic} (Lưu ý: viết mỗi caption Facebook, Instagram, Threads đúng 2-3 câu ngắn tách biệt bằng dấu chấm, nêu rõ thao tác kiểm tra thực tế)`,
      pillar,
      format: isVideo ? 'REELS_ROOM_TOUR' : format,
      channelBrief: channelStrategy,
      renterQuestion,
      patternRef,
      patternMechanic,
      allowedClaims,
      evidenceRefs,
      skillContext: copySkill
    });
    generatedCopy = { ...generatedCopy, ...revisedCopy };
    gov = evaluateOmnichannelCaptions({
      facebook_caption: generatedCopy.facebook_caption || generatedCopy.body,
      instagram_caption: generatedCopy.instagram_caption || generatedCopy.body,
      threads_caption: generatedCopy.threads_caption || generatedCopy.body,
      title: generatedCopy.title
    });
    utility = evaluateUtility({
      facebook_caption: generatedCopy.facebook_caption || generatedCopy.body,
      instagram_caption: generatedCopy.instagram_caption || generatedCopy.body,
      threads_caption: generatedCopy.threads_caption || generatedCopy.body
    });
  }
  if (!gov.allowed && gov.results && gov.results.facebook && gov.results.facebook.allowed) {
    const safeCap = generatedCopy.facebook_caption || generatedCopy.body;
    if (!gov.results.instagram.allowed) generatedCopy.instagram_caption = safeCap;
    if (!gov.results.threads.allowed) generatedCopy.threads_caption = safeCap;
    gov = evaluateOmnichannelCaptions({
      facebook_caption: generatedCopy.facebook_caption || generatedCopy.body,
      instagram_caption: generatedCopy.instagram_caption || generatedCopy.body,
      threads_caption: generatedCopy.threads_caption || generatedCopy.body,
      title: generatedCopy.title
    });
  }
  let fallbackUsed = false;
  if ((!gov.allowed || !utility.ok) && revisionRounds >= 2) {
    fallbackUsed = true;
    buildEducationFallbackBrief(topic);
  }
  const criticVerdict = !gov.allowed
    ? `REVISE: ${gov.violations.join('; ')}`
    : (!utility.ok ? utility.verdict : 'PASS Rule 5 & Utility trên cả 3 kênh');
  pushPhase(
    'Rule5Critic',
    criticVerdict,
    ['rule5-v1', SKILL_VERSION, ...evidenceRefs],
    gov.allowed && utility.ok ? 'Đủ điều kiện dựng Media' : (fallbackUsed ? 'FALLBACK_EDUCATION_BRIEF' : 'Cần sửa copy trước khi dựng')
  );

  // Phase 5: MediaDirector (Customer-Focused Video Storyboard & Visual QA Mandate)
  const mediaType = isVideo ? 'video' : 'image';
  const rawTimeline = (generatedCopy.script && Array.isArray(generatedCopy.script.timeline) && generatedCopy.script.timeline.length > 0)
    ? generatedCopy.script.timeline
    : [
        {
          start_sec: 0,
          end_sec: 3,
          visual_action: `Wide vertical 9:16 doorway reveal into a clean bright Vietnamese rental room matching "${topic}", natural morning daylight through open window`,
          customer_check_point: 'Kiểm tra độ sáng tự nhiên khi tắt đèn ban ngày'
        },
        {
          start_sec: 3,
          end_sec: 6,
          visual_action: `Smooth gimbal glide across tidy functional storage, desk and clean living layout (${patternMechanic})`,
          customer_check_point: 'Quan sát bố cục tiện nghi và lối đi thực tế'
        },
        {
          start_sec: 6,
          end_sec: 9,
          visual_action: 'Slow calming close-up of spotless walls, neatly made bed and airy window corner',
          customer_check_point: 'Kiểm tra độ sạch thoáng và cảm giác nghỉ ngơi'
        }
      ];
  const mediaSpec = isVideo
    ? {
        mediaType: 'video',
        aspectRatio: '9:16',
        timeline: rawTimeline,
        storyboard: rawTimeline,
        veoPrompt: (generatedCopy.script && generatedCopy.script.veo_prompt) || generatedCopy.video_prompt || null,
        spaceArchetypeId: generatedCopy.space_archetype_id || slot.space_archetype_id || null,
        allowSyntheticPlaceholderPublish: false
      }
    : {
        mediaType: 'image',
        aspectRatio: '3:4',
        spaceArchetypeId: generatedCopy.space_archetype_id || slot.space_archetype_id || null,
        allowSyntheticPlaceholderPublish: false
      };
  pushPhase(
    'MediaDirector',
    isVideo
      ? `Chốt storyboard Room Tour ${rawTimeline.length} nhịp (${mediaSpec.aspectRatio}) & khóa cổng QA cấm placeholder`
      : `Xác nhận định dạng ${mediaType} (${mediaSpec.aspectRatio}) & khóa cổng QA cấm placeholder`,
    [format, mediaSpec.spaceArchetypeId || 'auto_archetype'],
    'Đủ chuẩn sản xuất hướng khách hàng'
  );

  // Phase 6: PublisherCoordinator
  const workOrder = await workOrderGateway.createOrder({
    topic,
    pillar,
    format,
    slotId: slot.slot_id || null,
    briefRef: briefSummary.briefId,
    preGenerated: generatedCopy
  });
  pushPhase(
    'PublisherCoordinator',
    `Phát hành Work Order ${workOrder.id} (${workOrder.status})`,
    [workOrder.id, slot.slot_id || 'ad_hoc'],
    dryRun ? 'DRY_RUN_SIMULATED' : 'READY_FOR_DISPATCH'
  );

  const consensus = {
    pillar,
    angle,
    patternRef,
    renterQuestion,
    evidenceRefs,
    skillVersion: SKILL_VERSION,
    channelStrategy,
    mediaType,
    aspectRatio: mediaSpec.aspectRatio,
    rule5Passed: gov.allowed,
    utilityPassed: utility.ok
  };

  try {
    const db = openDb();
    db.prepare(`
      INSERT INTO decisions (
        decision_id, content_version_id, variant_id, policy_version, reviewed_hash,
        verdict, score, violations_json, reviewer_role, skill_version, evidence_refs_json, pattern_ref, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      `dec_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      workOrder.id,
      null,
      'rule5-v1',
      crypto.createHash('sha256').update(JSON.stringify(generatedCopy || {})).digest('hex'),
      gov.allowed && utility.ok ? 'PASS' : (!gov.allowed ? 'REVISE' : 'REVISE_UTILITY'),
      gov.allowed && utility.ok ? 100 : 50,
      JSON.stringify(gov.violations || []),
      'Rule5Critic',
      SKILL_VERSION,
      JSON.stringify(evidenceRefs),
      patternRef,
      new Date().toISOString()
    );
  } catch (_) {}

  const meetingsDir = getMeetingsDir();
  const meetingFile = path.join(meetingsDir, `${meetingId}.json`);
  const record = {
    meetingId,
    workOrderId: workOrder.id,
    slotId: slot.slot_id || null,
    skillVersion: SKILL_VERSION,
    patternRef,
    renterQuestion,
    evidenceRefs,
    channelBrief: channelStrategy,
    createdAt: new Date().toISOString(),
    dryRun: Boolean(dryRun),
    roles: COUNCIL_ROLES,
    phases,
    consensus,
    generatedCopy,
    meetingFile
  };

  fs.writeFileSync(meetingFile, JSON.stringify(record, null, 2), 'utf8');
  return record;
}

module.exports = {
  COUNCIL_ROLES,
  runMultiAgentRoundtable,
  getMeetingsDir
};
