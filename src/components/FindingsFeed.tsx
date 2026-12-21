import type { Finding, ReplayFrame, SeverityLevel } from '../types/mission';
import {
  formatMissionTimestamp,
  getObservedFindingsUpToFrame,
  getSensorForFinding,
} from '../utils/missionLogic';
import { ArrowUpRight, Radar } from 'lucide-react';

interface FindingsFeedProps {
  findings: readonly Finding[];
  frames: readonly ReplayFrame[];
  activeFrameIndex: number;
  onJumpToFrame: (frameIndex: number) => void;
}

const SEVERITY_STYLE: Record<
  SeverityLevel,
  { color: string; bg: string; glyph: string }
> = {
  CRITICAL: {
    color: 'var(--alert)',
    bg: 'rgba(242, 84, 24, 0.14)',
    glyph: '▲',
  },
  HIGH: {
    color: '#FB923C',
    bg: 'rgba(251, 146, 60, 0.14)',
    glyph: '◆',
  },
  MEDIUM: {
    color: 'var(--warn)',
    bg: 'rgba(245, 158, 11, 0.14)',
    glyph: '!',
  },
  LOW: {
    color: 'var(--accent-ink)',
    bg: 'rgba(56, 189, 248, 0.12)',
    glyph: '●',
  },
};

export function FindingsFeed({
  findings,
  frames,
  activeFrameIndex,
  onJumpToFrame,
}: FindingsFeedProps) {
  const observedItems = getObservedFindingsUpToFrame(frames, activeFrameIndex);
  const baseTs = frames[0]?.ts ?? 0;

  return (
    <section
      aria-label="Live Findings Feed"
      className="flex flex-col rounded-lg border border-[var(--border)] bg-[var(--panel)]"
    >
      <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Live Findings Feed
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Dynamic detection log · {observedItems.length}/{findings.length}{' '}
            discovered at {frames[activeFrameIndex]?.waypoint.id ?? 'W1'}
          </p>
        </div>
      </div>

      <div data-testid="findings-list" className="flex flex-col gap-3 p-4">
        {observedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded border border-dashed border-[var(--border)] bg-[var(--panel-alt)] px-4 py-8 text-center">
            <Radar
              className="h-5 w-5 text-[var(--accent-ink)]"
              aria-hidden="true"
            />
            <p className="text-xs font-medium text-[var(--text-primary)]">
              No defects detected yet
            </p>
            <p className="max-w-xs text-[11px] leading-relaxed text-[var(--text-secondary)]">
              Play or scrub forward along the lawnmower sweep to log defects
              dynamically as the drone passes over damaged coordinates.
            </p>
          </div>
        ) : (
          observedItems.map(
            ({
              finding,
              discoveryFrameIndex,
              discoveryTs,
              discoveryWaypointId,
              isNewOnCurrentFrame,
            }) => {
              const sev = SEVERITY_STYLE[finding.severity];
              const sensorLabel = getSensorForFinding(finding);
              const confLabel =
                finding.yolo_conf > 0
                  ? `${Math.round(finding.yolo_conf * 100)}% YOLO`
                  : 'Depth Δ';
              const elapsedLabel = formatMissionTimestamp(discoveryTs, baseTs);

              return (
                <article
                  key={finding.id}
                  data-testid={`finding-card-${finding.id}`}
                  data-observed="true"
                  className="rounded border bg-[var(--panel-alt)] p-3.5 transition-colors"
                  style={{
                    borderColor: isNewOnCurrentFrame ? sev.color : 'var(--border)',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-bold font-mono-tabular whitespace-nowrap shrink-0"
                        style={{
                          borderColor: sev.color,
                          backgroundColor: sev.bg,
                          color: sev.color,
                        }}
                      >
                        <span aria-hidden="true">{sev.glyph}</span>
                        <span>{finding.severity}</span>
                      </span>

                      <span className="text-sm font-bold font-mono-tabular text-[var(--text-primary)]">
                        {finding.panel_id}
                      </span>

                      {isNewOnCurrentFrame && (
                        <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold font-mono-tabular text-[var(--accent-contrast)]">
                          DETECTED
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 font-mono-tabular">
                      <span className="text-xs text-[var(--text-secondary)]">
                        SCORE{' '}
                        <strong className="text-sm text-[var(--text-primary)]">
                          {finding.severity_score.toFixed(1)}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-primary)]">
                    {finding.note}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-[11px] font-mono-tabular text-[var(--text-secondary)]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>{sensorLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>CONF {confLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        LOGGED {discoveryWaypointId} ({elapsedLabel})
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onJumpToFrame(discoveryFrameIndex)}
                      className="inline-flex items-center gap-1 text-[var(--accent-ink)] hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      <span>Inspect {discoveryWaypointId}</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            },
          )
        )}
      </div>
    </section>
  );
}
