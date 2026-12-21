import type { ReplayFrame } from '../types/mission';
import { formatMissionTimestamp } from '../utils/missionLogic';
import {
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface PlaybackControlsProps {
  frames: readonly ReplayFrame[];
  frameIndex: number;
  isPlaying: boolean;
  isLiveMode: boolean;
  onTogglePlay: () => void;
  onReset: () => void;
  onSeek: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
}

export function PlaybackControls({
  frames,
  frameIndex,
  isPlaying,
  isLiveMode,
  onTogglePlay,
  onReset,
  onSeek,
  onPrev,
  onNext,
}: PlaybackControlsProps) {
  const activeFrame = frames[frameIndex] ?? frames[0];
  const baseTs = frames[0]?.ts ?? 0;
  const maxIndex = Math.max(0, frames.length - 1);

  return (
    <section
      aria-label="Replay Playback Controls"
      className="rounded-lg border border-[var(--border)] bg-[var(--panel)] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Transport buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={isLiveMode}
            className="inline-flex items-center gap-2 rounded-md bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] transition-opacity hover:opacity-90 disabled:opacity-40 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Play</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReset}
            disabled={isLiveMode}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--panel-alt)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] disabled:opacity-40 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onPrev}
              disabled={isLiveMode || frameIndex <= 0}
              aria-label="Previous frame"
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border)] bg-[var(--panel-alt)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={isLiveMode || frameIndex >= maxIndex}
              aria-label="Next frame"
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border)] bg-[var(--panel-alt)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Frame readout */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular text-[var(--text-secondary)]">
          <span data-testid="frame-counter">
            FRAME{' '}
            <strong className="text-[var(--text-primary)]">
              {frameIndex + 1}/{frames.length}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            WP{' '}
            <strong className="text-[var(--accent-ink)]">
              {activeFrame.waypoint.id} ({activeFrame.waypoint.name})
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>{formatMissionTimestamp(activeFrame.ts, baseTs)}</span>
        </div>
      </div>

      {/* Frame Scrubber Slider */}
      <div className="mt-4">
        <label htmlFor="mission-frame-scrubber" className="sr-only">
          Replay frame scrubber
        </label>
        <input
          id="mission-frame-scrubber"
          type="range"
          min={0}
          max={maxIndex}
          step={1}
          value={frameIndex}
          disabled={isLiveMode}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="telemetry-scrubber w-full"
        />
        <div className="mt-1.5 flex items-center justify-between gap-1 overflow-x-auto pb-0.5 text-[10px] font-mono-tabular text-[var(--text-muted)]">
          {frames.map((f, idx) => (
            <button
              key={`tick-${f.waypoint.id}-${idx}`}
              type="button"
              onClick={() => onSeek(idx)}
              className={`shrink-0 px-0.5 transition-colors hover:text-[var(--text-primary)] ${
                idx === frameIndex
                  ? 'font-bold text-[var(--accent-ink)]'
                  : f.new_findings.length > 0 && idx <= frameIndex
                    ? 'font-semibold text-[var(--alert)]'
                    : ''
              }`}
            >
              {f.waypoint.id}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
