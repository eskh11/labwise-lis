import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession } from '@/lib/auth';
import { buildCompactSpecimenBarcode, generateCode128Svg } from '@/lib/barcode128';
import {
  buildOrderWorkItems,
  formatRealLabHeaderTimestamp,
  formatRealLabNumericDate,
  getLogGroupLabel,
  normalizeDepartmentToLogGroup,
} from '@/lib/reallabWorklists';
import { MULTI_PARAMETER_CATEGORY_CODES, PT_PANEL_CODES } from '@/lib/clinicalCatalog';
import { extractDailyOrderNumber } from '@/lib/reportHelpers';
import { getPatientAgeEnParts } from '@/lib/ageHelper';

export const dynamic = 'force-dynamic';

function parseBoundaryDate(
  dateStr: string | null,
  timeStr: string | null,
  isEnd: boolean
): Date {
  const base =
    dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
      ? new Date(`${dateStr}T00:00:00`)
      : new Date();
  if (timeStr && /^\d{2}:\d{2}$/.test(timeStr)) {
    const [hh, mm] = timeStr.split(':').map(Number);
    base.setHours(hh, mm, isEnd ? 59 : 0, isEnd ? 999 : 0);
  } else if (isEnd) {
    base.setHours(23, 59, 59, 999);
  } else {
    base.setHours(0, 0, 0, 0);
  }
  return base;
}

export async function GET(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;

    const dateFrom = searchParams.get('dateFrom') || todayStr;
    const dateTo = searchParams.get('dateTo') || dateFrom;
    const timeFrom = searchParams.get('timeFrom');
    const timeTo = searchParams.get('timeTo');
    const seqFromRaw = searchParams.get('seqFrom');
    const seqToRaw = searchParams.get('seqTo');
    const logGroupsParam = searchParams.get('logGroups') || searchParams.get('logGroup') || '';
    const testCodesParam = searchParams.get('testCodes') || searchParams.get('testCode') || '';
    const pendingOnly = searchParams.get('pendingOnly') === 'true';

    const selectedLogGroups = new Set(
      logGroupsParam
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter((s) => s.length > 0 && s !== 'ALL')
    );

    const selectedExactTests = new Set<string>();
    const selectedCategoryCodes = new Set<string>();
    testCodesParam
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter((s) => s.length > 0 && s !== 'ALL')
      .forEach((token) => {
        if (token.startsWith('CAT:')) {
          const catCode = token.slice(4).trim();
          if (catCode) selectedCategoryCodes.add(catCode);
        } else if (PT_PANEL_CODES.has(token)) {
          selectedExactTests.add('PT');
        } else {
          selectedExactTests.add(token);
        }
      });

    const hasDeptFilter = selectedLogGroups.size > 0;
    const hasTestFilter = selectedExactTests.size > 0 || selectedCategoryCodes.size > 0;

    const startDate = parseBoundaryDate(dateFrom, timeFrom, false);
    const endDate = parseBoundaryDate(dateTo, timeTo, true);

    const seqFrom = seqFromRaw ? parseInt(seqFromRaw, 10) : null;
    const seqTo = seqToRaw ? parseInt(seqToRaw, 10) : null;

    const rawOrders = await prisma.order.findMany({
      where: {
        createdAt: { gte: startDate, lte: endDate },
        status: { not: 'cancelled' },
      },
      orderBy: { createdAt: 'asc' },
      include: {
        patient: true,
        referralDoctor: true,
        orderTests: {
          include: {
            category: true,
            testDefinition: true,
          },
          orderBy: { createdAt: 'asc' },
        },
        testResults: {
          select: {
            testDefinitionId: true,
            resultValue: true,
          },
        },
      },
    });

    const filteredOrders = [];
    const testGroupMap = new Map<
      string,
      {
        testCode: string;
        numericCode: number;
        testName: string;
        sortOrder: number;
        patients: Array<{
          orderId: string;
          orderNumber: string;
          scanCode: string;
          barcodeSvg: string;
          patientName: string;
          resultValue: string;
        }>;
      }
    >();
    const countMap = new Map<
      string,
      { testCode: string; testName: string; count: number; sortOrder: number }
    >();

    for (const order of rawOrders) {
      const seqNum = parseInt(extractDailyOrderNumber(order.orderNumber), 10);
      if (seqFrom !== null && Number.isFinite(seqFrom) && (!Number.isFinite(seqNum) || seqNum < seqFrom)) {
        continue;
      }
      if (seqTo !== null && Number.isFinite(seqTo) && (!Number.isFinite(seqNum) || seqNum > seqTo)) {
        continue;
      }

      const allItems = buildOrderWorkItems(order);
      const matchingItems = allItems.filter((item) => {
        if (pendingOnly && item.isCompleted) {
          return false;
        }
        if (!hasDeptFilter && !hasTestFilter) {
          return true;
        }
        const matchesDept = hasDeptFilter && selectedLogGroups.has(item.logGroup.toUpperCase());
        const matchesTest =
          hasTestFilter &&
          (selectedExactTests.has(item.testCode.toUpperCase()) ||
            selectedCategoryCodes.has(item.categoryCode.toUpperCase()));
        return matchesDept || matchesTest;
      });

      if (matchingItems.length === 0) continue;

      const scanCode = buildCompactSpecimenBarcode(order.orderNumber, order.orderNumber);
      const barcodeSvg = generateCode128Svg(scanCode, 32, 1, {
        fillContainer: true,
        quietZoneModules: 10,
      });

      const patientDisplayName = order.patient.nameAr?.trim() || order.patient.name;
      const genderStr = order.patient.gender === 'female' ? 'Female' : 'Male';
      const { numStr: ageNumStr, unitStr: ageUnitStr } = getPatientAgeEnParts(order.patient);
      const department =
        order.patient.department?.trim() ||
        order.referralDoctor?.nameAr?.trim() ||
        order.referralDoctor?.name?.trim() ||
        '—';
      const referredBy =
        order.referralDoctor?.nameAr?.trim() ||
        order.referralDoctor?.name?.trim() ||
        department;
      const insuranceNumber = order.patient.insuranceNumber?.trim() || '';

      const netTotal = Math.max(0, (order.totalAmount || 0) - (order.discountAmount || 0));

      filteredOrders.push({
        orderId: order.id,
        orderNumber: order.orderNumber,
        dailySeq: Number.isFinite(seqNum) ? seqNum : 0,
        scanCode,
        barcodeSvg,
        patientId: order.patient.id,
        patientCode: order.patient.patientCode,
        patientName: patientDisplayName,
        patientNameEn: order.patient.name,
        gender: genderStr,
        ageNumStr,
        ageUnitStr,
        dateStr: formatRealLabNumericDate(order.createdAt),
        department,
        referredBy,
        insuranceNumber,
        totalAmount: netTotal,
        paidAmount: order.paidAmount || 0,
        items: matchingItems,
      });

      for (const item of matchingItems) {
        const tgKey = item.testCode.toUpperCase();
        if (!testGroupMap.has(tgKey)) {
          testGroupMap.set(tgKey, {
            testCode: item.testCode,
            numericCode: item.numericTestCode,
            testName: item.testName,
            sortOrder: item.sortOrder,
            patients: [],
          });
        }
        testGroupMap.get(tgKey)!.patients.push({
          orderId: order.id,
          orderNumber: order.orderNumber,
          scanCode,
          barcodeSvg,
          patientName: patientDisplayName,
          resultValue: item.resultValue,
        });

        if (!countMap.has(tgKey)) {
          countMap.set(tgKey, {
            testCode: item.testCode,
            testName: item.testName,
            count: 0,
            sortOrder: item.sortOrder,
          });
        }
        countMap.get(tgKey)!.count += 1;
      }
    }

    const testGroups = Array.from(testGroupMap.values()).sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
    const testCounts = Array.from(countMap.values()).sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
    const totalTestCount = testCounts.reduce((sum, item) => sum + item.count, 0);

    // Fetch lab settings & available catalog options for searchable multi-select filters
    const [settings, categories, definitions] = await Promise.all([
      prisma.labSetting.findMany(),
      prisma.testCategory.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: { code: true, name: true, nameAr: true, department: true },
      }),
      prisma.testDefinition.findMany({
        where: { isActive: true },
        orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
        select: {
          code: true,
          name: true,
          nameAr: true,
          category: { select: { code: true, name: true, nameAr: true, department: true } },
        },
      }),
    ]);

    const settingsMap = Object.fromEntries(settings.map((s) => [s.key, s.value]));

    const logGroups = [
      'CHEMISTRY',
      'HORMONES',
      'HEMATOLOGY',
      'MICROBIOLOGY',
      'IMMUNOLOGY',
      'SEROLOGY',
      'VIROLOGY',
      'BLOOD_BANK',
      'MOLECULAR',
      'SPECIAL',
    ].map((id) => ({ id, label: getLogGroupLabel(id) }));

    const testOptions: Array<{
      code: string;
      name: string;
      nameAr: string;
      categoryCode: string;
      categoryName: string;
      logGroup: string;
      kind: 'panel' | 'test' | 'group';
    }> = [];

    for (const c of categories) {
      const catUpper = c.code.toUpperCase();
      const lg = normalizeDepartmentToLogGroup(c.code, c.department);
      if (MULTI_PARAMETER_CATEGORY_CODES.has(catUpper)) {
        testOptions.push({
          code: c.code,
          name: c.name,
          nameAr: c.nameAr || c.name,
          categoryCode: c.code,
          categoryName: c.name,
          logGroup: lg,
          kind: 'panel',
        });
      } else {
        testOptions.push({
          code: `CAT:${c.code}`,
          name: `${c.name} (كل تحاليل المجموعة)`,
          nameAr: c.nameAr || c.name,
          categoryCode: c.code,
          categoryName: c.name,
          logGroup: lg,
          kind: 'group',
        });
      }

      if (catUpper === 'COAG') {
        testOptions.push({
          code: 'PT',
          name: 'PT (Prothrombin Time, Control, Conc%, INR)',
          nameAr: 'زمن البروثرومبين والسيولة (PT)',
          categoryCode: c.code,
          categoryName: c.name,
          logGroup: lg,
          kind: 'panel',
        });
      }
    }

    for (const d of definitions) {
      const catUpper = d.category.code.toUpperCase();
      const defUpper = d.code.toUpperCase();
      if (MULTI_PARAMETER_CATEGORY_CODES.has(catUpper)) continue;
      if (PT_PANEL_CODES.has(defUpper)) continue;

      testOptions.push({
        code: d.code,
        name: d.name,
        nameAr: d.nameAr || d.name,
        categoryCode: d.category.code,
        categoryName: d.category.name,
        logGroup: normalizeDepartmentToLogGroup(
          d.category.code,
          d.category.department,
          d.code
        ),
        kind: 'test',
      });
    }

    return NextResponse.json({
      orders: filteredOrders,
      testGroups,
      testCounts,
      totalTestCount,
      meta: {
        printedBy: auth.session.fullName || auth.session.username,
        printedAtStr: formatRealLabHeaderTimestamp(new Date()),
        labNameAr: settingsMap['lab_name_ar'] || 'معمل مستشفى العبور للتحاليل الطبية',
        labNameEn: settingsMap['lab_name_en'] || 'El-Obour Hospital Laboratory',
        enablePricing: settingsMap['enable_pricing'] === 'true',
        logGroups,
        testOptions,
      },
    });
  } catch (error: any) {
    console.error('Worklists GET error:', error);
    return NextResponse.json({ error: 'Failed to load worklists' }, { status: 500 });
  }
}
