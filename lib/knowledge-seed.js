'use strict';

/**
 * KNOWLEDGE SEED, OBSERVATIONS, PATTERNS & LINK REGISTRY — NHÀ CỦA LAND (D:\Facebook)
 * Thực thi Mục 6 & Mục 7 của cẩm nang nhacualand-social-editor@1.0:
 * - Nhập dữ liệu mồi JSONL (O01–O08, P01–P02) có kiểm định & chống trùng theo (source_url, surface, fingerprint).
 * - Lưu phiên bản mới khi dữ kiện thực tế của cùng nguồn/bề mặt thay đổi.
 * - Truy vấn mô típ & quan sát theo câu hỏi người thuê, kênh, loại bằng chứng và độ tin cậy.
 * - Quản lý link_registry với các URL thực tế của nhacualand.com.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { openDb, withTransaction, sha256 } = require('./db');

const DEFAULT_SEED_PATH = path.resolve(__dirname, '../data/seed_observations.jsonl');

function computeObservationFingerprint(sourceUrl, surface, fact) {
  const canonicalFact = typeof fact === 'string' ? fact.trim() : JSON.stringify(fact || {});
  return sha256(`${String(sourceUrl || '').trim()}|${String(surface || '').trim()}|${canonicalFact}`);
}

function validateSeedRecord(rec, lineNum) {
  if (!rec || typeof rec !== 'object') {
    throw new Error(`Dòng ${lineNum}: bản ghi JSON không hợp lệ`);
  }
  if (rec.kind === 'observation') {
    if (!rec.id || !rec.surface || !rec.source_url || rec.fact === undefined) {
      throw new Error(`Dòng ${lineNum}: observation thiếu trường bắt buộc (id, surface, source_url, fact)`);
    }
    return 'observation';
  }
  if (rec.kind === 'pattern') {
    if (!rec.id || !rec.tenant_question || !rec.mechanic) {
      throw new Error(`Dòng ${lineNum}: pattern thiếu trường bắt buộc (id, tenant_question, mechanic)`);
    }
    return 'pattern';
  }
  throw new Error(`Dòng ${lineNum}: kind không hỗ trợ (${rec.kind})`);
}

/**
 * Nhập JSONL mồi hoặc quan sát mới vào SQLite.
 * - Nếu (source_url, surface, fingerprint) đã tồn tại -> bỏ qua (chống trùng tuyệt đối).
 * - Nếu observation_id đã có nhưng fingerprint khác (số liệu thay đổi) -> tăng version và lưu lịch sử thời điểm.
 */
function importSeedJsonl(input = DEFAULT_SEED_PATH, dbPath = null) {
  const rawText = (typeof input === 'string' && !input.trim().startsWith('{') && fs.existsSync(input))
    ? fs.readFileSync(input, 'utf8')
    : String(input || '');

  const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const nowIso = new Date().toISOString();
  const sourceLabel = (typeof input === 'string' && fs.existsSync(input)) ? path.basename(input) : 'inline_jsonl';
  const sourceHash = sha256(rawText);

  return withTransaction((db) => {
    let observationsInserted = 0;
    let observationsDeduplicated = 0;
    let patternsUpserted = 0;

    for (let i = 0; i < lines.length; i++) {
      const rec = JSON.parse(lines[i]);
      const kind = validateSeedRecord(rec, i + 1);

      if (kind === 'observation') {
        const factJson = typeof rec.fact === 'string' ? JSON.stringify(rec.fact) : JSON.stringify(rec.fact);
        const fp = computeObservationFingerprint(rec.source_url, rec.surface, rec.fact);
        const dup = db.prepare(`
          SELECT observation_id, version FROM observations
          WHERE source_url = ? AND surface = ? AND fingerprint = ?
        `).get(rec.source_url, rec.surface, fp);

        if (dup) {
          observationsDeduplicated++;
          continue;
        }

        const latest = db.prepare(`
          SELECT COALESCE(MAX(version), 0) AS max_ver FROM observations WHERE observation_id = ?
        `).get(rec.id);
        const nextVer = (latest ? Number(latest.max_ver) : 0) + 1;
        const observedOn = rec.observed_on || nowIso.slice(0, 10);
        const observedAt = rec.observed_at || `${observedOn}T00:00:00+07:00`;

        db.prepare(`
          INSERT INTO observations (
            observation_id, version, source_url, surface, observed_on, observed_at,
            fact_json, limits, rights, fingerprint, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          rec.id,
          nextVer,
          rec.source_url,
          rec.surface,
          observedOn,
          observedAt,
          factJson,
          rec.limits || null,
          rec.rights || 'reference_only',
          fp,
          rec.status || 'ACTIVE',
          nowIso
        );
        observationsInserted++;
      } else if (kind === 'pattern') {
        const ver = Number(rec.version || 1);
        const channel = rec.channel || (String(rec.primary_metric || '').includes('_ig') ? 'instagram' : String(rec.primary_metric || '').includes('_fb') ? 'facebook' : 'all');
        db.prepare(`
          INSERT INTO patterns (
            pattern_id, version, renter_question, mechanic, channel, status,
            eligible_context, stop_condition, primary_metric, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(pattern_id, version) DO UPDATE SET
            renter_question = excluded.renter_question,
            mechanic = excluded.mechanic,
            channel = excluded.channel,
            status = excluded.status,
            primary_metric = excluded.primary_metric,
            updated_at = excluded.updated_at
        `).run(
          rec.id,
          ver,
          rec.tenant_question,
          rec.mechanic,
          channel,
          rec.state || 'hypothesis',
          rec.eligible_context || null,
          rec.stop_condition || null,
          rec.primary_metric || null,
          nowIso,
          nowIso
        );

        if (Array.isArray(rec.evidence)) {
          for (const obsId of rec.evidence) {
            db.prepare(`
              INSERT OR IGNORE INTO pattern_evidence (pattern_id, pattern_version, observation_id, evidence_role, created_at)
              VALUES (?, ?, ?, 'supporting', ?)
            `).run(rec.id, ver, obsId, nowIso);
          }
        }
        patternsUpserted++;
      }
    }

    const totalImported = observationsInserted + patternsUpserted;
    if (totalImported > 0) {
      db.prepare(`
        INSERT INTO migration_audit (migration_id, source_file, source_hash, rows_imported, imported_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        `seed_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        sourceLabel,
        sourceHash,
        totalImported,
        nowIso
      );
    }

    return {
      observationsInserted,
      observationsDeduplicated,
      patternsUpserted
    };
  }, dbPath);
}

function queryKnowledge({ renterQuestion = '', channel = null, status = null, limit = 5 } = {}, dbPath = null) {
  const db = openDb(dbPath);
  const allPatterns = db.prepare(`SELECT * FROM patterns ORDER BY updated_at DESC`).all();
  const qLower = String(renterQuestion || '').toLowerCase();
  const tokens = qLower.split(/\s+/).filter(w => w.length >= 2);

  const scored = allPatterns
    .filter(p => (!channel || p.channel === channel || p.channel === 'all'))
    .filter(p => (!status || p.status === status))
    .map(p => {
      const hay = `${p.renter_question} ${p.mechanic}`.toLowerCase();
      const hits = tokens.reduce((acc, t) => acc + (hay.includes(t) ? 1 : 0), 0);
      return { pattern: p, score: hits };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(item => {
      const evidenceRows = db.prepare(`
        SELECT o.* FROM pattern_evidence pe
        JOIN observations o ON o.observation_id = pe.observation_id
        WHERE pe.pattern_id = ? AND pe.pattern_version = ?
        ORDER BY o.version DESC
      `).all(item.pattern.pattern_id, item.pattern.version);
      return {
        ...item.pattern,
        evidence: evidenceRows
      };
    });

  return scored;
}

function registerLink({
  link_id = null,
  destination_type,
  canonical_url,
  channel,
  placement,
  variant_id = null,
  utm_source = null,
  utm_medium = 'organic_social',
  utm_campaign = 'kiem_phong',
  utm_content = null,
  scope = null,
  valid_until = null,
  status = 'ACTIVE'
}, dbPath = null) {
  const db = openDb(dbPath);
  const id = link_id || `lnk_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const resolvedScope = scope || (placement === 'bio' ? 'channel_campaign' : (variant_id ? 'post_exact' : 'channel_campaign'));
  const nowIso = new Date().toISOString();

  db.prepare(`
    INSERT INTO link_registry (
      link_id, destination_type, canonical_url, channel, placement, variant_id,
      utm_source, utm_medium, utm_campaign, utm_content, scope, valid_until, last_checked_at, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(link_id) DO UPDATE SET
      destination_type = excluded.destination_type,
      canonical_url = excluded.canonical_url,
      variant_id = excluded.variant_id,
      utm_content = excluded.utm_content,
      scope = excluded.scope,
      valid_until = excluded.valid_until,
      last_checked_at = excluded.last_checked_at,
      status = excluded.status
  `).run(
    id, destination_type, canonical_url, channel, placement, variant_id,
    utm_source || channel, utm_medium, utm_campaign, utm_content, resolvedScope,
    valid_until, nowIso, status, nowIso
  );

  return id;
}

/**
 * Khởi tạo các URL thực tế đã kiểm tra trên nhacualand.com vào link_registry (idempotent).
 */
function seedVerifiedNhacualandLinks(dbPath = null) {
  const defaults = [
    {
      link_id: 'lnk_bio_fb_kiem_phong',
      destination_type: 'filtered_search',
      canonical_url: 'https://nhacualand.com/thue?locationSlug=cau-giay',
      channel: 'facebook',
      placement: 'bio',
      utm_campaign: 'kiem_phong',
      scope: 'channel_campaign'
    },
    {
      link_id: 'lnk_bio_ig_kiem_phong',
      destination_type: 'filtered_search',
      canonical_url: 'https://nhacualand.com/thue?categoryGroup=thue_studio',
      channel: 'instagram',
      placement: 'bio',
      utm_campaign: 'kiem_phong',
      scope: 'channel_campaign'
    },
    {
      link_id: 'lnk_bio_threads_kiem_phong',
      destination_type: 'filtered_search',
      canonical_url: 'https://nhacualand.com/thue',
      channel: 'threads',
      placement: 'bio',
      utm_campaign: 'kiem_phong',
      scope: 'channel_campaign'
    }
  ];
  return defaults.map(d => registerLink(d, dbPath));
}

module.exports = {
  DEFAULT_SEED_PATH,
  computeObservationFingerprint,
  importSeedJsonl,
  queryKnowledge,
  registerLink,
  seedVerifiedNhacualandLinks
};
