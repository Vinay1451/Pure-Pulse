import { NextResponse } from 'next/server';
import { simulateRoomIaq } from '@shared/smogEngine';
import type { RoomIaqInput } from '@shared/types';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<RoomIaqInput>;
    const input: RoomIaqInput = {
      outdoorPm25: Number(body.outdoorPm25 ?? 220),
      roomAreaSqM: Number(body.roomAreaSqM ?? 22),
      ceilingHeightM: Number(body.ceilingHeightM ?? 2.9),
      buildingLeakiness: body.buildingLeakiness ?? 'average',
      activeSources: {
        gasCookingNoExhaust: Boolean(body.activeSources?.gasCookingNoExhaust ?? true),
        incenseOrCandles: Boolean(body.activeSources?.incenseOrCandles ?? false),
        drySweeping: Boolean(body.activeSources?.drySweeping ?? true),
        keroseneOrWoodHeat: Boolean(body.activeSources?.keroseneOrWoodHeat ?? false),
      },
      activeMitigations: {
        sealedDrafts: Boolean(body.activeMitigations?.sealedDrafts ?? true),
        hepaPurifier: Boolean(body.activeMitigations?.hepaPurifier ?? false),
        corsiRosenthalBox: Boolean(body.activeMitigations?.corsiRosenthalBox ?? false),
        kitchenExhaustAndLid: Boolean(body.activeMitigations?.kitchenExhaustAndLid ?? true),
        wetMopping: Boolean(body.activeMitigations?.wetMopping ?? true),
        middayVentOnly: Boolean(body.activeMitigations?.middayVentOnly ?? true),
      },
    };

    const result = simulateRoomIaq(input);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error: 'Invalid IAQ simulation payload.',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 400 },
    );
  }
}
