import { NextResponse } from 'next/server';

export async function GET() {
  const groqConfigured = Boolean(process.env.GROQ_API_KEY?.trim());
  const geminiConfigured = Boolean(
    process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim(),
  );
  return NextResponse.json({
    status: 'ok',
    service: 'purepulse-urban',
    groqEnvConfigured: groqConfigured,
    geminiEnvConfigured: geminiConfigured,
    activeProvider: groqConfigured ? 'groq' : geminiConfigured ? 'gemini' : 'simulation',
    timestamp: new Date().toISOString(),
  });
}
