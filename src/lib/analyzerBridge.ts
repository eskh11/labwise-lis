import net from 'node:net';
import dgram from 'node:dgram';
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import prisma from '@/lib/prisma';
import {
  type AnalyzerProtocol,
  type SampleIdFieldMode,
  extractFramedPackets,
  parseAnalyzerPayload,
} from '@/lib/analyzerParsers';
import { processParsedAnalyzerPacket } from '@/lib/analyzerProcessor';
import { ensureDefaultAnalyzersSeeded } from '@/lib/analyzerRegistry';

export interface AnalyzerRuntimeInfo {
  deviceId: string;
  transport: string;
  state: 'stopped' | 'listening' | 'connecting' | 'connected' | 'watching' | 'error';
  detail: string;
  activeClients: number;
  lastError?: string;
}

interface ActiveListenerHandle {
  signature: string;
  info: AnalyzerRuntimeInfo;
  stop: () => void;
}

const globalForBridge = globalThis as unknown as {
  __labwiseAnalyzerListeners?: Map<string, ActiveListenerHandle>;
  __labwiseBridgeInitialized?: boolean;
};

function getListenerMap(): Map<string, ActiveListenerHandle> {
  if (!globalForBridge.__labwiseAnalyzerListeners) {
    globalForBridge.__labwiseAnalyzerListeners = new Map();
  }
  return globalForBridge.__labwiseAnalyzerListeners;
}

export async function listWindowsComPorts(): Promise<string[]> {
  if (process.platform !== 'win32') return [];
  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        '[System.IO.Ports.SerialPort]::GetPortNames() | Sort-Object | ConvertTo-Json -Compress',
      ],
      { timeout: 3000 },
      (err, stdout) => {
        if (err || !stdout.trim()) return resolve([]);
        try {
          const parsed = JSON.parse(stdout.trim());
          if (Array.isArray(parsed)) return resolve(parsed.filter(Boolean));
          if (typeof parsed === 'string') return resolve([parsed]);
          resolve([]);
        } catch {
          resolve([]);
        }
      }
    );
  });
}

async function handleBufferedStream(options: {
  deviceId: string;
  analyzerName: string;
  preferredProtocol: AnalyzerProtocol;
  sampleIdField?: SampleIdFieldMode;
  strictBarcodeOnly?: boolean;
  suppressedCodes?: string[];
  autoSave: boolean;
  codeMappings: Record<string, string>;
  rawText: string;
  replyFn?: (bytes: string) => void;
}) {
  const {
    deviceId,
    analyzerName,
    preferredProtocol,
    sampleIdField,
    strictBarcodeOnly,
    suppressedCodes,
    autoSave,
    codeMappings,
    rawText,
    replyFn,
  } = options;

  const parsed = parseAnalyzerPayload(rawText, preferredProtocol, {
    sampleIdField: sampleIdField || 'AUTO',
  });
  const res = await processParsedAnalyzerPacket({
    deviceId,
    analyzerName,
    rawPayload: rawText,
    parsed,
    codeMappings,
    strictBarcodeOnly,
    suppressedCodes,
    autoSave,
  });

  if (replyFn && res.ackPayload) {
    replyFn(res.ackPayload);
  }
}

function buildDeviceSignature(dev: {
  profileId?: string | null;
  transport: string;
  protocol: string;
  host: string;
  port: number;
  serialPort: string;
  baudRate: number;
  dataBits: number;
  parity: string;
  stopBits: number;
  watchDir: string | null;
  sampleIdField?: string;
  strictBarcodeOnly?: boolean;
  frameIdleMs?: number;
  isEnabled: boolean;
  autoSave: boolean;
  codeMappingsJson: string;
  suppressedCodesJson?: string;
}): string {
  return JSON.stringify({
    profileId: dev.profileId || null,
    transport: dev.transport,
    protocol: dev.protocol,
    host: dev.host,
    port: dev.port,
    serialPort: dev.serialPort,
    baudRate: dev.baudRate,
    dataBits: dev.dataBits,
    parity: dev.parity,
    stopBits: dev.stopBits,
    watchDir: dev.watchDir,
    sampleIdField: dev.sampleIdField || 'AUTO',
    strictBarcodeOnly: Boolean(dev.strictBarcodeOnly),
    frameIdleMs: Number(dev.frameIdleMs || 650),
    isEnabled: dev.isEnabled,
    autoSave: dev.autoSave,
    codeMappingsJson: dev.codeMappingsJson,
    suppressedCodesJson: dev.suppressedCodesJson || '[]',
  });
}

function parseMappings(jsonStr: string): Record<string, string> {
  try {
    return JSON.parse(jsonStr || '{}');
  } catch {
    return {};
  }
}

function parseSuppressedCodes(jsonStr?: string | null): string[] {
  try {
    const arr = JSON.parse(jsonStr || '[]');
    return Array.isArray(arr) ? arr.map((x) => String(x)) : [];
  } catch {
    return [];
  }
}

function attachSocketHandlers(
  socket: net.Socket,
  device: {
    id: string;
    name: string;
    protocol: string;
    sampleIdField?: string;
    strictBarcodeOnly?: boolean;
    frameIdleMs?: number;
    autoSave: boolean;
    codeMappingsJson: string;
    suppressedCodesJson?: string;
  },
  handle: ActiveListenerHandle
) {
  let buffer = '';
  let astmSessionFrames: string[] = [];
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  const codeMappings = parseMappings(device.codeMappingsJson);
  const suppressedCodes = parseSuppressedCodes(device.suppressedCodesJson);
  const preferredProtocol = (device.protocol || 'auto') as AnalyzerProtocol;
  const sampleIdField = (device.sampleIdField || 'AUTO') as SampleIdFieldMode;
  const strictBarcodeOnly = Boolean(device.strictBarcodeOnly);
  const idleMs = Math.max(250, Math.min(10000, Number(device.frameIdleMs) || 650));

  const flushAstmSession = () => {
    if (astmSessionFrames.length === 0) return;
    const combined = astmSessionFrames.join('');
    astmSessionFrames = [];
    void handleBufferedStream({
      deviceId: device.id,
      analyzerName: device.name,
      preferredProtocol,
      sampleIdField,
      strictBarcodeOnly,
      suppressedCodes,
      autoSave: device.autoSave,
      codeMappings,
      rawText: combined,
    }).catch((err) => {
      console.error(`[AnalyzerBridge:${device.name}] Error processing ASTM session:`, err);
    });
  };

  const flushIfUnframed = () => {
    flushAstmSession();
    const trimmed = buffer.trim();
    if (!trimmed) return;
    const raw = buffer;
    buffer = '';
    void handleBufferedStream({
      deviceId: device.id,
      analyzerName: device.name,
      preferredProtocol,
      sampleIdField,
      strictBarcodeOnly,
      suppressedCodes,
      autoSave: device.autoSave,
      codeMappings,
      rawText: raw,
      replyFn: (ack) => {
        if (!socket.destroyed) socket.write(ack);
      },
    }).catch((err) => {
      console.error(`[AnalyzerBridge:${device.name}] Error processing packet:`, err);
    });
  };

  socket.on('data', (chunk: Buffer) => {
    if (idleTimer) clearTimeout(idleTimer);
    buffer += chunk.toString('latin1');

    const { packets, remainder } = extractFramedPackets(buffer, preferredProtocol);
    buffer = remainder;

    for (const pkt of packets) {
      if (pkt.immediateAck && !socket.destroyed) {
        socket.write(pkt.immediateAck);
      }
      if (pkt.isAstmEot) {
        if (astmSessionFrames.length > 0) {
          const combinedEot = astmSessionFrames.join('');
          astmSessionFrames = [];
          void handleBufferedStream({
            deviceId: device.id,
            analyzerName: device.name,
            preferredProtocol,
            sampleIdField,
            strictBarcodeOnly,
            suppressedCodes,
            autoSave: device.autoSave,
            codeMappings,
            rawText: combinedEot,
          }).catch((err) => {
            console.error(`[AnalyzerBridge:${device.name}] Error processing ASTM EOT session:`, err);
          });
        }
        continue;
      }
      if (!pkt.raw.trim()) {
        // Standalone ASTM ENQ / control byte
        continue;
      }
      if (pkt.isIntermediateAstm) {
        astmSessionFrames.push(pkt.raw);
        continue;
      }

      const fullPayload =
        astmSessionFrames.length > 0
          ? [...astmSessionFrames, pkt.raw].join('')
          : pkt.raw;
      astmSessionFrames = [];

      void handleBufferedStream({
        deviceId: device.id,
        analyzerName: device.name,
        preferredProtocol,
        sampleIdField,
        strictBarcodeOnly,
        suppressedCodes,
        autoSave: device.autoSave,
        codeMappings,
        rawText: fullPayload,
        replyFn: (ack) => {
          if (!socket.destroyed && !pkt.immediateAck) socket.write(ack);
        },
      }).catch((err) => {
        console.error(`[AnalyzerBridge:${device.name}] Packet error:`, err);
      });
    }

    if (buffer.trim() || astmSessionFrames.length > 0) {
      idleTimer = setTimeout(
        flushIfUnframed,
        astmSessionFrames.length > 0 ? Math.max(2500, idleMs) : idleMs
      );
    }
  });

  socket.on('close', () => {
    if (idleTimer) clearTimeout(idleTimer);
    flushIfUnframed();
    handle.info.activeClients = Math.max(0, handle.info.activeClients - 1);
  });

  socket.on('error', (err) => {
    handle.info.lastError = err.message;
  });
}

function startTcpServer(device: any): ActiveListenerHandle {
  const bindHost = device.host || '0.0.0.0';
  const handle: ActiveListenerHandle = {
    signature: buildDeviceSignature(device),
    info: {
      deviceId: device.id,
      transport: 'tcp_server',
      state: 'listening',
      detail: `TCP+UDP listening on ${bindHost}:${device.port}`,
      activeClients: 0,
    },
    stop: () => {},
  };

  const sockets = new Set<net.Socket>();
  const server = net.createServer((socket) => {
    sockets.add(socket);
    handle.info.activeClients += 1;
    handle.info.detail = `Connected from ${socket.remoteAddress || 'client'} on :${device.port}`;
    socket.on('close', () => sockets.delete(socket));
    attachSocketHandlers(socket, device, handle);
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    handle.info.state = 'error';
    handle.info.lastError =
      err.code === 'EADDRINUSE'
        ? `Port ${device.port} is already in use`
        : err.message;
    handle.info.detail = handle.info.lastError;
  });

  server.listen(device.port, bindHost, () => {
    handle.info.state = 'listening';
    handle.info.detail = `TCP+UDP Server listening on ${bindHost}:${device.port}`;
  });

  // Also bind UDP on the same port to catch analyzers that send broadcast/datagram packets
  const udpSocket = dgram.createSocket({ type: 'udp4', reuseAddr: true });
  const preferredProtocol = (device.protocol || 'auto') as AnalyzerProtocol;
  const codeMappings = parseMappings(device.codeMappingsJson);

  udpSocket.on('message', (msg: Buffer, rinfo) => {
    const raw = msg.toString('latin1');
    handle.info.detail = `UDP packet (${msg.length}B) from ${rinfo.address}:${rinfo.port}`;
    const { packets, remainder } = extractFramedPackets(raw, preferredProtocol);
    const extracted = packets.map((p) => p.raw).filter((s) => s.trim());
    const payloads =
      extracted.length > 0
        ? extracted
        : remainder.trim()
        ? [remainder]
        : raw.trim()
        ? [raw]
        : [];

    for (const payload of payloads) {
      void handleBufferedStream({
        deviceId: device.id,
        analyzerName: device.name,
        preferredProtocol,
        sampleIdField: (device.sampleIdField || 'AUTO') as SampleIdFieldMode,
        strictBarcodeOnly: Boolean(device.strictBarcodeOnly),
        suppressedCodes: parseSuppressedCodes(device.suppressedCodesJson),
        autoSave: device.autoSave,
        codeMappings,
        rawText: payload,
        replyFn: (ack) => {
          udpSocket.send(Buffer.from(ack, 'latin1'), rinfo.port, rinfo.address, () => {});
        },
      }).catch((err) => {
        console.error(`[AnalyzerBridge:${device.name}] UDP packet error:`, err);
      });
    }
  });

  udpSocket.on('listening', () => {
    try {
      udpSocket.setBroadcast(true);
    } catch {}
  });

  udpSocket.on('error', () => {
    // Keep TCP listener healthy even if UDP bind collides on loopback interface
  });

  try {
    udpSocket.bind(device.port, bindHost);
  } catch {}

  handle.stop = () => {
    for (const s of Array.from(sockets)) {
      try {
        s.destroy();
      } catch {}
    }
    try {
      server.close();
    } catch {}
    try {
      udpSocket.close();
    } catch {}
  };

  return handle;
}

function startTcpClient(device: any): ActiveListenerHandle {
  let stopped = false;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let currentSocket: net.Socket | null = null;

  const targetHost = device.host && device.host !== '0.0.0.0' ? device.host : '127.0.0.1';
  const handle: ActiveListenerHandle = {
    signature: buildDeviceSignature(device),
    info: {
      deviceId: device.id,
      transport: 'tcp_client',
      state: 'connecting',
      detail: `Connecting to ${targetHost}:${device.port}`,
      activeClients: 0,
    },
    stop: () => {
      stopped = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (currentSocket && !currentSocket.destroyed) {
        currentSocket.destroy();
      }
    },
  };

  const connectLoop = () => {
    if (stopped) return;
    handle.info.state = 'connecting';
    handle.info.detail = `Connecting to ${targetHost}:${device.port}...`;

    const socket = net.createConnection({ host: targetHost, port: device.port });
    currentSocket = socket;

    socket.on('connect', () => {
      handle.info.state = 'connected';
      handle.info.activeClients = 1;
      handle.info.lastError = undefined;
      handle.info.detail = `Connected to analyzer ${targetHost}:${device.port}`;
    });

    attachSocketHandlers(socket, device, handle);

    socket.on('error', (err) => {
      handle.info.state = 'error';
      handle.info.lastError = err.message;
      handle.info.detail = `TCP Client retry (${targetHost}:${device.port}): ${err.message}`;
    });

    socket.on('close', () => {
      handle.info.activeClients = 0;
      if (!stopped) {
        reconnectTimer = setTimeout(connectLoop, 5000);
      }
    });
  };

  connectLoop();
  return handle;
}

function startSerialComListener(device: any): ActiveListenerHandle {
  let stopped = false;
  let proc: ChildProcessWithoutNullStreams | null = null;
  const codeMappings = parseMappings(device.codeMappingsJson);
  const preferredProtocol = (device.protocol || 'auto') as AnalyzerProtocol;

  const handle: ActiveListenerHandle = {
    signature: buildDeviceSignature(device),
    info: {
      deviceId: device.id,
      transport: 'serial',
      state: 'connecting',
      detail: `Opening ${device.serialPort} (${device.baudRate}-${device.dataBits}-${device.parity[0]?.toUpperCase() || 'N'}-${device.stopBits})`,
      activeClients: 0,
    },
    stop: () => {
      stopped = true;
      if (proc && !proc.killed) {
        try {
          proc.kill();
        } catch {}
      }
    },
  };

  if (process.platform !== 'win32') {
    handle.info.state = 'error';
    handle.info.lastError = 'Built-in Windows COM helper requires Windows OS.';
    handle.info.detail = handle.info.lastError;
    return handle;
  }

  const parityMap: Record<string, string> = {
    none: 'None',
    even: 'Even',
    odd: 'Odd',
  };
  const parityName = parityMap[device.parity?.toLowerCase()] || 'None';
  const stopName = device.stopBits === 2 ? 'Two' : 'One';

  const psScript = `
$ErrorActionPreference = 'Stop'
$portName = '${String(device.serialPort).replace(/'/g, '')}'
$baud = ${Number(device.baudRate) || 115200}
$dataBits = ${Number(device.dataBits) || 8}
$parity = [System.IO.Ports.Parity]::${parityName}
$stopBits = [System.IO.Ports.StopBits]::${stopName}

$sp = New-Object System.IO.Ports.SerialPort($portName, $baud, $parity, $dataBits, $stopBits)
$sp.ReadTimeout = 250
$sp.Open()
[Console]::Out.WriteLine("LABWISE_READY:" + $portName)
[Console]::Out.Flush()

$buf = New-Object System.Collections.Generic.List[byte]
$lastByteAt = [DateTime]::UtcNow
try {
  while ($sp.IsOpen) {
    while ([Console]::In.Peek() -ge 0) {
      $cmd = [Console]::In.ReadLine()
      if ($cmd -and $cmd.StartsWith("ACK_B64:")) {
        $ackBytes = [Convert]::FromBase64String($cmd.Substring(8))
        $sp.Write($ackBytes, 0, $ackBytes.Length)
      }
    }
    try {
      $b = $sp.ReadByte()
      if ($b -ge 0) {
        $buf.Add([byte]$b)
        $lastByteAt = [DateTime]::UtcNow
        if ($b -eq 3 -or $b -eq 4 -or $b -eq 5 -or ($buf.Count -ge 2 -and $buf[$buf.Count-2] -eq 28 -and $b -eq 13)) {
          $b64 = [Convert]::ToBase64String($buf.ToArray())
          [Console]::Out.WriteLine("LABWISE_PKT:" + $b64)
          [Console]::Out.Flush()
          $buf.Clear()
        }
      }
    } catch [System.TimeoutException] {
      if ($buf.Count -gt 0 -and ([DateTime]::UtcNow - $lastByteAt).TotalMilliseconds -ge 500) {
        $b64 = [Convert]::ToBase64String($buf.ToArray())
        [Console]::Out.WriteLine("LABWISE_PKT:" + $b64)
        [Console]::Out.Flush()
        $buf.Clear()
      }
    }
  }
} finally {
  if ($sp.IsOpen) { $sp.Close() }
}
`;

  proc = spawn('powershell.exe', ['-NoProfile', '-Command', psScript]);
  let stdoutBuf = '';
  let streamAcc = '';

  proc.stdout.on('data', (chunk: Buffer) => {
    stdoutBuf += chunk.toString('utf8');
    const lines = stdoutBuf.split(/\r?\n/);
    stdoutBuf = lines.pop() || '';

    for (const line of lines) {
      if (line.startsWith('LABWISE_READY:')) {
        handle.info.state = 'connected';
        handle.info.activeClients = 1;
        handle.info.lastError = undefined;
        handle.info.detail = `COM Active: ${device.serialPort} @ ${device.baudRate}`;
      } else if (line.startsWith('LABWISE_PKT:')) {
        const rawBytes = Buffer.from(line.slice(12), 'base64');
        streamAcc += rawBytes.toString('latin1');
        const { packets, remainder } = extractFramedPackets(streamAcc, preferredProtocol);
        streamAcc = remainder;

        const sendAck = (ack: string) => {
          if (proc && !proc.killed && proc.stdin.writable) {
            proc.stdin.write(`ACK_B64:${Buffer.from(ack, 'latin1').toString('base64')}\n`);
          }
        };

        if (packets.length > 0) {
          for (const pkt of packets) {
            if (pkt.immediateAck) sendAck(pkt.immediateAck);
            if (pkt.raw.trim()) {
              void handleBufferedStream({
                deviceId: device.id,
                analyzerName: device.name,
                preferredProtocol,
                sampleIdField: (device.sampleIdField || 'AUTO') as SampleIdFieldMode,
                strictBarcodeOnly: Boolean(device.strictBarcodeOnly),
                suppressedCodes: parseSuppressedCodes(device.suppressedCodesJson),
                autoSave: device.autoSave,
                codeMappings,
                rawText: pkt.raw,
                replyFn: sendAck,
              });
            }
          }
        } else if (streamAcc.trim()) {
          const textToParse = streamAcc;
          streamAcc = '';
          void handleBufferedStream({
            deviceId: device.id,
            analyzerName: device.name,
            preferredProtocol,
            sampleIdField: (device.sampleIdField || 'AUTO') as SampleIdFieldMode,
            strictBarcodeOnly: Boolean(device.strictBarcodeOnly),
            suppressedCodes: parseSuppressedCodes(device.suppressedCodesJson),
            autoSave: device.autoSave,
            codeMappings,
            rawText: textToParse,
            replyFn: sendAck,
          });
        }
      }
    }
  });

  proc.stderr.on('data', (chunk: Buffer) => {
    const errText = chunk.toString('utf8').trim();
    if (errText && !stopped) {
      handle.info.state = 'error';
      handle.info.lastError = errText.split(/\r?\n/)[0];
      handle.info.detail = `${device.serialPort}: ${handle.info.lastError}`;
    }
  });

  proc.on('close', (code) => {
    handle.info.activeClients = 0;
    if (!stopped && handle.info.state !== 'error') {
      handle.info.state = 'error';
      handle.info.lastError = `Serial bridge exited (code ${code})`;
      handle.info.detail = handle.info.lastError;
    }
  });

  return handle;
}

function startFolderWatcher(device: any): ActiveListenerHandle {
  const dir = device.watchDir?.trim()
    ? path.resolve(device.watchDir.trim())
    : path.join(process.cwd(), 'analyzer-inbox', device.code.toLowerCase());
  const processedDir = path.join(dir, 'processed');

  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(processedDir, { recursive: true });

  const handle: ActiveListenerHandle = {
    signature: buildDeviceSignature(device),
    info: {
      deviceId: device.id,
      transport: 'folder',
      state: 'watching',
      detail: `Watching folder: ${dir}`,
      activeClients: 0,
    },
    stop: () => {},
  };

  const codeMappings = parseMappings(device.codeMappingsJson);
  const preferredProtocol = (device.protocol || 'auto') as AnalyzerProtocol;
  let busy = false;

  const timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isFile()) continue;
        if (!/\.(txt|hl7|astm|csv|dat|log|xml)$/i.test(entry.name)) continue;
        const fullPath = path.join(dir, entry.name);
        const content = fs.readFileSync(fullPath, 'latin1');
        if (content.trim()) {
          await handleBufferedStream({
            deviceId: device.id,
            analyzerName: device.name,
            preferredProtocol,
            sampleIdField: (device.sampleIdField || 'AUTO') as SampleIdFieldMode,
            strictBarcodeOnly: Boolean(device.strictBarcodeOnly),
            suppressedCodes: parseSuppressedCodes(device.suppressedCodesJson),
            autoSave: device.autoSave,
            codeMappings,
            rawText: content,
          });
        }
        const dest = path.join(processedDir, `${Date.now()}-${entry.name}`);
        fs.renameSync(fullPath, dest);
      }
    } catch (err: any) {
      handle.info.lastError = err?.message || 'Folder watch error';
    } finally {
      busy = false;
    }
  }, 2500);

  handle.stop = () => clearInterval(timer);
  return handle;
}

export function stopAnalyzerListener(deviceId: string) {
  const map = getListenerMap();
  const existing = map.get(deviceId);
  if (existing) {
    existing.stop();
    map.delete(deviceId);
  }
}

export async function syncAnalyzerListeners(): Promise<Record<string, AnalyzerRuntimeInfo>> {
  const devices = await prisma.analyzerDevice.findMany({
    orderBy: { createdAt: 'asc' },
  });
  const map = getListenerMap();
  const activeIds = new Set(devices.map((d) => d.id));

  // Stop removed devices
  for (const existingId of Array.from(map.keys())) {
    if (!activeIds.has(existingId)) {
      stopAnalyzerListener(existingId);
    }
  }

  for (const device of devices) {
    if (!device.isEnabled) {
      stopAnalyzerListener(device.id);
      continue;
    }

    const sig = buildDeviceSignature(device);
    const existing = map.get(device.id);
    if (existing && existing.signature === sig) {
      continue;
    }

    stopAnalyzerListener(device.id);

    let createdHandle: ActiveListenerHandle;
    if (device.transport === 'tcp_client') {
      createdHandle = startTcpClient(device);
    } else if (device.transport === 'serial') {
      createdHandle = startSerialComListener(device);
    } else if (device.transport === 'folder') {
      createdHandle = startFolderWatcher(device);
    } else {
      createdHandle = startTcpServer(device);
    }
    map.set(device.id, createdHandle);
  }

  const out: Record<string, AnalyzerRuntimeInfo> = {};
  for (const d of devices) {
    const running = map.get(d.id);
    out[d.id] = running
      ? { ...running.info }
      : {
          deviceId: d.id,
          transport: d.transport,
          state: 'stopped',
          detail: 'Standby (Listener disabled)',
          activeClients: 0,
        };
  }
  return out;
}

export function getRuntimeStatusMap(): Record<string, AnalyzerRuntimeInfo> {
  const map = getListenerMap();
  const out: Record<string, AnalyzerRuntimeInfo> = {};
  for (const [id, handle] of Array.from(map.entries())) {
    out[id] = { ...handle.info };
  }
  return out;
}

export function ensureBridgeBootedOnce() {
  if (process.env.NEXT_PHASE === 'phase-production-build') return;
  if (globalForBridge.__labwiseBridgeInitialized) return;
  globalForBridge.__labwiseBridgeInitialized = true;
  void ensureDefaultAnalyzersSeeded()
    .then(() => syncAnalyzerListeners())
    .catch(() => {});
}
