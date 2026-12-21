/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import type {
  AdminCommandType,
  AuditEntry,
  CameraMode,
} from './types/mission';
import { useMissionStream } from './hooks/useMissionStream';
import { getSensorForFinding } from './utils/missionLogic';
import { normalizeAuditEntries } from './utils/reportLogic';
import { HeaderBar } from './components/HeaderBar';
import { SensorHealthStrip } from './components/SensorHealthStrip';
import { SpacecraftMap } from './components/SpacecraftMap';
import { PlaybackControls } from './components/PlaybackControls';
import { CameraSwitcher } from './components/CameraSwitcher';
import { TelemetryGauges } from './components/TelemetryGauges';
import { FindingsFeed } from './components/FindingsFeed';
import { AdminDrawer } from './components/AdminDrawer';
import { InspectionReportModal } from './components/InspectionReportModal';

export default function App() {
  const [cameraMode, setCameraMode] = useState<CameraMode>('RGB CAM');

  const {
    mission,
    mode,
    frameIndex,
    activeFrame,
    totalFrames,
    isPlaying,
    play,
    pause,
    togglePlay,
    reset,
    seekFrame,
    stepPrev,
    stepNext,
  } = useMissionStream();

  // Admin Override Drawer & Report state
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmittingCmd, setIsSubmittingCmd] = useState(false);
  const [isEstopActive, setIsEstopActive] = useState(false);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(() =>
    normalizeAuditEntries(mission.audit, 'replay').reverse(),
  );

  // Auto-switch the 3-Camera Preview tab to match the active sensor when a defect is detected
  useEffect(() => {
    if (activeFrame.new_findings.length > 0) {
      const targetSensor = getSensorForFinding(activeFrame.new_findings[0]);
      setCameraMode(targetSensor);
    }
  }, [frameIndex, activeFrame]);

  const appendAudit = useCallback(
    (cmd: AdminCommandType, source: 'live' | 'replay') => {
      setAuditLog((prev) => [
        {
          ts: Date.now() / 1000,
          actor: 'admin',
          cmd,
          source,
        },
        ...prev,
      ]);
    },
    [],
  );

  const handleUnlockAdmin = useCallback(
    async (enteredPasscode: string) => {
      setAuthError(null);
      const trimmed = enteredPasscode.trim();

      if (mode === 'LIVE') {
        const backendUrl = import.meta.env.VITE_BACKEND_URL?.trim();
        if (!backendUrl || !trimmed) {
          setAuthError('Passcode is required in Live Mode.');
          return;
        }
        setIsSubmittingCmd(true);
        try {
          const res = await fetch(
            `${backendUrl.replace(/\/$/, '')}/api/admin/command`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-passcode': trimmed,
              },
              body: JSON.stringify({ cmd: 'VERIFY' }),
            },
          );
          if (!res.ok) {
            setAuthError(
              res.status === 401 || res.status === 403
                ? 'Invalid admin passcode.'
                : `Server verification failed (${res.status}).`,
            );
            return;
          }
          setAdminPasscode(trimmed);
          setIsAdminUnlocked(true);
        } catch {
          setAuthError(
            'Unable to reach mission backend for passcode verification.',
          );
        } finally {
          setIsSubmittingCmd(false);
        }
        return;
      }

      // Replay Mode: verify against VITE_DEMO_PASSCODE if configured, else Replay Sandbox Mode
      const envPasscode = import.meta.env.VITE_DEMO_PASSCODE?.trim();
      if (envPasscode) {
        if (trimmed !== envPasscode) {
          setAuthError('Passcode does not match configured VITE_DEMO_PASSCODE.');
          return;
        }
      }
      setAdminPasscode(trimmed || 'sandbox');
      setIsAdminUnlocked(true);
    },
    [mode],
  );

  const handleLockAdmin = useCallback(() => {
    setIsAdminUnlocked(false);
    setAdminPasscode('');
    setAuthError(null);
  }, []);

  const handleAdminCommand = useCallback(
    async (cmd: AdminCommandType) => {
      setAuthError(null);

      if (mode === 'LIVE') {
        const backendUrl = import.meta.env.VITE_BACKEND_URL?.trim();
        if (!backendUrl) {
          setAuthError('Live backend URL is not configured.');
          return;
        }
        setIsSubmittingCmd(true);
        try {
          const res = await fetch(
            `${backendUrl.replace(/\/$/, '')}/api/admin/command`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-passcode': adminPasscode,
              },
              body: JSON.stringify({ cmd }),
            },
          );
          if (res.status === 401 || res.status === 403) {
            setIsAdminUnlocked(false);
            setAdminPasscode('');
            setAuthError('Session passcode rejected by server.');
            return;
          }
          if (!res.ok) {
            setAuthError(`Command failed (${res.status}).`);
            return;
          }
          if (cmd === 'E_STOP') setIsEstopActive(true);
          if (cmd === 'RESUME') setIsEstopActive(false);
          appendAudit(cmd, 'live');
        } catch {
          setAuthError('Network error sending command to /api/admin/command.');
        } finally {
          setIsSubmittingCmd(false);
        }
        return;
      }

      // Replay Mode local override execution
      switch (cmd) {
        case 'PAUSE':
          pause();
          break;
        case 'RESUME':
          setIsEstopActive(false);
          play();
          break;
        case 'SKIP_WAYPOINT':
          setIsEstopActive(false);
          if (frameIndex < totalFrames - 1) {
            stepNext();
          } else {
            seekFrame(0);
          }
          break;
        case 'RETURN_HOME':
          setIsEstopActive(false);
          seekFrame(totalFrames - 1);
          break;
        case 'E_STOP':
          pause();
          setIsEstopActive(true);
          break;
      }
      appendAudit(cmd, 'replay');
    },
    [
      mode,
      adminPasscode,
      appendAudit,
      pause,
      play,
      frameIndex,
      totalFrames,
      stepNext,
      seekFrame,
    ],
  );

  const handleReset = useCallback(() => {
    setIsEstopActive(false);
    reset();
  }, [reset]);

  return (
    <div
      data-testid="dashboard-root"
      data-mission-state={activeFrame.state}
      className="min-h-screen overflow-x-hidden bg-[var(--bg)] text-[var(--text-primary)]"
    >
      <div className="no-print">
        <HeaderBar
          mode={mode}
          missionState={activeFrame.state}
          isAdminUnlocked={isAdminUnlocked}
          isEstopActive={isEstopActive}
          onOpenAdmin={() => setIsAdminOpen(true)}
        />

        <SensorHealthStrip sensors={activeFrame.telemetry.health.sensors} />

        <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Primary Column: 2D Spacecraft Map + Playback Scrubber + Power & IMU Gauges */}
            <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
              <SpacecraftMap
                frames={mission.frames}
                activeFrameIndex={frameIndex}
                findings={mission.findings}
                onSelectFrame={seekFrame}
              />

              <PlaybackControls
                frames={mission.frames}
                frameIndex={frameIndex}
                isPlaying={isPlaying}
                isLiveMode={mode === 'LIVE'}
                onTogglePlay={togglePlay}
                onReset={handleReset}
                onSeek={seekFrame}
                onPrev={stepPrev}
                onNext={stepNext}
              />

              <TelemetryGauges telemetry={activeFrame.telemetry} />
            </div>

            {/* Right Inspection Column: 3-Camera Switcher + Live Findings Feed */}
            <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
              <CameraSwitcher
                activeMode={cameraMode}
                onChangeMode={setCameraMode}
                panelId={activeFrame.waypoint.panel_id}
                waypointId={activeFrame.waypoint.id}
                rangeDistanceM={activeFrame.telemetry.range.distance_m}
                findings={mission.findings}
              />

              <FindingsFeed
                findings={mission.findings}
                frames={mission.frames}
                activeFrameIndex={frameIndex}
                onJumpToFrame={seekFrame}
              />
            </div>
          </div>
        </main>
      </div>

      <div className="no-print">
        <AdminDrawer
          isOpen={isAdminOpen}
          mode={mode}
          isUnlocked={isAdminUnlocked}
          isEstopActive={isEstopActive}
          auditLog={auditLog}
          authError={authError}
          isSubmitting={isSubmittingCmd}
          onClose={() => setIsAdminOpen(false)}
          onUnlock={handleUnlockAdmin}
          onLock={handleLockAdmin}
          onCommand={handleAdminCommand}
          onOpenReport={() => {
            setIsAdminOpen(false);
            setIsReportOpen(true);
          }}
        />
      </div>

      <InspectionReportModal
        isOpen={isReportOpen}
        mission={mission}
        onClose={() => setIsReportOpen(false)}
      />
    </div>
  );
}
