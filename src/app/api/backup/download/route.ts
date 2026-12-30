import fs from 'fs';
import path from 'path';
import { Readable } from 'node:stream';
import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import {
  createEphemeralSnapshotBuffer,
  getSafeBackupFilePath,
} from '@/lib/backupService';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const url = new URL(request.url);
    const live = url.searchParams.get('live') === '1';
    const requestedFile = url.searchParams.get('file') || '';

    if (live) {
      const { filename, buffer } = await createEphemeralSnapshotBuffer();
      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          'Content-Type': 'application/x-sqlite3',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Content-Length': String(buffer.length),
          'Cache-Control': 'no-store',
        },
      });
    }

    const safePath = getSafeBackupFilePath(requestedFile);
    if (!safePath || !fs.existsSync(safePath)) {
      return NextResponse.json(
        { error: 'ملف النسخة الاحتياطية غير موجود' },
        { status: 404 }
      );
    }

    const stat = fs.statSync(safePath);
    const safeName = path.basename(safePath);
    const nodeStream = fs.createReadStream(safePath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        'Content-Type': 'application/x-sqlite3',
        'Content-Disposition': `attachment; filename="${safeName}"`,
        'Content-Length': String(stat.size),
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('GET /api/backup/download error:', error);
    return NextResponse.json(
      { error: 'تعذر تحميل ملف النسخة الاحتياطية' },
      { status: 500 }
    );
  }
}
