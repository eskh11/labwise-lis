import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import {
  isPrivateLanOrLoopbackIp,
  probeSingleHostPort,
  scanLanForAnalyzers,
} from '@/lib/analyzerDiscovery';
import { listWindowsComPorts } from '@/lib/analyzerBridge';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json().catch(() => ({}));
    const action = String(body?.action || 'scan');

    if (action === 'probe') {
      const host = String(body?.host || '127.0.0.1').trim();
      const port = parseInt(String(body?.port || 5000), 10);
      if (!isPrivateLanOrLoopbackIp(host) || !Number.isFinite(port) || port < 1 || port > 65535) {
        return NextResponse.json(
          { error: 'Valid private LAN/Tailscale IPv4 address and TCP port (1-65535) are required' },
          { status: 400 }
        );
      }
      const [probe, comPorts] = await Promise.all([
        probeSingleHostPort(host, port, Number(body?.timeoutMs) || 650, Boolean(body?.sendEnq)),
        listWindowsComPorts(),
      ]);
      return NextResponse.json({
        mode: 'probe',
        probe,
        comPorts,
      });
    }

    const rawTargetIp = body?.targetIp ? String(body.targetIp).trim() : undefined;
    if (rawTargetIp && !isPrivateLanOrLoopbackIp(rawTargetIp)) {
      return NextResponse.json(
        { error: 'targetIp must be a private LAN/Tailscale/loopback IPv4 address' },
        { status: 400 }
      );
    }

    const ports = Array.isArray(body?.ports)
      ? body.ports
          .map((p: unknown) => parseInt(String(p), 10))
          .filter((p: number) => Number.isFinite(p) && p > 0 && p <= 65535)
      : undefined;

    const [scanResult, comPorts] = await Promise.all([
      scanLanForAnalyzers({
        targetIp: rawTargetIp,
        scanSubnet: body?.scanSubnet !== false,
        mode: body?.mode === 'full' ? 'full' : 'fast',
        ports,
        timeoutMs: body?.timeoutMs ? Number(body.timeoutMs) : undefined,
      }),
      listWindowsComPorts(),
    ]);

    return NextResponse.json({
      mode: 'scan',
      ...scanResult,
      comPorts,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
