import {
  aqiToCategory,
  buildSimulatedTelemetry,
  CITY_PRESETS,
  computeInversionRisk,
  findSafeVentilationWindow,
  pm25ToUsAqi,
} from '@shared/smogEngine';
import type { AirTelemetry, HourlySmogPoint } from '@shared/types';

interface CacheEntry {
  expiresAt: number;
  data: AirTelemetry;
}

const TELEMETRY_CACHE = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 5 * 60 * 1000;

function formatHourLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return '12 AM';
  if (h === 12) return '12 PM';
  return h < 12 ? `${h} AM` : `${h - 12} PM`;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 4500): Promise<T> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${url}`);
  }
  return (await response.json()) as T;
}

interface GeocodingResponse {
  results?: Array<{
    name: string;
    admin1?: string;
    country?: string;
    latitude: number;
    longitude: number;
  }>;
}

interface OpenMeteoAirResponse {
  current?: {
    us_aqi?: number;
    pm2_5?: number;
    pm10?: number;
    nitrogen_dioxide?: number;
    carbon_monoxide?: number;
    ozone?: number;
  };
  hourly?: {
    time?: string[];
    pm2_5?: Array<number | null>;
    us_aqi?: Array<number | null>;
  };
}

interface OpenMeteoWeatherResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
  };
}

export async function getAirTelemetry(params: {
  locationId?: string;
  cityQuery?: string;
  skipLiveFetch?: boolean;
}): Promise<AirTelemetry> {
  const locationId = params.locationId || CITY_PRESETS[0].locationId;
  const cityQuery = params.cityQuery?.trim();
  const cacheKey = cityQuery ? `query:${cityQuery.toLowerCase()}` : `preset:${locationId}`;

  const cached = TELEMETRY_CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const preset =
    CITY_PRESETS.find((c) => c.locationId === locationId) ?? CITY_PRESETS[0];

  if (params.skipLiveFetch) {
    const sim = buildSimulatedTelemetry(preset.locationId, cityQuery);
    TELEMETRY_CACHE.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, data: sim });
    return sim;
  }

  try {
    let targetLat = preset.latitude;
    let targetLon = preset.longitude;
    let cityName = preset.city;
    let regionName = preset.region;
    let countryName = preset.country;
    let contextNote = preset.localContextNote;

    if (cityQuery) {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery)}&count=1&language=en&format=json`;
      const geo = await fetchJsonWithTimeout<GeocodingResponse>(geoUrl, 4000);
      const first = geo.results?.[0];
      if (first) {
        targetLat = first.latitude;
        targetLon = first.longitude;
        cityName = first.name;
        regionName = first.admin1 || first.country || 'Urban Airshed';
        countryName = first.country || '';
        contextNote = `Live atmospheric reading for ${first.name}${first.admin1 ? `, ${first.admin1}` : ''}. Morning and evening calm winds increase ground-level particulate accumulation.`;
      }
    }

    const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${targetLat}&longitude=${targetLon}&current=us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone&hourly=pm2_5,us_aqi&timezone=auto&forecast_days=1`;
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${targetLat}&longitude=${targetLon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=auto`;

    const [aqData, weatherData] = await Promise.all([
      fetchJsonWithTimeout<OpenMeteoAirResponse>(aqUrl, 4500),
      fetchJsonWithTimeout<OpenMeteoWeatherResponse>(weatherUrl, 4500),
    ]);

    const pm25 = Math.round((aqData.current?.pm2_5 ?? preset.defaultWinterPm25) * 10) / 10;
    const pm10 = Math.round((aqData.current?.pm10 ?? preset.defaultPm10) * 10) / 10;
    const no2 = Math.round((aqData.current?.nitrogen_dioxide ?? preset.defaultNo2) * 10) / 10;
    const co = Math.round(aqData.current?.carbon_monoxide ?? pm25 * 7.5);
    const o3 = Math.round(aqData.current?.ozone ?? 34);
    const aqi = Math.round(aqData.current?.us_aqi ?? pm25ToUsAqi(pm25));

    const tempC = Math.round((weatherData.current?.temperature_2m ?? preset.defaultTempC) * 10) / 10;
    const humidityPct = Math.round(weatherData.current?.relative_humidity_2m ?? preset.defaultHumidity);
    const windSpeedKmh = Math.round((weatherData.current?.wind_speed_10m ?? preset.defaultWindKmh) * 10) / 10;

    const rawHours = aqData.hourly?.time ?? [];
    const rawPm25 = aqData.hourly?.pm2_5 ?? [];
    const rawAqi = aqData.hourly?.us_aqi ?? [];

    const hourlyForecast: HourlySmogPoint[] =
      rawHours.length >= 12
        ? rawHours.slice(0, 24).map((_, hour) => {
            const hPm = Math.max(2, Math.round(rawPm25[hour] ?? pm25));
            const hAqi = Math.round(rawAqi[hour] ?? pm25ToUsAqi(hPm));
            const ratio = hPm / Math.max(10, pm25);
            const inversionLevel: HourlySmogPoint['inversionLevel'] =
              ratio >= 1.1 || (hour <= 9 && hPm > 45)
                ? 'Trapped'
                : ratio <= 0.82 || (hour >= 12 && hour <= 16)
                  ? 'Dispersing'
                  : 'Transition';
            return {
              hour,
              label: formatHourLabel(hour),
              pm25: hPm,
              aqi: hAqi,
              inversionLevel,
            };
          })
        : buildSimulatedTelemetry(preset.locationId, cityName).hourlyForecast;

    const dominantPollutant: AirTelemetry['dominantPollutant'] =
      pm25 >= 25 ? 'PM2.5' : no2 > pm10 ? 'NO2' : pm10 > 50 ? 'PM10' : 'O3';

    const result: AirTelemetry = {
      locationId: cityQuery ? `custom-${cityName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : preset.locationId,
      city: cityName,
      region: regionName,
      country: countryName,
      latitude: targetLat,
      longitude: targetLon,
      source: 'open-meteo-live',
      updatedAt: new Date().toISOString(),
      aqi,
      category: aqiToCategory(aqi),
      pm25,
      pm10,
      no2,
      co,
      o3,
      temperatureC: tempC,
      humidityPct,
      windSpeedKmh,
      inversionRisk: computeInversionRisk(pm25, windSpeedKmh, humidityPct),
      dominantPollutant,
      safeVentilationWindow: findSafeVentilationWindow(hourlyForecast),
      hourlyForecast,
      localContextNote: contextNote,
    };

    TELEMETRY_CACHE.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, data: result });
    return result;
  } catch {
    const fallback = buildSimulatedTelemetry(preset.locationId, cityQuery);
    TELEMETRY_CACHE.set(cacheKey, { expiresAt: Date.now() + 60_000, data: fallback });
    return fallback;
  }
}
