'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Moon,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Zap,
} from 'lucide-react';
import type { DailyRoutineBlock } from '@shared/types';

interface RoutineTimelineProps {
  routine: DailyRoutineBlock[];
  baselineDoseUg: number;
  personalizedBrief: string;
  mode: 'groq-live' | 'gemini-live' | 'smart-simulation';
  modelUsed: string;
}

const PERIOD_ICON: Record<DailyRoutineBlock['period'], React.ReactNode> = {
  morning: <Sunrise className="h-4 w-4 text-amber-600" />,
  midday: <Sun className="h-4 w-4 text-teal-600" />,
  evening: <Sunset className="h-4 w-4 text-orange-600" />,
  night: <Moon className="h-4 w-4 text-indigo-600" />,
};

function getRiskPillClass(risk: DailyRoutineBlock['riskLevel']): string {
  switch (risk) {
    case 'High Risk':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    case 'Optimal Window':
      return 'border-teal-200 bg-teal-50 text-teal-700';
    case 'Protected':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-700';
  }
}

export function RoutineTimeline({
  routine,
  baselineDoseUg,
  personalizedBrief,
  mode,
  modelUsed,
}: RoutineTimelineProps) {
  const [completedIds, setCompletedIds] = useState<string[]>([
    'routine-morning',
    'routine-midday',
  ]);

  const toggleDone = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const activeSavings = routine
    .filter((block) => completedIds.includes(block.id))
    .reduce(
      (acc, block) => ({
        pm25: acc.pm25 + block.pm25SavedUg,
        co2: acc.co2 + block.emissionSavedGCo2,
      }),
      { pm25: 0, co2: 0 },
    );

  const reductionPct = Math.min(
    75,
    Math.round((activeSavings.pm25 / Math.max(100, baselineDoseUg)) * 100),
  );

  return (
    <div className="space-y-6">
      {/* Executive Brief & Interactive Impact Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Brief Card */}
        <div className="premium-card relative flex flex-col justify-between rounded-2xl p-6 lg:col-span-8">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-teal-800 uppercase">
                <Sparkles className="h-4 w-4 text-teal-600" />
                <span>Personalized Circadian Action Plan</span>
              </div>
              <span
                className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${
                  mode === 'groq-live'
                    ? 'border-orange-200 bg-orange-50 text-orange-800'
                    : mode === 'gemini-live'
                      ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {mode === 'groq-live'
                  ? `⚡ Groq Live (${modelUsed})`
                  : mode === 'gemini-live'
                    ? `✦ Gemini Live (${modelUsed})`
                    : modelUsed}
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-700 sm:text-base">
              {personalizedBrief}
            </p>
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 border-t border-slate-100 pt-3">
            <Zap className="h-3.5 w-3.5 text-teal-600" />
            <span>Select routines below to calculate real-time daily lung particulate savings.</span>
          </div>
        </div>

        {/* Live Inhaled Dose Cut Progress */}
        <div className="premium-card relative flex flex-col justify-between rounded-2xl p-6 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Active Protocol Dose
              </span>
              <span className="font-mono-num text-xs font-bold text-teal-700">
                {completedIds.length}/{routine.length} Active
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-mono-num text-4xl font-extrabold text-teal-700">
                -{activeSavings.pm25}
              </span>
              <span className="text-xs font-medium text-slate-600">
                µg PM2.5 avoided ({reductionPct}% reduction)
              </span>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-teal-500 transition-all duration-300"
                style={{ width: `${Math.max(8, reductionPct)}%` }}
              />
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
            Prevented Tailpipe &amp; Fuel CO₂e today:{' '}
            <strong className="font-mono-num text-slate-800">
              {(activeSavings.co2 / 1000).toFixed(2)} kg
            </strong>
          </div>
        </div>
      </div>

      {/* Routine Cards Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {routine.map((block) => {
          const checked = completedIds.includes(block.id);
          return (
            <article
              key={block.id}
              className={`premium-card relative flex flex-col justify-between rounded-2xl p-6 transition-all duration-200 ${
                checked
                  ? 'border-teal-400 bg-teal-50/20 ring-1 ring-teal-400/40'
                  : 'hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
                      {PERIOD_ICON[block.period]}
                    </div>
                    <div>
                      <div className="font-mono-num text-xs font-semibold text-slate-500">
                        {block.timeWindow}
                      </div>
                      <h4 className="text-base font-bold text-slate-900">
                        {block.title}
                      </h4>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getRiskPillClass(
                      block.riskLevel,
                    )}`}
                  >
                    {block.riskLevel}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-700">
                  {block.recommendedAction}
                </p>

                <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs text-slate-600">
                  <span className="font-semibold text-rose-700">Instead of: </span>
                  {block.insteadOf}
                </div>

                <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span>{block.tailoredReason}</span>
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                <span className="text-xs font-bold text-teal-800">
                  {block.directImpactSummary}
                </span>

                <button
                  type="button"
                  onClick={() => toggleDone(block.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    checked
                      ? 'bg-teal-600 text-white hover:bg-teal-700'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  {checked ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Protocol Active
                    </>
                  ) : (
                    <>
                      <Circle className="h-4 w-4" />
                      Add to Protocol
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
