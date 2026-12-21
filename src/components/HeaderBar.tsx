import type { MissionState, SensorName, SensorStatus } from '../types/mission';
import type { ConnectionMode } from '../hooks/useMissionStream';
import { Radio, Orbit, Lock, Unlock } from 'lucide-react';

interface HeaderBarProps {
  mode: ConnectionMode;
  missionState: MissionState;
  isAdminUnlocked: boolean;
  isEstopActive: boolean;
  onOpenAdmin: () => void;
}

const STATE_STYLES: Record<
  MissionState,
  { label: string; toneClass: string }
> = {
  IDLE: {
    label: 'IDLE',
    toneClass:
      'border-[var(--border)] bg-[var(--panel-alt)] text-[var(--text-secondary)]',
  },
  UNDOCK: {
    label: 'UNDOCK',
    toneClass:
      'border-[var(--accent)]/50 bg-[var(--accent)]/15 text-[var(--accent-ink)]',
  },
  INSPECT: {
    label: 'INSPECT',
    toneClass:
      'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]',
  },
  RETURN: {
    label: 'RETURN',
    toneClass:
      'border-[var(--warn)]/60 bg-[var(--warn)]/15 text-[var(--warn)]',
  },
  DOCKED: {
    label: 'DOCKED',
    toneClass: 'border-[var(--ok)]/60 bg-[var(--ok)]/15 text-[var(--ok)]',
  },
};

export function HeaderBar({
  mode,
  missionState,
  isAdminUnlocked,
  isEstopActive,
  onOpenAdmin,
}: HeaderBarProps) {
  const stateInfo = STATE_STYLES[missionState] ?? STATE_STYLES.IDLE;

  return (
    <header className="border-b border-[var(--border)] bg-[var(--panel)]">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Title & Operational Badges */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel-alt)] text-[var(--accent-ink)]"
            >
              <Orbit className="h-4 w-4" />
            </span>
            <h1 className="text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap sm:text-xl">
              Space Inspector Control
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="connection-mode-badge"
              className="inline-flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--panel-alt)] px-2.5 py-1 text-xs font-semibold tracking-wide font-mono-tabular whitespace-nowrap shrink-0 text-[var(--text-secondary)]"
            >
              <Radio
                className="h-3.5 w-3.5 text-[var(--accent-ink)]"
                aria-hidden="true"
              />
              {mode === 'LIVE' ? 'LIVE SSE' : 'REPLAY MODE'}
            </span>

            <span
              data-testid="mission-state-badge"
              className={`inline-flex items-center rounded border px-2.5 py-1 text-xs font-bold tracking-wider font-mono-tabular whitespace-nowrap shrink-0 ${stateInfo.toneClass}`}
            >
              {stateInfo.label}
            </span>

            {isEstopActive && (
              <span
                data-testid="estop-active-badge"
                className="inline-flex items-center rounded border border-[var(--alert)] bg-[var(--alert)] px-2.5 py-1 text-xs font-bold tracking-wider font-mono-tabular text-white whitespace-nowrap shrink-0"
              >
                E-STOP HELD
              </span>
            )}
          </div>
        </div>

        {/* Right Action: Admin Override Button */}
        <div className="flex items-center">
          <button
            type="button"
            onClick={onOpenAdmin}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              isAdminUnlocked
                ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent-ink)]'
                : 'border-[var(--border)] bg-[var(--panel-alt)] text-[var(--text-primary)] hover:border-[var(--accent)]'
            }`}
          >
            {isAdminUnlocked ? (
              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Admin</span>
          </button>
        </div>
      </div>
    </header>
  );
}
export type { SensorName, SensorStatus };
