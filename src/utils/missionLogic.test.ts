import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MISSION_REPLAY } from '../data/missionReplay';
import {
  SENSOR_DEFINITIONS,
  sortFindingsBySeverity,
  getSensorForFinding,
  getObservedFindingsUpToFrame,
  getDetectedFindingIdsUpToFrame,
  findDetectionFrameIndex,
  mapWorldToSvg,
  MAP_VIEWBOX,
  getCameraPreviewSpec,
  formatMissionTimestamp,
} from './missionLogic';

test('bundled 18-waypoint mission replay matches attached JSON file', () => {
  const raw = fs.readFileSync(
    'public/assets/aistudio/mission_replay_9d0b657f.json',
    'utf8',
  );
  const parsed = JSON.parse(raw);
  assert.deepEqual(MISSION_REPLAY, parsed);
  assert.equal(MISSION_REPLAY.frames.length, 18);
  assert.equal(MISSION_REPLAY.waypoints_done, 18);
  assert.equal(MISSION_REPLAY.findings.length, 3);
  assert.equal(MISSION_REPLAY.findings_count, 3);
  assert.equal(MISSION_REPLAY.state, 'DOCKED');
  assert.equal(MISSION_REPLAY.battery_end, 95.2);
});

test('sensor definitions include all 8 required telemetry sensors', () => {
  const keys = SENSOR_DEFINITIONS.map((s) => s.key);
  assert.deepEqual(keys, [
    'rgb',
    'therm',
    'depth',
    'imu',
    'battery',
    'range',
    'rad',
    'comms',
  ]);
});

test('sortFindingsBySeverity ranks CRITICAL > HIGH > MEDIUM', () => {
  const sorted = sortFindingsBySeverity(MISSION_REPLAY.findings);
  assert.equal(sorted[0].id, 'F-PANEL_STBD_B-HEAT');
  assert.equal(sorted[0].severity, 'CRITICAL');
  assert.equal(sorted[1].id, 'F-PANEL_PORT_A-CRACK');
  assert.equal(sorted[1].severity, 'HIGH');
  assert.equal(sorted[1].severity_score, 61.5);
  assert.equal(sorted[2].id, 'F-RAD_1-DENT');
  assert.equal(sorted[2].severity, 'MEDIUM');
});

test('getSensorForFinding maps each defect to its active camera tab', () => {
  const crack = MISSION_REPLAY.findings.find((f) => f.id === 'F-PANEL_PORT_A-CRACK')!;
  const dent = MISSION_REPLAY.findings.find((f) => f.id === 'F-RAD_1-DENT')!;
  const heat = MISSION_REPLAY.findings.find((f) => f.id === 'F-PANEL_STBD_B-HEAT')!;

  assert.equal(getSensorForFinding(crack), 'RGB CAM');
  assert.equal(getSensorForFinding(dent), 'DEPTH');
  assert.equal(getSensorForFinding(heat), 'THERMAL');
});

test('dynamic defect detection logs crack at W5, dent at W10, hotspot at W14', () => {
  // Before W5: zero defects discovered
  assert.equal(getDetectedFindingIdsUpToFrame(MISSION_REPLAY.frames, 0).size, 0);
  assert.equal(getDetectedFindingIdsUpToFrame(MISSION_REPLAY.frames, 3).size, 0);

  // At W5 (index 4): F-PANEL_PORT_A-CRACK logged
  const atW5 = getObservedFindingsUpToFrame(MISSION_REPLAY.frames, 4);
  assert.equal(atW5.length, 1);
  assert.equal(atW5[0].finding.id, 'F-PANEL_PORT_A-CRACK');
  assert.equal(atW5[0].discoveryWaypointId, 'W5');
  assert.equal(atW5[0].isNewOnCurrentFrame, true);

  // At W9 (index 8): still only crack, not marked new
  const atW9 = getObservedFindingsUpToFrame(MISSION_REPLAY.frames, 8);
  assert.equal(atW9.length, 1);
  assert.equal(atW9[0].isNewOnCurrentFrame, false);

  // At W10 (index 9): crack + dent
  const atW10 = getObservedFindingsUpToFrame(MISSION_REPLAY.frames, 9);
  assert.equal(atW10.length, 2);
  assert.equal(atW10.find((x) => x.finding.id === 'F-RAD_1-DENT')?.discoveryWaypointId, 'W10');
  assert.equal(atW10.find((x) => x.finding.id === 'F-RAD_1-DENT')?.isNewOnCurrentFrame, true);

  // At W14 (index 13): all 3, sorted CRITICAL -> HIGH -> MEDIUM
  const atW14 = getObservedFindingsUpToFrame(MISSION_REPLAY.frames, 13);
  assert.equal(atW14.length, 3);
  assert.equal(atW14[0].finding.id, 'F-PANEL_STBD_B-HEAT');
  assert.equal(atW14[0].discoveryWaypointId, 'W14');
  assert.equal(atW14[0].isNewOnCurrentFrame, true);
  assert.equal(atW14[1].finding.id, 'F-PANEL_PORT_A-CRACK');
  assert.equal(atW14[2].finding.id, 'F-RAD_1-DENT');

  // Verify exact frame indices
  assert.equal(findDetectionFrameIndex(MISSION_REPLAY.frames, 'F-PANEL_PORT_A-CRACK'), 4);
  assert.equal(findDetectionFrameIndex(MISSION_REPLAY.frames, 'F-RAD_1-DENT'), 9);
  assert.equal(findDetectionFrameIndex(MISSION_REPLAY.frames, 'F-PANEL_STBD_B-HEAT'), 13);
});

test('mapWorldToSvg projects all 18 lawnmower waypoints within SVG viewport bounds', () => {
  for (const frame of MISSION_REPLAY.frames) {
    const { sx, sy } = mapWorldToSvg(frame.waypoint.x, frame.waypoint.y);
    assert.ok(sx > 20 && sx < MAP_VIEWBOX.width - 20);
    assert.ok(sy > 20 && sy < MAP_VIEWBOX.height - 20);
  }
  const w1 = mapWorldToSvg(0, -2.0);
  const w10 = mapWorldToSvg(-0.6, 2.2);
  assert.ok(w10.sy < w1.sy, 'North (+Y) should render above South (-Y) in SVG');
});

test('getCameraPreviewSpec resolves crack, hotspot, dent, CORE_BUS, and dock previews', () => {
  const portA = getCameraPreviewSpec('PANEL_PORT_A', MISSION_REPLAY.findings);
  assert.equal(portA.defectKind, 'crack');
  assert.match(portA.defectTag, /14\.2 cm/);

  const stbdB = getCameraPreviewSpec('PANEL_STBD_B', MISSION_REPLAY.findings);
  assert.equal(stbdB.defectKind, 'hotspot');
  assert.equal(stbdB.thermalPeakC, 89.6);

  const rad1 = getCameraPreviewSpec('RAD_1', MISSION_REPLAY.findings);
  assert.equal(rad1.defectKind, 'dent');
  assert.equal(rad1.depthDeltaMm, 7.0);

  const coreBus = getCameraPreviewSpec('CORE_BUS', MISSION_REPLAY.findings);
  assert.equal(coreBus.defectKind, 'nominal');
  assert.equal(coreBus.panelId, 'CORE_BUS');

  const dock = getCameraPreviewSpec(null, MISSION_REPLAY.findings);
  assert.equal(dock.defectKind, 'nominal');
  assert.equal(dock.panelId, 'DOCK');
});

test('formatMissionTimestamp calculates elapsed replay offset cleanly', () => {
  const base = MISSION_REPLAY.frames[0].ts;
  assert.equal(formatMissionTimestamp(base, base), 'T+00.000s');
  assert.equal(
    formatMissionTimestamp(MISSION_REPLAY.frames[4].ts, base),
    'T+10.000s',
  );
  assert.equal(
    formatMissionTimestamp(MISSION_REPLAY.frames[17].ts, base),
    'T+43.000s',
  );
});
