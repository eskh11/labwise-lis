import { NextResponse } from 'next/server';
import { verifyLicense } from '@/lib/license';

export const dynamic = 'force-dynamic';

export async function GET() {
  const status = verifyLicense();
  return NextResponse.json(
    {
      valid: status.valid,
      reason: status.reason,
      message: status.message,
      machineId: status.machineId,
      lab: status.lab ?? null,
      expiresAt: status.expiresAt ?? null,
    },
    { status: status.valid ? 200 : 403 }
  );
}
