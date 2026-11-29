export type AqiCategory =
  | 'Good'
  | 'Moderate'
  | 'Unhealthy for Sensitive Groups'
  | 'Unhealthy'
  | 'Very Unhealthy'
  | 'Hazardous';

export type InversionRisk = 'Low' | 'Moderate' | 'High' | 'Severe';

export interface HourlySmogPoint {
  hour: number;
  label: string;
  pm25: number;
  aqi: number;
  inversionLevel: 'Trapped' | 'Transition' | 'Dispersing';
}

export interface SafeVentilationWindow {
  startHour: number;
  endHour: number;
  label: string;
  minPm25: number;
  maxPm25: number;
  guidance: string;
}

export interface AirTelemetry {
  locationId: string;
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  source: 'open-meteo-live' | 'seasonal-simulation';
  updatedAt: string;
  aqi: number;
  category: AqiCategory;
  pm25: number;
  pm10: number;
  no2: number;
  co: number;
  o3: number;
  temperatureC: number;
  humidityPct: number;
  windSpeedKmh: number;
  inversionRisk: InversionRisk;
  dominantPollutant: 'PM2.5' | 'PM10' | 'NO2' | 'O3';
  safeVentilationWindow: SafeVentilationWindow;
  hourlyForecast: HourlySmogPoint[];
  localContextNote: string;
}

export type Vulnerability =
  | 'children'
  | 'seniors'
  | 'asthma_copd'
  | 'pregnant'
  | 'pets';

export type CookingFuel = 'lpg_gas' | 'induction_electric' | 'biomass_wood';
export type HomeType = 'apartment' | 'independent_house';
export type VentilationType = 'cross_ventilation' | 'exhaust_only' | 'sealed_ac';
export type CommuteMode =
  | 'solo_car'
  | 'two_wheeler'
  | 'public_transit'
  | 'walk_cycle'
  | 'work_from_home';
export type SchoolRunMode = 'car_drop' | 'school_bus' | 'walk_scoot' | 'none';
export type ExerciseHabit = 'morning_run' | 'evening_walk' | 'indoor_gym' | 'none';
export type IndoorCombustionHabit =
  | 'incense_candles'
  | 'space_heater_fuel'
  | 'dry_sweeping'
  | 'open_frying';

export interface HouseholdProfile {
  locationId: string;
  customCityName?: string;
  householdSize: number;
  vulnerabilities: Vulnerability[];
  homeType: HomeType;
  cookingFuel: CookingFuel;
  ventilationType: VentilationType;
  hasHepaPurifier: boolean;
  hasBoxFanDiy: boolean;
  commuteMode: CommuteMode;
  schoolRunMode: SchoolRunMode;
  outdoorExerciseHabit: ExerciseHabit;
  indoorCombustionHabits: IndoorCombustionHabit[];
}

export interface DailyRoutineBlock {
  id: string;
  timeWindow: string;
  period: 'morning' | 'midday' | 'evening' | 'night';
  title: string;
  riskLevel: 'High Risk' | 'Caution' | 'Optimal Window' | 'Protected';
  recommendedAction: string;
  insteadOf: string;
  directImpactSummary: string;
  pm25SavedUg: number;
  emissionSavedGCo2: number;
  tailoredReason: string;
}

export interface DirectImpactMetrics {
  personalPm25ReductionUgPerDay: number;
  indoorPm25DropPct: number;
  equivalentCigarettesAvoidedPerWeek: number;
  co2eSavedKgPerMonth: number;
  primaryPm25PreventedMgPerDay: number;
  neighborhoodScale100Homes: string;
  whyItWorks: string;
}

export interface SustainableSwap {
  id: string;
  category: 'commute' | 'cooking' | 'indoor_habits' | 'community';
  title: string;
  currentHabit: string;
  sustainableAlternative: string;
  costLevel: 'Free' | 'Low Cost' | 'Moderate';
  difficulty: 'Easy' | 'Medium' | 'Community Effort';
  relevanceScore: number;
  recommendedReason: string;
  directImpact: DirectImpactMetrics;
}

export interface IaqHack {
  id: string;
  tier: 'zero_cost' | 'diy_low_cost' | 'smart_upgrade';
  title: string;
  timeToImplement: string;
  costEstimate: string;
  estimatedIndoorDropPct: number;
  summary: string;
  steps: string[];
  scienceNote: string;
  cautionNote?: string;
}

export interface RoomIaqInput {
  outdoorPm25: number;
  roomAreaSqM: number;
  ceilingHeightM: number;
  buildingLeakiness: 'tight' | 'average' | 'drafty';
  activeSources: {
    gasCookingNoExhaust: boolean;
    incenseOrCandles: boolean;
    drySweeping: boolean;
    keroseneOrWoodHeat: boolean;
  };
  activeMitigations: {
    sealedDrafts: boolean;
    hepaPurifier: boolean;
    corsiRosenthalBox: boolean;
    kitchenExhaustAndLid: boolean;
    wetMopping: boolean;
    middayVentOnly: boolean;
  };
}

export interface RoomIaqContribution {
  label: string;
  deltaUg: number;
  type: 'baseline' | 'source' | 'mitigation';
}

export interface RoomIaqResult {
  baselineIndoorPm25: number;
  mitigatedIndoorPm25: number;
  reductionPct: number;
  outdoorInfiltrationFactor: number;
  effectiveCadrM3PerHr: number;
  whoGuidelineRatio: number;
  statusLabel: AqiCategory;
  breakdown: RoomIaqContribution[];
  explanation: string;
}

export interface CommunityTemplate {
  id: string;
  audience: string;
  title: string;
  channel: 'WhatsApp / Society Group' | 'School Parent Pod' | 'Neighbor Doorstep';
  message: string;
  expectedCommunityImpact: string;
}

export interface AssistantPlanResponse {
  mode: 'groq-live' | 'gemini-live' | 'smart-simulation';
  modelUsed: string;
  headlineAlert: string;
  personalizedBrief: string;
  routine: DailyRoutineBlock[];
  swaps: SustainableSwap[];
  iaqHacks: IaqHack[];
  communityTemplates: CommunityTemplate[];
  dailyBaselineDoseUg: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ChatResponse {
  mode: 'groq-live' | 'gemini-live' | 'smart-simulation';
  modelUsed: string;
  reply: string;
  impactCallout: string;
  suggestedFollowUps: string[];
}

export interface CityPreset {
  locationId: string;
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  defaultWinterPm25: number;
  defaultPm10: number;
  defaultNo2: number;
  defaultTempC: number;
  defaultHumidity: number;
  defaultWindKmh: number;
  localContextNote: string;
}
