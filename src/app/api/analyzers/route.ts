import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminSession, requireAuthenticatedSession } from '@/lib/auth';
import { ensureDefaultAnalyzersSeeded } from '@/lib/analyzerRegistry';
import {
  listWindowsComPorts,
  stopAnalyzerListener,
  syncAnalyzerListeners,
} from '@/lib/analyzerBridge';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    await ensureDefaultAnalyzersSeeded();
    const [runtime, devices, logs, comPorts, pendingOrders, testDefinitions] = await Promise.all([
      syncAnalyzerListeners(),
      prisma.analyzerDevice.findMany({ orderBy: { createdAt: 'asc' } }),
      prisma.analyzerLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 60,
      }),
      listWindowsComPorts(),
      prisma.order.findMany({
        where: { status: { in: ['registered', 'in_progress', 'completed'] } },
        include: { patient: true },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.testDefinition.findMany({
        select: {
          code: true,
          name: true,
          unit: true,
          category: { select: { code: true, name: true } },
        },
        orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }, { code: 'asc' }],
      }),
    ]);

    return NextResponse.json({
      devices,
      runtime,
      logs,
      comPorts,
      orders: pendingOrders,
      testDefinitions: testDefinitions.map((t) => ({
        code: t.code,
        name: t.name,
        unit: t.unit,
        categoryCode: t.category?.code || '',
        categoryName: t.category?.name || '',
      })),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json();
    const {
      id,
      profileId,
      code,
      name,
      maker,
      department,
      transport,
      protocol,
      host,
      port,
      serialPort,
      baudRate,
      dataBits,
      parity,
      stopBits,
      watchDir,
      sampleIdField,
      strictBarcodeOnly,
      frameIdleMs,
      isEnabled,
      autoSave,
      codeMappings,
      codeMappingsJson,
      suppressedCodes,
      suppressedCodesJson,
    } = body;

    const cleanPort = Math.min(65535, Math.max(1, parseInt(String(port || 5800), 10) || 5800));
    const cleanBaud = parseInt(String(baudRate || 115200), 10) || 115200;
    const cleanFrameIdle = Math.max(250, Math.min(10000, parseInt(String(frameIdleMs || 650), 10) || 650));
    const mappingsSerialized =
      typeof codeMappings === 'object' && codeMappings !== null
        ? JSON.stringify(codeMappings)
        : typeof codeMappingsJson === 'string'
        ? codeMappingsJson
        : undefined;
    const suppressedSerialized = Array.isArray(suppressedCodes)
      ? JSON.stringify(suppressedCodes.map((x) => String(x).trim()).filter(Boolean))
      : typeof suppressedCodesJson === 'string'
      ? suppressedCodesJson
      : undefined;

    let savedDevice;
    if (id) {
      savedDevice = await prisma.analyzerDevice.update({
        where: { id },
        data: {
          ...(profileId !== undefined ? { profileId: profileId ? String(profileId).trim() : null } : {}),
          ...(name !== undefined ? { name: String(name).trim() } : {}),
          ...(maker !== undefined ? { maker: String(maker).trim() } : {}),
          ...(department !== undefined ? { department: String(department).trim() } : {}),
          ...(transport !== undefined ? { transport: String(transport) } : {}),
          ...(protocol !== undefined ? { protocol: String(protocol) } : {}),
          ...(host !== undefined ? { host: String(host).trim() || '0.0.0.0' } : {}),
          ...(port !== undefined ? { port: cleanPort } : {}),
          ...(serialPort !== undefined ? { serialPort: String(serialPort).trim() || 'COM1' } : {}),
          ...(baudRate !== undefined ? { baudRate: cleanBaud } : {}),
          ...(dataBits !== undefined ? { dataBits: parseInt(String(dataBits), 10) || 8 } : {}),
          ...(parity !== undefined ? { parity: String(parity) } : {}),
          ...(stopBits !== undefined ? { stopBits: parseInt(String(stopBits), 10) || 1 } : {}),
          ...(watchDir !== undefined ? { watchDir: watchDir ? String(watchDir).trim() : null } : {}),
          ...(sampleIdField !== undefined ? { sampleIdField: String(sampleIdField).trim() || 'AUTO' } : {}),
          ...(strictBarcodeOnly !== undefined ? { strictBarcodeOnly: Boolean(strictBarcodeOnly) } : {}),
          ...(frameIdleMs !== undefined ? { frameIdleMs: cleanFrameIdle } : {}),
          ...(isEnabled !== undefined ? { isEnabled: Boolean(isEnabled) } : {}),
          ...(autoSave !== undefined ? { autoSave: Boolean(autoSave) } : {}),
          ...(mappingsSerialized !== undefined ? { codeMappingsJson: mappingsSerialized } : {}),
          ...(suppressedSerialized !== undefined ? { suppressedCodesJson: suppressedSerialized } : {}),
          ...(isEnabled !== undefined
            ? { lastStatus: isEnabled ? 'Configured & starting...' : 'Standby (Disabled)' }
            : {}),
        },
      });
    } else {
      if (!name || !code) {
        return NextResponse.json({ error: 'Device name and code are required' }, { status: 400 });
      }
      savedDevice = await prisma.analyzerDevice.create({
        data: {
          profileId: profileId ? String(profileId).trim() : null,
          code: String(code).trim().toUpperCase(),
          name: String(name).trim(),
          maker: String(maker || 'Custom Instrument').trim(),
          department: String(department || 'hematology'),
          transport: String(transport || 'tcp_server'),
          protocol: String(protocol || 'auto'),
          host: String(host || '0.0.0.0').trim(),
          port: cleanPort,
          serialPort: String(serialPort || 'COM1').trim(),
          baudRate: cleanBaud,
          dataBits: parseInt(String(dataBits || 8), 10) || 8,
          parity: String(parity || 'none'),
          stopBits: parseInt(String(stopBits || 1), 10) || 1,
          watchDir: watchDir ? String(watchDir).trim() : null,
          sampleIdField: String(sampleIdField || 'AUTO').trim() || 'AUTO',
          strictBarcodeOnly: Boolean(strictBarcodeOnly),
          frameIdleMs: cleanFrameIdle,
          isEnabled: Boolean(isEnabled),
          autoSave: autoSave !== undefined ? Boolean(autoSave) : true,
          codeMappingsJson: mappingsSerialized || '{}',
          suppressedCodesJson: suppressedSerialized || '[]',
        },
      });
    }

    const runtime = await syncAnalyzerListeners();
    return NextResponse.json({
      success: true,
      device: savedDevice,
      runtime,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const url = new URL(request.url);
    let id = url.searchParams.get('id');
    if (!id) {
      const body = await request.json().catch(() => ({}));
      id = body?.id;
    }
    if (!id) {
      return NextResponse.json({ error: 'Device id is required' }, { status: 400 });
    }
    stopAnalyzerListener(id);
    await prisma.analyzerDevice.delete({ where: { id } });
    const runtime = await syncAnalyzerListeners();
    return NextResponse.json({ success: true, runtime });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
