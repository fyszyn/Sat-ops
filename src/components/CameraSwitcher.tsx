import type { CameraMode, Finding, PanelId } from '../types/mission';
import { getCameraPreviewSpec } from '../utils/missionLogic';
import { Camera, Thermometer, Layers } from 'lucide-react';

interface CameraSwitcherProps {
  activeMode: CameraMode;
  onChangeMode: (mode: CameraMode) => void;
  panelId: PanelId;
  waypointId: string;
  rangeDistanceM: number;
  findings: readonly Finding[];
}

const CAMERA_TABS: ReadonlyArray<{
  mode: CameraMode;
  label: string;
  icon: typeof Camera;
}> = [
  { mode: 'RGB CAM', label: 'RGB CAM', icon: Camera },
  { mode: 'THERMAL', label: 'THERMAL', icon: Thermometer },
  { mode: 'DEPTH', label: 'DEPTH', icon: Layers },
];

export function CameraSwitcher({
  activeMode,
  onChangeMode,
  panelId,
  waypointId,
  rangeDistanceM,
  findings,
}: CameraSwitcherProps) {
  const spec = getCameraPreviewSpec(panelId, findings);

  return (
    <section
      aria-label="3-Camera Inspection Feed"
      className="flex flex-col rounded-lg border border-[var(--border)] bg-[var(--panel)]"
    >
      {/* Header + Segmented Camera Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Optical &amp; Sensor Payload
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {spec.title} · {spec.defectTag}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Camera sensor mode"
          className="flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--panel-alt)] p-1"
        >
          {CAMERA_TABS.map(({ mode, label, icon: Icon }) => {
            const selected = activeMode === mode;
            return (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onChangeMode(mode)}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold font-mono-tabular transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                  selected
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Camera Viewport Canvas */}
      <div className="p-4">
        <div
          data-testid="camera-viewport"
          data-camera-mode={activeMode}
          data-panel-id={spec.panelId}
          className="relative overflow-hidden rounded border border-[var(--border)] bg-[#0B1016]"
        >
          <svg
            viewBox="0 0 480 270"
            className="block h-auto w-full"
            role="img"
            aria-label={`${activeMode} view of ${spec.panelId}: ${
              activeMode === 'RGB CAM'
                ? spec.rgbCaption
                : activeMode === 'THERMAL'
                  ? spec.thermalCaption
                  : spec.depthCaption
            }`}
          >
            <defs>
              {/* Solar cell grid for solar panels */}
              <pattern
                id="solar-cells"
                width="48"
                height="32"
                patternUnits="userSpaceOnUse"
              >
                <rect
                  width="48"
                  height="32"
                  fill={
                    activeMode === 'RGB CAM'
                      ? '#10243C'
                      : activeMode === 'THERMAL'
                        ? '#1B1838'
                        : '#111A22'
                  }
                />
                <rect
                  x="1"
                  y="1"
                  width="46"
                  height="30"
                  fill="none"
                  stroke={
                    activeMode === 'RGB CAM'
                      ? '#254D7A'
                      : activeMode === 'THERMAL'
                        ? '#382B6B'
                        : '#233B4D'
                  }
                  strokeWidth="1"
                />
                <line
                  x1="24"
                  y1="1"
                  x2="24"
                  y2="31"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="0.75"
                />
              </pattern>

              {/* Radiator louver pattern */}
              <pattern
                id="radiator-fins"
                width="24"
                height="270"
                patternUnits="userSpaceOnUse"
              >
                <rect
                  width="24"
                  height="270"
                  fill={
                    activeMode === 'RGB CAM'
                      ? '#1B222C'
                      : activeMode === 'THERMAL'
                        ? '#231D42'
                        : '#111B24'
                  }
                />
                <line
                  x1="12"
                  y1="0"
                  x2="12"
                  y2="270"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="2"
                />
              </pattern>

              {/* Thermal Hotspot Gradient */}
              <radialGradient id="thermal-hotspot" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF7D6" stopOpacity="1" />
                <stop offset="22%" stopColor="#FACC15" stopOpacity="0.96" />
                <stop offset="48%" stopColor="#F97316" stopOpacity="0.9" />
                <stop offset="76%" stopColor="#DC2626" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#7C2D12" stopOpacity="0" />
              </radialGradient>

              {/* Depth Dent Gradient */}
              <radialGradient id="depth-dent" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#EF4444" stopOpacity="0.9" />
                <stop offset="38%" stopColor="#F59E0B" stopOpacity="0.7" />
                <stop offset="72%" stopColor="#06B6D4" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Surface Substrate */}
            {spec.panelId === 'RAD_1' ? (
              <rect width="480" height="270" fill="url(#radiator-fins)" />
            ) : spec.panelId === 'CORE_BUS' ? (
              <g>
                <rect
                  width="480"
                  height="270"
                  fill={
                    activeMode === 'RGB CAM'
                      ? '#1C222D'
                      : activeMode === 'THERMAL'
                        ? '#1D183A'
                        : '#111B24'
                  }
                />
                {/* Avionics MLI Foil Panels & Fastener Grid */}
                {[120, 240, 360].map((lx) => (
                  <line
                    key={`bus-v-${lx}`}
                    x1={lx}
                    y1={0}
                    x2={lx}
                    y2={270}
                    stroke="rgba(148,163,184,0.18)"
                    strokeWidth="1.5"
                  />
                ))}
                {[90, 180].map((ly) => (
                  <line
                    key={`bus-h-${ly}`}
                    x1={0}
                    y1={ly}
                    x2={480}
                    y2={ly}
                    stroke="rgba(148,163,184,0.18)"
                    strokeWidth="1.5"
                  />
                ))}
                <circle
                  cx="240"
                  cy="135"
                  r="34"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="1.4"
                  strokeDasharray="4 4"
                  opacity="0.7"
                />
                <text
                  x="240"
                  y="139"
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  BUS HULL NOMINAL
                </text>
              </g>
            ) : spec.panelId === 'DOCK' ? (
              <g>
                <rect width="480" height="270" fill="#141B24" />
                <circle
                  cx="240"
                  cy="135"
                  r="76"
                  fill="#1B2532"
                  stroke="#475569"
                  strokeWidth="3"
                />
                <circle
                  cx="240"
                  cy="135"
                  r="52"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="1.5"
                  strokeDasharray="6 4"
                />
                <line
                  x1="150"
                  y1="135"
                  x2="330"
                  y2="135"
                  stroke="#334155"
                  strokeWidth="2"
                />
                <line
                  x1="240"
                  y1="45"
                  x2="240"
                  y2="225"
                  stroke="#334155"
                  strokeWidth="2"
                />
              </g>
            ) : (
              <rect width="480" height="270" fill="url(#solar-cells)" />
            )}

            {/* Defect Visualization 1: Crack on PANEL_PORT_A */}
            {spec.panelId === 'PANEL_PORT_A' && (
              <g>
                {activeMode === 'RGB CAM' && (
                  <>
                    <path
                      d="M 156 64 L 188 94 L 179 118 L 222 148 L 218 174 L 266 206"
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M 156 64 L 188 94 L 179 118 L 222 148 L 218 174 L 266 206"
                      fill="none"
                      stroke="#0F172A"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M 188 94 L 212 88 M 222 148 L 246 140"
                      fill="none"
                      stroke="#CBD5E1"
                      strokeWidth="1.4"
                    />
                    <rect
                      x="142"
                      y="54"
                      width="138"
                      height="164"
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="1.5"
                      strokeDasharray="6 3"
                    />
                    <rect x="142" y="36" width="164" height="18" fill="#0F172A" opacity="0.88" />
                    <text
                      x="148"
                      y="49"
                      fill="#38BDF8"
                      fontSize="10"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="600"
                    >
                      14.2 cm CRACK · PORT_A
                    </text>
                  </>
                )}

                {activeMode === 'THERMAL' && (
                  <>
                    <path
                      d="M 156 64 L 188 94 L 179 118 L 222 148 L 218 174 L 266 206"
                      fill="none"
                      stroke="#F97316"
                      strokeWidth="10"
                      strokeLinecap="round"
                      opacity="0.45"
                    />
                    <path
                      d="M 156 64 L 188 94 L 179 118 L 222 148 L 218 174 L 266 206"
                      fill="none"
                      stroke="#FACC15"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <text
                      x="284"
                      y="132"
                      fill="#FDBA74"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="600"
                    >
                      PEAK {spec.thermalPeakC.toFixed(1)}°C
                    </text>
                  </>
                )}

                {activeMode === 'DEPTH' && (
                  <>
                    {[0, 1, 2, 3, 4].map((offset) => (
                      <path
                        key={`depth-crack-${offset}`}
                        d={`M ${156 + offset * 4} 64 L ${188 + offset * 4} 94 L ${179 + offset * 4} 118 L ${222 + offset * 4} 148 L ${218 + offset * 4} 174 L ${266 + offset * 4} 206`}
                        fill="none"
                        stroke={offset === 0 ? '#F59E0B' : '#06B6D4'}
                        strokeWidth={offset === 0 ? 2.5 : 1}
                        opacity={1 - offset * 0.16}
                      />
                    ))}
                    <text
                      x="282"
                      y="138"
                      fill="#67E8F9"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="600"
                    >
                      STEP Δ {spec.depthDeltaMm.toFixed(1)} mm
                    </text>
                  </>
                )}
              </g>
            )}

            {/* Defect Visualization 2: 88.4°C–89.6°C Hotspot on PANEL_STBD_B */}
            {spec.panelId === 'PANEL_STBD_B' && (
              <g>
                {activeMode === 'RGB CAM' && (
                  <>
                    <ellipse
                      cx="282"
                      cy="132"
                      rx="46"
                      ry="34"
                      fill="#7C2D12"
                      opacity="0.45"
                    />
                    <ellipse
                      cx="282"
                      cy="132"
                      rx="22"
                      ry="16"
                      fill="#EA580C"
                      opacity="0.55"
                    />
                    <rect
                      x="224"
                      y="86"
                      width="116"
                      height="92"
                      fill="none"
                      stroke="#F25418"
                      strokeWidth="2"
                    />
                    <rect x="224" y="68" width="146" height="18" fill="#F25418" />
                    <text
                      x="230"
                      y="81"
                      fill="#FFFFFF"
                      fontSize="10"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="700"
                    >
                      HOTSPOT · 0.84 CONF
                    </text>
                  </>
                )}

                {activeMode === 'THERMAL' && (
                  <>
                    <circle cx="282" cy="132" r="88" fill="url(#thermal-hotspot)" />
                    <circle
                      cx="282"
                      cy="132"
                      r="42"
                      fill="none"
                      stroke="#FFFBEB"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                    {/* Crosshair on thermal peak */}
                    <line
                      x1="270"
                      y1="132"
                      x2="294"
                      y2="132"
                      stroke="#0F172A"
                      strokeWidth="1.5"
                    />
                    <line
                      x1="282"
                      y1="120"
                      x2="282"
                      y2="144"
                      stroke="#0F172A"
                      strokeWidth="1.5"
                    />
                    <rect x="332" y="96" width="114" height="36" rx="3" fill="#0B1016" opacity="0.88" stroke="#F97316" />
                    <text
                      x="340"
                      y="111"
                      fill="#FACC15"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="700"
                    >
                      MAX {spec.thermalPeakC.toFixed(1)}°C
                    </text>
                    <text
                      x="340"
                      y="125"
                      fill="#FDA4AF"
                      fontSize="9.5"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      ZONE AVG 88.4°C
                    </text>
                  </>
                )}

                {activeMode === 'DEPTH' && (
                  <>
                    <ellipse
                      cx="282"
                      cy="132"
                      rx="66"
                      ry="44"
                      fill="none"
                      stroke="#22D3EE"
                      strokeWidth="1.5"
                    />
                    <ellipse
                      cx="282"
                      cy="132"
                      rx="38"
                      ry="24"
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="1.5"
                    />
                    <text
                      x="282"
                      y="136"
                      textAnchor="middle"
                      fill="#67E8F9"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="600"
                    >
                      +0.3 mm BOW
                    </text>
                  </>
                )}
              </g>
            )}

            {/* Defect Visualization 3: 7.0mm Dent on RAD_1 */}
            {spec.panelId === 'RAD_1' && (
              <g>
                {activeMode === 'RGB CAM' && (
                  <>
                    <ellipse
                      cx="236"
                      cy="136"
                      rx="46"
                      ry="36"
                      fill="#0F172A"
                      opacity="0.58"
                      stroke="#64748B"
                      strokeWidth="1.5"
                    />
                    <ellipse
                      cx="240"
                      cy="140"
                      rx="28"
                      ry="21"
                      fill="#090D12"
                      opacity="0.7"
                    />
                    <rect
                      x="180"
                      y="90"
                      width="112"
                      height="92"
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="1.8"
                    />
                    <rect x="180" y="72" width="128" height="18" fill="#F59E0B" />
                    <text
                      x="186"
                      y="85"
                      fill="#111827"
                      fontSize="10"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="700"
                    >
                      RAD_1 DENT · 7.0mm
                    </text>
                  </>
                )}

                {activeMode === 'THERMAL' && (
                  <>
                    <circle
                      cx="236"
                      cy="136"
                      r="56"
                      fill="#F59E0B"
                      opacity="0.28"
                    />
                    <circle
                      cx="236"
                      cy="136"
                      r="30"
                      fill="#FB923C"
                      opacity="0.45"
                    />
                    <text
                      x="236"
                      y="140"
                      textAnchor="middle"
                      fill="#FEF3C7"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="700"
                    >
                      {spec.thermalPeakC.toFixed(1)}°C
                    </text>
                  </>
                )}

                {activeMode === 'DEPTH' && (
                  <>
                    <circle cx="236" cy="136" r="68" fill="url(#depth-dent)" />
                    {[62, 46, 30, 15].map((r, i) => (
                      <ellipse
                        key={`contour-${r}`}
                        cx="236"
                        cy="136"
                        rx={r}
                        ry={r * 0.78}
                        fill="none"
                        stroke={i >= 2 ? '#FCA5A5' : '#67E8F9'}
                        strokeWidth={i === 3 ? 2 : 1.2}
                      />
                    ))}
                    <line
                      x1="150"
                      y1="136"
                      x2="322"
                      y2="136"
                      stroke="#E2E8F0"
                      strokeWidth="1"
                      strokeDasharray="4 3"
                    />
                    <rect x="298" y="88" width="124" height="36" rx="3" fill="#0B1016" opacity="0.9" stroke="#F59E0B" />
                    <text
                      x="306"
                      y="103"
                      fill="#FBBF24"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="700"
                    >
                      DEPTH -7.0 mm
                    </text>
                    <text
                      x="306"
                      y="117"
                      fill="#67E8F9"
                      fontSize="9.5"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      CONCAVE DEFLECTION
                    </text>
                  </>
                )}
              </g>
            )}

            {/* Optical Reticle Corner Brackets */}
            <g stroke="rgba(226, 232, 240, 0.45)" strokeWidth="1.5" fill="none">
              <path d="M 16 46 L 16 34 L 28 34" />
              <path d="M 452 34 L 464 34 L 464 46" />
              <path d="M 16 242 L 16 254 L 28 254" />
              <path d="M 452 254 L 464 254 L 464 242" />
            </g>

            {/* Top HUD Overlay Strip */}
            <rect x="0" y="0" width="480" height="24" fill="rgba(11, 16, 22, 0.72)" />
            <text
              x="14"
              y="16"
              fill="#F1F5F9"
              fontSize="10.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              {activeMode} · {waypointId} · {spec.panelId}
            </text>
            <text
              x="466"
              y="16"
              textAnchor="end"
              fill="#94A3B8"
              fontSize="10.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              RNG {rangeDistanceM.toFixed(2)}m
            </text>

            {/* Sensor Scale Bar Legend (Thermal / Depth) */}
            {activeMode === 'THERMAL' && (
              <g transform="translate(14, 242)">
                <rect width="120" height="10" rx="2" fill="url(#thermal-legend-grad)" />
                <defs>
                  <linearGradient id="thermal-legend-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#1E1B4B" />
                    <stop offset="35%" stopColor="#DC2626" />
                    <stop offset="70%" stopColor="#F97316" />
                    <stop offset="100%" stopColor="#FEF08A" />
                  </linearGradient>
                </defs>
                <text
                  x="0"
                  y="-4"
                  fill="#CBD5E1"
                  fontSize="9"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  20°C
                </text>
                <text
                  x="120"
                  y="-4"
                  textAnchor="end"
                  fill="#FEF08A"
                  fontSize="9"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  95°C
                </text>
              </g>
            )}

            {activeMode === 'DEPTH' && (
              <g transform="translate(14, 242)">
                <rect width="120" height="10" rx="2" fill="url(#depth-legend-grad)" />
                <defs>
                  <linearGradient id="depth-legend-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#EF4444" />
                    <stop offset="50%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#06B6D4" />
                  </linearGradient>
                </defs>
                <text
                  x="0"
                  y="-4"
                  fill="#FCA5A5"
                  fontSize="9"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  -8.0 mm
                </text>
                <text
                  x="120"
                  y="-4"
                  textAnchor="end"
                  fill="#67E8F9"
                  fontSize="9"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  +2.0 mm
                </text>
              </g>
            )}
          </svg>
        </div>

        {/* Camera Caption & Key Metrics */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-[var(--text-primary)] font-medium">
            {activeMode === 'RGB CAM'
              ? spec.rgbCaption
              : activeMode === 'THERMAL'
                ? spec.thermalCaption
                : spec.depthCaption}
          </p>
          <span className="font-mono-tabular text-[var(--text-secondary)]">
            {activeMode === 'THERMAL'
              ? `Peak ${spec.thermalPeakC.toFixed(1)}°C / Amb ${spec.thermalAmbientC.toFixed(1)}°C`
              : activeMode === 'DEPTH'
                ? `Max Δ ${spec.depthDeltaMm.toFixed(1)} mm`
                : `Target ${spec.panelId}`}
          </span>
        </div>
      </div>
    </section>
  );
}
