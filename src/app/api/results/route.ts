import path from 'path';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireRoleSession } from '@/lib/auth';
import { triggerBackgroundAutoUploadReport } from '@/lib/autoReportDrive';
import { BACKUP_SETTING_KEYS, getBackupSettingsMap } from '@/lib/backupService';
import { getPatientReportDriveStatus } from '@/lib/googleDriveBackup';
import { hasEnteredResultValue } from '@/lib/reportHelpers';
import { getOrderPrintStatusSummary } from '@/lib/reportPrintStatus';

export async function POST(request: Request) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;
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
      (r: any) => r && r.testDefinitionId && hasEnteredResultValue(r.resultValue)
    );

    const existingResults = await prisma.testResult.findMany({
      where: { orderId },
      select: { id: true, testDefinitionId: true, resultValue: true, flag: true },
    });
    const existingByTestId = new Map(existingResults.map((r) => [r.testDefinitionId, r]));

    const clearedResultIds = results
      .filter(
        (r: any) =>
          r &&
          r.testDefinitionId &&
          !hasEnteredResultValue(r.resultValue) &&
          existingByTestId.has(r.testDefinitionId)
      )
      .map((r: any) => existingByTestId.get(r.testDefinitionId)!.id);

    const ops = validResults.map((r: any) => {
      const parsedNumeric =
        r.numericValue !== undefined &&
        r.numericValue !== '' &&
        !Number.isNaN(parseFloat(r.numericValue))
          ? parseFloat(r.numericValue)
          : null;
      const existing = existingByTestId.get(r.testDefinitionId);
      const nextVal = String(r.resultValue);
      const nextFlag = r.flag || 'normal';

      if (existing) {
        const valueChanged = existing.resultValue !== nextVal;
        const valueOrFlagChanged = valueChanged || existing.flag !== nextFlag;
        return prisma.testResult.update({
          where: { id: existing.id },
          data: {
            resultValue: nextVal,
            numericValue: parsedNumeric,
            flag: nextFlag,
            comment: r.comment || null,
            ...(valueOrFlagChanged
              ? { enteredAt: new Date(), alertNotifiedAt: null, alertNotifiedBy: null }
              : {}),
            ...(valueChanged
              ? { printedAt: null, printedBy: null, printedValue: null }
              : {}),
          },
        });
      }

      return prisma.testResult.create({
        data: {
          orderId,
          testDefinitionId: r.testDefinitionId,
          resultValue: nextVal,
          numericValue: parsedNumeric,
          flag: nextFlag,
          comment: r.comment || null,
        },
      });
    });

    const deleteClearedOp =
      clearedResultIds.length > 0
        ? [
            prisma.testResult.deleteMany({
              where: { id: { in: clearedResultIds } },
            }),
          ]
        : [];

    const hasRemainingResults =
      validResults.length > 0 ||
      existingResults.some((r) => !clearedResultIds.includes(r.id));

    const existingOrderTests = await prisma.orderTest.findMany({
      where: { orderId },
      select: { id: true, categoryId: true, testDefinitionId: true },
    });
    const wholeCategoryIds = new Set(
      existingOrderTests.filter((ot) => !ot.testDefinitionId).map((ot) => ot.categoryId)
    );
    const specificTestIds = new Set(
      existingOrderTests.map((ot) => ot.testDefinitionId).filter(Boolean) as string[]
    );
    const missingDefIds = validResults
      .map((r: any) => String(r.testDefinitionId))
      .filter((id: string) => !specificTestIds.has(id));
    const attachOrderTestOps: any[] = [];
    if (missingDefIds.length > 0) {
      const defs = await prisma.testDefinition.findMany({
        where: { id: { in: missingDefIds } },
        select: { id: true, categoryId: true },
      });
      for (const d of defs) {
        if (!wholeCategoryIds.has(d.categoryId) && !specificTestIds.has(d.id)) {
          specificTestIds.add(d.id);
          attachOrderTestOps.push(
            prisma.orderTest.create({
              data: {
                orderId,
                categoryId: d.categoryId,
                testDefinitionId: d.id,
                status: 'completed',
                price: 0,
              },
            })
          );
        }
      }
    }

    await prisma.$transaction([
      ...attachOrderTestOps,
      ...ops,
      ...deleteClearedOp,
      prisma.orderTest.updateMany({
        where: { orderId },
        data: { status: hasRemainingResults ? 'completed' : 'pending' },
      }),
      prisma.order.update({
        where: { id: orderId },
        data: hasRemainingResults
          ? {
              status: 'completed',
              completedAt: new Date(),
            }
          : {
              status: 'registered',
              completedAt: null,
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
    const httpsProxyPort = process.env.HTTPS_PORT || '3443';
    const targetPort =
      urlPort && urlPort !== httpsProxyPort ? urlPort : process.env.PORT || '3000';

    if ((driveStatus.googleConnected || hasMirror) && validResults.length > 0) {
      triggerBackgroundAutoUploadReport(orderId, targetPort);
    }

    const printSummary = await getOrderPrintStatusSummary(orderId);

    return NextResponse.json({
      success: true,
      printSummary,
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
