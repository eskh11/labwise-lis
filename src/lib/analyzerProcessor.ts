import prisma from '@/lib/prisma';
import {
  type AnalyzerProtocol,
  type ParsedAnalyzerPacket,
  cleanSampleIdentifier,
  parseAnalyzerPayload,
} from '@/lib/analyzerParsers';
import { DEFAULT_ERMA_PCE210N_MAPPINGS } from '@/lib/analyzerRegistry';
import { expandCompactSpecimenBarcode } from '@/lib/barcode128';

export interface IngestResult {
  success: boolean;
  logId: string;
  status: 'matched' | 'unmatched' | 'error';
  protocolDetected: string;
  sampleBarcode: string;
  matchedOrderId?: string;
  matchedOrderNumber?: string;
  matchedPatientName?: string;
  savedCount: number;
  mappedCodes: string[];
  unmappedCodes: string[];
  ackPayload?: string;
  errorMessage?: string;
}

const KNOWN_TUBE_SUFFIXES = /-(E|C|CH|IM|UR|ST|MB|ABG|SE|0)$/i;

export function stripTubeBarcodeSuffix(code: string): string {
  return cleanSampleIdentifier(code).replace(KNOWN_TUBE_SUFFIXES, '');
}

export async function findMatchingOrder(sampleIdRaw: string) {
  const cleaned = cleanSampleIdentifier(sampleIdRaw);
  if (!cleaned) return null;

  const baseOrderNumber = stripTubeBarcodeSuffix(cleaned);

  // 1. Exact orderNumber match (supports case variations, tube suffixes, and compact numeric YYMMDDNNNN barcodes)
  const orderNumberCandidates = [
    cleaned,
    cleaned.toUpperCase(),
    baseOrderNumber,
    baseOrderNumber.toUpperCase(),
    ...expandCompactSpecimenBarcode(baseOrderNumber),
  ];
  const uniqueOrderCandidates = Array.from(new Set(orderNumberCandidates));
  const exact = await prisma.order.findFirst({
    where: {
      OR: uniqueOrderCandidates.map((candidate) => ({ orderNumber: candidate })),
    },
    include: {
      patient: true,
      orderTests: {
        include: {
          category: true,
          testDefinition: true,
        },
      },
    },
  });
  if (exact) return exact;

  // 2. Daily sequence fallback when technician enters SN (e.g., "122", "2", "002", "#2")
  const seqMatch = cleaned.replace(/^#/, '').match(/^0*(\d{1,4})$/);
  if (seqMatch) {
    const seqNum = parseInt(seqMatch[1], 10);
    if (Number.isFinite(seqNum) && seqNum > 0) {
      const suffix = `-${String(seqNum).padStart(3, '0')}`;
      const startToday = new Date();
      startToday.setHours(0, 0, 0, 0);

      const todayMatches = await prisma.order.findMany({
        where: {
          createdAt: { gte: startToday },
          orderNumber: { endsWith: suffix },
          status: { in: ['registered', 'in_progress', 'completed'] },
        },
        include: {
          patient: true,
          orderTests: {
            include: {
              category: true,
              testDefinition: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 2,
      });

      if (todayMatches.length === 1) {
        return todayMatches[0];
      }

      // If not created today, check recent active orders from last 48h only if unambiguous (1 match)
      if (todayMatches.length === 0) {
        const recentCutoff = new Date(Date.now() - 48 * 60 * 60 * 1000);
        const recentMatches = await prisma.order.findMany({
          where: {
            createdAt: { gte: recentCutoff },
            orderNumber: { endsWith: suffix },
            status: { in: ['registered', 'in_progress'] },
          },
          include: {
            patient: true,
            orderTests: {
              include: {
                category: true,
                testDefinition: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 2,
        });
        if (recentMatches.length === 1) {
          return recentMatches[0];
        }
      }
    }
  }

  // 3. Fallback: match by patient insuranceNumber or patientCode if there is exactly 1 active order
  if (cleaned.length >= 3) {
    const activeByPatient = await prisma.order.findMany({
      where: {
        status: { in: ['registered', 'in_progress'] },
        patient: {
          OR: [
            { insuranceNumber: cleaned },
            { insuranceNumber: cleaned.toLowerCase() },
            { insuranceNumber: cleaned.toUpperCase() },
            { insuranceNumber: baseOrderNumber },
            { patientCode: cleaned },
            { patientCode: cleaned.toUpperCase() },
          ],
        },
      },
      include: {
        patient: true,
        orderTests: {
          include: {
            category: true,
            testDefinition: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 2,
    });
    if (activeByPatient.length === 1) {
      return activeByPatient[0];
    }

    // Same-day rerun fallback if order already completed today and no active order is pending
    if (activeByPatient.length === 0) {
      const startToday = new Date();
      startToday.setHours(0, 0, 0, 0);
      const todayByPatient = await prisma.order.findMany({
        where: {
          createdAt: { gte: startToday },
          status: 'completed',
          patient: {
            OR: [
              { insuranceNumber: cleaned },
              { insuranceNumber: cleaned.toLowerCase() },
              { insuranceNumber: cleaned.toUpperCase() },
              { insuranceNumber: baseOrderNumber },
              { patientCode: cleaned },
              { patientCode: cleaned.toUpperCase() },
            ],
          },
        },
        include: {
          patient: true,
          orderTests: {
            include: {
              category: true,
              testDefinition: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 2,
      });
      if (todayByPatient.length === 1) {
        return todayByPatient[0];
      }
    }
  }

  return null;
}

export function evaluateTestFlag(
  testDef: {
    resultType: string;
    referenceRanges: Array<{
      gender: string;
      ageMin: number;
      ageMax: number;
      lowValue: number | null;
      highValue: number | null;
      criticalLow: number | null;
      criticalHigh: number | null;
    }>;
  },
  rawVal: string,
  patientGender: string,
  patientAgeYears: number | null
): string {
  if (!rawVal || testDef.resultType !== 'numeric') return 'normal';
  const val = parseFloat(rawVal);
  if (!Number.isFinite(val)) return 'normal';

  const gender = patientGender || 'both';
  const age = typeof patientAgeYears === 'number' ? patientAgeYears : null;

  const ageMatches = (r: { ageMin: number; ageMax: number }) =>
    age === null || (age >= r.ageMin && age <= r.ageMax);

  const range =
    testDef.referenceRanges.find((r) => r.gender === gender && ageMatches(r)) ||
    testDef.referenceRanges.find((r) => r.gender === 'both' && ageMatches(r)) ||
    testDef.referenceRanges.find((r) => r.gender === gender) ||
    testDef.referenceRanges.find((r) => r.gender === 'both') ||
    testDef.referenceRanges[0];

  if (!range) return 'normal';

  if (range.criticalLow !== null && range.criticalLow !== undefined && val <= range.criticalLow) {
    return 'critical_low';
  }
  if (range.criticalHigh !== null && range.criticalHigh !== undefined && val >= range.criticalHigh) {
    return 'critical_high';
  }

  if (range.lowValue && range.lowValue > 0 && val <= range.lowValue * 0.5) {
    return 'critical_low';
  }
  if (range.highValue && range.highValue > 0 && val >= range.highValue * 2.5) {
    return 'critical_high';
  }

  if (range.lowValue !== null && range.lowValue !== undefined && val < range.lowValue) {
    return 'low';
  }
  if (range.highValue !== null && range.highValue !== undefined && val > range.highValue) {
    return 'high';
  }
  return 'normal';
}

function resolveMappedTestCode(
  rawCode: string,
  deviceMap: Record<string, string>
): string {
  const trimmed = rawCode.trim();
  const upper = trimmed.toUpperCase();

  if (deviceMap[trimmed]) return deviceMap[trimmed];
  for (const [k, v] of Object.entries(deviceMap)) {
    if (k.toUpperCase() === upper) return v;
  }
  if (DEFAULT_ERMA_PCE210N_MAPPINGS[trimmed]) return DEFAULT_ERMA_PCE210N_MAPPINGS[trimmed];
  for (const [k, v] of Object.entries(DEFAULT_ERMA_PCE210N_MAPPINGS)) {
    if (k.toUpperCase() === upper) return v;
  }
  return upper;
}

export async function processParsedAnalyzerPacket(options: {
  deviceId?: string | null;
  analyzerName: string;
  rawPayload: string;
  parsed: ParsedAnalyzerPacket;
  targetOrderId?: string | null;
  codeMappings?: Record<string, string>;
  autoSave?: boolean;
}): Promise<IngestResult> {
  const { deviceId, analyzerName, rawPayload, parsed, targetOrderId, autoSave = true } = options;

  let deviceMap = options.codeMappings || {};
  if (deviceId && Object.keys(deviceMap).length === 0) {
    const dev = await prisma.analyzerDevice.findUnique({ where: { id: deviceId } });
    if (dev?.codeMappingsJson) {
      try {
        deviceMap = JSON.parse(dev.codeMappingsJson);
      } catch {
        deviceMap = {};
      }
    }
  }

  if (parsed.observations.length === 0) {
    const errLog = await prisma.analyzerLog.create({
      data: {
        deviceId: deviceId || null,
        analyzerName,
        protocol: parsed.protocolDetected,
        sampleBarcode: parsed.sampleId || null,
        status: 'error',
        rawData: rawPayload.slice(0, 8000),
        parsedData: JSON.stringify(parsed),
        errorMessage: 'No observation results found in received packet.',
      },
    });
    return {
      success: false,
      logId: errLog.id,
      status: 'error',
      protocolDetected: parsed.protocolDetected,
      sampleBarcode: parsed.sampleId || '',
      savedCount: 0,
      mappedCodes: [],
      unmappedCodes: [],
      ackPayload: parsed.ackPayload,
      errorMessage: 'No observation results found in received packet.',
    };
  }

  // Match target order (either forced assignment or primary/alternate barcode & sequence lookup)
  let matchedSampleId = parsed.sampleId;
  let order = targetOrderId
    ? await prisma.order.findUnique({
        where: { id: targetOrderId },
        include: {
          patient: true,
          orderTests: { include: { category: true, testDefinition: true } },
        },
      })
    : await findMatchingOrder(parsed.sampleId);

  if (!order && !targetOrderId && parsed.alternateSampleIds?.length) {
    for (const altId of parsed.alternateSampleIds) {
      const altMatch = await findMatchingOrder(altId);
      if (altMatch) {
        order = altMatch;
        matchedSampleId = altId;
        break;
      }
    }
  }

  // Map observation codes -> LabWise TestDefinitions
  const candidateCodes = Array.from(
    new Set(parsed.observations.map((obs) => resolveMappedTestCode(obs.code, deviceMap)))
  );

  const testDefs = await prisma.testDefinition.findMany({
    where: { code: { in: candidateCodes } },
    include: { referenceRanges: true },
  });
  const testDefByCode = new Map(testDefs.map((t) => [t.code.toUpperCase(), t]));

  const mappedCodes: string[] = [];
  const unmappedCodes: string[] = [];
  const matchedOps: Array<{
    testDef: (typeof testDefs)[number];
    value: string;
    numericValue: number | null;
    flag: string;
  }> = [];

  for (const obs of parsed.observations) {
    const mappedCode = resolveMappedTestCode(obs.code, deviceMap);
    const td = testDefByCode.get(mappedCode.toUpperCase());
    if (!td) {
      unmappedCodes.push(obs.code);
      continue;
    }
    mappedCodes.push(`${obs.code}->${td.code}`);
    const flag = order
      ? evaluateTestFlag(td, obs.value, order.patient.gender, order.patient.ageYears)
      : 'normal';
    matchedOps.push({
      testDef: td,
      value: obs.value,
      numericValue: obs.numericValue,
      flag,
    });
  }

  if (!order || !autoSave || matchedOps.length === 0) {
    const reason = !order
      ? `No matching order found for sample ID "${parsed.sampleId || 'EMPTY'}"`
      : matchedOps.length === 0
      ? `No mapped LabWise tests matched codes: ${parsed.observations.map((o) => o.code).join(', ')}`
      : 'Auto-save disabled on analyzer';

    const unmatchedLog = await prisma.analyzerLog.create({
      data: {
        deviceId: deviceId || null,
        analyzerName,
        protocol: parsed.protocolDetected,
        sampleBarcode: parsed.sampleId || null,
        matchedOrderId: order?.id || null,
        savedCount: 0,
        status: 'unmatched',
        rawData: rawPayload.slice(0, 8000),
        parsedData: JSON.stringify({
          sampleId: parsed.sampleId,
          observations: parsed.observations,
          mappedCodes,
          unmappedCodes,
        }),
        errorMessage: reason,
      },
    });

    if (deviceId) {
      await prisma.analyzerDevice.update({
        where: { id: deviceId },
        data: {
          lastSeenAt: new Date(),
          lastStatus: `Last packet unmatched (${parsed.sampleId || 'No ID'})`,
        },
      }).catch(() => {});
    }

    return {
      success: false,
      logId: unmatchedLog.id,
      status: 'unmatched',
      protocolDetected: parsed.protocolDetected,
      sampleBarcode: parsed.sampleId,
      matchedOrderId: order?.id,
      matchedOrderNumber: order?.orderNumber,
      matchedPatientName: order?.patient.nameAr || order?.patient.name,
      savedCount: 0,
      mappedCodes,
      unmappedCodes,
      ackPayload: parsed.ackPayload,
      errorMessage: reason,
    };
  }

  // Save matched results cleanly inside a DB transaction without touching unrelated test categories
  const existingResults = await prisma.testResult.findMany({
    where: { orderId: order.id },
    select: { id: true, testDefinitionId: true, resultValue: true, flag: true },
  });
  const existingByTestId = new Map(existingResults.map((r) => [r.testDefinitionId, r]));

  const savedCategoryIds = new Set<string>();
  const savedTestDefIds = new Set<string>();

  const resultOps = matchedOps.map((item) => {
    savedCategoryIds.add(item.testDef.categoryId);
    savedTestDefIds.add(item.testDef.id);
    const existing = existingByTestId.get(item.testDef.id);
    if (existing) {
      const valueChanged = existing.resultValue !== item.value;
      const valueOrFlagChanged = valueChanged || existing.flag !== item.flag;
      return prisma.testResult.update({
        where: { id: existing.id },
        data: {
          resultValue: item.value,
          numericValue: item.numericValue,
          flag: item.flag,
          comment: `Auto-received from ${analyzerName} (${parsed.protocolDetected.toUpperCase()})`,
          enteredAt: new Date(),
          ...(valueOrFlagChanged ? { alertNotifiedAt: null, alertNotifiedBy: null } : {}),
          ...(valueChanged ? { printedAt: null, printedBy: null, printedValue: null } : {}),
        },
      });
    }
    return prisma.testResult.create({
      data: {
        orderId: order.id,
        testDefinitionId: item.testDef.id,
        resultValue: item.value,
        numericValue: item.numericValue,
        flag: item.flag,
        comment: `Auto-received from ${analyzerName} (${parsed.protocolDetected.toUpperCase()})`,
      },
    });
  });

  // Only mark OrderTest items belonging to the received categories / tests as completed
  const orderTestIdsToComplete = order.orderTests
    .filter(
      (ot) =>
        (ot.testDefinitionId && savedTestDefIds.has(ot.testDefinitionId)) ||
        (!ot.testDefinitionId && savedCategoryIds.has(ot.categoryId))
    )
    .map((ot) => ot.id);

  const remainingPendingOrderTests = order.orderTests.filter(
    (ot) => !orderTestIdsToComplete.includes(ot.id) && ot.status !== 'completed' && ot.status !== 'verified'
  );
  const allCompleted =
    orderTestIdsToComplete.length > 0 && remainingPendingOrderTests.length === 0;

  await prisma.$transaction([
    ...resultOps,
    ...(orderTestIdsToComplete.length > 0
      ? [
          prisma.orderTest.updateMany({
            where: { id: { in: orderTestIdsToComplete } },
            data: { status: 'completed' },
          }),
        ]
      : []),
    prisma.order.update({
      where: { id: order.id },
      data: allCompleted
        ? { status: 'completed', completedAt: new Date() }
        : { status: order.status === 'registered' ? 'in_progress' : order.status },
    }),
  ]);

  const matchedLog = await prisma.analyzerLog.create({
    data: {
      deviceId: deviceId || null,
      analyzerName,
      protocol: parsed.protocolDetected,
      sampleBarcode: matchedSampleId || order.orderNumber,
      matchedOrderId: order.id,
      savedCount: matchedOps.length,
      status: 'matched',
      rawData: rawPayload.slice(0, 8000),
      parsedData: JSON.stringify({
        sampleId: matchedSampleId || parsed.sampleId,
        matchedOrderNumber: order.orderNumber,
        patientName: order.patient.nameAr || order.patient.name,
        observations: parsed.observations,
        mappedCodes,
        unmappedCodes,
      }),
    },
  });

  if (deviceId) {
    await prisma.analyzerDevice.update({
      where: { id: deviceId },
      data: {
        lastSeenAt: new Date(),
        lastStatus: `Matched ${order.orderNumber} (${matchedOps.length} tests)`,
      },
    }).catch(() => {});
  }

  return {
    success: true,
    logId: matchedLog.id,
    status: 'matched',
    protocolDetected: parsed.protocolDetected,
    sampleBarcode: matchedSampleId || order.orderNumber,
    matchedOrderId: order.id,
    matchedOrderNumber: order.orderNumber,
    matchedPatientName: order.patient.nameAr || order.patient.name,
    savedCount: matchedOps.length,
    mappedCodes,
    unmappedCodes,
    ackPayload: parsed.ackPayload,
  };
}

export async function ingestRawAnalyzerText(options: {
  deviceId?: string | null;
  analyzerName: string;
  preferredProtocol?: AnalyzerProtocol;
  rawPayload: string;
  targetOrderId?: string | null;
  codeMappings?: Record<string, string>;
  autoSave?: boolean;
}): Promise<IngestResult> {
  const parsed = parseAnalyzerPayload(options.rawPayload, options.preferredProtocol || 'auto');
  return processParsedAnalyzerPacket({
    deviceId: options.deviceId,
    analyzerName: options.analyzerName,
    rawPayload: options.rawPayload,
    parsed,
    targetOrderId: options.targetOrderId,
    codeMappings: options.codeMappings,
    autoSave: options.autoSave,
  });
}
