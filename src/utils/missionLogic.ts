import type {
  Finding,
  PanelId,
  ReplayFrame,
  SensorName,
  SeverityLevel,
  ThemePresetId,
} from '../types/mission';

export interface ThemePreset {
  id: ThemePresetId;
  label: string;
  shortLabel: string;
  bg: string;
  panel: string;
  accent: string;
  alert: string;
  isLight: boolean;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'mission-control',
    label: 'Mission Control (Dark)',
    shortLabel: 'Mission Control',
    bg: '#0F141B',
    panel: '#18202B',
    accent: '#38BDF8',
    alert: '#F25418',
    isLight: false,
  },
  {
    id: 'orbital-blueprint',
    label: 'Orbital Blueprint (Light)',
    shortLabel: 'Orbital Blueprint',
    bg: '#F4F5F6',
    panel: '#E4E5E7',
    accent: '#F97316',
    alert: '#C93B08',
    isLight: true,
  },
  {
    id: 'astrobee-deck',
    label: 'Astrobee Flight Deck',
    shortLabel: 'Astrobee Deck',
    bg: '#16181C',
    panel: '#22262C',
    accent: '#A4C639',
    alert: '#F2541B',
    isLight: false,
  },
];

export const SENSOR_DEFINITIONS: ReadonlyArray<{
  key: SensorName;
  label: string;
}> = [
  { key: 'rgb', label: 'RGB' },
  { key: 'therm', label: 'THERM' },
  { key: 'depth', label: 'DEPTH' },
  { key: 'imu', label: 'IMU' },
  { key: 'battery', label: 'BATTERY' },
  { key: 'range', label: 'RANGE' },
  { key: 'rad', label: 'RAD' },
  { key: 'comms', label: 'COMMS' },
];

const SEVERITY_RANK: Record<SeverityLevel, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

export function sortFindingsBySeverity(findings: readonly Finding[]): Finding[] {
  return [...findings].sort((a, b) => {
    if (b.severity_score !== a.severity_score) {
      return b.severity_score - a.severity_score;
    }
    return SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
  });
}

export function getDetectedFindingIdsUpToFrame(
  frames: readonly ReplayFrame[],
  frameIndex: number,
): Set<string> {
  const detected = new Set<string>();
  const clampedEnd = Math.min(Math.max(frameIndex, 0), frames.length - 1);
  for (let i = 0; i <= clampedEnd; i += 1) {
    const frame = frames[i];
    if (!frame) continue;
    for (const finding of frame.new_findings) {
      detected.add(finding.id);
    }
  }
  return detected;
}

export function findDetectionFrameIndex(
  frames: readonly ReplayFrame[],
  findingId: string,
): number {
  return frames.findIndex((f) =>
    f.new_findings.some((item) => item.id === findingId),
  );
}

/**
 * Maps satellite-local coordinates (x in [-4, 4], y in [-2.6, 2.6])
 * into an SVG viewBox of 640 x 380, with +Y pointing North (upwards in SVG).
 */
export const MAP_VIEWBOX = {
  width: 640,
  height: 380,
} as const;

export function mapWorldToSvg(x: number, y: number): { sx: number; sy: number } {
  const centerX = MAP_VIEWBOX.width / 2;
  const centerY = MAP_VIEWBOX.height / 2;
  const scaleX = 64;
  const scaleY = 58;
  return {
    sx: Math.round((centerX + x * scaleX) * 10) / 10,
    sy: Math.round((centerY - y * scaleY) * 10) / 10,
  };
}

export interface CameraPreviewSpec {
  panelId: Exclude<PanelId, null> | 'DOCK';
  title: string;
  defectTag: string;
  hasDefect: boolean;
  defectKind: 'crack' | 'hotspot' | 'dent' | 'nominal';
  rgbCaption: string;
  thermalPeakC: number;
  thermalAmbientC: number;
  thermalCaption: string;
  depthDeltaMm: number;
  depthCaption: string;
}

export function getCameraPreviewSpec(
  panelId: PanelId,
  findings: readonly Finding[],
): CameraPreviewSpec {
  if (panelId === 'PANEL_PORT_A') {
    return {
      panelId: 'PANEL_PORT_A',
      title: 'Port Solar Array A',
      defectTag: 'Surface Crack · Micro-fracture',
      hasDefect: true,
      defectKind: 'crack',
      rgbCaption: 'Hairline photovoltaic cell crack across Array A-03',
      thermalPeakC: 34.2,
      thermalAmbientC: 27.8,
      thermalCaption: 'Nominal thermal gradient across cracked cell junction',
      depthDeltaMm: 1.4,
      depthCaption: '1.4 mm surface seam discontinuity along fracture line',
    };
  }

  if (panelId === 'PANEL_STBD_B') {
    const heatFinding = findings.find(
      (f) => f.panel_id === 'PANEL_STBD_B' && f.kind === 'hotspot',
    );
    const peakC = heatFinding?.peak_temp_c ?? 88.4;
    return {
      panelId: 'PANEL_STBD_B',
      title: 'Starboard Solar Array B',
      defectTag: `Hotspot ${peakC.toFixed(1)}°C`,
      hasDefect: true,
      defectKind: 'hotspot',
      rgbCaption: 'Localized cell discoloration at busbar junction B-02',
      thermalPeakC: peakC,
      thermalAmbientC: 31.0,
      thermalCaption: `Critical thermal spike ${peakC.toFixed(1)}°C (>65.0°C limit)`,
      depthDeltaMm: 0.3,
      depthCaption: '0.3 mm thermal expansion bow over cell string',
    };
  }

  if (panelId === 'RAD_1') {
    const dentFinding = findings.find(
      (f) => f.panel_id === 'RAD_1' && f.kind === 'dent',
    );
    const dentMm = dentFinding?.dent_mm ?? 7.0;
    return {
      panelId: 'RAD_1',
      title: 'Thermal Radiator RAD-1',
      defectTag: `${dentMm.toFixed(1)} mm Structural Dent`,
      hasDefect: true,
      defectKind: 'dent',
      rgbCaption: 'Micrometeoroid impact depression on radiator louver skin',
      thermalPeakC: 42.1,
      thermalAmbientC: 36.4,
      thermalCaption: 'Mild heat dissipation variance around deformed rib',
      depthDeltaMm: dentMm,
      depthCaption: `${dentMm.toFixed(1)} mm concave surface deflection measured`,
    };
  }

  return {
    panelId: 'DOCK',
    title: 'Core Bus Docking Cradle',
    defectTag: 'Nominal Alignment',
    hasDefect: false,
    defectKind: 'nominal',
    rgbCaption: 'Docking fiducial targets centered in capture frame',
    thermalPeakC: 28.5,
    thermalAmbientC: 26.9,
    thermalCaption: 'Uniform docking ring thermal profile (26.9–28.5°C)',
    depthDeltaMm: 0.0,
    depthCaption: 'Flat latching plane within 0.2 mm tolerance',
  };
}

export function formatMissionTimestamp(tsSeconds: number, baseTs: number): string {
  const deltaMs = Math.max(0, Math.round((tsSeconds - baseTs) * 1000));
  const secs = Math.floor(deltaMs / 1000);
  const ms = deltaMs % 1000;
  return `T+${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}s`;
}
