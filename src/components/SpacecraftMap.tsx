import type { Finding, ReplayFrame } from '../types/mission';
import {
  MAP_VIEWBOX,
  findDetectionFrameIndex,
  getDetectedFindingIdsUpToFrame,
  mapWorldToSvg,
} from '../utils/missionLogic';

interface SpacecraftMapProps {
  frames: readonly ReplayFrame[];
  activeFrameIndex: number;
  findings: readonly Finding[];
  onSelectFrame: (index: number) => void;
}

interface WaypointMarker {
  id: string;
  label: string;
  x: number;
  y: number;
  frameIndex: number;
}

export function SpacecraftMap({
  frames,
  activeFrameIndex,
  findings,
  onSelectFrame,
}: SpacecraftMapProps) {
  const activeFrame = frames[activeFrameIndex] ?? frames[0];
  const robotPos = mapWorldToSvg(
    activeFrame.waypoint.x,
    activeFrame.waypoint.y,
  );
  const detectedIds = getDetectedFindingIdsUpToFrame(frames, activeFrameIndex);

  // Deduplicate unique waypoint coordinates W1-W6 for clean labels
  const waypointMap = new Map<string, WaypointMarker>();
  frames.forEach((frame, idx) => {
    if (!waypointMap.has(frame.waypoint.id)) {
      waypointMap.set(frame.waypoint.id, {
        id: frame.waypoint.id,
        label: frame.waypoint.name,
        x: frame.waypoint.x,
        y: frame.waypoint.y,
        frameIndex: idx,
      });
    }
  });
  const uniqueWaypoints = Array.from(waypointMap.values());

  // Full planned trajectory path points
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

  const radFinding = findings.find((f) => f.panel_id === 'RAD_1');
  const stbdFinding = findings.find((f) => f.panel_id === 'PANEL_STBD_B');

  const center = mapWorldToSvg(0, 0);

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
            Top-down orbital bus layout and waypoint trajectory (W1–W6)
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono-tabular text-[var(--text-secondary)]">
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
            <marker
              id="robot-heading"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
            </marker>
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

          {/* Port Solar Wing: PANEL_PORT_A */}
          <g>
            {/* Truss */}
            <rect
              x={236}
              y={center.sy - 8}
              width={46}
              height={16}
              fill="var(--sat-body)"
              stroke="var(--sat-stroke)"
              strokeWidth="1.5"
            />
            <rect
              x={76}
              y={center.sy - 64}
              width={162}
              height={128}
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
            {/* Solar cell sub-grid */}
            {[0, 1, 2, 3].map((col) => (
              <line
                key={`port-col-${col}`}
                x1={76 + (col + 1) * 32.4}
                y1={center.sy - 64}
                x2={76 + (col + 1) * 32.4}
                y2={center.sy + 64}
                stroke="var(--grid-line)"
                strokeWidth="1"
              />
            ))}
            <line
              x1={76}
              y1={center.sy}
              x2={238}
              y2={center.sy}
              stroke="var(--sat-stroke)"
              strokeWidth="1.2"
            />
            <rect
              x={111}
              y={center.sy + 34}
              width={92}
              height={18}
              rx={3}
              fill="var(--panel-alt)"
              opacity="0.88"
            />
            <text
              x={157}
              y={center.sy + 47}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize="10.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              PANEL_PORT_A
            </text>
          </g>

          {/* Starboard Solar Wing: PANEL_STBD_B */}
          <g>
            <rect
              x={358}
              y={center.sy - 8}
              width={46}
              height={16}
              fill="var(--sat-body)"
              stroke="var(--sat-stroke)"
              strokeWidth="1.5"
            />
            <rect
              x={402}
              y={center.sy - 64}
              width={162}
              height={128}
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
            {[0, 1, 2, 3].map((col) => (
              <line
                key={`stbd-col-${col}`}
                x1={402 + (col + 1) * 32.4}
                y1={center.sy - 64}
                x2={402 + (col + 1) * 32.4}
                y2={center.sy + 64}
                stroke="var(--grid-line)"
                strokeWidth="1"
              />
            ))}
            <line
              x1={402}
              y1={center.sy}
              x2={564}
              y2={center.sy}
              stroke="var(--sat-stroke)"
              strokeWidth="1.2"
            />
            <rect
              x={437}
              y={center.sy + 34}
              width={92}
              height={18}
              rx={3}
              fill="var(--panel-alt)"
              opacity="0.88"
            />
            <text
              x={483}
              y={center.sy + 47}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize="10.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              PANEL_STBD_B
            </text>
          </g>

          {/* Radiator Panel: RAD_1 (North) */}
          <g>
            <rect
              x={center.sx - 5}
              y={104}
              width={10}
              height={42}
              fill="var(--sat-body)"
              stroke="var(--sat-stroke)"
              strokeWidth="1.5"
            />
            <rect
              x={center.sx - 54}
              y={66}
              width={108}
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
            {/* Radiator fins */}
            {[-36, -18, 0, 18, 36].map((dx) => (
              <line
                key={`rad-fin-${dx}`}
                x1={center.sx + dx}
                y1={72}
                x2={center.sx + dx}
                y2={100}
                stroke="var(--grid-line)"
                strokeWidth="2"
              />
            ))}
            <rect
              x={center.sx + 2}
              y={77}
              width={44}
              height={18}
              rx={3}
              fill="var(--panel-alt)"
              opacity="0.9"
            />
            <text
              x={center.sx + 24}
              y={90}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize="10.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              RAD_1
            </text>
          </g>

          {/* Core Spacecraft Bus */}
          <g>
            <rect
              x={center.sx - 44}
              y={center.sy - 48}
              width={88}
              height={96}
              rx={6}
              fill="var(--sat-body)"
              stroke="var(--sat-stroke)"
              strokeWidth="2"
            />
            <rect
              x={center.sx - 28}
              y={center.sy - 32}
              width={56}
              height={64}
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
              y={center.sy + 48}
              width={48}
              height={26}
              rx={3}
              fill="var(--sat-body)"
              stroke={
                activeFrame.waypoint.id === 'W1'
                  ? 'var(--accent)'
                  : 'var(--sat-stroke)'
              }
              strokeWidth={activeFrame.waypoint.id === 'W1' ? 2 : 1.5}
            />
            <circle
              cx={center.sx}
              cy={center.sy + 61}
              r={7}
              fill="none"
              stroke="var(--sat-stroke)"
              strokeWidth="1.5"
            />
            <text
              x={center.sx + 34}
              y={center.sy + 65}
              textAnchor="start"
              fill="var(--text-secondary)"
              fontSize="11"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              DOCK
            </text>
          </g>

          {/* Defect Marker on RAD_1 (7.0mm Dent) */}
          {radFinding && (
            <g
              data-testid="defect-marker-RAD_1"
              onClick={() => {
                const idx = findDetectionFrameIndex(frames, radFinding.id);
                if (idx >= 0) onSelectFrame(idx);
              }}
              className="cursor-pointer"
              opacity={detectedIds.has(radFinding.id) ? 1 : 0.78}
            >
              <circle
                cx={center.sx - 24}
                cy={86}
                r={10}
                fill="rgba(245, 158, 11, 0.24)"
                stroke="var(--warn)"
                strokeWidth="2"
              />
              <text
                x={center.sx - 24}
                y={90}
                textAnchor="middle"
                fill="var(--warn)"
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="700"
              >
                !
              </text>
            </g>
          )}

          {/* Defect Marker on PANEL_STBD_B (Hotspot) */}
          {stbdFinding && (
            <g
              data-testid="defect-marker-PANEL_STBD_B"
              onClick={() => {
                const idx = findDetectionFrameIndex(frames, stbdFinding.id);
                if (idx >= 0) onSelectFrame(idx);
              }}
              className="cursor-pointer"
              opacity={detectedIds.has(stbdFinding.id) ? 1 : 0.78}
            >
              <circle
                cx={468}
                cy={center.sy - 24}
                r={11}
                fill="rgba(242, 84, 24, 0.24)"
                stroke="var(--alert)"
                strokeWidth="2"
              />
              <text
                x={468}
                y={center.sy - 20}
                textAnchor="middle"
                fill="var(--alert)"
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="700"
              >
                ▲
              </text>
            </g>
          )}

          {/* Planned Mission Path */}
          <polyline
            points={fullPathPoints}
            fill="none"
            stroke="var(--text-muted)"
            strokeWidth="1.75"
            strokeDasharray="6 5"
            opacity="0.7"
          />

          {/* Traveled Mission Path */}
          {activeFrameIndex > 0 && (
            <polyline
              points={completedPathPoints}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Waypoint Nodes W1-W6 */}
          {uniqueWaypoints.map((wp) => {
            const { sx, sy } = mapWorldToSvg(wp.x, wp.y);
            const isCurrent = activeFrame.waypoint.id === wp.id;
            const isVisited =
              frames.findIndex((f) => f.waypoint.id === wp.id) <=
              activeFrameIndex;

            // Place label cleanly outside the path loop
            const labelOffsetX = wp.x < 0 ? -16 : wp.x > 0 ? 16 : 0;
            const labelOffsetY = wp.y > 1.5 ? -16 : wp.y < -1.5 ? 20 : 4;
            const anchor =
              wp.x < 0 ? 'end' : wp.x > 0 ? 'start' : 'middle';

            return (
              <g
                key={wp.id}
                onClick={() => onSelectFrame(wp.frameIndex)}
                className="cursor-pointer"
              >
                <circle
                  cx={sx}
                  cy={sy}
                  r={isCurrent ? 7 : 5}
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
                  strokeWidth="2"
                />
                <text
                  x={sx + labelOffsetX}
                  y={sy + labelOffsetY}
                  textAnchor={anchor}
                  fill={
                    isCurrent ? 'var(--accent-ink)' : 'var(--text-secondary)'
                  }
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight={isCurrent ? '700' : '500'}
                >
                  {wp.id}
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
            {/* Sensor FOV wedge */}
            <polygon
              points="0,0 32,-12 32,12"
              fill="var(--accent)"
              opacity="0.18"
            />
            {/* Robot chassis */}
            <rect
              x={-11}
              y={-11}
              width={22}
              height={22}
              rx={5}
              fill="var(--accent)"
              stroke="var(--bg)"
              strokeWidth="2"
            />
            {/* Nose / heading indicator */}
            <polygon points="8,-5 16,0 8,5" fill="var(--bg)" />
            <circle cx={0} cy={0} r={3.5} fill="var(--bg)" />
          </g>
        </svg>

        {/* Accessible Waypoint Quick-Jump & Map Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {uniqueWaypoints.map((wp) => {
              const isCurrent = activeFrame.waypoint.id === wp.id;
              return (
                <button
                  key={`jump-${wp.id}`}
                  type="button"
                  onClick={() => onSelectFrame(wp.frameIndex)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`rounded border px-2 py-1 font-mono-tabular transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                    isCurrent
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold'
                      : 'border-[var(--border)] bg-[var(--panel-alt)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {wp.id} {wp.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[var(--text-secondary)] font-mono-tabular">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--accent)]"
              />
              Inspector Robot
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="text-[var(--alert)] font-bold">
                ▲
              </span>
              Hotspot Defect
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="text-[var(--warn)] font-bold">
                !
              </span>
              Dent Defect
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
