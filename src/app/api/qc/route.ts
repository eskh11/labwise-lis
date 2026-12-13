import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession, requireRoleSession } from '@/lib/auth';

export async function GET(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { searchParams } = new URL(request.url);
    const testId = searchParams.get('testId');
    const analyzer = searchParams.get('analyzer');

    const where: any = {};
    if (testId) where.testDefinitionId = testId;
    if (analyzer) where.analyzerName = analyzer;

    const records = await prisma.qCRecord.findMany({
      where,
      include: {
        testDefinition: true,
      },
      orderBy: { recordedAt: 'asc' },
    });

    return NextResponse.json(records);
  } catch (error: any) {
    console.error('Error fetching QC records:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireRoleSession(['doctor', 'technician']);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json();
    const {
      testDefinitionId,
      analyzerName,
      lotNumber,
      level,
      targetMean,
      targetSD,
      measuredValue,
      comment,
    } = body;

    if (!testDefinitionId || targetMean === undefined || targetSD === undefined || measuredValue === undefined) {
      return NextResponse.json(
        { error: 'testDefinitionId, targetMean, targetSD, and measuredValue are required' },
        { status: 400 }
      );
    }

    const mean = parseFloat(targetMean);
    const sd = parseFloat(targetSD) || 1;
    const value = parseFloat(measuredValue);
    const deviationSD = Number(((value - mean) / sd).toFixed(2));

    // Westgard Rules Evaluation:
    // |deviation| <= 2 -> Accepted (in 2SD control)
    // 2 < |deviation| <= 3 -> Warning (1:2s warning rule)
    // |deviation| > 3 -> Rejected (1:3s out of control rule)
    let status = 'accepted';
    if (Math.abs(deviationSD) > 3) {
      status = 'rejected';
    } else if (Math.abs(deviationSD) > 2) {
      status = 'warning';
    }

    const record = await prisma.qCRecord.create({
      data: {
        testDefinitionId,
        analyzerName: analyzerName || 'Cobas c311',
        lotNumber: lotNumber || 'QC-LOT-2026',
        level: parseInt(level) || 1,
        targetMean: mean,
        targetSD: sd,
        measuredValue: value,
        deviationSD,
        status,
        comment: comment || null,
      },
      include: {
        testDefinition: true,
      },
    });

    return NextResponse.json(record, { status: 201 });
  } catch (error: any) {
    console.error('Error saving QC record:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
