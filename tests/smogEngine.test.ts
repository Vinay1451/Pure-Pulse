import { describe, expect, it } from 'vitest';
import {
  CITY_PRESETS,
  DEFAULT_PROFILE,
  aqiToCategory,
  buildDeterministicAssistantPlan,
  buildHourlyWinterCurve,
  buildSimulatedTelemetry,
  computeBaselineDailyDoseUg,
  computeInversionRisk,
  findSafeVentilationWindow,
  generateCommunityTemplates,
  generateIaqHacks,
  generatePersonalizedRoutine,
  generatePersonalizedSwaps,
  pm25ToUsAqi,
  simulateRoomIaq,
} from '@shared/smogEngine';

describe('PurePulse Environmental Smog Engine & Atmospheric Physics', () => {
  it('covers all US EPA 2024 breakpoints and category mappings', () => {
    // Good (0-50 AQI)
    expect(pm25ToUsAqi(5.0)).toBeLessThanOrEqual(50);
    expect(aqiToCategory(30)).toBe('Good');

    // Moderate (51-100 AQI)
    expect(pm25ToUsAqi(20.0)).toBeGreaterThan(50);
    expect(pm25ToUsAqi(20.0)).toBeLessThanOrEqual(100);
    expect(aqiToCategory(75)).toBe('Moderate');

    // Unhealthy for Sensitive Groups (101-150 AQI)
    expect(pm25ToUsAqi(45.0)).toBeGreaterThan(100);
    expect(pm25ToUsAqi(45.0)).toBeLessThanOrEqual(150);
    expect(aqiToCategory(125)).toBe('Unhealthy for Sensitive Groups');

    // Unhealthy (151-200 AQI)
    expect(pm25ToUsAqi(80.0)).toBeGreaterThan(150);
    expect(pm25ToUsAqi(80.0)).toBeLessThanOrEqual(200);
    expect(aqiToCategory(175)).toBe('Unhealthy');

    // Very Unhealthy (201-300 AQI)
    expect(pm25ToUsAqi(180.0)).toBeGreaterThan(200);
    expect(pm25ToUsAqi(180.0)).toBeLessThanOrEqual(300);
    expect(aqiToCategory(250)).toBe('Very Unhealthy');

    // Hazardous (301-500 AQI)
    expect(pm25ToUsAqi(350.0)).toBeGreaterThan(300);
    expect(aqiToCategory(350)).toBe('Hazardous');

    // Extreme cap
    expect(pm25ToUsAqi(600.0)).toBe(500);
  });

  it('computes thermal inversion risk levels from particulate mass and wind shear', () => {
    expect(computeInversionRisk(220, 4, 85)).toBe('Severe');
    expect(computeInversionRisk(120, 5, 80)).toBe('High');
    expect(computeInversionRisk(45, 7, 50)).toBe('Moderate');
    expect(computeInversionRisk(15, 15, 40)).toBe('Low');
  });

  it('validates city presets data integrity and geographic metadata', () => {
    expect(CITY_PRESETS.length).toBeGreaterThanOrEqual(6);
    for (const city of CITY_PRESETS) {
      expect(city.locationId).toBeTruthy();
      expect(city.city).toBeTruthy();
      expect(city.defaultWinterPm25).toBeGreaterThan(0);
      expect(city.latitude).toBeDefined();
      expect(city.longitude).toBeDefined();
    }
  });

  it('identifies the midday thermal-mixing safe ventilation window', () => {
    const hourly = buildHourlyWinterCurve(220, 6);
    expect(hourly).toHaveLength(24);
    const window = findSafeVentilationWindow(hourly);
    expect(window.startHour).toBeGreaterThanOrEqual(11);
    expect(window.startHour).toBeLessThanOrEqual(14);
    expect(window.minPm25).toBeLessThan(220);
    expect(window.label).toBeTruthy();
    expect(window.guidance).toBeTruthy();
  });

  it('tailors swaps, routine and inhaled dose to household vulnerabilities and fuels', () => {
    const telemetry = buildSimulatedTelemetry('delhi-anand-vihar');
    const biomassProfile = {
      ...DEFAULT_PROFILE,
      cookingFuel: 'biomass_wood' as const,
      commuteMode: 'work_from_home' as const,
      hasHepaPurifier: true,
    };

    const swaps = generatePersonalizedSwaps(telemetry, biomassProfile);
    expect(swaps[0].id).toBe('swap-induction-kettle');
    expect(swaps[0].directImpact.personalPm25ReductionUgPerDay).toBeGreaterThan(100);

    const routine = generatePersonalizedRoutine(telemetry, biomassProfile);
    expect(routine).toHaveLength(4);
    expect(routine[0].period).toBe('morning');
    expect(routine[1].period).toBe('midday');
    expect(routine[2].period).toBe('evening');
    expect(routine[3].period).toBe('night');

    const templates = generateCommunityTemplates(telemetry, biomassProfile);
    expect(templates.length).toBeGreaterThanOrEqual(3);

    const highDose = computeBaselineDailyDoseUg(telemetry, DEFAULT_PROFILE);
    const protectedDose = computeBaselineDailyDoseUg(telemetry, {
      ...DEFAULT_PROFILE,
      cookingFuel: 'induction_electric',
      hasHepaPurifier: true,
      commuteMode: 'work_from_home',
      outdoorExerciseHabit: 'indoor_gym',
      indoorCombustionHabits: [],
    });
    expect(protectedDose).toBeLessThan(highDose);

    const plan = buildDeterministicAssistantPlan(telemetry, DEFAULT_PROFILE);
    expect(plan.routine).toHaveLength(4);
    expect(plan.communityTemplates.length).toBeGreaterThanOrEqual(3);
    expect(plan.headlineAlert).toContain('AQI');
  });

  it('generates practical IAQ hacks across all tiers', () => {
    const telemetry = buildSimulatedTelemetry('delhi-anand-vihar');
    const hacks = generateIaqHacks(telemetry, DEFAULT_PROFILE);
    expect(hacks.some((h) => h.tier === 'zero_cost')).toBe(true);
    expect(hacks.some((h) => h.tier === 'diy_low_cost')).toBe(true);
    expect(hacks.some((h) => h.tier === 'smart_upgrade')).toBe(true);
  });

  it('simulates indoor PM2.5 mass-balance reduction accurately with IAQ hacks', () => {
    const unmitigated = simulateRoomIaq({
      outdoorPm25: 250,
      roomAreaSqM: 22,
      ceilingHeightM: 2.9,
      buildingLeakiness: 'drafty',
      activeSources: {
        gasCookingNoExhaust: true,
        incenseOrCandles: true,
        drySweeping: true,
        keroseneOrWoodHeat: false,
      },
      activeMitigations: {
        sealedDrafts: false,
        hepaPurifier: false,
        corsiRosenthalBox: false,
        kitchenExhaustAndLid: false,
        wetMopping: false,
        middayVentOnly: false,
      },
    });

    const mitigated = simulateRoomIaq({
      outdoorPm25: 250,
      roomAreaSqM: 22,
      ceilingHeightM: 2.9,
      buildingLeakiness: 'drafty',
      activeSources: {
        gasCookingNoExhaust: true,
        incenseOrCandles: true,
        drySweeping: true,
        keroseneOrWoodHeat: false,
      },
      activeMitigations: {
        sealedDrafts: true,
        hepaPurifier: false,
        corsiRosenthalBox: true,
        kitchenExhaustAndLid: true,
        wetMopping: true,
        middayVentOnly: true,
      },
    });

    expect(mitigated.mitigatedIndoorPm25).toBeLessThan(unmitigated.baselineIndoorPm25);
    expect(mitigated.reductionPct).toBeGreaterThan(60);
    expect(mitigated.effectiveCadrM3PerHr).toBe(420);
    expect(mitigated.breakdown.length).toBeGreaterThan(2);
  });
});
