import { NextResponse } from 'next/server';
import { getAirTelemetry } from '@/lib/telemetryService';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locationId = searchParams.get('locationId') ?? undefined;
  const city = searchParams.get('city') ?? undefined;
  const skipLive = searchParams.get('simulate') === '1';

  const telemetry = await getAirTelemetry({
    locationId,
    cityQuery: city,
    skipLiveFetch: skipLive,
  });

  return NextResponse.json(telemetry);
}
