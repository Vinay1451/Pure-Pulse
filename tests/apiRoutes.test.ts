import { describe, expect, it } from 'vitest';
import { GET as getHealth } from '@/app/api/health/route';
import { GET as getTelemetry } from '@/app/api/telemetry/route';
import { POST as postPlan } from '@/app/api/plan/route';
import { POST as postChat } from '@/app/api/chat/route';
import { POST as postIaqSimulate } from '@/app/api/iaq-simulate/route';
import { buildSimulatedTelemetry, DEFAULT_PROFILE } from '@shared/smogEngine';
import { resolveAiProvider } from '@/lib/geminiAssistant';

describe('Next.js App Router API Endpoints & AI Provider Routing', () => {
  it('returns health and security status on GET /api/health', async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const data = (await res.json()) as { status: string; service: string; activeProvider: string };
    expect(data.status).toBe('ok');
    expect(data.service).toBe('purepulse-urban');
    expect(['groq', 'gemini', 'simulation']).toContain(data.activeProvider);
  });

  it('resolves Groq, Gemini, or Hybrid simulation cleanly based on key prefixes', () => {
    expect(resolveAiProvider('gsk_test_groq_key_12345').provider).toBe('groq');
    expect(resolveAiProvider('AIzaSyD_gemini_key_12345').provider).toBe('gemini');
    expect(resolveAiProvider(undefined).provider).toBe('simulation');
    expect(resolveAiProvider('').provider).toBe('simulation');
  });

  it('returns simulated telemetry cleanly on GET /api/telemetry?simulate=1', async () => {
    const req = new Request(
      'http://localhost:3000/api/telemetry?locationId=salt-lake-valley&simulate=1',
    );
    const res = await getTelemetry(req);
    expect(res.status).toBe(200);
    const data = (await res.json()) as { locationId: string; hourlyForecast: unknown[]; category: string };
    expect(data.locationId).toBe('salt-lake-valley');
    expect(data.hourlyForecast).toHaveLength(24);
    expect(data.category).toBeTruthy();
  });

  it('generates personalized plan on POST /api/plan', async () => {
    const telemetry = buildSimulatedTelemetry('delhi-anand-vihar');
    const req = new Request('http://localhost:3000/api/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile: DEFAULT_PROFILE, telemetry }),
    });
    const res = await postPlan(req);
    expect(res.status).toBe(200);
    const payload = (await res.json()) as {
      plan: { routine: unknown[]; swaps: unknown[]; iaqHacks: unknown[]; headlineAlert: string };
    };
    expect(payload.plan.routine).toHaveLength(4);
    expect(payload.plan.swaps.length).toBeGreaterThanOrEqual(5);
    expect(payload.plan.iaqHacks.length).toBeGreaterThanOrEqual(4);
    expect(payload.plan.headlineAlert).toBeTruthy();
  });

  it('answers family air questions with direct impact callout on POST /api/chat', async () => {
    const telemetry = buildSimulatedTelemetry('delhi-anand-vihar');
    const req = new Request('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'We have no HEPA purifier — what indoor hacks work in 20 minutes?',
        telemetry,
        profile: DEFAULT_PROFILE,
      }),
    });
    const res = await postChat(req);
    expect(res.status).toBe(200);
    const payload = (await res.json()) as {
      reply: string;
      impactCallout: string;
      suggestedFollowUps: string[];
    };
    expect(payload.reply).toContain('New Delhi');
    expect(payload.impactCallout.length).toBeGreaterThan(15);
    expect(payload.suggestedFollowUps.length).toBeGreaterThan(0);
  });

  it('rejects empty or whitespace-only messages on POST /api/chat with 400', async () => {
    const req = new Request('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '   ' }),
    });
    const res = await postChat(req);
    expect(res.status).toBe(400);
    const err = (await res.json()) as { error: string };
    expect(err.error).toContain('non-empty message');
  });

  it('simulates room IAQ reductions on POST /api/iaq-simulate', async () => {
    const req = new Request('http://localhost:3000/api/iaq-simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        outdoorPm25: 240,
        roomAreaSqM: 20,
        ceilingHeightM: 2.8,
        buildingLeakiness: 'average',
        activeMitigations: {
          sealedDrafts: true,
          corsiRosenthalBox: true,
          kitchenExhaustAndLid: true,
          wetMopping: true,
          middayVentOnly: true,
          hepaPurifier: false,
        },
      }),
    });
    const res = await postIaqSimulate(req);
    expect(res.status).toBe(200);
    const payload = (await res.json()) as { reductionPct: number; effectiveCadrM3PerHr: number };
    expect(payload.reductionPct).toBeGreaterThan(50);
    expect(payload.effectiveCadrM3PerHr).toBe(420);
  });
});
