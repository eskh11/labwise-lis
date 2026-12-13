import net from 'node:net';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminSession } from '@/lib/auth';
import {
  type AnalyzerProtocol,
  buildSamplePce210nPacket,
} from '@/lib/analyzerParsers';
import { ingestRawAnalyzerText } from '@/lib/analyzerProcessor';
import { syncAnalyzerListeners } from '@/lib/analyzerBridge';

function sendViaRealTcpSocket(
  port: number,
  payload: string,
  host = '127.0.0.1'
): Promise<{ sent: boolean; ackHex: string; ackText: string }> {
  return new Promise((resolve, reject) => {
    const client = net.createConnection({ host, port });
    let ackBuf = Buffer.alloc(0);
    let settled = false;

    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      try {
        client.destroy();
      } catch {}
      if (err) return reject(err);
      resolve({
        sent: true,
        ackHex: ackBuf.toString('hex'),
        ackText: ackBuf.toString('latin1').replace(/[\x00-\x1f]/g, (ch) => `<0x${ch.charCodeAt(0).toString(16).padStart(2, '0')}>`),
      });
    };

    const timer = setTimeout(() => finish(), 900);

    client.on('connect', () => {
      client.write(Buffer.from(payload, 'latin1'));
    });

    client.on('data', (chunk: Buffer) => {
      ackBuf = Buffer.concat([ackBuf, chunk]);
      // Wait briefly for remaining ACK bytes then resolve
      setTimeout(() => {
        clearTimeout(timer);
        finish();
      }, 180);
    });

    client.on('error', (err) => {
      clearTimeout(timer);
      finish(err);
    });
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json();
    const {
      deviceId,
      format = 'hl7',
      sampleId = 'OBR-00001',
      rawPayload,
      viaTcpLoopback = false,
      customValues,
    } = body;

    const device = deviceId
      ? await prisma.analyzerDevice.findUnique({ where: { id: deviceId } })
      : await prisma.analyzerDevice.findFirst({ orderBy: { createdAt: 'asc' } });

    if (!device) {
      return NextResponse.json({ error: 'Analyzer device not found' }, { status: 404 });
    }

    const packetString =
      typeof rawPayload === 'string' && rawPayload.trim().length > 0
        ? rawPayload
        : buildSamplePce210nPacket(
            format === 'astm' || format === 'erma_pce210' ? format : 'hl7',
            String(sampleId || '122'),
            customValues
          );

    if (viaTcpLoopback) {
      // Ensure listener is active first
      if (!device.isEnabled || device.transport !== 'tcp_server') {
        await prisma.analyzerDevice.update({
          where: { id: device.id },
          data: {
            isEnabled: true,
            transport: 'tcp_server',
            lastStatus: 'Listening (Loopback Active)',
          },
        });
      }

      const runtime = await syncAnalyzerListeners();
      const rt = runtime[device.id];
      if (rt?.state === 'error') {
        return NextResponse.json(
          { error: `Cannot open TCP port ${device.port}: ${rt.lastError}` },
          { status: 500 }
        );
      }

      const beforeTs = new Date(Date.now() - 250);
      const tcpRes = await sendViaRealTcpSocket(device.port, packetString, '127.0.0.1');

      // Wait briefly for async socket data handler to finish Prisma transaction
      let latestLog = null;
      for (let i = 0; i < 12; i++) {
        latestLog = await prisma.analyzerLog.findFirst({
          where: {
            deviceId: device.id,
            createdAt: { gte: beforeTs },
          },
          orderBy: { createdAt: 'desc' },
        });
        if (latestLog) break;
        await new Promise((r) => setTimeout(r, 100));
      }

      return NextResponse.json({
        mode: 'tcp_loopback',
        tcpPort: device.port,
        ackReceived: tcpRes.ackText || '(No ACK)',
        ackHex: tcpRes.ackHex,
        packetPreview: packetString.replace(/[\x00-\x1f]/g, (ch) => `<0x${ch.charCodeAt(0).toString(16).padStart(2, '0')}>`),
        log: latestLog,
      });
    }

    // Direct ingest (raw paste / dry test)
    let mappings: Record<string, string> = {};
    try {
      mappings = JSON.parse(device.codeMappingsJson || '{}');
    } catch {
      mappings = {};
    }

    const result = await ingestRawAnalyzerText({
      deviceId: device.id,
      analyzerName: device.name,
      preferredProtocol: (format && format !== 'auto'
        ? format
        : device.protocol || 'auto') as AnalyzerProtocol,
      rawPayload: packetString,
      codeMappings: mappings,
      sampleIdField: (device.sampleIdField || 'AUTO') as any,
      strictBarcodeOnly: Boolean(device.strictBarcodeOnly),
      autoSave: true,
    });

    return NextResponse.json({
      mode: 'direct_ingest',
      packetPreview: packetString.replace(/[\x00-\x1f]/g, (ch) => `<0x${ch.charCodeAt(0).toString(16).padStart(2, '0')}>`),
      result,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
