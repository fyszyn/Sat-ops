import type { Finding, ReplayFrame } from '../types/mission';
import {
  MAP_VIEWBOX,
  getObservedFindingsUpToFrame,
  mapWorldToSvg,
} from '../utils/missionLogic';

interface SpacecraftMapProps {
  frames: readonly ReplayFrame[];
  activeFrameIndex: number;
  findings: readonly Finding[];
  onSelectFrame: (index: number) => void;
}

export function SpacecraftMap({
  frames,
  activeFrameIndex,
  onSelectFrame,
}: SpacecraftMapProps) {
  const activeFrame = frames[activeFrameIndex] ?? frames[0];
  const robotPos = mapWorldToSvg(
    activeFrame.waypoint.x,
    activeFrame.waypoint.y,
  );
  const observedFindings = getObservedFindingsUpToFrame(frames, activeFrameIndex);

  // Full planned lawnmower trajectory polyline from frames[]
  const fullPathPoints = frames
    .map((f) => {
      const p = mapWorldToSvg(f.waypoint.x, f.waypoint.y);
      return `${p.sx},${p.sy}`;
    })
    .join(' ');

  // Completed trajectory up to active frame
  const completedPathPoints = frames
    .slice(0, activeFrameIndex + 1)
    .map((f) => {
      const p = mapWorldToSvg(f.waypoint.x, f.waypoint.y);
      return `${p.sx},${p.sy}`;
    })
    .join(' ');

  const center = mapWorldToSvg(0, 0);

  // Group frames that share identical SVG coordinates (e.g., W1 & W18 at DOCK)
  const dockIds = frames
    .filter(
      (f) =>
        f.waypoint.x === frames[0].waypoint.x &&
        f.waypoint.y === frames[0].waypoint.y,
    )
    .map((f) => f.waypoint.id);

  // Label offsets carefully positioned around the serpentine grid so all 18 labels read cleanly
  const getLabelLayout = (
    frame: ReplayFrame,
  ): { dx: number; dy: number; anchor: 'start' | 'middle' | 'end'; text: string } => {
    const { id, x, y } = frame.waypoint;
    if (dockIds.includes(id) && dockIds.length > 1) {
      return {
        dx: 0,
        dy: 20,
        anchor: 'middle',
        text: `${dockIds[0]}/${dockIds[dockIds.length - 1]}`,
      };
    }
    if (id === 'W2') return { dx: 0, dy: -11, anchor: 'middle', text: id };
    if (id === 'W9') return { dx: 0, dy: 16, anchor: 'middle', text: id };
    if (y > 2.0) return { dx: 0, dy: -26, anchor: 'middle', text: id };
    if (x < -2.5) return { dx: -26, dy: 4, anchor: 'end', text: id };
    if (x < 0) return { dx: 24, dy: 4, anchor: 'start', text: id };
    if (x > 2.5) return { dx: 26, dy: 4, anchor: 'start', text: id };
    return { dx: -24, dy: 4, anchor: 'end', text: id };
  };

  return (
    <section
      aria-label="2D Spacecraft Map and Telemetry Path"
      className="flex flex-col rounded-lg border border-[var(--border)] bg-[var(--panel)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Spacecraft Inspection Map
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Full-coverage serpentine lawnmower sweep (W1–W{frames.length})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular text-[var(--text-secondary)]">
          <span>
            POS:{' '}
            <strong className="text-[var(--text-primary)]">
              ({activeFrame.waypoint.x.toFixed(1)},{' '}
              {activeFrame.waypoint.y.toFixed(1)}) m
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            TARGET:{' '}
            <strong className="text-[var(--accent-ink)]">
              {activeFrame.waypoint.panel_id ?? 'DOCK'}
            </strong>
          </span>
        </div>
      </div>

      <div className="relative p-4">
        <svg
          data-testid="spacecraft-map-svg"
          viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
          className="h-auto w-full rounded border border-[var(--border)] bg-[var(--panel-alt)]"
          role="img"
          aria-label={`Top-down satellite diagram showing Space Inspector at waypoint ${activeFrame.waypoint.id} (${activeFrame.waypoint.name})`}
        >
          <defs>
            <pattern
              id="orbital-grid"
              width="32"
              height="32"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="var(--grid-line)"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          {/* Coordinate grid backdrop */}
          <rect
            width={MAP_VIEWBOX.width}
            height={MAP_VIEWBOX.height}
            fill="url(#orbital-grid)"
          />

          {/* Center crosshairs */}
          <line
            x1={center.sx}
            y1={14}
            x2={center.sx}
            y2={MAP_VIEWBOX.height - 14}
            stroke="var(--grid-line)"
            strokeDasharray="4 4"
          />
          <line
            x1={18}
            y1={center.sy}
            x2={MAP_VIEWBOX.width - 18}
            y2={center.sy}
            stroke="var(--grid-line)"
            strokeDasharray="4 4"
          />

          {/* Port Solar Wing: PANEL_PORT_A (frames W3-W8: x in [-3.4,-1.8], y in [-1.2,1.2]) */}
          <g>
            {/* Truss connecting to Core Bus */}
            <rect
              x={224}
              y={center.sy - 8}
              width={50}
              height={16}
              fill="var(--sat-body)"
              stroke="var(--sat-stroke)"
              strokeWidth="1.5"
            />
            <rect
              x={82}
              y={102}
              width={142}
              height={176}
              rx={4}
              fill="var(--sat-panel)"
              stroke={
                activeFrame.waypoint.panel_id === 'PANEL_PORT_A'
                  ? 'var(--accent)'
                  : 'var(--sat-stroke)'
              }
              strokeWidth={
                activeFrame.waypoint.panel_id === 'PANEL_PORT_A' ? 2.5 : 1.5
              }
            />
            {[1, 2, 3].map((col) => (
              <line
                key={`port-col-${col}`}
                x1={82 + col * 35.5}
                y1={102}
                x2={82 + col * 35.5}
                y2={278}
                stroke="var(--grid-line)"
                strokeWidth="1"
              />
            ))}
            {[1, 2].map((row) => (
              <line
                key={`port-row-${row}`}
                x1={82}
                y1={102 + row * 58.6}
                x2={224}
                y2={102 + row * 58.6}
                stroke="var(--grid-line)"
                strokeWidth="1"
              />
            ))}
            <rect
              x={107}
              y={76}
              width={92}
              height={18}
              rx={3}
              fill="var(--panel-alt)"
              opacity="0.92"
            />
            <text
              x={153}
              y={89}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize="10.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              PANEL_PORT_A
            </text>
          </g>

          {/* Starboard Solar Wing: PANEL_STBD_B (frames W12-W17: x in [1.8,3.4], y in [-1.2,1.2]) */}
          <g>
            <rect
              x={366}
              y={center.sy - 8}
              width={50}
              height={16}
              fill="var(--sat-body)"
              stroke="var(--sat-stroke)"
              strokeWidth="1.5"
            />
            <rect
              x={416}
              y={102}
              width={142}
              height={176}
              rx={4}
              fill="var(--sat-panel)"
              stroke={
                activeFrame.waypoint.panel_id === 'PANEL_STBD_B'
                  ? 'var(--accent)'
                  : 'var(--sat-stroke)'
              }
              strokeWidth={
                activeFrame.waypoint.panel_id === 'PANEL_STBD_B' ? 2.5 : 1.5
              }
            />
            {[1, 2, 3].map((col) => (
              <line
                key={`stbd-col-${col}`}
                x1={416 + col * 35.5}
                y1={102}
                x2={416 + col * 35.5}
                y2={278}
                stroke="var(--grid-line)"
                strokeWidth="1"
              />
            ))}
            {[1, 2].map((row) => (
              <line
                key={`stbd-row-${row}`}
                x1={416}
                y1={102 + row * 58.6}
                x2={558}
                y2={102 + row * 58.6}
                stroke="var(--grid-line)"
                strokeWidth="1"
              />
            ))}
            <rect
              x={441}
              y={76}
              width={92}
              height={18}
              rx={3}
              fill="var(--panel-alt)"
              opacity="0.92"
            />
            <text
              x={487}
              y={89}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize="10.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              PANEL_STBD_B
            </text>
          </g>

          {/* Radiator Panel: RAD_1 (frames W10-W11: x in [-0.6,0.6], y = 2.2) */}
          <g>
            <rect
              x={center.sx - 5}
              y={82}
              width={10}
              height={38}
              fill="var(--sat-body)"
              stroke="var(--sat-stroke)"
              strokeWidth="1.5"
            />
            <rect
              x={254}
              y={42}
              width={132}
              height={40}
              rx={4}
              fill="var(--sat-body)"
              stroke={
                activeFrame.waypoint.panel_id === 'RAD_1'
                  ? 'var(--accent)'
                  : 'var(--sat-stroke)'
              }
              strokeWidth={activeFrame.waypoint.panel_id === 'RAD_1' ? 2.5 : 1.5}
            />
            {[-48, -32, -16, 0, 16, 32, 48].map((dx) => (
              <line
                key={`rad-fin-${dx}`}
                x1={center.sx + dx}
                y1={48}
                x2={center.sx + dx}
                y2={76}
                stroke="var(--grid-line)"
                strokeWidth="2"
              />
            ))}
            <rect
              x={392}
              y={53}
              width={44}
              height={18}
              rx={3}
              fill="var(--panel-alt)"
              opacity="0.92"
            />
            <text
              x={414}
              y={66}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize="10.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              RAD_1
            </text>
          </g>

          {/* Core Spacecraft Bus (frames W2 & W9: y = -1.0, +1.0) */}
          <g>
            <rect
              x={274}
              y={120}
              width={92}
              height={140}
              rx={6}
              fill="var(--sat-body)"
              stroke={
                activeFrame.waypoint.panel_id === 'CORE_BUS'
                  ? 'var(--accent)'
                  : 'var(--sat-stroke)'
              }
              strokeWidth={activeFrame.waypoint.panel_id === 'CORE_BUS' ? 2.5 : 2}
            />
            <rect
              x={288}
              y={150}
              width={64}
              height={80}
              rx={3}
              fill="none"
              stroke="var(--grid-line)"
              strokeWidth="1.2"
            />
            <text
              x={center.sx}
              y={center.sy + 4}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize="11"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="700"
            >
              CORE BUS
            </text>
          </g>

          {/* Docking Cradle: DOCK (South) */}
          <g>
            <rect
              x={center.sx - 24}
              y={260}
              width={48}
              height={26}
              rx={3}
              fill="var(--sat-body)"
              stroke={
                activeFrame.waypoint.panel_id === null
                  ? 'var(--accent)'
                  : 'var(--sat-stroke)'
              }
              strokeWidth={activeFrame.waypoint.panel_id === null ? 2 : 1.5}
            />
            <circle
              cx={center.sx}
              cy={273}
              r={6.5}
              fill="none"
              stroke="var(--sat-stroke)"
              strokeWidth="1.5"
            />
            <text
              x={center.sx + 34}
              y={277}
              textAnchor="start"
              fill="var(--text-secondary)"
              fontSize="10.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              DOCK
            </text>
          </g>

          {/* Planned Mission Lawnmower Path */}
          <polyline
            points={fullPathPoints}
            fill="none"
            stroke="var(--text-muted)"
            strokeWidth="1.5"
            strokeDasharray="5 4"
            opacity="0.65"
          />

          {/* Traveled Mission Path */}
          {activeFrameIndex > 0 && (
            <polyline
              points={completedPathPoints}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* All Dynamic Waypoint Nodes from frames[] */}
          {frames.map((frame, idx) => {
            const { sx, sy } = mapWorldToSvg(frame.waypoint.x, frame.waypoint.y);
            const isCurrent = idx === activeFrameIndex;
            const isVisited = idx <= activeFrameIndex;
            const isSecondDock =
              dockIds.length > 1 && frame.waypoint.id === dockIds[dockIds.length - 1];
            const layout = getLabelLayout(frame);

            return (
              <g
                key={`wp-node-${frame.waypoint.id}-${idx}`}
                onClick={() => onSelectFrame(idx)}
                className="cursor-pointer"
              >
                <circle
                  cx={sx}
                  cy={sy}
                  r={isCurrent ? 6.5 : 4.2}
                  fill={
                    isCurrent
                      ? 'var(--accent)'
                      : isVisited
                        ? 'var(--panel-alt)'
                        : 'var(--panel)'
                  }
                  stroke={
                    isCurrent || isVisited
                      ? 'var(--accent)'
                      : 'var(--text-muted)'
                  }
                  strokeWidth="1.8"
                />
                {!isSecondDock && (
                  <text
                    x={sx + layout.dx}
                    y={sy + layout.dy}
                    textAnchor={layout.anchor}
                    fill={
                      isCurrent ? 'var(--accent-ink)' : 'var(--text-secondary)'
                    }
                    fontSize="9.5"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={isCurrent ? '700' : '500'}
                  >
                    {layout.text}
                  </text>
                )}
              </g>
            );
          })}

          {/* Dynamic Defect Markers — ONLY rendered once discovered at or before activeFrameIndex */}
          {observedFindings.map(({ finding, discoveryFrameIndex }) => {
            const fFrame = frames[discoveryFrameIndex];
            if (!fFrame) return null;
            const pos = mapWorldToSvg(fFrame.waypoint.x, fFrame.waypoint.y);

            const isCritical = finding.severity === 'CRITICAL';
            const isHigh = finding.severity === 'HIGH';
            const color = isCritical
              ? 'var(--alert)'
              : isHigh
                ? '#FB923C'
                : 'var(--warn)';
            const bgFill = isCritical
              ? 'rgba(242, 84, 24, 0.28)'
              : isHigh
                ? 'rgba(251, 146, 60, 0.26)'
                : 'rgba(245, 158, 11, 0.24)';
            const glyph = isCritical ? '▲' : isHigh ? '◆' : '!';

            // Offset marker slightly inward from the waypoint circle so both remain legible
            const offsetX =
              finding.panel_id === 'PANEL_PORT_A'
                ? 24
                : finding.panel_id === 'PANEL_STBD_B'
                  ? -24
                  : 26;
            const offsetY = finding.panel_id === 'RAD_1' ? 0 : -14;

            return (
              <g
                key={`defect-marker-${finding.id}`}
                data-testid={`defect-marker-${finding.panel_id}`}
                onClick={() => onSelectFrame(discoveryFrameIndex)}
                className="cursor-pointer"
              >
                <line
                  x1={pos.sx}
                  y1={pos.sy}
                  x2={pos.sx + offsetX}
                  y2={pos.sy + offsetY}
                  stroke={color}
                  strokeWidth="1.2"
                  strokeDasharray="2 2"
                />
                <circle
                  cx={pos.sx + offsetX}
                  cy={pos.sy + offsetY}
                  r={10.5}
                  fill={bgFill}
                  stroke={color}
                  strokeWidth="2"
                />
                <text
                  x={pos.sx + offsetX}
                  y={pos.sy + offsetY + 4}
                  textAnchor="middle"
                  fill={color}
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="700"
                >
                  {glyph}
                </text>
              </g>
            );
          })}

          {/* Space Inspector Robot Icon + Sensor FOV Cone */}
          <g
            data-testid="robot-marker"
            transform={`translate(${robotPos.sx}, ${robotPos.sy}) rotate(${activeFrame.telemetry.imu.yaw - 90})`}
            style={{
              transition: 'transform 350ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <polygon
              points="0,0 32,-12 32,12"
              fill="var(--accent)"
              opacity="0.18"
            />
            <rect
              x={-10}
              y={-10}
              width={20}
              height={20}
              rx={4.5}
              fill="var(--accent)"
              stroke="var(--bg)"
              strokeWidth="2"
            />
            <polygon points="7,-4.5 15,0 7,4.5" fill="var(--bg)" />
            <circle cx={0} cy={0} r={3} fill="var(--bg)" />
          </g>
        </svg>

        {/* Dynamic Waypoint Bar (W1-W18) & Map Legend */}
        <div className="mt-3 flex flex-col gap-3 text-xs">
          <div
            data-testid="waypoint-pill-bar"
            className="flex flex-wrap items-center gap-1.5"
          >
            {frames.map((frame, idx) => {
              const isCurrent = idx === activeFrameIndex;
              const hasDefectHere = frame.new_findings.length > 0;
              const isVisited = idx <= activeFrameIndex;
              return (
                <button
                  key={`jump-${frame.waypoint.id}-${idx}`}
                  type="button"
                  onClick={() => onSelectFrame(idx)}
                  aria-current={isCurrent ? 'step' : undefined}
                  title={`${frame.waypoint.id} ${frame.waypoint.name} (${frame.waypoint.x.toFixed(1)}, ${frame.waypoint.y.toFixed(1)})`}
                  className={`rounded border px-2 py-1 text-[11px] font-mono-tabular transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                    isCurrent
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] font-bold'
                      : hasDefectHere && isVisited
                        ? 'border-[var(--alert)]/70 bg-[var(--alert)]/15 text-[var(--text-primary)] font-semibold'
                        : isVisited
                          ? 'border-[var(--accent)]/40 bg-[var(--panel-alt)] text-[var(--text-primary)]'
                          : 'border-[var(--border)] bg-[var(--panel-alt)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {frame.waypoint.id}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--text-secondary)] font-mono-tabular">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--accent)]"
                />
                Inspector Robot
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="text-[#FB923C] font-bold">
                  ◆
                </span>
                Crack (W5)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="text-[var(--warn)] font-bold">
                  !
                </span>
                Dent (W10)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="text-[var(--alert)] font-bold">
                  ▲
                </span>
                Hotspot (W14)
              </span>
            </div>

            <span>
              {observedFindings.length}/3 logged
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
