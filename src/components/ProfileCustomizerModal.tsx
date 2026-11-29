'use client';

import { useState } from 'react';
import {
  Check,
  MapPin,
  Search,
  SlidersHorizontal,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { CITY_PRESETS } from '@shared/smogEngine';
import type {
  CommuteMode,
  CookingFuel,
  HomeType,
  HouseholdProfile,
  IndoorCombustionHabit,
  VentilationType,
  Vulnerability,
} from '@shared/types';

interface ProfileCustomizerModalProps {
  onClose: () => void;
  profile: HouseholdProfile;
  onSaveProfile: (nextProfile: HouseholdProfile, nextApiKey?: string) => void;
  apiKey: string;
  onSaveApiKey: (key: string) => void;
  onSelectCustomCity: (cityName: string, nextApiKey?: string) => void;
}

const VULNERABILITY_OPTIONS: Array<{ id: Vulnerability; label: string }> = [
  { id: 'children', label: 'Children (<12 yrs)' },
  { id: 'seniors', label: 'Seniors (65+ yrs)' },
  { id: 'asthma_copd', label: 'Asthma / Respiratory' },
  { id: 'pregnant', label: 'Pregnancy' },
  { id: 'pets', label: 'Indoor Pets' },
];

const HABIT_OPTIONS: Array<{ id: IndoorCombustionHabit; label: string }> = [
  { id: 'incense_candles', label: 'Incense / Agarbatti / Candles' },
  { id: 'dry_sweeping', label: 'Dry Broom Sweeping' },
  { id: 'open_frying', label: 'High-Smoke Frying' },
  { id: 'space_heater_fuel', label: 'Fuel / Wood Space Heater' },
];

export function ProfileCustomizerModal({
  onClose,
  profile,
  onSaveProfile,
  apiKey,
  onSaveApiKey,
  onSelectCustomCity,
}: ProfileCustomizerModalProps) {
  const [draft, setDraft] = useState<HouseholdProfile>(profile);
  const [citySearch, setCitySearch] = useState(profile.customCityName ?? '');
  const [draftApiKey, setDraftApiKey] = useState(apiKey);

  const toggleVulnerability = (v: Vulnerability) => {
    setDraft((prev) => ({
      ...prev,
      vulnerabilities: prev.vulnerabilities.includes(v)
        ? prev.vulnerabilities.filter((item) => item !== v)
        : [...prev.vulnerabilities, v],
    }));
  };

  const toggleHabit = (h: IndoorCombustionHabit) => {
    setDraft((prev) => ({
      ...prev,
      indoorCombustionHabits: prev.indoorCombustionHabits.includes(h)
        ? prev.indoorCombustionHabits.filter((item) => item !== h)
        : [...prev.indoorCombustionHabits, h],
    }));
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCity = citySearch.trim();
    const trimmedKey = draftApiKey.trim();
    const updated: HouseholdProfile = {
      ...draft,
      customCityName: trimmedCity || undefined,
    };
    onSaveApiKey(trimmedKey);
    onSaveProfile(updated, trimmedKey);
    if (trimmedCity) {
      onSelectCustomCity(trimmedCity, trimmedKey);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Household Lifestyle and AI Model Config"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Atmospheric Location, Household &amp; AI Engine
              </h2>
              <p className="text-xs text-slate-500">
                Every routine and mass-balance formula adapts immediately to your selections.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleApply} className="space-y-6 p-6">
          {/* Location Picker */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <label className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <MapPin className="h-4 w-4 text-teal-600" />
              Airshed / Geographic Coordinates
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <span className="mb-1 block text-xs font-semibold text-slate-600">
                  Preset Urban Smog Valleys
                </span>
                <select
                  value={draft.locationId}
                  onChange={(e) => {
                    setCitySearch('');
                    setDraft({
                      ...draft,
                      locationId: e.target.value,
                      customCityName: undefined,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-teal-500 focus:outline-none"
                >
                  {CITY_PRESETS.map((preset) => (
                    <option key={preset.locationId} value={preset.locationId}>
                      {preset.city} ({preset.country})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="mb-1 block text-xs font-semibold text-slate-600">
                  Or Search Live Coordinates (Open-Meteo)
                </span>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={citySearch}
                    onChange={(e) => setCitySearch(e.target.value)}
                    placeholder="e.g. Gurugram, Patna, Milan, Beijing..."
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Household Sensitivity */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Users className="h-4 w-4 text-teal-600" />
                Vulnerability Markers &amp; Household Size
              </label>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span>Family members:</span>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={draft.householdSize}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      householdSize: Math.max(1, Math.min(12, Number(e.target.value) || 1)),
                    })
                  }
                  className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center font-bold text-slate-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {VULNERABILITY_OPTIONS.map((opt) => {
                const active = draft.vulnerabilities.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleVulnerability(opt.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lifestyle Matrix */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Home Architecture
              </label>
              <select
                value={draft.homeType}
                onChange={(e) =>
                  setDraft({ ...draft, homeType: e.target.value as HomeType })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
              >
                <option value="apartment">Multi-Story Apartment / Flat</option>
                <option value="independent_house">Independent Ground / Villa</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Primary Cooking Fuel
              </label>
              <select
                value={draft.cookingFuel}
                onChange={(e) =>
                  setDraft({ ...draft, cookingFuel: e.target.value as CookingFuel })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
              >
                <option value="lpg_gas">LPG / Piped Methane Gas Flame</option>
                <option value="induction_electric">Induction / Magnet Cooking</option>
                <option value="biomass_wood">Solid Wood / Charcoal Fuel</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Ventilation System
              </label>
              <select
                value={draft.ventilationType}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    ventilationType: e.target.value as VentilationType,
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
              >
                <option value="cross_ventilation">Openable Windows (Cross-Ventilation)</option>
                <option value="exhaust_only">Kitchen / Bathroom Exhaust Only</option>
                <option value="sealed_ac">Sealed Windows / Recirc HVAC</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Work Commute Method
              </label>
              <select
                value={draft.commuteMode}
                onChange={(e) =>
                  setDraft({ ...draft, commuteMode: e.target.value as CommuteMode })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
              >
                <option value="solo_car">Solo Petrol/Diesel Car (Cold Starts)</option>
                <option value="two_wheeler">Two-Wheeler / Scooter</option>
                <option value="public_transit">Metro / Bus Transit</option>
                <option value="walk_cycle">Walk / Cycling</option>
                <option value="work_from_home">Work From Home (Remote)</option>
              </select>
            </div>
          </div>

          {/* Habits & Filtration */}
          <div className="space-y-3">
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={draft.hasHepaPurifier}
                  onChange={(e) =>
                    setDraft({ ...draft, hasHepaPurifier: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-600 accent-teal-600"
                />
                Active HEPA Purifier in Primary Room
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={draft.hasBoxFanDiy}
                  onChange={(e) =>
                    setDraft({ ...draft, hasBoxFanDiy: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-600 accent-teal-600"
                />
                DIY MERV-13 Box Fan Filter Built
              </label>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-700">
                Indoor Lifestyle Practices to Screen
              </span>
              <div className="flex flex-wrap gap-2">
                {HABIT_OPTIONS.map((habit) => {
                  const active = draft.indoorCombustionHabits.includes(habit.id);
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => toggleHabit(habit.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'border-amber-400 bg-amber-50 text-amber-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                      {habit.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Groq / Gemini API Configuration */}
          <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-orange-900">
              <Zap className="h-4 w-4 text-orange-600" />
              <span>Groq API Key (Fastest Inference) or Google Gemini</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Paste your <strong>Groq API key</strong> (<code className="rounded bg-orange-100 px-1 py-0.5 font-mono text-[11px] text-orange-800">gsk_...</code>) for blazing-fast <strong>Llama 3.3 70B Versatile</strong> inferences. You can also paste a <strong>Gemini key</strong> (<code className="rounded bg-indigo-100 px-1 py-0.5 font-mono text-[11px] text-indigo-800">AIza...</code>).
              If omitted, PurePulse automatically runs on its built-in zero-key <strong>Hybrid Environmental Engine</strong>.
            </p>
            <input
              type="password"
              value={draftApiKey}
              onChange={(e) => setDraftApiKey(e.target.value)}
              placeholder="gsk_... (stored locally in browser session)"
              className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white transition hover:bg-teal-700"
            >
              Apply &amp; Recompute Atmospheric Guidance
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
