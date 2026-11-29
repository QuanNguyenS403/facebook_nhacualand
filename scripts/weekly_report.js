'use strict';

/**
 * BÁO CÁO TUẦN MỘT TRANG CHO SẾP — NHÀ CỦA LAND (D:\Facebook)
 * Nâng cấp P0.4:
 * - Lọc đúng cửa sổ [start, end) theo múi giờ Việt Nam (Asia/Ho_Chi_Minh, +07:00).
 * - Tách riêng số liệu trong cửa sổ tuần và số liệu tích lũy (cumulative).
 * - Tách rõ commission_expected_vnd (dự kiến) và commission_collected_vnd (đã thu thực tế).
 * - Giữ nguyên các trường tương thích ngược: publicationsByChannel, schedulerJobs, viewingFunnel, incrementalSpendVnd, openIncidents.
 */

require('../lib/env-loader');
const { openDb, getTotalIncrementalSpendVnd } = require('../lib/db');
const { getFunnelSummary } = require('../lib/attribution');
const { getLocalDateString } = require('../lib/governance');

function getIctWindowBounds({ startDateIct = null, endDateIct = null, now = new Date() } = {}) {
  const endIct = endDateIct || (() => {
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    return getLocalDateString(tomorrow);
  })();
  const startIct = startDateIct || (() => {
    const sevenDaysAgo = new Date(Date.parse(`${endIct}T00:00:00+07:00`) - 7 * 24 * 60 * 60 * 1000);
    return getLocalDateString(sevenDaysAgo);
  })();
  const startUtc = new Date(`${startIct}T00:00:00+07:00`).toISOString();
  const endUtc = new Date(`${endIct}T00:00:00+07:00`).toISOString();
  return { startIct, endIct, startUtc, endUtc };
}

function generateWeeklyExecutiveReport(dbPath = null, options = {}) {
  const db = openDb(dbPath);
  const windowBounds = getIctWindowBounds(options);
  const { startUtc, endUtc } = windowBounds;

  const pubByChannel = db.prepare(`
    SELECT channel,
           SUM(CASE WHEN status = 'VERIFIED' THEN 1 ELSE 0 END) AS verified,
           SUM(CASE WHEN status = 'UNKNOWN' THEN 1 ELSE 0 END) AS unknown,
           SUM(CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END) AS failed,
           SUM(CASE WHEN status = 'LEGACY_UNVERIFIED' THEN 1 ELSE 0 END) AS legacy_unverified
    FROM publications
    GROUP BY channel
  `).all();

  const windowPubByChannel = db.prepare(`
    SELECT channel,
           SUM(CASE WHEN status = 'VERIFIED' THEN 1 ELSE 0 END) AS verified,
           SUM(CASE WHEN status = 'UNKNOWN' THEN 1 ELSE 0 END) AS unknown,
           SUM(CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END) AS failed
    FROM publications
    WHERE created_at >= ? AND created_at < ?
    GROUP BY channel
  `).all(startUtc, endUtc);

  const windowWebEvents = db.prepare(`
    SELECT event_name, COUNT(*) AS cnt
    FROM web_events
    WHERE occurred_at >= ? AND occurred_at < ?
    GROUP BY event_name
  `).all(startUtc, endUtc);

  const windowViewings = db.prepare(`
    SELECT status, COUNT(*) AS cnt,
           COALESCE(SUM(commission_expected_vnd), 0) AS expected_vnd,
           COALESCE(SUM(commission_collected_vnd), 0) AS collected_vnd
    FROM viewing_events
    WHERE scheduled_at >= ? AND scheduled_at < ?
    GROUP BY status
  `).all(startUtc, endUtc);

  const jobStats = db.prepare(`
    SELECT status, COUNT(*) AS cnt FROM jobs GROUP BY status
  `).all();

  const openIncidents = db.prepare(`
    SELECT severity, component, channel, message, created_at
    FROM incidents
    WHERE resolved_at IS NULL
    ORDER BY created_at DESC LIMIT 10
  `).all();

  const funnel = getFunnelSummary(dbPath);
  const spendVnd = getTotalIncrementalSpendVnd(dbPath);

  const report = {
    generatedAt: new Date().toISOString(),
    timezone: 'Asia/Ho_Chi_Minh',
    window: windowBounds,
    windowSummary: {
      publicationsByChannel: windowPubByChannel,
      webEvents: windowWebEvents,
      viewingsCohort: windowViewings
    },
    publicationsByChannel: pubByChannel,
    schedulerJobs: jobStats,
    viewingFunnel: funnel,
    incrementalSpendVnd: spendVnd,
    openIncidents
  };

  return report;
}

if (require.main === module) {
  const r = generateWeeklyExecutiveReport();
  console.log('================================================================');
  console.log('📊 BÁO CÁO ĐIỀU HÀNH TUẦN — NHÀ CỦA LAND (nhacualand.com)');
  console.log('================================================================');
  console.log(JSON.stringify(r, null, 2));
}

module.exports = { generateWeeklyExecutiveReport, getIctWindowBounds };
