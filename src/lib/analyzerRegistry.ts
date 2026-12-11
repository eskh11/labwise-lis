import prisma from '@/lib/prisma';

export const DEFAULT_ERMA_PCE210N_MAPPINGS: Record<string, string> = {
  WBC: 'WBC',
  RBC: 'RBC',
  HGB: 'HGB',
  Hgb: 'HGB',
  HCT: 'HCT',
  Hct: 'HCT',
  MCV: 'MCV',
  MCH: 'MCH',
  MCHC: 'MCHC',
  RDW: 'RDW_CV',
  'RDW-CV': 'RDW_CV',
  RDW_CV: 'RDW_CV',
  PLT: 'PLT',
  MPV: 'MPV',
  'LY%': 'LYM_PCT',
  'LYM%': 'LYM_PCT',
  LYM_PCT: 'LYM_PCT',
  'MO%': 'MON_PCT',
  'MON%': 'MON_PCT',
  'MID%': 'MON_PCT',
  MON_PCT: 'MON_PCT',
  'GR%': 'NEU_PCT',
  'GRA%': 'NEU_PCT',
  'GRAN%': 'NEU_PCT',
  'NEU%': 'NEU_PCT',
  NEU_PCT: 'NEU_PCT',
};

export interface DefaultAnalyzerPreset {
  code: string;
  profileId?: string;
  name: string;
  maker: string;
  department: string;
  transport: 'tcp_server' | 'tcp_client' | 'serial' | 'folder';
  protocol:
    | 'auto'
    | 'hl7'
    | 'astm'
    | 'erma_pce210'
    | 'sysmex_standard'
    | 'boule_xml'
    | 'vidas_xml'
    | 'text';
  host: string;
  port: number;
  serialPort: string;
  baudRate: number;
  dataBits: number;
  parity: 'none' | 'even' | 'odd';
  stopBits: number;
  sampleIdField?: string;
  strictBarcodeOnly?: boolean;
  frameIdleMs?: number;
  isEnabled: boolean;
  codeMappings: Record<string, string>;
  suppressedCodes?: string[];
}

export const DEFAULT_ANALYZER_PRESETS: DefaultAnalyzerPreset[] = [
  {
    code: 'ERMA_PCE_210N',
    profileId: 'erma_pce210n',
    name: 'ERMA PCE-210N',
    maker: 'ERMA Inc. (Tokyo)',
    department: 'hematology',
    transport: 'tcp_server',
    protocol: 'auto',
    host: '0.0.0.0',
    port: 5800,
    serialPort: 'COM1',
    baudRate: 115200,
    dataBits: 8,
    parity: 'none',
    stopBits: 1,
    isEnabled: false,
    codeMappings: DEFAULT_ERMA_PCE210N_MAPPINGS,
  },
  {
    code: 'COBAS_C311',
    profileId: 'roche_cobas_c',
    name: 'Cobas c311',
    maker: 'Roche Diagnostics',
    department: 'biochemistry',
    transport: 'tcp_server',
    protocol: 'auto',
    host: '0.0.0.0',
    port: 5100,
    serialPort: 'COM2',
    baudRate: 9600,
    dataBits: 8,
    parity: 'none',
    stopBits: 1,
    isEnabled: false,
    codeMappings: {
      ALT: 'ALT',
      AST: 'AST',
      CREAT: 'CREAT',
      UREA: 'UREA',
      UA: 'URIC',
      URIC: 'URIC',
      GLU: 'RBS',
      FBG: 'FBG',
      RBS: 'RBS',
      CHOL: 'CHOL',
      TG: 'TRIG',
      TRIG: 'TRIG',
      HDL: 'HDL',
      LDL: 'LDL',
      TBIL: 'T_BIL',
      DBIL: 'D_BIL',
      ALB: 'ALB',
      TP: 'TP',
    },
  },
  {
    code: 'COBAS_E411',
    profileId: 'roche_cobas_e',
    name: 'Cobas e411',
    maker: 'Roche Diagnostics',
    department: 'endocrinology',
    transport: 'tcp_server',
    protocol: 'auto',
    host: '0.0.0.0',
    port: 5101,
    serialPort: 'COM3',
    baudRate: 9600,
    dataBits: 8,
    parity: 'none',
    stopBits: 1,
    isEnabled: false,
    codeMappings: {
      TSH: 'TSH',
      FT3: 'FT3',
      FT4: 'FT4',
      FSH: 'FSH',
      LH: 'LH',
      PRL: 'PRL',
      FERR: 'FERRITIN',
      TROP: 'TROP_I',
      HBSAG: 'HBSAG',
      HCV: 'HCV_AB',
    },
  },
  {
    code: 'SYSMEX_XN550',
    profileId: 'sysmex_xn',
    name: 'Sysmex XN-530',
    maker: 'Sysmex Corporation',
    department: 'hematology',
    transport: 'tcp_server',
    protocol: 'auto',
    host: '0.0.0.0',
    port: 5000,
    serialPort: 'COM4',
    baudRate: 115200,
    dataBits: 8,
    parity: 'none',
    stopBits: 1,
    isEnabled: false,
    codeMappings: {
      ...DEFAULT_ERMA_PCE210N_MAPPINGS,
      'NE%': 'NEU_PCT',
      'NEUT%': 'NEU_PCT',
      'LYMPH%': 'LYM_PCT',
      'MONO%': 'MON_PCT',
      'EO%': 'EOS_PCT',
      'EOS%': 'EOS_PCT',
      EOS_PCT: 'EOS_PCT',
      'BA%': 'BAS_PCT',
      'BASO%': 'BAS_PCT',
      BAS_PCT: 'BAS_PCT',
      RET: 'RETIC',
      'RET%': 'RETIC',
      RETIC: 'RETIC',
    },
  },
  {
    code: 'TOSOH_HBA1C',
    profileId: 'tosoh_hba1c',
    name: 'Tosoh HbA1c HPLC',
    maker: 'Tosoh Bioscience',
    department: 'biochemistry',
    transport: 'serial',
    protocol: 'astm',
    host: '0.0.0.0',
    port: 5180,
    serialPort: 'COM5',
    baudRate: 9600,
    dataBits: 8,
    parity: 'none',
    stopBits: 1,
    isEnabled: false,
    codeMappings: {
      HBA1C: 'HBA1C',
      A1C: 'HBA1C',
    },
  },
  {
    code: 'GEM_PREMIER',
    profileId: 'gem_premier',
    name: 'GEM Premier',
    maker: 'Instrumentation Laboratory (Werfen)',
    department: 'biochemistry',
    transport: 'tcp_server',
    protocol: 'auto',
    host: '0.0.0.0',
    port: 5200,
    serialPort: 'COM6',
    baudRate: 9600,
    dataBits: 8,
    parity: 'none',
    stopBits: 1,
    isEnabled: false,
    codeMappings: {
      PH: 'ABG_PH',
      PCO2: 'ABG_PCO2',
      PO2: 'ABG_PO2',
      HCO3: 'ABG_HCO3',
      NA: 'NA',
      K: 'K',
      CL: 'CL',
      CA: 'CA',
    },
  },
  {
    code: 'NIHON_KOHDEN_CELLTAC',
    profileId: 'nihon_kohden',
    name: 'Nihon Kohden Celltac',
    maker: 'Nihon Kohden',
    department: 'hematology',
    transport: 'tcp_server',
    protocol: 'auto',
    host: '0.0.0.0',
    port: 50003,
    serialPort: 'COM2',
    baudRate: 115200,
    dataBits: 8,
    parity: 'none',
    stopBits: 1,
    isEnabled: false,
    codeMappings: {
      ...DEFAULT_ERMA_PCE210N_MAPPINGS,
      'NE%': 'NEU_PCT',
      'NEUT%': 'NEU_PCT',
      'LYMPH%': 'LYM_PCT',
      'MONO%': 'MON_PCT',
      'EO%': 'EOS_PCT',
      'EOS%': 'EOS_PCT',
      'BA%': 'BAS_PCT',
      'BASO%': 'BAS_PCT',
      '6690-2': 'WBC',
      LEUKOCYTES: 'WBC',
      '789-8': 'RBC',
      ERYTHROCYTES: 'RBC',
      '718-7': 'HGB',
      HEMOGLOBIN: 'HGB',
      '4544-3': 'HCT',
      HEMATOCRIT: 'HCT',
      '787-2': 'MCV',
      '785-6': 'MCH',
      '786-4': 'MCHC',
      '788-0': 'RDW_CV',
      '777-3': 'PLT',
      PLATELET: 'PLT',
      PLATELETS: 'PLT',
      '32623-1': 'MPV',
      '770-8': 'NEU_PCT',
      NEUTROPHILS: 'NEU_PCT',
      '736-9': 'LYM_PCT',
      LYMPHOCYTES: 'LYM_PCT',
      '5905-5': 'MON_PCT',
      MONOCYTES: 'MON_PCT',
      '713-8': 'EOS_PCT',
      EOSINOPHILS: 'EOS_PCT',
      '706-2': 'BAS_PCT',
      BASOPHILS: 'BAS_PCT',
    },
  },
];

export async function ensureDefaultAnalyzersSeeded() {
  const existing = await prisma.analyzerDevice.findMany({
    select: { id: true, code: true, profileId: true },
  });
  const existingByCode = new Map(existing.map((d) => [d.code, d]));

  for (const preset of DEFAULT_ANALYZER_PRESETS) {
    const row = existingByCode.get(preset.code);
    if (!row) {
      await prisma.analyzerDevice.create({
        data: {
          code: preset.code,
          profileId: preset.profileId || null,
          name: preset.name,
          maker: preset.maker,
          department: preset.department,
          transport: preset.transport,
          protocol: preset.protocol,
          host: preset.host,
          port: preset.port,
          serialPort: preset.serialPort,
          baudRate: preset.baudRate,
          dataBits: preset.dataBits,
          parity: preset.parity,
          stopBits: preset.stopBits,
          sampleIdField: preset.sampleIdField || 'AUTO',
          strictBarcodeOnly: preset.strictBarcodeOnly ?? false,
          frameIdleMs: preset.frameIdleMs || 650,
          isEnabled: preset.isEnabled,
          codeMappingsJson: JSON.stringify(preset.codeMappings),
          suppressedCodesJson: JSON.stringify(preset.suppressedCodes || []),
          lastStatus: 'Standby (Ready to Configure)',
        },
      });
    } else if (!row.profileId && preset.profileId) {
      await prisma.analyzerDevice.update({
        where: { id: row.id },
        data: { profileId: preset.profileId },
      });
    }
  }
}
