import Groq from 'groq-sdk';
import { GoogleGenAI } from '@google/genai';
import {
  buildDeterministicAssistantPlan,
  generatePersonalizedSwaps,
  simulateRoomIaq,
} from '@shared/smogEngine';
import type {
  AirTelemetry,
  AssistantPlanResponse,
  ChatMessage,
  ChatResponse,
  DailyRoutineBlock,
  HouseholdProfile,
} from '@shared/types';

// Tested and actively supported Groq models
export const VERIFIED_GROQ_MODELS = [
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
  'mixtral-8x7b-32768',
  'gemma2-9b-it',
] as const;

export type VerifiedGroqModel = (typeof VERIFIED_GROQ_MODELS)[number];

interface ResolvedProviderKey {
  provider: 'groq' | 'gemini' | 'simulation';
  apiKey: string;
  model: string;
}

export function resolveAiProvider(userKey?: string): ResolvedProviderKey {
  const trimmed = userKey?.trim();

  // If user provided a key directly
  if (trimmed && trimmed.length > 5) {
    if (trimmed.startsWith('gsk_')) {
      return {
        provider: 'groq',
        apiKey: trimmed,
        model: process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile',
      };
    }
    if (trimmed.startsWith('AIza')) {
      return {
        provider: 'gemini',
        apiKey: trimmed,
        model: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
      };
    }
    // Default to Groq if key format starts with standard prefixes
    return {
      provider: 'groq',
      apiKey: trimmed,
      model: process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile',
    };
  }

  // Server Environment Variables
  const envGroq = process.env.GROQ_API_KEY?.trim();
  if (envGroq && envGroq.length > 5) {
    return {
      provider: 'groq',
      apiKey: envGroq,
      model: process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile',
    };
  }

  const envGemini = process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
  if (envGemini && envGemini.length > 5) {
    return {
      provider: 'gemini',
      apiKey: envGemini,
      model: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
    };
  }

  return {
    provider: 'simulation',
    apiKey: '',
    model: 'PurePulse Hybrid Environmental Engine v1',
  };
}

function parseJsonSafe<T>(raw: string | undefined): T | null {
  if (!raw) return null;
  try {
    const cleaned = raw
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '');
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

interface PlanOverlay {
  headlineAlert?: string;
  personalizedBrief?: string;
  routineOverrides?: Array<{
    id: string;
    title?: string;
    recommendedAction?: string;
    insteadOf?: string;
    directImpactSummary?: string;
    tailoredReason?: string;
  }>;
}

/**
 * Execute Groq completions with graceful fallback across active verified models
 */
async function callGroqChat(
  groq: Groq,
  primaryModel: string,
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  temperature = 0.3,
): Promise<string> {
  const modelsToTry = [
    primaryModel,
    ...VERIFIED_GROQ_MODELS.filter((m) => m !== primaryModel),
  ];

  let lastError: unknown = null;

  for (const model of modelsToTry) {
    try {
      const response = await groq.chat.completions.create({
        messages,
        model,
        response_format: { type: 'json_object' },
        temperature,
      });
      const content = response.choices[0]?.message?.content;
      if (content) return content;
    } catch (err) {
      lastError = err;
      console.warn(`Groq model ${model} failed, attempting next verified model...`);
    }
  }

  throw lastError ?? new Error('All Groq models failed');
}

export async function generateAssistantPlan(
  telemetry: AirTelemetry,
  profile: HouseholdProfile,
  explicitApiKey?: string,
): Promise<AssistantPlanResponse> {
  const basePlan = buildDeterministicAssistantPlan(telemetry, profile);
  const providerConfig = resolveAiProvider(explicitApiKey);

  if (providerConfig.provider === 'simulation') {
    return basePlan;
  }

  const prompt = [
    'You are PurePulse Urban, a practical, science-backed family & community environmental air-quality assistant.',
    `Current Air Telemetry: ${JSON.stringify({
      city: telemetry.city,
      aqi: telemetry.aqi,
      category: telemetry.category,
      pm25: telemetry.pm25,
      no2: telemetry.no2,
      windSpeedKmh: telemetry.windSpeedKmh,
      inversionRisk: telemetry.inversionRisk,
      safeVentilationWindow: telemetry.safeVentilationWindow,
      localContextNote: telemetry.localContextNote,
    })}`,
    `Household Profile: ${JSON.stringify(profile)}`,
    `Base Routine IDs: ${basePlan.routine.map((r) => `${r.id} (${r.timeWindow})`).join(', ')}`,
    'Return ONLY a valid JSON object with keys:',
    '- headlineAlert (concise 1-line status with numbers)',
    '- personalizedBrief (2-3 crisp sentences explaining today’s biggest risk, best safe window, and quantified health/emission leverage for this household)',
    '- routineOverrides (array of 4 objects matching those exact ids with improved title, recommendedAction, insteadOf, directImpactSummary, tailoredReason).',
  ].join('\n');

  try {
    let rawText = '';

    if (providerConfig.provider === 'groq') {
      const groq = new Groq({ apiKey: providerConfig.apiKey });
      rawText = await callGroqChat(
        groq,
        providerConfig.model,
        [
          {
            role: 'system',
            content: 'You are an environmental air-quality assistant. You must respond strictly in JSON format.',
          },
          { role: 'user', content: prompt },
        ],
        0.3,
      );
    } else {
      const ai = new GoogleGenAI({ apiKey: providerConfig.apiKey });
      const response = await ai.models.generateContent({
        model: providerConfig.model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.35,
        },
      });
      rawText = response.text || '';
    }

    const parsed = parseJsonSafe<PlanOverlay>(rawText);
    if (!parsed) {
      return basePlan;
    }

    const overrideMap = new Map(
      (parsed.routineOverrides ?? []).map((item) => [item.id, item]),
    );

    const mergedRoutine: DailyRoutineBlock[] = basePlan.routine.map((block) => {
      const ov = overrideMap.get(block.id);
      if (!ov) return block;
      return {
        ...block,
        title: ov.title?.trim() || block.title,
        recommendedAction: ov.recommendedAction?.trim() || block.recommendedAction,
        insteadOf: ov.insteadOf?.trim() || block.insteadOf,
        directImpactSummary: ov.directImpactSummary?.trim() || block.directImpactSummary,
        tailoredReason: ov.tailoredReason?.trim() || block.tailoredReason,
      };
    });

    return {
      ...basePlan,
      mode: providerConfig.provider === 'groq' ? 'groq-live' : 'gemini-live',
      modelUsed: `${providerConfig.provider.toUpperCase()} (${providerConfig.model})`,
      headlineAlert: parsed.headlineAlert?.trim() || basePlan.headlineAlert,
      personalizedBrief: parsed.personalizedBrief?.trim() || basePlan.personalizedBrief,
      routine: mergedRoutine,
    };
  } catch (err) {
    console.error('AI provider plan generation fallback to simulation:', err);
    return basePlan;
  }
}

function buildSmartSimulationChatReply(
  message: string,
  telemetry: AirTelemetry,
  profile: HouseholdProfile,
): ChatResponse {
  const q = message.toLowerCase();
  const win = telemetry.safeVentilationWindow;
  const swaps = generatePersonalizedSwaps(telemetry, profile);
  const topSwap = swaps[0];
  const vulnText =
    profile.vulnerabilities.length > 0
      ? profile.vulnerabilities.join(', ').replace(/_/g, ' ')
      : 'family members';

  if (
    q.includes('outside') ||
    q.includes('play') ||
    q.includes('4 pm') ||
    q.includes('run') ||
    q.includes('walk') ||
    q.includes('outdoor')
  ) {
    const fourPmPoint = telemetry.hourlyForecast.find((h) => h.hour === 16);
    const fourPmPm25 = fourPmPoint?.pm25 ?? Math.round(telemetry.pm25 * 0.78);
    const isSevere = fourPmPm25 > 120;

    return {
      mode: 'smart-simulation',
      modelUsed: 'PurePulse Hybrid Environmental Engine v1',
      reply: [
        `In **${telemetry.city}**, late afternoon around 4 PM sits right at the tail end of midday solar mixing (forecast ~**${fourPmPm25} µg/m³** PM2.5), before sunset cooling rebuilds the ground inversion after 5:30 PM.`,
        isSevere
          ? `Because your household includes **${vulnText}** and PM2.5 remains above 120 µg/m³, skip vigorous outdoor play/running at 4 PM. Keep high-energy activity indoors, or shift brief low-exertion outdoor errands strictly inside **${win.label}** (${win.minPm25}–${win.maxPm25} µg/m³) with fitted N95/KN95 masks.`
          : `For **${vulnText}**, **${win.label}** (${win.minPm25}–${win.maxPm25} µg/m³) is significantly safer than early morning (${telemetry.hourlyForecast[7]?.pm25 ?? telemetry.pm25} µg/m³). Keep outdoor time under 30–40 minutes and move back inside before 5 PM.`,
        `Direct science check: breathing rate rises 3–5× during active play or jogging, multiplying total lung particle deposition proportionally even when air looks only mildly hazy.`,
      ].join('\n\n'),
      impactCallout: `Shifting outdoor activity from peak morning/evening inversion into ${win.label} (or indoors) cuts inhaled PM2.5 dose by ~50–65% today.`,
      suggestedFollowUps: [
        'What indoor air hacks can we do right now without a purifier?',
        'How should we handle the school commute during morning smog?',
        'Give me a polite message to ask neighbors not to burn dry leaves.',
      ],
    };
  }

  if (
    q.includes('hepa') ||
    q.includes('purifier') ||
    q.includes('20 min') ||
    q.includes('indoor') ||
    q.includes('hack') ||
    q.includes('no purifier')
  ) {
    const roomPreview = simulateRoomIaq({
      outdoorPm25: telemetry.pm25,
      roomAreaSqM: 22,
      ceilingHeightM: 2.9,
      buildingLeakiness: 'average',
      activeSources: {
        gasCookingNoExhaust: profile.cookingFuel !== 'induction_electric',
        incenseOrCandles: profile.indoorCombustionHabits.includes('incense_candles'),
        drySweeping: profile.indoorCombustionHabits.includes('dry_sweeping'),
        keroseneOrWoodHeat: profile.indoorCombustionHabits.includes('space_heater_fuel'),
      },
      activeMitigations: {
        sealedDrafts: true,
        hepaPurifier: false,
        corsiRosenthalBox: false,
        kitchenExhaustAndLid: true,
        wetMopping: true,
        middayVentOnly: true,
      },
    });

    return {
      mode: 'smart-simulation',
      modelUsed: 'PurePulse Hybrid Environmental Engine v1',
      reply: [
        `Without a commercial HEPA purifier and with **${telemetry.pm25} µg/m³** outside in ${telemetry.city}, here is your highest-impact **20-minute zero-cost indoor rescue plan**:`,
        `1. **Stop infiltration (5 mins)**: Tuck slightly damp rolled cotton towels under front/balcony door gaps and latch leaky windows until **${win.label}**.\n2. **Eliminate internal spikes (5 mins)**: Pause incense/candles, cover cooking pots with lids, and turn on kitchen exhaust 3 minutes before lighting the stove.\n3. **Trap settled dust (10 mins)**: Wipe surfaces and mop floors with a **damp microfiber cloth** instead of a dry broom so settled smog dust is removed instead of resuspended.`,
        `In our indoor mass-balance model for a 22 m² bedroom, these $0 steps alone drop indoor PM2.5 from **${roomPreview.baselineIndoorPm25} µg/m³** down to **${roomPreview.mitigatedIndoorPm25} µg/m³** (-${roomPreview.reductionPct}%). Adding a DIY **$55 Corsi-Rosenthal MERV-13 box-fan cube** can push it down by ~68%+!`,
      ].join('\n\n'),
      impactCallout: `Zero-cost draft sealing + wet mopping + kitchen containment cuts room PM2.5 by ${roomPreview.reductionPct}% immediately.`,
      suggestedFollowUps: [
        'How do I build a DIY Corsi-Rosenthal MERV-13 box fan?',
        'Explain the impact if 50 homes in our apartment adopt these swaps.',
        'When is it actually safe to open windows for fresh air?',
      ],
    };
  }

  if (
    q.includes('community') ||
    q.includes('50 home') ||
    q.includes('100 home') ||
    q.includes('apartment') ||
    q.includes('neighborhood') ||
    q.includes('burn') ||
    q.includes('leaf') ||
    q.includes('carpool')
  ) {
    return {
      mode: 'smart-simulation',
      modelUsed: 'PurePulse Hybrid Environmental Engine v1',
      reply: [
        `When **50 neighboring households** in ${telemetry.city} coordinate low-emission swaps during winter inversion (wind today is only **${telemetry.windSpeedKmh} km/h**), local air quality changes noticeably at street and 1st–4th floor level:`,
        `• **Carpooling / cutting 50 cold-start solo commutes**: Prevents ~**4.8 tons CO₂e/month** and ~**21 g/day** of primary tailpipe soot right at school gates and residential driveways.\n• **Stopping 2 nightly leaf/garden fires**: Eliminates ~**3.7 g/day** of dense ground-hugging PM2.5 smoke that otherwise pools directly outside apartment windows.\n• **Kitchen exhaust + electric boiling swaps**: Avoids ~**1.4 tons CO₂e/month** and keeps indoor NO₂/PM2.5 spikes out of shared apartment shafts.`,
        `Tip: Use the copyable templates in the **Community Smog Action Kit** panel on the right — pairing empathy (e.g., offering guards electric kettles/thermals instead of wood fires) drives much higher adoption than complaints.`,
      ].join('\n\n'),
      impactCallout:
        '50 coordinated homes prevent >6.2 tons CO₂e/month and remove major hyper-local soot plumes around schools and ground floors.',
      suggestedFollowUps: [
        'Is it safe for my family to go outside around 4 PM today?',
        'Draft a short winter smog checklist for seniors and kids.',
        'What is our single highest-impact swap based on our profile?',
      ],
    };
  }

  return {
    mode: 'smart-simulation',
    modelUsed: 'PurePulse Hybrid Environmental Engine v1',
    reply: [
      `Based on **${telemetry.city}** conditions right now (**AQI ${telemetry.aqi} — ${telemetry.category}**, PM2.5 **${telemetry.pm25} µg/m³**, **${telemetry.inversionRisk}** thermal inversion risk) and your **${profile.householdSize}-person** household (${vulnText}):`,
      `• **Best timing**: Keep windows shut during morning/evening peaks and run a brief 15-minute cross-ventilation flush strictly during **${win.label}** (${win.minPm25} µg/m³).\n• **Top personalized swap**: **${topSwap.title}** — ${topSwap.recommendedReason}\n• **Why this directly matters**: ${topSwap.directImpact.whyItWorks}`,
      `Every household action compounds: adopting just your top 2 swaps reduces personal inhaled PM2.5 by ~**${topSwap.directImpact.personalPm25ReductionUgPerDay}+ µg/day** while cutting local primary soot.`,
    ].join('\n\n'),
    impactCallout: `Top swap cuts ~${topSwap.directImpact.personalPm25ReductionUgPerDay} µg PM2.5/day personally & ${topSwap.directImpact.co2eSavedKgPerMonth} kg CO₂e/month.`,
    suggestedFollowUps: [
      'Is it safe for my family to go outside around 4 PM today?',
      'We do not have a HEPA purifier — what indoor hacks work in 20 minutes?',
      'Explain the impact if 50 homes in our society join low-emission swaps.',
    ],
  };
}

interface GenericChatJson {
  reply?: string;
  impactCallout?: string;
  suggestedFollowUps?: string[];
}

export async function answerFamilyAirQuestion(params: {
  message: string;
  history: ChatMessage[];
  telemetry: AirTelemetry;
  profile: HouseholdProfile;
  apiKey?: string;
}): Promise<ChatResponse> {
  const providerConfig = resolveAiProvider(params.apiKey);
  if (providerConfig.provider === 'simulation') {
    return buildSmartSimulationChatReply(
      params.message,
      params.telemetry,
      params.profile,
    );
  }

  const recentHistory = params.history
    .slice(-6)
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join('\n');

  const prompt = [
    'You are PurePulse Urban, a warm, scientifically accurate GenAI assistant helping families and urban communities navigate severe air pollution and winter smog.',
    `Current Air Telemetry: ${JSON.stringify({
      city: params.telemetry.city,
      aqi: params.telemetry.aqi,
      category: params.telemetry.category,
      pm25: params.telemetry.pm25,
      pm10: params.telemetry.pm10,
      no2: params.telemetry.no2,
      windSpeedKmh: params.telemetry.windSpeedKmh,
      inversionRisk: params.telemetry.inversionRisk,
      safeVentilationWindow: params.telemetry.safeVentilationWindow,
    })}`,
    `Household Profile: ${JSON.stringify(params.profile)}`,
    recentHistory ? `Recent Conversation:\n${recentHistory}` : '',
    `User Question: ${params.message}`,
    'Guidelines: Be practical, tailored to their exact location/vulnerabilities/home setup, cite concrete numbers from their telemetry, clearly explain WHY each choice directly impacts personal health and community emissions, and keep tone empowering.',
    'Return ONLY valid JSON with keys: reply (string, concise clear paragraphs/bullets), impactCallout (1 sentence quantified direct impact takeaway), suggestedFollowUps (array of 3 short follow-up questions).',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    let rawText = '';

    if (providerConfig.provider === 'groq') {
      const groq = new Groq({ apiKey: providerConfig.apiKey });
      rawText = await callGroqChat(
        groq,
        providerConfig.model,
        [
          {
            role: 'system',
            content:
              'You are an environmental air-quality assistant. You must respond strictly in JSON format with keys: reply, impactCallout, suggestedFollowUps.',
          },
          { role: 'user', content: prompt },
        ],
        0.35,
      );
    } else {
      const ai = new GoogleGenAI({ apiKey: providerConfig.apiKey });
      const response = await ai.models.generateContent({
        model: providerConfig.model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      });
      rawText = response.text || '';
    }

    const parsed = parseJsonSafe<GenericChatJson>(rawText);
    if (!parsed?.reply) {
      return buildSmartSimulationChatReply(
        params.message,
        params.telemetry,
        params.profile,
      );
    }

    return {
      mode: providerConfig.provider === 'groq' ? 'groq-live' : 'gemini-live',
      modelUsed: `${providerConfig.provider.toUpperCase()} (${providerConfig.model})`,
      reply: parsed.reply,
      impactCallout:
        parsed.impactCallout ||
        `Prioritize ${params.telemetry.safeVentilationWindow.label} for fresh air and eliminate indoor combustion spikes.`,
      suggestedFollowUps:
        parsed.suggestedFollowUps?.slice(0, 3) ?? [
          'What indoor air hacks work without a HEPA purifier?',
          'How does our commute choice affect local smog today?',
        ],
    };
  } catch (err) {
    console.error('AI provider chat error, falling back to simulation:', err);
    return buildSmartSimulationChatReply(
      params.message,
      params.telemetry,
      params.profile,
    );
  }
}
