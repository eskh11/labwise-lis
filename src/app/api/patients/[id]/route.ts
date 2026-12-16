import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession } from '@/lib/auth';
import { computeNormalizedAgeFields } from '@/lib/ageHelper';
import { transliterateArabicName } from '@/lib/transliterate';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const patient = await prisma.patient.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: { orders: true },
        },
        orders: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!patient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    return NextResponse.json(patient);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const data = await request.json();

    const nameAr = data.nameAr !== undefined ? (data.nameAr?.trim() || null) : undefined;
    let name = data.name !== undefined ? (data.name?.trim() || '') : undefined;

    // If English name is emptied but Arabic name is present, re-transliterate
    if (name === '' && nameAr) {
      name = transliterateArabicName(nameAr);
    }

    const department = data.department !== undefined ? (data.department?.trim() || null) : undefined;

    // Auto-save new department if it doesn't exist
    if (department) {
      try {
        const existingDept = await prisma.hospitalDepartment.findFirst({
          where: {
            OR: [
              { name: { equals: department } },
              { nameAr: { equals: department } },
            ],
          },
        });

        if (!existingDept) {
          const count = await prisma.hospitalDepartment.count();
          await prisma.hospitalDepartment.create({
            data: {
              name: department,
              nameAr: department,
              sortOrder: count + 1,
            },
          });
        }
      } catch (deptErr) {
        console.warn('Could not auto-save new department on update:', deptErr);
      }
    }

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (nameAr !== undefined) updateData.nameAr = nameAr;
    if (department !== undefined) updateData.department = department;
    if (data.insuranceNumber !== undefined) updateData.insuranceNumber = data.insuranceNumber?.trim() || null;
    if (data.phone !== undefined) updateData.phone = data.phone?.trim() || null;
    if (data.nationalId !== undefined) updateData.nationalId = data.nationalId?.trim() || null;
    if (data.bloodGroup !== undefined) updateData.bloodGroup = data.bloodGroup || null;
    if (data.gender !== undefined) updateData.gender = data.gender;
    if (data.ageValue !== undefined || data.ageYears !== undefined || data.ageUnit !== undefined) {
      const rawAgeVal = data.ageValue !== undefined ? data.ageValue : data.ageYears;
      const normalizedAge = computeNormalizedAgeFields(rawAgeVal, data.ageUnit);
      if (rawAgeVal === '' || rawAgeVal === null) {
        updateData.ageYears = null;
        updateData.ageValue = null;
        if (data.ageUnit) updateData.ageUnit = data.ageUnit;
      } else if (normalizedAge) {
        updateData.ageYears = normalizedAge.ageYears;
        updateData.ageValue = normalizedAge.ageValue;
        updateData.ageUnit = normalizedAge.ageUnit;
      }
    }
    if (data.address !== undefined) updateData.address = data.address?.trim() || null;
    if (data.notes !== undefined) updateData.notes = data.notes?.trim() || null;

    const updatedPatient = await prisma.patient.update({
      where: { id: params.id },
      data: updateData,
    });

    return NextResponse.json(updatedPatient);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
