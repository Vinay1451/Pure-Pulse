import { buildDeterministicAssistantPlan, DEFAULT_PROFILE } from '@shared/smogEngine';
import { PurePulseDashboard } from '@/components/PurePulseDashboard';
import { getAirTelemetry } from '@/lib/telemetryService';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const telemetry = await getAirTelemetry({
    locationId: DEFAULT_PROFILE.locationId,
  });
  const initialPlan = buildDeterministicAssistantPlan(telemetry, DEFAULT_PROFILE);
  const envAiConfigured = Boolean(
    process.env.GROQ_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim(),
  );

  return (
    <PurePulseDashboard
      initialTelemetry={telemetry}
      initialPlan={initialPlan}
      envGeminiConfigured={envAiConfigured}
    />
  );
}
