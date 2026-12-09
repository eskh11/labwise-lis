import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import { getBackupPublicStatus } from '@/lib/backupService';
import { disconnectGoogleAccount } from '@/lib/googleDriveBackup';

export const dynamic = 'force-dynamic';

export async function POST() {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    await disconnectGoogleAccount();
    const status = await getBackupPublicStatus();
    return NextResponse.json({ ok: true, status });
  } catch (error: any) {
    console.error('POST /api/backup/google/disconnect error:', error);
    return NextResponse.json(
      { error: error?.message || 'تعذر فصل حساب Google' },
      { status: 500 }
    );
  }
}
