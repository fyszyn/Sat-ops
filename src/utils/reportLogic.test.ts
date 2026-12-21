import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSION_REPLAY } from '../data/missionReplay';
import {
  computePanelSeveritySeries,
  computeHeatHistogram,
  computeTimelineSeries,
  computeCoverageSummary,
  getAstronautRecommendations,
  normalizeAuditEntries,
  formatAuditTime,
} from './reportLogic';

test('computePanelSeveritySeries returns all 4 required spacecraft panels from findings', () => {
  const series = computePanelSeveritySeries(MISSION_REPLAY.findings);
  assert.deepEqual(
    series.map((s) => s.panelId),
    ['PANEL_PORT_A', 'PANEL_STBD_B', 'RAD_1', 'CORE BUS'],
  );
  const port = series.find((s) => s.panelId === 'PANEL_PORT_A');
  const stbd = series.find((s) => s.panelId === 'PANEL_STBD_B');
  const rad = series.find((s) => s.panelId === 'RAD_1');
  const core = series.find((s) => s.panelId === 'CORE BUS');
  assert.equal(port?.score, 61.5);
  assert.equal(port?.severity, 'HIGH');
  assert.equal(stbd?.score, 84.7);
  assert.equal(stbd?.severity, 'CRITICAL');
  assert.equal(rad?.score, 35.2);
  assert.equal(rad?.severity, 'MEDIUM');
  assert.equal(core?.score, 0);
  assert.equal(core?.severity, 'NOMINAL');
});

test('computeHeatHistogram includes 80-95°C alert bin peaking at 89.6°C', () => {
  const { bins, peakTempC } = computeHeatHistogram(
    MISSION_REPLAY.frames,
    MISSION_REPLAY.findings,
  );
  assert.equal(peakTempC, 89.6);
  const hotBin = bins.find((b) => b.rangeLabel === '80–95°C');
  assert.ok(hotBin && hotBin.count >= 2);
  assert.equal(hotBin.isOverThreshold, true);
});

test('computeTimelineSeries extracts battery and yaw across all 18 replay frames', () => {
  const points = computeTimelineSeries(MISSION_REPLAY.frames);
  assert.equal(points.length, 18);
  assert.equal(points[0].waypointId, 'W1');
  assert.equal(points[0].batteryPct, 99.8);
  assert.equal(points[17].waypointId, 'W18');
  assert.equal(points[17].batteryPct, 95.2);
  assert.equal(points[17].yawDeg, 257.0);
});

test('computeCoverageSummary reports 100% and 18 of 18 waypoints completed', () => {
  const summary = computeCoverageSummary(MISSION_REPLAY);
  assert.equal(summary.coveragePct, 100);
  assert.equal(summary.waypointsCompleted, 18);
  assert.equal(summary.waypointsTotal, 18);
  assert.deepEqual(summary.panelsInspected, [
    'CORE_BUS',
    'PANEL_PORT_A',
    'RAD_1',
    'PANEL_STBD_B',
  ]);
});

test('getAstronautRecommendations provides 3 prioritized bullets with measured defect sizes', () => {
  const recs = getAstronautRecommendations(MISSION_REPLAY.findings);
  assert.equal(recs.length, 3);
  assert.equal(recs[0].priority, 'CRITICAL');
  assert.equal(recs[0].panelId, 'PANEL_STBD_B');
  assert.match(recs[0].text, /89\.6°C/);
  assert.equal(recs[1].priority, 'HIGH');
  assert.equal(recs[1].panelId, 'PANEL_PORT_A');
  assert.match(recs[1].text, /14\.2 cm/);
  assert.equal(recs[2].priority, 'MEDIUM');
  assert.equal(recs[2].panelId, 'RAD_1');
  assert.match(recs[2].text, /7\.0 mm/);
});

test('normalizeAuditEntries preserves pre-populated entries with replay source tag', () => {
  const normalized = normalizeAuditEntries(MISSION_REPLAY.audit, 'replay');
  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].cmd, 'PAUSE');
  assert.equal(normalized[0].source, 'replay');
  assert.match(formatAuditTime(normalized[0].ts), /^\d{2}:\d{2}:\d{2} UTC$/);
});
