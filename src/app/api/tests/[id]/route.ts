import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminSession, requireAuthenticatedSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const test = await prisma.testDefinition.findUnique({
      where: { id: params.id },
      include: {
        category: true,
        referenceRanges: true,
      },
    });

    if (!test) {
      return NextResponse.json({ error: 'Test not found' }, { status: 404 });
    }

    return NextResponse.json(test);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const data = await request.json();

    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.nameAr !== undefined) updateData.nameAr = data.nameAr?.trim() || null;
    if (data.unit !== undefined) updateData.unit = data.unit?.trim() || '';
    if (data.price !== undefined) updateData.price = parseFloat(data.price) || 0;
    if (data.sampleType !== undefined) updateData.sampleType = data.sampleType.trim();
    if (data.defaultValues !== undefined) updateData.defaultValues = data.defaultValues?.trim() || null;
    if (data.interpretation !== undefined) updateData.interpretation = data.interpretation?.trim() || null;
    if (data.sortOrder !== undefined) updateData.sortOrder = parseInt(data.sortOrder, 10) || 0;
    if (data.isActive !== undefined) updateData.isActive = Boolean(data.isActive);

    const updatedTest = await prisma.testDefinition.update({
      where: { id: params.id },
      data: updateData,
      include: {
        category: true,
        referenceRanges: true,
      },
    });

    // Update reference ranges if full multi-rule array is supplied (RealLab Reference Setting Image 6)
    const unit = updateData.unit !== undefined ? updateData.unit : updatedTest.unit || '';

    if (Array.isArray(data.referenceRanges)) {
      await prisma.referenceRange.deleteMany({
        where: { testDefinitionId: updatedTest.id },
      });
      for (const r of data.referenceRanges) {
        const lowVal =
          r?.lowValue !== '' && r?.lowValue !== null && r?.lowValue !== undefined && !Number.isNaN(Number(r.lowValue))
            ? Number(r.lowValue)
            : null;
        const highVal =
          r?.highValue !== '' && r?.highValue !== null && r?.highValue !== undefined && !Number.isNaN(Number(r.highValue))
            ? Number(r.highValue)
            : null;
        const critLowVal =
          r?.criticalLow !== '' && r?.criticalLow !== null && r?.criticalLow !== undefined && !Number.isNaN(Number(r.criticalLow))
            ? Number(r.criticalLow)
            : null;
        const critHighVal =
          r?.criticalHigh !== '' && r?.criticalHigh !== null && r?.criticalHigh !== undefined && !Number.isNaN(Number(r.criticalHigh))
            ? Number(r.criticalHigh)
            : null;
        const normTxt = r?.normalText ? String(r.normalText).trim() : null;
        const dispTxt =
          String(r?.displayText || '').trim() ||
          normTxt ||
          (lowVal !== null || highVal !== null
            ? `${lowVal ?? '—'} - ${highVal ?? '—'} ${unit}`.trim()
            : '');
        if (!dispTxt) continue;
        await prisma.referenceRange.create({
          data: {
            testDefinitionId: updatedTest.id,
            gender: String(r?.gender || 'both'),
            ageMin: Number.isFinite(Number(r?.ageMin)) ? Number(r.ageMin) : 0,
            ageMax: Number.isFinite(Number(r?.ageMax)) ? Number(r.ageMax) : 120,
            ageUnit: String(r?.ageUnit || 'years'),
            lowValue: lowVal,
            highValue: highVal,
            criticalLow: critLowVal,
            criticalHigh: critHighVal,
            normalText: normTxt,
            displayText: dispTxt,
          },
        });
      }
    } else {
      // Backward-compatible single Male / Female / Both update

    // Handle Male Range
    if (data.refMaleLow !== undefined || data.refMaleHigh !== undefined) {
      const low = data.refMaleLow !== '' && data.refMaleLow !== null ? parseFloat(data.refMaleLow) : null;
      const high = data.refMaleHigh !== '' && data.refMaleHigh !== null ? parseFloat(data.refMaleHigh) : null;

      const existingMale = updatedTest.referenceRanges.find((r) => r.gender === 'male');
      if (low !== null || high !== null) {
        const displayText = `${low !== null ? low : '—'} - ${high !== null ? high : '—'} ${unit}`.trim();
        if (existingMale) {
          await prisma.referenceRange.update({
            where: { id: existingMale.id },
            data: { lowValue: low, highValue: high, displayText },
          });
        } else {
          await prisma.referenceRange.create({
            data: {
              testDefinitionId: updatedTest.id,
              gender: 'male',
              lowValue: low,
              highValue: high,
              displayText,
            },
          });
        }
      } else if (existingMale) {
        await prisma.referenceRange.delete({ where: { id: existingMale.id } });
      }
    }

    // Handle Female Range
    if (data.refFemaleLow !== undefined || data.refFemaleHigh !== undefined) {
      const low = data.refFemaleLow !== '' && data.refFemaleLow !== null ? parseFloat(data.refFemaleLow) : null;
      const high = data.refFemaleHigh !== '' && data.refFemaleHigh !== null ? parseFloat(data.refFemaleHigh) : null;

      const existingFemale = updatedTest.referenceRanges.find((r) => r.gender === 'female');
      if (low !== null || high !== null) {
        const displayText = `${low !== null ? low : '—'} - ${high !== null ? high : '—'} ${unit}`.trim();
        if (existingFemale) {
          await prisma.referenceRange.update({
            where: { id: existingFemale.id },
            data: { lowValue: low, highValue: high, displayText },
          });
        } else {
          await prisma.referenceRange.create({
            data: {
              testDefinitionId: updatedTest.id,
              gender: 'female',
              lowValue: low,
              highValue: high,
              displayText,
            },
          });
        }
      } else if (existingFemale) {
        await prisma.referenceRange.delete({ where: { id: existingFemale.id } });
      }
    }

    // Handle Qualitative Text Range (Both / General)
    if (data.normalText !== undefined) {
      const text = data.normalText?.trim() || null;
      const existingBoth = updatedTest.referenceRanges.find((r) => r.gender === 'both');
      if (text) {
        if (existingBoth) {
          await prisma.referenceRange.update({
            where: { id: existingBoth.id },
            data: { normalText: text, displayText: text },
          });
        } else {
          await prisma.referenceRange.create({
            data: {
              testDefinitionId: updatedTest.id,
              gender: 'both',
              normalText: text,
              displayText: text,
            },
          });
        }
      } else if (existingBoth) {
        await prisma.referenceRange.delete({ where: { id: existingBoth.id } });
      }
    }
    }

    const reloaded = await prisma.testDefinition.findUnique({
      where: { id: params.id },
      include: {
        category: true,
        referenceRanges: true,
      },
    });

    return NextResponse.json(reloaded);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
