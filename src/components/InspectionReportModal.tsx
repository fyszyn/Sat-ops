import { useEffect } from 'react';
import type { MissionReplayData, SeverityLevel } from '../types/mission';
import { sortFindingsBySeverity } from '../utils/missionLogic';
import {
  computeCoverageSummary,
  computeHeatHistogram,
  computePanelSeveritySeries,
  computeTimelineSeries,
  getAstronautRecommendations,
} from '../utils/reportLogic';
import { Printer, X, Sparkles } from 'lucide-react';

interface InspectionReportModalProps {
  isOpen: boolean;
  mission: MissionReplayData;
  onClose: () => void;
}

const SEVERITY_COLOR: Record<SeverityLevel | 'NOMINAL', string> = {
  CRITICAL: 'var(--alert)',
  HIGH: 'var(--warn)',
  MEDIUM: 'var(--warn)',
  LOW: 'var(--accent-ink)',
  NOMINAL: 'var(--ok)',
};

export function InspectionReportModal({
  isOpen,
  mission,
  onClose,
}: InspectionReportModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const panelBars = computePanelSeveritySeries(mission.findings);
  const { bins: heatBins, peakTempC } = computeHeatHistogram(
    mission.frames,
    mission.findings,
  );
  const timeline = computeTimelineSeries(mission.frames);
  const coverage = computeCoverageSummary(mission);
  const sortedFindings = sortFindingsBySeverity(mission.findings);
  const recommendations = getAstronautRecommendations(mission.findings);

  const maxHeatCount = Math.max(1, ...heatBins.map((b) => b.count));

  // Battery & IMU timeline SVG coordinate mapping (360 x 140 chart area)
  const batMin = 94.0;
  const batMax = 100.0;
  const yawMax = 360.0;
  const chartW = 360;
  const chartH = 120;
  const padX = 34;
  const padY = 14;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padY * 2;

  const batPoints = timeline
    .map((pt, idx) => {
      const x =
        padX + (timeline.length > 1 ? (idx / (timeline.length - 1)) * plotW : 0);
      const y =
        padY +
        (1 - Math.min(1, Math.max(0, (pt.batteryPct - batMin) / (batMax - batMin)))) *
          plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const yawPoints = timeline
    .map((pt, idx) => {
      const x =
        padX + (timeline.length > 1 ? (idx / (timeline.length - 1)) * plotW : 0);
      const y =
        padY + (1 - Math.min(1, Math.max(0, pt.yawDeg / yawMax))) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - coverage.coveragePct / 100);

  return (
    <div className="print-report-shell fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Admin Inspection Report"
        className="print-report-card relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--panel)] text-[var(--text-primary)] shadow-2xl"
      >
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--panel-alt)] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
              Space Inspector — Post-Mission Inspection Report
            </h2>
            <p className="text-xs font-mono-tabular text-[var(--text-secondary)]">
              MISSION STATE: {mission.state} · WAYPOINTS: {coverage.waypointsCompleted}/
              {coverage.waypointsTotal} · FINDINGS: {sortedFindings.length} · END BATT:{' '}
              {mission.battery_end.toFixed(1)}%
            </p>
          </div>

          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-md bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-contrast)] hover:opacity-90 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print / Save as PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Report"
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border)] bg-[var(--panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Report Body */}
        <div className="flex flex-col gap-5 overflow-y-auto p-5">
          {/* 4 Telemetry Graphs Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Graph 1: Severity by Panel */}
            <section
              aria-label="Severity by Panel Chart"
              className="print-avoid-break rounded-lg border border-[var(--border)] bg-[var(--panel-alt)] p-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  01. Severity by Panel
                </h3>
                <span className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
                  0–100 Scale
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {panelBars.map((bar) => (
                  <div key={bar.panelId}>
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {bar.panelId}
                      </span>
                      <span className="text-[var(--text-secondary)]">
                        {bar.score.toFixed(1)}{' '}
                        <span
                          className="ml-1 font-bold"
                          style={{ color: SEVERITY_COLOR[bar.severity] }}
                        >
                          {bar.severity}
                        </span>
                      </span>
                    </div>
                    <div className="mt-1 h-3 w-full overflow-hidden rounded-sm bg-[var(--border)]">
                      <div
                        className="h-full rounded-sm transition-all"
                        style={{
                          width: `${Math.max(bar.score > 0 ? 4 : 0, Math.min(100, bar.score))}%`,
                          backgroundColor: SEVERITY_COLOR[bar.severity],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Graph 2: Heat Histogram (°C) */}
            <section
              aria-label="Heat Histogram Chart"
              className="print-avoid-break rounded-lg border border-[var(--border)] bg-[var(--panel-alt)] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  02. Heat Histogram (°C)
                </h3>
                <span className="text-[11px] font-mono-tabular font-semibold text-[var(--alert)]">
                  Peak {peakTempC.toFixed(1)}°C (&gt;65°C limit)
                </span>
              </div>

              <svg
                viewBox="0 0 360 152"
                className="mt-3 h-auto w-full"
                role="img"
                aria-label={`Temperature distribution histogram showing thermal spike peaking at ${peakTempC.toFixed(1)}°C on PANEL_STBD_B`}
              >
                {/* Threshold line at 65°C boundary (between bin 2 & bin 3) */}
                <line
                  x1="216"
                  y1="14"
                  x2="216"
                  y2="120"
                  stroke="var(--alert)"
                  strokeWidth="1.2"
                  strokeDasharray="4 3"
                />
                <text
                  x="220"
                  y="22"
                  fill="var(--alert)"
                  fontSize="9"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="600"
                >
                  65°C LIMIT
                </text>

                {heatBins.map((bin, idx) => {
                  const barW = 46;
                  const gap = 18;
                  const x = 22 + idx * (barW + gap);
                  const maxH = 92;
                  const h = Math.max(6, Math.round((bin.count / maxHeatCount) * maxH));
                  const y = 120 - h;
                  const fill = bin.isOverThreshold
                    ? 'var(--alert)'
                    : 'var(--accent)';

                  return (
                    <g key={bin.rangeLabel}>
                      <rect
                        x={x}
                        y={y}
                        width={barW}
                        height={h}
                        rx={3}
                        fill={fill}
                        opacity={bin.count === 0 ? 0.2 : 0.9}
                      />
                      <text
                        x={x + barW / 2}
                        y={y - 5}
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize="10"
                        fontFamily="IBM Plex Mono, monospace"
                        fontWeight="600"
                      >
                        {bin.count}
                      </text>
                      <text
                        x={x + barW / 2}
                        y="136"
                        textAnchor="middle"
                        fill="var(--text-secondary)"
                        fontSize="9"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {bin.rangeLabel}
                      </text>
                    </g>
                  );
                })}
                <line
                  x1="14"
                  y1="120"
                  x2="346"
                  y2="120"
                  stroke="var(--border)"
                  strokeWidth="1"
                />
              </svg>
            </section>

            {/* Graph 3: Battery & IMU Timeline */}
            <section
              aria-label="Battery and IMU Timeline Chart"
              className="print-avoid-break rounded-lg border border-[var(--border)] bg-[var(--panel-alt)] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  03. Battery &amp; IMU Timeline
                </h3>
                <div className="flex items-center gap-3 text-[11px] font-mono-tabular">
                  <span className="text-[var(--accent-ink)]">● Battery %</span>
                  <span className="text-[var(--warn)]">● IMU Yaw °</span>
                </div>
              </div>

              <svg
                viewBox={`0 0 ${chartW} 148`}
                className="mt-3 h-auto w-full"
                role="img"
                aria-label={`Battery percentage and IMU yaw timeline across ${timeline.length} mission replay frames`}
              >
                {/* Horizontal grid lines */}
                {[0, 0.5, 1].map((t) => {
                  const y = padY + t * plotH;
                  return (
                    <line
                      key={`grid-${t}`}
                      x1={padX}
                      y1={y}
                      x2={chartW - padX}
                      y2={y}
                      stroke="var(--border)"
                      strokeDasharray="3 3"
                    />
                  );
                })}

                {/* Axis labels */}
                <text
                  x={padX - 4}
                  y={padY + 4}
                  textAnchor="end"
                  fill="var(--text-muted)"
                  fontSize="8.5"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  100%
                </text>
                <text
                  x={padX - 4}
                  y={padY + plotH + 3}
                  textAnchor="end"
                  fill="var(--text-muted)"
                  fontSize="8.5"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  94%
                </text>
                <text
                  x={chartW - padX + 4}
                  y={padY + 4}
                  textAnchor="start"
                  fill="var(--warn)"
                  fontSize="8.5"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  360°
                </text>
                <text
                  x={chartW - padX + 4}
                  y={padY + plotH + 3}
                  textAnchor="start"
                  fill="var(--warn)"
                  fontSize="8.5"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  0°
                </text>

                {/* Battery Polyline */}
                <polyline
                  points={batPoints}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />

                {/* IMU Yaw Polyline */}
                <polyline
                  points={yawPoints}
                  fill="none"
                  stroke="var(--warn)"
                  strokeWidth="1.8"
                  strokeDasharray="4 2"
                  strokeLinejoin="round"
                />

                {/* Data Nodes & X-Axis Waypoints */}
                {timeline.map((pt, idx) => {
                  const x =
                    padX +
                    (timeline.length > 1
                      ? (idx / (timeline.length - 1)) * plotW
                      : 0);
                  const batY =
                    padY +
                    (1 -
                      Math.min(
                        1,
                        Math.max(0, (pt.batteryPct - batMin) / (batMax - batMin)),
                      )) *
                      plotH;
                  const yawY =
                    padY +
                    (1 - Math.min(1, Math.max(0, pt.yawDeg / yawMax))) * plotH;

                  const keyTickIndices = new Set([0, 2, 4, 7, 9, 11, 13, timeline.length - 1]);
                  const showLabel = timeline.length <= 10 || keyTickIndices.has(idx);

                  return (
                    <g key={`tl-${idx}`}>
                      <circle cx={x} cy={batY} r="2.6" fill="var(--accent)" />
                      <circle cx={x} cy={yawY} r="2.2" fill="var(--warn)" />
                      {showLabel ? (
                        <text
                          x={x}
                          y={138}
                          textAnchor="middle"
                          fill="var(--text-secondary)"
                          fontSize="8.5"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {pt.waypointId}
                        </text>
                      ) : null}
                    </g>
                  );
                })}
              </svg>
            </section>

            {/* Graph 4: Panel Coverage Summary */}
            <section
              aria-label="Panel Coverage Summary"
              className="print-avoid-break rounded-lg border border-[var(--border)] bg-[var(--panel-alt)] p-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  04. Panel Coverage Summary
                </h3>
                <span className="text-[11px] font-mono-tabular text-[var(--ok)]">
                  COMPLETE
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-5">
                <svg
                  width="96"
                  height="96"
                  viewBox="0 0 96 96"
                  role="img"
                  aria-label={`${coverage.coveragePct}% panel coverage`}
                >
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke="var(--border)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="8"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                    transform="rotate(-90 48 48)"
                  />
                  <text
                    x="48"
                    y="53"
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize="18"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight="700"
                  >
                    {coverage.coveragePct}%
                  </text>
                </svg>

                <div className="min-w-0 flex-1 space-y-2 text-xs">
                  <div className="font-mono-tabular">
                    <span className="text-[var(--text-secondary)]">
                      Waypoints Completed:{' '}
                    </span>
                    <strong className="text-[var(--text-primary)]">
                      {coverage.waypointsCompleted} of {coverage.waypointsTotal}
                    </strong>
                  </div>
                  <div className="font-mono-tabular">
                    <span className="text-[var(--text-secondary)]">
                      Surfaces Scanned:{' '}
                    </span>
                    <strong className="text-[var(--text-primary)]">
                      {coverage.panelsInspected.join(', ')}
                    </strong>
                  </div>
                  <div className="font-mono-tabular text-[var(--text-secondary)]">
                    End State: <strong>{mission.state}</strong> · Final Charge{' '}
                    <strong>{mission.battery_end.toFixed(1)}%</strong>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Prioritized Repair Table */}
          <section
            aria-label="Prioritized Repair Table"
            className="print-avoid-break rounded-lg border border-[var(--border)] bg-[var(--panel-alt)] p-4"
          >
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Prioritized Repair Schedule (from findings[])
            </h3>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] font-mono-tabular text-[11px] uppercase text-[var(--text-muted)]">
                    <th className="py-2 pr-3">Priority</th>
                    <th className="py-2 pr-3">Score</th>
                    <th className="py-2 pr-3">Panel</th>
                    <th className="py-2 pr-3">Finding ID</th>
                    <th className="py-2 pr-3">Conf</th>
                    <th className="py-2">Assessment &amp; Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {sortedFindings.map((f) => (
                    <tr key={f.id}>
                      <td
                        className="py-2.5 pr-3 font-mono-tabular font-bold"
                        style={{ color: SEVERITY_COLOR[f.severity] }}
                      >
                        {f.severity}
                      </td>
                      <td className="py-2.5 pr-3 font-mono-tabular font-semibold">
                        {f.severity_score.toFixed(1)}
                      </td>
                      <td className="py-2.5 pr-3 font-mono-tabular font-semibold">
                        {f.panel_id}
                      </td>
                      <td className="py-2.5 pr-3 font-mono-tabular text-[var(--text-secondary)]">
                        {f.id}
                      </td>
                      <td className="py-2.5 pr-3 font-mono-tabular text-[var(--text-secondary)]">
                        {f.yolo_conf > 0
                          ? `${Math.round(f.yolo_conf * 100)}%`
                          : 'Depth'}
                      </td>
                      <td className="py-2.5 text-[var(--text-primary)]">{f.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* AI Astronaut Summary Box */}
          <section
            aria-label="AI Astronaut Summary"
            className="print-avoid-break rounded-lg border border-[var(--accent)]/40 bg-[var(--panel-alt)] p-4"
          >
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4 text-[var(--accent-ink)]"
                aria-hidden="true"
              />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-ink)]">
                AI Astronaut Summary — Action Priorities
              </h3>
            </div>

            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed">
              {recommendations.map((rec) => (
                <li key={rec.panelId} className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold font-mono-tabular whitespace-nowrap shrink-0"
                    style={{
                      borderColor: SEVERITY_COLOR[rec.priority],
                      color: SEVERITY_COLOR[rec.priority],
                    }}
                  >
                    {rec.priority}
                  </span>
                  <span className="text-[var(--text-primary)]">
                    <strong className="font-mono-tabular">{rec.panelId}:</strong>{' '}
                    {rec.text}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
