import { NextResponse } from 'next/server';
import { execFile } from 'node:child_process';
import prisma from '@/lib/prisma';
import { requireAdminSession } from '@/lib/auth';
import {
  applyAnalyzerFirewallRules,
  inspectPreparePcStatus,
} from '@/lib/analyzerDiscovery';

export const dynamic = 'force-dynamic';

async function getConfiguredTcpPorts(): Promise<number[]> {
  const devices = await prisma.analyzerDevice.findMany({
    select: { port: true, transport: true, isEnabled: true },
  });
  return Array.from(
    new Set(
      devices
        .filter((d) => (d.transport === 'tcp_server' || d.transport === 'tcp_client') && d.port > 0)
        .map((d) => d.port)
    )
  );
}

export async function GET() {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const configuredPorts = await getConfiguredTcpPorts();
    const report = await inspectPreparePcStatus(configuredPorts);
    return NextResponse.json({
      ...report,
      configuredPorts,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json().catch(() => ({}));
    const action = String(body?.action || 'apply_firewall');
    const configuredPorts = await getConfiguredTcpPorts();

    if (action === 'open_power_settings') {
      if (process.platform === 'win32') {
        execFile('control.exe', ['powercfg.cpl'], () => {});
      }
      return NextResponse.json({
        success: true,
        message: 'Opened Windows Power Options.',
      });
    }

    if (action === 'open_network_settings') {
      if (process.platform === 'win32') {
        execFile('control.exe', ['ncpa.cpl'], () => {});
      }
      return NextResponse.json({
        success: true,
        message: 'Opened Windows Network Connections (ncpa.cpl).',
      });
    }

    const extraPorts = Array.isArray(body?.extraPorts)
      ? body.extraPorts.map((p: unknown) => parseInt(String(p), 10)).filter((p: number) => p > 0 && p <= 65535)
      : [];

    const allPorts = Array.from(new Set([...configuredPorts, ...extraPorts]));
    const firewallResult = await applyAnalyzerFirewallRules(allPorts);
    const report = await inspectPreparePcStatus(configuredPorts);

    return NextResponse.json({
      ...firewallResult,
      report,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
