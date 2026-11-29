import { NextResponse } from 'next/server';
import { DEFAULT_PROFILE } from '@shared/smogEngine';
import type { AirTelemetry, ChatMessage, HouseholdProfile } from '@shared/types';
import { answerFamilyAirQuestion } from '@/lib/geminiAssistant';
import { getAirTelemetry } from '@/lib/telemetryService';

interface ChatRequestBody {
  message?: string;
  history?: ChatMessage[];
  profile?: HouseholdProfile;
  telemetry?: AirTelemetry;
  apiKey?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ChatRequestBody;
    const message = body.message?.trim();
    if (!message) {
      return NextResponse.json(
        { error: 'Please provide a non-empty message.' },
        { status: 400 },
      );
    }

    const profile: HouseholdProfile = body.profile ?? DEFAULT_PROFILE;
    const telemetry: AirTelemetry =
      body.telemetry ??
      (await getAirTelemetry({
        locationId: profile.locationId,
        cityQuery: profile.customCityName,
      }));

    const response = await answerFamilyAirQuestion({
      message,
      history: body.history ?? [],
      telemetry,
      profile,
      apiKey: body.apiKey,
    });

    return NextResponse.json(response);
  } catch (error) {
    return NextResponse.json(
      {
        error: 'Unable to process assistant request.',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 400 },
    );
  }
}
