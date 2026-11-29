'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Fan,
  FlaskConical,
  Home,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { simulateRoomIaq } from '@shared/smogEngine';
import type { IaqHack, RoomIaqInput } from '@shared/types';

interface IaqHacksLabProps {
  hacks: IaqHack[];
  outdoorPm25: number;
  initialHasHepa: boolean;
  initialHasDiy: boolean;
}

const TIER_LABELS: Record<IaqHack['tier'], string> = {
  zero_cost: '$0 Zero-Cost Protocol',
  diy_low_cost: 'DIY Low-Cost Build',
  smart_upgrade: 'High-ROI Filtration',
};

export function IaqHacksLab({
  hacks,
  outdoorPm25,
  initialHasHepa,
  initialHasDiy,
}: IaqHacksLabProps) {
  const [tierFilter, setTierFilter] = useState<'all' | IaqHack['tier']>('all');
  const [roomInput, setRoomInput] = useState<RoomIaqInput>({
    outdoorPm25,
    roomAreaSqM: 22,
    ceilingHeightM: 2.9,
    buildingLeakiness: 'average',
    activeSources: {
      gasCookingNoExhaust: true,
      incenseOrCandles: false,
      drySweeping: true,
      keroseneOrWoodHeat: false,
    },
    activeMitigations: {
      sealedDrafts: true,
      hepaPurifier: initialHasHepa,
      corsiRosenthalBox: initialHasDiy,
      kitchenExhaustAndLid: true,
      wetMopping: true,
      middayVentOnly: true,
    },
  });

  useEffect(() => {
    setRoomInput((prev) => ({
      ...prev,
      activeMitigations: {
        ...prev.activeMitigations,
        hepaPurifier: initialHasHepa,
        corsiRosenthalBox: initialHasDiy,
      },
    }));
  }, [initialHasHepa, initialHasDiy]);

  const effectiveInput: RoomIaqInput = useMemo(
    () => ({ ...roomInput, outdoorPm25 }),
    [roomInput, outdoorPm25],
  );

  const simResult = useMemo(
    () => simulateRoomIaq(effectiveInput),
    [effectiveInput],
  );

  const filteredHacks =
    tierFilter === 'all' ? hacks : hacks.filter((h) => h.tier === tierFilter);

  const toggleSource = (key: keyof RoomIaqInput['activeSources']) => {
    setRoomInput((prev) => ({
      ...prev,
      activeSources: {
        ...prev.activeSources,
        [key]: !prev.activeSources[key],
      },
    }));
  };

  const toggleMitigation = (key: keyof RoomIaqInput['activeMitigations']) => {
    setRoomInput((prev) => ({
      ...prev,
      activeMitigations: {
        ...prev.activeMitigations,
        [key]: !prev.activeMitigations[key],
      },
    }));
  };

  return (
    <div className="space-y-6">
      {/* Mass-Balance Room Physics Simulator */}
      <section
        aria-label="Room IAQ Mass-Balance Physics Simulator"
        className="premium-card relative overflow-hidden rounded-2xl p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-teal-800 uppercase">
              <FlaskConical className="h-4 w-4 text-teal-600" />
              <span>Mass-Balance IAQ Physics Engine</span>
            </div>
            <h3 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
              Simulate Indoor PM2.5 Infiltration &amp; Hacks vs {outdoorPm25} µg/m³ Outside
            </h3>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Unmitigated Indoor
              </div>
              <div className="font-mono-num text-xl font-bold text-rose-700">
                {simResult.baselineIndoorPm25} µg/m³
              </div>
            </div>
            <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-teal-800">
                With Active Hacks
              </div>
              <div className="font-mono-num text-2xl font-black text-teal-700">
                {simResult.mitigatedIndoorPm25} µg/m³
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Controls Matrix */}
          <div className="space-y-5 lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4">
                <div className="flex justify-between text-xs font-bold text-slate-700">
                  <span>Room Floor Area</span>
                  <span className="font-mono-num text-teal-700">
                    {roomInput.roomAreaSqM} m² ({Math.round(roomInput.roomAreaSqM * 10.76)} sq ft)
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={60}
                  value={roomInput.roomAreaSqM}
                  onChange={(e) =>
                    setRoomInput({
                      ...roomInput,
                      roomAreaSqM: Number(e.target.value),
                    })
                  }
                  className="mt-3 w-full accent-teal-600"
                />
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4">
                <span className="block text-xs font-bold text-slate-700">
                  Envelope Air Infiltration
                </span>
                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  {(['tight', 'average', 'drafty'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() =>
                        setRoomInput({ ...roomInput, buildingLeakiness: level })
                      }
                      className={`rounded-lg border px-2 py-1.5 text-xs font-semibold capitalize transition ${
                        roomInput.buildingLeakiness === level
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Internal Sources */}
              <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                <div className="mb-3 text-xs font-bold uppercase tracking-wider text-rose-800">
                  Internal Particle Sources
                </div>
                <div className="space-y-2 text-xs">
                  {(
                    [
                      ['gasCookingNoExhaust', 'Unvented Gas / Frying'],
                      ['incenseOrCandles', 'Incense / Agarbatti / Candles'],
                      ['drySweeping', 'Dry Broom Resuspension'],
                      ['keroseneOrWoodHeat', 'Unvented Space Heater'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center gap-2 text-slate-700 hover:text-slate-900"
                    >
                      <input
                        type="checkbox"
                        checked={roomInput.activeSources[key]}
                        onChange={() => toggleSource(key)}
                        className="h-4 w-4 rounded border-rose-300 text-rose-600 accent-rose-600"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Hacks & Mitigations */}
              <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4">
                <div className="mb-3 text-xs font-bold uppercase tracking-wider text-teal-800">
                  Hacks &amp; Active Cleansing
                </div>
                <div className="space-y-2 text-xs">
                  {(
                    [
                      ['sealedDrafts', 'Wet-Towel Door/Window Seal'],
                      ['kitchenExhaustAndLid', 'Pre-Start Exhaust + Lids'],
                      ['wetMopping', 'Damp Microfiber Mopping'],
                      ['middayVentOnly', 'Ventilate ONLY in Safe Window'],
                      ['corsiRosenthalBox', 'DIY Corsi-Rosenthal Cube'],
                      ['hepaPurifier', 'HEPA Purifier Active'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center gap-2 text-slate-700 hover:text-slate-900"
                    >
                      <input
                        type="checkbox"
                        checked={roomInput.activeMitigations[key]}
                        onChange={() => toggleMitigation(key)}
                        className="h-4 w-4 rounded border-teal-300 text-teal-600 accent-teal-600"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Mass-Balance Output */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Calculated Room Reduction
                </span>
                <span className="rounded-full bg-teal-600 px-3 py-0.5 font-mono-num text-xs font-bold text-white">
                  -{simResult.reductionPct}% PM2.5
                </span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                {simResult.explanation}
              </p>

              <div className="mt-4 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Mass Balance Breakdown
                </div>
                {simResult.breakdown.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <span className="text-slate-700">{item.label}</span>
                    <span
                      className={`font-mono-num font-bold ${
                        item.deltaUg < 0
                          ? 'text-teal-700'
                          : item.type === 'source'
                            ? 'text-rose-700'
                            : 'text-slate-700'
                      }`}
                    >
                      {item.deltaUg > 0 ? `+${item.deltaUg}` : item.deltaUg} µg/m³
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-200 pt-4 text-xs">
              <div>
                <span className="text-slate-500">Effective CADR: </span>
                <strong className="font-mono-num text-slate-800">
                  {simResult.effectiveCadrM3PerHr} m³/h
                </strong>
              </div>
              <div className="text-right">
                <span className="text-slate-500">Status: </span>
                <strong className="text-slate-900">{simResult.statusLabel}</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Practical Playbook Cards */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5 text-teal-600" />
            <h3 className="text-lg font-bold text-slate-900">
              Practical Indoor Air Quality (IAQ) Playbook
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', 'All Protocols'],
                ['zero_cost', '$0 Zero-Cost'],
                ['diy_low_cost', 'DIY Builds'],
                ['smart_upgrade', 'Upgrades'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTierFilter(key)}
                className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                  tierFilter === key
                    ? 'border-teal-600 bg-teal-50 text-teal-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredHacks.map((hack) => (
            <article
              key={hack.id}
              className="premium-card relative flex flex-col justify-between rounded-2xl p-6"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-teal-600">
                      {hack.tier === 'diy_low_cost' ? (
                        <Wrench className="h-4 w-4" />
                      ) : hack.tier === 'smart_upgrade' ? (
                        <Fan className="h-4 w-4" />
                      ) : (
                        <ShieldCheck className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                        {TIER_LABELS[hack.tier]} • {hack.timeToImplement}
                      </span>
                      <h4 className="text-base font-bold text-slate-900">{hack.title}</h4>
                    </div>
                  </div>
                  <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 font-mono-num text-xs font-bold text-teal-800">
                    -{hack.estimatedIndoorDropPct}% indoor PM2.5
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600">
                  {hack.summary}
                </p>

                <ol className="mt-3 space-y-2">
                  {hack.steps.map((step, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs text-slate-700"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                <div className="text-[11px] text-slate-500">
                  <strong className="text-slate-700">Cost: </strong>
                  {hack.costEstimate} • <strong className="text-slate-700">Science: </strong>
                  {hack.scienceNote}
                </div>
                {hack.cautionNote && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>{hack.cautionNote}</span>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
