import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession } from '@/lib/auth';

export async function GET(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const patientIdFilter = searchParams.get('patientId');
    const dateParam = searchParams.get('date'); // YYYY-MM-DD
    const all = searchParams.get('all') === 'true';

    const where: any = {};
    if (status) {
      where.status = status;
    }
    if (patientIdFilter) {
      where.patientId = patientIdFilter;
    }

    if (dateParam && !all) {
      // Parse local day range
      const [year, month, day] = dateParam.split('-').map(Number);
      if (year && month && day) {
        const start = new Date(year, month - 1, day, 0, 0, 0, 0);
        const end = new Date(year, month - 1, day, 23, 59, 59, 999);
        where.createdAt = {
          gte: start,
          lte: end,
        };
      }
    }

    const orders = await prisma.order.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        orderNumber: true,
        createdAt: true,
        status: true,
        priority: true,
        reportPrintedAt: true,
        reportPrintedBy: true,
        reportPrintCount: true,
        patient: {
          select: {
            id: true,
            patientCode: true,
            name: true,
            nameAr: true,
            gender: true,
            ageYears: true,
            ageValue: true,
            ageUnit: true,
            department: true,
            insuranceNumber: true,
          },
        },
        orderTests: {
          select: {
            id: true,
            categoryId: true,
            testDefinitionId: true,
            testDefinition: {
              select: {
                id: true,
                code: true,
                name: true,
                nameAr: true,
              },
            },
            category: {
              select: {
                id: true,
                code: true,
                name: true,
                nameAr: true,
                _count: {
                  select: {
                    tests: { where: { isActive: true } },
                  },
                },
              },
            },
          },
        },
        testResults: {
          select: {
            id: true,
            flag: true,
            resultValue: true,
            printedAt: true,
            printedValue: true,
          },
        },
      },
    });

    return NextResponse.json(orders);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json();
    const {
      patientId,
      referralDoctorId,
      categoryIds,
      items, // array of { categoryId, testDefinitionId, price }
      priority = 'routine',
      isExternalSample = false,
      notes,
      paidAmount = 0,
    } = body;

    const hasItems = Array.isArray(items) && items.length > 0;
    const hasCategoryIds = Array.isArray(categoryIds) && categoryIds.length > 0;

    if (!patientId || (!hasItems && !hasCategoryIds)) {
      return NextResponse.json(
        { error: 'Patient and at least one test are required' },
        { status: 400 }
      );
    }

    // Auto-generate daily resetting order number e.g. OBR-261118-001 (#1 for the day)
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const todayOrdersCount = await prisma.order.count({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    let seq = todayOrdersCount + 1;
    let orderNumber = `OBR-${yy}${mm}${dd}-${String(seq).padStart(3, '0')}`;
    while (await prisma.order.findUnique({ where: { orderNumber } })) {
      seq++;
      orderNumber = `OBR-${yy}${mm}${dd}-${String(seq).padStart(3, '0')}`;
    }

    let totalAmount = 0;
    let orderTestsCreateData: any[] = [];

    if (hasItems) {
      // Create specific OrderTest entries for each basket item (clinical test or multi-parameter subset)
      orderTestsCreateData = [];
      items.forEach((it: any) => {
        if (Array.isArray(it.testParameterIds) && it.testParameterIds.length > 0) {
          // Multiple parameters belonging to this specific test (e.g. PT & INR)
          it.testParameterIds.forEach((paramId: string) => {
            orderTestsCreateData.push({
              categoryId: it.categoryId,
              testDefinitionId: paramId,
              status: 'pending',
              price: it.price ? it.price / it.testParameterIds.length : 0,
            });
          });
        } else if (it.testDefinitionId) {
          // Single discrete test (e.g. ALT or Creatinine)
          orderTestsCreateData.push({
            categoryId: it.categoryId,
            testDefinitionId: it.testDefinitionId,
            status: 'pending',
            price: it.price || 0,
          });
        } else {
          // Entire category profile (e.g. CBC or Complete Urine Analysis)
          orderTestsCreateData.push({
            categoryId: it.categoryId,
            testDefinitionId: null,
            status: 'pending',
            price: it.price || 0,
          });
        }
      });

      totalAmount = items.reduce((sum: number, it: any) => sum + (it.price || 50), 0);
    } else {
      // Fallback to categoryIds
      const categories = await prisma.testCategory.findMany({
        where: { id: { in: categoryIds } },
        include: { tests: true },
      });

      categories.forEach((cat) => {
        const catPrice = cat.tests.reduce((sum, t) => sum + (t.price || 0), 0);
        totalAmount += catPrice > 0 ? catPrice : 50;
      });

      orderTestsCreateData = categoryIds.map((catId: string) => ({
        categoryId: catId,
        status: 'pending',
      }));
    }

    const order = await prisma.order.create({
      data: {
        orderNumber,
        patientId,
        referralDoctorId: referralDoctorId || null,
        priority,
        isExternalSample: Boolean(isExternalSample),
        notes,
        totalAmount,
        paidAmount: parseFloat(paidAmount) || 0,
        paymentStatus: paidAmount >= totalAmount ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid',
        status: 'registered',
        orderTests: {
          create: orderTestsCreateData,
        },
        invoices: {
          create: {
            invoiceNumber: `INV-${orderNumber}`,
            patientId,
            subtotal: totalAmount,
            totalAmount,
            paidAmount: parseFloat(paidAmount) || 0,
            balance: Math.max(0, totalAmount - (parseFloat(paidAmount) || 0)),
            status: paidAmount >= totalAmount ? 'paid' : paidAmount > 0 ? 'partial' : 'pending',
          },
        },
      },
      include: {
        patient: true,
        orderTests: {
          include: { category: true, testDefinition: true },
        },
      },
    });

    return NextResponse.json(order);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
