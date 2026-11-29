'use strict';

/**
 * COMMUNITY REPLY & QUESTION EXTRACTOR (SKILL S6) — NHÀ CỦA LAND (D:\Facebook)
 * - Phân tách bình luận tác giả/trang khỏi câu hỏi người thuê thật (học từ O05, O08).
 * - Chống gửi trùng theo (channel, account_id, remote_comment_id, reply_purpose).
 * - Giới hạn tối đa 1 link phù hợp cho một yêu cầu trong pilot.
 * - Escalate các ca mâu thuẫn dữ kiện, tiền cọc, tin giả hoặc khiếu nại.
 */

const crypto = require('crypto');
const { openDb } = require('./db');

const ESCALATION_KEYWORDS = /(đặt cọc|tiền cọc|lừa đảo|tin giả|khiếu nại|sai ảnh|khác thực tế|báo cáo|hoàn tiền)/i;

function classifyCommentIntent({ text = '', authorId = null, pageAccountId = null } = {}) {
  if (authorId && pageAccountId && String(authorId) === String(pageAccountId)) {
    return { intent: 'author_distribution', isCustomerQuestion: false, shouldReply: false };
  }
  const clean = String(text || '').trim();
  if (!clean || /^[\p{Emoji}\s.,!?]+$/u.test(clean)) {
    return { intent: 'emoji_only', isCustomerQuestion: false, shouldReply: false };
  }
  if (ESCALATION_KEYWORDS.test(clean)) {
    return { intent: 'escalation_required', isCustomerQuestion: true, shouldReply: false, escalate: true };
  }
  if (/(còn phòng|căn này|mã tin|xem phòng|đặt lịch|bao nhiêu|phí|điện|nước|gửi xe|ở ghép|ban ngày|cửa sổ|\?)/i.test(clean)) {
    return { intent: 'qualified_question', isCustomerQuestion: true, shouldReply: true };
  }
  return { intent: 'general_comment', isCustomerQuestion: false, shouldReply: false };
}

function recordReplyIntent({
  channel,
  account_id,
  remote_comment_id,
  reply_purpose = 'answer_question',
  intent,
  evidence_refs = [],
  reply_text = '',
  link_id = null,
  status = 'PENDING',
  outcome = null
}, dbPath = null) {
  const db = openDb(dbPath);
  const existing = db.prepare(`
    SELECT * FROM reply_intents
    WHERE channel = ? AND account_id = ? AND remote_comment_id = ? AND reply_purpose = ?
  `).get(channel, account_id, remote_comment_id, reply_purpose);

  if (existing) {
    return { deduplicated: true, reply_intent_id: existing.reply_intent_id, status: existing.status };
  }

  const id = `rep_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const nowIso = new Date().toISOString();
  db.prepare(`
    INSERT INTO reply_intents (
      reply_intent_id, channel, account_id, remote_comment_id, reply_purpose,
      intent, evidence_refs_json, reply_text, link_id, status, outcome, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, channel, account_id, remote_comment_id, reply_purpose,
    intent, JSON.stringify(evidence_refs), reply_text, link_id, status, outcome, nowIso, nowIso
  );

  return { deduplicated: false, reply_intent_id: id, status };
}

module.exports = {
  classifyCommentIntent,
  recordReplyIntent
};
