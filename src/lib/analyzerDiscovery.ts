import net from 'node:net';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  STANDARD_ANALYZER_DISCOVERY_PORTS,
  matchCatalogProfilesForPort,
  type AnalyzerProfileTemplate,
} from '@/lib/analyzerCatalog';
import { listWindowsComPorts } from '@/lib/analyzerBridge';

const execFileAsync = promisify(execFile);

export interface NetworkAdapterInfo {
  name: string;
  description: string;
  ip: string;
  subnetMask: string;
  prefixLength: number;
  cidr: string;
  subnetPrefix: string;
  gateway: string | null;
  kind: 'ethernet' | 'wifi' | 'tailscale' | 'virtual' | 'other';
  isPrimaryLan: boolean;
  dhcpEnabled: boolean | null;
  linkStatus: string;
}

export interface PreparePcReport {
  adapters: NetworkAdapterInfo[];
  primaryLanIp: string | null;
  primarySubnetPrefix: string | null;
  tailscaleIp: string | null;
  hasWiredEthernet: boolean;
  hasStaticPrimaryIp: boolean | null;
  powerPlan: {
    acSleepMinutes: number | null;
    isNeverSleepOnAc: boolean;
    rawDetail: string;
  };
  firewall: {
    checked: boolean;
    httpsRuleOk: boolean;
    openPorts: number[];
    missingPorts: number[];
    detail: string;
  };
  comPorts: string[];
  checkedAt: string;
}

export interface DiscoveredEndpoint {
  ip: string;
  port: number;
  latencyMs: number;
  bannerText?: string;
  suggestedProfiles: Array<{
    id: string;
    vendor: string;
    displayName: string;
    department: string;
    protocol: AnalyzerProfileTemplate['protocol'];
    recommendedTransport: AnalyzerProfileTemplate['recommendedTransport'];
    sampleIdField: AnalyzerProfileTemplate['sampleIdField'];
    frameIdleMs: number;
  }>;
}

export interface LanScanResult {
  scannedSubnets: string[];
  scannedHosts: number;
  portsScanned: number[];
  durationMs: number;
  matches: DiscoveredEndpoint[];
}

function prefixLengthToMask(prefix: number): string {
  const bits = Math.max(0, Math.min(32, prefix));
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return [
    (mask >>> 24) & 255,
    (mask >>> 16) & 255,
    (mask >>> 8) & 255,
    mask & 255,
  ].join('.');
}

function classifyAdapterKind(name: string, desc: string, ip: string): NetworkAdapterInfo['kind'] {
  const hay = `${name} ${desc}`.toLowerCase();
  if (hay.includes('tailscale') || /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip)) {
    return 'tailscale';
  }
  if (
    ip.startsWith('192.168.137.') ||
    hay.includes('virtual') ||
    hay.includes('vmware') ||
    hay.includes('vbox') ||
    hay.includes('hyper-v') ||
    hay.includes('loopback') ||
    hay.includes('wi-fi direct') ||
    hay.includes('local area connection*')
  ) {
    return 'virtual';
  }
  if (hay.includes('wi-fi') || hay.includes('wifi') || hay.includes('wireless') || hay.includes('wlan')) {
    return 'wifi';
  }
  if (hay.includes('ethernet') || hay.includes('realtek') || hay.includes('intel') || hay.includes('gigabit')) {
    return 'ethernet';
  }
  return 'other';
}

function getFallbackNodeAdapters(): NetworkAdapterInfo[] {
  const ifaces = os.networkInterfaces();
  const out: NetworkAdapterInfo[] = [];

  for (const [name, entries] of Object.entries(ifaces)) {
    if (!entries) continue;
    for (const item of entries) {
      if (item.family !== 'IPv4' || item.internal) continue;
      if (item.address.startsWith('169.254.')) continue;
      const parts = item.address.split('.');
      const kind = classifyAdapterKind(name, name, item.address);
      out.push({
        name,
        description: name,
        ip: item.address,
        subnetMask: item.netmask || '255.255.255.0',
        prefixLength: 24,
        cidr: `${item.address}/24`,
        subnetPrefix: parts.slice(0, 3).join('.'),
        gateway: null,
        kind,
        isPrimaryLan: kind === 'ethernet' || kind === 'wifi',
        dhcpEnabled: null,
        linkStatus: 'Up',
      });
    }
  }
  return out;
}

async function detectWindowsAdapters(): Promise<NetworkAdapterInfo[]> {
  if (process.platform !== 'win32') {
    return getFallbackNodeAdapters();
  }

  const psScript = `
$ErrorActionPreference = 'SilentlyContinue'
$configs = Get-NetIPConfiguration | Where-Object { $_.IPv4Address }
$rows = @()
foreach ($cfg in $configs) {
  $addr = $cfg.IPv4Address | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1
  if (-not $addr) { continue }
  $ipObj = Get-NetIPAddress -InterfaceIndex $cfg.InterfaceIndex -AddressFamily IPv4 | Where-Object { $_.IPAddress -eq $addr.IPAddress } | Select-Object -First 1
  $iface = Get-NetIPInterface -InterfaceIndex $cfg.InterfaceIndex -AddressFamily IPv4 | Select-Object -First 1
  $adapter = Get-NetAdapter -InterfaceIndex $cfg.InterfaceIndex | Select-Object -First 1
  $gw = if ($cfg.IPv4DefaultGateway) { $cfg.IPv4DefaultGateway.NextHop } else { $null }
  $rows += [PSCustomObject]@{
    name = $cfg.InterfaceAlias
    description = if ($cfg.InterfaceDescription) { $cfg.InterfaceDescription } else { $cfg.InterfaceAlias }
    ip = $addr.IPAddress
    prefixLength = [int]$addr.PrefixLength
    gateway = $gw
    dhcpEnabled = if ($iface) { $iface.Dhcp -eq 'Enabled' } else { $null }
    prefixOrigin = if ($ipObj) { [string]$ipObj.PrefixOrigin } else { '' }
    linkStatus = if ($adapter) { [string]$adapter.Status } else { 'Up' }
  }
}
$rows | ConvertTo-Json -Depth 3
`;

  try {
    const { stdout } = await execFileAsync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', psScript],
      { timeout: 6000 }
    );
    const trimmed = stdout.trim();
    if (!trimmed) return getFallbackNodeAdapters();
    const parsedRaw = JSON.parse(trimmed);
    const arr = Array.isArray(parsedRaw) ? parsedRaw : [parsedRaw];

    const list: NetworkAdapterInfo[] = arr
      .filter((row) => row && row.ip)
      .map((row) => {
        const ip = String(row.ip);
        const prefixLength = Number(row.prefixLength) || 24;
        const kind = classifyAdapterKind(String(row.name || ''), String(row.description || ''), ip);
        const gateway = row.gateway ? String(row.gateway) : null;
        const hasRealGateway = Boolean(gateway && gateway !== '0.0.0.0');
        const isPrimaryLan =
          hasRealGateway && kind !== 'tailscale' && kind !== 'virtual';

        return {
          name: String(row.name || 'Network'),
          description: String(row.description || row.name || ''),
          ip,
          subnetMask: prefixLengthToMask(prefixLength),
          prefixLength,
          cidr: `${ip}/${prefixLength}`,
          subnetPrefix: ip.split('.').slice(0, 3).join('.'),
          gateway,
          kind,
          isPrimaryLan,
          dhcpEnabled:
            typeof row.dhcpEnabled === 'boolean'
              ? row.dhcpEnabled
              : row.prefixOrigin
              ? row.prefixOrigin === 'Dhcp'
              : null,
          linkStatus: String(row.linkStatus || 'Up'),
        };
      });

    // Sort primary LAN Ethernet first, then Wi-Fi, Tailscale, Virtual
    const rank = (a: NetworkAdapterInfo) => {
      if (a.isPrimaryLan && a.kind === 'ethernet') return 0;
      if (a.isPrimaryLan && a.kind === 'wifi') return 1;
      if (a.isPrimaryLan) return 2;
      if (a.kind === 'ethernet' || a.kind === 'wifi') return 3;
      if (a.kind === 'tailscale') return 4;
      if (a.kind === 'virtual') return 6;
      return 5;
    };

    list.sort((a, b) => rank(a) - rank(b));
    return list.length > 0 ? list : getFallbackNodeAdapters();
  } catch {
    return getFallbackNodeAdapters();
  }
}

async function detectWindowsPowerPlan(): Promise<PreparePcReport['powerPlan']> {
  if (process.platform !== 'win32') {
    return { acSleepMinutes: null, isNeverSleepOnAc: false, rawDetail: 'Non-Windows host' };
  }
  try {
    const { stdout } = await execFileAsync(
      'powercfg.exe',
      ['/q', 'SCHEME_CURRENT', 'SUB_SLEEP', 'STANDBYIDLE'],
      { timeout: 3500 }
    );
    const acMatch = stdout.match(/Current AC Power Setting Index:\s*0x([0-9a-fA-F]+)/i);
    if (acMatch) {
      const seconds = parseInt(acMatch[1], 16);
      const mins = Math.round(seconds / 60);
      return {
        acSleepMinutes: mins,
        isNeverSleepOnAc: seconds === 0,
        rawDetail:
          seconds === 0
            ? 'AC Sleep is set to Never (0 min)'
            : `AC Sleep triggers after ${mins} min`,
      };
    }
    return { acSleepMinutes: null, isNeverSleepOnAc: false, rawDetail: 'Could not read sleep index' };
  } catch {
    return { acSleepMinutes: null, isNeverSleepOnAc: false, rawDetail: 'powercfg query unavailable' };
  }
}

async function inspectWindowsFirewallPorts(
  requiredPorts: number[]
): Promise<PreparePcReport['firewall']> {
  const uniquePorts = Array.from(
    new Set([3443, ...requiredPorts.filter((p) => Number.isFinite(p) && p > 0)])
  );

  if (process.platform !== 'win32') {
    return {
      checked: false,
      httpsRuleOk: true,
      openPorts: uniquePorts,
      missingPorts: [],
      detail: 'Firewall check applies on Windows hosts.',
    };
  }

  const psScript = `
$ErrorActionPreference = 'SilentlyContinue'
$filters = Get-NetFirewallRule -Direction Inbound -Enabled True -Action Allow | Get-NetFirewallPortFilter | Where-Object { $_.Protocol -eq 'TCP' } | Select-Object -ExpandProperty LocalPort
$filters | ConvertTo-Json -Depth 2
`;
  try {
    const { stdout } = await execFileAsync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', psScript],
      { timeout: 6500 }
    );
    const raw = stdout.trim();
    const portTokens = raw ? JSON.parse(raw) : [];
    const tokenList: string[] = Array.isArray(portTokens)
      ? portTokens.map((x) => String(x))
      : portTokens
      ? [String(portTokens)]
      : [];

    const isPortAllowed = (port: number) => {
      const target = String(port);
      for (const tok of tokenList) {
        if (tok === 'Any' || tok === target) return true;
        if (tok.includes(',')) {
          if (tok.split(',').map((s) => s.trim()).includes(target)) return true;
        }
        if (tok.includes('-')) {
          const [a, b] = tok.split('-').map((n) => parseInt(n.trim(), 10));
          if (Number.isFinite(a) && Number.isFinite(b) && port >= a && port <= b) return true;
        }
      }
      return false;
    };

    const openPorts = uniquePorts.filter(isPortAllowed);
    const missingPorts = uniquePorts.filter((p) => !isPortAllowed(p));
    const httpsRuleOk = openPorts.includes(3443);

    return {
      checked: true,
      httpsRuleOk,
      openPorts,
      missingPorts,
      detail:
        missingPorts.length === 0
          ? `All ${uniquePorts.length} required TCP ports (including 3443 HTTPS) are open.`
          : `Missing inbound firewall Allow rules for TCP port(s): ${missingPorts.join(', ')}`,
    };
  } catch {
    return {
      checked: false,
      httpsRuleOk: false,
      openPorts: [],
      missingPorts: uniquePorts,
      detail: 'Unable to query Windows Firewall rules directly; use Apply Firewall Rules.',
    };
  }
}

export async function inspectPreparePcStatus(
  configuredTcpPorts: number[] = []
): Promise<PreparePcReport> {
  const [adapters, powerPlan, firewall, comPorts] = await Promise.all([
    detectWindowsAdapters(),
    detectWindowsPowerPlan(),
    inspectWindowsFirewallPorts(configuredTcpPorts),
    listWindowsComPorts(),
  ]);

  const primary =
    adapters.find((a) => a.isPrimaryLan && a.kind === 'ethernet') ||
    adapters.find((a) => a.isPrimaryLan) ||
    adapters.find((a) => a.kind === 'ethernet' || a.kind === 'wifi') ||
    null;
  const tailscale = adapters.find((a) => a.kind === 'tailscale') || null;

  return {
    adapters,
    primaryLanIp: primary?.ip || null,
    primarySubnetPrefix: primary?.subnetPrefix || null,
    tailscaleIp: tailscale?.ip || null,
    hasWiredEthernet: adapters.some((a) => a.kind === 'ethernet' && a.isPrimaryLan),
    hasStaticPrimaryIp:
      primary && primary.dhcpEnabled !== null ? !primary.dhcpEnabled : null,
    powerPlan,
    firewall,
    comPorts,
    checkedAt: new Date().toISOString(),
  };
}

export function isPrivateLanOrLoopbackIp(ip: string): boolean {
  const trimmed = ip.trim();
  if (net.isIPv4(trimmed) === false) return false;
  const parts = trimmed.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return false;
  }
  const [a, b] = parts;
  if (a === 10) return true; // RFC1918 10.0.0.0/8
  if (a === 127) return true; // Loopback 127.0.0.0/8
  if (a === 169 && b === 254) return true; // Link-local
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918 172.16.0.0/12
  if (a === 192 && b === 168) return true; // RFC1918 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT / Tailscale
  return false;
}

export async function applyAnalyzerFirewallRules(ports: number[]): Promise<{
  success: boolean;
  requiresAdmin: boolean;
  appliedPorts: number[];
  command: string;
  message: string;
}> {
  const uniquePorts = Array.from(
    new Set([3443, ...ports.filter((p) => Number.isFinite(p) && p > 0 && p <= 65535)])
  );
  const portCsv = uniquePorts.join(',');
  const psRuleCmd = `netsh advfirewall firewall delete rule name="LabWise LIS Ports" >$null 2>&1; netsh advfirewall firewall add rule name="LabWise LIS Ports" dir=in action=allow protocol=TCP localport=${portCsv} remoteip=LocalSubnet`;

  if (process.platform !== 'win32') {
    return {
      success: false,
      requiresAdmin: false,
      appliedPorts: [],
      command: psRuleCmd,
      message: 'Windows Firewall automation only applies on Windows hosts.',
    };
  }

  try {
    await execFileAsync(
      'netsh.exe',
      ['advfirewall', 'firewall', 'delete', 'rule', 'name=LabWise LIS Ports'],
      { timeout: 4000 }
    ).catch(() => {});

    const { stdout, stderr } = await execFileAsync(
      'netsh.exe',
      [
        'advfirewall',
        'firewall',
        'add',
        'rule',
        'name=LabWise LIS Ports',
        'dir=in',
        'action=allow',
        'protocol=TCP',
        `localport=${portCsv}`,
        'remoteip=LocalSubnet',
      ],
      { timeout: 6000 }
    );

    const out = `${stdout}\n${stderr}`.trim();
    if (/requires elevation|administrator|denied/i.test(out)) {
      return {
        success: false,
        requiresAdmin: true,
        appliedPorts: [],
        command: psRuleCmd,
        message: 'Administrator approval is needed. Run Allow-Firewall.bat as Administrator.',
      };
    }

    return {
      success: true,
      requiresAdmin: false,
      appliedPorts: uniquePorts,
      command: psRuleCmd,
      message: `Inbound TCP firewall rule enabled for ports: ${portCsv}`,
    };
  } catch (err: any) {
    const msg = String(err?.stdout || err?.stderr || err?.message || '');
    const needsAdmin = /elevation|administrator|denied/i.test(msg);
    return {
      success: false,
      requiresAdmin: needsAdmin,
      appliedPorts: [],
      command: psRuleCmd,
      message: needsAdmin
        ? 'Administrator approval is required by Windows. Run Allow-Firewall.bat as Administrator.'
        : msg || 'Failed to add Windows Firewall rules.',
    };
  }
}

export async function probeSingleHostPort(
  host: string,
  port: number,
  timeoutMs = 450,
  sendEnqProbe = false
): Promise<{
  open: boolean;
  host: string;
  port: number;
  latencyMs: number;
  bannerText?: string;
  error?: string;
  suggestedProfiles: DiscoveredEndpoint['suggestedProfiles'];
}> {
  const started = Date.now();
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;
    let banner = '';

    const finish = (open: boolean, errMsg?: string) => {
      if (settled) return;
      settled = true;
      try {
        socket.destroy();
      } catch {}
      const profiles = matchCatalogProfilesForPort(port).slice(0, 6).map((p) => ({
        id: p.id,
        vendor: p.vendor,
        displayName: p.displayName,
        department: p.department,
        protocol: p.protocol,
        recommendedTransport: p.recommendedTransport,
        sampleIdField: p.sampleIdField,
        frameIdleMs: p.frameIdleMs,
      }));
      resolve({
        open,
        host,
        port,
        latencyMs: Date.now() - started,
        bannerText: banner || undefined,
        error: errMsg,
        suggestedProfiles: profiles,
      });
    };

    socket.setTimeout(timeoutMs);

    socket.on('connect', () => {
      if (!sendEnqProbe) {
        finish(true);
        return;
      }
      try {
        socket.write(Buffer.from('\x05', 'latin1'));
      } catch {}
      setTimeout(() => finish(true), 180);
    });

    socket.on('data', (chunk: Buffer) => {
      banner += chunk
        .toString('latin1')
        .replace(/[\x00-\x1f]/g, (c) => `<0x${c.charCodeAt(0).toString(16).padStart(2, '0')}>`);
    });

    socket.on('timeout', () => finish(false, 'Connection timed out'));
    socket.on('error', (err) => finish(false, err.message));

    try {
      socket.connect(port, host);
    } catch (err: any) {
      finish(false, err?.message || 'Connect failed');
    }
  });
}

async function getArpNeighbors(allowedPrefixes: string[]): Promise<string[]> {
  try {
    const { stdout } = await execFileAsync('arp', ['-a'], { timeout: 3000 });
    const ips = new Set<string>();
    const matches = stdout.match(/\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b/g) || [];
    for (const ip of matches) {
      if (ip.endsWith('.255') || ip.endsWith('.0') || ip.startsWith('224.') || ip.startsWith('239.')) {
        continue;
      }
      const prefix = ip.split('.').slice(0, 3).join('.');
      if (allowedPrefixes.length === 0 || allowedPrefixes.includes(prefix)) {
        ips.add(ip);
      }
    }
    return Array.from(ips);
  } catch {
    return [];
  }
}

export async function scanLanForAnalyzers(options: {
  targetIp?: string;
  scanSubnet?: boolean;
  mode?: 'fast' | 'full';
  ports?: number[];
  timeoutMs?: number;
}): Promise<LanScanResult> {
  const started = Date.now();
  const adapters = await detectWindowsAdapters();
  const localIps = new Set(adapters.map((a) => a.ip));

  const primaryLan =
    adapters.find((a) => a.isPrimaryLan && a.kind === 'ethernet') ||
    adapters.find((a) => a.isPrimaryLan) ||
    adapters.find((a) => a.kind === 'ethernet' || a.kind === 'wifi');

  const prefixes = primaryLan
    ? [primaryLan.subnetPrefix]
    : Array.from(
        new Set(
          adapters
            .filter((a) => a.kind !== 'virtual' && a.kind !== 'tailscale')
            .map((a) => a.subnetPrefix)
        )
      );

  const requestedPorts =
    options.ports && options.ports.length > 0
      ? Array.from(new Set(options.ports.filter((p) => p > 0 && p <= 65535)))
      : options.mode === 'full' || options.targetIp
      ? STANDARD_ANALYZER_DISCOVERY_PORTS
      : [5000, 5100, 5101, 5200, 5600, 5800, 50003];

  const isLikelyPrinterOrWebAdmin = async (ip: string, port: number): Promise<boolean> => {
    if (![80, 443, 8000, 8080, 9100].includes(port)) return false;
    return new Promise((resolve) => {
      const sock = new net.Socket();
      let done = false;
      const finish = (flag: boolean) => {
        if (done) return;
        done = true;
        try {
          sock.destroy();
        } catch {}
        resolve(flag);
      };
      sock.setTimeout(320);
      sock.on('connect', () => {
        try {
          sock.write(port === 9100 ? '\x1b%-12345X@PJL INFO ID\r\n' : 'HEAD / HTTP/1.0\r\n\r\n');
        } catch {}
      });
      sock.on('data', (chunk) => {
        const text = chunk.toString('latin1');
        if (/@PJL|HTTP\/1\.|HTML|XPRINTER|EPSON|ZEBRA|BROTHER|CANON|HEWLETT/i.test(text)) {
          finish(true);
        } else {
          finish(false);
        }
      });
      sock.on('timeout', () => finish(false));
      sock.on('error', () => finish(false));
      try {
        sock.connect(port, ip);
      } catch {
        finish(false);
      }
    });
  };

  const candidatePairs: Array<{ ip: string; port: number }> = [];

  if (options.targetIp?.trim()) {
    const cleanTarget = options.targetIp.trim();
    for (const port of requestedPorts) {
      candidatePairs.push({ ip: cleanTarget, port });
    }
  } else {
    const arpHosts = await getArpNeighbors(prefixes);
    const hostSet = new Set<string>(arpHosts.filter((ip) => !localIps.has(ip)));

    if (options.scanSubnet !== false && prefixes.length > 0) {
      const pfx = prefixes[0];
      for (let i = 1; i <= 254; i++) {
        const ip = `${pfx}.${i}`;
        if (!localIps.has(ip)) hostSet.add(ip);
      }
    }

    // For ARP hosts check all standard ports; for full subnet check requestedPorts
    const arpSet = new Set(arpHosts);
    for (const ip of Array.from(hostSet)) {
      const portsForHost = arpSet.has(ip)
        ? Array.from(new Set([...STANDARD_ANALYZER_DISCOVERY_PORTS, ...requestedPorts]))
        : requestedPorts;
      for (const port of portsForHost) {
        candidatePairs.push({ ip, port });
      }
    }
  }

  const timeoutMs = Math.max(120, Math.min(1200, options.timeoutMs || (options.targetIp ? 400 : 210)));
  const concurrency = options.targetIp ? 16 : 96;
  const matches: DiscoveredEndpoint[] = [];
  const scannedHostsSet = new Set(candidatePairs.map((p) => p.ip));

  let cursor = 0;
  const worker = async () => {
    while (cursor < candidatePairs.length) {
      const idx = cursor++;
      const target = candidatePairs[idx];
      if (!target) break;
      const res = await probeSingleHostPort(target.ip, target.port, timeoutMs, false);
      if (res.open) {
        const isPrinter = await isLikelyPrinterOrWebAdmin(res.host, res.port);
        if (isPrinter) continue;
        matches.push({
          ip: res.host,
          port: res.port,
          latencyMs: res.latencyMs,
          bannerText: res.bannerText,
          suggestedProfiles: res.suggestedProfiles,
        });
      }
    }
  };

  const workers = Array.from({ length: Math.min(concurrency, candidatePairs.length) }, () => worker());
  await Promise.all(workers);

  matches.sort((a, b) => a.ip.localeCompare(b.ip) || a.port - b.port);

  return {
    scannedSubnets: prefixes.map((p) => `${p}.0/24`),
    scannedHosts: scannedHostsSet.size,
    portsScanned: requestedPorts,
    durationMs: Date.now() - started,
    matches,
  };
}
