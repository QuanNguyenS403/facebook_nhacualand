'use strict';

/**
 * RUNTIME SKILL LOADER & STEP ROUTER — nhacualand-social-editor@1.0
 * Nạp cẩm nang S1–S7 vào runtime (Researcher, Council, Publisher, Community, Analyst)
 * và ghi nhận skill_version vào brief / meeting / decision / experiment.
 */

const fs = require('fs');
const path = require('path');

const SKILL_NAME = 'nhacualand-social-editor';
const SKILL_VERSION = 'nhacualand-social-editor@1.0';
const HANDBOOK_PATH = path.resolve(__dirname, '../docs/nhacualand-social-editor.md');

const SKILLS = {
  S1: {
    id: 'S1',
    name: 'Đọc và ghi nguồn',
    role: 'Researcher',
    requiredFields: ['observation_id', 'source_url', 'surface', 'observed_fact', 'observed_at', 'limitations'],
    instruction: 'Xác định bề mặt (bio, caption, khung hình, bình luận tác giả/người xem). Ghi permalink, ngày giờ VN, quyền reference_only.'
  },
  S2: {
    id: 'S2',
    name: 'Chuyển mô típ thành thử nghiệm',
    role: 'Strategist',
    requiredFields: ['pattern_id', 'evidence_refs', 'renter_question', 'proposed_test', 'primary_metric', 'control'],
    instruction: 'Viết giả thuyết 1 câu gắn câu hỏi người thuê, bằng chứng đối chiếu và 1 chỉ số chính.'
  },
  S3: {
    id: 'S3',
    name: 'Viết theo kênh',
    role: 'Copywriter',
    requiredFields: ['facebook_caption', 'instagram_caption', 'threads_caption', 'claims_used', 'content_version'],
    instruction: 'FB: một tình huống và cách xử lý; IG: hướng mắt vào chi tiết nhìn thấy được; Threads: đặt câu hỏi từ kinh nghiệm. Tuân thủ Rule 5 (2-4 câu, bình dân, không quảng cáo/tên hãng/URL/giá/CTA).'
  },
  S4: {
    id: 'S4',
    name: 'Dựng ảnh và video có bằng chứng',
    role: 'MediaDirector',
    requiredFields: ['storyboard', 'listing_id', 'asset_manifest', 'rights', 'export_hash', 'proof_frame'],
    instruction: 'Lập cảnh theo giây, mục đích, asset_id, điều cần nhìn. Thiếu tư liệu thật chuyển sang bài hướng dẫn giáo dục.'
  },
  S5: {
    id: 'S5',
    name: 'Chọn link đúng ý định',
    role: 'PublisherCoordinator',
    requiredFields: ['link_id', 'destination_type', 'canonical_url', 'channel', 'placement', 'scope', 'valid_until'],
    instruction: 'Chọn listing/filtered_search/guide/booking từ link_registry, không dùng link bio chung làm post_exact.'
  },
  S6: {
    id: 'S6',
    name: 'Trả lời và rút câu hỏi mới',
    role: 'CommunityManager',
    requiredFields: ['comment_ref', 'intent', 'evidence_refs', 'reply_or_action', 'outcome'],
    instruction: 'Nhận diện ý định, không tính bình luận tác giả thành khách hỏi, chống gửi trùng theo (channel, account_id, remote_comment_id, reply_purpose).'
  },
  S7: {
    id: 'S7',
    name: 'Đánh giá và cập nhật kỹ năng',
    role: 'Analyst',
    requiredFields: ['experiment_id', 'cohort', 'denominator', 'result', 'decision', 'skill_version'],
    instruction: 'So sánh cùng kênh, định dạng, tuổi bài; ghi mẫu số, giữ inconclusive khi mẫu nhỏ, lưu version để rollback.'
  }
};

function loadHandbookMetadata() {
  const exists = fs.existsSync(HANDBOOK_PATH);
  return {
    skillName: SKILL_NAME,
    skillVersion: SKILL_VERSION,
    handbookPath: HANDBOOK_PATH,
    handbookExists: exists
  };
}

function selectSkillsForStep(stepName) {
  const step = String(stepName || '').toLowerCase();
  if (step.includes('research')) return [SKILLS.S1];
  if (step.includes('strateg')) return [SKILLS.S2];
  if (step.includes('copy')) return [SKILLS.S3];
  if (step.includes('critic')) return [SKILLS.S3, SKILLS.S7];
  if (step.includes('media') || step.includes('studio')) return [SKILLS.S4];
  if (step.includes('publish')) return [SKILLS.S5];
  if (step.includes('communit') || step.includes('reply')) return [SKILLS.S6];
  if (step.includes('report') || step.includes('analy')) return [SKILLS.S7];
  return [SKILLS.S1, SKILLS.S2, SKILLS.S3];
}

function getSkillPromptContext(stepName) {
  const selected = selectSkillsForStep(stepName);
  return {
    skillVersion: SKILL_VERSION,
    skills: selected.map(s => `${s.id} (${s.name}): ${s.instruction}`)
  };
}

/**
 * Kiểm tra tính hữu ích tối thiểu (chống REVISE_UTILITY theo Mục 4):
 * Copy qua Rule 5 nhưng quá chung chung, không giúp người thuê kiểm tra hoặc đặt câu hỏi cụ thể.
 */
function evaluateUtility(captions = {}) {
  const fb = String(captions.facebook_caption || '').trim();
  const ig = String(captions.instagram_caption || '').trim();
  const th = String(captions.threads_caption || '').trim();
  const combined = `${fb} ${ig} ${th}`.toLowerCase();
  const hasActionableCue = /(kiểm|xem|hỏi|tắt đèn|bật đèn|cửa sổ|điện|nước|gửi xe|hợp đồng|ở ghép|ban ngày|buổi tối|tiền|phí|góc|tờ giấy)/.test(combined);
  if (!hasActionableCue || fb.length < 25 || ig.length < 20 || th.length < 20) {
    return {
      ok: false,
      verdict: 'REVISE_UTILITY',
      reason: 'Nội dung chưa nêu rõ thao tác kiểm phòng hoặc câu hỏi thực tế cho người thuê'
    };
  }
  return { ok: true, verdict: 'PASS', reason: 'PASS_UTILITY' };
}

function buildEducationFallbackBrief(topic = 'Kinh nghiệm đi xem phòng ban ngày') {
  return {
    contentKind: 'education',
    skillVersion: SKILL_VERSION,
    renterQuestion: topic,
    patternRef: 'P01@1',
    evidenceRefs: ['O03', 'O04'],
    listingClaims: [],
    requiredAsset: 'Sơ đồ hoặc 2 khung hình minh họa cùng góc phòng có nhãn rõ ràng',
    channels: {
      facebook: 'tình huống thực tế và cách kiểm tra',
      instagram: 'so sánh chi tiết nhìn thấy được',
      threads: 'câu hỏi mở rút kinh nghiệm'
    }
  };
}

module.exports = {
  SKILL_NAME,
  SKILL_VERSION,
  HANDBOOK_PATH,
  SKILLS,
  loadHandbookMetadata,
  selectSkillsForStep,
  getSkillPromptContext,
  evaluateUtility,
  buildEducationFallbackBrief
};
