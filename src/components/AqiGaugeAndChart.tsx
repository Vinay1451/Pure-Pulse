'use client';

import { useState } from 'react';
import {
  Activity,
  Clock,
  Compass,
  Droplets,
  ShieldAlert,
  Thermometer,
  Wind,
} from 'lucide-react';
import type { AirTelemetry } from '@shared/types';
import { getAqiVisualTheme, getInversionBadgeClass } from './AqiBadgeUtils';

interface AqiGaugeAndChartProps {
  telemetry: AirTelemetry;
  loading?: boolean;
}

export function AqiGaugeAndChart({ telemetry, loading }: AqiGaugeAndChartProps) {
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);
  const theme = getAqiVisualTheme(telemetry.category);

  const maxChartPm25 = Math.max(
    60,
    ...telemetry.hourlyForecast.map((h) => h.pm25),
  );
  const activePoint =
    hoveredHour !== null
      ? telemetry.hourlyForecast.find((h) => h.hour === hoveredHour) ?? null
      : null;

  const isInSafeWindow = (hour: number) => {
    const start = telemetry.safeVentilationWindow.startHour;
    const end = telemetry.safeVentilationWindow.endHour;
    if (end > start) return hour >= start && hour < end;
    return hour >= start || hour < end;
  };

  const whoMultiple = Math.max(1, Math.round((telemetry.pm25 / 15) * 10) / 10);

  return (
    <section
      aria-label="Live Atmospheric Telemetry & Dispersion Curve"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Left: Atmospheric Overview Card */}
      <div
        className={`premium-card relative flex flex-col justify-between overflow-hidden rounded-2xl p-6 transition-all duration-200 lg:col-span-5 ${
          loading ? 'opacity-60' : ''
        }`}
      >
        <div className={`absolute inset-x-0 top-0 h-1.5 ${theme.barColor}`} />

        <div>
          {/* Header row */}
          <div className="flex flex-wrap items-start justify-between gap-3 pt-1">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500">
                <Compass className="h-4 w-4 text-teal-600" />
                <span>
                  {telemetry.region}
                  {telemetry.country ? `, ${telemetry.country}` : ''}
                </span>
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                {telemetry.city}
              </h2>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
              <span className="h-2 w-2 rounded-full bg-teal-500 animate-pulse" />
              {telemetry.source === 'open-meteo-live' ? 'Live Telemetry' : 'Seasonal Profile'}
            </span>
          </div>

          {/* Core AQI & Metrics */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-center">
            {/* Hero AQI Badge */}
            <div
              className={`flex flex-col items-center justify-center rounded-xl border p-4 text-center sm:col-span-5 ${theme.badgeBg} ${theme.badgeBorder}`}
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                US EPA AQI
              </span>
              <span
                className={`font-mono-num text-5xl font-extrabold tracking-tight ${theme.badgeText}`}
              >
                {telemetry.aqi}
              </span>
              <span
                className={`mt-1 text-xs font-bold uppercase tracking-wider ${theme.badgeText}`}
              >
                {telemetry.category}
              </span>
            </div>

            {/* Pollutants Matrix */}
            <div className="grid grid-cols-3 gap-2 sm:col-span-7">
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-2 text-center">
                <div className="text-[10px] font-medium text-slate-500">PM2.5</div>
                <div className="font-mono-num text-sm font-bold text-slate-800">
                  {telemetry.pm25}
                </div>
                <div className="text-[9px] text-slate-400">µg/m³</div>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-2 text-center">
                <div className="text-[10px] font-medium text-slate-500">PM10</div>
                <div className="font-mono-num text-sm font-bold text-slate-800">
                  {telemetry.pm10}
                </div>
                <div className="text-[9px] text-slate-400">µg/m³</div>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-2 text-center">
                <div className="text-[10px] font-medium text-slate-500">NO₂</div>
                <div className="font-mono-num text-sm font-bold text-slate-800">
                  {telemetry.no2}
                </div>
                <div className="text-[9px] text-slate-400">µg/m³</div>
              </div>

              <div className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50 p-2 text-xs">
                <Thermometer className="h-3.5 w-3.5 text-sky-600" />
                <span className="font-mono-num font-semibold text-slate-700">
                  {telemetry.temperatureC}°C
                </span>
              </div>
              <div className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50 p-2 text-xs">
                <Wind className="h-3.5 w-3.5 text-teal-600" />
                <span className="font-mono-num font-semibold text-slate-700">
                  {telemetry.windSpeedKmh} km/h
                </span>
              </div>
              <div className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50 p-2 text-xs">
                <Droplets className="h-3.5 w-3.5 text-indigo-600" />
                <span className="font-mono-num font-semibold text-slate-700">
                  {telemetry.humidityPct}%
                </span>
              </div>
            </div>
          </div>

          {/* Inversion Banner */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              <span className="font-medium text-slate-700">Inversion Risk:</span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getInversionBadgeClass(
                  telemetry.inversionRisk,
                )}`}
              >
                {telemetry.inversionRisk}
              </span>
            </div>
            <span className="text-slate-500">
              WHO guideline: <strong className="font-mono-num text-slate-800">{whoMultiple}×</strong> exceedance
            </span>
          </div>
        </div>

        <p className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
          <Activity className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
          <span>{telemetry.localContextNote}</span>
        </p>
      </div>

      {/* Right: Diurnal Smog & Ventilation Window */}
      <div className="premium-card relative flex flex-col justify-between overflow-hidden rounded-2xl p-6 lg:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-teal-700">
              <Clock className="h-4 w-4 text-teal-600" />
              <span>Diurnal Dispersion Dynamics</span>
            </div>
            <h3 className="mt-1 text-lg font-bold tracking-tight text-slate-900">
              Safe Ventilation Window:{' '}
              <span className="text-teal-700">{telemetry.safeVentilationWindow.label}</span>
            </h3>
          </div>

          {activePoint ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-right text-xs">
              <div className="font-bold text-slate-800">
                {activePoint.label} • {activePoint.inversionLevel}
              </div>
              <div className="font-mono-num text-slate-600">
                PM2.5: <strong className="text-slate-900">{activePoint.pm25} µg/m³</strong> (AQI {activePoint.aqi})
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-teal-500" />
                Safest Window
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                Peak Inversion
              </span>
            </div>
          )}
        </div>

        {/* Diurnal Bar Curve */}
        <div className="mt-6">
          <div
            className="flex h-40 items-end gap-1 rounded-xl border border-slate-200/60 bg-slate-50/60 px-3 pt-5 pb-2"
            onMouseLeave={() => setHoveredHour(null)}
          >
            {telemetry.hourlyForecast.map((point) => {
              const heightPct = Math.max(12, Math.round((point.pm25 / maxChartPm25) * 100));
              const safe = isInSafeWindow(point.hour);
              const barColor = safe
                ? 'bg-teal-500 hover:bg-teal-600'
                : point.inversionLevel === 'Trapped'
                  ? 'bg-rose-400 hover:bg-rose-500'
                  : 'bg-amber-400 hover:bg-amber-500';

              return (
                <button
                  key={point.hour}
                  type="button"
                  onMouseEnter={() => setHoveredHour(point.hour)}
                  onFocus={() => setHoveredHour(point.hour)}
                  aria-label={`${point.label}: ${point.pm25} µg/m³ PM2.5, ${point.inversionLevel}`}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
                >
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-t-sm transition-all duration-150 ${barColor} ${
                      hoveredHour === point.hour ? 'ring-2 ring-slate-800' : ''
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex justify-between px-2 text-[11px] font-medium text-slate-500">
            <span>12 AM</span>
            <span className="text-rose-600 font-semibold">06:00 (Inversion Peak)</span>
            <span>12 PM</span>
            <span className="text-teal-700 font-semibold">14:00 (Solar Mixing)</span>
            <span>09 PM</span>
          </div>
        </div>

        {/* Guidance Callout */}
        <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs leading-relaxed text-teal-900">
          <strong className="font-semibold text-teal-950">Atmospheric Timing Rationale: </strong>
          {telemetry.safeVentilationWindow.guidance}
        </div>
      </div>
    </section>
  );
}
