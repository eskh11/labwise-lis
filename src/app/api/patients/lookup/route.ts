import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession } from '@/lib/auth';
import { decodeEgyptianNationalId } from '@/lib/nationalId';
import {
  expandCompactSpecimenBarcode,
  expandOrderFileBarcode,
  expandPatientFollowUpBarcode,
} from '@/lib/barcode128';

const PATIENT_INCLUDE = {
  _count: {
    select: { orders: true },
  },
  orders: {
    take: 3,
    orderBy: { createdAt: 'desc' as const },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      createdAt: true,
    },
  },
};

function parseOrderFromScan(rawQuery: string): {
  extractedOrderId: string | null;
  candidateOrderNumbers: string[];
  tubeSuffix: string | null;
} {
  // 1. Check for report / workstation / barcode QR URL (e.g. http://.../reports/<orderId>)
  const urlMatch = rawQuery.match(/\/(?:reports|workstation|barcode)\/([a-zA-Z0-9_-]+)/i);
  const extractedOrderId = urlMatch ? urlMatch[1] : null;

  // 2. Check exact order number or tube sticker barcode (`${orderNumber}-${tubeSuffix}`)
  const trimmed = rawQuery.trim();
  const candidateOrderNumbers: string[] = [
    trimmed,
    trimmed.toUpperCase(),
    ...expandCompactSpecimenBarcode(trimmed),
    ...expandOrderFileBarcode(trimmed),
  ];
  let tubeSuffix: string | null = null;

  const lastDashIdx = trimmed.lastIndexOf('-');
  if (lastDashIdx > 0) {
    const baseOrder = trimmed.slice(0, lastDashIdx).trim();
    const suffix = trimmed.slice(lastDashIdx + 1).trim();
    if (baseOrder && /^[A-Za-z0-9]{1,8}$/.test(suffix)) {
      candidateOrderNumbers.push(baseOrder);
      candidateOrderNumbers.push(baseOrder.toUpperCase());
      tubeSuffix = suffix.toUpperCase();
    }
  }

  return {
    extractedOrderId,
    candidateOrderNumbers: Array.from(new Set(candidateOrderNumbers)),
    tubeSuffix,
  };
}

export async function GET(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get('query') || '').trim();

    if (!query) {
      return NextResponse.json({ error: 'Query parameter is required' }, { status: 400 });
    }

    // 1. Check direct Patient match (patientCode + Lab ID follow-up barcode, nationalId, insuranceNumber, phone, id)
    const followUpCandidates = expandPatientFollowUpBarcode(query);
    const directPatient = await prisma.patient.findFirst({
      where: {
        OR: [
          { patientCode: { equals: query } },
          ...followUpCandidates.map((code) => ({ patientCode: { equals: code } })),
          { nationalId: { equals: query } },
          { insuranceNumber: { equals: query } },
          { phone: { equals: query } },
          { id: { equals: query } },
        ],
      },
      include: PATIENT_INCLUDE,
    });

    if (directPatient) {
      return NextResponse.json({
        found: true,
        matchType: 'patient',
        scannedCode: query,
        tubeSuffix: null,
        matchedOrder: directPatient.orders[0] || null,
        patient: directPatient,
      });
    }

    // 2. Check Order / Tube Barcode / Report QR Code URL
    const { extractedOrderId, candidateOrderNumbers, tubeSuffix } = parseOrderFromScan(query);

    let matchedOrder = null;
    let matchType: 'order_qr' | 'order_barcode' = 'order_barcode';

    if (extractedOrderId) {
      matchedOrder = await prisma.order.findUnique({
        where: { id: extractedOrderId },
        include: {
          patient: { include: PATIENT_INCLUDE },
          _count: { select: { orderTests: true } },
        },
      });
      if (matchedOrder) {
        matchType = 'order_qr';
      }
    }

    if (!matchedOrder) {
      for (let i = 0; i < candidateOrderNumbers.length; i++) {
        const candidate = candidateOrderNumbers[i];
        const foundOrder = await prisma.order.findFirst({
          where: { orderNumber: { equals: candidate } },
          include: {
            patient: { include: PATIENT_INCLUDE },
            _count: { select: { orderTests: true } },
          },
        });
        if (foundOrder) {
          matchedOrder = foundOrder;
          // Exact orderNumber without stripped suffix still resolves as order_barcode
          matchType = 'order_barcode';
          if (i === 0) {
            // No suffix stripped when exact orderNumber matched
            return NextResponse.json({
              found: true,
              matchType,
              scannedCode: query,
              tubeSuffix: null,
              matchedOrder: {
                id: matchedOrder.id,
                orderNumber: matchedOrder.orderNumber,
                status: matchedOrder.status,
                priority: matchedOrder.priority,
                createdAt: matchedOrder.createdAt,
                testCount: matchedOrder._count.orderTests,
              },
              patient: matchedOrder.patient,
            });
          }
          break;
        }
      }
    }

    if (matchedOrder) {
      return NextResponse.json({
        found: true,
        matchType,
        scannedCode: query,
        tubeSuffix: matchType === 'order_barcode' ? tubeSuffix : null,
        matchedOrder: {
          id: matchedOrder.id,
          orderNumber: matchedOrder.orderNumber,
          status: matchedOrder.status,
          priority: matchedOrder.priority,
          createdAt: matchedOrder.createdAt,
          testCount: matchedOrder._count.orderTests,
        },
        patient: matchedOrder.patient,
      });
    }

    // 3. Fallback: Decode Egyptian National ID (14 digits)
    const decoded = decodeEgyptianNationalId(query);

    return NextResponse.json({
      found: false,
      isNationalId: decoded.isValid,
      decoded: decoded.isValid ? decoded : null,
      scannedCode: query,
      query,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
