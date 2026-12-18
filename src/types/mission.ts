export type MissionState = 'IDLE' | 'UNDOCK' | 'INSPECT' | 'RETURN' | 'DOCKED';

export type SensorName =
  | 'rgb'
  | 'therm'
  | 'depth'
  | 'imu'
  | 'battery'
  | 'range'
  | 'rad'
  | 'comms';

export type SensorStatus = 'online' | 'degraded' | 'offline';

export type SeverityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type CameraMode = 'RGB CAM' | 'THERMAL' | 'DEPTH';

export type ThemePresetId =
  | 'mission-control'
  | 'orbital-blueprint'
  | 'astrobee-deck';

export type PanelId = 'PANEL_PORT_A' | 'RAD_1' | 'PANEL_STBD_B' | null;

export interface Waypoint {
  id: string;
  name: string;
  x: number;
  y: number;
  panel_id: PanelId;
}

export interface ImuTelemetry {
  ts: number;
  roll: number;
  pitch: number;
  yaw: number;
  gyro: [number, number, number];
  accel: [number, number, number];
}

export interface BatteryTelemetry {
  ts: number;
  pct: number;
  voltage: number;
  current_a: number;
  temp_c: number;
}

export interface RangeTelemetry {
  ts: number;
  min_m: number;
  max_m: number;
  distance_m: number;
}

export interface RadiationTelemetry {
  ts: number;
  uSv_per_hr: number;
  alert_level: string;
}

export interface CommsTelemetry {
  ts: number;
  rssi_dbm: number;
  packet_loss_pct: number;
  link_ok: boolean;
}

export interface HealthTelemetry {
  ts: number;
  sensors: Record<SensorName, SensorStatus>;
}

export interface Telemetry {
  imu: ImuTelemetry;
  battery: BatteryTelemetry;
  range: RangeTelemetry;
  rad: RadiationTelemetry;
  comms: CommsTelemetry;
  health: HealthTelemetry;
}

export interface Finding {
  id: string;
  panel_id: Exclude<PanelId, null>;
  kind: string;
  dent_mm?: number;
  peak_temp_c?: number;
  severity_score: number;
  severity: SeverityLevel;
  yolo_conf: number;
  note: string;
}

export interface ReplayFrame {
  ts: number;
  state: MissionState;
  waypoint: Waypoint;
  telemetry: Telemetry;
  findings_so_far: number;
  new_findings: Finding[];
}

export type AdminCommandType =
  | 'PAUSE'
  | 'RESUME'
  | 'SKIP_WAYPOINT'
  | 'RETURN_HOME'
  | 'E_STOP';

export interface AuditEntry {
  ts: number;
  actor: string;
  cmd: string;
  source?: 'live' | 'replay';
}

export interface MissionReplayData {
  state: MissionState;
  waypoints_done: number;
  findings_count: number;
  battery_end: number;
  audit: AuditEntry[];
  findings: Finding[];
  frames: ReplayFrame[];
}
