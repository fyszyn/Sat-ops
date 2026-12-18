import type { Telemetry } from '../types/mission';

interface TelemetryGaugesProps {
  telemetry: Telemetry;
}

export function TelemetryGauges({ telemetry }: TelemetryGaugesProps) {
  const { battery, imu, range, rad, comms } = telemetry;

  const rangeSpan = Math.max(0.01, range.max_m - range.min_m);
  const rangePct = Math.min(
    100,
    Math.max(0, ((range.distance_m - range.min_m) / rangeSpan) * 100),
  );

  // RSSI typically spans -90 dBm (weak) to -30 dBm (strong)
  const rssiPct = Math.min(
    100,
    Math.max(0, ((comms.rssi_dbm + 95) / 60) * 100),
  );

  return (
    <section
      aria-label="Power and IMU Telemetry Gauges"
      className="flex flex-col rounded-lg border border-[var(--border)] bg-[var(--panel)]"
    >
      <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Power &amp; IMU Telemetry
        </h2>
        <span className="text-xs font-mono-tabular text-[var(--text-secondary)]">
          12V BUS · 6-DOF
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
        {/* Battery Gauge */}
        <div className="rounded border border-[var(--border)] bg-[var(--panel-alt)] p-3.5">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Battery Pack
            </span>
            <span
              data-testid="battery-pct"
              className="text-2xl font-bold font-mono-tabular text-[var(--text-primary)]"
            >
              {battery.pct.toFixed(1)}
              <span className="ml-1 text-xs font-normal text-[var(--text-secondary)]">
                %
              </span>
            </span>
          </div>

          <div
            className="mt-2.5 h-2.5 w-full overflow-hidden rounded-sm bg-[var(--border)]"
            role="progressbar"
            aria-label="Battery percentage"
            aria-valuenow={battery.pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.max(0, battery.pct))}%`,
                backgroundColor:
                  battery.pct < 25 ? 'var(--alert)' : 'var(--accent)',
              }}
            />
          </div>

          <dl className="mt-3 grid grid-cols-3 gap-2 text-xs font-mono-tabular">
            <div>
              <dt className="text-[10px] uppercase text-[var(--text-muted)]">
                Volt
              </dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                {battery.voltage.toFixed(2)} V
              </dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase text-[var(--text-muted)]">
                Curr
              </dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                {battery.current_a.toFixed(2)} A
              </dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase text-[var(--text-muted)]">
                Temp
              </dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                {battery.temp_c.toFixed(1)} °C
              </dd>
            </div>
          </dl>
        </div>

        {/* IMU Attitude & Kinematics */}
        <div className="rounded border border-[var(--border)] bg-[var(--panel-alt)] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              IMU Attitude
            </span>
            <span
              data-testid="imu-yaw"
              className="text-2xl font-bold font-mono-tabular text-[var(--accent-ink)]"
            >
              {imu.yaw.toFixed(1)}
              <span className="ml-0.5 text-xs font-normal text-[var(--text-secondary)]">
                ° YAW
              </span>
            </span>
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs font-mono-tabular text-[var(--text-secondary)]">
            <span>
              ROLL{' '}
              <strong className="text-[var(--text-primary)]">
                {imu.roll >= 0 ? '+' : ''}
                {imu.roll.toFixed(2)}°
              </strong>
            </span>
            <span>
              PITCH{' '}
              <strong className="text-[var(--text-primary)]">
                {imu.pitch >= 0 ? '+' : ''}
                {imu.pitch.toFixed(2)}°
              </strong>
            </span>
          </div>

          <dl className="mt-3 space-y-1.5 border-t border-[var(--border)] pt-2.5 text-xs font-mono-tabular">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[10px] uppercase text-[var(--text-muted)]">
                Gyro (rad/s)
              </dt>
              <dd className="text-[var(--text-primary)]">
                [{imu.gyro.map((v) => v.toFixed(2)).join(', ')}]
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[10px] uppercase text-[var(--text-muted)]">
                Accel (m/s²)
              </dt>
              <dd className="text-[var(--text-primary)]">
                [{imu.accel.map((v) => v.toFixed(2)).join(', ')}]
              </dd>
            </div>
          </dl>
        </div>

        {/* Range Finder */}
        <div className="rounded border border-[var(--border)] bg-[var(--panel-alt)] p-3.5">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Range Laser
            </span>
            <span className="text-xl font-bold font-mono-tabular text-[var(--text-primary)]">
              {range.distance_m.toFixed(2)}
              <span className="ml-1 text-xs font-normal text-[var(--text-secondary)]">
                m
              </span>
            </span>
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-sm bg-[var(--border)]">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${rangePct}%`,
                backgroundColor: 'var(--accent)',
              }}
            />
          </div>

          <div className="mt-2 flex justify-between text-[11px] font-mono-tabular text-[var(--text-muted)]">
            <span>MIN {range.min_m.toFixed(1)}m</span>
            <span>MAX {range.max_m.toFixed(1)}m</span>
          </div>
        </div>

        {/* Radiation & Comms RSSI */}
        <div className="rounded border border-[var(--border)] bg-[var(--panel-alt)] p-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Radiation
              </span>
              <span className="mt-1 block text-lg font-bold font-mono-tabular text-[var(--text-primary)]">
                {rad.uSv_per_hr.toFixed(3)}
              </span>
              <span className="text-[11px] font-mono-tabular text-[var(--text-secondary)]">
                µSv/hr ·{' '}
                <strong
                  style={{
                    color:
                      rad.alert_level === 'NORMAL'
                        ? 'var(--ok)'
                        : 'var(--alert)',
                  }}
                >
                  {rad.alert_level}
                </strong>
              </span>
            </div>

            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Comms RSSI
              </span>
              <span className="mt-1 block text-lg font-bold font-mono-tabular text-[var(--text-primary)]">
                {comms.rssi_dbm}
                <span className="ml-1 text-xs font-normal text-[var(--text-secondary)]">
                  dBm
                </span>
              </span>
              <div className="mt-1 flex items-center gap-2 text-[11px] font-mono-tabular text-[var(--text-secondary)]">
                <span>LOSS {comms.packet_loss_pct.toFixed(1)}%</span>
                <span
                  style={{
                    color: comms.link_ok ? 'var(--ok)' : 'var(--err)',
                  }}
                >
                  {comms.link_ok ? '● LINK' : '✖ LOST'}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-sm bg-[var(--border)]">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${rssiPct}%`,
                    backgroundColor: comms.link_ok ? 'var(--ok)' : 'var(--err)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
