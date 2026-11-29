'use client';

import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Car,
  Check,
  Flame,
  HeartPulse,
  Info,
  Leaf,
  Sparkles,
} from 'lucide-react';
import type { SustainableSwap } from '@shared/types';

interface SwapsImpactLabProps {
  swaps: SustainableSwap[];
  baselineDoseUg: number;
}

const CATEGORY_TABS: Array<{ id: 'all' | SustainableSwap['category']; label: string }> = [
  { id: 'all', label: 'All Interventions' },
  { id: 'commute', label: 'Mobility & Cold Starts' },
  { id: 'cooking', label: 'Kitchen & Fuel' },
  { id: 'indoor_habits', label: 'Dust & Microfiber' },
  { id: 'community', label: 'Community Scale' },
];

function getCategoryIcon(category: SustainableSwap['category']) {
  switch (category) {
    case 'commute':
      return <Car className="h-4 w-4 text-sky-600" />;
    case 'cooking':
      return <Flame className="h-4 w-4 text-orange-600" />;
    case 'indoor_habits':
      return <Leaf className="h-4 w-4 text-teal-600" />;
    case 'community':
      return <Building2 className="h-4 w-4 text-indigo-600" />;
  }
}

export function SwapsImpactLab({ swaps, baselineDoseUg }: SwapsImpactLabProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | SustainableSwap['category']>('all');
  const [adoptedIds, setAdoptedIds] = useState<string[]>(() =>
    swaps.slice(0, 3).map((s) => s.id),
  );
  const [expandedWhyId, setExpandedWhyId] = useState<string | null>(
    swaps[0]?.id ?? null,
  );

  const toggleAdopt = (id: string) => {
    setAdoptedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const filteredSwaps = useMemo(
    () =>
      selectedCategory === 'all'
        ? swaps
        : swaps.filter((swap) => swap.category === selectedCategory),
    [swaps, selectedCategory],
  );

  const simulatorTotals = useMemo(() => {
    const active = swaps.filter((s) => adoptedIds.includes(s.id));
    const pm25Saved = active.reduce(
      (sum, s) => sum + s.directImpact.personalPm25ReductionUgPerDay,
      0,
    );
    const cigAvoided = active.reduce(
      (sum, s) => sum + s.directImpact.equivalentCigarettesAvoidedPerWeek,
      0,
    );
    const co2KgMonth = active.reduce(
      (sum, s) => sum + s.directImpact.co2eSavedKgPerMonth,
      0,
    );
    const sootMgDay = active.reduce(
      (sum, s) => sum + s.directImpact.primaryPm25PreventedMgPerDay,
      0,
    );
    const newDose = Math.max(
      Math.round(baselineDoseUg * 0.25),
      baselineDoseUg - pm25Saved,
    );
    const pctCut = Math.min(
      78,
      Math.round(((baselineDoseUg - newDose) / Math.max(100, baselineDoseUg)) * 100),
    );

    return {
      activeCount: active.length,
      pm25Saved,
      cigAvoided: Math.round(cigAvoided * 10) / 10,
      co2KgMonth,
      sootMgDay,
      newDose,
      pctCut,
    };
  }, [swaps, adoptedIds, baselineDoseUg]);

  return (
    <div className="space-y-6">
      {/* What-If Live Simulator HUD */}
      <section
        aria-label="Direct Impact Simulation Engine"
        className="premium-card relative overflow-hidden rounded-2xl p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-teal-800 uppercase">
              <HeartPulse className="h-4 w-4 text-teal-600" />
              <span>Direct Atmospheric Impact Model ({simulatorTotals.activeCount} Swaps Active)</span>
            </div>
            <h3 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
              Causal Impact on Personal Biology &amp; Neighborhood Airshed
            </h3>
          </div>
          <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-right">
            <div className="text-[10px] font-bold uppercase tracking-wider text-teal-800">
              Personal Lung Protection
            </div>
            <div className="font-mono-num text-2xl font-black text-teal-700">
              -{simulatorTotals.pctCut}% Inhaled PM2.5
            </div>
          </div>
        </div>

        {/* Visual Dose Before & After Comparison */}
        <div className="mt-5 grid grid-cols-1 gap-5 rounded-xl border border-slate-200/80 bg-slate-50 p-4 md:grid-cols-12 md:items-center">
          <div className="space-y-3 md:col-span-6">
            <div>
              <div className="mb-1 flex justify-between text-xs font-semibold text-slate-700">
                <span>Baseline Inhaled Dose</span>
                <span className="font-mono-num font-bold text-rose-700">
                  {baselineDoseUg} µg/day
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div className="h-full w-full rounded-full bg-rose-500" />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs font-semibold text-slate-700">
                <span>After Active Swaps</span>
                <span className="font-mono-num font-bold text-teal-700">
                  {simulatorTotals.newDose} µg/day (-{simulatorTotals.pm25Saved} µg saved)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all duration-300"
                  style={{
                    width: `${Math.max(
                      18,
                      Math.round((simulatorTotals.newDose / Math.max(100, baselineDoseUg)) * 100),
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 md:col-span-6">
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Eq. Cigarettes
              </div>
              <div className="font-mono-num mt-1 text-lg font-bold text-rose-700">
                -{simulatorTotals.cigAvoided}/wk
              </div>
              <div className="text-[9px] text-slate-400">Berkeley Earth eq.</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Primary Soot
              </div>
              <div className="font-mono-num mt-1 text-lg font-bold text-teal-700">
                -{simulatorTotals.sootMgDay} mg/d
              </div>
              <div className="text-[9px] text-slate-400">Tailpipe/wood PM</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Carbon Avoided
              </div>
              <div className="font-mono-num mt-1 text-lg font-bold text-indigo-700">
                -{simulatorTotals.co2KgMonth} kg/mo
              </div>
              <div className="text-[9px] text-slate-400">Cold-start trips</div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSelectedCategory(tab.id)}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              selectedCategory === tab.id
                ? 'border-teal-600 bg-teal-50 text-teal-800'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Swaps Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {filteredSwaps.map((swap) => {
          const adopted = adoptedIds.includes(swap.id);
          const showWhy = expandedWhyId === swap.id;

          return (
            <article
              key={swap.id}
              className={`premium-card relative flex flex-col justify-between rounded-2xl p-6 transition-all duration-200 ${
                adopted
                  ? 'border-teal-400 bg-teal-50/20 ring-1 ring-teal-400/40'
                  : 'hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
                      {getCategoryIcon(swap.category)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                        <span>{swap.costLevel}</span>
                        <span>•</span>
                        <span>{swap.difficulty}</span>
                        <span>•</span>
                        <span className="text-teal-700">Fit {swap.relevanceScore}%</span>
                      </div>
                      <h4 className="text-base font-bold text-slate-900">{swap.title}</h4>
                    </div>
                  </div>
                </div>

                {/* Habit Transition Flow */}
                <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs sm:grid-cols-11 sm:items-center">
                  <div className="sm:col-span-5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                      Current Polluting Habit
                    </div>
                    <div className="mt-1 text-slate-700">{swap.currentHabit}</div>
                  </div>
                  <div className="hidden justify-center sm:col-span-1 sm:flex">
                    <ArrowRight className="h-4 w-4 text-teal-600" />
                  </div>
                  <div className="sm:col-span-5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                      Sustainable Alternative
                    </div>
                    <div className="mt-1 font-semibold text-slate-900">
                      {swap.sustainableAlternative}
                    </div>
                  </div>
                </div>

                <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-600">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                  <span>{swap.recommendedReason}</span>
                </p>

                {/* Verified Direct Impact Metrics */}
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-teal-800">
                      Personal Health Impact
                    </div>
                    <div className="font-mono-num text-sm font-bold text-teal-900">
                      -{swap.directImpact.personalPm25ReductionUgPerDay} µg/day
                    </div>
                    <div className="text-[11px] text-teal-700">
                      {swap.directImpact.indoorPm25DropPct}% indoor drop
                    </div>
                  </div>
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-800">
                      Community Prevention
                    </div>
                    <div className="font-mono-num text-sm font-bold text-indigo-900">
                      -{swap.directImpact.primaryPm25PreventedMgPerDay} mg soot/day
                    </div>
                    <div className="text-[11px] text-indigo-700">
                      -{swap.directImpact.co2eSavedKgPerMonth} kg CO₂e/month
                    </div>
                  </div>
                </div>

                <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-[11px] text-slate-600">
                  <strong className="text-slate-800">100-Home Neighborhood Multiplier: </strong>
                  {swap.directImpact.neighborhoodScale100Homes}
                </div>

                {showWhy && (
                  <div className="mt-3 rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs leading-relaxed text-teal-950">
                    <strong className="text-teal-900">Atmospheric Science Note: </strong>
                    {swap.directImpact.whyItWorks}
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setExpandedWhyId(showWhy ? null : swap.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  <Info className="h-3.5 w-3.5 text-teal-600" />
                  {showWhy ? 'Hide Science' : 'Atmospheric Science'}
                </button>

                <button
                  type="button"
                  onClick={() => toggleAdopt(swap.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    adopted
                      ? 'bg-teal-600 text-white hover:bg-teal-700'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  {adopted && <Check className="h-4 w-4" />}
                  {adopted ? 'Adopted in Simulation' : 'Simulate Swap'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
