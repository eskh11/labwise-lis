import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession } from '@/lib/auth';
import { computeNormalizedAgeFields } from '@/lib/ageHelper';
import { transliterateArabicName } from '@/lib/transliterate';
import { expandPatientFollowUpBarcode } from '@/lib/barcode128';

export async function GET(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const departmentFilter = searchParams.get('department') || '';

    const whereClause: any = {};

    if (search) {
      const followUpCodes = expandPatientFollowUpBarcode(search);
      whereClause.OR = [
        { name: { contains: search } },
        { nameAr: { contains: search } },
        { patientCode: { contains: search } },
        ...followUpCodes.map((code) => ({ patientCode: { equals: code } })),
        { phone: { contains: search } },
        { nationalId: { contains: search } },
        { insuranceNumber: { contains: search } },
        { department: { contains: search } },
      ];
    }

    if (departmentFilter) {
      whereClause.department = departmentFilter;
    }

    const patients = await prisma.patient.findMany({
      where: Object.keys(whereClause).length > 0 ? whereClause : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    return NextResponse.json(patients);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const data = await request.json();

    const nameAr = data.nameAr?.trim() || null;
    let name = data.name?.trim() || '';

    // If English name is omitted, auto-generate it from Arabic name via transliteration
    if (!name && nameAr) {
      name = transliterateArabicName(nameAr);
    }

    // If still empty (e.g. neither entered), fallback to Untitled
    if (!name && !nameAr) {
      return NextResponse.json(
        { error: 'Arabic name or English name is required / يجب إدخال اسم المريض' },
        { status: 400 }
      );
    }

    if (!name) {
      name = nameAr || 'Unnamed Patient';
    }

    const rawAgeVal = data.ageValue !== undefined ? data.ageValue : data.ageYears;
    const normalizedAge = computeNormalizedAgeFields(rawAgeVal, data.ageUnit);
    if (!normalizedAge) {
      return NextResponse.json(
        { error: 'Age is required / يجب إدخال سن صحيح للمريض' },
        { status: 400 }
      );
    }

    const gender = typeof data.gender === 'string' ? data.gender.trim().toLowerCase() : '';
    if (gender !== 'male' && gender !== 'female') {
      return NextResponse.json(
        { error: 'Gender is required / يجب تحديد نوع المريض' },
        { status: 400 }
      );
    }

    const insuranceNumber =
      typeof data.insuranceNumber === 'string' ? data.insuranceNumber.trim() : '';
    if (!insuranceNumber) {
      return NextResponse.json(
        { error: 'Insurance number is required / يجب إدخال الرقم التأميني للمريض' },
        { status: 400 }
      );
    }

    // Handle Department persistence: if a department is specified, ensure it's saved in HospitalDepartment
    const department = data.department?.trim() || null;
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
        console.warn('Could not auto-save new department:', deptErr);
      }
    }

    // Auto-generate patient code if not provided: P-1001, P-1002, etc.
    let patientCode = data.patientCode?.trim();
    if (!patientCode) {
      const count = await prisma.patient.count();
      patientCode = `P-${1001 + count}`;
    }

    const patient = await prisma.patient.create({
      data: {
        patientCode,
        name,
        nameAr,
        ageYears: normalizedAge.ageYears,
        ageValue: normalizedAge.ageValue,
        ageUnit: normalizedAge.ageUnit,
        gender,
        phone: data.phone?.trim() || null,
        nationalId: data.nationalId?.trim() || null,
        insuranceNumber,
        department: department,
        bloodGroup: data.bloodGroup || null,
        address: data.address?.trim() || null,
        notes: data.notes?.trim() || null,
      },
    });

    return NextResponse.json(patient);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
