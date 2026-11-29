# PurePulse.Urban — Atmospheric Intelligence & Smog Navigator

> **Professional-grade GenAI assistant empowering families and urban communities to navigate severe air pollution and winter thermal smog.**

Built with **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS v4**, **Groq SDK (`llama-3.3-70b-versatile`)**, **Google Gemini (`@google/genai`)**, and **Open-Meteo Live Atmospheric Telemetry**.

---

## What Makes This Design Stand Out

Instead of generic dashboard templates, **PurePulse.Urban** uses an **Atmospheric HUD & Climate-Tech Glassmorphic Interface**:
- **Deep Space Obsidian Palette (`#0b0f17`)** with neon bioluminescent accents (Emerald `#10b981`, Teal `#14b8a6`, Rose `#f43f5e`, Amber `#f59e0b`).
- **Live 24-Hour Diurnal Dispersion Visualizer**: Real-time hourly PM2.5 tracking displaying the exact thermal-mixing window for safe ventilation and highlighting peak ground-inversion smog trapping.
- **Micro-Interactions & Interactive Simulators**:
  - **Circadian Action Protocol**: Hourly interactive check-offs that calculate avoided inhaled particulate mass (`µg PM2.5`) and tailpipe CO₂e reductions in real time.
  - **Causal Impact What-If Lab**: Simulates both personal biological benefits (equivalent cigarettes avoided, % indoor drop) and 100-home community multipliers.
  - **Single-Zone Mass-Balance Room Physics Simulator**: Models physical room volume, building leakiness factor, active indoor particulate sources (unvented gas cooking, dry sweeping, incense), and filtration interventions (wet mopping, draft seals, HEPA, and Corsi-Rosenthal MERV-13 cube).
  - **GenAI Conversational Intelligence & 1-Click Community Smog Action Kit**: WhatsApp & society group templates ready to copy with 1 click.

---

## Multi-Model GenAI Architecture

The assistant supports **ultra-fast Groq models**, **Google Gemini**, and a **Zero-API-Key Deterministic Fallback Engine**:

| Mode | Provider | Models | Description |
|---|---|---|---|
| **Groq Live** | Groq SDK (`groq-sdk`) | `llama-3.3-70b-versatile`, `llama-3.1-8b-instant`, `mixtral-8x7b-32768` | Sub-second ultra-low latency reasoning with automated multi-model failover. |
| **Gemini Live** | Google GenAI SDK (`@google/genai`) | `gemini-2.5-flash` | High-accuracy structured reasoning. |
| **Hybrid Physics** | Built-in | EPA 2024 Math + Single-Zone Mass Balance | 100% functional offline without any API keys. |

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Edit `.env.local`:
```env
# Groq API Key (Recommended for ultra-fast response)
GROQ_API_KEY=gsk_your_groq_api_key_here
GROQ_MODEL=llama-3.3-70b-versatile

# Google Gemini API Key (Optional alternative)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```

*(Note: You can also paste your `gsk_...` or `AIza...` key directly in the **"Lifestyle & AI"** modal in the UI at runtime.)*

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Verification & Testing
```bash
# Typecheck
npm run typecheck

# Run unit, integration, and UI tests
npm test

# Build production bundle with Turbopack
npm run build
```
All 11 unit & integration tests pass with 0 TypeScript errors and clean production compilation.
