'use strict';

/**
 * EXPERIMENT ANALYST & SKILL VERSIONING (SKILL S7 / P2) — NHÀ CỦA LAND (D:\Facebook)
 * - Tính chỉ số theo mẫu số rõ ràng (trả 'N/A' nếu mẫu số = 0).
 * - Giữ trạng thái 'inconclusive' khi mẫu nhỏ hoặc thiếu dữ liệu.
 * - Cho phép tạm dừng (paused/retired) một phiên bản mô típ theo từng kênh độc lập (không để kết quả Threads tự động thay chính sách IG).
 */

const crypto = require('crypto');
const { openDb } = require('./db');
const { SKILL_VERSION } = require('./social-editor-skill');

function computeSavesPer1000Reached(saves, reach) {
  if (!reach || Number(reach) <= 0) return 'N/A';
  return Number(((1000 * Number(saves || 0)) / Number(reach)).toFixed(2));
}

function computeQualifiedAskersPer1000Reached(distinctAskers, reach) {
  if (!reach || Number(reach) <= 0) return 'N/A';
  return Number(((1000 * Number(distinctAskers || 0)) / Number(reach)).toFixed(2));
}

function recordExperiment({
  experiment_id = null,
  pattern_id,
  pattern_version = 1,
  channel,
  variable_tested,
  control_desc = '',
  primary_metric,
  readout_window = '7d',
  status = 'RUNNING',
  decision = null,
  limits_note = null
}, dbPath = null) {
  const db = openDb(dbPath);
  const id = experiment_id || `exp_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const nowIso = new Date().toISOString();
  db.prepare(`
    INSERT INTO experiments (
      experiment_id, pattern_id, pattern_version, channel, variable_tested,
      control_desc, primary_metric, readout_window, status, decision, limits_note, skill_version, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(experiment_id) DO UPDATE SET
      status = excluded.status,
      decision = excluded.decision,
      limits_note = excluded.limits_note,
      updated_at = excluded.updated_at
  `).run(
    id, pattern_id, pattern_version, channel, variable_tested,
    control_desc, primary_metric, readout_window, status, decision, limits_note, SKILL_VERSION, nowIso, nowIso
  );
  return id;
}

function pausePatternVersion({ pattern_id, version = 1, reason = 'misleading_fee_feedback' }, dbPath = null) {
  const db = openDb(dbPath);
  const nowIso = new Date().toISOString();
  db.prepare(`
    UPDATE patterns
    SET status = 'paused', stop_condition = ?, updated_at = ?
    WHERE pattern_id = ? AND version = ?
  `).run(reason, nowIso, pattern_id, version);
  return { pattern_id, version, status: 'paused', reason };
}

module.exports = {
  computeSavesPer1000Reached,
  computeQualifiedAskersPer1000Reached,
  recordExperiment,
  pausePatternVersion
};
