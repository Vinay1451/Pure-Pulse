import type {
  AirTelemetry,
  AqiCategory,
  AssistantPlanResponse,
  CityPreset,
  CommunityTemplate,
  DailyRoutineBlock,
  HouseholdProfile,
  HourlySmogPoint,
  IaqHack,
  InversionRisk,
  RoomIaqContribution,
  RoomIaqInput,
  RoomIaqResult,
  SafeVentilationWindow,
  SustainableSwap,
} from './types';

export const CITY_PRESETS: CityPreset[] = [
  {
    locationId: 'delhi-anand-vihar',
    city: 'New Delhi — Anand Vihar',
    region: 'Delhi NCR',
    country: 'India',
    latitude: 28.6469,
    longitude: 77.316,
    defaultWinterPm25: 258,
    defaultPm10: 374,
    defaultNo2: 88,
    defaultTempC: 11.4,
    defaultHumidity: 79,
    defaultWindKmh: 4.2,
    localContextNote:
      'Severe Indo-Gangetic winter temperature inversion traps vehicular exhaust, road dust, and biomass soot near ground level.',
  },
  {
    locationId: 'lahore-gulberg',
    city: 'Lahore — Gulberg',
    region: 'Punjab',
    country: 'Pakistan',
    latitude: 31.5204,
    longitude: 74.3587,
    defaultWinterPm25: 236,
    defaultPm10: 332,
    defaultNo2: 81,
    defaultTempC: 10.8,
    defaultHumidity: 82,
    defaultWindKmh: 3.8,
    localContextNote:
      'Calm nocturnal winds and high winter humidity amplify secondary aerosol haze and morning fog-smog episodes.',
  },
  {
    locationId: 'mumbai-bkc',
    city: 'Mumbai — BKC',
    region: 'Maharashtra',
    country: 'India',
    latitude: 19.0653,
    longitude: 72.8681,
    defaultWinterPm25: 108,
    defaultPm10: 194,
    defaultNo2: 59,
    defaultTempC: 23.5,
    defaultHumidity: 67,
    defaultWindKmh: 8.5,
    localContextNote:
      'Coastal wind reversal slows afternoon dispersion, allowing construction dust and corridor traffic PM to linger.',
  },
  {
    locationId: 'bengaluru-indiranagar',
    city: 'Bengaluru — Indiranagar',
    region: 'Karnataka',
    country: 'India',
    latitude: 12.9784,
    longitude: 77.6408,
    defaultWinterPm25: 51,
    defaultPm10: 88,
    defaultNo2: 43,
    defaultTempC: 19.2,
    defaultHumidity: 64,
    defaultWindKmh: 10.6,
    localContextNote:
      'Cool winter mornings elevate arterial NO2 and traffic particulates before plateau breezes clear the air after 10:30 AM.',
  },
  {
    locationId: 'salt-lake-valley',
    city: 'Salt Lake City — Valley Floor',
    region: 'Utah',
    country: 'USA',
    latitude: 40.7608,
    longitude: -111.891,
    defaultWinterPm25: 61,
    defaultPm10: 76,
    defaultNo2: 54,
    defaultTempC: -2.4,
    defaultHumidity: 74,
    defaultWindKmh: 4.5,
    localContextNote:
      'Snow-covered valley floor creates a persistent cold-pool inversion that caps wood-smoke and vehicle emissions under a warm lid aloft.',
  },
  {
    locationId: 'london-marylebone',
    city: 'London — Marylebone',
    region: 'Greater London',
    country: 'UK',
    latitude: 51.5225,
    longitude: -0.1546,
    defaultWinterPm25: 38,
    defaultPm10: 54,
    defaultNo2: 63,
    defaultTempC: 4.6,
    defaultHumidity: 83,
    defaultWindKmh: 7.4,
    localContextNote:
      'Still winter high-pressure evenings concentrate street-canyon diesel NO2 alongside residential wood-burner PM2.5.',
  },
];

export const DEFAULT_PROFILE: HouseholdProfile = {
  locationId: 'delhi-anand-vihar',
  householdSize: 4,
  vulnerabilities: ['children', 'seniors'],
  homeType: 'apartment',
  cookingFuel: 'lpg_gas',
  ventilationType: 'cross_ventilation',
  hasHepaPurifier: false,
  hasBoxFanDiy: false,
  commuteMode: 'solo_car',
  schoolRunMode: 'car_drop',
  outdoorExerciseHabit: 'morning_run',
  indoorCombustionHabits: ['incense_candles', 'dry_sweeping'],
};

/**
 * Converts 24-hour equivalent PM2.5 (µg/m³) into US EPA 2024 AQI scale.
 */
export function pm25ToUsAqi(pm25Raw: number): number {
  const pm25 = Math.max(0, Math.round(pm25Raw * 10) / 10);
  const breakpoints: Array<[number, number, number, number]> = [
    [0.0, 9.0, 0, 50],
    [9.1, 35.4, 51, 100],
    [35.5, 55.4, 101, 150],
    [55.5, 125.4, 151, 200],
    [125.5, 225.4, 201, 300],
    [225.5, 325.4, 301, 400],
    [325.5, 500.4, 401, 500],
  ];

  for (const [cLow, cHigh, iLow, iHigh] of breakpoints) {
    if (pm25 <= cHigh) {
      return Math.round(((iHigh - iLow) / (cHigh - cLow)) * (pm25 - cLow) + iLow);
    }
  }
  return 500;
}

export function aqiToCategory(aqi: number): AqiCategory {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for Sensitive Groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very Unhealthy';
  return 'Hazardous';
}

export function computeInversionRisk(pm25: number, windSpeedKmh: number, humidityPct: number): InversionRisk {
  if (pm25 >= 180 && windSpeedKmh <= 6) return 'Severe';
  if (pm25 >= 90 || (windSpeedKmh <= 5 && humidityPct >= 70)) return 'High';
  if (pm25 >= 35 || windSpeedKmh <= 8) return 'Moderate';
  return 'Low';
}

function formatHourLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return '12 AM';
  if (h === 12) return '12 PM';
  return h < 12 ? `${h} AM` : `${h - 12} PM`;
}

/**
 * Generates a realistic 24-hour winter inversion diurnal PM2.5 curve anchored to a baseline PM2.5.
 */
export function buildHourlyWinterCurve(basePm25: number, windSpeedKmh: number): HourlySmogPoint[] {
  const dispersionStrength = Math.min(0.48, Math.max(0.24, windSpeedKmh / 22));
  const multipliers = [
    1.14, 1.18, 1.2, 1.17, 1.13, 1.16, 1.24, 1.32, // 0-7 AM (nocturnal inversion + morning rush)
    1.28, 1.15, 0.96, 0.8, 0.68, 0.62, 0.6, 0.64,   // 8 AM-3 PM (solar mixing trough)
    0.74, 0.88, 1.04, 1.16, 1.22, 1.25, 1.21, 1.17, // 4 PM-11 PM (evening traffic + inversion rebuild)
  ];

  return multipliers.map((mult, hour) => {
    const adjustedMult =
      hour >= 11 && hour <= 16
        ? Math.max(0.45, mult - (dispersionStrength - 0.25) * 0.35)
        : mult;
    const pm25 = Math.max(6, Math.round(basePm25 * adjustedMult));
    const aqi = pm25ToUsAqi(pm25);
    const inversionLevel: HourlySmogPoint['inversionLevel'] =
      adjustedMult >= 1.08 ? 'Trapped' : adjustedMult <= 0.78 ? 'Dispersing' : 'Transition';

    return {
      hour,
      label: formatHourLabel(hour),
      pm25,
      aqi,
      inversionLevel,
    };
  });
}

/**
 * Finds the safest consecutive 3-hour window of the day for brief cross-ventilation or essential errands.
 */
export function findSafeVentilationWindow(hourly: HourlySmogPoint[]): SafeVentilationWindow {
  if (hourly.length < 3) {
    return {
      startHour: 13,
      endHour: 16,
      label: '1 PM – 4 PM',
      minPm25: 50,
      maxPm25: 75,
      guidance: 'Brief midday cross-ventilation only when outdoor haze clears.',
    };
  }

  let bestStart = 12;
  let lowestAvg = Number.POSITIVE_INFINITY;

  for (let i = 0; i <= hourly.length - 3; i += 1) {
    const avg = (hourly[i].pm25 + hourly[i + 1].pm25 + hourly[i + 2].pm25) / 3;
    if (avg < lowestAvg) {
      lowestAvg = avg;
      bestStart = hourly[i].hour;
    }
  }

  const slice = hourly.filter((p) => p.hour >= bestStart && p.hour < bestStart + 3);
  const minPm25 = Math.min(...slice.map((s) => s.pm25));
  const maxPm25 = Math.max(...slice.map((s) => s.pm25));
  const label = `${formatHourLabel(bestStart)} – ${formatHourLabel(bestStart + 3)}`;

  const guidance =
    minPm25 > 130
      ? `Even the midday trough stays elevated (${minPm25} µg/m³). Keep windows latched; ventilate for at most 10 minutes only during ${label} with purifiers on high afterward.`
      : `Best thermal mixing window is ${label} (${minPm25}–${maxPm25} µg/m³). Open opposite windows for 15–20 minutes to flush indoor CO2, then reseal.`;

  return {
    startHour: bestStart,
    endHour: (bestStart + 3) % 24,
    label,
    minPm25,
    maxPm25,
    guidance,
  };
}

export function buildSimulatedTelemetry(locationId: string, customName?: string): AirTelemetry {
  const preset =
    CITY_PRESETS.find((c) => c.locationId === locationId) ?? CITY_PRESETS[0];
  const hourly = buildHourlyWinterCurve(preset.defaultWinterPm25, preset.defaultWindKmh);
  const aqi = pm25ToUsAqi(preset.defaultWinterPm25);

  return {
    locationId: preset.locationId,
    city: customName?.trim() ? customName.trim() : preset.city,
    region: preset.region,
    country: preset.country,
    latitude: preset.latitude,
    longitude: preset.longitude,
    source: 'seasonal-simulation',
    updatedAt: new Date().toISOString(),
    aqi,
    category: aqiToCategory(aqi),
    pm25: preset.defaultWinterPm25,
    pm10: preset.defaultPm10,
    no2: preset.defaultNo2,
    co: Math.round(preset.defaultWinterPm25 * 7.8),
    o3: 34,
    temperatureC: preset.defaultTempC,
    humidityPct: preset.defaultHumidity,
    windSpeedKmh: preset.defaultWindKmh,
    inversionRisk: computeInversionRisk(
      preset.defaultWinterPm25,
      preset.defaultWindKmh,
      preset.defaultHumidity,
    ),
    dominantPollutant: 'PM2.5',
    safeVentilationWindow: findSafeVentilationWindow(hourly),
    hourlyForecast: hourly,
    localContextNote: preset.localContextNote,
  };
}

/**
 * Estimates a household member's daily baseline inhaled PM2.5 dose (µg/day)
 * before applying PurePulse routine adjustments and swaps.
 */
export function computeBaselineDailyDoseUg(
  telemetry: AirTelemetry,
  profile: HouseholdProfile,
): number {
  const infiltrationFactor =
    profile.ventilationType === 'sealed_ac'
      ? 0.42
      : profile.ventilationType === 'exhaust_only'
        ? 0.56
        : 0.68;

  const purifierMult = profile.hasHepaPurifier ? 0.58 : profile.hasBoxFanDiy ? 0.66 : 1.0;
  let indoorBasePm25 = telemetry.pm25 * infiltrationFactor * purifierMult;

  if (profile.cookingFuel === 'biomass_wood') indoorBasePm25 += 85;
  else if (profile.cookingFuel === 'lpg_gas') indoorBasePm25 += 22;

  if (profile.indoorCombustionHabits.includes('incense_candles')) indoorBasePm25 += 18;
  if (profile.indoorCombustionHabits.includes('dry_sweeping')) indoorBasePm25 += 14;
  if (profile.indoorCombustionHabits.includes('space_heater_fuel')) indoorBasePm25 += 38;
  if (profile.indoorCombustionHabits.includes('open_frying')) indoorBasePm25 += 16;

  // Typical adult breathes ~15 m³/day: ~13 m³ indoors, ~2 m³ outdoors/commuting
  const indoorDose = indoorBasePm25 * 13;
  const exerciseMultiplier =
    profile.outdoorExerciseHabit === 'morning_run'
      ? 1.9
      : profile.outdoorExerciseHabit === 'evening_walk'
        ? 1.35
        : 1.0;

  const commuteFactor =
    profile.commuteMode === 'two_wheeler' || profile.commuteMode === 'walk_cycle'
      ? 1.45
      : profile.commuteMode === 'work_from_home'
        ? 0.35
        : 1.05;

  const outdoorDose = telemetry.pm25 * 2.1 * exerciseMultiplier * commuteFactor;
  return Math.round(indoorDose + outdoorDose);
}

export function generatePersonalizedRoutine(
  telemetry: AirTelemetry,
  profile: HouseholdProfile,
): DailyRoutineBlock[] {
  const win = telemetry.safeVentilationWindow;
  const hasSensitive =
    profile.vulnerabilities.includes('children') ||
    profile.vulnerabilities.includes('seniors') ||
    profile.vulnerabilities.includes('asthma_copd') ||
    profile.vulnerabilities.includes('pregnant');

  const morningPeak = telemetry.hourlyForecast[7]?.pm25 ?? Math.round(telemetry.pm25 * 1.25);
  const middayLow = win.minPm25;
  const eveningPeak = telemetry.hourlyForecast[20]?.pm25 ?? Math.round(telemetry.pm25 * 1.2);

  const morningPm25Saved = Math.max(
    28,
    Math.round((morningPeak - middayLow) * (profile.outdoorExerciseHabit === 'morning_run' ? 1.6 : 0.75)),
  );

  const morningTitle =
    profile.outdoorExerciseHabit === 'morning_run'
      ? 'Shift Morning Workout Indoors Until Midday Mixing'
      : profile.schoolRunMode === 'car_drop'
        ? 'Smog-Protected School Run & Recirculate Mode'
        : 'Seal Thermal-Inversion Morning Air & Wet-Dust';

  const morningAction =
    profile.outdoorExerciseHabit === 'morning_run'
      ? `Replace outdoor 6–9 AM run with 25-min indoor mobility/yoga; keep windows sealed until ${win.label}.`
      : profile.schoolRunMode === 'car_drop'
        ? 'Switch car HVAC to Recirculate (not fresh air), turn off engine while waiting at school gate, and use fitted N95/KN95 masks for kids outdoors.'
        : 'Keep doors and balcony gaps sealed during the morning cold-pool spike; use damp microfiber mopping instead of dry sweeping.';

  const morningInstead =
    profile.outdoorExerciseHabit === 'morning_run'
      ? `Running outdoors at 7 AM during ${morningPeak} µg/m³ inversion peak`
      : profile.schoolRunMode === 'car_drop'
        ? 'Idling outside school with fresh-air car intake pulling in street exhaust'
        : 'Opening windows at 7 AM or dry-brooming settled dust back into lung height';

  const cookingUpgradeNote =
    profile.cookingFuel === 'lpg_gas' || profile.cookingFuel === 'biomass_wood'
      ? 'Run kitchen exhaust fan 5 mins before lighting stove, cover pans with lids, and boil/steam on an electric kettle or induction hotplate.'
      : 'Batch-cook dinner ingredients during the midday window with lids on to prevent ultrafine oil-aerosol buildup.';

  const commuteEmissionSave =
    profile.commuteMode === 'solo_car'
      ? 2850
      : profile.commuteMode === 'two_wheeler'
        ? 920
        : 240;

  return [
    {
      id: 'routine-morning',
      timeWindow: '06:30 – 10:00 AM',
      period: 'morning',
      title: morningTitle,
      riskLevel: morningPeak >= 140 ? 'High Risk' : 'Caution',
      recommendedAction: morningAction,
      insteadOf: morningInstead,
      directImpactSummary: `-${morningPm25Saved} µg PM2.5 inhaled • Cuts morning lung particle load by ~${Math.min(72, Math.round((morningPm25Saved / Math.max(morningPeak, 60)) * 62))}%`,
      pm25SavedUg: morningPm25Saved,
      emissionSavedGCo2: profile.schoolRunMode === 'car_drop' ? 680 : 120,
      tailoredReason: hasSensitive
        ? `Morning inversion in ${telemetry.city} spikes PM2.5 to ${morningPeak} µg/m³; vulnerable family members absorb ultrafine particles 2–3× deeper during early cold air.`
        : `Boundary layer height is lowest before 10 AM (${morningPeak} µg/m³).`,
    },
    {
      id: 'routine-midday',
      timeWindow: win.label,
      period: 'midday',
      title: 'Strategic Air-Exchange & Low-Emission Errands Window',
      riskLevel: middayLow <= 75 ? 'Optimal Window' : 'Caution',
      recommendedAction: `${win.guidance} Consolidate grocery/commute trips now via ${profile.commuteMode === 'solo_car' ? 'carpool or metro/bus' : 'non-motorized or transit routes'}.`,
      insteadOf: 'Making separate solo cold-start car trips during peak evening traffic',
      directImpactSummary: `-${Math.round(commuteEmissionSave / 1000 * 10) / 10} kg CO2e • Replaces stale indoor CO2 without heavy smog ingress`,
      pm25SavedUg: Math.round(Math.max(18, (telemetry.pm25 - middayLow) * 0.6)),
      emissionSavedGCo2: commuteEmissionSave,
      tailoredReason: `Solar heating lifts the inversion layer during ${win.label}, dropping outdoor PM2.5 to its daily minimum (${middayLow} µg/m³).`,
    },
    {
      id: 'routine-evening',
      timeWindow: '05:30 – 09:00 PM',
      period: 'evening',
      title: 'Clean-Kitchen Protocol & Zero-Burn Evening Ritual',
      riskLevel: eveningPeak >= 140 ? 'High Risk' : 'Caution',
      recommendedAction: `${cookingUpgradeNote} Skip incense/candles tonight — use electric diffuser or warm LED lamps instead.`,
      insteadOf: 'Frying uncovered without exhaust + burning agarbatti/candles in a closed winter room',
      directImpactSummary: '-185 µg/m³ indoor cooking spike avoided • Keeps living room safer for dinner',
      pm25SavedUg: 165,
      emissionSavedGCo2: profile.cookingFuel === 'biomass_wood' ? 2400 : 410,
      tailoredReason: `Evening inversion rebuilds by 6 PM (${eveningPeak} µg/m³ outside), so indoor combustion spikes stay trapped inside for 4+ hours.`,
    },
    {
      id: 'routine-night',
      timeWindow: '09:30 PM – 06:00 AM',
      period: 'night',
      title: 'Clean-Sleep Bedroom Sanctuary Setup',
      riskLevel: profile.hasHepaPurifier || profile.hasBoxFanDiy ? 'Protected' : 'Caution',
      recommendedAction:
        profile.hasHepaPurifier || profile.hasBoxFanDiy
          ? 'Run your HEPA/DIY MERV-13 purifier on Medium-Quiet mode in the primary bedroom with doors closed and damp towel along bottom door gap.'
          : 'Tuck a slightly dampened rolled towel under the bedroom door gap, close trickle vents, and elevate head slightly if sensitive airways feel dry.',
      insteadOf: 'Leaving bedroom door/window gaps unsealed all night while nocturnal smog peaks',
      directImpactSummary: `-${profile.hasHepaPurifier || profile.hasBoxFanDiy ? 140 : 55} µg overnight exposure • Protects 8 hours of REM recovery`,
      pm25SavedUg: profile.hasHepaPurifier || profile.hasBoxFanDiy ? 140 : 55,
      emissionSavedGCo2: 180,
      tailoredReason:
        profile.vulnerabilities.includes('children') || profile.vulnerabilities.includes('asthma_copd')
          ? 'Children and asthma-prone sleepers experience peak airway constriction between 2–5 AM when winter particulate settles.'
          : 'Overnight clean-air recovery reduces systemic inflammation before the next workday.',
    },
  ];
}

const SWAP_CATALOG: Array<
  Omit<SustainableSwap, 'relevanceScore' | 'recommendedReason'> & {
    computeRelevance: (telemetry: AirTelemetry, profile: HouseholdProfile) => {
      score: number;
      reason: string;
    };
  }
> = [
  {
    id: 'swap-carpool-metro',
    category: 'commute',
    title: 'Replace Solo Cold-Start Car Trips with Metro / Carpool Pod',
    currentHabit: 'Daily solo petrol/diesel car commute & separate errand runs',
    sustainableAlternative: 'Shared 3-family school/work carpool or Metro + last-mile e-rickshaw',
    costLevel: 'Free',
    difficulty: 'Community Effort',
    directImpact: {
      personalPm25ReductionUgPerDay: 42,
      indoorPm25DropPct: 5,
      equivalentCigarettesAvoidedPerWeek: 1.1,
      co2eSavedKgPerMonth: 96,
      primaryPm25PreventedMgPerDay: 420,
      neighborhoodScale100Homes:
        'Removes 100 tailpipes at peak inversion hours — prevents 42 g/day ultrafine soot & 9.6 tons CO2e/month nearby.',
      whyItWorks:
        'Cold winter engines emit 3–4× more unburned hydrocarbons and fine PM in the first 5 km because catalytic converters are still cold. Combining trips eliminates repeated cold starts.',
    },
    computeRelevance: (_t, p) => ({
      score: p.commuteMode === 'solo_car' || p.schoolRunMode === 'car_drop' ? 98 : 65,
      reason:
        p.commuteMode === 'solo_car'
          ? 'Highest tailpipe emission cut for your solo-car household commute.'
          : 'Ideal community lever for school drop-off zones where children breathe bumper-height exhaust.',
    }),
  },
  {
    id: 'swap-induction-kettle',
    category: 'cooking',
    title: 'Shift Boiling, Tea & Simmering from Open Flame to Induction / Kettle',
    currentHabit: 'Using open-flame gas or biomass stove without continuous exhaust',
    sustainableAlternative: 'Induction cooktop + electric kettle + tight pan lids + pre-started exhaust',
    costLevel: 'Low Cost',
    difficulty: 'Easy',
    directImpact: {
      personalPm25ReductionUgPerDay: 145,
      indoorPm25DropPct: 32,
      equivalentCigarettesAvoidedPerWeek: 3.4,
      co2eSavedKgPerMonth: 28,
      primaryPm25PreventedMgPerDay: 210,
      neighborhoodScale100Homes:
        'Avoids 21 g/day indoor-to-outdoor combustion exhaust and cuts neighborhood winter peak LPG/wood load by 2.8 tons CO2e/month.',
      whyItWorks:
        'Gas flames generate NO2 and ultrafine particles while pan frying without lids aerosolizes cooking oils to PM2.5 >300 µg/m³ inside closed winter kitchens. Induction transfers heat magnetically with zero flame combustion.',
    },
    computeRelevance: (_t, p) => ({
      score:
        p.cookingFuel === 'biomass_wood'
          ? 100
          : p.cookingFuel === 'lpg_gas'
            ? 92
            : 55,
      reason:
        p.cookingFuel === 'biomass_wood'
          ? 'Critical health swap: eliminates heavy indoor smoke from solid-fuel cooking.'
          : 'Eliminates NO2 and cuts indoor PM2.5 cooking spikes by up to 65% in sealed winter homes.',
    }),
  },
  {
    id: 'swap-damp-mopping',
    category: 'indoor_habits',
    title: 'Microfiber Damp Mopping Instead of Dry Broom Sweeping',
    currentHabit: 'Dry sweeping floors & dusting furniture each morning',
    sustainableAlternative: 'Damp microfiber mop + wet cloth wipe-down once daily',
    costLevel: 'Free',
    difficulty: 'Easy',
    directImpact: {
      personalPm25ReductionUgPerDay: 84,
      indoorPm25DropPct: 24,
      equivalentCigarettesAvoidedPerWeek: 2.0,
      co2eSavedKgPerMonth: 0,
      primaryPm25PreventedMgPerDay: 95,
      neighborhoodScale100Homes:
        'Keeps ~9.5 g/day of toxic heavy-metal road dust out of indoor breathing zones across 100 apartments.',
      whyItWorks:
        'Outdoor smog particles settle onto floors overnight. Dry brooms launch settled PM2.5/PM10 right back to child & bed height for 2–3 hours; damp microfiber electrostatically traps particles permanently.',
    },
    computeRelevance: (_t, p) => ({
      score: p.indoorCombustionHabits.includes('dry_sweeping') ? 96 : 78,
      reason: p.indoorCombustionHabits.includes('dry_sweeping')
        ? 'Directly addresses your household dry-sweeping habit at zero cost.'
        : 'Essential zero-cost habit when outdoor dust infiltrates winter floors.',
    }),
  },
  {
    id: 'swap-no-burn-ritual',
    category: 'indoor_habits',
    title: 'Zero-Burn Fragrance & Warm Lighting (Skip Incense & Paraffin Candles)',
    currentHabit: 'Burning daily incense sticks (agarbatti), dhoop, or scented candles',
    sustainableAlternative: 'Fresh botanical bowls, ultrasonic water mist (no smoke), or warm LEDs',
    costLevel: 'Free',
    difficulty: 'Easy',
    directImpact: {
      personalPm25ReductionUgPerDay: 118,
      indoorPm25DropPct: 29,
      equivalentCigarettesAvoidedPerWeek: 2.8,
      co2eSavedKgPerMonth: 4,
      primaryPm25PreventedMgPerDay: 130,
      neighborhoodScale100Homes:
        'Eliminates 13 g/day of concentrated indoor polycyclic aromatic hydrocarbons (PAHs) across 100 homes.',
      whyItWorks:
        'A single incense stick in an unventilated winter bedroom can raise PM2.5 above 400 µg/m³ — worse than outdoor highway air — because smoldering biomass produces dense ultrafine soot.',
    },
    computeRelevance: (_t, p) => ({
      score: p.indoorCombustionHabits.includes('incense_candles') ? 97 : 62,
      reason: p.indoorCombustionHabits.includes('incense_candles')
        ? 'Removes the single highest voluntary indoor PM2.5 source in your profile.'
        : 'Prevents unnecessary indoor smoke spikes during closed-window days.',
    }),
  },
  {
    id: 'swap-diy-corsi-rosenthal',
    category: 'indoor_habits',
    title: 'Build a Low-Cost MERV-13 Box-Fan Purifier (Corsi-Rosenthal Cube)',
    currentHabit: 'Sleeping with unfiltered winter air or costly under-sized mini purifiers',
    sustainableAlternative: '20-inch box fan + 4 MERV-13 pleated filters taped into a sealed cube (~$55)',
    costLevel: 'Low Cost',
    difficulty: 'Medium',
    directImpact: {
      personalPm25ReductionUgPerDay: 195,
      indoorPm25DropPct: 68,
      equivalentCigarettesAvoidedPerWeek: 4.6,
      co2eSavedKgPerMonth: 0,
      primaryPm25PreventedMgPerDay: 0,
      neighborhoodScale100Homes:
        'Delivers 400+ m³/h clean air per home at 20% the cost of commercial HEPA units — ideal for community workshops.',
      whyItWorks:
        'Four pleated MERV-13 filters drastically lower airflow resistance while capturing 85%+ of 0.3–1 µm winter smog particles per pass, achieving 5+ clean air changes per hour in a standard bedroom.',
    },
    computeRelevance: (t, p) => ({
      score: !p.hasHepaPurifier && !p.hasBoxFanDiy && t.pm25 >= 80 ? 95 : 70,
      reason:
        !p.hasHepaPurifier && !p.hasBoxFanDiy
          ? 'Your household has no active particle filtration yet — huge protection gain per rupee/dollar.'
          : 'Great secondary clean-air zone option for kids’ study or senior bedroom.',
    }),
  },
  {
    id: 'swap-zero-leaf-burning',
    category: 'community',
    title: 'Apartment Mulch & Compost Drive vs. Winter Leaf/Trash Burning',
    currentHabit: 'Security guards or neighbors burning dry winter leaves & garden waste for warmth',
    sustainableAlternative: 'Shared electric kettle station for guards + compost leaf pit / municipal green pickup',
    costLevel: 'Low Cost',
    difficulty: 'Community Effort',
    directImpact: {
      personalPm25ReductionUgPerDay: 76,
      indoorPm25DropPct: 18,
      equivalentCigarettesAvoidedPerWeek: 1.8,
      co2eSavedKgPerMonth: 145,
      primaryPm25PreventedMgPerDay: 1850,
      neighborhoodScale100Homes:
        'Stopping just 2 nightly leaf/trash fires cuts hyper-local street PM2.5 plumes by 40–60% for every adjacent building.',
      whyItWorks:
        'Open leaf and plastic smoldering releases 100× more primary PM2.5 per kg than controlled combustion, pooling right at 1st–4th floor apartment windows under calm night inversions.',
    },
    computeRelevance: (t) => ({
      score: t.inversionRisk === 'Severe' || t.inversionRisk === 'High' ? 91 : 74,
      reason: `High-leverage block action in ${t.city} where hyper-local night fires spike neighborhood AQI.`,
    }),
  },
];

export function generatePersonalizedSwaps(
  telemetry: AirTelemetry,
  profile: HouseholdProfile,
): SustainableSwap[] {
  return SWAP_CATALOG.map((item) => {
    const { score, reason } = item.computeRelevance(telemetry, profile);
    return {
      id: item.id,
      category: item.category,
      title: item.title,
      currentHabit: item.currentHabit,
      sustainableAlternative: item.sustainableAlternative,
      costLevel: item.costLevel,
      difficulty: item.difficulty,
      relevanceScore: score,
      recommendedReason: reason,
      directImpact: item.directImpact,
    };
  }).sort((a, b) => b.relevanceScore - a.relevanceScore);
}

export function generateIaqHacks(
  telemetry: AirTelemetry,
  profile: HouseholdProfile,
): IaqHack[] {
  const win = telemetry.safeVentilationWindow;
  return [
    {
      id: 'iaq-draft-seal',
      tier: 'zero_cost',
      title: 'Wet-Towel Door Sweep & Window Weatherstrip Seal',
      timeToImplement: '5 mins',
      costEstimate: '$0 (Uses household towels / masking tape)',
      estimatedIndoorDropPct: 22,
      summary:
        'Blocks cold, smog-heavy outdoor air from creeping under main doors and leaky aluminum window tracks.',
      steps: [
        'Roll a lightly dampened cotton towel tightly along the bottom gap of your front and balcony doors.',
        'Apply removable painter’s tape over unused window latch seams or cracked sash corners during severe haze alerts.',
        'Keep internal bedroom doors shut at night so filtered or clean zones do not dilute into hallways.',
      ],
      scienceNote:
        'Winter thermal stack effect pulls cold polluted air inward through lower-floor door gaps while warm air escapes upstairs. Cutting infiltration halves outdoor PM2.5 ingress.',
    },
    {
      id: 'iaq-midday-flush',
      tier: 'zero_cost',
      title: `Precision Cross-Ventilation Only During ${win.label}`,
      timeToImplement: '15 mins/day',
      costEstimate: '$0',
      estimatedIndoorDropPct: 16,
      summary:
        'Balances CO2 buildup and dampness without inviting morning or night inversion smog inside.',
      steps: [
        `Set a daily phone reminder for ${win.label} when outdoor PM2.5 dips near ${win.minPm25} µg/m³.`,
        'Open two opposite windows wide for 12–15 minutes to rapidly swap stale indoor CO2.',
        'Close and latch before 4:30 PM as sunset cooling traps traffic emissions near ground level.',
      ],
      scienceNote:
        'Sealed rooms can cross 1,800 ppm CO2 (causing fatigue & headaches). Short, timed flushing during solar mixing clears CO2 while avoiding peak particulate hours.',
      cautionNote:
        telemetry.pm25 > 220
          ? 'On Severe AQI >300 days, limit window opening to 5–8 minutes and run filtration immediately after closing.'
          : undefined,
    },
    {
      id: 'iaq-kitchen-containment',
      tier: 'zero_cost',
      title: 'Kitchen Door Shut + Pre-Start Exhaust + Lid Cooking',
      timeToImplement: '2 mins/meal',
      costEstimate: '$0',
      estimatedIndoorDropPct: 28,
      summary:
        'Contains ultrafine oil aerosols and gas NO2 inside the kitchen instead of spreading across bedrooms.',
      steps: [
        'Turn on chimney/exhaust fan 3 minutes BEFORE lighting the stove to establish negative air pressure.',
        'Cover pots with lids and swap high-smoke tempering/deep frying for steaming, pressure cooking, or air-frying.',
        'Crack a kitchen window 2 inches ONLY if exhaust fan is running so replacement air enters directly near the stove.',
      ],
      scienceNote:
        profile.cookingFuel === 'lpg_gas'
          ? 'Unvented gas cooking can double indoor NO2 and push PM2.5 above outdoor levels within 10 minutes.'
          : 'Cooking oil droplets account for up to 40% of indoor winter PM2.5 even in electric kitchens.',
    },
    {
      id: 'iaq-corsi-rosenthal',
      tier: 'diy_low_cost',
      title: 'DIY Corsi-Rosenthal 4-Filter Clean Air Cube',
      timeToImplement: '30 mins build',
      costEstimate: '~$45–65 (4x MERV-13 filters + 20" box fan + duct tape)',
      estimatedIndoorDropPct: 68,
      summary:
        'University-tested DIY air purifier delivering higher clean-air output than most $300 commercial HEPA units.',
      steps: [
        'Tape four 20×20-inch MERV-13 pleated furnace filters (arrows pointing inward) into a square hollow cube.',
        'Seal a cardboard base onto the bottom and tape a standard 20-inch box fan facing UP on top, adding a circular cardboard shroud over fan corners.',
        'Run on Low or Medium in your main living room by day and move to the bedroom at night.',
      ],
      scienceNote:
        'Lower pressure drop across four filter walls lets a $25 fan move ~420 m³/h of air, removing ~85–90% of PM2.5 in a 25 m² room in under 25 minutes.',
    },
    {
      id: 'iaq-car-cabin-protocol',
      tier: 'smart_upgrade',
      title: 'Car Cabin PM2.5 Filter + Recirculation Strategy',
      timeToImplement: '10 mins swap',
      costEstimate: '$15–25 activated carbon cabin filter',
      estimatedIndoorDropPct: 55,
      summary:
        'Turns your commute cabin into a low-particulate micro-shelter during bumper-to-bumper smog.',
      steps: [
        'Replace standard paper cabin air filter with an activated-carbon + fine-particulate cabin filter before winter.',
        'Keep AC/heater set to Recirculate on arterial roads; briefly switch to Fresh Air every 20 minutes on open roads to prevent CO2 drowsiness.',
      ],
      scienceNote:
        'In-traffic pollutant concentrations are 2–4× higher than neighborhood background sensors due to direct tailpipe proximity.',
    },
  ];
}

export function simulateRoomIaq(input: RoomIaqInput): RoomIaqResult {
  const volume = Math.max(10, input.roomAreaSqM * input.ceilingHeightM);
  const baseAch =
    input.buildingLeakiness === 'tight'
      ? 0.35
      : input.buildingLeakiness === 'average'
        ? 0.75
        : 1.45;
  const penetration = 0.78;
  const depositionRate = 0.35;

  const sourceBreakdown: RoomIaqContribution[] = [];
  let baselineSourceRateUgPerHr = 0;
  let mitigatedSourceRateUgPerHr = 0;

  if (input.activeSources.gasCookingNoExhaust) {
    baselineSourceRateUgPerHr += 1800;
    const afterKitchen = input.activeMitigations.kitchenExhaustAndLid ? 320 : 1800;
    mitigatedSourceRateUgPerHr += afterKitchen;
    if (input.activeMitigations.kitchenExhaustAndLid) {
      sourceBreakdown.push({
        label: 'Kitchen exhaust & lid containment',
        deltaUg: -Math.round((1800 - afterKitchen) / (volume * (baseAch + depositionRate))),
        type: 'mitigation',
      });
    } else {
      sourceBreakdown.push({
        label: 'Unvented gas cooking plume',
        deltaUg: Math.round(1800 / (volume * (baseAch + depositionRate))),
        type: 'source',
      });
    }
  }

  if (input.activeSources.incenseOrCandles) {
    baselineSourceRateUgPerHr += 1100;
    mitigatedSourceRateUgPerHr += 1100;
    sourceBreakdown.push({
      label: 'Incense / candle smoke',
      deltaUg: Math.round(1100 / (volume * (baseAch + depositionRate))),
      type: 'source',
    });
  }

  if (input.activeSources.drySweeping) {
    baselineSourceRateUgPerHr += 850;
    const afterMop = input.activeMitigations.wetMopping ? 40 : 850;
    mitigatedSourceRateUgPerHr += afterMop;
    if (input.activeMitigations.wetMopping) {
      sourceBreakdown.push({
        label: 'Damp microfiber mopping (vs dry broom)',
        deltaUg: -Math.round((850 - afterMop) / (volume * (baseAch + depositionRate))),
        type: 'mitigation',
      });
    } else {
      sourceBreakdown.push({
        label: 'Dry-sweeping particle resuspension',
        deltaUg: Math.round(850 / (volume * (baseAch + depositionRate))),
        type: 'source',
      });
    }
  }

  if (input.activeSources.keroseneOrWoodHeat) {
    baselineSourceRateUgPerHr += 3400;
    mitigatedSourceRateUgPerHr += 3400;
    sourceBreakdown.push({
      label: 'Fuel / wood space heater emission',
      deltaUg: Math.round(3400 / (volume * (baseAch + depositionRate))),
      type: 'source',
    });
  }

  const baselineIndoor =
    (baseAch * penetration * input.outdoorPm25 + baselineSourceRateUgPerHr / volume) /
    (baseAch + depositionRate);

  const mitigatedAch =
    baseAch *
    (input.activeMitigations.sealedDrafts ? 0.55 : 1.0) *
    (input.activeMitigations.middayVentOnly ? 0.78 : 1.0);

  let cadrM3PerHr = 0;
  if (input.activeMitigations.hepaPurifier) cadrM3PerHr += 260;
  if (input.activeMitigations.corsiRosenthalBox) cadrM3PerHr += 420;

  const mitigatedIndoor =
    (mitigatedAch * penetration * input.outdoorPm25 + mitigatedSourceRateUgPerHr / volume) /
    (mitigatedAch + depositionRate + cadrM3PerHr / volume);

  const baselineRounded = Math.max(1, Math.round(baselineIndoor));
  const mitigatedRounded = Math.max(1, Math.round(mitigatedIndoor));
  const reductionPct = Math.max(
    0,
    Math.round(((baselineRounded - mitigatedRounded) / Math.max(1, baselineRounded)) * 100),
  );

  if (input.activeMitigations.sealedDrafts) {
    const noSeal =
      (baseAch * penetration * input.outdoorPm25 + mitigatedSourceRateUgPerHr / volume) /
      (baseAch + depositionRate);
    const withSeal =
      (baseAch * 0.55 * penetration * input.outdoorPm25 + mitigatedSourceRateUgPerHr / volume) /
      (baseAch * 0.55 + depositionRate);
    sourceBreakdown.push({
      label: 'Wet-towel & tape draft sealing',
      deltaUg: -Math.max(1, Math.round(noSeal - withSeal)),
      type: 'mitigation',
    });
  }

  if (cadrM3PerHr > 0) {
    const preFilter =
      (mitigatedAch * penetration * input.outdoorPm25 + mitigatedSourceRateUgPerHr / volume) /
      (mitigatedAch + depositionRate);
    sourceBreakdown.push({
      label:
        input.activeMitigations.hepaPurifier && input.activeMitigations.corsiRosenthalBox
          ? 'HEPA + DIY Corsi-Rosenthal filtration'
          : input.activeMitigations.corsiRosenthalBox
            ? 'DIY Corsi-Rosenthal MERV-13 cube'
            : 'HEPA air purifier',
      deltaUg: -Math.max(1, Math.round(preFilter - mitigatedIndoor)),
      type: 'mitigation',
    });
  }

  const aqi = pm25ToUsAqi(mitigatedRounded);
  const whoGuidelineRatio = Math.round((mitigatedRounded / 15) * 10) / 10;

  const explanation =
    reductionPct >= 50
      ? `Your active indoor hacks cut room PM2.5 by ${reductionPct}% (from ${baselineRounded} to ${mitigatedRounded} µg/m³), delivering ${Math.round((cadrM3PerHr / volume) * 10) / 10} filtration air-changes per hour on top of reduced outdoor infiltration.`
      : reductionPct >= 20
        ? `Indoor PM2.5 drops by ${reductionPct}% (${baselineRounded} → ${mitigatedRounded} µg/m³). Adding a HEPA unit or DIY MERV-13 box fan can push this room below 35 µg/m³.`
        : `At ${mitigatedRounded} µg/m³, outdoor smog infiltration and indoor sources dominate. Try sealing door/window drafts and enabling kitchen exhaust or active filtration.`;

  return {
    baselineIndoorPm25: baselineRounded,
    mitigatedIndoorPm25: mitigatedRounded,
    reductionPct,
    outdoorInfiltrationFactor: Math.round((mitigatedAch * penetration / (mitigatedAch + depositionRate + cadrM3PerHr / volume)) * 100) / 100,
    effectiveCadrM3PerHr: cadrM3PerHr,
    whoGuidelineRatio,
    statusLabel: aqiToCategory(aqi),
    breakdown: [
      {
        label: 'Outdoor smog infiltration baseline',
        deltaUg: Math.round((baseAch * penetration * input.outdoorPm25) / (baseAch + depositionRate)),
        type: 'baseline',
      },
      ...sourceBreakdown,
    ],
    explanation,
  };
}

export function generateCommunityTemplates(
  telemetry: AirTelemetry,
  profile: HouseholdProfile,
): CommunityTemplate[] {
  const win = telemetry.safeVentilationWindow;
  return [
    {
      id: 'comm-rwa-alert',
      audience: 'Apartment Society / RWA Group',
      title: 'Today’s Smog Window & Zero-Burn Society Advisory',
      channel: 'WhatsApp / Society Group',
      message: `🌿 PurePulse Air Update for ${telemetry.city} (AQI ${telemetry.aqi} — ${telemetry.category}, PM2.5: ${telemetry.pm25} µg/m³):\n• Best ventilation window today: ${win.label} (drops to ~${win.minPm25} µg/m³). Keep lobby/corridor windows latched outside this window.\n• Guards & housekeeping: Please skip dry sweeping (wet mop instead) and zero leaf/trash burning tonight — warm thermals/kettles are available at Gate 1.\n• Seniors & kids: Shift outdoor walks to ${win.label}.`,
      expectedCommunityImpact:
        'Protects 50–200 neighboring families simultaneously and prevents hyper-local evening smoke plumes.',
    },
    {
      id: 'comm-school-carpool',
      audience: 'School Parent Carpool Pod',
      title: 'Low-Emission School Drop-off & Zero-Idling Pact',
      channel: 'School Parent Pod',
      message: `Hi parents! With winter smog at ${telemetry.pm25} µg/m³ today in ${telemetry.region}, let’s protect the kids at the school gate:\n1. Engines OFF while waiting >30 seconds (cold idling creates bumper-height NO2/PM2.5 spikes right where children walk).\n2. Looking to combine ${profile.schoolRunMode === 'car_drop' ? 'our morning drop-off' : 'morning carpools'} along the main corridor — reply if you want to pair up this week!`,
      expectedCommunityImpact:
        'Cuts school-gate exhaust exposure by ~35% and reduces morning car cold-starts across participating families.',
    },
    {
      id: 'comm-neighbor-burning',
      audience: 'Adjacent Neighbor / Caretaker',
      title: 'Polite Doorstep Note on Winter Leaf / Waste Fires',
      channel: 'Neighbor Doorstep',
      message: `Hi neighbor! Hope you’re staying warm today. Just a quick heads-up — because of the winter cold inversion (wind is only ${telemetry.windSpeedKmh} km/h), smoke from burning dry leaves or garden waste gets trapped right at bedroom window height instead of blowing away. Could we bag dry leaves for compost/pickup instead? Happy to share extra garden sacks if needed!`,
      expectedCommunityImpact:
        'Prevents up to 1.8 g/day of concentrated local soot per fire while keeping neighborhood relations collaborative.',
    },
  ];
}

export function buildDeterministicAssistantPlan(
  telemetry: AirTelemetry,
  profile: HouseholdProfile,
): AssistantPlanResponse {
  const baselineDose = computeBaselineDailyDoseUg(telemetry, profile);
  const routine = generatePersonalizedRoutine(telemetry, profile);
  const swaps = generatePersonalizedSwaps(telemetry, profile);
  const iaqHacks = generateIaqHacks(telemetry, profile);
  const communityTemplates = generateCommunityTemplates(telemetry, profile);
  const totalRoutineSavings = routine.reduce((acc, r) => acc + r.pm25SavedUg, 0);

  const vulnLabels =
    profile.vulnerabilities.length > 0
      ? profile.vulnerabilities.join(', ').replace(/_/g, ' ')
      : 'general household';

  return {
    mode: 'smart-simulation',
    modelUsed: 'PurePulse Hybrid Environmental Engine v1',
    headlineAlert: `${telemetry.city}: AQI ${telemetry.aqi} (${telemetry.category}) • ${telemetry.inversionRisk} Winter Inversion`,
    personalizedBrief: `Tailored for your ${profile.householdSize}-person ${profile.homeType.replace('_', ' ')} (${vulnLabels}) in ${telemetry.city}: shifting outdoor routines to ${telemetry.safeVentilationWindow.label} and tackling ${profile.cookingFuel === 'lpg_gas' ? 'gas-stove + indoor combustion' : 'indoor particle'} spikes can cut daily inhaled PM2.5 by ~${Math.min(68, Math.round((totalRoutineSavings / Math.max(baselineDose, 100)) * 100))}% (${totalRoutineSavings} µg/day).`,
    routine,
    swaps,
    iaqHacks,
    communityTemplates,
    dailyBaselineDoseUg: baselineDose,
  };
}
