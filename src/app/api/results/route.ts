import path from 'path';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { triggerBackgroundAutoUploadReport } from '@/lib/autoReportDrive';
import { BACKUP_SETTING_KEYS, getBackupSettingsMap } from '@/lib/backupService';
import { getPatientReportDriveStatus } from '@/lib/googleDriveBackup';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId, results } = body;

    if (!orderId || !results || !Array.isArray(results)) {
      return NextResponse.json(
        { error: 'orderId and results array are required' },
        { status: 400 }
      );
    }

    const validResults = results.filter(
      (r: any) =>
        r &&
        r.testDefinitionId &&
        r.resultValue !== undefined &&
        r.resultValue !== null &&
        r.resultValue !== ''
    );

    const existingResults = await prisma.testResult.findMany({
      where: { orderId },
      select: { id: true, testDefinitionId: true },
    });
    const existingByTestId = new Map(existingResults.map((r) => [r.testDefinitionId, r.id]));

    const ops = validResults.map((r: any) => {
      const parsedNumeric =
        r.numericValue !== undefined &&
        r.numericValue !== '' &&
        !Number.isNaN(parseFloat(r.numericValue))
          ? parseFloat(r.numericValue)
          : null;
      const existingId = existingByTestId.get(r.testDefinitionId);

      if (existingId) {
        return prisma.testResult.update({
          where: { id: existingId },
          data: {
            resultValue: String(r.resultValue),
            numericValue: parsedNumeric,
            flag: r.flag || 'normal',
            comment: r.comment || null,
          },
        });
      }

      return prisma.testResult.create({
        data: {
          orderId,
          testDefinitionId: r.testDefinitionId,
          resultValue: String(r.resultValue),
          numericValue: parsedNumeric,
          flag: r.flag || 'normal',
          comment: r.comment || null,
        },
      });
    });

    await prisma.$transaction([
      ...ops,
      prisma.orderTest.updateMany({
        where: { orderId },
        data: { status: 'completed' },
      }),
      prisma.order.update({
        where: { id: orderId },
        data: {
          status: 'completed',
          completedAt: new Date(),
        },
      }),
    ]);

    const [driveStatus, backupMap] = await Promise.all([
      getPatientReportDriveStatus(orderId),
      getBackupSettingsMap(),
    ]);
    const mirrorDir = backupMap[BACKUP_SETTING_KEYS.LOCAL_MIRROR_DIR]?.trim() || '';
    const hasMirror = Boolean(mirrorDir && path.isAbsolute(mirrorDir));
    const urlPort = new URL(request.url).port;
    const targetPort =
      urlPort && urlPort !== '3443' ? urlPort : process.env.PORT || '3000';

    if ((driveStatus.googleConnected || hasMirror) && validResults.length > 0) {
      triggerBackgroundAutoUploadReport(orderId, targetPort);
    }

    return NextResponse.json({
      success: true,
      count: validResults.length,
      driveAutoSync:
        driveStatus.googleConnected && validResults.length > 0
          ? 'queued'
          : hasMirror && validResults.length > 0
          ? 'local_mirror_queued'
          : 'not_linked',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
