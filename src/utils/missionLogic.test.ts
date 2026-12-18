import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MISSION_REPLAY } from '../data/missionReplay';
import {
  THEME_PRESETS,
  SENSOR_DEFINITIONS,
  sortFindingsBySeverity,
  getDetectedFindingIdsUpToFrame,
  findDetectionFrameIndex,
  mapWorldToSvg,
  MAP_VIEWBOX,
  getCameraPreviewSpec,
  formatMissionTimestamp,
} from './missionLogic';

test('bundled mission replay matches attached JSON file', () => {
  const raw = fs.readFileSync(
    'public/assets/aistudio/mission_replay_9d0b657f.json',
    'utf8',
  );
  const parsed = JSON.parse(raw);
  assert.deepEqual(MISSION_REPLAY, parsed);
  assert.equal(MISSION_REPLAY.frames.length, 7);
  assert.equal(MISSION_REPLAY.findings.length, 2);
});

test('theme presets match exact required palette colors', () => {
  assert.equal(THEME_PRESETS.length, 3);
  const [mission, orbital, astrobee] = THEME_PRESETS;
  assert.deepEqual(
    { bg: mission.bg, panel: mission.panel, accent: mission.accent, alert: mission.alert },
    { bg: '#0F141B', panel: '#18202B', accent: '#38BDF8', alert: '#F25418' },
  );
  assert.deepEqual(
    { bg: orbital.bg, panel: orbital.panel, accent: orbital.accent, alert: orbital.alert },
    { bg: '#F4F5F6', panel: '#E4E5E7', accent: '#F97316', alert: '#C93B08' },
  );
  assert.deepEqual(
    { bg: astrobee.bg, panel: astrobee.panel, accent: astrobee.accent, alert: astrobee.alert },
    { bg: '#16181C', panel: '#22262C', accent: '#A4C639', alert: '#F2541B' },
  );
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

test('sortFindingsBySeverity ranks CRITICAL hotspot above MEDIUM dent', () => {
  const sorted = sortFindingsBySeverity(MISSION_REPLAY.findings);
  assert.equal(sorted[0].id, 'F-PANEL_STBD_B-HEAT');
  assert.equal(sorted[0].severity, 'CRITICAL');
  assert.equal(sorted[1].id, 'F-RAD_1-DENT');
  assert.equal(sorted[1].severity, 'MEDIUM');
});

test('getDetectedFindingIdsUpToFrame tracks progressive discoveries across frames', () => {
  assert.equal(getDetectedFindingIdsUpToFrame(MISSION_REPLAY.frames, 0).size, 0);
  assert.equal(getDetectedFindingIdsUpToFrame(MISSION_REPLAY.frames, 2).size, 0);

  const atRad = getDetectedFindingIdsUpToFrame(MISSION_REPLAY.frames, 3);
  assert.equal(atRad.size, 1);
  assert.equal(atRad.has('F-RAD_1-DENT'), true);

  const atStbd = getDetectedFindingIdsUpToFrame(MISSION_REPLAY.frames, 4);
  assert.equal(atStbd.size, 2);
  assert.equal(atStbd.has('F-PANEL_STBD_B-HEAT'), true);

  assert.equal(findDetectionFrameIndex(MISSION_REPLAY.frames, 'F-RAD_1-DENT'), 3);
  assert.equal(
    findDetectionFrameIndex(MISSION_REPLAY.frames, 'F-PANEL_STBD_B-HEAT'),
    4,
  );
});

test('mapWorldToSvg projects all mission waypoints within SVG viewport bounds', () => {
  for (const frame of MISSION_REPLAY.frames) {
    const { sx, sy } = mapWorldToSvg(frame.waypoint.x, frame.waypoint.y);
    assert.ok(sx > 20 && sx < MAP_VIEWBOX.width - 20);
    assert.ok(sy > 20 && sy < MAP_VIEWBOX.height - 20);
  }
  const w1 = mapWorldToSvg(0, -2);
  const w4 = mapWorldToSvg(0, 2.2);
  assert.ok(w4.sy < w1.sy, 'North (+Y) should render above South (-Y) in SVG');
});

test('getCameraPreviewSpec resolves crack, hotspot, dent, and dock previews', () => {
  const portA = getCameraPreviewSpec('PANEL_PORT_A', MISSION_REPLAY.findings);
  assert.equal(portA.defectKind, 'crack');

  const stbdB = getCameraPreviewSpec('PANEL_STBD_B', MISSION_REPLAY.findings);
  assert.equal(stbdB.defectKind, 'hotspot');
  assert.equal(stbdB.thermalPeakC, 89.6);

  const rad1 = getCameraPreviewSpec('RAD_1', MISSION_REPLAY.findings);
  assert.equal(rad1.defectKind, 'dent');
  assert.equal(rad1.depthDeltaMm, 7.0);

  const dock = getCameraPreviewSpec(null, MISSION_REPLAY.findings);
  assert.equal(dock.defectKind, 'nominal');
});

test('formatMissionTimestamp calculates elapsed replay offset cleanly', () => {
  const base = MISSION_REPLAY.frames[0].ts;
  assert.equal(formatMissionTimestamp(base, base), 'T+00.000s');
  assert.equal(
    formatMissionTimestamp(MISSION_REPLAY.frames[4].ts, base),
    'T+00.236s',
  );
});
