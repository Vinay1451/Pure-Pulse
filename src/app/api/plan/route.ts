import { NextResponse } from 'next/server';
import { DEFAULT_PROFILE } from '@shared/smogEngine';
import type { AirTelemetry, HouseholdProfile } from '@shared/types';
import { generateAssistantPlan } from '@/lib/geminiAssistant';
import { getAirTelemetry } from '@/lib/telemetryService';

interface PlanRequestBody {
  profile?: HouseholdProfile;
  telemetry?: AirTelemetry;
  apiKey?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as PlanRequestBody;
    const profile: HouseholdProfile = body.profile ?? DEFAULT_PROFILE;
    const telemetry: AirTelemetry =
      body.telemetry ??
      (await getAirTelemetry({
        locationId: profile.locationId,
        cityQuery: profile.customCityName,
      }));

    const plan = await generateAssistantPlan(telemetry, profile, body.apiKey);
    return NextResponse.json({ telemetry, plan });
  } catch (error) {
    return NextResponse.json(
      {
        error: 'Failed to generate personalized air quality plan.',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 400 },
    );
  }
}
