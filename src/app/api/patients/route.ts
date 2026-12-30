import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession } from '@/lib/auth';
import { computeNormalizedAgeFields } from '@/lib/ageHelper';
import { transliterateArabicName } from '@/lib/transliterate';
import { expandPatientFollowUpBarcode } from '@/lib/barcode128';

function normalizeArabicMatchText(raw?: string | null): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip harakat
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ');
}

function buildArabicVariants(term: string): string[] {
  const clean = term.trim();
  if (!clean) return [];
  const norm = clean
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
  const set = new Set<string>([clean, norm]);
  if (clean.startsWith('ا')) {
    set.add('أ' + clean.slice(1));
    set.add('إ' + clean.slice(1));
    set.add('آ' + clean.slice(1));
  }
  return Array.from(set).filter((v) => v.length >= 2);
}

export async function GET(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { searchParams } = new URL(request.url);
    const checkDuplicate = searchParams.get('checkDuplicate') === '1';

    if (checkDuplicate) {
      const nameAr = (searchParams.get('nameAr') || '').trim();
      const name = (searchParams.get('name') || '').trim();
      const insuranceNumber = (searchParams.get('insuranceNumber') || '').trim();
      const nationalId = (searchParams.get('nationalId') || '').trim();

      const orConditions: any[] = [];
      if (insuranceNumber.length >= 3) {
        orConditions.push({ insuranceNumber: { contains: insuranceNumber } });
      }
      if (nationalId.length >= 6) {
        orConditions.push({ nationalId: { contains: nationalId } });
      }
      if (nameAr.length >= 2) {
        for (const variant of buildArabicVariants(nameAr)) {
          orConditions.push({ nameAr: { contains: variant } });
        }
      }
      if (name.length >= 2) {
        orConditions.push({ name: { contains: name } });
      }

      if (orConditions.length === 0) {
        return NextResponse.json({ matches: [] });
      }

      const candidates = await prisma.patient.findMany({
        where: { OR: orConditions },
        orderBy: { createdAt: 'desc' },
        take: 12,
        include: {
          _count: {
            select: { orders: true },
          },
        },
      });

      const normNameAr = normalizeArabicMatchText(nameAr);
      const normName = name.toLowerCase();
      const normIns = insuranceNumber.toLowerCase();
      const normNat = nationalId.replace(/\D/g, '');

      const ranked = candidates
        .map((p) => {
          const matchReasons: Array<'insurance' | 'nationalId' | 'name'> = [];
          let score = 0;

          if (normIns.length >= 3 && p.insuranceNumber) {
            const pIns = p.insuranceNumber.trim().toLowerCase();
            if (pIns === normIns) {
              matchReasons.push('insurance');
              score += 100;
            } else if (pIns.includes(normIns)) {
              matchReasons.push('insurance');
              score += 50;
            }
          }

          if (normNat.length >= 6 && p.nationalId) {
            const pNat = p.nationalId.replace(/\D/g, '');
            if (pNat === normNat) {
              matchReasons.push('nationalId');
              score += 95;
            } else if (pNat.includes(normNat)) {
              matchReasons.push('nationalId');
              score += 40;
            }
          }

          if (normNameAr.length >= 2 && p.nameAr) {
            const pAr = normalizeArabicMatchText(p.nameAr);
            if (pAr === normNameAr) {
              if (!matchReasons.includes('name')) matchReasons.push('name');
              score += 60;
            } else if (pAr.includes(normNameAr)) {
              if (!matchReasons.includes('name')) matchReasons.push('name');
              score += 30;
            }
          }

          if (normName.length >= 2 && p.name) {
            const pEn = p.name.trim().toLowerCase();
            if (pEn === normName) {
              if (!matchReasons.includes('name')) matchReasons.push('name');
              score += 55;
            } else if (pEn.includes(normName)) {
              if (!matchReasons.includes('name')) matchReasons.push('name');
              score += 25;
            }
          }

          return {
            ...p,
            matchReasons,
            isExactIdMatch:
              (normIns.length >= 3 && p.insuranceNumber?.trim().toLowerCase() === normIns) ||
              (normNat.length >= 6 && p.nationalId?.replace(/\D/g, '') === normNat),
            score,
          };
        })
        .filter((m) => m.matchReasons.length > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);

      return NextResponse.json({ matches: ranked });
    }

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

    const nationalId = data.nationalId?.trim() || null;

    if (!data.allowDuplicate) {
      const exactOr: any[] = [{ insuranceNumber: { equals: insuranceNumber } }];
      if (nationalId) {
        exactOr.push({ nationalId: { equals: nationalId } });
      }
      const existingPatient = await prisma.patient.findFirst({
        where: { OR: exactOr },
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { orders: true } },
        },
      });
      if (existingPatient) {
        const matchReasons: Array<'insurance' | 'nationalId'> = [];
        if (
          existingPatient.insuranceNumber?.trim().toLowerCase() ===
          insuranceNumber.toLowerCase()
        ) {
          matchReasons.push('insurance');
        }
        if (
          nationalId &&
          existingPatient.nationalId?.trim() === nationalId
        ) {
          matchReasons.push('nationalId');
        }
        return NextResponse.json(
          {
            error: matchReasons.includes('nationalId')
              ? 'هذا المريض مسجل بالفعل بنفس الرقم القومي'
              : 'هذا المريض مسجل بالفعل بنفس الرقم التأميني',
            duplicatePatient: existingPatient,
            matchReasons,
          },
          { status: 409 }
        );
      }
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
        nationalId,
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
