'use client';

import { useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Megaphone,
  Send,
  Sparkles,
  User,
  Zap,
} from 'lucide-react';
import type {
  AirTelemetry,
  ChatMessage,
  ChatResponse,
  CommunityTemplate,
  HouseholdProfile,
} from '@shared/types';

interface GeminiAssistantPanelProps {
  telemetry: AirTelemetry;
  profile: HouseholdProfile;
  communityTemplates: CommunityTemplate[];
  apiKey: string;
}

const STARTER_PROMPTS = [
  'Is it safe for my family to go outside around 4 PM today, and why?',
  'We do not have a HEPA purifier and AQI is high — what can we do in 20 minutes?',
  'Explain the direct health and carbon impact if 50 homes in our apartment switch cooking & carpools.',
  'Draft a short winter smog action checklist for seniors and school children in our neighborhood.',
];

export function GeminiAssistantPanel({
  telemetry,
  profile,
  communityTemplates,
  apiKey,
}: GeminiAssistantPanelProps) {
  const [messages, setMessages] = useState<Array<ChatMessage & { impactCallout?: string }>>([
    {
      role: 'assistant',
      timestamp: new Date().toISOString(),
      content: `Welcome to **PurePulse Urban**. Grounded in **${telemetry.city}** telemetry (PM2.5: **${telemetry.pm25} µg/m³**, AQI **${telemetry.aqi}**). Ask me about safe ventilation windows, aerosol mass-balance in your home, low-emission commutes, or community outreach!`,
      impactCallout: `Optimal thermal-mixing air exchange is today at ${telemetry.safeVentilationWindow.label} (~${telemetry.safeVentilationWindow.minPm25} µg/m³).`,
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [engineMeta, setEngineMeta] = useState<{
    mode: ChatResponse['mode'];
    modelUsed: string;
  }>({
    mode: apiKey ? 'groq-live' : 'smart-simulation',
    modelUsed: apiKey ? 'Groq Llama 3.3 70B' : 'PurePulse Hybrid Environmental Engine v1',
  });
  const [followUps, setFollowUps] = useState<string[]>(STARTER_PROMPTS.slice(0, 3));
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
            timestamp: m.timestamp,
          })),
          telemetry,
          profile,
          apiKey: apiKey || undefined,
        }),
      });

      const data = (await response.json()) as ChatResponse;
      setEngineMeta({ mode: data.mode, modelUsed: data.modelUsed });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          impactCallout: data.impactCallout,
          timestamp: new Date().toISOString(),
        },
      ]);
      if (data.suggestedFollowUps?.length) {
        setFollowUps(data.suggestedFollowUps);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            'Unable to reach the assistant endpoint right now. Meanwhile, keep windows sealed until your midday mixing window and run kitchen exhaust before cooking.',
          impactCallout:
            'Sealing morning drafts + damp mopping cuts indoor particle exposure by ~35%.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (template: CommunityTemplate) => {
    try {
      await navigator.clipboard.writeText(template.message);
      setCopiedId(template.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Conversational Assistant */}
      <section
        aria-label="PurePulse GenAI Conversational Assistant"
        className="premium-card relative flex flex-col justify-between overflow-hidden rounded-2xl lg:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                PurePulse Conversational Intelligence
              </h3>
              <p className="text-xs text-slate-500">
                Grounded in {telemetry.city} atmospheric data &amp; your household profile
              </p>
            </div>
          </div>

          <span
            className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${
              engineMeta.mode === 'groq-live'
                ? 'border-orange-200 bg-orange-50 text-orange-800'
                : engineMeta.mode === 'gemini-live'
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            {engineMeta.mode === 'groq-live'
              ? `⚡ Groq Live • ${engineMeta.modelUsed}`
              : engineMeta.mode === 'gemini-live'
                ? `✦ Gemini Live • ${engineMeta.modelUsed}`
                : engineMeta.modelUsed}
          </span>
        </div>

        {/* Messages Feed */}
        <div className="max-h-[460px] space-y-4 overflow-y-auto p-6">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                  msg.role === 'user'
                    ? 'bg-slate-800 text-white'
                    : 'bg-teal-50 border border-teal-200 text-teal-800'
                }`}
              >
                {msg.role === 'user' ? (
                  <User className="h-4 w-4" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
              </div>

              <div
                className={`max-w-[85%] space-y-2 rounded-2xl p-4 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-slate-900 text-white font-medium'
                    : 'border border-slate-200 bg-slate-50/70 text-slate-800'
                }`}
              >
                <div className="whitespace-pre-line">{msg.content}</div>
                {msg.impactCallout && (
                  <div className="rounded-xl border border-teal-200 bg-teal-50 p-2.5 text-[11px] font-semibold text-teal-900">
                    <strong>Direct Impact Takeaway: </strong>
                    {msg.impactCallout}
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-teal-700">
              <Zap className="h-4 w-4 animate-bounce" />
              <span>Analyzing atmospheric chemistry &amp; generating verified guidance...</span>
            </div>
          )}
        </div>

        {/* Follow-up Prompts & Input Bar */}
        <div className="space-y-3 border-t border-slate-100 bg-slate-50/50 p-4">
          <div className="flex flex-wrap gap-1.5">
            {followUps.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => void sendPrompt(q)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-left text-xs font-medium text-slate-600 transition hover:border-teal-400 hover:text-slate-900 disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendPrompt(input);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about outdoor safe hours, cooking smoke, school carpools, or DIY purifiers..."
              className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white transition hover:bg-teal-700 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Send
            </button>
          </form>
        </div>
      </section>

      {/* Right: Community Action Kit */}
      <section
        aria-label="Community Smog Action Kit"
        className="space-y-4 lg:col-span-5"
      >
        <div className="premium-card relative rounded-2xl p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Community Smog Action Kit
              </h3>
              <p className="text-xs text-slate-500">
                1-click copyable advisories for WhatsApp groups &amp; societies (AQI {telemetry.aqi})
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {communityTemplates.map((tmpl) => (
              <article
                key={tmpl.id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-slate-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                      {tmpl.channel} • {tmpl.audience}
                    </span>
                    <h4 className="mt-0.5 text-xs font-bold text-slate-900">
                      {tmpl.title}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(tmpl)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:border-slate-300"
                  >
                    {copiedId === tmpl.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-teal-600" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-slate-500" />
                        Copy
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-2.5 whitespace-pre-line rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700">
                  {tmpl.message}
                </p>

                <div className="mt-2 text-xs font-medium text-teal-800">
                  Impact: {tmpl.expectedCommunityImpact}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
