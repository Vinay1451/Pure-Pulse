import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  buildDeterministicAssistantPlan,
  buildSimulatedTelemetry,
  DEFAULT_PROFILE,
} from '@shared/smogEngine';
import { PurePulseDashboard } from '@/components/PurePulseDashboard';

describe('PurePulseDashboard Interactive UI', () => {
  it('renders telemetry, routine, swaps simulator, IAQ lab, and assistant tabs', () => {
    const telemetry = buildSimulatedTelemetry('delhi-anand-vihar');
    const plan = buildDeterministicAssistantPlan(telemetry, DEFAULT_PROFILE);

    render(
      <PurePulseDashboard
        initialTelemetry={telemetry}
        initialPlan={plan}
        envGeminiConfigured={false}
      />,
    );

    expect(screen.getAllByText(/PurePulse/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/New Delhi — Anand Vihar/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Personalized Circadian Action Plan/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Swaps & Verifiable Impact/i }));
    expect(screen.getByText(/Direct Atmospheric Impact Model/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Indoor IAQ Mass-Balance/i }));
    expect(
      screen.getByText(/Mass-Balance IAQ Physics Engine/i),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /AI Assistant & Community/i }));
    expect(screen.getByText(/PurePulse Conversational Intelligence/i)).toBeTruthy();
    expect(screen.getByText(/Community Smog Action Kit/i)).toBeTruthy();
  });
});
