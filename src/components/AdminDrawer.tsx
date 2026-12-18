import { useEffect, useState } from 'react';
import type { AdminCommandType, AuditEntry } from '../types/mission';
import type { ConnectionMode } from '../hooks/useMissionStream';
import { formatAuditTime } from '../utils/reportLogic';
import {
  X,
  Lock,
  Unlock,
  Pause,
  Play,
  SkipForward,
  Home,
  OctagonAlert,
  FileBarChart2,
  ShieldCheck,
} from 'lucide-react';

interface AdminDrawerProps {
  isOpen: boolean;
  mode: ConnectionMode;
  isUnlocked: boolean;
  isEstopActive: boolean;
  auditLog: readonly AuditEntry[];
  authError: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onUnlock: (passcode: string) => Promise<void>;
  onLock: () => void;
  onCommand: (cmd: AdminCommandType) => Promise<void>;
  onOpenReport: () => void;
}

export function AdminDrawer({
  isOpen,
  mode,
  isUnlocked,
  isEstopActive,
  auditLog,
  authError,
  isSubmitting,
  onClose,
  onUnlock,
  onLock,
  onCommand,
  onOpenReport,
}: AdminDrawerProps) {
  const [passcodeInput, setPasscodeInput] = useState('');
  const hasDemoPasscode = Boolean(import.meta.env.VITE_DEMO_PASSCODE?.trim());
  const isReplaySandbox = mode === 'REPLAY' && !hasDemoPasscode;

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUnlock(passcodeInput);
    setPasscodeInput('');
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close Admin Drawer"
        onClick={onClose}
        className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
      />

      {/* Slide-over panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Admin Override Drawer"
        className="relative z-50 flex h-full w-full max-w-md flex-col border-l border-[var(--border)] bg-[var(--panel)] text-[var(--text-primary)] shadow-2xl"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            {isUnlocked ? (
              <Unlock className="h-4 w-4 text-[var(--accent-ink)]" aria-hidden="true" />
            ) : (
              <Lock className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
            )}
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Admin Override Console
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {mode === 'LIVE'
                  ? 'Live Server Command Link (/api/admin/command)'
                  : isReplaySandbox
                    ? 'Replay Sandbox Mode (local override controls)'
                    : 'Replay Mode (env passcode gated)'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Admin Override Drawer"
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border)] bg-[var(--panel-alt)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
          {/* Passcode Gate or Unlocked Controls */}
          {!isUnlocked ? (
            <section
              aria-label="Admin Passcode Verification"
              className="rounded-lg border border-[var(--border)] bg-[var(--panel-alt)] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Passcode Gate
                </h3>
                <span className="rounded border border-[var(--border)] bg-[var(--panel)] px-2 py-0.5 text-[11px] font-mono-tabular text-[var(--accent-ink)]">
                  {mode === 'LIVE'
                    ? 'LIVE AUTH'
                    : isReplaySandbox
                      ? 'REPLAY SANDBOX'
                      : 'DEMO PASSCODE'}
                </span>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {mode === 'LIVE'
                  ? 'Enter the mission server passcode. Commands verify against /api/admin/command via x-passcode.'
                  : isReplaySandbox
                    ? 'Replay Sandbox Mode is active (no live backend or VITE_DEMO_PASSCODE set). Enter an operator passcode or unlock directly to test mission override actions.'
                    : 'Enter the configured VITE_DEMO_PASSCODE to unlock replay override controls.'}
              </p>

              <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="admin-passcode-input"
                    className="block text-xs font-medium text-[var(--text-primary)]"
                  >
                    Admin Passcode
                  </label>
                  <input
                    id="admin-passcode-input"
                    type="password"
                    autoComplete="off"
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder={
                      isReplaySandbox
                        ? 'Enter operator passcode (sandbox)'
                        : 'Enter admin passcode'
                    }
                    className="mt-1.5 w-full rounded border border-[var(--border)] bg-[var(--panel)] px-3 py-2 text-sm font-mono-tabular text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                {authError && (
                  <p
                    role="alert"
                    className="rounded border border-[var(--alert)] bg-[var(--alert)]/10 px-3 py-2 text-xs text-[var(--alert)]"
                  >
                    {authError}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    disabled={isSubmitting || (!isReplaySandbox && !passcodeInput.trim())}
                    className="inline-flex items-center gap-2 rounded-md bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] transition-opacity hover:opacity-90 disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  >
                    <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {isSubmitting
                        ? 'Verifying...'
                        : isReplaySandbox && !passcodeInput.trim()
                          ? 'Unlock Replay Sandbox'
                          : 'Unlock Override Controls'}
                    </span>
                  </button>
                </div>
              </form>
            </section>
          ) : (
            <section
              aria-label="Mission Override Commands"
              className="rounded-lg border border-[var(--border)] bg-[var(--panel-alt)] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ok)]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {mode === 'LIVE'
                      ? 'Live Override Active'
                      : isReplaySandbox
                        ? 'Replay Sandbox Unlocked'
                        : 'Replay Override Unlocked'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onLock}
                  className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
                >
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  <span>Lock</span>
                </button>
              </div>

              {isEstopActive && (
                <div
                  role="status"
                  className="mt-3 rounded border border-[var(--alert)] bg-[var(--alert)]/15 px-3 py-2 text-xs font-semibold text-[var(--alert)]"
                >
                  E-STOP ACTIVE — Robot actuators held. Click Resume or Reset to clear.
                </div>
              )}

              {authError && (
                <p
                  role="alert"
                  className="mt-3 rounded border border-[var(--alert)] bg-[var(--alert)]/10 px-3 py-2 text-xs text-[var(--alert)]"
                >
                  {authError}
                </p>
              )}

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void onCommand('PAUSE')}
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-[var(--border)] bg-[var(--panel)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-45 whitespace-nowrap"
                >
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void onCommand('RESUME')}
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-[var(--border)] bg-[var(--panel)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-45 whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Resume</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void onCommand('SKIP_WAYPOINT')}
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-[var(--border)] bg-[var(--panel)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-45 whitespace-nowrap"
                >
                  <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Skip Waypoint</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void onCommand('RETURN_HOME')}
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-[var(--border)] bg-[var(--panel)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-45 whitespace-nowrap"
                >
                  <Home className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Return Home</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void onCommand('E_STOP')}
                  className="col-span-2 inline-flex items-center justify-center gap-2 rounded-md border border-[var(--alert)] bg-[var(--alert)] px-3 py-2.5 text-xs font-bold tracking-wider text-white hover:opacity-90 disabled:opacity-45 whitespace-nowrap"
                >
                  <OctagonAlert className="h-4 w-4" aria-hidden="true" />
                  <span>E-STOP</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenReport}
                  className="col-span-2 inline-flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-3 py-2.5 text-xs font-bold text-[var(--accent-contrast)] hover:opacity-90 whitespace-nowrap"
                >
                  <FileBarChart2 className="h-4 w-4" aria-hidden="true" />
                  <span>Open Report</span>
                </button>
              </div>
            </section>
          )}

          {/* Live Admin Audit Log */}
          <section aria-label="Admin Audit Log" className="flex flex-1 flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Admin Audit Log
              </h3>
              <span className="text-xs font-mono-tabular text-[var(--text-muted)]">
                {auditLog.length} entries
              </span>
            </div>

            <ul
              data-testid="admin-audit-log"
              className="mt-3 flex flex-col gap-2"
            >
              {auditLog.map((entry, idx) => {
                const badge = entry.source === 'live' ? '(live)' : '(replay)';
                const isEstop = entry.cmd === 'E_STOP';
                return (
                  <li
                    key={`${entry.ts}-${entry.cmd}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded border border-[var(--border)] bg-[var(--panel-alt)] px-3 py-2.5 text-xs font-mono-tabular"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold ${
                            isEstop
                              ? 'text-[var(--alert)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {entry.cmd}
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          by {entry.actor}
                        </span>
                      </div>
                      <span className="mt-0.5 block text-[11px] text-[var(--text-muted)]">
                        {formatAuditTime(entry.ts)}
                      </span>
                    </div>

                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        entry.source === 'live'
                          ? 'border-[var(--ok)]/50 bg-[var(--ok)]/10 text-[var(--ok)]'
                          : 'border-[var(--border)] bg-[var(--panel)] text-[var(--accent-ink)]'
                      }`}
                    >
                      {badge}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </aside>
    </div>
  );
}
