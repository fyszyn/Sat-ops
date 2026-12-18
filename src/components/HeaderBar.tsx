import type { MissionState, ThemePresetId } from '../types/mission';
import type { ConnectionMode } from '../hooks/useMissionStream';
import { THEME_PRESETS } from '../utils/missionLogic';
import { Radio, Orbit, Palette, Lock, Unlock } from 'lucide-react';

interface HeaderBarProps {
  mode: ConnectionMode;
  missionState: MissionState;
  activeTheme: ThemePresetId;
  onSelectTheme: (id: ThemePresetId) => void;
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
    toneClass: 'border-[var(--border)] bg-[var(--panel-alt)] text-[var(--text-secondary)]',
  },
  UNDOCK: {
    label: 'UNDOCK',
    toneClass: 'border-[var(--accent)]/50 bg-[var(--accent)]/15 text-[var(--accent-ink)]',
  },
  INSPECT: {
    label: 'INSPECT',
    toneClass: 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]',
  },
  RETURN: {
    label: 'RETURN',
    toneClass: 'border-[var(--warn)]/60 bg-[var(--warn)]/15 text-[var(--warn)]',
  },
  DOCKED: {
    label: 'DOCKED',
    toneClass: 'border-[var(--ok)]/60 bg-[var(--ok)]/15 text-[var(--ok)]',
  },
};

export function HeaderBar({
  mode,
  missionState,
  activeTheme,
  onSelectTheme,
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
              <Radio className="h-3.5 w-3.5 text-[var(--accent-ink)]" aria-hidden="true" />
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

        {/* Right Utility Cluster: 3-Preset Palette Picker + Admin Override Button */}
        <div className="flex max-w-full flex-wrap items-center gap-2.5">
          <div
            className="flex max-w-full flex-wrap items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--panel-alt)] p-1"
            role="group"
            aria-label="Color palette preset"
          >
            <span className="hidden items-center gap-1.5 px-2 text-xs font-medium text-[var(--text-muted)] lg:inline-flex">
              <Palette className="h-3.5 w-3.5" aria-hidden="true" />
              Theme
            </span>
            {THEME_PRESETS.map((preset) => {
              const isSelected = preset.id === activeTheme;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectTheme(preset.id)}
                  aria-pressed={isSelected}
                  title={preset.label}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:gap-2 sm:px-3 ${
                    isSelected
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--panel)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex h-3 w-3 shrink-0 rounded-full border border-black/20"
                    style={{
                      background: `linear-gradient(135deg, ${preset.bg} 50%, ${preset.accent} 50%)`,
                    }}
                  />
                  <span>{preset.shortLabel}</span>
                </button>
              );
            })}
          </div>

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
