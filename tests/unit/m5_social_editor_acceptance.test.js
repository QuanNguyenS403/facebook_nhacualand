'use strict';

/**
 * M5 ACCEPTANCE TESTS — nhacualand-social-editor@1.0 (Mục 10)
 * Kiểm thử nghiệm thu toàn bộ các đầu việc P0.1, P0.2, P0.3, P0.4, P1.1, P1.2, P2.
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const dbLib = require('../../lib/db');
const knowledgeSeed = require('../../lib/knowledge-seed');
const researchAgent = require('../../services/research_agent');
const agentCouncil = require('../../services/agent_council');
const governance = require('../../lib/governance');
const attribution = require('../../lib/attribution');
const communityReply = require('../../lib/community-reply');
const experimentAnalyst = require('../../lib/experiment-analyst');
const { generateWeeklyExecutiveReport } = require('../../scripts/weekly_report');
const { SKILL_VERSION } = require('../../lib/social-editor-skill');

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), `nhacualand_m5_${prefix}_`));
}

describe('M5: nhacualand-social-editor@1.0 Acceptance Scenarios', () => {
  it('1. Imports seed JSONL idempotently, versions updated snapshots, and excludes author comments from customer questions', () => {
    const dir = makeTempDir('seed');
    const dbPath = path.join(dir, 'seed.db');
    try {
      const r1 = knowledgeSeed.importSeedJsonl(knowledgeSeed.DEFAULT_SEED_PATH, dbPath);
      const r2 = knowledgeSeed.importSeedJsonl(knowledgeSeed.DEFAULT_SEED_PATH, dbPath);

      assert.equal(r1.observationsInserted, 8);
      assert.equal(r1.patternsUpserted, 2);
      assert.equal(r2.observationsInserted, 0);
      assert.equal(r2.observationsDeduplicated, 8);

      // Update snapshot for O05 -> creates version 2 without losing version 1
      const updatedO05 = JSON.stringify({
        kind: 'observation',
        id: 'O05',
        surface: 'author_comments',
        source_url: 'https://www.facebook.com/groups/185473910144381/posts/1615393920485699/',
        observed_on: '2026-11-30',
        fact: { visible_author_comments: 4, visible_shortlinks: 40, host: 'vt.tiktok.com' },
        rights: 'reference_only'
      });
      const r3 = knowledgeSeed.importSeedJsonl(updatedO05, dbPath);
      assert.equal(r3.observationsInserted, 1);

      const db = dbLib.openDb(dbPath);
      const versions = db.prepare(`SELECT version FROM observations WHERE observation_id = 'O05' ORDER BY version`).all();
      assert.deepEqual(versions.map(v => v.version), [1, 2]);

      const authorCheck = communityReply.classifyCommentIntent({
        text: 'Link sản phẩm ở đây nhé',
        authorId: 'page_1',
        pageAccountId: 'page_1'
      });
      assert.equal(authorCheck.isCustomerQuestion, false);
    } finally {
      dbLib.closeAllDbs();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('2. Research cache isolates distinct topics on the same ICT day and hits cache only on repeat topic (P0.1)', async () => {
    const dir = makeTempDir('cache');
    const prevDataDir = process.env.DATA_DIR;
    process.env.DATA_DIR = dir;
    try {
      const b1 = await researchAgent.conductResearch({
        topic: 'Kiểm tra ánh sáng ban ngày khi chỉ rảnh xem phòng buổi tối',
        pillar: 'P1_STUDIO_LIGHT_LIVING',
        offline: false,
        dryRun: true
      });
      const b2 = await researchAgent.conductResearch({
        topic: 'Ở ghép hai người thì chia tiền xe và điện nước thế nào',
        pillar: 'P2_TRANSPARENT_COSTS',
        offline: false,
        dryRun: true
      });
      const b3 = await researchAgent.conductResearch({
        topic: 'Kiểm tra ánh sáng ban ngày khi chỉ rảnh xem phòng buổi tối',
        pillar: 'P1_STUDIO_LIGHT_LIVING',
        offline: false,
        dryRun: true
      });

      assert.notEqual(b1.briefId, b2.briefId);
      assert.notEqual(b1.cacheKey, b2.cacheKey);
      assert.equal(b3.sourceMode, 'cached_knowledge');
      assert.equal(b3.briefId, b1.briefId);
      assert.equal(b1.skillVersion, SKILL_VERSION);
    } finally {
      if (prevDataDir === undefined) delete process.env.DATA_DIR;
      else process.env.DATA_DIR = prevDataDir;
      dbLib.closeAllDbs();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('3. Sample Profiles A & B (6 captions) pass evaluateOmnichannelCaptions and Council propagates pattern_ref & skill_version (P0.2, P0.3)', async () => {
    const profileA = governance.evaluateOmnichannelCaptions({
      facebook_caption: 'Lúc đi xem buổi tối, góc kê bàn trông sáng vì đèn đang bật. Muốn biết ban ngày ngồi làm có đủ sáng không, thử xin một đoạn quay đúng góc đó lúc tắt đèn vào ban ngày.',
      instagram_caption: 'Cùng một góc bàn, thử nhìn lúc bật đèn rồi lúc tắt đèn. Nhớ để ý cả bức tường bên ngoài cửa sổ nữa nhé.',
      threads_caption: 'Nếu chỉ rảnh đi xem phòng sau giờ làm, bạn kiểm tra ánh sáng ban ngày bằng cách nào? Mình thấy đây là phần dễ bỏ sót nhất.'
    });
    assert.equal(profileA.allowed, true);

    const profileB = governance.evaluateOmnichannelCaptions({
      facebook_caption: 'Tiền phòng ghi một dòng mà cuối tháng có khi phải cộng thêm mấy khoản. Lúc đi xem, mình hay hỏi khoản nào tính theo người, khoản nào tính theo cả phòng.',
      instagram_caption: 'Trên tờ giấy, chia làm ba ô cho tiền tính theo phòng, theo người và theo số dùng. Đến cuối buổi xem sẽ dễ thấy ô nào còn bỏ trống.',
      threads_caption: 'Ở ghép hai người, bạn thường hỏi khoản nào trước khi tính tiền ở mỗi tháng? Có những khoản nhìn qua cứ tưởng cả phòng chỉ đóng một lần.'
    });
    assert.equal(profileB.allowed, true);

    const dir = makeTempDir('council');
    const prevDataDir = process.env.DATA_DIR;
    process.env.DATA_DIR = dir;
    try {
      const m1 = await agentCouncil.runMultiAgentRoundtable({
        slot: {
          slot_id: 's_p01',
          pillar_id: 'P1_STUDIO_LIGHT_LIVING',
          concept_hook: 'Xem phòng sau giờ làm',
          pattern_ref: 'P01@1',
          evidence_refs: ['O03', 'O04']
        },
        offline: true,
        dryRun: true
      });
      const m2 = await agentCouncil.runMultiAgentRoundtable({
        slot: {
          slot_id: 's_p02',
          pillar_id: 'P2_TRANSPARENT_COSTS',
          concept_hook: 'Xem phòng sau giờ làm',
          pattern_ref: 'P02@1',
          evidence_refs: ['O06', 'O07', 'O08']
        },
        offline: true,
        dryRun: true
      });

      assert.equal(m1.skillVersion, SKILL_VERSION);
      assert.equal(m1.patternRef, 'P01@1');
      assert.equal(m2.patternRef, 'P02@1');
      assert.notEqual(m1.generatedCopy.facebook_caption, m2.generatedCopy.facebook_caption);
    } finally {
      if (prevDataDir === undefined) delete process.env.DATA_DIR;
      else process.env.DATA_DIR = prevDataDir;
      dbLib.closeAllDbs();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('4. Link registry prevents bio URL from claiming post_exact, enforces monotonic viewing states, and filters weekly report by ICT window (P0.4)', () => {
    const dir = makeTempDir('attr_win');
    const dbPath = path.join(dir, 'attr.db');
    try {
      knowledgeSeed.seedVerifiedNhacualandLinks(dbPath);
      knowledgeSeed.registerLink({
        link_id: 'lnk_post_exact_1',
        destination_type: 'listing',
        canonical_url: 'https://nhacualand.com/tin/phong-cao-cap-gac-lung-moi-cau-giay-id31',
        channel: 'instagram',
        placement: 'post_caption',
        variant_id: 'var_ig_p01',
        utm_content: 'var_ig_p01',
        scope: 'post_exact'
      }, dbPath);

      assert.equal(
        attribution.resolveSourceConfidence({
          utm_source: 'instagram',
          utm_campaign: 'kiem_phong',
          utm_content: 'fake_bio_content',
          link_id: 'lnk_bio_ig_kiem_phong',
          placement: 'bio'
        }, dbPath),
        'channel_campaign'
      );

      assert.equal(
        attribution.resolveSourceConfidence({
          utm_source: 'instagram',
          utm_campaign: 'kiem_phong',
          utm_content: 'var_ig_p01',
          verifyRegistry: true
        }, dbPath),
        'post_exact'
      );

      assert.equal(attribution.resolveSourceConfidence({ utm_campaign: 'kiem_phong' }, dbPath), 'unknown');

      // Out-of-order viewing events: ATTENDED arrives before delayed REQUESTED
      attribution.ingestWebEvent({
        event_id: 'ev_att_1',
        event_name: 'viewing.attended',
        booking_ref: 'bk_order',
        occurred_at: '2026-11-28T10:00:00+07:00',
        utm_source: 'instagram',
        utm_campaign: 'kiem_phong'
      }, dbPath);
      attribution.ingestWebEvent({
        event_id: 'ev_req_late',
        event_name: 'viewing.requested',
        booking_ref: 'bk_order',
        occurred_at: '2026-11-28T08:00:00+07:00'
      }, dbPath);

      const db = dbLib.openDb(dbPath);
      const vw = db.prepare(`SELECT status FROM viewing_events WHERE booking_ref = 'bk_order'`).get();
      assert.equal(vw.status, 'ATTENDED');

      const report = generateWeeklyExecutiveReport(dbPath, {
        startDateIct: '2026-11-28',
        endDateIct: '2026-11-29'
      });
      assert.equal(report.window.startIct, '2026-11-28');
      assert.equal(report.window.endIct, '2026-11-29');
      assert.equal(report.windowSummary.webEvents.length > 0, true);
    } finally {
      dbLib.closeAllDbs();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('5. Deduplicates reply_intents and supports pausing pattern version on misleading feedback (S6, S7)', () => {
    const dir = makeTempDir('s6s7');
    const dbPath = path.join(dir, 's6s7.db');
    try {
      knowledgeSeed.importSeedJsonl(knowledgeSeed.DEFAULT_SEED_PATH, dbPath);

      const r1 = communityReply.recordReplyIntent({
        channel: 'instagram',
        account_id: 'nhacualand',
        remote_comment_id: 'cmt_100',
        reply_purpose: 'answer_question',
        intent: 'qualified_question',
        reply_text: 'Khoản này tùy từng nhà, bạn cho mình mã tin để đối chiếu bảng phí nhé.'
      }, dbPath);
      const r2 = communityReply.recordReplyIntent({
        channel: 'instagram',
        account_id: 'nhacualand',
        remote_comment_id: 'cmt_100',
        reply_purpose: 'answer_question',
        intent: 'qualified_question'
      }, dbPath);
      assert.equal(r1.deduplicated, false);
      assert.equal(r2.deduplicated, true);

      assert.equal(experimentAnalyst.computeSavesPer1000Reached(12, 0), 'N/A');
      assert.equal(experimentAnalyst.computeSavesPer1000Reached(12, 500), 24);

      const paused = experimentAnalyst.pausePatternVersion({
        pattern_id: 'P02',
        version: 1,
        reason: 'misleading_fee_feedback'
      }, dbPath);
      assert.equal(paused.status, 'paused');
    } finally {
      dbLib.closeAllDbs();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
