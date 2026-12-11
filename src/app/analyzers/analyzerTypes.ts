export interface AnalyzerDeviceDto {
  id: string;
  profileId?: string | null;
  code: string;
  name: string;
  maker: string;
  department: string;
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
  lastSeenAt: string | null;
  lastStatus: string | null;
}

export interface AnalyzerRuntimeDto {
  deviceId: string;
  transport: string;
  state: 'listening' | 'connecting' | 'connected' | 'watching' | 'stopped' | 'error';
  detail: string;
  activeClients: number;
  lastError?: string;
}

export interface AnalyzerLogDto {
  id: string;
  deviceId: string | null;
  analyzerName: string;
  protocol: string;
  sampleBarcode: string | null;
  matchedOrderId: string | null;
  savedCount: number;
  status: string;
  rawData: string;
  parsedData: string;
  errorMessage: string | null;
  createdAt: string;
}

export interface PendingOrderDto {
  id: string;
  orderNumber: string;
  status: string;
  patient: {
    id: string;
    name: string;
    nameAr: string | null;
    patientCode: string;
  };
}

export interface TestDefinitionOption {
  code: string;
  name: string;
  unit: string | null;
  categoryCode: string;
  categoryName: string;
}

export interface NetworkAdapterDto {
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

export interface PreparePcReportDto {
  adapters: NetworkAdapterDto[];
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
  configuredPorts?: number[];
}

export interface DiscoveredEndpointDto {
  ip: string;
  port: number;
  latencyMs: number;
  bannerText?: string;
  suggestedProfiles: Array<{
    id: string;
    vendor: string;
    displayName: string;
    department: string;
    protocol: string;
    recommendedTransport: 'tcp_server' | 'tcp_client' | 'serial' | 'folder';
    sampleIdField: string;
    frameIdleMs: number;
  }>;
}
