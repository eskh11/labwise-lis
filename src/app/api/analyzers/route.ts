import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureDefaultAnalyzersSeeded } from '@/lib/analyzerRegistry';
import { listWindowsComPorts, syncAnalyzerListeners } from '@/lib/analyzerBridge';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDefaultAnalyzersSeeded();
    const [runtime, devices, logs, comPorts, pendingOrders] = await Promise.all([
      syncAnalyzerListeners(),
      prisma.analyzerDevice.findMany({ orderBy: { createdAt: 'asc' } }),
      prisma.analyzerLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
      listWindowsComPorts(),
      prisma.order.findMany({
        where: { status: { in: ['registered', 'in_progress', 'completed'] } },
        include: { patient: true },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
    ]);

    return NextResponse.json({
      devices,
      runtime,
      logs,
      comPorts,
      orders: pendingOrders,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      id,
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
      isEnabled,
      autoSave,
      codeMappings,
      codeMappingsJson,
    } = body;

    const cleanPort = Math.min(65535, Math.max(1, parseInt(String(port || 5800), 10) || 5800));
    const cleanBaud = parseInt(String(baudRate || 115200), 10) || 115200;
    const mappingsSerialized =
      typeof codeMappings === 'object' && codeMappings !== null
        ? JSON.stringify(codeMappings)
        : typeof codeMappingsJson === 'string'
        ? codeMappingsJson
        : undefined;

    let savedDevice;
    if (id) {
      savedDevice = await prisma.analyzerDevice.update({
        where: { id },
        data: {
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
          ...(isEnabled !== undefined ? { isEnabled: Boolean(isEnabled) } : {}),
          ...(autoSave !== undefined ? { autoSave: Boolean(autoSave) } : {}),
          ...(mappingsSerialized !== undefined ? { codeMappingsJson: mappingsSerialized } : {}),
          lastStatus: isEnabled ? 'Configured & starting...' : 'Standby (Disabled)',
        },
      });
    } else {
      if (!name || !code) {
        return NextResponse.json({ error: 'Device name and code are required' }, { status: 400 });
      }
      savedDevice = await prisma.analyzerDevice.create({
        data: {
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
          isEnabled: Boolean(isEnabled),
          autoSave: autoSave !== undefined ? Boolean(autoSave) : true,
          codeMappingsJson: mappingsSerialized || '{}',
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
