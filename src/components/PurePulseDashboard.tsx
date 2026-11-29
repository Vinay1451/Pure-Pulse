'use client';

import { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  CalendarClock,
  Home,
  Leaf,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import { CITY_PRESETS, DEFAULT_PROFILE } from '@shared/smogEngine';
import type {
  AirTelemetry,
  AssistantPlanResponse,
  HouseholdProfile,
} from '@shared/types';
import { AqiGaugeAndChart } from './AqiGaugeAndChart';
import { GeminiAssistantPanel } from './GeminiAssistantPanel';
import { IaqHacksLab } from './IaqHacksLab';
import { ProfileCustomizerModal } from './ProfileCustomizerModal';
import { RoutineTimeline } from './RoutineTimeline';
import { SwapsImpactLab } from './SwapsImpactLab';

interface PurePulseDashboardProps {
  initialTelemetry: AirTelemetry;
  initialPlan: AssistantPlanResponse;
  envGeminiConfigured: boolean;
}

type ActiveTab = 'routine' | 'swaps' | 'iaq' | 'assistant';

const QUICK_PERSONAS: Array<{
  label: string;
  profile: HouseholdProfile;
}> = [
  {
    label: 'Delhi NCR (Kids + Seniors)',
    profile: DEFAULT_PROFILE,
  },
  {
    label: 'Lahore (Asthma + Gas Flame)',
    profile: {
      locationId: 'lahore-gulberg',
      householdSize: 5,
      vulnerabilities: ['asthma_copd', 'seniors'],
      homeType: 'apartment',
      cookingFuel: 'lpg_gas',
      ventilationType: 'exhaust_only',
      hasHepaPurifier: false,
      hasBoxFanDiy: true,
      commuteMode: 'two_wheeler',
      schoolRunMode: 'school_bus',
      outdoorExerciseHabit: 'evening_walk',
      indoorCombustionHabits: ['dry_sweeping', 'open_frying'],
    },
  },
  {
    label: 'Salt Lake Inversion (Solo Car + Wood Heat)',
    profile: {
      locationId: 'salt-lake-valley',
      householdSize: 3,
      vulnerabilities: ['children'],
      homeType: 'independent_house',
      cookingFuel: 'lpg_gas',
      ventilationType: 'sealed_ac',
      hasHepaPurifier: true,
      hasBoxFanDiy: false,
      commuteMode: 'solo_car',
      schoolRunMode: 'car_drop',
      outdoorExerciseHabit: 'morning_run',
      indoorCombustionHabits: ['space_heater_fuel', 'incense_candles'],
    },
  },
  {
    label: 'Bengaluru (Transit + Induction)',
    profile: {
      locationId: 'bengaluru-indiranagar',
      householdSize: 2,
      vulnerabilities: ['pregnant'],
      homeType: 'apartment',
      cookingFuel: 'induction_electric',
      ventilationType: 'cross_ventilation',
      hasHepaPurifier: false,
      hasBoxFanDiy: false,
      commuteMode: 'public_transit',
      schoolRunMode: 'none',
      outdoorExerciseHabit: 'morning_run',
      indoorCombustionHabits: ['dry_sweeping'],
    },
  },
];

export function PurePulseDashboard({
  initialTelemetry,
  initialPlan,
  envGeminiConfigured,
}: PurePulseDashboardProps) {
  const [telemetry, setTelemetry] = useState<AirTelemetry>(initialTelemetry);
  const [plan, setPlan] = useState<AssistantPlanResponse>(initialPlan);
  const [profile, setProfile] = useState<HouseholdProfile>(DEFAULT_PROFILE);
  const [activeTab, setActiveTab] = useState<ActiveTab>('routine');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const savedKey = window.localStorage.getItem('purepulse_ai_key');
      if (savedKey) setApiKey(savedKey);
    } catch {
      // Ignore storage errors in sandbox
    }
  }, []);

  const handleSaveApiKey = (nextKey: string) => {
    setApiKey(nextKey);
    try {
      if (nextKey) {
        window.localStorage.setItem('purepulse_ai_key', nextKey);
      } else {
        window.localStorage.removeItem('purepulse_ai_key');
      }
    } catch {
      // Ignore storage errors
    }
  };

  const refreshGuidance = async (
    nextProfile: HouseholdProfile,
    cityOverride?: string,
    keyOverride?: string,
  ) => {
    setLoading(true);
    try {
      const query = new URLSearchParams();
      query.set('locationId', nextProfile.locationId);
      const citySearch = cityOverride ?? nextProfile.customCityName;
      if (citySearch) query.set('city', citySearch);

      const telemetryRes = await fetch(`/api/telemetry?${query.toString()}`);
      const nextTelemetry = (await telemetryRes.json()) as AirTelemetry;

      const planRes = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: nextProfile,
          telemetry: nextTelemetry,
          apiKey: keyOverride ?? (apiKey || undefined),
        }),
      });
      const planPayload = (await planRes.json()) as {
        telemetry: AirTelemetry;
        plan: AssistantPlanResponse;
      };

      setTelemetry(planPayload.telemetry);
      setPlan(planPayload.plan);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSave = (nextProfile: HouseholdProfile, nextApiKey?: string) => {
    setProfile(nextProfile);
    if (!nextProfile.customCityName) {
      void refreshGuidance(nextProfile, undefined, nextApiKey);
    }
  };

  const handleCitySelect = (locationId: string) => {
    const updated: HouseholdProfile = {
      ...profile,
      locationId,
      customCityName: undefined,
    };
    setProfile(updated);
    void refreshGuidance(updated);
  };

  const handlePersonaSelect = (personaProfile: HouseholdProfile) => {
    setProfile(personaProfile);
    void refreshGuidance(personaProfile);
  };

  const tabs: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
    {
      id: 'routine',
      label: 'Circadian Routine',
      icon: <CalendarClock className="h-4 w-4" />,
    },
    {
      id: 'swaps',
      label: 'Swaps & Verifiable Impact',
      icon: <Leaf className="h-4 w-4" />,
    },
    {
      id: 'iaq',
      label: 'Indoor IAQ Mass-Balance',
      icon: <Home className="h-4 w-4" />,
    },
    {
      id: 'assistant',
      label: 'AI Assistant & Community',
      icon: <Bot className="h-4 w-4" />,
    },
  ];

  const aiIsLive = Boolean(apiKey || envGeminiConfigured || plan.mode === 'groq-live' || plan.mode === 'gemini-live');

  return (
    <div className="min-h-screen pb-16 bg-[#f8fafc]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md shadow-2xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
              <Activity className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                  PurePulse<span className="text-teal-600">.Urban</span>
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    plan.mode === 'groq-live'
                      ? 'border-orange-200 bg-orange-50 text-orange-800'
                      : aiIsLive
                        ? 'border-teal-200 bg-teal-50 text-teal-800'
                        : 'border-slate-200 bg-slate-100 text-slate-600'
                  }`}
                >
                  <Sparkles className="h-3 w-3 text-teal-600" />
                  {plan.mode === 'groq-live'
                    ? 'Groq Llama 3.3 Active'
                    : aiIsLive
                      ? 'GenAI Engine Active'
                      : 'Hybrid Physics Mode'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Precision Urban Smog Navigation &amp; Atmospheric Intelligence
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select city preset"
              value={profile.customCityName ? 'custom' : profile.locationId}
              onChange={(e) => {
                if (e.target.value !== 'custom') {
                  handleCitySelect(e.target.value);
                }
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-teal-500 focus:outline-none"
            >
              {CITY_PRESETS.map((city) => (
                <option key={city.locationId} value={city.locationId}>
                  {city.city}
                </option>
              ))}
              {profile.customCityName && (
                <option value="custom">{profile.customCityName} (Custom)</option>
              )}
            </select>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:border-slate-400"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-teal-600" />
              <span>Lifestyle &amp; AI</span>
            </button>

            <button
              type="button"
              onClick={() => void refreshGuidance(profile)}
              disabled={loading}
              aria-label="Refresh air quality telemetry"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-slate-800 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Persona Quick Pill Strip */}
        <div className="border-t border-slate-100 bg-slate-50/70">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6">
            <div className="flex flex-wrap items-center gap-2 text-slate-600">
              <Users className="h-3.5 w-3.5 text-teal-700" />
              <span className="font-semibold text-slate-900">
                {profile.householdSize} occupants
              </span>
              <span>•</span>
              <span className="capitalize text-slate-700">
                {profile.vulnerabilities.length > 0
                  ? profile.vulnerabilities.join(', ').replace(/_/g, ' ')
                  : 'Standard baseline'}
              </span>
              <span>•</span>
              <span>
                {profile.cookingFuel === 'lpg_gas'
                  ? 'LPG Flame'
                  : profile.cookingFuel === 'induction_electric'
                    ? 'Induction'
                    : 'Solid Fuel'}
              </span>
              <span>•</span>
              <span>
                {profile.hasHepaPurifier
                  ? 'HEPA Filtered'
                  : profile.hasBoxFanDiy
                    ? 'DIY MERV-13'
                    : 'Unfiltered'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Explore Archetypes:
              </span>
              {QUICK_PERSONAS.map((persona) => {
                const isSelected =
                  persona.profile.locationId === profile.locationId &&
                  persona.profile.cookingFuel === profile.cookingFuel &&
                  persona.profile.commuteMode === profile.commuteMode &&
                  !profile.customCityName;
                return (
                  <button
                    key={persona.label}
                    type="button"
                    onClick={() => handlePersonaSelect(persona.profile)}
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition ${
                      isSelected
                        ? 'border-teal-600 bg-teal-50 text-teal-800 font-semibold'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {persona.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <main className="mx-auto max-w-7xl space-y-7 px-4 pt-7 sm:px-6">
        <AqiGaugeAndChart telemetry={telemetry} loading={loading} />

        {/* Feature Navigation Tabs */}
        <nav
          aria-label="PurePulse Functional Modules"
          className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold transition sm:flex-none sm:text-sm ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Workspace View (Persisted) */}
        <div hidden={activeTab !== 'routine'}>
          <RoutineTimeline
            routine={plan.routine}
            baselineDoseUg={plan.dailyBaselineDoseUg}
            personalizedBrief={plan.personalizedBrief}
            mode={plan.mode}
            modelUsed={plan.modelUsed}
          />
        </div>

        <div hidden={activeTab !== 'swaps'}>
          <SwapsImpactLab
            swaps={plan.swaps}
            baselineDoseUg={plan.dailyBaselineDoseUg}
          />
        </div>

        <div hidden={activeTab !== 'iaq'}>
          <IaqHacksLab
            hacks={plan.iaqHacks}
            outdoorPm25={telemetry.pm25}
            initialHasHepa={profile.hasHepaPurifier}
            initialHasDiy={profile.hasBoxFanDiy}
          />
        </div>

        <div hidden={activeTab !== 'assistant'}>
          <GeminiAssistantPanel
            telemetry={telemetry}
            profile={profile}
            communityTemplates={plan.communityTemplates}
            apiKey={apiKey}
          />
        </div>
      </main>

      {settingsOpen && (
        <ProfileCustomizerModal
          onClose={() => setSettingsOpen(false)}
          profile={profile}
          onSaveProfile={handleProfileSave}
          apiKey={apiKey}
          onSaveApiKey={handleSaveApiKey}
          onSelectCustomCity={(cityName, nextApiKey) => {
            const updated = { ...profile, customCityName: cityName };
            setProfile(updated);
            void refreshGuidance(updated, cityName, nextApiKey);
          }}
        />
      )}
    </div>
  );
}
