import type { SensorName, SensorStatus } from '../types/mission';
import { SENSOR_DEFINITIONS } from '../utils/missionLogic';

interface SensorHealthStripProps {
  sensors: Record<SensorName, SensorStatus>;
}

const STATUS_CONFIG: Record<
  SensorStatus,
  { symbol: string; text: string; colorVar: string; bgTint: string }
> = {
  online: {
    symbol: '●',
    text: 'ONLINE',
    colorVar: 'var(--ok)',
    bgTint: 'rgba(34, 197, 94, 0.10)',
  },
  degraded: {
    symbol: '▲',
    text: 'DEGRADED',
    colorVar: 'var(--warn)',
    bgTint: 'rgba(245, 158, 11, 0.12)',
  },
  offline: {
    symbol: '✖',
    text: 'OFFLINE',
    colorVar: 'var(--err)',
    bgTint: 'rgba(239, 68, 68, 0.12)',
  },
};

export function SensorHealthStrip({ sensors }: SensorHealthStripProps) {
  const onlineCount = SENSOR_DEFINITIONS.filter(
    (s) => sensors[s.key] === 'online',
  ).length;

  return (
    <section
      aria-label="Sensor Health"
      className="border-b border-[var(--border)] bg-[var(--panel-alt)]"
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] whitespace-nowrap">
            Sensor Bus
          </h2>
          <span className="text-xs font-mono-tabular text-[var(--text-muted)] whitespace-nowrap">
            {onlineCount}/{SENSOR_DEFINITIONS.length} nominal
          </span>
        </div>

        <ul
          className="flex flex-wrap items-center gap-2"
          data-testid="sensor-health-list"
        >
          {SENSOR_DEFINITIONS.map(({ key, label }) => {
            const status: SensorStatus = sensors[key] ?? 'offline';
            const cfg = STATUS_CONFIG[status];
            return (
              <li
                key={key}
                data-sensor={key}
                data-status={status}
                className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-mono-tabular whitespace-nowrap shrink-0"
                style={{
                  borderColor: cfg.colorVar,
                  backgroundColor: cfg.bgTint,
                  color: 'var(--text-primary)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="text-[10px] leading-none"
                  style={{ color: cfg.colorVar }}
                >
                  {cfg.symbol}
                </span>
                <span className="font-semibold">{label}</span>
                <span
                  className="text-[10px] font-medium"
                  style={{ color: cfg.colorVar }}
                >
                  {cfg.text}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
