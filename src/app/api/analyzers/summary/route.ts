import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession } from '@/lib/auth';
import { getRuntimeStatusMap } from '@/lib/analyzerBridge';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const devices = await prisma.analyzerDevice.findMany({
      select: { id: true, isEnabled: true },
    });
    const runtime = getRuntimeStatusMap();
    const activeStates = new Set(['listening', 'connected', 'watching']);
    let onlineCount = 0;
    let enabledCount = 0;
    for (const d of devices) {
      if (d.isEnabled) enabledCount += 1;
      const rt = runtime[d.id];
      if (rt && activeStates.has(rt.state)) onlineCount += 1;
    }
    return NextResponse.json({
      total: devices.length,
      enabled: enabledCount,
      online: onlineCount,
    });
  } catch (error) {
    console.error('GET /api/analyzers/summary error:', error);
    return NextResponse.json({ error: 'Failed to load analyzer status' }, { status: 500 });
  }
}
