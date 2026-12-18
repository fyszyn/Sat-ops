import { useCallback, useEffect, useRef, useState } from 'react';
import { MISSION_REPLAY } from '../data/missionReplay';
import type { MissionReplayData, ReplayFrame } from '../types/mission';

export type ConnectionMode = 'REPLAY' | 'LIVE';

export interface UseMissionStreamResult {
  mission: MissionReplayData;
  mode: ConnectionMode;
  frameIndex: number;
  activeFrame: ReplayFrame;
  totalFrames: number;
  isPlaying: boolean;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  reset: () => void;
  seekFrame: (index: number) => void;
  stepPrev: () => void;
  stepNext: () => void;
}

const PLAYBACK_INTERVAL_MS = 1250;

export function useMissionStream(): UseMissionStreamResult {
  const [mission, setMission] = useState<MissionReplayData>(MISSION_REPLAY);
  const [mode, setMode] = useState<ConnectionMode>('REPLAY');
  const [frameIndex, setFrameIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const liveFramesRef = useRef<ReplayFrame[]>([]);

  // Attempt live SSE stream only if VITE_BACKEND_URL is explicitly configured;
  // otherwise seamlessly operate in REPLAY MODE with bundled mission_replay.json.
  useEffect(() => {
    const backendUrl = import.meta.env.VITE_BACKEND_URL?.trim();
    if (!backendUrl) {
      setMode('REPLAY');
      return;
    }

    const streamUrl = `${backendUrl.replace(/\/$/, '')}/stream`;
    let eventSource: EventSource | null = null;
    let fallbackTimer: number | null = null;

    try {
      eventSource = new EventSource(streamUrl);

      fallbackTimer = window.setTimeout(() => {
        if (eventSource && eventSource.readyState !== EventSource.OPEN) {
          eventSource.close();
          setMode('REPLAY');
        }
      }, 3000);

      eventSource.onopen = () => {
        if (fallbackTimer !== null) {
          window.clearTimeout(fallbackTimer);
        }
        setMode('LIVE');
      };

      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as ReplayFrame;
          if (!payload || !payload.telemetry || !payload.waypoint) return;
          liveFramesRef.current = [...liveFramesRef.current, payload];
          const nextFrames = liveFramesRef.current;
          setMission((prev) => ({
            ...prev,
            state: payload.state,
            frames: nextFrames,
          }));
          setFrameIndex(nextFrames.length - 1);
          setIsPlaying(false);
        } catch {
          // Ignore malformed SSE packets
        }
      };

      eventSource.onerror = () => {
        eventSource?.close();
        setMode('REPLAY');
      };
    } catch {
      setMode('REPLAY');
    }

    return () => {
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
      }
      eventSource?.close();
    };
  }, []);

  const totalFrames = mission.frames.length;

  useEffect(() => {
    if (!isPlaying || mode === 'LIVE') return;

    const timer = window.setInterval(() => {
      setFrameIndex((prev) => {
        if (prev >= totalFrames - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, PLAYBACK_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [isPlaying, mode, totalFrames]);

  const play = useCallback(() => {
    setFrameIndex((prev) => (prev >= totalFrames - 1 ? 0 : prev));
    setIsPlaying(true);
  }, [totalFrames]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev) {
        setFrameIndex((idx) => (idx >= totalFrames - 1 ? 0 : idx));
      }
      return !prev;
    });
  }, [totalFrames]);

  const reset = useCallback(() => {
    setIsPlaying(false);
    setFrameIndex(0);
  }, []);

  const seekFrame = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(totalFrames - 1, index));
      setIsPlaying(false);
      setFrameIndex(clamped);
    },
    [totalFrames],
  );

  const stepPrev = useCallback(() => {
    setIsPlaying(false);
    setFrameIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const stepNext = useCallback(() => {
    setIsPlaying(false);
    setFrameIndex((prev) => Math.min(totalFrames - 1, prev + 1));
  }, [totalFrames]);

  const safeIndex = Math.max(0, Math.min(totalFrames - 1, frameIndex));
  const activeFrame = mission.frames[safeIndex] ?? MISSION_REPLAY.frames[0];

  return {
    mission,
    mode,
    frameIndex: safeIndex,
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
  };
}
