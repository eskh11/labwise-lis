// Auto-organized Universal Laboratory Analyzer Catalog (Clean-Room LIS Registry)
// Covers 88 device families / 379+ models across HL7, ASTM, Sysmex D1U/D2U, ERMA, XML, and Printer-Mirror text streams.

export type CatalogProtocol =
  | 'auto'
  | 'hl7'
  | 'astm'
  | 'erma_pce210'
  | 'sysmex_standard'
  | 'boule_xml'
  | 'vidas_xml'
  | 'text';

export type CatalogSampleIdField =
  | 'AUTO'
  | 'OBR-3'
  | 'OBR-2'
  | 'PID-3'
  | 'PID-2'
  | 'SPM-2'
  | 'SAC-3';

export interface AnalyzerSetupStep {
  en: string;
  ar: string;
}

export interface AnalyzerProfileTemplate {
  id: string;
  vendor: string;
  displayName: string;
  models: string[];
  department: string;
  category: string;
  protocol: CatalogProtocol;
  recommendedTransport: 'tcp_server' | 'tcp_client' | 'serial' | 'folder';
  transports: string[];
  defaultTcpPort: number;
  serial: {
    baud: number;
    dataBits: number;
    stopBits: number;
    parity: 'none' | 'even' | 'odd';
  };
  sampleIdField: CatalogSampleIdField;
  strictBarcodeOnly: boolean;
  frameIdleMs: number;
  suppressedCodes: string[];
  codeMappings: Record<string, string>;
  notes: string;
  setupSteps: AnalyzerSetupStep[];
}

export const GLOBAL_CANONICAL_ALIASES: Record<string, string> = {
  "WBC": "WBC",
  "LEUKOCYTES": "WBC",
  "WBC_COUNT": "WBC",
  "RBC": "RBC",
  "ERYTHROCYTES": "RBC",
  "HEMOGLOBIN": "HGB",
  "HGB": "HGB",
  "HB": "HGB",
  "HCT": "HCT",
  "HEMATOCRIT": "HCT",
  "PCV": "HCT",
  "MCV": "MCV",
  "MCH": "MCH",
  "MCHC": "MCHC",
  "RDW": "RDW_CV",
  "RDW-CV": "RDW_CV",
  "RDW_CV": "RDW_CV",
  "RDWCV": "RDW_CV",
  "PLATELET": "PLT",
  "PLATELETS": "PLT",
  "PLT": "PLT",
  "MPV": "MPV",
  "NEUT_PCT": "NEU_PCT",
  "NEU_PCT": "NEU_PCT",
  "NEUTRO_PCT": "NEU_PCT",
  "GRAN_PCT": "NEU_PCT",
  "LYMPH_PCT": "LYM_PCT",
  "LYM_PCT": "LYM_PCT",
  "MONO_PCT": "MON_PCT",
  "MON_PCT": "MON_PCT",
  "MID_PCT": "MON_PCT",
  "MXD_PCT": "MON_PCT",
  "EOS_PCT": "EOS_PCT",
  "EO_PCT": "EOS_PCT",
  "BASO_PCT": "BAS_PCT",
  "BAS_PCT": "BAS_PCT",
  "RETIC_PCT": "RETIC",
  "RETIC": "RETIC",
  "RET": "RETIC",
  "ESR": "ESR_1ST",
  "ESR_1ST": "ESR_1ST",
  "PT_INR": "INR",
  "INR": "INR",
  "PT": "PT_PATIENT",
  "PROTHROMBIN_TIME": "PT_PATIENT",
  "APTT": "PTT",
  "PTT": "PTT",
  "FIBRINOGEN": "FIBRINOGEN",
  "ANTITHROMBIN_III": "ANTITHROMBIN_III",
  "PROTEIN_C": "PROTEIN_C",
  "PROTEIN_S": "PROTEIN_S",
  "DDIMER": "D_DIMER",
  "D_DIMER": "D_DIMER",
  "FACTOR_VIII": "FACTOR_VIII",
  "FACTOR_IX": "FACTOR_IX",
  "GLU": "RBS",
  "GLUCOSE": "RBS",
  "RBS": "RBS",
  "FBS": "FBG",
  "FBG": "FBG",
  "PPBS": "PPBG",
  "PPBG": "PPBG",
  "HBA1C": "HBA1C",
  "HbA1c": "HBA1C",
  "A1C": "HBA1C",
  "HB_A1": "HB_A1",
  "HbA1": "HB_A1",
  "HbA2": "HB_A2",
  "HbF": "HB_F",
  "HbS": "HB_S",
  "HbC": "HB_C",
  "A0": "HB_A1",
  "UREA": "UREA",
  "BUN": "BUN",
  "CRE": "CREAT",
  "CREA": "CREAT",
  "CREAT": "CREAT",
  "CREATININE": "CREAT",
  "UA": "URIC",
  "URIC": "URIC",
  "URIC_ACID": "URIC",
  "MICROALBUMIN": "MICROALB",
  "MALB": "MICROALB",
  "UMICRO": "MICROALB",
  "ALT": "ALT",
  "SGPT": "ALT",
  "AST": "AST",
  "SGOT": "AST",
  "ALP": "ALP",
  "GGT": "GGT",
  "TBIL": "T_BIL",
  "BILIRUBIN_TOTAL": "T_BIL",
  "T_BIL": "T_BIL",
  "DBIL": "D_BIL",
  "BILIRUBIN_DIRECT": "D_BIL",
  "D_BIL": "D_BIL",
  "TP": "T_PROT",
  "TOTAL_PROTEIN": "T_PROT",
  "T_PROT": "T_PROT",
  "ALB": "ALB",
  "ALBUMIN": "ALB",
  "CHOL": "CHOL",
  "CHOLESTEROL": "CHOL",
  "TC": "CHOL",
  "TG": "TRIG",
  "TRIG": "TRIG",
  "TRIGLYCERIDES": "TRIG",
  "HDL": "HDL",
  "LDL": "LDL",
  "VLDL": "VLDL",
  "NA": "NA",
  "SODIUM": "NA",
  "K": "K",
  "POTASSIUM": "K",
  "CL": "CL",
  "CHLOR": "CL",
  "CHLORIDE": "CL",
  "CA": "CA_TOT",
  "CALCIUM": "CA_TOT",
  "CA_TOT": "CA_TOT",
  "PHOS": "PHOS",
  "PHOSPHORUS": "PHOS",
  "MG": "MG",
  "MAGN": "MG",
  "MAGNESIUM": "MG",
  "TRACE_MAGNESIUM": "MG",
  "AMYLASE": "AMYLASE",
  "AMY": "AMYLASE",
  "AMYL": "AMYLASE",
  "LIPASE": "LIPASE",
  "LIP": "LIPASE",
  "LDH": "LDH",
  "CK": "TOTAL_CK",
  "CPK": "TOTAL_CK",
  "TOTAL_CK": "TOTAL_CK",
  "CKMB": "CK_MB",
  "CK_MB": "CK_MB",
  "TROP": "TROP_I",
  "TROPI": "TROP_I",
  "TROP_I": "TROP_I",
  "HSTROP": "TROP_I",
  "PROBNP": "PRO_BNP",
  "NT_PRO_BNP": "PRO_BNP",
  "PRO_BNP": "PRO_BNP",
  "IRON": "IRON_SERUM",
  "IRON_SERUM": "IRON_SERUM",
  "TIBC": "TIBC",
  "UIBC": "UIBC",
  "FERR": "FERRITIN",
  "FERRITIN": "FERRITIN",
  "CRP": "CRP_QUANT",
  "HSCRP": "CRP_HS",
  "HS_CRP": "CRP_HS",
  "ASO": "ASOT",
  "ASOT": "ASOT",
  "RF": "RF_QUANT",
  "RA_FACTOR": "RF_QUANT",
  "ANA": "ANA",
  "dsDNA": "ANTI_DSDNA",
  "TSH": "TSH",
  "FT3": "FT3",
  "FT4": "FT4",
  "T3": "TT3",
  "T4": "TT4",
  "TT3": "TT3",
  "TT4": "TT4",
  "PTH": "PTH",
  "FSH": "FSH",
  "LH": "LH",
  "PRL": "PRL",
  "PROLAC": "PRL",
  "PROLACTIN": "PRL",
  "PROG": "PROG",
  "PROGE": "PROG",
  "PROGESTERONE": "PROG",
  "TESTO": "TESTO",
  "TESTOSTERONE": "TESTO",
  "E2": "E2",
  "ESTRA": "E2",
  "BHCG": "BETA_HCG",
  "HCG": "BETA_HCG",
  "BETA_HCG": "BETA_HCG",
  "AMH": "AMH",
  "CORTISOL": "CORTISOL_AM",
  "Cortisol": "CORTISOL_AM",
  "DHEAS": "DHEA_S",
  "INSULIN": "INSULIN_FASTING",
  "Insulin": "INSULIN_FASTING",
  "CPEP": "C_PEPTIDE",
  "C_PEPTIDE": "C_PEPTIDE",
  "B12": "VIT_B12",
  "VITB12": "VIT_B12",
  "VIT_B12": "VIT_B12",
  "VITD": "VIT_D",
  "VIT_D": "VIT_D",
  "VitD": "VIT_D",
  "FOLATE": "FOLATE",
  "AFP": "AFP",
  "CEA": "CEA",
  "PSA": "PSA_TOT",
  "FPSA": "PSA_FREE",
  "FREE_PSA": "PSA_FREE",
  "CA125": "CA_125",
  "CA153": "CA_153",
  "CA199": "CA_199",
  "HBSAG": "HBSAG",
  "HBsAg": "HBSAG",
  "HCV": "HCV_AB",
  "ANTI_HCV": "HCV_AB",
  "Anti_HCV": "HCV_AB",
  "HIV": "HIV_AB",
  "Anti_HIV": "HIV_AB",
  "HIVAB": "HIV_AB",
  "IGA": "IGA",
  "PH": "ABG_PH",
  "pH": "ABG_PH",
  "PCO2": "ABG_PCO2",
  "PO2": "ABG_PO2",
  "HCO3": "ABG_HCO3",
  "BE": "ABG_BE",
  "SO2": "ABG_SO2",
  "CO2": "ABG_TCO2",
  "URO_PH": "U_PH",
  "URO_SG": "U_SG",
  "URO_GLU": "U_GLU",
  "URO_PRO": "U_ALB",
  "URO_BIL": "U_BIL",
  "URO_UBG": "U_URO",
  "URO_NIT": "U_NIT",
  "URO_LEU": "U_PUS",
  "URO_BLD": "U_RBC",
  "URO_KET": "U_ACET",
  "URINE_PH": "U_PH",
  "URINE_SP_GRAVITY": "U_SG",
  "URINE_GLUCOSE": "U_GLU",
  "URINE_PROTEIN": "U_ALB",
  "URINE_BILIRUBIN": "U_BIL",
  "URINE_UROBILINOGEN": "U_URO",
  "URINE_NITRITE": "U_NIT",
  "URINE_LEUKOCYTE": "U_PUS",
  "URINE_BLOOD": "U_RBC",
  "URINE_KETONE": "U_ACET",
  "Specific Gravity": "U_SG",
  "Nitrite": "U_NIT",
  "Ketone Bodies": "U_ACET",
  "Urobilinogen": "U_URO",
  "Leucocyte Esterase": "U_PUS",
  "Protein": "U_ALB",
  "Glucose": "U_GLU",
  "Bilirubin": "U_BIL",
  "Blood": "U_RBC",
  "6690-2": "WBC",
  "26464-8": "WBC",
  "789-8": "RBC",
  "718-7": "HGB",
  "4544-3": "HCT",
  "20570-8": "HCT",
  "787-2": "MCV",
  "785-6": "MCH",
  "786-4": "MCHC",
  "788-0": "RDW_CV",
  "777-3": "PLT",
  "32623-1": "MPV",
  "33623-1": "MPV",
  "770-8": "NEU_PCT",
  "736-9": "LYM_PCT",
  "5905-5": "MON_PCT",
  "713-8": "EOS_PCT",
  "706-2": "BAS_PCT",
  "2160-0": "CREAT",
  "2951-2": "NA",
  "2823-3": "K",
  "2075-0": "CL",
  "2345-7": "RBS",
  "3094-0": "UREA",
  "17861-6": "CA_TOT",
  "1975-2": "T_BIL",
  "2885-2": "T_PROT",
  "1742-6": "ALT",
  "6768-6": "ALP",
  "1920-8": "AST",
  "4548-4": "HBA1C",
  "3016-3": "TSH",
  "LY%": "LYM_PCT",
  "LYM%": "LYM_PCT",
  "LYMPH%": "LYM_PCT",
  "MO%": "MON_PCT",
  "MON%": "MON_PCT",
  "MID%": "MON_PCT",
  "GR%": "NEU_PCT",
  "GRA%": "NEU_PCT",
  "NE%": "NEU_PCT",
  "NEUT%": "NEU_PCT",
  "EO%": "EOS_PCT",
  "EOS%": "EOS_PCT",
  "BA%": "BAS_PCT",
  "BASO%": "BAS_PCT"
};

export const STANDARD_ANALYZER_DISCOVERY_PORTS: number[] = [
  5000, 5001, 5010, 5050, 5070, 5080, 5085, 5090, 5095,
  5100, 5101, 5105, 5160, 5180, 5200, 5500, 5510, 5520,
  5530, 5800, 6000, 6100, 6200, 6500, 7001, 8080, 9100,
  9101, 9105, 50003,
];

export const UNIVERSAL_ANALYZER_CATALOG: AnalyzerProfileTemplate[] = [
  {
    "id": "erma_pce210n",
    "vendor": "ERMA Inc. (Tokyo)",
    "displayName": "ERMA PCE-210 / PCE-210N (Hematology)",
    "models": [
      "PCE-210N",
      "PCE-210"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "erma_pce210",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5800,
    "serial": {
      "baud": 115200,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "LEUKOCYTES": "WBC",
      "WBC_COUNT": "WBC",
      "RBC": "RBC",
      "ERYTHROCYTES": "RBC",
      "HEMOGLOBIN": "HGB",
      "HGB": "HGB",
      "HB": "HGB",
      "HCT": "HCT",
      "HEMATOCRIT": "HCT",
      "PCV": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "RDW": "RDW_CV",
      "RDW-CV": "RDW_CV",
      "RDW_CV": "RDW_CV",
      "RDWCV": "RDW_CV",
      "PLATELET": "PLT",
      "PLATELETS": "PLT",
      "PLT": "PLT",
      "MPV": "MPV",
      "NEUT_PCT": "NEU_PCT",
      "NEU_PCT": "NEU_PCT",
      "NEUTRO_PCT": "NEU_PCT",
      "GRAN_PCT": "NEU_PCT",
      "LYMPH_PCT": "LYM_PCT",
      "LYM_PCT": "LYM_PCT",
      "MONO_PCT": "MON_PCT",
      "MON_PCT": "MON_PCT",
      "MID_PCT": "MON_PCT",
      "MXD_PCT": "MON_PCT",
      "EOS_PCT": "EOS_PCT",
      "EO_PCT": "EOS_PCT",
      "BASO_PCT": "BAS_PCT",
      "BAS_PCT": "BAS_PCT",
      "RETIC_PCT": "RETIC",
      "RETIC": "RETIC",
      "RET": "RETIC",
      "ESR": "ESR_1ST",
      "ESR_1ST": "ESR_1ST",
      "PT_INR": "INR",
      "INR": "INR",
      "PT": "PT_PATIENT",
      "PROTHROMBIN_TIME": "PT_PATIENT",
      "APTT": "PTT",
      "PTT": "PTT",
      "FIBRINOGEN": "FIBRINOGEN",
      "ANTITHROMBIN_III": "ANTITHROMBIN_III",
      "PROTEIN_C": "PROTEIN_C",
      "PROTEIN_S": "PROTEIN_S",
      "DDIMER": "D_DIMER",
      "D_DIMER": "D_DIMER",
      "FACTOR_VIII": "FACTOR_VIII",
      "FACTOR_IX": "FACTOR_IX",
      "GLU": "RBS",
      "GLUCOSE": "RBS",
      "RBS": "RBS",
      "FBS": "FBG",
      "FBG": "FBG",
      "PPBS": "PPBG",
      "PPBG": "PPBG",
      "HBA1C": "HBA1C",
      "HbA1c": "HBA1C",
      "A1C": "HBA1C",
      "HB_A1": "HB_A1",
      "HbA1": "HB_A1",
      "HbA2": "HB_A2",
      "HbF": "HB_F",
      "HbS": "HB_S",
      "HbC": "HB_C",
      "A0": "HB_A1",
      "UREA": "UREA",
      "BUN": "BUN",
      "CRE": "CREAT",
      "CREA": "CREAT",
      "CREAT": "CREAT",
      "CREATININE": "CREAT",
      "UA": "URIC",
      "URIC": "URIC",
      "URIC_ACID": "URIC",
      "MICROALBUMIN": "MICROALB",
      "MALB": "MICROALB",
      "UMICRO": "MICROALB",
      "ALT": "ALT",
      "SGPT": "ALT",
      "AST": "AST",
      "SGOT": "AST",
      "ALP": "ALP",
      "GGT": "GGT",
      "TBIL": "T_BIL",
      "BILIRUBIN_TOTAL": "T_BIL",
      "T_BIL": "T_BIL",
      "DBIL": "D_BIL",
      "BILIRUBIN_DIRECT": "D_BIL",
      "D_BIL": "D_BIL",
      "TP": "T_PROT",
      "TOTAL_PROTEIN": "T_PROT",
      "T_PROT": "T_PROT",
      "ALB": "ALB",
      "ALBUMIN": "ALB",
      "CHOL": "CHOL",
      "CHOLESTEROL": "CHOL",
      "TC": "CHOL",
      "TG": "TRIG",
      "TRIG": "TRIG",
      "TRIGLYCERIDES": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "VLDL": "VLDL",
      "NA": "NA",
      "SODIUM": "NA",
      "K": "K",
      "POTASSIUM": "K",
      "CL": "CL",
      "CHLOR": "CL",
      "CHLORIDE": "CL",
      "CA": "CA_TOT",
      "CALCIUM": "CA_TOT",
      "CA_TOT": "CA_TOT",
      "PHOS": "PHOS",
      "PHOSPHORUS": "PHOS",
      "MG": "MG",
      "MAGN": "MG",
      "MAGNESIUM": "MG",
      "TRACE_MAGNESIUM": "MG",
      "AMYLASE": "AMYLASE",
      "AMY": "AMYLASE",
      "AMYL": "AMYLASE",
      "LIPASE": "LIPASE",
      "LIP": "LIPASE",
      "LDH": "LDH",
      "CK": "TOTAL_CK",
      "CPK": "TOTAL_CK",
      "TOTAL_CK": "TOTAL_CK",
      "CKMB": "CK_MB",
      "CK_MB": "CK_MB",
      "TROP": "TROP_I",
      "TROPI": "TROP_I",
      "TROP_I": "TROP_I",
      "HSTROP": "TROP_I",
      "PROBNP": "PRO_BNP",
      "NT_PRO_BNP": "PRO_BNP",
      "PRO_BNP": "PRO_BNP",
      "IRON": "IRON_SERUM",
      "IRON_SERUM": "IRON_SERUM",
      "TIBC": "TIBC",
      "UIBC": "UIBC",
      "FERR": "FERRITIN",
      "FERRITIN": "FERRITIN",
      "CRP": "CRP_QUANT",
      "HSCRP": "CRP_HS",
      "HS_CRP": "CRP_HS",
      "ASO": "ASOT",
      "ASOT": "ASOT",
      "RF": "RF_QUANT",
      "RA_FACTOR": "RF_QUANT",
      "ANA": "ANA",
      "dsDNA": "ANTI_DSDNA",
      "TSH": "TSH",
      "FT3": "FT3",
      "FT4": "FT4",
      "T3": "TT3",
      "T4": "TT4",
      "TT3": "TT3",
      "TT4": "TT4",
      "PTH": "PTH",
      "FSH": "FSH",
      "LH": "LH",
      "PRL": "PRL",
      "PROLAC": "PRL",
      "PROLACTIN": "PRL",
      "PROG": "PROG",
      "PROGE": "PROG",
      "PROGESTERONE": "PROG",
      "TESTO": "TESTO",
      "TESTOSTERONE": "TESTO",
      "E2": "E2",
      "ESTRA": "E2",
      "BHCG": "BETA_HCG",
      "HCG": "BETA_HCG",
      "BETA_HCG": "BETA_HCG",
      "AMH": "AMH",
      "CORTISOL": "CORTISOL_AM",
      "Cortisol": "CORTISOL_AM",
      "DHEAS": "DHEA_S",
      "INSULIN": "INSULIN_FASTING",
      "Insulin": "INSULIN_FASTING",
      "CPEP": "C_PEPTIDE",
      "C_PEPTIDE": "C_PEPTIDE",
      "B12": "VIT_B12",
      "VITB12": "VIT_B12",
      "VIT_B12": "VIT_B12",
      "VITD": "VIT_D",
      "VIT_D": "VIT_D",
      "VitD": "VIT_D",
      "FOLATE": "FOLATE",
      "AFP": "AFP",
      "CEA": "CEA",
      "PSA": "PSA_TOT",
      "FPSA": "PSA_FREE",
      "FREE_PSA": "PSA_FREE",
      "CA125": "CA_125",
      "CA153": "CA_153",
      "CA199": "CA_199",
      "HBSAG": "HBSAG",
      "HBsAg": "HBSAG",
      "HCV": "HCV_AB",
      "ANTI_HCV": "HCV_AB",
      "Anti_HCV": "HCV_AB",
      "HIV": "HIV_AB",
      "Anti_HIV": "HIV_AB",
      "HIVAB": "HIV_AB",
      "IGA": "IGA",
      "PH": "ABG_PH",
      "pH": "ABG_PH",
      "PCO2": "ABG_PCO2",
      "PO2": "ABG_PO2",
      "HCO3": "ABG_HCO3",
      "BE": "ABG_BE",
      "SO2": "ABG_SO2",
      "CO2": "ABG_TCO2",
      "URO_PH": "U_PH",
      "URO_SG": "U_SG",
      "URO_GLU": "U_GLU",
      "URO_PRO": "U_ALB",
      "URO_BIL": "U_BIL",
      "URO_UBG": "U_URO",
      "URO_NIT": "U_NIT",
      "URO_LEU": "U_PUS",
      "URO_BLD": "U_RBC",
      "URO_KET": "U_ACET",
      "URINE_PH": "U_PH",
      "URINE_SP_GRAVITY": "U_SG",
      "URINE_GLUCOSE": "U_GLU",
      "URINE_PROTEIN": "U_ALB",
      "URINE_BILIRUBIN": "U_BIL",
      "URINE_UROBILINOGEN": "U_URO",
      "URINE_NITRITE": "U_NIT",
      "URINE_LEUKOCYTE": "U_PUS",
      "URINE_BLOOD": "U_RBC",
      "URINE_KETONE": "U_ACET",
      "Specific Gravity": "U_SG",
      "Nitrite": "U_NIT",
      "Ketone Bodies": "U_ACET",
      "Urobilinogen": "U_URO",
      "Leucocyte Esterase": "U_PUS",
      "Protein": "U_ALB",
      "Glucose": "U_GLU",
      "Bilirubin": "U_BIL",
      "Blood": "U_RBC"
    },
    "notes": "Supports ERMA fixed-width STX..ETX binary frames, HL7 MLLP, and ASTM over TCP/UDP 5800 or RS-232 COM.",
    "setupSteps": [
      {
        "en": "Open LIS / Host Communication on ERMA PCE-210N and set Protocol = ERMA_PCE210, Connection = TCP/IP (LAN).",
        "ar": "افتح إعدادات Host / LIS على جهاز ERMA PCE-210N واختر البروتوكول ERMA_PCE210 عبر شبكة TCP/IP."
      },
      {
        "en": "Enter this PC's LAN IP (shown in \"1. Prepare PC\") and Host Port = 5800, enable Auto-Send (Uni-directional), and save.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5800 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Use LabWise tube barcodes (10-digit compact Code-128 or OBR order ID) in Sample No. / Barcode so results bind automatically.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      }
    ]
  },
  {
    "id": "tosoh_hba1c",
    "vendor": "Tosoh Bioscience",
    "displayName": "Tosoh G8 / G11 / GX HbA1c HPLC",
    "models": [
      "HLC-723G8",
      "HLC-723G11",
      "HLC-723GX"
    ],
    "department": "biochemistry",
    "category": "HbA1c / HPLC",
    "protocol": "astm",
    "recommendedTransport": "serial",
    "transports": [
      "SERIAL",
      "TCP"
    ],
    "defaultTcpPort": 5180,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "HBA1C": "HBA1C",
      "A1C": "HBA1C",
      "SA1C": "HBA1C"
    },
    "notes": "Tosoh HPLC HbA1c analyzer speaking ASTM over RS-232 or TCP converter.",
    "setupSteps": [
      {
        "en": "Connect the analyzer RS-232/USB cable to the PC and verify the active COM port in LabWise Diagnostics.",
        "ar": "وصّل كابل السيريال (RS-232 أو محول USB) بجهاز الكمبيوتر واختر منفذ الـ COM الظاهر في فحص LabWise."
      },
      {
        "en": "Set analyzer Protocol = ASTM, Baud = 9600, Data = 8, Parity = NONE, Stop = 1.",
        "ar": "اضبط إعدادات الجهاز على البروتوكول ASTM والسرعة 9600 (8-N-1)."
      },
      {
        "en": "Use LabWise tube barcodes (10-digit compact Code-128 or OBR order ID) in Sample No. / Barcode so results bind automatically.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      }
    ]
  },
  {
    "id": "gem_premier",
    "vendor": "Werfen (Instrumentation Laboratory)",
    "displayName": "GEM Premier 3500 / 4000 / 5000 (ABG)",
    "models": [
      "GEM Premier 3500",
      "GEM Premier 4000",
      "GEM Premier 5000"
    ],
    "department": "biochemistry",
    "category": "Electrolytes / ISE",
    "protocol": "auto",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5200,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "PH": "ABG_PH",
      "PCO2": "ABG_PCO2",
      "PO2": "ABG_PO2",
      "HCO3": "ABG_HCO3",
      "BE": "ABG_BE",
      "SO2": "ABG_SO2",
      "TCO2": "ABG_TCO2",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "CA": "CA_TOT"
    },
    "notes": "Arterial Blood Gas & Electrolytes over ASTM or HL7 on LAN port 5200.",
    "setupSteps": [
      {
        "en": "Open LIS / Host Communication on GEM Premier ABG and set Protocol = AUTO, Connection = TCP/IP (LAN).",
        "ar": "افتح إعدادات Host / LIS على جهاز GEM Premier ABG واختر البروتوكول AUTO عبر شبكة TCP/IP."
      },
      {
        "en": "Enter this PC's LAN IP (shown in \"1. Prepare PC\") and Host Port = 5200, enable Auto-Send (Uni-directional), and save.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5200 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Use LabWise tube barcodes (10-digit compact Code-128 or OBR order ID) in Sample No. / Barcode so results bind automatically.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      }
    ]
  },
  {
    "id": "abbott_architect",
    "vendor": "Abbott",
    "displayName": "Abbott ARCHITECT / Alinity (Immunoassay & Chemistry)",
    "models": [
      "ARCHITECT i1000SR",
      "ARCHITECT i2000SR",
      "ARCHITECT c4000",
      "ARCHITECT c8000",
      "ARCHITECT ci4100",
      "Alinity i",
      "Alinity c",
      "Alinity ci"
    ],
    "department": "endocrinology",
    "category": "Immunoassay / CLIA",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 8889,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "TSH": "TSH",
      "FT3": "FT3",
      "FT4": "FT4",
      "T3": "TT3",
      "T4": "TT4",
      "PSA": "PSA_TOT",
      "FPSA": "PSA_FREE",
      "CEA": "CEA",
      "AFP": "AFP",
      "CA125": "CA_125",
      "CA199": "CA_199",
      "CA153": "CA_153",
      "BHCG": "BETA_HCG",
      "PROG": "PROG",
      "ESTR": "E2",
      "TESTO": "TESTO",
      "LH": "LH",
      "FSH": "FSH",
      "PRL": "PRL",
      "AMH": "AMH",
      "VITB12": "VIT_B12",
      "VITD": "VIT_D",
      "FOLATE": "FOLATE",
      "FERR": "FERRITIN",
      "INSULIN": "INSULIN_FASTING",
      "CPEP": "C_PEPTIDE",
      "TPOAB": "ANTITPO",
      "TGAB": "ANTITG",
      "HIV": "HIV_AB",
      "HBSAG": "HBSAG",
      "HCV": "HCV_AB",
      "TROPI": "TROP_I",
      "CKMB": "CK_MB",
      "PROBNP": "PRO_BNP",
      "GLUCOSE": "FBG",
      "UREA": "UREA",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "ALT": "ALT",
      "AST": "AST",
      "ALP": "ALP",
      "GGT": "GGT",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CHOL": "CHOL",
      "TRIG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "CA": "CA_TOT",
      "NA": "NA",
      "K": "POTASS",
      "CL": "CL",
      "CRP": "CRP_QUANT",
      "HBA1C": "HBA1C"
    },
    "notes": "Reference immunoassay (hormones, tumor markers, infectious disease) and clinical chemistry. ASTM E1394 LIS01-A2 over LAN (LIS01 framing). Alinity series is the newer unified family. Test names follow Abbott's catalogue (Architect / Alinity assay codes). Verify with the assay-specific package insert for live use.",
    "setupSteps": [
      {
        "en": "On ARCHITECT / Alinity console open Configure -> Host",
        "ar": "افتح إعدادات Host / LIS على جهاز Abbott ARCHITECT / Alinity (Immunoassay & Chemistry) واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Connection = TCP/IP",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 8889 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Protocol = ASTM E1394 (LIS01-A2 framing)",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Host IP = LabWise IP, Port = 8889",
        "ar": "راجع إعدادات الاتصال: Host IP = LabWise IP, Port = 8889"
      },
      {
        "en": "Result Transmission = Auto after Validation",
        "ar": "راجع إعدادات الاتصال: Result Transmission = Auto after Validation"
      },
      {
        "en": "Apply and run Host Test Communication",
        "ar": "راجع إعدادات الاتصال: Apply and run Host Test Communication"
      }
    ]
  },
  {
    "id": "abbott_cell_dyn",
    "vendor": "Abbott",
    "displayName": "Abbott CELL-DYN Series (Hematology)",
    "models": [
      "CELL-DYN Ruby",
      "CELL-DYN Sapphire",
      "CELL-DYN Emerald 22",
      "CELL-DYN Emerald 26"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 8888,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "RDW": "RDW_CV",
      "PLT": "PLT",
      "MPV": "MPV",
      "NEU#": "NEUT_ABS",
      "LYM#": "LYMPH_ABS",
      "MONO#": "MONO_ABS",
      "EOS#": "EOS_ABS",
      "BASO#": "BASO_ABS",
      "NEU%": "NEU_PCT",
      "LYM%": "LYM_PCT",
      "MONO%": "MON_PCT",
      "EOS%": "EOS_PCT",
      "BASO%": "BAS_PCT",
      "NRBC": "NRBC_ABS",
      "RETIC": "RETIC_ABS"
    },
    "notes": "Abbott Diagnostics hematology line. CELL-DYN Sapphire and Ruby use ASTM E1394 over LAN or RS-232. Emerald 22/26 are bench-top 5-part diff systems for mid-tier labs. Verify exact test code names against the LIS Interface Specification PDF (ICD/CDS) for the specific firmware revision.",
    "setupSteps": [
      {
        "en": "On the CELL-DYN console open Configure -> Communications -> Host",
        "ar": "افتح إعدادات Host / LIS على جهاز Abbott CELL-DYN Series (Hematology) واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol = ASTM E1394",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 8888 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Connection = TCP/IP (or RS-232 for Emerald)",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Host IP = LabWise IP, Port = 8888",
        "ar": "راجع إعدادات الاتصال: Host IP = LabWise IP, Port = 8888"
      },
      {
        "en": "Result Transmission = Auto on Validation",
        "ar": "راجع إعدادات الاتصال: Result Transmission = Auto on Validation"
      },
      {
        "en": "Save and restart the host link",
        "ar": "راجع إعدادات الاتصال: Save and restart the host link"
      }
    ]
  },
  {
    "id": "agappe",
    "vendor": "Agappe Diagnostics",
    "displayName": "Agappe Mispa Series",
    "models": [
      "Mispa CX-Pro",
      "Mispa CX4",
      "Mispa Count X",
      "Mispa i2",
      "Mispa i3",
      "Mispa HX-88"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5070,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "UREA": "UREA",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "SGPT": "ALT",
      "SGOT": "AST",
      "GGT": "GGT",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "CA": "CA_TOT",
      "PHOS": "PHOS",
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "PLT": "PLT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "CRP": "CRP_QUANT",
      "HBA1C": "HBA1C",
      "MICROALB": "MICROALB"
    },
    "notes": "Strong presence in Indian mid-tier labs. ASTM E1394 over LAN. Newer Mispa i3 supports HL7.",
    "setupSteps": [
      {
        "en": "On Mispa screen open Service -> Comm Settings",
        "ar": "افتح إعدادات Host / LIS على جهاز Agappe Mispa Series واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Mode = ASTM (newer i3 = HL7)",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5070 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Connection = LAN, IP = LabWise IP, Port = 5070",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto-send Result = Yes",
        "ar": "راجع إعدادات الاتصال: Auto-send Result = Yes"
      },
      {
        "en": "Save and restart",
        "ar": "راجع إعدادات الاتصال: Save and restart"
      }
    ]
  },
  {
    "id": "agappe_cbc_3part_fully",
    "vendor": "Agappe Diagnostics",
    "displayName": "Agappe 3-Part Fully-Auto Hematology",
    "models": [
      "Mispa Count X",
      "Mispa Count X Plus",
      "Mispa HX-50",
      "Mispa HX-60",
      "Mispa HX-88"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "SERIAL",
      "TCP"
    ],
    "defaultTcpPort": 5070,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW": "RDW_CV",
      "MPV": "MPV",
      "PDW": "PDW",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRA%": "NEU_PCT",
      "LYM#": "LYMPH_ABS",
      "MID#": "MID_ABS",
      "GRA#": "GRAN_ABS"
    },
    "notes": "Agappe Mispa HX-series and Count X series — 3-part fully-automatic hematology analysers. Auto-sampling with continuous throughput. Supports both RS-232 serial (ASTM) and LAN TCP connection (port 5070). Widely used in mid-size Indian diagnostic labs as a reliable 3-part workhorse. HX-88 is the flagship 3-part model with 80 samples/hour throughput.",
    "setupSteps": [
      {
        "en": "On the analyzer, go to Service > Communication Settings.",
        "ar": "افتح إعدادات Host / LIS على جهاز Agappe 3-Part Fully-Auto Hematology واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Set Protocol to ASTM.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5070 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "For LAN: set Host IP to LabWise PC IP address, Port to 5070, and enable LAN mode.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "For Serial: Baud Rate 9600, Data Bits 8, Stop Bits 1, Parity None, and connect RS-232 cable.",
        "ar": "راجع إعدادات الاتصال: For Serial: Baud Rate 9600, Data Bits 8, Stop Bits 1, Parity None, and connect RS-232 cable."
      },
      {
        "en": "Set Auto-send Result to Yes.",
        "ar": "راجع إعدادات الاتصال: Set Auto-send Result to Yes."
      },
      {
        "en": "Save settings and restart the analyzer. In LabWise, configure the port and run a sample to verify.",
        "ar": "راجع إعدادات الاتصال: Save settings and restart the analyzer. In LabWise, configure the port and run a sample to verify."
      }
    ]
  },
  {
    "id": "agappe_cbc_3part_semi",
    "vendor": "Agappe Diagnostics",
    "displayName": "Agappe 3-Part Semi-Auto Hematology",
    "models": [
      "Mispa Count",
      "Mispa Count i",
      "Mispa Count 1",
      "Mispa Count 3",
      "Mispa HX-20",
      "Mispa HX-30"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "astm",
    "recommendedTransport": "serial",
    "transports": [
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW": "RDW_CV",
      "MPV": "MPV",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRA%": "NEU_PCT",
      "LYM#": "LYMPH_ABS",
      "MID#": "MID_ABS",
      "GRA#": "GRAN_ABS"
    },
    "notes": "Agappe Mispa Count series — 3-part differential semi-automatic hematology analysers for small to mid-size Indian labs. Manual sample loading via aspiration probe. RS-232 serial ASTM output. Commonly used as a low-cost CBC workhorse in collection centres and smaller labs. Baud 9600 8N1 is factory default.",
    "setupSteps": [
      {
        "en": "On the analyzer, press Menu > Setup > Communication.",
        "ar": "وصّل كابل السيريال (RS-232 أو محول USB) بجهاز الكمبيوتر واختر منفذ الـ COM الظاهر في فحص LabWise."
      },
      {
        "en": "Set Protocol to ASTM and Interface to RS-232 (Serial).",
        "ar": "اضبط إعدادات الجهاز على البروتوكول ASTM والسرعة 9600 (8-N-1)."
      },
      {
        "en": "Set Baud Rate: 9600, Data Bits: 8, Stop Bits: 1, Parity: None.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Enable Auto Transmit so results are sent to LabWise after each sample run.",
        "ar": "راجع إعدادات الاتصال: Enable Auto Transmit so results are sent to LabWise after each sample run."
      },
      {
        "en": "Connect RS-232 cable from the analyzer to the LabWise PC serial or USB-to-serial port.",
        "ar": "راجع إعدادات الاتصال: Connect RS-232 cable from the analyzer to the LabWise PC serial or USB-to-serial port."
      },
      {
        "en": "In LabWise, select this analyzer, set the COM port, and run a sample to confirm CBC results appear.",
        "ar": "راجع إعدادات الاتصال: In LabWise, select this analyzer, set the COM port, and run a sample to confirm CBC results appear."
      }
    ]
  },
  {
    "id": "agappe_cbc_5part",
    "vendor": "Agappe Diagnostics",
    "displayName": "Agappe 5-Part Fully-Auto Hematology",
    "models": [
      "Mispa CX-Pro",
      "Mispa CX4",
      "Mispa CX-Pro Plus",
      "Mispa i2 (CBC)",
      "Mispa i3 (CBC)",
      "Mispa HX-100",
      "Mispa HX-200",
      "Mispa HX-500"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5070,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW": "RDW_CV",
      "MPV": "MPV",
      "PDW": "PDW",
      "PCT": "PCT",
      "LYM%": "LYM_PCT",
      "MON%": "MON_PCT",
      "NEU%": "NEU_PCT",
      "EOS%": "EOS_PCT",
      "BAS%": "BAS_PCT",
      "LYM#": "LYMPH_ABS",
      "MON#": "MONO_ABS",
      "NEU#": "NEUTRO_ABS",
      "EOS#": "EOS_ABS",
      "BAS#": "BASO_ABS",
      "NRBC%": "NRBC_PCT",
      "NRBC#": "NRBC_ABS",
      "IG%": "IMMATURE_GRAN_PCT",
      "IG#": "IMMATURE_GRAN_ABS"
    },
    "notes": "Agappe Mispa CX and HX high-end series — 5-part fully-automatic hematology analysers with 25-parameter CBC + differential. Mispa i2/i3 are multimode analysers (biochemistry + hematology combined). CX-Pro and HX-500 support 100-200 samples/hour. Newer i3 supports HL7 v2.5 in addition to ASTM. LAN (TCP port 5070) preferred for high-throughput. NRBC and IG parameters available on HX-200 and HX-500 models.",
    "setupSteps": [
      {
        "en": "On the analyzer, press Service > Comm Settings (or System > LIS Setup on i-series).",
        "ar": "افتح إعدادات Host / LIS على جهاز Agappe 5-Part Fully-Auto Hematology واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Set Mode to ASTM. On Mispa i3, you may also select HL7 v2.5.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5070 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "For LAN: set Connection to LAN, Host IP to LabWise PC IP, Port to 5070.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "For Serial: Baud Rate 9600, Data Bits 8, Stop Bits 1, Parity None, connect RS-232 cable.",
        "ar": "راجع إعدادات الاتصال: For Serial: Baud Rate 9600, Data Bits 8, Stop Bits 1, Parity None, connect RS-232 cable."
      },
      {
        "en": "Set Auto-send Result to Yes so results transmit automatically after each sample.",
        "ar": "راجع إعدادات الاتصال: Set Auto-send Result to Yes so results transmit automatically after each sample."
      },
      {
        "en": "Save and restart. In LabWise, select this analyzer, set port, and run a sample to verify all 25+ parameters import correctly.",
        "ar": "راجع إعدادات الاتصال: Save and restart. In LabWise, select this analyzer, set port, and run a sample to verify all 25+ parameters import correctly."
      }
    ]
  },
  {
    "id": "agappe_fab120",
    "vendor": "Agappe Diagnostics",
    "displayName": "Agappe Mispa FAB 120 (Fully-Auto Biochemistry)",
    "models": [
      "Mispa FAB 120",
      "FAB 120",
      "Mispa FAB120"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5072,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "GLUC": "RBS",
      "GLUCOSE": "RBS",
      "FBS": "RBS",
      "BSF": "RBS",
      "PPBS": "PPBG",
      "PP": "PPBG",
      "RBS": "RBS",
      "UREA": "UREA",
      "URE": "UREA",
      "BUN": "BUN",
      "CREA": "CREAT",
      "CRE": "CREAT",
      "CREAT": "CREAT",
      "CREATININE": "CREAT",
      "URIC": "URIC",
      "UA": "URIC",
      "URICACID": "URIC",
      "EGFR": "EGFR",
      "CYSC": "CYSC",
      "TBIL": "T_BIL",
      "TBILI": "T_BIL",
      "BILT": "T_BIL",
      "TB": "T_BIL",
      "DBIL": "D_BIL",
      "DBILI": "D_BIL",
      "BILD": "D_BIL",
      "DB": "D_BIL",
      "IBIL": "IBIL",
      "IBILI": "IBIL",
      "SGPT": "ALT",
      "ALT": "ALT",
      "GPT": "ALT",
      "SGOT": "AST",
      "AST": "AST",
      "GOT": "AST",
      "ALP": "ALP",
      "ALKP": "ALP",
      "GGT": "GGT",
      "GGTP": "GGT",
      "TP": "T_PROT",
      "TPRO": "T_PROT",
      "TPROT": "T_PROT",
      "ALB": "ALB",
      "ALBU": "ALB",
      "CHOL": "CHOL",
      "CHO": "CHOL",
      "TC": "CHOL",
      "TG": "TRIG",
      "TRIG": "TRIG",
      "TRIGLY": "TRIG",
      "HDL": "HDL",
      "HDLC": "HDL",
      "LDL": "LDL",
      "LDLC": "LDL",
      "VLDL": "VLDL",
      "NA": "NA",
      "NA+": "NA",
      "SODIUM": "NA",
      "K": "K",
      "K+": "K",
      "POTASSIUM": "K",
      "CL": "CL",
      "CL-": "CL",
      "CHLORIDE": "CL",
      "CA": "CA_TOT",
      "CAL": "CA_TOT",
      "CALCIUM": "CA_TOT",
      "PHOS": "PHOS",
      "IP": "PHOS",
      "PO4": "PHOS",
      "MG": "MG",
      "MAG": "MG",
      "AMY": "AMYLASE",
      "AMYL": "AMYLASE",
      "LIP": "LIPASE",
      "LIPA": "LIPASE",
      "CK": "TOTAL_CK",
      "CPK": "TOTAL_CK",
      "CK-NAC": "TOTAL_CK",
      "CKMB": "CK_MB",
      "CK-MB": "CK_MB",
      "LDH": "LDH",
      "LD": "LDH",
      "HBDH": "HBDH",
      "FE": "IRON_SERUM",
      "IRON": "IRON_SERUM",
      "TIBC": "TIBC",
      "UIBC": "UIBC",
      "CRP": "CRP_QUANT",
      "HSCRP": "CRP_HS",
      "HS-CRP": "CRP_HS",
      "ASO": "ASOT",
      "ASLO": "ASOT",
      "RF": "RF_QUANT",
      "RFAC": "RF_QUANT",
      "HBA1C": "HBA1C",
      "A1C": "HBA1C",
      "HCY": "HCY"
    },
    "notes": "Indigenous entry-level fully-auto chemistry: 120 tests/hour, 8 wavelengths 340-670 nm, all-in-one touchscreen PC (no separate vendor console, so nothing else is holding the serial port). ASTM E1394, same family as the rest of the Mispa range. IMPORTANT: the analyzer is bi-directional CAPABLE but LabWise is receive-only (AstmParser handles H/P/O/R/L, not Q) - set the instrument to uni-directional / transmit-only, or it will query for a worklist, get no answer, and silently stop sending. Port 5072 is deliberately NOT 5070 (the Mispa CX/i-series port) so a lab can run both machines into one LabWi",
    "setupSteps": [
      {
        "en": "On the FAB 120 touchscreen open Setup / Service -> Comm (Host / LIS) Settings",
        "ar": "افتح إعدادات Host / LIS على جهاز Agappe Mispa FAB 120 (Fully-Auto Biochemistry) واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol / Mode = ASTM",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5072 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Direction = UNI-DIRECTIONAL (transmit only). Do NOT pick bi-directional — LabWise does not answer worklist queries, and the analyzer will wait for a reply that never comes",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Connection = LAN, Host IP = LabWise PC's IP, Port = 5072",
        "ar": "راجع إعدادات الاتصال: Connection = LAN, Host IP = LabWise PC's IP, Port = 5072"
      },
      {
        "en": "Auto-send Result = Yes",
        "ar": "راجع إعدادات الاتصال: Auto-send Result = Yes"
      },
      {
        "en": "Save and restart the analyzer, then run one sample to confirm results reach LIS -> Analyzer Records",
        "ar": "راجع إعدادات الاتصال: Save and restart the analyzer, then run one sample to confirm results reach LIS -> Analyzer Records"
      }
    ]
  },
  {
    "id": "agd",
    "vendor": "AGD Biomedicals (Distributor)",
    "displayName": "AGD Biomedicals (rebadged Diatron / Boule / others)",
    "models": [
      "AGD Spectra",
      "AGD Stellar",
      "AGD Maxima"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5080,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW": "RDW_CV",
      "MPV": "MPV",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRA%": "NEU_PCT"
    },
    "notes": "AGD typically rebrands Diatron Abacus or Boule Medonic. Auto-mapping wizard prompts for the actual OEM at first connect.",
    "setupSteps": [
      {
        "en": "Identify the underlying OEM badge (Diatron / Boule) on the rear plate",
        "ar": "افتح إعدادات Host / LIS على جهاز AGD Biomedicals (rebadged Diatron / Boule / others) واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Open Service -> Host Setup",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5080 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Protocol = ASTM, Network = LAN",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Host IP = LabWise IP, Port = 5080",
        "ar": "راجع إعدادات الاتصال: Host IP = LabWise IP, Port = 5080"
      },
      {
        "en": "Save and restart",
        "ar": "راجع إعدادات الاتصال: Save and restart"
      }
    ]
  },
  {
    "id": "alta_biochem",
    "vendor": "Alta / CTK / Athenese",
    "displayName": "Alta / CTK / Athenese Fully-Auto Biochemistry Analyzer",
    "models": [
      "Alta BA-88A",
      "Alta BA-88A Plus",
      "Alta BA-200",
      "Alta BA-400",
      "CTK Biotech CUBE-30",
      "CTK Biotech CUBE-200",
      "Athenese BA-200",
      "Athenese BA-400"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5011,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "UREA": "UREA",
      "CREA": "CREAT",
      "UA": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "IBIL": "BILIRUBIN_INDIRECT",
      "ALT": "ALT",
      "AST": "AST",
      "GGT": "GGT",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "GLO": "GLOBULIN",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "VLDL": "VLDL",
      "CA": "CA_TOT",
      "PHOS": "PHOS",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "AMY": "AMYLASE",
      "LIP": "LIPASE",
      "CK": "TOTAL_CK",
      "CKMB": "CK_MB",
      "LDH": "LDH",
      "HBA1C": "HBA1C",
      "CRP": "CRP_QUANT",
      "RF": "RF_QUANT",
      "URIC": "URIC",
      "MG": "MG",
      "FE": "IRON_SERUM",
      "TIBC": "TIBC"
    },
    "notes": "Alta / CTK Biotech / Athenese fully-auto discrete biochemistry analysers (photometric). BA-88A is the most common Indian lab model (200 tests/hour). BA-400 is high-throughput (400 tests/hour). ASTM E1394 over RS-232 or TCP/IP LAN. ISE module available as add-on for Na/K/Cl. Preferred connection is LAN (TCP port 5011) for high-throughput labs; serial for lower-volume setups.",
    "setupSteps": [
      {
        "en": "On the analyzer, go to System > Setup > Communication.",
        "ar": "افتح إعدادات Host / LIS على جهاز Alta / CTK / Athenese Fully-Auto Biochemistry Analyzer واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Set Protocol to ASTM and Output Mode to Auto.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5011 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "For LAN: set Host IP to LabWise PC IP, Port to 5011. Enable LAN/Network mode.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "For Serial: Baud Rate 9600, Data Bits 8, Stop Bits 1, Parity None. Connect RS-232 cable.",
        "ar": "راجع إعدادات الاتصال: For Serial: Baud Rate 9600, Data Bits 8, Stop Bits 1, Parity None. Connect RS-232 cable."
      },
      {
        "en": "Set Auto Send to ON so results transmit immediately after each test run.",
        "ar": "راجع إعدادات الاتصال: Set Auto Send to ON so results transmit immediately after each test run."
      },
      {
        "en": "In LabWise, select this analyzer and run a LFT/RFT/Lipid panel sample to verify all parameters import correctly.",
        "ar": "راجع إعدادات الاتصال: In LabWise, select this analyzer and run a LFT/RFT/Lipid panel sample to verify all parameters import correctly."
      }
    ]
  },
  {
    "id": "alta_cbc_fully",
    "vendor": "Alta / CTK / Athenese",
    "displayName": "Alta / CTK / Athenese CBC Fully-Auto Hematology",
    "models": [
      "Alta BC-5000",
      "Alta BC-5200",
      "Alta BC-5500",
      "CTK Biotech CBC-5 Auto",
      "Athenese 5-Part Full-Auto",
      "Athenese H-500",
      "Athenese H-800"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "SERIAL",
      "TCP"
    ],
    "defaultTcpPort": 5010,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW": "RDW_CV",
      "MPV": "MPV",
      "PDW": "PDW",
      "PCT": "PCT",
      "LYM%": "LYM_PCT",
      "MON%": "MON_PCT",
      "NEU%": "NEU_PCT",
      "EOS%": "EOS_PCT",
      "BAS%": "BAS_PCT",
      "LYM#": "LYMPH_ABS",
      "MON#": "MONO_ABS",
      "NEU#": "NEUTRO_ABS",
      "EOS#": "EOS_ABS",
      "BAS#": "BASO_ABS",
      "NRBC%": "NRBC_PCT",
      "NRBC#": "NRBC_ABS"
    },
    "notes": "Alta / CTK Biotech / Athenese 5-part fully-auto hematology analysers. Full 23-parameter CBC with differential. Supports both RS-232 serial (ASTM) and TCP/IP LAN connection (port 5010). Auto-sampler with continuous loading. Used widely in mid-size Indian diagnostic labs. LAN connection preferred for reliability in high-throughput settings.",
    "setupSteps": [
      {
        "en": "On the analyzer, go to Menu > System > Communication Settings.",
        "ar": "افتح إعدادات Host / LIS على جهاز Alta / CTK / Athenese CBC Fully-Auto Hematology واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Set Protocol to ASTM.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5010 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "For LAN: set Host IP to the LabWise PC IP address, Port to 5010, and enable LAN mode.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "For Serial: set Baud Rate: 9600, Data Bits: 8, Stop Bits: 1, Parity: None, and connect RS-232 cable.",
        "ar": "راجع إعدادات الاتصال: For Serial: set Baud Rate: 9600, Data Bits: 8, Stop Bits: 1, Parity: None, and connect RS-232 cable."
      },
      {
        "en": "Enable Auto Transmit so each completed result is sent to LabWise immediately.",
        "ar": "راجع إعدادات الاتصال: Enable Auto Transmit so each completed result is sent to LabWise immediately."
      },
      {
        "en": "In LabWise, select this analyzer, configure the port, and run a sample to verify all 23 parameters appear.",
        "ar": "راجع إعدادات الاتصال: In LabWise, select this analyzer, configure the port, and run a sample to verify all 23 parameters appear."
      }
    ]
  },
  {
    "id": "alta_cbc_semi",
    "vendor": "Alta / CTK / Athenese",
    "displayName": "Alta / CTK / Athenese CBC Semi-Auto Hematology",
    "models": [
      "Alta BC-3000",
      "Alta BC-3200",
      "CTK Biotech CBC-3",
      "CTK Biotech CBC-5",
      "Athenese 3-Part Diff",
      "Athenese 5-Part Diff",
      "Genrui KT-6400"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "astm",
    "recommendedTransport": "serial",
    "transports": [
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW": "RDW_CV",
      "MPV": "MPV",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRA%": "NEU_PCT",
      "LYM#": "LYMPH_ABS",
      "MID#": "MID_ABS",
      "GRA#": "GRAN_ABS"
    },
    "notes": "Alta / CTK Biotech / Athenese range of 3-part and 5-part semi-auto CBC analysers popular in Indian labs. RS-232 serial ASTM E1394 output. These analysers require manual sample loading but transmit results automatically after each run. Baud rate 9600 8N1 is standard; some models may use 19200 — verify on the analyzer Communication settings screen.",
    "setupSteps": [
      {
        "en": "On the analyzer, press Menu > Setup > Communication.",
        "ar": "وصّل كابل السيريال (RS-232 أو محول USB) بجهاز الكمبيوتر واختر منفذ الـ COM الظاهر في فحص LabWise."
      },
      {
        "en": "Set Protocol to ASTM and Interface to RS-232.",
        "ar": "اضبط إعدادات الجهاز على البروتوكول ASTM والسرعة 9600 (8-N-1)."
      },
      {
        "en": "Set Baud Rate: 9600, Data Bits: 8, Stop Bits: 1, Parity: None.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Set Auto Transmit to ON so results are sent automatically after each sample.",
        "ar": "راجع إعدادات الاتصال: Set Auto Transmit to ON so results are sent automatically after each sample."
      },
      {
        "en": "Connect RS-232 cable from analyzer to LabWise PC serial or USB-to-serial adapter.",
        "ar": "راجع إعدادات الاتصال: Connect RS-232 cable from analyzer to LabWise PC serial or USB-to-serial adapter."
      },
      {
        "en": "In LabWise, select the COM port for this analyzer and run a test sample to confirm CBC results appear.",
        "ar": "راجع إعدادات الاتصال: In LabWise, select the COM port for this analyzer and run a test sample to confirm CBC results appear."
      }
    ]
  },
  {
    "id": "alta_elisa",
    "vendor": "Alta / CTK / Athenese",
    "displayName": "Alta / CTK / Athenese ELISA Microplate Reader",
    "models": [
      "CTK Biotech RAPID Reader",
      "CTK Biotech iChroma II",
      "CTK Biotech ELISA Reader 96",
      "Alta ELISA Workstation",
      "Athenese MP-96",
      "Athenese MPR-200",
      "Athenese ELISA Washer + Reader"
    ],
    "department": "endocrinology",
    "category": "Immunoassay / CLIA",
    "protocol": "astm",
    "recommendedTransport": "serial",
    "transports": [
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "HBsAg": "HBSAG",
      "HBsAb": "HBSAB",
      "HBeAg": "HBEAG",
      "HBeAb": "HBEAB",
      "Anti_HCV": "HCV_AB",
      "HIV_Ag": "HIV_AG",
      "Anti_HIV": "HIV_AB",
      "VDRL": "VDRL",
      "TPPA": "TPPA",
      "Anti_HAV": "ANTI_HAV",
      "Anti_HEV": "ANTI_HEV",
      "TSH": "TSH",
      "T3": "TT3",
      "T4": "TT4",
      "FT3": "FT3",
      "FT4": "FT4",
      "CRP": "CRP_QUANT",
      "Dengue_NS1": "DENGUE_NS1",
      "Dengue_IgM": "DENGUE_IGM",
      "Dengue_IgG": "DENGUE_IGG",
      "Malaria_Ag": "MALARIA_AG",
      "Widal": "WIDAL",
      "ANA": "ANA",
      "dsDNA": "ANTI_DSDNA"
    },
    "notes": "Alta / CTK Biotech / Athenese ELISA microplate readers and workstations used in Indian serology and immunology labs. CTK iChroma II is a fluorescence-based reader (POCT). Standard 96-well plate readers output results via RS-232 ASTM. Commonly used for hepatitis markers, HIV, thyroid panel (TSH/T3/T4), dengue, malaria, and autoimmune markers. iChroma II uses USB output — configure USB-to-serial adapter and set virtual COM port in LabWise.",
    "setupSteps": [
      {
        "en": "On the reader PC software (or reader menu), go to Settings > Output / LIS.",
        "ar": "وصّل كابل السيريال (RS-232 أو محول USB) بجهاز الكمبيوتر واختر منفذ الـ COM الظاهر في فحص LabWise."
      },
      {
        "en": "Set Output Format to ASTM and Port to the COM port connected to LabWise.",
        "ar": "اضبط إعدادات الجهاز على البروتوكول ASTM والسرعة 9600 (8-N-1)."
      },
      {
        "en": "Set Baud Rate: 9600, Data Bits: 8, Stop Bits: 1, Parity: None.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "For iChroma II: connect via USB, install drivers, note the virtual COM port number, and use that in LabWise.",
        "ar": "راجع إعدادات الاتصال: For iChroma II: connect via USB, install drivers, note the virtual COM port number, and use that in LabWise."
      },
      {
        "en": "Connect RS-232 cable (or USB for iChroma II) from the reader to the LabWise PC.",
        "ar": "راجع إعدادات الاتصال: Connect RS-232 cable (or USB for iChroma II) from the reader to the LabWise PC."
      },
      {
        "en": "In LabWise, select this analyzer and run a serology plate to confirm OD values and results import correctly.",
        "ar": "راجع إعدادات الاتصال: In LabWise, select this analyzer and run a serology plate to confirm OD values and results import correctly."
      }
    ]
  },
  {
    "id": "aspen_ad3200_plus",
    "vendor": "Aspen Diagnostics",
    "displayName": "Aspen AD-3200 Plus (3-Part Hematology)",
    "models": [
      "AD-3200 Plus",
      "AD-3200"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "SERIAL",
      "TCP"
    ],
    "defaultTcpPort": 5161,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "MPV": "MPV",
      "PCT": "PCT_PLATELETCRIT",
      "RDW-CV": "RDW_CV",
      "RDW_CV": "RDW_CV",
      "RDW-SD": "RDW_SD",
      "RDW_SD": "RDW_SD",
      "PDW-SD": "PDW_SD",
      "PDW_SD": "PDW_SD",
      "PDW-CV": "PDW_CV",
      "PDW_CV": "PDW_CV",
      "P-LCR": "P_LCR",
      "P_LCR": "P_LCR",
      "P-LCC": "P_LCC",
      "P_LCC": "P_LCC",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRAN%": "NEU_PCT",
      "LYM#": "LYMPH_ABS",
      "MID#": "MID_ABS",
      "GRAN#": "GRAN_ABS"
    },
    "notes": "AUTHORED 2026-12-05 FROM THE MARKETER'S BROCHURE ('AD-3200 broucher Plus', Aspen Diagnostics Pvt. Ltd., Rapid Diagnostic Group, 2 pages), supplied by the owner. NO LIS MANUAL AND NO CAPTURED PACKET YET. What the brochure settles: (1) THE PROTOCOL IS HL7 - page 2 'LIS and HIS available with HL7 protocol'. (2) THE CABLE IS RS-232 - page 1 'Input/output: Support RS232, 6 USB (mouse, keyboard, printer, Barcode reader and flash disk)'. No LAN port is listed, so SERIAL is the first transport. (3) THE 22 PARAMETERS on page 1: WBC, LYM#, MID#, GRAN#, LYM%, MID%, GRAN%, RBC, HGB, HCT, MCV, MCH, MCHC, R",
    "setupSteps": [
      {
        "en": "CABLE: this brochure lists an RS-232 (serial) port and no LAN port. Join the analyzer's RS-232 port to the PC with a serial cable - through a USB-to-RS232 adapter if the PC has no COM port (install the adapter's driver, then note its COM number in Windows Device Manager). If nothing arrives with a straight cable, use a null-modem (crossed) cable. The USB ports are NOT for the LIS (they are for mouse, keyboard, printer, barcode reader and flash disk).",
        "ar": "افتح إعدادات Host / LIS على جهاز Aspen AD-3200 Plus (3-Part Hematology) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "On LabWise analyzer card choose SERIAL, pick that COM port, and set the SAME baud rate, 8 data bits, no parity, 1 stop bit as the analyzer's LIS page shows. 9600 is only LabWise starting value - the analyzer's own setting wins.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5161 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "On the analyzer open Setup and find the LIS / Communication page (the exact menu name depends on the firmware). Protocol = HL7, connection = serial / RS-232.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Turn ON automatic sending after every sample.",
        "ar": "راجع إعدادات الاتصال: Turn ON automatic sending after every sample."
      },
      {
        "en": "On the serial cable LabWise sends NO reply. If the analyzer has 'wait for ACK' / 'ACK synchronous' for the serial link, turn it OFF - otherwise it keeps resending or stops after the first sample.",
        "ar": "راجع إعدادات الاتصال: On the serial cable LabWise sends NO reply. If the analyzer has 'wait for ACK' / 'ACK synchronous' for the serial link, turn it OFF - otherwise it keeps resending or stops after the first sample."
      },
      {
        "en": "Turn OFF bi-directional / host query / worklist download / fetch from LIS. LabWise reads results and never sends a worklist back, so an analyzer waiting for one would wait for nothing.",
        "ar": "راجع إعدادات الاتصال: Turn OFF bi-directional / host query / worklist download / fetch from LIS. LabWise reads results and never sends a worklist back, so an analyzer waiting for one would wait for nothing."
      },
      {
        "en": "Histograms: leave them OFF on the serial cable - a histogram picture is large and slow at serial speed. Results arrive without them.",
        "ar": "راجع إعدادات الاتصال: Histograms: leave them OFF on the serial cable - a histogram picture is large and slow at serial speed. Results arrive without them."
      },
      {
        "en": "IF THE MACHINE HAS A LAN (RJ45) PORT AT THE BACK, LAN is the easier road: choose TCP on the card, give the analyzer a fixed IP in the PC's range, set LIS IP = the IP LabWise shows and LIS port = 5161, and there ACK may stay ON. If the analyzer only shows a port of its own, put its IP in Connect mode on the card.",
        "ar": "راجع إعدادات الاتصال: IF THE MACHINE HAS A LAN (RJ45) PORT AT THE BACK, LAN is the easier road: choose TCP on the card, give the analyzer a fixed IP in the PC's range, set LIS IP = the IP LabWise shows and LIS port = 5161, and there ACK may stay ON. If the analyzer only shows a port of its own, put its IP in Connect mode on the card."
      },
      {
        "en": "Save, run one sample and open LIS > Raw Packets in LabWise. An 'MSH|' line means the link is right. Garbled characters mean the baud rate or parity differs between the two sides. Nothing at all: check the COM port number and the cable (try null-modem). If every sample arrives numbered 1, 2, 3 instead of its sample number, send us that packet.",
        "ar": "راجع إعدادات الاتصال: Save, run one sample and open LIS > Raw Packets in LabWise. An 'MSH|' line means the link is right. Garbled characters mean the baud rate or parity differs between the two sides. Nothing at all: check the COM port number and the cable (try null-modem). If every sample arrives numbered 1, 2, 3 instead of its sample number, send us that packet."
      }
    ]
  },
  {
    "id": "autobio_autolumo",
    "vendor": "Autobio",
    "displayName": "Autobio AutoLumo Series (CLIA Immunoassay)",
    "models": [
      "AutoLumo A2000 Plus",
      "AutoLumo A2000",
      "AutoLumo A1000",
      "AutoLumo A1800",
      "AutoLumo A6000"
    ],
    "department": "endocrinology",
    "category": "Immunoassay / CLIA",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5001,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "OBR-2",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {},
    "notes": "Fully automated chemiluminescence immunoassay analyser. Authored from the vendor's own 'AutoLumo LIS Communication Protocol V1.4' (Autobio Laboratory Instrument, Zhengzhou), not from a machine on a bench. HL7 v2.3.1 over MLLP, UTF-8. THE MACHINE OFFERS THREE PROTOCOLS and ships on the wrong one: 'Autobio' (a proprietary {command,param,param} format LabWise cannot read), HL7 and ASTM. Set it to HL7. TEST MAP IS DELIBERATELY EMPTY: Autobio's OBX-3 carries the LAB'S OWN item number (121, 489, 150...), configured per install in the analyser's item table, so no vendor-wide mapping exists to ship. M",
    "setupSteps": [
      {
        "en": "Give the analyser an IP on the SAME network and mask as the LabWise PC. Factory units ship on 192.168.253.100 / prefix 16 while a lab PC is usually 192.168.1.x / 24 — two different networks, and nothing will ever connect until they match.",
        "ar": "افتح إعدادات Host / LIS على جهاز Autobio AutoLumo Series (CLIA Immunoassay) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "On the LabWise PC run: ping <analyser IP>. No reply means cabling/subnet, not LIS settings — fix that before going further.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5001 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Analyser: Settings -> System settings -> LIS connection settings. Receive LIS request -> LIS interface: CLOSE (LabWise is one-way; it never sends worklists).",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في حقل OBR-2 للربط التلقائي بالمريض."
      },
      {
        "en": "Automatically send to LIS -> Result type: 'Send all results'; Sending mode: 'By test' (the vendor's own recommended method, spec Example 1).",
        "ar": "راجع إعدادات الاتصال: Automatically send to LIS -> Result type: 'Send all results'; Sending mode: 'By test' (the vendor's own recommended method, spec Example 1)."
      },
      {
        "en": "LIS communication settings -> Protocol type: HL7. Encoding type: UTF-8. Communication type: Network port. Network port type: As Client.",
        "ar": "راجع إعدادات الاتصال: LIS communication settings -> Protocol type: HL7. Encoding type: UTF-8. Communication type: Network port. Network port type: As Client."
      },
      {
        "en": "Address: the LabWise PC's IP (shown as 'Server IP (this PC)' in this wizard) — NOT 127.0.0.1 and NOT the analyser's own IP. Port: the TCP port set here.",
        "ar": "راجع إعدادات الاتصال: Address: the LabWise PC's IP (shown as 'Server IP (this PC)' in this wizard) — NOT 127.0.0.1 and NOT the analyser's own IP. Port: the TCP port set here."
      },
      {
        "en": "MAINTAINER LOGIN NEEDED for the parameter table behind that screen — its factory defaults fight the settings above: 'LIS communcation type' defaults to RS232 (set it to network), 'LIS communcation msg type' defaults to Autobio (set HL7), 'socket ip' defaults to 192.168.0.1 (set the PC's IP), 'socket port' defaults to 6666 (set your port).",
        "ar": "راجع إعدادات الاتصال: MAINTAINER LOGIN NEEDED for the parameter table behind that screen — its factory defaults fight the settings above: 'LIS communcation type' defaults to RS232 (set it to network), 'LIS communcation msg type' defaults to Autobio (set HL7), 'socket ip' defaults to 192.168.0.1 (set the PC's IP), 'socket port' defaults to 6666 (set your port)."
      },
      {
        "en": "Same table: turn ON 'Send the medical record No. switch' so the patient number reaches PID-3. Optional but useful.",
        "ar": "راجع إعدادات الاتصال: Same table: turn ON 'Send the medical record No. switch' so the patient number reaches PID-3. Optional but useful."
      },
      {
        "en": "Barcode the sample with the LabWise bill barcode. The analyser puts it in OBR-2 (OBR-3 is its own internal sample ID), and this profile reads OBR-2 — that is what binds a result to the right bill.",
        "ar": "راجع إعدادات الاتصال: Barcode the sample with the LabWise bill barcode. The analyser puts it in OBR-2 (OBR-3 is its own internal sample ID), and this profile reads OBR-2 — that is what binds a result to the right bill."
      },
      {
        "en": "Run one sample, then open LIS -> Code Mapping and map each item number the analyser sent to its LabWise test. Nothing auto-maps: the item numbers belong to this lab's own analyser item table.",
        "ar": "راجع إعدادات الاتصال: Run one sample, then open LIS -> Code Mapping and map each item number the analyser sent to its LabWise test. Nothing auto-maps: the item numbers belong to this lab's own analyser item table."
      }
    ]
  },
  {
    "id": "bd_facs_astm",
    "vendor": "BD Biosciences",
    "displayName": "BD FACS Flow Cytometers - ASTM via BD FACSLink",
    "models": [
      "FACSLyric",
      "FACSCanto II",
      "FACSCanto (clinical)",
      "FACSVia",
      "FACSDuet (sample prep, with FACSLyric)",
      "FACSCelesta (RUO, FACSDiva)",
      "LSRFortessa (RUO, FACSDiva)",
      "LSRFortessa X-20 (RUO, FACSDiva)",
      "FACSymphony A1 (RUO, FACSDiva)",
      "FACSymphony A3 (RUO, FACSDiva)",
      "FACSymphony A5 (RUO, FACSDiva)",
      "FACSVerse (discontinued)",
      "FACSCalibur (discontinued, MultiSET)"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 9310,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {},
    "notes": "BD's clinical flow cytometers do not talk to an LIS themselves: BD FACSLink, which runs on Data Innovations Instrument Manager (on a server or BD's small FACSLink box on the instrument's network), sends the results, and it sends orders down as well (BD QRG 23-21384-00, 'Sending Results to an LIS Using BD FACSLink'; BD connectivity pages, 2026-11-28). BD's newer name for the same job is BD FACS Workflow Manager (FACSuite, FACSVia, FACSDuet). Results go to the LIS AUTOMATICALLY when an entry is marked Approved in FACSuite. Per BD's FACSLink guides, FACSCanto clinical software, FACSDiva and Multi",
    "setupSteps": [
      {
        "en": "BD FACSLink runs on Data Innovations Instrument Manager (on a server or BD's small FACSLink box). Ask the BD engineer to add an LIS connection there: CLSI LIS2-A2 (ASTM) over TCP/IP, LIS address = this LabWise PC's IP, port 9310.",
        "ar": "افتح إعدادات Host / LIS على جهاز BD FACS Flow Cytometers - ASTM via BD FACSLink واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "In FACSuite (Clinical): Library -> Assays -> your assay -> Send to LIS tab -> Edit. Give a BD FACSLink Assay Name, tick each statistic to send, and type its BD FACSLink Result Name (letters, numbers, underscore only). Suggested names: CD3_PCT, CD3_ABS, CD4_PCT, CD4_ABS, CD8_PCT, CD8_ABS, CD4_CD8_RATIO, CD19_PCT, CD19_ABS, CD16_56_PCT, CD16_56_ABS.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 9310 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Use LabWise bill barcode as the tube / specimen ID on the BD worklist - that is the ID FACSLink sends back with the results.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Results go to LabWise automatically when an entry is marked Approved in FACSuite (Entry Details or Worklist Entries). FACSuite: Tools -> BD FACSLink Test Results History shows when each was sent.",
        "ar": "راجع إعدادات الاتصال: Results go to LabWise automatically when an entry is marked Approved in FACSuite (Entry Details or Worklist Entries). FACSuite: Tools -> BD FACSLink Test Results History shows when each was sent."
      },
      {
        "en": "In LabWise: LIS -> Raw Packets should show lines starting 'H|'. Then LIS -> Mapping: map each result name once to your CD4 / CD3 / CD8 parameters.",
        "ar": "راجع إعدادات الاتصال: In LabWise: LIS -> Raw Packets should show lines starting 'H|'. Then LIS -> Mapping: map each result name once to your CD4 / CD3 / CD8 parameters."
      }
    ]
  },
  {
    "id": "bd_facs_hl7",
    "vendor": "BD Biosciences",
    "displayName": "BD FACS Flow Cytometers - HL7 via BD FACS Workflow Manager",
    "models": [
      "FACSLyric",
      "FACSCanto II",
      "FACSCanto (clinical)",
      "FACSVia",
      "FACSDuet (sample prep, with FACSLyric)"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 9311,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {},
    "notes": "The HL7 twin of bd_facs_astm, for a lab whose BD middleware (BD FACS Workflow Manager, or BD FACSLink on Data Innovations Instrument Manager) is set to HL7 over TCP/IP instead of CLSI/ASTM - BD's connectivity material names both. Same rules as the ASTM row: results leave on approval in FACSuite, the result names are the lab's own (test_map deliberately EMPTY, mapped once in LIS > Mapping), and the tube barcode must be LabWise. Read with LabWise standard HL7 reader (specimen from OBR-3, the default). hl7_version is left blank because BD's material seen so far does not state it; LabWise ACK answ",
    "setupSteps": [
      {
        "en": "Ask the BD engineer to set the LIS connection in BD FACS Workflow Manager (or FACSLink / Instrument Manager) to HL7 over TCP/IP, LIS address = this LabWise PC's IP, port 9311.",
        "ar": "افتح إعدادات Host / LIS على جهاز BD FACS Flow Cytometers - HL7 via BD FACS Workflow Manager واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "In FACSuite (Clinical): Library -> Assays -> your assay -> Send to LIS tab -> Edit. Give a BD FACSLink Assay Name, tick each statistic to send, and type its Result Name (letters, numbers, underscore only). Suggested names: CD3_PCT, CD3_ABS, CD4_PCT, CD4_ABS, CD8_PCT, CD8_ABS, CD4_CD8_RATIO, CD19_PCT, CD19_ABS, CD16_56_PCT, CD16_56_ABS.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 9311 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Use LabWise bill barcode as the tube / specimen ID on the BD worklist.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Results go to LabWise automatically when an entry is marked Approved in FACSuite.",
        "ar": "راجع إعدادات الاتصال: Results go to LabWise automatically when an entry is marked Approved in FACSuite."
      },
      {
        "en": "In LabWise: LIS -> Raw Packets should show lines starting 'MSH|'. Then LIS -> Mapping: map each result name once to your CD4 / CD3 / CD8 parameters.",
        "ar": "راجع إعدادات الاتصال: In LabWise: LIS -> Raw Packets should show lines starting 'MSH|'. Then LIS -> Mapping: map each result name once to your CD4 / CD3 / CD8 parameters."
      }
    ]
  },
  {
    "id": "bd_facs_standalone",
    "vendor": "BD Biosciences",
    "displayName": "BD FACSPresto / FACSCount / Accuri / FACSDiscover - no LIS link yet",
    "models": [
      "FACSPresto (CD4 point-of-care)",
      "FACSCount (discontinued)",
      "Accuri C6 Plus (RUO)",
      "FACSDiscover A8 (RUO)"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "auto",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 9312,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {},
    "notes": "LISTED SO A LAB FINDS ITS MACHINE - THESE CANNOT SEND RESULTS TO LabWise YET. None of BD's connectivity material seen on 2026-11-28 names these four for BD FACSLink or BD FACS Workflow Manager. FACSPresto (CD4, %CD4 and haemoglobin) stores results on board, prints them and exports them to a USB flash drive; FACSCount is discontinued; Accuri C6 Plus and FACSDiscover A8 are research-use-only analyzers with their own software. Until a real export file is read, results from these are typed in Result Entry. What would finish it: two or three result files exported from the lab's own machine (USB exp",
    "setupSteps": [
      {
        "en": "No LIS connection is available for these machines yet. Type their results in LabWise Result Entry.",
        "ar": "افتح إعدادات Host / LIS على جهاز BD FACSPresto / FACSCount / Accuri / FACSDiscover - no LIS link yet واختر البروتوكول AUTO عبر شبكة TCP/IP."
      },
      {
        "en": "To get it connected: export 2-3 results from the machine (FACSPresto: export to a USB flash drive) and send the files to LabWise support. An import is built from them.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 9312 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      }
    ]
  },
  {
    "id": "beckman_au",
    "vendor": "Beckman Coulter",
    "displayName": "Beckman Coulter AU / Access (Biochemistry & Immunoassay)",
    "models": [
      "AU480",
      "AU680",
      "AU5800",
      "Access 2",
      "DxI 600",
      "DxI 800"
    ],
    "department": "endocrinology",
    "category": "Immunoassay / CLIA",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 7001,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLUC": "RBS",
      "BUN": "BUN",
      "UREA": "UREA",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "ALT": "ALT",
      "AST": "AST",
      "GGT": "GGT",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CHOL": "CHOL",
      "TRIG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "CA": "CA_TOT",
      "PHOS": "PHOS",
      "MG": "MG",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "AMY": "AMYLASE",
      "LIP": "LIPASE",
      "CK": "TOTAL_CK",
      "CKMB": "CK_MB",
      "LDH": "LDH",
      "HBA1C": "HBA1C",
      "CRP": "CRP_QUANT",
      "TSH": "TSH",
      "FT3": "FT3",
      "FT4": "FT4",
      "PSA": "PSA_TOT",
      "CEA": "CEA",
      "AFP": "AFP",
      "CA125": "CA_125",
      "CA199": "CA_199",
      "FERR": "FERRITIN",
      "VITD": "VIT_D",
      "VITB12": "VIT_B12"
    },
    "notes": "Reference biochemistry + immunoassay. HL7 v2.4 MLLP. ASTM E1381/E1394 still supported on AU480 if needed.",
    "setupSteps": [
      {
        "en": "On Beckman workstation open System -> Configuration -> Host",
        "ar": "افتح إعدادات Host / LIS على جهاز Beckman Coulter AU / Access (Biochemistry & Immunoassay) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Connection = TCP/IP",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 7001 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Protocol = HL7 v2.4 (MLLP)",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Host IP = LabWise IP, Port = 7001",
        "ar": "راجع إعدادات الاتصال: Host IP = LabWise IP, Port = 7001"
      },
      {
        "en": "Result Transmission = Automatic on Validation",
        "ar": "راجع إعدادات الاتصال: Result Transmission = Automatic on Validation"
      },
      {
        "en": "Apply and restart Remisol / DataManager",
        "ar": "راجع إعدادات الاتصال: Apply and restart Remisol / DataManager"
      }
    ]
  },
  {
    "id": "beckman_dxh",
    "vendor": "Beckman Coulter",
    "displayName": "Beckman Coulter DxH Series (Hematology)",
    "models": [
      "DxH 500",
      "DxH 520",
      "DxH 560 AL",
      "DxH 690T",
      "DxH 900"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 7011,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW": "RDW_CV",
      "RDW-SD": "RDW_SD",
      "MPV": "MPV",
      "PDW": "PDW",
      "NE%": "NEU_PCT",
      "LY%": "LYM_PCT",
      "MO%": "MON_PCT",
      "EO%": "EOS_PCT",
      "BA%": "BAS_PCT",
      "NE#": "NEUT_ABS",
      "LY#": "LYMPH_ABS",
      "MO#": "MONO_ABS",
      "EO#": "EOS_ABS",
      "BA#": "BASO_ABS",
      "NRBC%": "NRBC_PCT",
      "NRBC#": "NRBC_ABS",
      "RET%": "RETIC",
      "RET#": "RETIC_ABS"
    },
    "notes": "Reference hematology. HL7 v2.4 MLLP via the DxH workstation.",
    "setupSteps": [
      {
        "en": "On the DxH workstation open Setup -> Host",
        "ar": "افتح إعدادات Host / LIS على جهاز Beckman Coulter DxH Series (Hematology) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol = HL7 v2.4 (MLLP)",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 7011 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Host IP = LabWise IP, Port = 7011",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto-Send Released Results = ON",
        "ar": "راجع إعدادات الاتصال: Auto-Send Released Results = ON"
      },
      {
        "en": "Save and restart workstation",
        "ar": "راجع إعدادات الاتصال: Save and restart workstation"
      }
    ]
  },
  {
    "id": "biobase_esr",
    "vendor": "Biobase",
    "displayName": "Biobase Auto ESR Analyzer (BK-ESR series)",
    "models": [
      "BK-ESR20pro",
      "BK-ESR40pro"
    ],
    "department": "hematology",
    "category": "ESR",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 5210,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "ESR": "ESR_1ST",
      "ESR1H": "ESR_1ST",
      "ESR-1H": "ESR_1ST",
      "SED": "ESR_1ST",
      "SEDRATE": "ESR_1ST"
    },
    "notes": "Automatic Westergren ESR by infrared detection, 20 or 40 channels, 30 or 60 minute run, result in mm/hour temperature-corrected to 18 C. Authored 2026-08-05 from the Biobase Auto ESR Analyzer brochure (BK-ESR20pro / BK-ESR40pro). READ THIS BEFORE WIRING: the analyzer itself has NO LAN and NO RS-232 - the brochure lists 'Type-C, USB interface' only, and says results reach LIS/HIS 'with USB, Type-C interface and host computer supporting software'. So the machine is NOT what talks to LabWise: it is cabled by USB to a PC running Biobase's own software, and THAT software is configured to forward to",
    "setupSteps": [
      {
        "en": "Connect the analyzer to its host PC with the supplied USB / Type-C cable and install the Biobase host software — the ESR analyzer has no LAN or RS-232 port of its own",
        "ar": "افتح إعدادات Host / LIS على جهاز Biobase Auto ESR Analyzer (BK-ESR series) واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "In the Biobase host software open the LIS / HIS settings — this software, not the analyzer, is what sends to LabWise",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5210 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Enable LIS upload and set auto-send after each run",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Communication mode = UNI-DIRECTIONAL. LabWise receives only and never answers a worklist query, so software left bi-directional waits for a reply that never comes and quietly stops sending.",
        "ar": "راجع إعدادات الاتصال: Communication mode = UNI-DIRECTIONAL. LabWise receives only and never answers a worklist query, so software left bi-directional waits for a reply that never comes and quietly stops sending."
      },
      {
        "en": "Host IP = the LabWise PC's IP, shown in LIS -> 1. Prepare PC. If the Biobase software runs on the LabWise PC itself, use 127.0.0.1. Host Port = 5210.",
        "ar": "راجع إعدادات الاتصال: Host IP = the LabWise PC's IP, shown in LIS -> 1. Prepare PC. If the Biobase software runs on the LabWise PC itself, use 127.0.0.1. Host Port = 5210."
      },
      {
        "en": "Enter the LabWise tube barcode (or the bill number) as the Sample ID in the Biobase worklist — that is what binds the result to the patient",
        "ar": "راجع إعدادات الاتصال: Enter the LabWise tube barcode (or the bill number) as the Sample ID in the Biobase worklist — that is what binds the result to the patient"
      },
      {
        "en": "Run one tube, then open LIS -> Raw Packets: 'H|' means ASTM (correct), 'MSH|' means HL7 (call support)",
        "ar": "راجع إعدادات الاتصال: Run one tube, then open LIS -> Raw Packets: 'H|' means ASTM (correct), 'MSH|' means HL7 (call support)"
      }
    ]
  },
  {
    "id": "biomerieux_vidas_kube",
    "vendor": "bioMérieux",
    "displayName": "bioMérieux VIDAS KUBE (BCI Connect, FTP)",
    "models": [
      "VIDAS KUBE"
    ],
    "department": "endocrinology",
    "category": "Immunoassay / CLIA",
    "protocol": "vidas_xml",
    "recommendedTransport": "folder",
    "transports": [
      "FTP"
    ],
    "defaultTcpPort": 21,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {},
    "notes": "The VIDAS KUBE gives results to an LIS through bioMérieux BCI Connect as XML files (aiMessage) on BCI Connect's own FTP server, in the /upload folder (bioMérieux service documentation 063182-03). LabWise logs in as an FTP client, reads each new file once and never deletes or changes anything there. One-way: results only, no orders are sent to the KUBE. The Sample ID typed or scanned on the KUBE must be the LabWise barcode / Sr No. bioMérieux controls (C1 + lot) and QC runs are skipped. A run the KUBE flagged (calibration expired, control out of range, sample check failed …) is HELD, not filed:",
    "setupSteps": [
      {
        "en": "Ask the bioMérieux engineer to set up BCI Connect for this KUBE with an FTP LIS link in XML format, plain FTP on port 21 (not FTPS / SFTP)",
        "ar": "اضبط الجهاز لحفظ ملفات النتائج داخل المجلد المراقب في LabWise ليتم سحبها تلقائياً."
      },
      {
        "en": "Get from the engineer: the BCI Connect PC's IP address, and the FTP user name and password made for LabWise",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Fill them in below. Results folder stays /upload, File ending .xml. Press Test login — it must say Logged in",
        "ar": "راجع إعدادات الاتصال: Fill them in below. Results folder stays /upload, File ending .xml. Press Test login — it must say Logged in"
      },
      {
        "en": "On the KUBE, give every patient tube the LabWise barcode (or Sr No) as its Sample ID — that is how a result finds its bill",
        "ar": "راجع إعدادات الاتصال: On the KUBE, give every patient tube the LabWise barcode (or Sr No) as its Sample ID — that is how a result finds its bill"
      },
      {
        "en": "After the first patients run, open LIS -> Code Mapping, tick Unmapped only, and map each KUBE code (FER, HCV, HIV5 …) to its LabWise test",
        "ar": "راجع إعدادات الاتصال: After the first patients run, open LIS -> Code Mapping, tick Unmapped only, and map each KUBE code (FER, HCV, HIV5 …) to its LabWise test"
      },
      {
        "en": "A result the KUBE flags (calibration expired, control out of range …) is held, not filed — check it and enter it by hand",
        "ar": "راجع إعدادات الاتصال: A result the KUBE flags (calibration expired, control out of range …) is held, not filed — check it and enter it by hand"
      }
    ]
  },
  {
    "id": "boule",
    "vendor": "Boule Diagnostics",
    "displayName": "Boule Medonic M-Series",
    "models": [
      "Medonic M32",
      "Medonic M51",
      "Swelab Alfa Plus"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "boule_xml",
    "recommendedTransport": "tcp_server",
    "transports": [
      "SERIAL",
      "TCP"
    ],
    "defaultTcpPort": 5085,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDWR": "RDW_CV",
      "RDWA": "RDW_SD",
      "MPV": "MPV",
      "PCT": "PCT_PLATELETCRIT",
      "PDW": "PDW",
      "LPCR": "P_LCR",
      "LR": "LYM_PCT",
      "MR": "MON_PCT",
      "GR": "NEU_PCT",
      "LA": "LYMPH_ABS",
      "MA": "MID_ABS",
      "GA": "GRAN_ABS",
      "RDW": "RDW_CV",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRA%": "NEU_PCT",
      "LYM#": "LYMPH_ABS",
      "MID#": "MID_ABS",
      "GRA#": "GRAN_ABS"
    },
    "notes": "Swedish-design 3-part haematology. Sends Boule XML (<sample>/<smpresults>), one line at a time - LabWise joins the lines; LAN via the optional Ethernet module, or serial.",
    "setupSteps": [
      {
        "en": "On Medonic press Menu -> Setup -> Host",
        "ar": "افتح إعدادات Host / LIS على جهاز Boule Medonic M-Series واختر البروتوكول BOULE_XML عبر شبكة TCP/IP."
      },
      {
        "en": "Output format = XML (the Medonic default)",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5085 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "If LAN module fitted: IP = LabWise IP, Port = 5085. Otherwise use serial cable.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto Output = ON",
        "ar": "راجع إعدادات الاتصال: Auto Output = ON"
      },
      {
        "en": "Save and restart",
        "ar": "راجع إعدادات الاتصال: Save and restart"
      }
    ]
  },
  {
    "id": "concepta_ha2",
    "vendor": "Concepta (BioSystems)",
    "displayName": "Concepta HA2 (USB)",
    "models": [
      "HA2",
      "Abacus 3",
      "Abacus 380"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "text",
    "recommendedTransport": "serial",
    "transports": [
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 115200,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 1500,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "MPV": "MPV",
      "LY%": "LYM_PCT",
      "MO%": "MON_PCT",
      "GR%": "NEU_PCT",
      "LYM": "LYMPH_ABS",
      "MON": "MID_ABS",
      "GRA": "GRAN_ABS",
      "RDWc": "RDW_CV",
      "RDWs": "RDW_SD",
      "PCT": "PCT",
      "PDWc": "PDW_CV",
      "PDWs": "PDW_SD",
      "PLCC": "P_LCC",
      "PLCR": "P_LCR"
    },
    "notes": "Concepta HA2 (BioSystems India; Diatron Abacus family, 22-parameter 3-part CBC, software 'Concepta HA2 4.0') on its USB-B port. Captured 21-10-2026 from serial 696000285; the bytes are in test/fixtures/concepta-ha2-capture-20261021.bin. NOT diatron.json, which is ASTM over LAN at 9600 and is wrong for the HA2. USB-B = FTDI FT232R (VID 0403 PID 6001) virtual COM port, 115200 8N1, NO flow control (with RTS/CTS the ACK writes stall). Frame: SOH MID CMD STX data ETX 2-hex-checksum EOT; MID = rolling A..Z; CMD 'I' = identification, 'N' = full result report. Checksum = sum of MID..ETX inclusive, SOH",
    "setupSteps": [
      {
        "en": "Install the FTDI VCP driver. The HA2's USB-B cable then shows in Device Manager as \"USB Serial Port (COMx)\".",
        "ar": "وصّل كابل السيريال (RS-232 أو محول USB) بجهاز الكمبيوتر واختر منفذ الـ COM الظاهر في فحص LabWise."
      },
      {
        "en": "In LabWise pick that COM port, baud 115200.",
        "ar": "اضبط إعدادات الجهاز على البروتوكول TEXT والسرعة 115200 (8-N-1)."
      },
      {
        "en": "Nothing to set on the HA2.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Press Print/Send on a result. LabWise receives it the moment it is sent.",
        "ar": "راجع إعدادات الاتصال: Press Print/Send on a result. LabWise receives it the moment it is sent."
      },
      {
        "en": "The Sample ID on the HA2 must be the LabWise bill barcode, so the result binds to the right bill.",
        "ar": "راجع إعدادات الاتصال: The Sample ID on the HA2 must be the LabWise bill barcode, so the result binds to the right bill."
      }
    ]
  },
  {
    "id": "diasys_sys240pro",
    "vendor": "DiaSys",
    "displayName": "DiaSys SYS 240 Pro (Biochemistry)",
    "models": [
      "SYS 240 Pro",
      "SYS 240"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5530,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "OBR-2",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [
      "L",
      "H",
      "I"
    ],
    "codeMappings": {
      "GLU": "RBS",
      "UREA": "UREA",
      "BUN": "BUN",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "IBIL": "BILIRUBIN_INDIRECT",
      "ALT": "ALT",
      "AST": "AST",
      "GGT": "GGT",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "GLB": "GLOBULIN",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "VLDL": "VLDL",
      "CK": "TOTAL_CK",
      "CKMB": "CK_MB",
      "LDH": "LDH",
      "CA": "CA_TOT",
      "PHOS": "PHOS",
      "MG": "MG",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "AMY": "AMYLASE",
      "LIP": "LIPASE",
      "FE": "IRON_SERUM",
      "TIBC": "TIBC",
      "FERR": "FERRITIN",
      "HBA1C": "HBA1C",
      "CRP": "CRP_QUANT",
      "RF": "RF_QUANT",
      "ASO": "ASOT"
    },
    "notes": "DiaSys Diagnostics India sells this under its own name; the published brochure specification is 240 photometric tests/h (400 with ISE), 50 sample + 50 reagent positions, 80 reusable cuvettes and the twelve wavelengths 340-800 nm, which is the Mindray BS-240Pro's, so this row reads it exactly as LabWise `mindray_bs` profile does (HL7 v2.3.1 over MLLP; tube barcode read from OBR-2, as measured on the BS-240E that shares the BS-240Pro's LIS manual). ⚠ NOT YET SEEN ON A BENCH: neither DiaSys's brochure nor its website names the LIS protocol, so HL7 is inferred from the OEM, not read off this machi",
    "setupSteps": [
      {
        "en": "On the analyzer, open Utility -> System Setup -> Communication (DiaSys SYS runs Mindray's BS software; the menu names are Mindray's).",
        "ar": "افتح إعدادات Host / LIS على جهاز DiaSys SYS 240 Pro (Biochemistry) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Host Type = LIS, Protocol = HL7 v2.3.1. Do NOT pick ASTM — this profile reads HL7.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5530 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "For LAN: Server IP = the IP shown by LabWise, Server Port = 5530. For serial: COM port of the LabWise PC, Baud 9600.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في حقل OBR-2 للربط التلقائي بالمريض."
      },
      {
        "en": "Auto-Send Results = Enable, then Save and restart the analyzer software.",
        "ar": "راجع إعدادات الاتصال: Auto-Send Results = Enable, then Save and restart the analyzer software."
      },
      {
        "en": "FIRST INSTALL: run one barcoded sample, open LIS -> Raw Packets and check the first line starts with 'MSH|' and the tube barcode appears in the OBR line. If the line starts with 'H|' the machine is on ASTM — tell support before going further.",
        "ar": "راجع إعدادات الاتصال: FIRST INSTALL: run one barcoded sample, open LIS -> Raw Packets and check the first line starts with 'MSH|' and the tube barcode appears in the OBR line. If the line starts with 'H|' the machine is on ASTM — tell support before going further."
      }
    ]
  },
  {
    "id": "diasys_sys480",
    "vendor": "DiaSys",
    "displayName": "DiaSys SYS 480 (Biochemistry)",
    "models": [
      "SYS 480"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5531,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "OBR-2",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [
      "L",
      "H",
      "I"
    ],
    "codeMappings": {
      "GLU": "RBS",
      "UREA": "UREA",
      "BUN": "BUN",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "IBIL": "BILIRUBIN_INDIRECT",
      "ALT": "ALT",
      "AST": "AST",
      "GGT": "GGT",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "GLB": "GLOBULIN",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "VLDL": "VLDL",
      "CK": "TOTAL_CK",
      "CKMB": "CK_MB",
      "LDH": "LDH",
      "CA": "CA_TOT",
      "PHOS": "PHOS",
      "MG": "MG",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "AMY": "AMYLASE",
      "LIP": "LIPASE",
      "FE": "IRON_SERUM",
      "TIBC": "TIBC",
      "FERR": "FERRITIN",
      "HBA1C": "HBA1C",
      "CRP": "CRP_QUANT",
      "RF": "RF_QUANT",
      "ASO": "ASOT"
    },
    "notes": "DiaSys Diagnostics India sells this under its own name; the published brochure specification is a constant 420 photometric tests/h, up to 626 with ISE, and the same barcode formats and wavelength set as the BS line, which is the Mindray BS-430's, so this row reads it exactly as LabWise `mindray_bs` profile does (HL7 v2.3.1 over MLLP; tube barcode read from OBR-2, as on the BS line). ⚠ NOT YET SEEN ON A BENCH: neither DiaSys's brochure nor its website names the LIS protocol, so HL7 is inferred from the OEM, not read off this machine. The first sample's LIS -> Raw Packets settles it — 'MSH|' con",
    "setupSteps": [
      {
        "en": "On the analyzer, open Utility -> System Setup -> Communication (DiaSys SYS runs Mindray's BS software; the menu names are Mindray's).",
        "ar": "افتح إعدادات Host / LIS على جهاز DiaSys SYS 480 (Biochemistry) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Host Type = LIS, Protocol = HL7 v2.3.1. Do NOT pick ASTM — this profile reads HL7.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5531 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "For LAN: Server IP = the IP shown by LabWise, Server Port = 5531. For serial: COM port of the LabWise PC, Baud 9600.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في حقل OBR-2 للربط التلقائي بالمريض."
      },
      {
        "en": "Auto-Send Results = Enable, then Save and restart the analyzer software.",
        "ar": "راجع إعدادات الاتصال: Auto-Send Results = Enable, then Save and restart the analyzer software."
      },
      {
        "en": "FIRST INSTALL: run one barcoded sample, open LIS -> Raw Packets and check the first line starts with 'MSH|' and the tube barcode appears in the OBR line. If the line starts with 'H|' the machine is on ASTM — tell support before going further.",
        "ar": "راجع إعدادات الاتصال: FIRST INSTALL: run one barcoded sample, open LIS -> Raw Packets and check the first line starts with 'MSH|' and the tube barcode appears in the OBR line. If the line starts with 'H|' the machine is on ASTM — tell support before going further."
      }
    ]
  },
  {
    "id": "diasys_sys_aurora",
    "vendor": "DiaSys",
    "displayName": "DiaSys SYS Aurora (CLIA Immunoassay)",
    "models": [
      "SYS Aurora"
    ],
    "department": "endocrinology",
    "category": "Immunoassay / CLIA",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 5532,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [
      "L",
      "H",
      "I"
    ],
    "codeMappings": {
      "TSH": "TSH",
      "FT3": "FT3",
      "FT4": "FT4",
      "T3": "TT3",
      "T4": "TT4",
      "HBSAG": "HBSAG",
      "HIV": "HIV_AB",
      "CA125": "CA_125",
      "FERRITIN": "FERRITIN",
      "VITD": "VIT_D",
      "B12": "VIT_B12",
      "PROLACTIN": "PRL",
      "LH": "LH",
      "FSH": "FSH",
      "PROG": "PROG",
      "TESTO": "TESTO",
      "BETA-HCG": "BETA_HCG",
      "TROP-I": "TROP_I",
      "CKMB-MASS": "CK_MB",
      "D-DIMER": "D_DIMER",
      "PCT": "PROCALCITONIN"
    },
    "notes": "DiaSys Diagnostics India sells this under its own name; the published brochure specification is up to 180 tests/h, 50 sample positions, a 15-position reagent disk, ALP/AMPPD chemistry and 860 x 740 x 560 mm, which is the Mindray CL-900i's, so this row reads it exactly as LabWise `mindray_cl` profile does (HL7 v2.3.1 over MLLP). ⚠ NOT YET SEEN ON A BENCH: neither DiaSys's brochure nor its website names the LIS protocol, so HL7 is inferred from the OEM, not read off this machine. The first sample's LIS -> Raw Packets settles it — 'MSH|' confirms this row; 'H|' means the unit was set to ASTM and ",
    "setupSteps": [
      {
        "en": "On the analyzer, open System -> Setup -> Communication (DiaSys SYS Aurora runs Mindray's CL software).",
        "ar": "افتح إعدادات Host / LIS على جهاز DiaSys SYS Aurora (CLIA Immunoassay) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Host = LIS, Protocol = HL7.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5532 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Server IP = the IP shown by LabWise, Server Port = 5532. This is a LAN connection.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto Transmit = ON, then Save and restart.",
        "ar": "راجع إعدادات الاتصال: Auto Transmit = ON, then Save and restart."
      },
      {
        "en": "FIRST INSTALL: run one barcoded sample, open LIS -> Raw Packets and check the first line starts with 'MSH|'. Map any code that arrives unmapped with the auto-mapping wizard.",
        "ar": "راجع إعدادات الاتصال: FIRST INSTALL: run one barcoded sample, open LIS -> Raw Packets and check the first line starts with 'MSH|'. Map any code that arrives unmapped with the auto-mapping wizard."
      }
    ]
  },
  {
    "id": "diatron",
    "vendor": "Diatron",
    "displayName": "Diatron Abacus / Pictus",
    "models": [
      "Abacus 3",
      "Abacus 5",
      "Abacus 380",
      "Pictus 400",
      "Pictus 500",
      "Pictus 700"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5095,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW": "RDW_CV",
      "MPV": "MPV",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRA%": "NEU_PCT",
      "GLU": "RBS",
      "UREA": "UREA",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "ALT": "ALT",
      "AST": "AST",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL"
    },
    "notes": "Hungarian hematology + biochem. Common OEM for Indian rebadgers (e.g. AGD). ASTM E1394.",
    "setupSteps": [
      {
        "en": "On Abacus / Pictus open Service -> Communication",
        "ar": "افتح إعدادات Host / LIS على جهاز Diatron Abacus / Pictus واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Mode = ASTM",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5095 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Connection = LAN, IP = LabWise IP, Port = 5095",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto-Send = ON",
        "ar": "راجع إعدادات الاتصال: Auto-Send = ON"
      },
      {
        "en": "Save and restart",
        "ar": "راجع إعدادات الاتصال: Save and restart"
      }
    ]
  },
  {
    "id": "dirui",
    "vendor": "Dirui Industrial (China)",
    "displayName": "Dirui CS/BC Biochemistry and CBC Analyser",
    "models": [
      "CS-600B",
      "CS-400",
      "CS-T240",
      "H-500",
      "BC-60",
      "BC-30"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "SERIAL",
      "TCP"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "BUN": "BUN",
      "CRE": "CREAT",
      "UA": "URIC",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "ALT": "ALT",
      "AST": "AST",
      "ALP": "ALP",
      "GGT": "GGT",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CA": "CA_TOT",
      "MG": "MG",
      "PHOS": "PHOS",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "CO2": "ABG_TCO2",
      "AMYL": "AMYLASE",
      "LIP": "LIPASE",
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "NEU": "NEU",
      "LYM": "LYM",
      "MON": "MON",
      "EOS": "EOS",
      "BAS": "BAS",
      "NEU%": "NEU_PCT",
      "LYM%": "LYM_PCT",
      "MON%": "MON_PCT",
      "EOS%": "EOS_PCT",
      "BAS%": "BAS_PCT"
    },
    "notes": "Chinese OEM brand widely rebadged as Genrui and Rayto in the Indian market. CS-series is fully-automated biochemistry; BC-series is haematology CBC. ASTM E1394 serial protocol on all models; newer TCP/IP models supported on CS-600B and H-500. Common in budget and mid-tier Indian diagnostic labs.",
    "setupSteps": [
      {
        "en": "On the analyzer, open Setup > LIS.",
        "ar": "افتح إعدادات Host / LIS على جهاز Dirui CS/BC Biochemistry and CBC Analyser واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "For serial: set Mode to ASTM, Baud to 9600, and connect RS-232 cable to LabWise PC.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "For TCP (CS-600B / H-500): set Mode to TCP, enter LabWise PC IP and Port 5100.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Save settings and restart the LIS communication service.",
        "ar": "راجع إعدادات الاتصال: Save settings and restart the LIS communication service."
      },
      {
        "en": "Run a test sample and confirm the result appears in LabWise under the correct patient.",
        "ar": "راجع إعدادات الاتصال: Run a test sample and confirm the result appears in LabWise under the correct patient."
      }
    ]
  },
  {
    "id": "edgelab_edgelyte_plus",
    "vendor": "Edgelab",
    "displayName": "EdgeLyte Plus Electrolyte Analyser",
    "models": [
      "EdgeLyte Plus"
    ],
    "department": "biochemistry",
    "category": "Electrolytes / ISE",
    "protocol": "text",
    "recommendedTransport": "serial",
    "transports": [
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 800,
    "suppressedCodes": [],
    "codeMappings": {
      "K": "K",
      "NA": "NA",
      "CL": "CL"
    },
    "notes": "ISE electrolyte analyser. THIS UNIT TRANSMITS THREE ANALYTES ONLY - K, Na, Cl - in that wire order, as one fixed-width ASCII line per sample with NO terminator (no ETX/CR/LF). Sample types: Serum, Whole Blood, Urine. Inbuilt thermal printer; the serial output mirrors the printed slip. It has NO LIS/HL7 menu - do not look for one. Verified on a customer machine 2026-08-15; raw capture and the matching slip are pinned in test/edgelyte_parser_test.dart.",
    "setupSteps": [
      {
        "en": "Nothing to set on the analyzer - it has no LIS or protocol menu. It sends every printed result to the serial port automatically.",
        "ar": "وصّل كابل السيريال (RS-232 أو محول USB) بجهاز الكمبيوتر واختر منفذ الـ COM الظاهر في فحص LabWise."
      },
      {
        "en": "Connect the RS-232 cable (pins 2-2, 3-3, 5-5 straight, as the manufacturer specifies) from the analyzer to the PC's COM port or a USB-to-serial adapter. Screw BOTH ends down - a loose DB9 gives clean data at first and garbage later.",
        "ar": "اضبط إعدادات الجهاز على البروتوكول TEXT والسرعة 9600 (8-N-1)."
      },
      {
        "en": "In LabWise pick the COM port the cable is actually on. A dual-port card shows two - if unsure, run tools/lis-serial-check.bat and type ALL; it listens on every port and reports which one carries clean data.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Baud 9600, Data 8, Stop 1, Parity None. Run one sample and confirm K, Na and Cl land in Result Entry against the sample number the analyzer printed.",
        "ar": "راجع إعدادات الاتصال: Baud 9600, Data 8, Stop 1, Parity None. Run one sample and confirm K, Na and Cl land in Result Entry against the sample number the analyzer printed."
      }
    ]
  },
  {
    "id": "edgelab_electrolyte",
    "vendor": "Edgelab",
    "displayName": "Edgelab ISE Electrolyte Analyser",
    "models": [
      "EL-900",
      "EL-1200",
      "EL-1500",
      "SPOTCHEM EL SE-1520"
    ],
    "department": "biochemistry",
    "category": "Electrolytes / ISE",
    "protocol": "astm",
    "recommendedTransport": "serial",
    "transports": [
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "TCO2": "ABG_TCO2",
      "CA": "CA_TOT",
      "MG": "MG"
    },
    "notes": "ISE-based electrolyte analyser popular in Indian clinical labs. RS-232 serial ASTM E1394 output. Setup performed via the front-panel menu. SPOTCHEM EL SE-1520 is a dry-chemistry variant with the same serial interface. Measures Na, K, Cl, total CO2, Ca, and Mg.",
    "setupSteps": [
      {
        "en": "On the analyzer front panel, press Menu > Output.",
        "ar": "وصّل كابل السيريال (RS-232 أو محول USB) بجهاز الكمبيوتر واختر منفذ الـ COM الظاهر في فحص LabWise."
      },
      {
        "en": "Set LIS to ON and Protocol to ASTM.",
        "ar": "اضبط إعدادات الجهاز على البروتوكول ASTM والسرعة 9600 (8-N-1)."
      },
      {
        "en": "Set Baud Rate to 9600, Data Bits: 8, Stop Bits: 1, Parity: None.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Connect RS-232 cable from the analyzer to the LabWise PC serial or USB-serial port.",
        "ar": "راجع إعدادات الاتصال: Connect RS-232 cable from the analyzer to the LabWise PC serial or USB-serial port."
      },
      {
        "en": "In LabWise, configure the COM port and run a sample to confirm electrolyte results appear.",
        "ar": "راجع إعدادات الاتصال: In LabWise, configure the COM port and run a sample to confirm electrolyte results appear."
      }
    ]
  },
  {
    "id": "erba",
    "vendor": "Erba Mannheim (Transasia)",
    "displayName": "Erba ChemPro / ChemFive / H360 / XL Series",
    "models": [
      "ChemPro",
      "ChemFive",
      "EM-200",
      "EM-360",
      "H-360",
      "XL-200",
      "XL-640",
      "XL-1000"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5050,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "UREA": "UREA",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "SGPT": "ALT",
      "SGOT": "AST",
      "ALT": "ALT",
      "AST": "AST",
      "GGT": "GGT",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "CA": "CA_TOT",
      "PHOS": "PHOS",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "AMY": "AMYLASE",
      "LIP": "LIPASE",
      "CK": "TOTAL_CK",
      "LDH": "LDH",
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "PLT": "PLT",
      "SGPTD": "ALT",
      "SGOTD": "AST",
      "ALPU": "ALP",
      "BIT": "T_BIL",
      "BIDD": "D_BIL",
      "CRENZ": "CREAT",
      "UA": "URIC",
      "TRIG": "TRIG",
      "ALBD": "ALB",
      "PRO": "T_PROT",
      "HDLCD": "HDL"
    },
    "notes": "Dominant Indian brand (Transasia). ASTM E1394; newer XL series supports HL7 too. Bi-directional capable. XL / EM series over LAN (MultiXL software) opens each send with ENQ and waits for ACK before the first frame (captured 07-12-2026, EM 200); framing astm_e1381_on_enq answers that handshake on ENQ-first connections only, so an analyzer that pushes plain ASTM (H-360, older models) is read exactly as before.",
    "setupSteps": [
      {
        "en": "On Erba analyzer open Service -> Host Setup",
        "ar": "افتح إعدادات Host / LIS على جهاز Erba ChemPro / ChemFive / H360 / XL Series واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol = ASTM (or HL7 for newer XL models)",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5050 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Connection = LAN",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Host IP = LabWise IP, Port = 5050",
        "ar": "راجع إعدادات الاتصال: Host IP = LabWise IP, Port = 5050"
      },
      {
        "en": "Auto-Send Result = ON",
        "ar": "راجع إعدادات الاتصال: Auto-Send Result = ON"
      },
      {
        "en": "Save and restart",
        "ar": "راجع إعدادات الاتصال: Save and restart"
      }
    ]
  },
  {
    "id": "erba_cbc5",
    "vendor": "Erba Mannheim (Transasia)",
    "displayName": "Erba ECO / XS 5-Part CBC Haematology Analyser",
    "models": [
      "Erba ECO 5",
      "Erba XS-1000i",
      "Erba H-360",
      "Erba XN Series OEM"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "MLLP"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "PID-3",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [
      "02001",
      "02002",
      "02003",
      "03001",
      "09001",
      "30525-0"
    ],
    "codeMappings": {
      "11003": "PLATELETCRIT",
      "11090": "PDW-CV",
      "11092": "MENTZER INDEX",
      "11093": "RDW INDEX (RDWI)",
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "NEU": "NEU",
      "LYM": "LYM",
      "MON": "MON",
      "EOS": "EOS",
      "BAS": "BAS",
      "NEU%": "NEU_PCT",
      "LYM%": "LYM_PCT",
      "MON%": "MON_PCT",
      "EOS%": "EOS_PCT",
      "BAS%": "BAS_PCT"
    },
    "notes": "Erba Mannheim 5-part differential haematology analyser range marketed by Transasia in India. HL7 v2.3.1 MLLP over TCP/IP LAN. Full CBC with 5-part differential. XS-1000i and H-360 are high-throughput models. XN Series OEM refers to Sysmex-OEM variants rebadged under Erba for specific markets.",
    "setupSteps": [
      {
        "en": "On the analyzer workstation, open System Setup > LIS.",
        "ar": "افتح إعدادات Host / LIS على جهاز Erba ECO / XS 5-Part CBC Haematology Analyser واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Set Enable LIS to YES and Protocol to HL7.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Enter the LabWise PC IP address in Host IP field and set Port to 5100.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في حقل PID-3 للربط التلقائي بالمريض."
      },
      {
        "en": "Enable Bidirectional mode for worklist download and result upload.",
        "ar": "راجع إعدادات الاتصال: Enable Bidirectional mode for worklist download and result upload."
      },
      {
        "en": "Save and restart the LIS module. Confirm CBC results appear in LabWise after a test run.",
        "ar": "راجع إعدادات الاتصال: Save and restart the LIS module. Confirm CBC results appear in LabWise after a test run."
      }
    ]
  },
  {
    "id": "erba_electrolyte",
    "vendor": "Erba Mannheim (Transasia)",
    "displayName": "Erba Lyte ISE Electrolyte Analyser",
    "models": [
      "ERBA Lyte 3",
      "ERBA Lyte 4",
      "ERBA Lyte 5",
      "ERBA Lyte 14"
    ],
    "department": "biochemistry",
    "category": "Electrolytes / ISE",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "SERIAL",
      "TCP"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "Na": "NA",
      "K": "K",
      "Cl": "CL",
      "CO2": "ABG_TCO2",
      "Ca": "CA_TOT",
      "Mg": "MG"
    },
    "notes": "Transasia/Erba Mannheim electrolyte analyser line distributed widely across India. Older ERBA Lyte 3 and Lyte 4 models use RS-232 ASTM E1394 serial. Newer ERBA Lyte 5 and Lyte 14 models support both ASTM serial and HL7 over TCP/IP LAN. Common in Indian labs of all tiers.",
    "setupSteps": [
      {
        "en": "On the analyzer, press Menu > LIS.",
        "ar": "افتح إعدادات Host / LIS على جهاز Erba Lyte ISE Electrolyte Analyser واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "For serial connection: set Protocol to ASTM and Baud to 9600, then connect RS-232 cable.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "For LAN connection (Lyte 5 / Lyte 14): set Protocol to HL7, enter LabWise PC IP and Port 5100.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Save the LIS settings and restart the communication module.",
        "ar": "راجع إعدادات الاتصال: Save the LIS settings and restart the communication module."
      },
      {
        "en": "In LabWise, configure the matching connection type and verify results with a test sample.",
        "ar": "راجع إعدادات الاتصال: In LabWise, configure the matching connection type and verify results with a test sample."
      }
    ]
  },
  {
    "id": "erba_elisa",
    "vendor": "Erba Mannheim (Transasia)",
    "displayName": "Erba ELISA / Microplate Reader",
    "models": [
      "Erba Manna XL640",
      "Erba Evolis Twin Plus",
      "STAR FAX 303 Plus",
      "Awareness Stat Fax"
    ],
    "department": "endocrinology",
    "category": "Immunoassay / CLIA",
    "protocol": "astm",
    "recommendedTransport": "serial",
    "transports": [
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "HBsAg": "HBSAG",
      "Anti_HCV": "HCV_AB",
      "HIV_Ag": "HIV_AG",
      "Anti_HIV": "HIV_AB",
      "VDRL": "VDRL",
      "Widal": "WIDAL",
      "HBsAb": "HBSAB"
    },
    "notes": "Erba Mannheim ELISA microplate reader and washer line distributed in India by Transasia. RS-232 ASTM E1394 serial output for result transfer. Used for serology panels including hepatitis markers, HIV, VDRL, and Widal in Indian diagnostic labs. Awareness Stat Fax is an OEM variant.",
    "setupSteps": [
      {
        "en": "On the analyzer, navigate to Setup > Printer/LIS.",
        "ar": "وصّل كابل السيريال (RS-232 أو محول USB) بجهاز الكمبيوتر واختر منفذ الـ COM الظاهر في فحص LabWise."
      },
      {
        "en": "Set Output to ASTM.",
        "ar": "اضبط إعدادات الجهاز على البروتوكول ASTM والسرعة 9600 (8-N-1)."
      },
      {
        "en": "Set COM Port to COM1 (or the port connected to LabWise PC) and Baud Rate to 9600.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Connect the RS-232 cable from the reader to the LabWise PC serial port.",
        "ar": "راجع إعدادات الاتصال: Connect the RS-232 cable from the reader to the LabWise PC serial port."
      },
      {
        "en": "In LabWise, select the COM port for this analyser and run a serology plate to verify result import.",
        "ar": "راجع إعدادات الاتصال: In LabWise, select the COM port for this analyser and run a serology plate to verify result import."
      }
    ]
  },
  {
    "id": "erma_electrolyte",
    "vendor": "ERMA Inc (Japan)",
    "displayName": "ERMA PCE-210 ISE Electrolyte Analyser",
    "models": [
      "PCE-210",
      "PCE-210N",
      "PCE-210 Plus"
    ],
    "department": "biochemistry",
    "category": "Electrolytes / ISE",
    "protocol": "astm",
    "recommendedTransport": "serial",
    "transports": [
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "NA": "NA",
      "K": "K",
      "CL": "CL"
    },
    "notes": "Compact benchtop ISE electrolyte analyser from ERMA Inc, Japan. Measures Na, K, and Cl. RS-232 ASTM E1394 output via 9-pin serial port. Widely used for basic electrolytes in clinics and smaller diagnostic labs. PCE-210 Plus adds extended calibration options.",
    "setupSteps": [
      {
        "en": "On the analyzer, navigate to Setup > Interface.",
        "ar": "وصّل كابل السيريال (RS-232 أو محول USB) بجهاز الكمبيوتر واختر منفذ الـ COM الظاهر في فحص LabWise."
      },
      {
        "en": "Set RS232 to ON.",
        "ar": "اضبط إعدادات الجهاز على البروتوكول ASTM والسرعة 9600 (8-N-1)."
      },
      {
        "en": "Set Baud Rate to 9600, Data: 8, Stop: 1, Parity: None (8N1).",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Connect the RS-232 cable from the analyzer to the LabWise PC serial port.",
        "ar": "راجع إعدادات الاتصال: Connect the RS-232 cable from the analyzer to the LabWise PC serial port."
      },
      {
        "en": "In LabWise, select the correct COM port for this analyser and verify results with a test run.",
        "ar": "راجع إعدادات الاتصال: In LabWise, select the correct COM port for this analyser and verify results with a test run."
      }
    ]
  },
  {
    "id": "generic_biochem",
    "vendor": "Generic / Unbranded",
    "displayName": "Generic Fully-Auto Biochemistry Analyzer",
    "models": [
      "Generic fully-auto biochem (any unbranded Chinese unit)"
    ],
    "department": "biochemistry",
    "category": "Generic Fallback",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5011,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "UREA": "UREA",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "ALT": "ALT",
      "AST": "AST",
      "GGT": "GGT",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "CA": "CA_TOT",
      "PHOS": "PHOS",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "AMY": "AMYLASE",
      "LIP": "LIPASE",
      "CK": "TOTAL_CK",
      "LDH": "LDH",
      "HBA1C": "HBA1C",
      "CRP": "CRP_QUANT"
    },
    "notes": "Catch-all for off-brand fully-auto biochemistry. Auto-mapping wizard learns the analyzer's test codes on first sample.",
    "setupSteps": [
      {
        "en": "Open the analyzer's communication / host settings menu",
        "ar": "افتح إعدادات Host / LIS على جهاز Generic Fully-Auto Biochemistry Analyzer واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Pick ASTM (default) or HL7 if available",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5011 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Network = LAN, IP = LabWise IP, Port = 5011",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto-Send Result = ON",
        "ar": "راجع إعدادات الاتصال: Auto-Send Result = ON"
      },
      {
        "en": "Save and restart",
        "ar": "راجع إعدادات الاتصال: Save and restart"
      }
    ]
  },
  {
    "id": "generic_cbc",
    "vendor": "Generic / Unbranded",
    "displayName": "Generic 3-part CBC Analyzer",
    "models": [
      "Generic 3-part CBC (any unbranded Chinese unit)"
    ],
    "department": "hematology",
    "category": "Generic Fallback",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "SERIAL",
      "TCP"
    ],
    "defaultTcpPort": 5001,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW": "RDW_CV",
      "MPV": "MPV",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRA%": "NEU_PCT"
    },
    "notes": "Catch-all profile for off-brand 3-part hematology. Auto-mapping wizard handles test code discovery on first sample.",
    "setupSteps": [
      {
        "en": "Locate the analyzer's host/output settings",
        "ar": "افتح إعدادات Host / LIS على جهاز Generic 3-part CBC Analyzer واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Pick ASTM or HL7 (whichever the analyzer supports)",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5001 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Network = LAN, IP = LabWise IP, Port = 5001 (or serial cable if LAN absent)",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto-Send = ON, Save and restart",
        "ar": "راجع إعدادات الاتصال: Auto-Send = ON, Save and restart"
      }
    ]
  },
  {
    "id": "generic_cbc_hl7",
    "vendor": "Generic / unbranded",
    "displayName": "Generic CBC over HL7 (any make)",
    "models": [
      "Generic 3-part or 5-part CBC speaking HL7 v2.3.1"
    ],
    "department": "hematology",
    "category": "Generic Fallback",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5105,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW-CV": "RDW_CV",
      "MPV": "MPV",
      "PDW": "PDW",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRA%": "NEU_PCT",
      "LYM#": "LYMPH_ABS",
      "MID#": "MID_ABS",
      "GRA#": "GRAN_ABS",
      "NEUT%": "NEU_PCT",
      "MONO%": "MON_PCT",
      "EO%": "EOS_PCT",
      "BASO%": "BAS_PCT",
      "NEUT#": "NEUT_ABS",
      "MONO#": "MONO_ABS",
      "EO#": "EOS_ABS",
      "BASO#": "BASO_ABS"
    },
    "notes": "THE HL7 TWIN OF `generic_cbc`, ADDED 2026-09-10, AND IT CLOSES A MEASURED HOLE. Both catch-all profiles in LabWise — `generic_cbc` and `generic_biochem` — are ASTM, while 27 of the shipped profiles speak HL7. So a lab whose analyser talks HL7 and is not one of the named makes had NOWHERE to park it: it could not be connected at all, and therefore could not even be CAPTURED to find out what it sends. That is the state the Rayto Hemaray work ran into. Use this to get an unknown HL7 machine talking, run one sample, read LIS -> Raw Packets, and then either map with the auto-mapping wizard or open ",
    "setupSteps": [
      {
        "en": "On the analyser go to its LIS / Communication / Host menu.",
        "ar": "افتح إعدادات Host / LIS على جهاز Generic CBC over HL7 (any make) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol = HL7. If the analyser offers only ASTM, use the `Generic 3-part CBC` profile instead — this one reads HL7.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5105 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Host IP = the IP shown by LabWise, Host Port = 5105.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto-Send = ON, then save and restart.",
        "ar": "راجع إعدادات الاتصال: Auto-Send = ON, then save and restart."
      },
      {
        "en": "Run one sample and open LIS -> Raw Packets. If MSH| appears, the machine is HL7 and this profile is right; map its codes with the auto-mapping wizard.",
        "ar": "راجع إعدادات الاتصال: Run one sample and open LIS -> Raw Packets. If MSH| appears, the machine is HL7 and this profile is right; map its codes with the auto-mapping wizard."
      },
      {
        "en": "If nothing arrives at all, the machine is probably ASTM — switch to `Generic 3-part CBC` (port 5001) before changing anything else.",
        "ar": "راجع إعدادات الاتصال: If nothing arrives at all, the machine is probably ASTM — switch to `Generic 3-part CBC` (port 5001) before changing anything else."
      }
    ]
  },
  {
    "id": "genrui",
    "vendor": "Genrui Biotech",
    "displayName": "Genrui KT/HA/BC Biochemistry and CBC (Dirui OEM)",
    "models": [
      "KT-60",
      "HA-2100",
      "BC-5000",
      "CA-600"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "SERIAL",
      "TCP"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "BUN": "BUN",
      "CRE": "CREAT",
      "UA": "URIC",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "ALT": "ALT",
      "AST": "AST",
      "ALP": "ALP",
      "GGT": "GGT",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CA": "CA_TOT",
      "MG": "MG",
      "PHOS": "PHOS",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "CO2": "ABG_TCO2",
      "AMYL": "AMYLASE",
      "LIP": "LIPASE",
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "NEU": "NEU",
      "LYM": "LYM",
      "MON": "MON",
      "EOS": "EOS",
      "BAS": "BAS",
      "NEU%": "NEU_PCT",
      "LYM%": "LYM_PCT",
      "MON%": "MON_PCT",
      "EOS%": "EOS_PCT",
      "BAS%": "BAS_PCT"
    },
    "notes": "Dirui OEM rebrand sold under the Genrui Biotech label. Identical ASTM E1394 protocol to Dirui CS/BC series. KT-60 and CA-600 are biochemistry models; HA-2100 and BC-5000 are haematology. Common in India under the Genrui name, particularly in budget and government labs.",
    "setupSteps": [
      {
        "en": "On the analyzer, open LIS Config.",
        "ar": "افتح إعدادات Host / LIS على جهاز Genrui KT/HA/BC Biochemistry and CBC (Dirui OEM) واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Set Protocol to ASTM and Baud Rate to 9600.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Enter LabWise PC IP in Host field and Port 5100 for TCP models, or connect RS-232 cable for serial models.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Save settings and restart the communication module.",
        "ar": "راجع إعدادات الاتصال: Save settings and restart the communication module."
      },
      {
        "en": "Run a test sample and verify the result appears correctly in LabWise.",
        "ar": "راجع إعدادات الاتصال: Run a test sample and verify the result appears correctly in LabWise."
      }
    ]
  },
  {
    "id": "goldsite_gsh60",
    "vendor": "Goldsite",
    "displayName": "Goldsite GSH-60 (HbA1c Analyser)",
    "models": [
      "GSH-60"
    ],
    "department": "biochemistry",
    "category": "HbA1c / HPLC",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 5001,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "OBR-2",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [
      "QCVALUE_A2",
      "QCUP_A2",
      "QCTARGET_A2",
      "QCDOWN_A2",
      "QCVALUE_SA1C",
      "QCUP_SA1C",
      "QCTARGET_SA1C",
      "QCDOWN_SA1C",
      "QCVALUE_F",
      "QCUP_F",
      "QCTARGET_F",
      "QCDOWN_F"
    ],
    "codeMappings": {
      "0": "FP",
      "1": "A1A",
      "2": "A1B",
      "3": "HB_F",
      "4": "LA1C+",
      "5": "HBA1C",
      "6": "HB_A1",
      "7": "TOTAL AREA",
      "8": "HB_A1",
      "9": "EAG (MG/DL)",
      "10": "EAG (MMOL/L)",
      "11": "TUBE POSITION",
      "13": "HB_C",
      "16": "HB_S",
      "71": "HBA1C",
      "A2": "HB_A2",
      "HbA2": "HB_A2",
      "F": "HB_F",
      "HbF": "HB_F",
      "A0": "HB_A1",
      "V01": "VARIANT WINDOW 1",
      "V02": "VARIANT WINDOW 2",
      "HbS": "HB_S",
      "HbC": "HB_C",
      "HbD": "HBD",
      "HbE": "HBE",
      "HbJ": "HBJ",
      "A2.": "HB_A2",
      "HbA1C": "HBA1C"
    },
    "notes": "HbA1c analyser. Authored from the vendor's own 'LIS INTERFACE INSTRUCTION MANUAL' (Goldsite Diagnostics Inc., V1), not from a machine on a bench. Peak table (2026-09-22, CNHU-HKM slip D2608220004): the machine resolves FIFTEEN peaks and names four - F, A2, V01, V02. The other eleven (P00 P01 P02 P04 P05 P06 P07 P09 P10 P12 P13) are IMPURITIES by the vendor s own account and are deliberately NOT mapped: nothing on this side should hold them. The A2. key is kept because the slip prints the A2 line with a trailing stop. HL7 v2.3.1 over MLLP (SB=0x0B, EB=0x1C, CR=0x0D), ASCII, instrument connects ",
    "setupSteps": [
      {
        "en": "Give the analyser an IP on the SAME network and mask as the LabWise PC. Two different subnets will never connect, however correct the LIS settings look.",
        "ar": "افتح إعدادات Host / LIS على جهاز Goldsite GSH-60 (HbA1c Analyser) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "On the LabWise PC run: ping <analyser IP>. No reply means cabling or subnet, not LIS settings — fix that before going further.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5001 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Analyser: LIS / communication settings -> Protocol: HL7. Character set: ASCII. Connection: TCP/IP, the analyser acting as CLIENT (it dials the LIS, LabWise listens).",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في حقل OBR-2 للربط التلقائي بالمريض."
      },
      {
        "en": "Server address: the LabWise PC's IP (shown as 'Server IP (this PC)' in this wizard) — NOT 127.0.0.1 and NOT the analyser's own IP. Port: the TCP port set here.",
        "ar": "راجع إعدادات الاتصال: Server address: the LabWise PC's IP (shown as 'Server IP (this PC)' in this wizard) — NOT 127.0.0.1 and NOT the analyser's own IP. Port: the TCP port set here."
      },
      {
        "en": "Turn ON real-time transmission so results upload as each sample finishes. Batch transmission is for re-sending older runs and the manual says it cannot be used while testing.",
        "ar": "راجع إعدادات الاتصال: Turn ON real-time transmission so results upload as each sample finishes. Batch transmission is for re-sending older runs and the manual says it cannot be used while testing."
      },
      {
        "en": "Barcode the sample with the LabWise bill barcode. The analyser sends it as the sample number in OBR-2, and that is what binds a result to the right bill.",
        "ar": "راجع إعدادات الاتصال: Barcode the sample with the LabWise bill barcode. The analyser sends it as the sample number in OBR-2, and that is what binds a result to the right bill."
      },
      {
        "en": "Run one sample, then open LIS -> Code Mapping and map the item number the analyser sent for HbA1c to its LabWise test. Nothing auto-maps: the numbers belong to this analyser's own item table, and the vendor manual publishes none for HbA1c.",
        "ar": "راجع إعدادات الاتصال: Run one sample, then open LIS -> Code Mapping and map the item number the analyser sent for HbA1c to its LabWise test. Nothing auto-maps: the numbers belong to this analyser's own item table, and the vendor manual publishes none for HbA1c."
      }
    ]
  },
  {
    "id": "horiba_h1500",
    "vendor": "Horiba Medical",
    "displayName": "Horiba Yumizen H1500 / H2500",
    "models": [
      "Yumizen H1500",
      "Yumizen H2500"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 6014,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW": "RDW_CV",
      "MPV": "MPV",
      "PDW": "PDW",
      "NEU%": "NEU_PCT",
      "LYM%": "LYM_PCT",
      "MON%": "MON_PCT",
      "EOS%": "EOS_PCT",
      "BAS%": "BAS_PCT",
      "NEU#": "NEUT_ABS",
      "LYM#": "LYMPH_ABS",
      "MON#": "MONO_ABS",
      "EOS#": "EOS_ABS",
      "BAS#": "BASO_ABS",
      "RET%": "RETIC",
      "RET#": "RETIC_ABS",
      "IRF": "IRF",
      "NRBC%": "NRBC_PCT",
      "NRBC#": "NRBC_ABS"
    },
    "notes": "High-throughput Horiba hematology with reticulocyte channel. HL7 v2.3.1 MLLP.",
    "setupSteps": [
      {
        "en": "Open Settings -> Host Communication on the Yumizen H1500/H2500",
        "ar": "افتح إعدادات Host / LIS على جهاز Horiba Yumizen H1500 / H2500 واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol = HL7, Framing = MLLP",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 6014 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Host IP = LabWise IP, Port = 6014",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto-transmit = ON",
        "ar": "راجع إعدادات الاتصال: Auto-transmit = ON"
      },
      {
        "en": "Apply and restart",
        "ar": "راجع إعدادات الاتصال: Apply and restart"
      }
    ]
  },
  {
    "id": "horiba_h500",
    "vendor": "Horiba Medical",
    "displayName": "Horiba Yumizen H500 / H550",
    "models": [
      "Yumizen H500",
      "Yumizen H550"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 6004,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW": "RDW_CV",
      "MPV": "MPV",
      "LYM%": "LYM_PCT",
      "MON%": "MON_PCT",
      "NEU%": "NEU_PCT",
      "EOS%": "EOS_PCT",
      "BAS%": "BAS_PCT",
      "LYM#": "LYMPH_ABS",
      "MON#": "MONO_ABS",
      "NEU#": "NEUT_ABS",
      "EOS#": "EOS_ABS",
      "BAS#": "BASO_ABS"
    },
    "notes": "Mid-range Horiba hematology. Clean HL7 v2.3.1 MLLP. Replacement for ABX Micros series.",
    "setupSteps": [
      {
        "en": "On Yumizen press Menu -> Settings -> Connectivity",
        "ar": "افتح إعدادات Host / LIS على جهاز Horiba Yumizen H500 / H550 واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "LIS = Enable, Protocol = HL7",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 6004 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Server IP = LabWise IP, Port = 6004",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Send Mode = Automatic",
        "ar": "راجع إعدادات الاتصال: Send Mode = Automatic"
      },
      {
        "en": "Save and restart",
        "ar": "راجع إعدادات الاتصال: Save and restart"
      }
    ]
  },
  {
    "id": "human",
    "vendor": "HUMAN Diagnostics",
    "displayName": "HUMAN HumaCount / HumaStar",
    "models": [
      "HumaCount 30TS",
      "HumaCount 5D",
      "HumaStar 200",
      "HumaStar 300SR",
      "HumaStar 600"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5060,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "UREA": "UREA",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "ALT": "ALT",
      "AST": "AST",
      "GGT": "GGT",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "PLT": "PLT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC"
    },
    "notes": "German-design biochemistry / hematology. ASTM E1394, some newer models offer HL7.",
    "setupSteps": [
      {
        "en": "On HUMAN analyzer open Service -> Interface",
        "ar": "افتح إعدادات Host / LIS على جهاز HUMAN HumaCount / HumaStar واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol = ASTM, Direction = Bi-directional",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5060 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Network = LAN, IP = LabWise IP, Port = 5060",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto-send = ON",
        "ar": "راجع إعدادات الاتصال: Auto-send = ON"
      },
      {
        "en": "Save and restart",
        "ar": "راجع إعدادات الاتصال: Save and restart"
      }
    ]
  },
  {
    "id": "human_elisa",
    "vendor": "HUMAN Diagnostics",
    "displayName": "HUMAN Humareader HS ELISA Microplate Reader",
    "models": [
      "Humareader HS",
      "Humareader Plus",
      "HumaStar 80S ELISA"
    ],
    "department": "endocrinology",
    "category": "Immunoassay / CLIA",
    "protocol": "astm",
    "recommendedTransport": "serial",
    "transports": [
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "HBsAg": "HBSAG",
      "Anti_HCV": "HCV_AB",
      "HIV_Ag": "HIV_AG",
      "Anti_HIV": "HIV_AB",
      "VDRL": "VDRL",
      "TSH": "TSH",
      "FT4": "FT4",
      "FT3": "FT3"
    },
    "notes": "HUMAN GmbH ELISA microplate reader and washer combination from Germany. RS-232 ASTM E1394 serial data export. Used for hepatitis markers, HIV serology, syphilis (VDRL), and thyroid ELISA panels. HumaStar 80S adds automated washing and incubation. Popular in Indian NABL labs for serology QA.",
    "setupSteps": [
      {
        "en": "On the analyzer, navigate to Setup > Communication.",
        "ar": "وصّل كابل السيريال (RS-232 أو محول USB) بجهاز الكمبيوتر واختر منفذ الـ COM الظاهر في فحص LabWise."
      },
      {
        "en": "Set Protocol to ASTM.",
        "ar": "اضبط إعدادات الجهاز على البروتوكول ASTM والسرعة 9600 (8-N-1)."
      },
      {
        "en": "Set Baud Rate to 9600, Data Bits: 8, Stop Bits: 1, Parity: None, Termination: CR/LF.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Set COM Port to COM1 and connect RS-232 cable to the LabWise PC serial port.",
        "ar": "راجع إعدادات الاتصال: Set COM Port to COM1 and connect RS-232 cable to the LabWise PC serial port."
      },
      {
        "en": "Run an ELISA plate and confirm serology results are imported into LabWise correctly.",
        "ar": "راجع إعدادات الاتصال: Run an ELISA plate and confirm serology results are imported into LabWise correctly."
      }
    ]
  },
  {
    "id": "jmitra",
    "vendor": "J. Mitra (Distributor / OEM)",
    "displayName": "J. Mitra Acculine / Microlab (rebadges)",
    "models": [
      "Acculine",
      "Microlab 300",
      "Microlab 600"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5098,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "UREA": "UREA",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "ALT": "ALT",
      "AST": "AST",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL"
    },
    "notes": "J. Mitra distributes ELITech Microlab and other rebadged units. ASTM E1394 in most variants.",
    "setupSteps": [
      {
        "en": "Check the rear plate to identify the actual OEM (often ELITech Microlab)",
        "ar": "افتح إعدادات Host / LIS على جهاز J. Mitra Acculine / Microlab (rebadges) واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Open Service -> Host on the analyzer",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5098 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Protocol = ASTM",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Network = LAN, IP = LabWise IP, Port = 5098",
        "ar": "راجع إعدادات الاتصال: Network = LAN, IP = LabWise IP, Port = 5098"
      },
      {
        "en": "Save and restart",
        "ar": "راجع إعدادات الاتصال: Save and restart"
      }
    ]
  },
  {
    "id": "kehua",
    "vendor": "Shanghai Kehua Bio-Engineering",
    "displayName": "Kehua BCA Fully-Auto Biochemistry Analyser",
    "models": [
      "BCA-1000",
      "BCA-200",
      "BCA-400",
      "BIOBASE BK-400"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "SERIAL",
      "TCP"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "BUN": "BUN",
      "CRE": "CREAT",
      "UA": "URIC",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "ALT": "ALT",
      "AST": "AST",
      "ALP": "ALP",
      "GGT": "GGT",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CA": "CA_TOT",
      "MG": "MG",
      "PHOS": "PHOS",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "CO2": "ABG_TCO2",
      "AMYL": "AMYLASE",
      "LIP": "LIPASE"
    },
    "notes": "Shanghai Kehua Bio-Engineering fully-automated biochemistry analyser. ASTM E1394 serial and TCP supported. BIOBASE BK-400 is a rebadged variant. BCA-1000 is a high-throughput model at 1000 tests/hour. BCA-200 and BCA-400 are mid-throughput. Common in Indian private labs and some government facilities.",
    "setupSteps": [
      {
        "en": "On the analyzer workstation, go to System > LIS.",
        "ar": "افتح إعدادات Host / LIS على جهاز Kehua BCA Fully-Auto Biochemistry Analyser واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "For serial connection: set Protocol to ASTM, COM Port to COM1, and Baud Rate to 9600.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "For TCP connection: set TCP Host to LabWise PC IP address and Port to 5100.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Enable LIS output and save the configuration.",
        "ar": "راجع إعدادات الاتصال: Enable LIS output and save the configuration."
      },
      {
        "en": "Run a biochemistry panel sample to verify result transfer to LabWise.",
        "ar": "راجع إعدادات الاتصال: Run a biochemistry panel sample to verify result transfer to LabWise."
      }
    ]
  },
  {
    "id": "mindray",
    "vendor": "Mindray",
    "displayName": "Mindray BC / BS / CL Series",
    "models": [
      "BC-3000Plus",
      "BC-5150",
      "BC-5380",
      "BC-6000",
      "BC-700",
      "BS-240",
      "BS-430",
      "BS-480",
      "BS-600",
      "CL-900i",
      "CL-1200i",
      "CL-2000i"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5500,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW-CV": "RDW_CV",
      "MPV": "MPV",
      "NEUT%": "NEU_PCT",
      "LYMPH%": "LYM_PCT",
      "MONO%": "MON_PCT",
      "EO%": "EOS_PCT",
      "BASO%": "BAS_PCT",
      "GLU": "RBS",
      "UREA": "UREA",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "ALT": "ALT",
      "AST": "AST",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL"
    },
    "notes": "BC hematology and BS biochemistry use HL7 v2.3.1 MLLP. Older BC-3000 series can fall back to ASTM over serial.",
    "setupSteps": [
      {
        "en": "On Mindray screen press Menu -> Setup -> Communication",
        "ar": "افتح إعدادات Host / LIS على جهاز Mindray BC / BS / CL Series واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Choose LIS / Host",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5500 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Protocol = HL7 v2.3.1",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "IP Address = <PC_IP> (auto-filled by LabWise)",
        "ar": "راجع إعدادات الاتصال: IP Address = <PC_IP> (auto-filled by LabWise)"
      },
      {
        "en": "Port = 5500",
        "ar": "راجع إعدادات الاتصال: Port = 5500"
      },
      {
        "en": "Transmission Mode = Auto-send after completion",
        "ar": "راجع إعدادات الاتصال: Transmission Mode = Auto-send after completion"
      },
      {
        "en": "Save and reboot the analyzer",
        "ar": "راجع إعدادات الاتصال: Save and reboot the analyzer"
      }
    ]
  },
  {
    "id": "mindray_bc",
    "vendor": "Mindray",
    "displayName": "Mindray BC Series (Hematology)",
    "models": [
      "BC-20s",
      "BC-20",
      "BC-3000Plus",
      "BC-3600",
      "BC-5000",
      "BC-5150",
      "BC-5380",
      "BC-6000",
      "BC-700"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5500,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [
      "10000",
      "10001",
      "10049",
      "10057",
      "10058",
      "10069",
      "10070",
      "10071",
      "10072",
      "10073",
      "10074",
      "10075",
      "10076",
      "10077",
      "10094",
      "10095",
      "10096",
      "10097",
      "08001",
      "08002",
      "08003",
      "26477-0",
      "13046-8",
      "30376-8"
    ],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW-CV": "RDW_CV",
      "RDW-SD": "RDW_SD",
      "MPV": "MPV",
      "PDW": "PDW",
      "PCT": "PCT_PLATELETCRIT",
      "NEUT#": "NEUT_ABS",
      "LYMPH#": "LYMPH_ABS",
      "MONO#": "MONO_ABS",
      "EO#": "EOS_ABS",
      "BASO#": "BASO_ABS",
      "NEUT%": "NEU_PCT",
      "LYMPH%": "LYM_PCT",
      "MONO%": "MON_PCT",
      "EO%": "EOS_PCT",
      "BASO%": "BAS_PCT",
      "LYM#": "LYMPH_ABS",
      "LYM%": "LYM_PCT",
      "MID#": "MID_ABS",
      "MID%": "MON_PCT",
      "GRAN#": "GRAN_ABS",
      "GRAN%": "NEU_PCT",
      "PLCC": "P_LCC",
      "PLCR": "P_LCR",
      "P-LCC": "P_LCC",
      "P-LCR": "P_LCR"
    },
    "notes": "Mindray BC-3000/5000/6000 speak HL7 v2.3.1 (TCP Server on 5500). BC-20 / BC-20s listen on TCP port 5100 without a Host IP field — switch Transport to \"TCP Client (Dial)\" and enter the BC-20s LAN IP + port 5100.",
    "setupSteps": [
      {
        "en": "On the BC analyzer screen, press Menu -> Setup -> Communication",
        "ar": "افتح إعدادات Host / LIS على جهاز Mindray BC Series (Hematology) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Choose LIS / Host Communication",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5500 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Protocol = HL7 v2.3.1",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "IP Address = the IP shown by LabWise",
        "ar": "راجع إعدادات الاتصال: IP Address = the IP shown by LabWise"
      },
      {
        "en": "Port = 5500",
        "ar": "راجع إعدادات الاتصال: Port = 5500"
      },
      {
        "en": "Transmission Mode = Auto (after sample completion)",
        "ar": "راجع إعدادات الاتصال: Transmission Mode = Auto (after sample completion)"
      },
      {
        "en": "Save settings and reboot the analyzer",
        "ar": "راجع إعدادات الاتصال: Save settings and reboot the analyzer"
      },
      {
        "en": "NO Host IP / Port field on the screen? Then this unit LISTENS instead of dialling (BC-20 / BC-20s). Leave the analyzer page as it is and do steps 9-10 in LabWise.",
        "ar": "راجع إعدادات الاتصال: NO Host IP / Port field on the screen? Then this unit LISTENS instead of dialling (BC-20 / BC-20s). Leave the analyzer page as it is and do steps 9-10 in LabWise."
      },
      {
        "en": "LabWise ▸ LIS ▸ Diagnostics ▸ Connect mode: type the ANALYZER's own IP (the one on its Communication page) and press Save & Restart.",
        "ar": "راجع إعدادات الاتصال: LabWise ▸ LIS ▸ Diagnostics ▸ Connect mode: type the ANALYZER's own IP (the one on its Communication page) and press Save & Restart."
      },
      {
        "en": "Set the analyzer row's TCP Port to 5100 — in Connect mode LabWise DIALS that port, and 5100 is what a BC-20 listens on. 5500 is the port LabWise listens on for the models that dial out; it is wrong here.",
        "ar": "راجع إعدادات الاتصال: Set the analyzer row's TCP Port to 5100 — in Connect mode LabWise DIALS that port, and 5100 is what a BC-20 listens on. 5500 is the port LabWise listens on for the models that dial out; it is wrong here."
      },
      {
        "en": "⚠ Leave 'Transmit as Print Bitmap Data' UNTICKED. Ticked, the analyzer sends a picture of its printout instead of HL7 fields and not one result is read — the link looks healthy and the grid stays empty.",
        "ar": "راجع إعدادات الاتصال: ⚠ Leave 'Transmit as Print Bitmap Data' UNTICKED. Ticked, the analyzer sends a picture of its printout instead of HL7 fields and not one result is read — the link looks healthy and the grid stays empty."
      }
    ]
  },
  {
    "id": "mindray_bs",
    "vendor": "Mindray",
    "displayName": "Mindray BS Series (Biochemistry)",
    "models": [
      "BS-120",
      "BS-200",
      "BS-240",
      "BS-240E",
      "BS-240Pro",
      "BS-360",
      "BS-430",
      "BS-480",
      "BS-600",
      "BS-800"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5510,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "OBR-2",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "UREA": "UREA",
      "BUN": "BUN",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "IBIL": "BILIRUBIN_INDIRECT",
      "ALT": "ALT",
      "AST": "AST",
      "GGT": "GGT",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "GLB": "GLOBULIN",
      "AGR": "A_G_RATIO",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "VLDL": "VLDL",
      "CK": "TOTAL_CK",
      "CKMB": "CK_MB",
      "LDH": "LDH",
      "CA": "CA_TOT",
      "PHOS": "PHOS",
      "MG": "MG",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "AMY": "AMYLASE",
      "LIP": "LIPASE",
      "FE": "IRON_SERUM",
      "TIBC": "TIBC",
      "FERR": "FERRITIN",
      "HBA1C": "HBA1C",
      "CRP": "CRP_QUANT",
      "RF": "RF_QUANT",
      "ASO": "ASOT"
    },
    "notes": "Fully automated biochemistry. HL7 v2.3.1 over MLLP. Bidirectional capable (orders can be sent to analyzer).",
    "setupSteps": [
      {
        "en": "On the BS analyzer, open Utility -> System Setup -> Communication",
        "ar": "افتح إعدادات Host / LIS على جهاز Mindray BS Series (Biochemistry) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Set Host Type = LIS",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5510 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Protocol = HL7 v2.3.1 (MLLP)",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في حقل OBR-2 للربط التلقائي بالمريض."
      },
      {
        "en": "Network Mode = LAN",
        "ar": "راجع إعدادات الاتصال: Network Mode = LAN"
      },
      {
        "en": "Server IP = the IP shown by LabWise",
        "ar": "راجع إعدادات الاتصال: Server IP = the IP shown by LabWise"
      },
      {
        "en": "Server Port = 5510",
        "ar": "راجع إعدادات الاتصال: Server Port = 5510"
      },
      {
        "en": "Auto-Send Results = Enable",
        "ar": "راجع إعدادات الاتصال: Auto-Send Results = Enable"
      },
      {
        "en": "Save and reboot the analyzer",
        "ar": "راجع إعدادات الاتصال: Save and reboot the analyzer"
      }
    ]
  },
  {
    "id": "mindray_cl",
    "vendor": "Mindray",
    "displayName": "Mindray CL Series (CLIA Immunoassay)",
    "models": [
      "CL-900i",
      "CL-1000i",
      "CL-1200i",
      "CL-2000i",
      "CL-6000i"
    ],
    "department": "endocrinology",
    "category": "Immunoassay / CLIA",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 5520,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "TSH": "TSH",
      "FT3": "FT3",
      "FT4": "FT4",
      "T3": "TT3",
      "T4": "TT4",
      "ATG": "ANTI_TG",
      "ATPO": "ANTI_TPO",
      "HBSAG": "HBSAG",
      "ANTI-HBS": "ANTI_HBS",
      "ANTI-HCV": "HCV_AB",
      "HIV": "HIV_AB",
      "CA125": "CA_125",
      "CA199": "CA_199",
      "CA153": "CA_153",
      "CEA": "CEA",
      "AFP": "AFP",
      "PSA": "PSA_TOT",
      "FPSA": "PSA_FREE",
      "FERRITIN": "FERRITIN",
      "VITD": "VIT_D",
      "B12": "VIT_B12",
      "FOLATE": "FOLATE",
      "INSULIN": "INSULIN_FASTING",
      "C-PEPTIDE": "C_PEPTIDE",
      "CORTISOL": "CORTISOL_AM",
      "PROLACTIN": "PRL",
      "LH": "LH",
      "FSH": "FSH",
      "E2": "E2",
      "PROG": "PROG",
      "TESTO": "TESTO",
      "BETA-HCG": "BETA_HCG",
      "TROP-I": "TROP_I",
      "CKMB-MASS": "CK_MB",
      "MYO": "MYOGLOBIN",
      "NT-PROBNP": "PRO_BNP",
      "D-DIMER": "D_DIMER",
      "PCT": "PROCALCITONIN",
      "IL-6": "IL_6"
    },
    "notes": "Fully automated CLIA immunoassay analyzer. HL7 v2.3.1 over MLLP. High-throughput.",
    "setupSteps": [
      {
        "en": "On the CL analyzer, open System -> Setup -> Communication",
        "ar": "افتح إعدادات Host / LIS على جهاز Mindray CL Series (CLIA Immunoassay) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Set Host = LIS, Protocol = HL7",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5520 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Server IP = the IP shown by LabWise",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Server Port = 5520",
        "ar": "راجع إعدادات الاتصال: Server Port = 5520"
      },
      {
        "en": "Auto Transmit = ON",
        "ar": "راجع إعدادات الاتصال: Auto Transmit = ON"
      },
      {
        "en": "Save and restart",
        "ar": "راجع إعدادات الاتصال: Save and restart"
      }
    ]
  },
  {
    "id": "mindray_ua",
    "vendor": "Mindray",
    "displayName": "Mindray UA-series (Urine Analysis)",
    "models": [
      "UA-66",
      "UA-66 Vet",
      "UA-600",
      "EH-2080",
      "EU-2090"
    ],
    "department": "microbiology",
    "category": "Urinalysis",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 9104,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "U_GLU",
      "PRO": "U_ALB",
      "KET": "U_ACET",
      "BIL": "U_BIL",
      "URO": "U_URO",
      "NIT": "U_NIT",
      "LEU": "U_PUS",
      "BLD": "U_RBC",
      "PH": "U_PH",
      "SG": "U_SG",
      "VC": "URINE_VITC",
      "MA": "URINE_MICROALBUMIN",
      "CRE": "UCREAT",
      "ACR": "UACR"
    },
    "notes": "Mindray urine chemistry analyzers (10/11 strip parameters) and urine sediment. UA-66 is the dominant bench-top dipstick reader in mid-tier Indian labs. RS-232 by default; UA-600 / EU-2090 add LAN. ASTM E1394 framing.",
    "setupSteps": [
      {
        "en": "On the UA-66 menu press Setup -> Communication",
        "ar": "افتح إعدادات Host / LIS على جهاز Mindray UA-series (Urine Analysis) واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Mode = Host Output",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 9104 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Protocol = ASTM E1394",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Connection = RS-232 (or LAN on UA-600 / EU-2090)",
        "ar": "راجع إعدادات الاتصال: Connection = RS-232 (or LAN on UA-600 / EU-2090)"
      },
      {
        "en": "Baud = 9600, 8N1, no flow control",
        "ar": "راجع إعدادات الاتصال: Baud = 9600, 8N1, no flow control"
      },
      {
        "en": "If LAN: Host IP = LabWise IP, Port = 9104",
        "ar": "راجع إعدادات الاتصال: If LAN: Host IP = LabWise IP, Port = 9104"
      },
      {
        "en": "Save and restart",
        "ar": "راجع إعدادات الاتصال: Save and restart"
      }
    ]
  },
  {
    "id": "nihon_kohden",
    "vendor": "Nihon Kohden",
    "displayName": "Nihon Kohden Celltac / MEK Series",
    "models": [
      "Celltac alpha MEK-6510",
      "Celltac F MEK-8222",
      "Celltac G MEK-9100",
      "MEK-6500",
      "MEK-7300"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 50003,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW": "RDW_CV",
      "MPV": "MPV",
      "PDW": "PDW",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRA%": "NEU_PCT",
      "NEU%": "NEU_PCT",
      "MON%": "MON_PCT",
      "EOS%": "EOS_PCT",
      "BAS%": "BAS_PCT"
    },
    "notes": "Japanese hematology. Celltac G uses HL7 v2.3.1; older alpha/F often ASTM-over-serial.",
    "setupSteps": [
      {
        "en": "On Celltac press Menu -> Settings -> Communication",
        "ar": "افتح إعدادات Host / LIS على جهاز Nihon Kohden Celltac / MEK Series واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol = HL7 (or ASTM on alpha/F)",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5090 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Network = LAN, IP = LabWise IP, Port = 5090",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto-Send = ON",
        "ar": "راجع إعدادات الاتصال: Auto-Send = ON"
      },
      {
        "en": "Save and restart",
        "ar": "راجع إعدادات الاتصال: Save and restart"
      }
    ]
  },
  {
    "id": "novatrend_afr600",
    "vendor": "AllTest Biotech (Novatrend)",
    "displayName": "Novatrend Plus+ AFR-600 (Fluorescent Immunoassay)",
    "models": [
      "Novatrend Plus+",
      "AFR-600"
    ],
    "department": "endocrinology",
    "category": "Immunoassay / CLIA",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 6201,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "CRP": "CRP_QUANT",
      "HSCRP": "CRP_HS",
      "HS-CRP": "CRP_HS",
      "PCT": "PROCAL",
      "D-DIMER": "D_DIMER",
      "DDIMER": "D_DIMER",
      "CTNI": "TROP_I",
      "TNI": "TROP_I",
      "CK-MB": "CK_MB",
      "CKMB": "CK_MB",
      "HBA1C": "HBA1C",
      "TSH": "TSH",
      "T3": "TT3",
      "T4": "TT4",
      "FT3": "FT3",
      "FT4": "FT4",
      "FSH": "FSH",
      "LH": "LH",
      "PRL": "PRL",
      "AMH": "AMH",
      "TESTO": "TESTO",
      "TES": "TESTO",
      "P4": "PROG",
      "PROG": "PROG",
      "BHCG": "BETA_HCG",
      "B-HCG": "BETA_HCG",
      "FER": "FERRITIN",
      "FERRITIN": "FERRITIN",
      "CYSC": "CYSC",
      "MALB": "MICROALB",
      "VD": "VIT_D",
      "VITD": "VIT_D",
      "VB12": "VIT_B12",
      "VITB12": "VIT_B12",
      "ASO": "ASOT",
      "RF": "RF_QUANT",
      "RFM": "RF_QUANT",
      "HBSG": "HBSAG",
      "HBSAG": "HBSAG",
      "HCV": "HCV_AB",
      "HIV": "HIV_AB",
      "HIG": "HIVAG",
      "SYP": "SYPHILIS",
      "SYPHILIS": "SYPHILIS",
      "DES": "NS1",
      "DENGUE-NS1": "NS1",
      "DEN-IGG": "DENIGG",
      "DEN-IGM": "DENIGM",
      "MAL-PF": "MPF",
      "MAL-PV": "PV",
      "CA125": "CA_125"
    },
    "notes": "Dry-type fluorescent immunoassay, single channel, cassette format (Hangzhou AllTest AFR-600, sold as Novatrend Plus+). Authored 2026-08-05 from the AllTest Novatrend Plus+ brochure: 'LAN port for network to connect LIS system' and 'COM port for data transmission with a standalone computer or LIS connection'. PROTOCOL IS NOT STATED BY THE BROCHURE. HL7 is set here because the sibling POCT FIA analyzer already in LabWise (Wondfo Finecare, profile 'Wondfo Biotech') speaks HL7 2.3.1 over MLLP - it is the odds-on default, NOT a documented fact. Confirm in 30 seconds on site: run one cassette, open ",
    "setupSteps": [
      {
        "en": "On the Novatrend touch screen open Setting -> System -> LIS (or Communication)",
        "ar": "افتح إعدادات Host / LIS على جهاز Novatrend Plus+ AFR-600 (Fluorescent Immunoassay) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Enable LIS upload and set Auto Upload = ON so a result goes out as soon as the cassette is read",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 6201 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Communication mode = UNI-DIRECTIONAL. LabWise receives only and never answers a worklist query, so an analyzer left bi-directional waits for a reply that never comes and quietly stops sending.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Protocol = HL7 if the menu offers a choice. If it only offers ASTM, tell LabWise support before going live — the parser is chosen by this setting.",
        "ar": "راجع إعدادات الاتصال: Protocol = HL7 if the menu offers a choice. If it only offers ASTM, tell LabWise support before going live — the parser is chosen by this setting."
      },
      {
        "en": "Use the LAN port. Host IP = this PC's IP, shown in LIS -> 1. Prepare PC. Host Port = 6201.",
        "ar": "راجع إعدادات الاتصال: Use the LAN port. Host IP = this PC's IP, shown in LIS -> 1. Prepare PC. Host Port = 6201."
      },
      {
        "en": "Serial instead of LAN: the RS-232 COM port at Baud = 9600, Parity = None, Data = 8, Stop = 1",
        "ar": "راجع إعدادات الاتصال: Serial instead of LAN: the RS-232 COM port at Baud = 9600, Parity = None, Data = 8, Stop = 1"
      },
      {
        "en": "Scan the LabWise tube barcode with the USB laser scanner so Sample ID = the LabWise barcode — that is what binds the result to the patient",
        "ar": "راجع إعدادات الاتصال: Scan the LabWise tube barcode with the USB laser scanner so Sample ID = the LabWise barcode — that is what binds the result to the patient"
      },
      {
        "en": "Run one cassette, then open LIS -> Raw Packets: 'MSH|' means HL7 (correct), 'H|' means ASTM (call support)",
        "ar": "راجع إعدادات الاتصال: Run one cassette, then open LIS -> Raw Packets: 'MSH|' means HL7 (correct), 'H|' means ASTM (call support)"
      }
    ]
  },
  {
    "id": "rayto",
    "vendor": "Shenzhen Rayto Life Science",
    "displayName": "Rayto RT / Chem Biochemistry and Microplate Analyser",
    "models": [
      "RT-9600",
      "Chem-7",
      "Chem-5V1",
      "Sun-Rise microplate reader"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "SERIAL",
      "TCP"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "BUN": "BUN",
      "CRE": "CREAT",
      "UA": "URIC",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "ALT": "ALT",
      "AST": "AST",
      "ALP": "ALP",
      "GGT": "GGT",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CA": "CA_TOT",
      "PHOS": "PHOS",
      "AMYL": "AMYLASE",
      "HBsAg": "HBSAG",
      "Anti_HCV": "HCV_AB",
      "HIV_Ag": "HIV_AG",
      "TSH": "TSH",
      "FT4": "FT4"
    },
    "notes": "Chinese budget biochemistry and ELISA microplate platform from Shenzhen Rayto Life Science. ASTM E1394 serial output via RS-232. RT-9600 is a semi-automated biochemistry analyser; Sun-Rise is a standalone ELISA microplate reader. Widely used in Indian IVF clinics and serology labs for cost-effective throughput.",
    "setupSteps": [
      {
        "en": "On the analyzer software, go to Config > LIS/Printer.",
        "ar": "افتح إعدادات Host / LIS على جهاز Rayto RT / Chem Biochemistry and Microplate Analyser واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Set LIS Mode to ON and Protocol to ASTM.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Set COM Port to COM1 (or the port connected to LabWise PC) and Baud Rate to 9600.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Connect the RS-232 cable between the analyser and LabWise PC serial port.",
        "ar": "راجع إعدادات الاتصال: Connect the RS-232 cable between the analyser and LabWise PC serial port."
      },
      {
        "en": "Save settings and run a test sample or plate to verify results appear in LabWise.",
        "ar": "راجع إعدادات الاتصال: Save settings and run a test sample or plate to verify results appear in LabWise."
      }
    ]
  },
  {
    "id": "rayto_chemray",
    "vendor": "Shenzhen Rayto Life Science",
    "displayName": "Rayto Chemray Automated Biochemistry",
    "models": [
      "Chemray 120",
      "Chemray 240"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5102,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "BUN": "BUN",
      "UREA": "UREA",
      "CRE": "CREAT",
      "UA": "URIC",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "ALT": "ALT",
      "AST": "AST",
      "ALP": "ALP",
      "GGT": "GGT",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CA": "CA_TOT",
      "PHOS": "PHOS",
      "AMYL": "AMYLASE",
      "LIPASE": "LIPASE",
      "CK": "TOTAL_CK",
      "LDH": "LDH",
      "MG": "MG"
    },
    "notes": "Rayto's FULLY AUTOMATED chemistry bench, split out on 2026-09-10. The sibling `rayto` profile covers only the SEMI-auto units (RT-9600, Chem-7, Chem-5V1) and the Sun-Rise microplate reader — a walk-away Chemray runs continuously and has a different waste profile, which is why it is its own row rather than four more names in that model list. ASTM E1394, matching the documented output of the rest of Rayto's chemistry range; the setup steps tell the engineer to set it. PORT 5102 keeps it clear of `rayto` (5100) and `rayto_hema` (5101) on a lab running more than one Rayto bench. Analyte codes belo",
    "setupSteps": [
      {
        "en": "On the Chemray software go to Config -> LIS / Communication.",
        "ar": "افتح إعدادات Host / LIS على جهاز Rayto Chemray Automated Biochemistry واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "LIS Mode = ON, Protocol = ASTM. Do NOT pick HL7 — this profile reads ASTM.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5102 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "For LAN: Host IP = the IP shown by LabWise, Host Port = 5102. For serial: COM port of the LabWise PC, Baud 9600.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto-Send = ON so a completed rack transmits on its own.",
        "ar": "راجع إعدادات الاتصال: Auto-Send = ON so a completed rack transmits on its own."
      },
      {
        "en": "Save and run one QC or patient sample to confirm results land in LabWise.",
        "ar": "راجع إعدادات الاتصال: Save and run one QC or patient sample to confirm results land in LabWise."
      },
      {
        "en": "FIRST INSTALL: open LIS -> Raw Packets after that sample and read the analyte codes actually sent. Map them with the auto-mapping wizard rather than assuming the list above — biochemistry codes are the ones that vary most between benches, and LabWise built-in dictionary covers CBC only.",
        "ar": "راجع إعدادات الاتصال: FIRST INSTALL: open LIS -> Raw Packets after that sample and read the analyte codes actually sent. Map them with the auto-mapping wizard rather than assuming the list above — biochemistry codes are the ones that vary most between benches, and LabWise built-in dictionary covers CBC only."
      }
    ]
  },
  {
    "id": "rayto_hema",
    "vendor": "Shenzhen Rayto Life Science",
    "displayName": "Rayto Hemaray Hematology (5-part)",
    "models": [
      "Hemaray 51"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5101,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "PID-2",
    "strictBarcodeOnly": true,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW-CV": "RDW_CV",
      "RDW-SD": "RDW_SD",
      "MPV": "MPV",
      "PDW": "PDW",
      "PCT": "PCT",
      "NEUT%": "NEU_PCT",
      "LYM%": "LYM_PCT",
      "MONO%": "MON_PCT",
      "EO%": "EOS_PCT",
      "BASO%": "BAS_PCT",
      "NEUT#": "NEUT_ABS",
      "LYM#": "LYMPH_ABS",
      "MONO#": "MONO_ABS",
      "EO#": "EOS_ABS",
      "BASO#": "BASO_ABS",
      "NEU%": "NEU_PCT",
      "MON%": "MON_PCT",
      "EOS%": "EOS_PCT",
      "BAS%": "BAS_PCT",
      "NEU#": "NEUT_ABS",
      "MON#": "MONO_ABS",
      "EOS#": "EOS_ABS",
      "BAS#": "BASO_ABS",
      "RDWCV": "RDW_CV",
      "RDWSD": "RDW_SD",
      "PLCR": "P_LCR",
      "PLCC": "P_LCC"
    },
    "notes": "Rayto's hematology line, split out of the `rayto` profile (2026-09-10) which covers only their semi-auto biochemistry and the Sun-Rise microplate reader. Hemaray 51 is a 60 T/h laser-scatter 5-part analyser with an optional 20-position auto-sampler and barcode scanning. PROTOCOL: HL7 v2.3.1, and the setup steps below tell the engineer to SET it there — Rayto units offer both HL7 and ASTM in the LIS menu, exactly as the sibling `rayto` profile instructs ASTM for the biochemistry line. HL7 2.3.1 was not guessed: every 5-part analyser already profiled in LabWise speaks HL7 (Mindray BC, Sysmex, UR",
    "setupSteps": [
      {
        "en": "On the Hemaray screen go to Setup -> Communication -> LIS.",
        "ar": "افتح إعدادات Host / LIS على جهاز Rayto Hemaray Hematology (5-part) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol = HL7 (v2.3.1). If the menu also offers ASTM, do NOT pick it — this profile reads HL7.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5101 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Network = LAN. Host IP = the IP shown by LabWise.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في حقل PID-2 للربط التلقائي بالمريض."
      },
      {
        "en": "Host Port = 5101.",
        "ar": "راجع إعدادات الاتصال: Host Port = 5101."
      },
      {
        "en": "Auto-Send / Auto-Transmit = ON, so a finished run pushes without anyone pressing Send.",
        "ar": "راجع إعدادات الاتصال: Auto-Send / Auto-Transmit = ON, so a finished run pushes without anyone pressing Send."
      },
      {
        "en": "Save and restart the analyser.",
        "ar": "راجع إعدادات الاتصال: Save and restart the analyser."
      },
      {
        "en": "REAGENT WASTE: Service -> Power -> Idle Sleep = Disable. In LabWise set Keepalive = 1 min, per-wake cost = Rs 8.",
        "ar": "راجع إعدادات الاتصال: REAGENT WASTE: Service -> Power -> Idle Sleep = Disable. In LabWise set Keepalive = 1 min, per-wake cost = Rs 8."
      },
      {
        "en": "FIRST INSTALL, BEFORE TRUSTING THE BINDING: run one sample and open LIS -> Raw Packets. Confirm (a) the message is HL7 (starts MSH|), and (b) which OBR field carries the tube barcode. A Mindray BS-240E put it in OBR-2 and every sample arrived numbered 1, 2, 3 — auto-bind could never match. If Rayto does the same, set `sample_id_field` to \"OBR-2\" in this profile.",
        "ar": "راجع إعدادات الاتصال: FIRST INSTALL, BEFORE TRUSTING THE BINDING: run one sample and open LIS -> Raw Packets. Confirm (a) the message is HL7 (starts MSH|), and (b) which OBR field carries the tube barcode. A Mindray BS-240E put it in OBR-2 and every sample arrived numbered 1, 2, 3 — auto-bind could never match. If Rayto does the same, set `sample_id_field` to \"OBR-2\" in this profile."
      }
    ]
  },
  {
    "id": "roche_cobas_c",
    "vendor": "Roche Diagnostics",
    "displayName": "Roche cobas c-series (Clinical Chemistry)",
    "models": [
      "cobas c111",
      "cobas c311",
      "cobas c501",
      "cobas c502",
      "cobas c701",
      "cobas c702"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 9100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "FBG",
      "UREA": "UREA",
      "CREJ2": "CREAT",
      "UA2": "URIC",
      "BILT3": "T_BIL",
      "BILD2": "D_BIL",
      "ALT": "ALT",
      "ASTL": "AST",
      "GGT2": "GGT",
      "ALP2": "ALP",
      "TP2": "T_PROT",
      "ALB2": "ALB",
      "CHOL2": "CHOL",
      "TRIGL": "TRIG",
      "HDLC4": "HDL",
      "LDLC4": "LDL",
      "CA2": "CA_TOT",
      "PHOS2": "PHOS",
      "MG2": "MG",
      "NA-I": "NA",
      "K-I": "POTASS",
      "CL-I": "CL",
      "AMYL2": "AMYLASE",
      "LIP-C": "LIPASE",
      "CK2": "TOTAL_CK",
      "CKMB2": "CK_MB",
      "LDH-IFCC": "LDH",
      "FERR4": "FERRITIN",
      "TFR": "TIBC",
      "IRON2": "IRON_SERUM",
      "CRPLX": "CRP_QUANT",
      "HBA1C": "HBA1C",
      "MALB": "MICROALB"
    },
    "notes": "Roche cobas chemistry analyzers. c311 / c501 / c502 are common in mid-tier Indian labs. ASTM E1394 over LAN (cobas IT middleware) or RS-232. Test codes follow Roche application code list — verify against the cobas LIS Interface Specification booklet for the specific instrument firmware.",
    "setupSteps": [
      {
        "en": "On the cobas console open Utility -> System -> Host Communication",
        "ar": "افتح إعدادات Host / LIS على جهاز Roche cobas c-series (Clinical Chemistry) واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol = ASTM E1394",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 9100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Connection = TCP/IP (LAN)",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Host IP = LabWise IP, Port = 9100",
        "ar": "راجع إعدادات الاتصال: Host IP = LabWise IP, Port = 9100"
      },
      {
        "en": "Result Transmission = Auto after Validation",
        "ar": "راجع إعدادات الاتصال: Result Transmission = Auto after Validation"
      },
      {
        "en": "Save and restart Host link",
        "ar": "راجع إعدادات الاتصال: Save and restart Host link"
      }
    ]
  },
  {
    "id": "roche_cobas_e",
    "vendor": "Roche Diagnostics",
    "displayName": "Roche cobas e-series (Immunoassay)",
    "models": [
      "cobas e411",
      "cobas e601",
      "cobas e602",
      "cobas e801"
    ],
    "department": "endocrinology",
    "category": "Immunoassay / CLIA",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "SERIAL",
      "TCP"
    ],
    "defaultTcpPort": 9101,
    "serial": {
      "baud": 19200,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "TSH": "TSH",
      "FT3": "FT3",
      "FT4": "FT4",
      "T3": "TT3",
      "T4": "TT4",
      "ATPO": "ANTITPO",
      "ATG": "ANTITG",
      "LH": "LH",
      "FSH": "FSH",
      "PRL": "PRL",
      "ESTR": "E2",
      "PROG": "PROG",
      "TESTO": "TESTO",
      "HCG": "BETA_HCG",
      "AMH": "AMH",
      "VITD": "VIT_D",
      "VITB12": "VIT_B12",
      "FOLATE": "FOLATE",
      "FERR": "FERRITIN",
      "INSULIN": "INSULIN_FASTING",
      "PSA": "PSA_TOT",
      "FPSA": "PSA_FREE",
      "CEA": "CEA",
      "AFP": "AFP",
      "CA125": "CA_125",
      "CA199": "CA_199",
      "CA153": "CA_153",
      "HIV": "HIV_AB",
      "HBSAG": "HBSAG",
      "HCV": "HCV_AB",
      "TROPT": "TROPT",
      "HSTROP": "TROP_I",
      "PROBNP": "PRO_BNP",
      "CORTISOL": "CORTISOL_AM",
      "DHEAS": "DHEA_S"
    },
    "notes": "Roche cobas e immunoassay analyzers (ECL technology). A standalone cobas e411 talks to the host over RS-232 (the HOST 9-pin port), ASTM E1381/E1394, and will not send until the host answers its ENQ - framing astm_e1381 does that handshake. Serial settings must match the analyzer's Utility > System > Host Communication Setting (19200, 8Bit,NONE,1StopBit observed on a standalone e411). The e411 uploads a test ONLY if that test has a numeric Host Code (1-999) in Host Test Code; map those numbers in Code Mapping. No keepalive: an unsolicited ENQ raises e411 alarms 44-01-07/08. e601/e602/e801 behin",
    "setupSteps": [
      {
        "en": "cobas e411: connect its HOST 9-pin port to this PC (USB-RS232 adapter; a null-modem cable if nothing arrives)",
        "ar": "افتح إعدادات Host / LIS على جهاز Roche cobas e-series (Immunoassay) واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "On the e411 open Utility -> System -> Host Communication Setting; note Speed and Frame (e.g. 19200, 8Bit,NONE,1StopBit) - LabWise must match",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 9101 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Automatic Result Upload = Yes",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Host Test Code: give every test a number (1-999) - a test without a Host Code is NEVER sent. Change it with Host Communication OFF",
        "ar": "راجع إعدادات الاتصال: Host Test Code: give every test a number (1-999) - a test without a Host Code is NEVER sent. Change it with Host Communication OFF"
      },
      {
        "en": "Start -> Start Conditions -> Host Communication = On -> OK",
        "ar": "راجع إعدادات الاتصال: Start -> Start Conditions -> Host Communication = On -> OK"
      },
      {
        "en": "In LabWise choose Transport = SERIAL and the adapter's COM port",
        "ar": "راجع إعدادات الاتصال: In LabWise choose Transport = SERIAL and the adapter's COM port"
      },
      {
        "en": "Data Review -> Select Samples -> tick one sample -> Send to Host; expect R-OK, then map its code in Code Mapping",
        "ar": "راجع إعدادات الاتصال: Data Review -> Select Samples -> tick one sample -> Send to Host; expect R-OK, then map its code in Code Mapping"
      },
      {
        "en": "cobas e601/e602/e801 behind cobas IT / PSM middleware: choose TCP and point the middleware at this PC, port 9101",
        "ar": "راجع إعدادات الاتصال: cobas e601/e602/e801 behind cobas IT / PSM middleware: choose TCP and point the middleware at this PC, port 9101"
      }
    ]
  },
  {
    "id": "sd_biosensor_ultra_h300",
    "vendor": "SD Biosensor",
    "displayName": "SD Biosensor ULTRA H300 (3-Part Hematology)",
    "models": [
      "ULTRA H300"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 5160,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "MPV": "MPV",
      "PCT": "PCT_PLATELETCRIT",
      "RDW-CV": "RDW_CV",
      "RDW_CV": "RDW_CV",
      "RDW-SD": "RDW_SD",
      "RDW_SD": "RDW_SD",
      "PDW-SD": "PDW_SD",
      "PDW_SD": "PDW_SD",
      "PDW-CV": "PDW_CV",
      "PDW_CV": "PDW_CV",
      "P-LCR": "P_LCR",
      "P_LCR": "P_LCR",
      "P-LCC": "P_LCC",
      "P_LCC": "P_LCC",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRAN%": "NEU_PCT",
      "LYM#": "LYMPH_ABS",
      "MID#": "MID_ABS",
      "GRAN#": "GRAN_ABS"
    },
    "notes": "AUTHORED 2026-12-05 FROM THE MAKER'S BROCHURE (SD Biosensor Healthcare, 'HEMATOLOGY BROCHURE FINAL', rev HEMP6/VER-02), supplied by the owner. NO LIS MANUAL AND NO CAPTURED PACKET YET. What the brochure settles: (1) THE PROTOCOL IS HL7 - page 3 'HL7-enabled bi-directional LIS/HIS', page 4 'Bi-directional LIS/HIS connectivity'. (2) LAN ONLY - page 4 'Interfaces: 6 USB ports, 1 LAN port'; no RS-232 is listed anywhere, so this profile is TCP-only on purpose. The USB ports are for keyboard, mouse, *.csv backup and firmware - not for the LIS. (3) THE 22 PARAMETERS on page 5: WBC, LYM%, MID%, GRAN%,",
    "setupSteps": [
      {
        "en": "CABLE: plug an ordinary LAN (RJ45) cable into the analyzer's one LAN port and take it to the lab's network switch / router - or straight into the LabWise PC's LAN port. A normal patch cable works PC-to-analyzer on any modern PC; no crossover cable is needed. The USB ports are NOT for the LIS (they are for keyboard, mouse, CSV backup and firmware).",
        "ar": "افتح إعدادات Host / LIS على جهاز SD Biosensor ULTRA H300 (3-Part Hematology) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "IP ADDRESS: give the analyzer a FIXED IP in the same range as the PC - for example PC 192.168.1.10, analyzer 192.168.1.20, subnet mask 255.255.255.0. If the cable goes straight PC-to-analyzer with no router, set a fixed IP on the PC's LAN adapter too.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5160 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "On the analyzer open Setup and find the LIS / Communication page (the exact menu name depends on the firmware). Protocol = HL7.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "LIS IP (Host IP / Server IP) = the IP LabWise shows on the analyzer card. LIS port = 5160.",
        "ar": "راجع إعدادات الاتصال: LIS IP (Host IP / Server IP) = the IP LabWise shows on the analyzer card. LIS port = 5160."
      },
      {
        "en": "Turn ON automatic sending after every sample. If there is an ACK option, turn it ON too - LabWise answers every HL7 message with an ACK.",
        "ar": "راجع إعدادات الاتصال: Turn ON automatic sending after every sample. If there is an ACK option, turn it ON too - LabWise answers every HL7 message with an ACK."
      },
      {
        "en": "Turn OFF bi-directional / host query / worklist download / fetch from LIS. LabWise reads results and never sends a worklist back, so an analyzer waiting for one would wait for nothing.",
        "ar": "راجع إعدادات الاتصال: Turn OFF bi-directional / host query / worklist download / fetch from LIS. LabWise reads results and never sends a worklist back, so an analyzer waiting for one would wait for nothing."
      },
      {
        "en": "Histograms: if the analyzer offers to send them as a bitmap / Base64, turn that on to get the WBC, RBC and PLT graphs on the LabWise report; otherwise leave histograms off.",
        "ar": "راجع إعدادات الاتصال: Histograms: if the analyzer offers to send them as a bitmap / Base64, turn that on to get the WBC, RBC and PLT graphs on the LabWise report; otherwise leave histograms off."
      },
      {
        "en": "IF THE ANALYZER HAS NO 'LIS IP' BOX and only shows a port of its own (it waits as a server), type the analyzer's IP into Connect mode on LabWise analyzer card and press Save & Restart. Use the same port on both sides.",
        "ar": "راجع إعدادات الاتصال: IF THE ANALYZER HAS NO 'LIS IP' BOX and only shows a port of its own (it waits as a server), type the analyzer's IP into Connect mode on LabWise analyzer card and press Save & Restart. Use the same port on both sides."
      },
      {
        "en": "Save, run one sample and open LIS > Raw Packets in LabWise. An 'MSH|' line means the link is right. An 'H|' line means the analyzer is set to ASTM - switch it to HL7. Nothing at all: check the LAN light, the IP and port, and that Windows Firewall is not blocking port 5160. If every sample arrives numbered 1, 2, 3 instead of its sample number, send us that packet.",
        "ar": "راجع إعدادات الاتصال: Save, run one sample and open LIS > Raw Packets in LabWise. An 'MSH|' line means the link is right. An 'H|' line means the analyzer is set to ASTM - switch it to HL7. Nothing at all: check the LAN light, the IP and port, and that Windows Firewall is not blocking port 5160. If every sample arrives numbered 1, 2, 3 instead of its sample number, send us that packet."
      }
    ]
  },
  {
    "id": "sensacore_electrolyte",
    "vendor": "Sensacore Medical Instruments",
    "displayName": "Sensacore LYTE ISE Electrolyte Analyser",
    "models": [
      "LYTE-4",
      "LYTE-5",
      "LYTE 14",
      "MG-400"
    ],
    "department": "biochemistry",
    "category": "Electrolytes / ISE",
    "protocol": "astm",
    "recommendedTransport": "serial",
    "transports": [
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "Na": "NA",
      "K": "K",
      "Cl": "CL",
      "CO2": "ABG_TCO2",
      "Ca": "CA_TOT",
      "Mg": "MG",
      "Li": "LI"
    },
    "notes": "Indian manufacturer based in Pune. ISE electrolyte analyser with RS-232 ASTM E1394 serial output. Common in Indian government hospitals, secondary care hospitals, and NABL-accredited labs. LYTE 14 supports up to 6 analytes including lithium. MG-400 is a dedicated magnesium/calcium analyser.",
    "setupSteps": [
      {
        "en": "On the analyzer, go to System > Communication.",
        "ar": "وصّل كابل السيريال (RS-232 أو محول USB) بجهاز الكمبيوتر واختر منفذ الـ COM الظاهر في فحص LabWise."
      },
      {
        "en": "Set LIS Mode to ON and Protocol to ASTM.",
        "ar": "اضبط إعدادات الجهاز على البروتوكول ASTM والسرعة 9600 (8-N-1)."
      },
      {
        "en": "Set Baud Rate to 9600 and Port to RS232.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Connect the RS-232 cable from the analyzer's serial port to the LabWise PC.",
        "ar": "راجع إعدادات الاتصال: Connect the RS-232 cable from the analyzer's serial port to the LabWise PC."
      },
      {
        "en": "Open LabWise LIS settings, select the COM port, and run a sample to confirm data transfer.",
        "ar": "راجع إعدادات الاتصال: Open LabWise LIS settings, select the COM port, and run a sample to confirm data transfer."
      }
    ]
  },
  {
    "id": "sensacore_st200",
    "vendor": "Sensacore Medical Instruments",
    "displayName": "Sensacore ST200 Electrolyte Analyser",
    "models": [
      "ST200"
    ],
    "department": "biochemistry",
    "category": "Electrolytes / ISE",
    "protocol": "text",
    "recommendedTransport": "serial",
    "transports": [
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 1500,
    "suppressedCodes": [],
    "codeMappings": {
      "Na": "NA",
      "K": "K",
      "Cl": "CL"
    },
    "notes": "THE UNIT THAT MIRRORS ITS PRINTER. Pick this one - not sensacore_electrolyte, which claims ASTM - when the analyser has no LIS or protocol menu and simply prints. Captured from an ST200 at ASR Hospitals 2026-09-01 on COM4 @ 9600 8-N-1 with DTR/RTS OFF; the raw bytes are committed in test/fixtures/sensacore-capture-20260901.txt. It sends its thermal-printer stream with ESC/POS escapes (ESC ! n) inline, one line per LF, and NO ETX. THE SLIP OPENS WITH RAW ELECTRODE MILLIVOLTS - 'Na = -16.68 mV' for the sample and again for the calibrator - which have the same shape as results and must never be r",
    "setupSteps": [
      {
        "en": "Nothing to set on the analyzer - the ST200 has no LIS or protocol menu. Whatever it prints, it also sends to the serial port.",
        "ar": "وصّل كابل السيريال (RS-232 أو محول USB) بجهاز الكمبيوتر واختر منفذ الـ COM الظاهر في فحص LabWise."
      },
      {
        "en": "Connect a straight RS-232 cable (2-2, 3-3, 5-5) from the analyzer to the PC's COM port or a USB-to-serial adapter. Screw BOTH ends down - a loose DB9 gives clean data at first and garbage later.",
        "ar": "اضبط إعدادات الجهاز على البروتوكول TEXT والسرعة 9600 (8-N-1)."
      },
      {
        "en": "Baud 9600, Data 8, Stop 1, Parity None. If the PC has more than one COM port, run tools/lis-serial-check.bat and type ALL - it listens on every port and reports which one carries the data.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Enter the sample number on the analyzer BEFORE running the sample. It prints PATIENT ID:0 when none is entered, and LabWise then holds the result at the desk for you to attach to a bill by hand.",
        "ar": "راجع إعدادات الاتصال: Enter the sample number on the analyzer BEFORE running the sample. It prints PATIENT ID:0 when none is entered, and LabWise then holds the result at the desk for you to attach to a bill by hand."
      },
      {
        "en": "Run one sample and confirm Na, K and Cl land in Result Entry. The millivolt block the analyzer prints first is instrument diagnostics and is deliberately not imported.",
        "ar": "راجع إعدادات الاتصال: Run one sample and confirm Na, K and Cl land in Result Entry. The millivolt block the analyzer prints first is instrument diagnostics and is deliberately not imported."
      }
    ]
  },
  {
    "id": "siemens",
    "vendor": "Siemens Healthineers",
    "displayName": "Siemens ADVIA / Atellica / Dimension",
    "models": [
      "ADVIA 360",
      "ADVIA 560",
      "ADVIA 2120i",
      "Atellica CH",
      "Atellica IM",
      "Dimension EXL",
      "Dimension RxL Max"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 6500,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "UREA": "UREA",
      "BUN": "BUN",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "ALT": "ALT",
      "AST": "AST",
      "GGT": "GGT",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CHOL": "CHOL",
      "TRIG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "CA": "CA_TOT",
      "PHOS": "PHOS",
      "MG": "MG",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "PLT": "PLT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "TSH": "TSH",
      "FT3": "FT3",
      "FT4": "FT4",
      "PSA": "PSA_TOT",
      "CEA": "CEA",
      "AFP": "AFP",
      "HBA1C": "HBA1C",
      "CRP": "CRP_QUANT",
      "VITD": "VIT_D",
      "VITB12": "VIT_B12",
      "FERR": "FERRITIN"
    },
    "notes": "Premium reference analyzers. HL7 v2.5 MLLP via Atellica Data Manager or CentraLink.",
    "setupSteps": [
      {
        "en": "Open the Atellica DM / CentraLink console",
        "ar": "افتح إعدادات Host / LIS على جهاز Siemens ADVIA / Atellica / Dimension واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Add new LIS Host. Protocol = HL7 v2.5 MLLP",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 6500 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Host IP = LabWise IP, Port = 6500",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Result Routing = Auto-release validated results",
        "ar": "راجع إعدادات الاتصال: Result Routing = Auto-release validated results"
      },
      {
        "en": "Save configuration and restart DM service",
        "ar": "راجع إعدادات الاتصال: Save configuration and restart DM service"
      }
    ]
  },
  {
    "id": "snibe",
    "vendor": "Snibe Diagnostic",
    "displayName": "Snibe MAGLUMI Series (CLIA)",
    "models": [
      "MAGLUMI 800",
      "MAGLUMI 1000",
      "MAGLUMI 2000",
      "MAGLUMI X3",
      "MAGLUMI X6",
      "MAGLUMI X8"
    ],
    "department": "endocrinology",
    "category": "Immunoassay / CLIA",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "TSH": "TSH",
      "FT3": "FT3",
      "FT4": "FT4",
      "T3": "TT3",
      "T4": "TT4",
      "HBSAG": "HBSAG",
      "ANTI-HBS": "ANTI_HBS",
      "ANTI-HCV": "HCV_AB",
      "HIV": "HIV_AB",
      "ANTI-HAV": "ANTI_HAV",
      "CA125": "CA_125",
      "CA199": "CA_199",
      "CA153": "CA_153",
      "CEA": "CEA",
      "AFP": "AFP",
      "PSA": "PSA_TOT",
      "FPSA": "PSA_FREE",
      "FERRITIN": "FERRITIN",
      "VITD": "VIT_D",
      "B12": "VIT_B12",
      "FOLATE": "FOLATE",
      "INSULIN": "INSULIN_FASTING",
      "C-PEPTIDE": "C_PEPTIDE",
      "CORTISOL": "CORTISOL_AM",
      "PROLACTIN": "PRL",
      "LH": "LH",
      "FSH": "FSH",
      "ESTRADIOL": "E2",
      "PROGESTERONE": "PROG",
      "TESTOSTERONE": "TESTO",
      "BETA-HCG": "BETA_HCG",
      "TROP-I": "TROP_I",
      "CKMB": "CK_MB",
      "MYOGLOBIN": "MYOGLOBIN",
      "NT-PROBNP": "PRO_BNP",
      "D-DIMER": "D_DIMER",
      "PCT": "PROCALCITONIN",
      "IL-6": "IL_6"
    },
    "notes": "CLIA immunoassay analyzer. HIGH reagent-waste risk on sleep-wake — substrate (Ablyte) is light-sensitive and ~50-80 ul flushes per wake cycle. LabWise keepalive keeps the link warm but the analyzer's mechanical sleep timer is INDEPENDENT — call Snibe service to disable Auto Sleep + Energy Saving in service mode for complete protection.",
    "setupSteps": [
      {
        "en": "On the MAGLUMI touchscreen, press Menu",
        "ar": "افتح إعدادات Host / LIS على جهاز Snibe MAGLUMI Series (CLIA) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Open Setup -> Communication -> LIS",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Set Protocol = HL7",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Set Server IP = the IP shown by LabWise",
        "ar": "راجع إعدادات الاتصال: Set Server IP = the IP shown by LabWise"
      },
      {
        "en": "Set Server Port = 5100",
        "ar": "راجع إعدادات الاتصال: Set Server Port = 5100"
      },
      {
        "en": "Set Send Mode = Auto (Real-time)",
        "ar": "راجع إعدادات الاتصال: Set Send Mode = Auto (Real-time)"
      },
      {
        "en": "Press Save and restart the analyzer once",
        "ar": "راجع إعدادات الاتصال: Press Save and restart the analyzer once"
      },
      {
        "en": "POWER MANAGEMENT (reagent-waste fix): Call Snibe service engineer — request: Service Mode -> System -> Auto Sleep = OFF, Energy Saving = OFF. Critical for CLIA reagent economy.",
        "ar": "راجع إعدادات الاتصال: POWER MANAGEMENT (reagent-waste fix): Call Snibe service engineer — request: Service Mode -> System -> Auto Sleep = OFF, Energy Saving = OFF. Critical for CLIA reagent economy."
      },
      {
        "en": "In LabWise: Analyzer Status -> Keepalive = 3 min (recommended). Per-wake cost = Rs 30 (calibrate from your actual substrate price).",
        "ar": "راجع إعدادات الاتصال: In LabWise: Analyzer Status -> Keepalive = 3 min (recommended). Per-wake cost = Rs 30 (calibrate from your actual substrate price)."
      }
    ]
  },
  {
    "id": "stago",
    "vendor": "Diagnostica Stago",
    "displayName": "Stago STA Series (Coagulation)",
    "models": [
      "STart 4",
      "STart Max",
      "STA Compact Max",
      "STA Satellite",
      "STA R Max"
    ],
    "department": "hematology",
    "category": "Coagulation",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 9103,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "PT": "INR",
      "INR": "INR",
      "TP": "INR",
      "APTT": "PTT",
      "TCK": "PTT",
      "FIB": "FIBRINOGEN",
      "FIBC": "FIBRINOGEN",
      "TT": "THROMBIN_TIME",
      "DDIMER": "D_DIMER",
      "DDI": "D_DIMER",
      "AT3": "ANTITHROMBIN_III",
      "PROTC": "PROTEIN_C",
      "PROTS": "PROTEIN_S",
      "FII": "FACTOR_II",
      "FV": "FACTOR_V",
      "FVII": "FACTOR_VII",
      "FVIII": "FACTOR_VIII",
      "FIX": "FACTOR_IX",
      "FX": "FACTOR_X"
    },
    "notes": "Diagnostica Stago coagulation analyzers — PT/INR, aPTT, fibrinogen, D-dimer, factor assays. STart 4 / STart Max are semi-automated bench tops common in mid-tier Indian labs (RS-232). STA Compact / R Max are fully automated and use LAN with ASTM E1394.",
    "setupSteps": [
      {
        "en": "On STA console open Configuration -> Host Communication",
        "ar": "افتح إعدادات Host / LIS على جهاز Stago STA Series (Coagulation) واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol = ASTM E1394 (Stago BCS format)",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 9103 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Connection = LAN (TCP/IP) — or RS-232 for STart 4 / Max",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Host IP = LabWise IP, Port = 9103",
        "ar": "راجع إعدادات الاتصال: Host IP = LabWise IP, Port = 9103"
      },
      {
        "en": "Result Transmission = Auto after Validation",
        "ar": "راجع إعدادات الاتصال: Result Transmission = Auto after Validation"
      },
      {
        "en": "Save and restart Host link",
        "ar": "راجع إعدادات الاتصال: Save and restart Host link"
      }
    ]
  },
  {
    "id": "sysmex",
    "vendor": "Sysmex",
    "displayName": "Sysmex XN / XP / KX Series",
    "models": [
      "XN-550",
      "XN-1000",
      "XN-L",
      "XP-100",
      "XP-300",
      "KX-21",
      "KX-21N",
      "pocH-100i"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 9100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "even"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW-SD": "RDW_SD",
      "RDW-CV": "RDW_CV",
      "PDW": "PDW",
      "MPV": "MPV",
      "P-LCR": "P_LCR",
      "NEUT#": "NEUT_ABS",
      "LYMPH#": "LYMPH_ABS",
      "MONO#": "MONO_ABS",
      "EO#": "EOS_ABS",
      "BASO#": "BASO_ABS",
      "NEUT%": "NEU_PCT",
      "LYMPH%": "LYM_PCT",
      "MONO%": "MON_PCT",
      "EO%": "EOS_PCT",
      "BASO%": "BAS_PCT",
      "IG#": "IG_ABS",
      "IG%": "IG_PCT",
      "NRBC#": "NRBC_ABS",
      "NRBC%": "NRBC_PCT"
    },
    "notes": "Newer XN series use HL7 v2.5 over TCP. Older KX-21 / pocH-100i are ASTM over serial — same JSON, transport switch only.",
    "setupSteps": [
      {
        "en": "On Sysmex IPU, open Settings -> Host Communication",
        "ar": "افتح إعدادات Host / LIS على جهاز Sysmex XN / XP / KX Series واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Output: Enable Host Transmission",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 9100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Protocol = HL7",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Connection Type = LAN (TCP/IP)",
        "ar": "راجع إعدادات الاتصال: Connection Type = LAN (TCP/IP)"
      },
      {
        "en": "Host IP = <PC_IP> (auto-filled by LabWise)",
        "ar": "راجع إعدادات الاتصال: Host IP = <PC_IP> (auto-filled by LabWise)"
      },
      {
        "en": "Port = 9100",
        "ar": "راجع إعدادات الاتصال: Port = 9100"
      },
      {
        "en": "Output Timing = Auto / After Validation",
        "ar": "راجع إعدادات الاتصال: Output Timing = Auto / After Validation"
      },
      {
        "en": "Apply and restart IPU",
        "ar": "راجع إعدادات الاتصال: Apply and restart IPU"
      }
    ]
  },
  {
    "id": "sysmex_ca",
    "vendor": "Sysmex",
    "displayName": "Sysmex CA-series (Coagulation)",
    "models": [
      "CA-500",
      "CA-600",
      "CA-660",
      "CA-1500",
      "CS-1600",
      "CS-2500",
      "CS-5100"
    ],
    "department": "hematology",
    "category": "Coagulation",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 9102,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "PT": "INR",
      "INR": "INR",
      "APTT": "PTT",
      "FIB": "FIBRINOGEN",
      "TT": "THROMBIN_TIME",
      "DDIMER": "D_DIMER",
      "AT3": "ANTITHROMBIN_III",
      "PROTC": "PROTEIN_C",
      "PROTS": "PROTEIN_S",
      "FACTORII": "FACTOR_II",
      "FACTORV": "FACTOR_V",
      "FACTORVII": "FACTOR_VII",
      "FACTORVIII": "FACTOR_VIII",
      "FACTORIX": "FACTOR_IX",
      "FACTORX": "FACTOR_X"
    },
    "notes": "Sysmex coagulation analyzers. PT/INR, aPTT, fibrinogen, D-dimer. ASTM E1394 over LAN. Newer CS-series share the IPU. Older CA-500/600 typically use RS-232 to the host PC.",
    "setupSteps": [
      {
        "en": "On the CA / CS console open Setup -> Host Comm",
        "ar": "افتح إعدادات Host / LIS على جهاز Sysmex CA-series (Coagulation) واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol = ASTM E1394",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 9102 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Connection = LAN (TCP/IP) — or RS-232 for CA-500/600",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Host IP = LabWise IP, Port = 9102",
        "ar": "راجع إعدادات الاتصال: Host IP = LabWise IP, Port = 9102"
      },
      {
        "en": "Output Mode = Auto after Validation",
        "ar": "راجع إعدادات الاتصال: Output Mode = Auto after Validation"
      },
      {
        "en": "Save and restart Host link",
        "ar": "راجع إعدادات الاتصال: Save and restart Host link"
      }
    ]
  },
  {
    "id": "sysmex_kx",
    "vendor": "Sysmex",
    "displayName": "Sysmex KX-21 / pocH-100i (Entry Hematology)",
    "models": [
      "KX-21",
      "KX-21N",
      "pocH-100i",
      "pocH-100iV Diff"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "astm",
    "recommendedTransport": "serial",
    "transports": [
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "even"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW-CV": "RDW_CV",
      "RDW-SD": "RDW_SD",
      "MPV": "MPV",
      "PDW": "PDW",
      "LYM%": "LYM_PCT",
      "MXD%": "MON_PCT",
      "NEUT%": "NEU_PCT",
      "LYM#": "LYMPH_ABS",
      "MXD#": "MXD_ABS",
      "NEUT#": "NEUT_ABS"
    },
    "notes": "Entry-level 3-part/diff. ASTM E1394 over serial. Requires RS-232 cable or USB-serial bridge.",
    "setupSteps": [
      {
        "en": "On KX-21 / pocH press Menu -> Settings -> Host",
        "ar": "وصّل كابل السيريال (RS-232 أو محول USB) بجهاز الكمبيوتر واختر منفذ الـ COM الظاهر في فحص LabWise."
      },
      {
        "en": "Enable Host Output",
        "ar": "اضبط إعدادات الجهاز على البروتوكول ASTM والسرعة 9600 (8-E-1)."
      },
      {
        "en": "Output Type = ASTM",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Baud = 9600, Parity = Even, Data = 8, Stop = 1",
        "ar": "راجع إعدادات الاتصال: Baud = 9600, Parity = Even, Data = 8, Stop = 1"
      },
      {
        "en": "Auto Output = ON",
        "ar": "راجع إعدادات الاتصال: Auto Output = ON"
      },
      {
        "en": "Connect serial cable to PC COM port (or USB-to-Serial adapter)",
        "ar": "راجع إعدادات الاتصال: Connect serial cable to PC COM port (or USB-to-Serial adapter)"
      }
    ]
  },
  {
    "id": "sysmex_xn",
    "vendor": "Sysmex",
    "displayName": "Sysmex XN Series (Hematology)",
    "models": [
      "XN-530",
      "XN-330",
      "XN-350",
      "XN-450",
      "XN-550",
      "XN-1000",
      "XN-L Series"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "auto",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 5000,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW-SD": "RDW_SD",
      "RDW-CV": "RDW_CV",
      "PDW": "PDW",
      "MPV": "MPV",
      "P-LCR": "P_LCR",
      "PCT": "PCT_PLATELETCRIT",
      "NEUT#": "NEUT_ABS",
      "LYMPH#": "LYMPH_ABS",
      "MONO#": "MONO_ABS",
      "EO#": "EOS_ABS",
      "BASO#": "BASO_ABS",
      "NEUT%": "NEU_PCT",
      "LYMPH%": "LYM_PCT",
      "MONO%": "MON_PCT",
      "EO%": "EOS_PCT",
      "BASO%": "BAS_PCT",
      "IG#": "IG_ABS",
      "IG%": "IG_PCT",
      "NRBC#": "NRBC_ABS",
      "NRBC%": "NRBC_PCT",
      "RET#": "RETIC_ABS",
      "RET%": "RETIC",
      "IRF": "IRF"
    },
    "notes": "Newer XN series use HL7 v2.5 over MLLP through the Sysmex IPU. Output configured per-rack or per-test.",
    "setupSteps": [
      {
        "en": "On the Sysmex IPU, open Settings -> Host Communication",
        "ar": "افتح إعدادات Host / LIS على جهاز Sysmex XN Series (Hematology) واختر البروتوكول AUTO عبر شبكة TCP/IP."
      },
      {
        "en": "Enable Host Transmission",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 9100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Protocol = HL7",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Connection Type = LAN (TCP/IP)",
        "ar": "راجع إعدادات الاتصال: Connection Type = LAN (TCP/IP)"
      },
      {
        "en": "Host IP = the IP shown by LabWise",
        "ar": "راجع إعدادات الاتصال: Host IP = the IP shown by LabWise"
      },
      {
        "en": "Port = 9100",
        "ar": "راجع إعدادات الاتصال: Port = 9100"
      },
      {
        "en": "Output Timing = Auto (After Validation)",
        "ar": "راجع إعدادات الاتصال: Output Timing = Auto (After Validation)"
      },
      {
        "en": "Apply settings and restart the IPU",
        "ar": "راجع إعدادات الاتصال: Apply settings and restart the IPU"
      }
    ]
  },
  {
    "id": "sysmex_xq",
    "vendor": "Sysmex",
    "displayName": "Sysmex XQ Series (3-part Hematology)",
    "models": [
      "XQ-320",
      "XQ-520"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 9105,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "even"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW-SD": "RDW-SD",
      "RDW-CV": "RDW_CV",
      "PDW": "PDW",
      "MPV": "MPV",
      "P-LCR": "P-LCR",
      "PCT": "PCT",
      "LYMPH%": "LYM_PCT",
      "MXD%": "MON_PCT",
      "NEUT%": "NEU_PCT",
      "LYMPH#": "LYMPH_ABS",
      "MXD#": "MXD_ABS",
      "NEUT#": "NEUT_ABS",
      "LYM%": "LYM_PCT",
      "LYM#": "LYMPH_ABS",
      "W-SCR": "LYM_PCT",
      "W-MCR": "MON_PCT",
      "W-LCR": "NEU_PCT",
      "W-SCC": "LYMPH_ABS",
      "W-MCC": "MXD_ABS",
      "W-LCC": "NEUT_ABS"
    },
    "notes": "3-part differential CBC, 21 parameters. Authored 2026-08-05 from the Sysmex Europe XQ-Series datasheet (ZE004287.EN.N.02/22): parameter list, and 'LIS / HIS (LAN port supports HL7 protocol)' with 2 LAN ports and 1 serial port. The unit runs Windows 10 IoT internally, so you configure the ANALYZER'S OWN PC, not a separate workstation. PROTOCOL: HL7 over the LAN port is what this profile targets and the datasheet calls it optional, so a unit may ship without it. Open LIS -> Raw Packets after the first run: a packet starting 'MSH|' is HL7 and correct; a packet starting 'H|\\^&' means the unit is e",
    "setupSteps": [
      {
        "en": "On the XQ touch screen open Menu -> Settings -> Host Computer (the XQ runs its own Windows PC inside, so this is the analyzer's own LIS setting)",
        "ar": "افتح إعدادات Host / LIS على جهاز Sysmex XQ Series (3-part Hematology) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Host Output = ON, Auto Output = ON (send after every run)",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 9105 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Communication mode = UNI-DIRECTIONAL. LabWise receives only and never answers a worklist query, so an analyzer left bi-directional waits for a reply that never comes and quietly stops sending.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Protocol = HL7. If the menu offers only ASTM, stop and tell LabWise support before going live — the parser is chosen by this setting.",
        "ar": "راجع إعدادات الاتصال: Protocol = HL7. If the menu offers only ASTM, stop and tell LabWise support before going live — the parser is chosen by this setting."
      },
      {
        "en": "Use a LAN port (the XQ has two). Host IP = this PC's IP, shown in LIS -> 1. Prepare PC. Host Port = 9105.",
        "ar": "راجع إعدادات الاتصال: Use a LAN port (the XQ has two). Host IP = this PC's IP, shown in LIS -> 1. Prepare PC. Host Port = 9105."
      },
      {
        "en": "Serial instead of LAN: Baud = 9600, Parity = Even, Data = 8, Stop = 1 on the single RS-232 port",
        "ar": "راجع إعدادات الاتصال: Serial instead of LAN: Baud = 9600, Parity = Even, Data = 8, Stop = 1 on the single RS-232 port"
      },
      {
        "en": "Scan the LabWise tube barcode with the XQ's hand-held 2D reader so Sample No. = the LabWise barcode — that is what binds the result to the patient",
        "ar": "راجع إعدادات الاتصال: Scan the LabWise tube barcode with the XQ's hand-held 2D reader so Sample No. = the LabWise barcode — that is what binds the result to the patient"
      },
      {
        "en": "Run one control, then open LIS -> Raw Packets to confirm bytes arrived and parsed",
        "ar": "راجع إعدادات الاتصال: Run one control, then open LIS -> Raw Packets to confirm bytes arrived and parsed"
      }
    ]
  },
  {
    "id": "thermo_fisher_access",
    "vendor": "Thermo Fisher Scientific",
    "displayName": "Thermo Fisher ACCESS / Kryptor Immunoassay",
    "models": [
      "ACCESS 2",
      "ACCESS Immunoassay System",
      "KRYPTOR compact PLUS",
      "KRYPTOR Gold",
      "Phadia 100",
      "Phadia 250"
    ],
    "department": "endocrinology",
    "category": "Immunoassay / CLIA",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "MLLP"
    ],
    "defaultTcpPort": 6000,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "TSH": "TSH",
      "FT3": "FT3",
      "FT4": "FT4",
      "LH": "LH",
      "FSH": "FSH",
      "PRL": "PRL",
      "TESTO": "TESTO",
      "E2": "E2",
      "HCG": "BETA_HCG",
      "AFP": "AFP",
      "CEA": "CEA",
      "PSA": "PSA_TOT",
      "FERR": "FERRITIN",
      "VitD": "VIT_D",
      "B12": "VIT_B12",
      "Cortisol": "CORTISOL_AM",
      "Insulin": "INSULIN_FASTING",
      "CRP": "CRP_QUANT",
      "PCT": "PCT"
    },
    "notes": "Premium immunoassay and allergy platform. HL7 v2.5.1 MLLP over TCP. Supports bidirectional worklist download and result upload. Phadia models add specific IgE allergy testing. Kryptor uses TRACE technology (time-resolved amplified cryptate emission).",
    "setupSteps": [
      {
        "en": "On the analyzer, go to Menu > LIS Setup.",
        "ar": "افتح إعدادات Host / LIS على جهاز Thermo Fisher ACCESS / Kryptor Immunoassay واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Set Protocol to HL7 and version to 2.5.1.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 6000 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Enter LabWise PC IP address in the Host IP field and set Port to 6000.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Enable Bidirectional mode so the analyzer can receive worklists and send results.",
        "ar": "راجع إعدادات الاتصال: Enable Bidirectional mode so the analyzer can receive worklists and send results."
      },
      {
        "en": "Save settings and restart the LIS interface. Verify connection in LabWise LIS Monitor.",
        "ar": "راجع إعدادات الاتصال: Save settings and restart the LIS interface. Verify connection in LabWise LIS Monitor."
      }
    ]
  },
  {
    "id": "thermo_fisher_celltac",
    "vendor": "Thermo Fisher Scientific",
    "displayName": "Thermo Fisher / Nihon Kohden CellTac CBC",
    "models": [
      "CellTac α MEK-6450",
      "CellTac G MEK-7300",
      "CellTac F MEK-8222"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "SERIAL",
      "TCP"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "NEU": "NEU",
      "LYM": "LYM",
      "MON": "MON",
      "EOS": "EOS",
      "BAS": "BAS",
      "NEU%": "NEU_PCT",
      "LYM%": "LYM_PCT",
      "MON%": "MON_PCT",
      "EOS%": "EOS_PCT",
      "BAS%": "BAS_PCT"
    },
    "notes": "Nihon Kohden OEM hematology analyser sold under the Thermo Fisher brand in select markets. ASTM E1394 protocol over RS-232 serial on older models; newer variants support TCP. 5-part differential CBC. MEK-6450 is 3-part; MEK-7300 and MEK-8222 are 5-part with optical differential.",
    "setupSteps": [
      {
        "en": "On the analyzer, press Menu > System Settings > Interface.",
        "ar": "افتح إعدادات Host / LIS على جهاز Thermo Fisher / Nihon Kohden CellTac CBC واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Set Communication to RS-232 (or LAN for TCP-capable models). Set Baud Rate to 9600, Data: 8, Stop: 1, Parity: None.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Set Output Protocol to ASTM E1394.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Connect the RS-232 cable from analyzer COM port to the LabWise PC serial port (or use USB-to-serial adapter).",
        "ar": "راجع إعدادات الاتصال: Connect the RS-232 cable from analyzer COM port to the LabWise PC serial port (or use USB-to-serial adapter)."
      },
      {
        "en": "In LabWise, add this analyzer and select the matching COM port. Run a test sample to verify results flow in.",
        "ar": "راجع إعدادات الاتصال: In LabWise, add this analyzer and select the matching COM port. Run a test sample to verify results flow in."
      }
    ]
  },
  {
    "id": "thermo_fisher_indiko",
    "vendor": "Thermo Fisher Scientific",
    "displayName": "Thermo Fisher Indiko / Konelab Clinical Chemistry",
    "models": [
      "Indiko",
      "Indiko Plus",
      "Arena 20XT",
      "Konelab 20XT",
      "Konelab 30i"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "MLLP"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "BUN": "BUN",
      "CRE": "CREAT",
      "UA": "URIC",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "ALT": "ALT",
      "AST": "AST",
      "ALP": "ALP",
      "GGT": "GGT",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CA": "CA_TOT",
      "MG": "MG",
      "PHOS": "PHOS",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "CO2": "ABG_TCO2",
      "AMYL": "AMYLASE",
      "LIP": "LIPASE"
    },
    "notes": "Thermo Fisher's clinical chemistry platform sold widely in India. The Indiko Plus and Konelab 30i are mid-throughput fully-automated biochemistry analysers. HL7 v2.3.1 MLLP over TCP. Bidirectional worklist and result transfer supported. Arena 20XT and Konelab 20XT are semi-automated predecessors sharing the same LIS interface.",
    "setupSteps": [
      {
        "en": "On the analyzer workstation, open System Settings > LIS Configuration.",
        "ar": "افتح إعدادات Host / LIS على جهاز Thermo Fisher Indiko / Konelab Clinical Chemistry واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Set Protocol to HL7 and HL7 Version to 2.3.1.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Enter LabWise PC IP in Host Address field and set Port to 5100.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Enable Bidirectional Query so the analyzer sends query requests and receives orders.",
        "ar": "راجع إعدادات الاتصال: Enable Bidirectional Query so the analyzer sends query requests and receives orders."
      },
      {
        "en": "Apply settings, restart LIS module, and test with a sample query from LabWise.",
        "ar": "راجع إعدادات الاتصال: Apply settings, restart LIS module, and test with a sample query from LabWise."
      }
    ]
  },
  {
    "id": "tulip_councell_3part",
    "vendor": "Tulip Diagnostics",
    "displayName": "Tulip CounCell 3-Part (Hematology)",
    "models": [
      "CounCell 23 Excel"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 5150,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW-CV": "RDW_CV",
      "RDW-SD": "RDW_SD",
      "MPV": "MPV",
      "PDW": "PDW",
      "PCT": "PCT_PLATELETCRIT",
      "P-LCC": "P_LCC",
      "P-LCR": "P_LCR",
      "Lym%": "LYM_PCT",
      "Mid%": "MON_PCT",
      "Gran%": "NEU_PCT",
      "Lym#": "LYMPH_ABS",
      "Mid#": "MID_ABS",
      "Gran#": "GRAN_ABS",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRAN%": "NEU_PCT",
      "GRA%": "NEU_PCT",
      "LYM#": "LYMPH_ABS",
      "MID#": "MID_ABS",
      "GRAN#": "GRAN_ABS",
      "GRA#": "GRAN_ABS"
    },
    "notes": "AUTHORED FROM THE MACHINE'S OWN USER MANUAL, PAGES 86-87 (the 'Setup > System Setup > Communication' screen), supplied by the owner 2026-09-13. Four things were READ there, not guessed. (1) THE PROTOCOL IS HL7. The screenshot on page 87 shows 'Comm. Protocol' set to HL7 - that settles a question the brochure could not, and a wrong guess here would have been SILENT in both directions (see test/lis_rayto_group_test.dart: neither parser throws on the other's bytes). (2) THE ANALYZER DIALS OUT. Its screen has 'LIS IP address' and 'LIS port' boxes, so LabWise is the SERVER: it binds this port and w",
    "setupSteps": [
      {
        "en": "On the CounCell screen, log in as Admin and go to Setup > System Setup > Communication (manual page 86).",
        "ar": "افتح إعدادات Host / LIS على جهاز Tulip CounCell 3-Part (Hematology) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Network Device: Device Name = Wired. Then fill the analyzer's OWN IP Address, Subnet Mask and Default Gateway for your lab LAN.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5150 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Comm. Protocol = HL7. This machine's own manual shows HL7 in that pull-down; do not pick anything else.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "LIS IP address = the IP LabWise shows on the analyzer card. LIS port = 5150.",
        "ar": "راجع إعدادات الاتصال: LIS IP address = the IP LabWise shows on the analyzer card. LIS port = 5150."
      },
      {
        "en": "Tick ACK Synchronous Transmission and leave ACK Timeout at 10 seconds. LabWise replies with an HL7 ACK to every message, so the analyzer will see its results confirmed.",
        "ar": "راجع إعدادات الاتصال: Tick ACK Synchronous Transmission and leave ACK Timeout at 10 seconds. LabWise replies with an HL7 ACK to every message, so the analyzer will see its results confirmed."
      },
      {
        "en": "Tick Auto Comm. (send after every sample) and Auto Retransmit (re-send anything the ACK did not confirm).",
        "ar": "راجع إعدادات الاتصال: Tick Auto Comm. (send after every sample) and Auto Retransmit (re-send anything the ACK did not confirm)."
      },
      {
        "en": "LEAVE 'Auto Fetch Info From LIS' UNTICKED. LabWise analyzer link is one-way - it reads results and never sends back a worklist - so the analyzer would wait for an answer that never comes.",
        "ar": "راجع إعدادات الاتصال: LEAVE 'Auto Fetch Info From LIS' UNTICKED. LabWise analyzer link is one-way - it reads results and never sends back a worklist - so the analyzer would wait for an answer that never comes."
      },
      {
        "en": "Leave 'Transmit as Print Bitmap Data' UNTICKED - that sends a picture of the printout instead of readable results.",
        "ar": "راجع إعدادات الاتصال: Leave 'Transmit as Print Bitmap Data' UNTICKED - that sends a picture of the printout instead of readable results."
      },
      {
        "en": "Histogram Transmission Mode = Bitmap if you want the WBC/RBC/PLT histograms on the LabWise report; set it to 'Not to be transmitted' if you do not.",
        "ar": "راجع إعدادات الاتصال: Histogram Transmission Mode = Bitmap if you want the WBC/RBC/PLT histograms on the LabWise report; set it to 'Not to be transmitted' if you do not."
      },
      {
        "en": "Save, then run one sample and open LIS > Raw Packets in LabWise. An 'MSH|' line means the link is right; nothing at all usually means the LIS IP or port is wrong, or a firewall is blocking port 5150.",
        "ar": "راجع إعدادات الاتصال: Save, then run one sample and open LIS > Raw Packets in LabWise. An 'MSH|' line means the link is right; nothing at all usually means the LIS IP or port is wrong, or a firewall is blocking port 5150."
      }
    ]
  },
  {
    "id": "tulip_councell_5part",
    "vendor": "Tulip Diagnostics",
    "displayName": "Tulip CounCell 5-Part (Hematology)",
    "models": [
      "CounCell 23 Plus",
      "CounCell Penta 2.0"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 5151,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW-CV": "RDW_CV",
      "RDW-SD": "RDW_SD",
      "MPV": "MPV",
      "PDW": "PDW",
      "PCT": "PCT_PLATELETCRIT",
      "P-LCC": "P_LCC",
      "P-LCR": "P_LCR",
      "Neu%": "NEU_PCT",
      "Lym%": "LYM_PCT",
      "Mon%": "MON_PCT",
      "Eos%": "EOS_PCT",
      "Bas%": "BAS_PCT",
      "Neu#": "NEUT_ABS",
      "Lym#": "LYMPH_ABS",
      "Mon#": "MONO_ABS",
      "Eos#": "EOS_ABS",
      "Bas#": "BASO_ABS",
      "NEUT%": "NEU_PCT",
      "LYM%": "LYM_PCT",
      "LYMPH%": "LYM_PCT",
      "MONO%": "MON_PCT",
      "EO%": "EOS_PCT",
      "BASO%": "BAS_PCT",
      "NEUT#": "NEUT_ABS",
      "LYM#": "LYMPH_ABS",
      "LYMPH#": "LYMPH_ABS",
      "MONO#": "MONO_ABS",
      "EO#": "EOS_ABS",
      "BASO#": "BASO_ABS"
    },
    "notes": "TASK PENDING - THIS ROW IS THE 3-PART'S MANUAL APPLIED TO ITS 5-PART SIBLING, AND THE SIBLING'S OWN COMMUNICATION PAGE HAS NOT BEEN READ. What IS evidence: the CounCell 23 Excel manual pages 86-87 (Comm. Protocol = HL7, LIS IP + LIS port, ACK Synchronous Transmission, Auto Fetch Info From LIS) and Coral Clinical Systems' published specification for the Penta 2.0 - tri-angle laser scatter flow cytometry for the 5-part differential, impedance for RBC and PLT, cyanide-free HGB, 3 reagents, 60 samples/hour, the same 10.4-inch software. What is INFERRED: that the 5-part unit's Communication screen ",
    "setupSteps": [
      {
        "en": "On the analyzer, log in as Admin and go to Setup > System Setup > Communication.",
        "ar": "افتح إعدادات Host / LIS على جهاز Tulip CounCell 5-Part (Hematology) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Network Device: Device Name = Wired. Fill the analyzer's own IP Address, Subnet Mask and Default Gateway for your lab LAN.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5151 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Comm. Protocol = HL7. IF THIS MACHINE'S PULL-DOWN HAS NO HL7, STOP AND SAY SO - this row was written from the 3-part CounCell's manual and that is the one thing it assumes.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "LIS IP address = the IP LabWise shows on the analyzer card. LIS port = 5151.",
        "ar": "راجع إعدادات الاتصال: LIS IP address = the IP LabWise shows on the analyzer card. LIS port = 5151."
      },
      {
        "en": "Tick ACK Synchronous Transmission (timeout 10 s) and Auto Comm.; LabWise ACKs every HL7 message it receives.",
        "ar": "راجع إعدادات الاتصال: Tick ACK Synchronous Transmission (timeout 10 s) and Auto Comm.; LabWise ACKs every HL7 message it receives."
      },
      {
        "en": "LEAVE 'Auto Fetch Info From LIS' UNTICKED - LabWise link is one-way and never answers a worklist query.",
        "ar": "راجع إعدادات الاتصال: LEAVE 'Auto Fetch Info From LIS' UNTICKED - LabWise link is one-way and never answers a worklist query."
      },
      {
        "en": "Leave 'Transmit as Print Bitmap Data' unticked. Histogram / scattergram mode = Bitmap if you want the graphs on the report.",
        "ar": "راجع إعدادات الاتصال: Leave 'Transmit as Print Bitmap Data' unticked. Histogram / scattergram mode = Bitmap if you want the graphs on the report."
      },
      {
        "en": "Save, run one sample, then open LIS > Raw Packets. 'MSH|' on the first line means HL7 is right. If nothing arrives at all, check the LIS IP, the port and the firewall BEFORE changing the protocol - a wrong protocol and a wrong port look identical from here.",
        "ar": "راجع إعدادات الاتصال: Save, run one sample, then open LIS > Raw Packets. 'MSH|' on the first line means HL7 is right. If nothing arrives at all, check the LIS IP, the port and the firewall BEFORE changing the protocol - a wrong protocol and a wrong port look identical from here."
      },
      {
        "en": "Five-part check: the first report must show Neutrophils, Lymphocytes, Monocytes, Eosinophils and Basophils. If it shows Mid instead, you have picked the 3-part row (CounCell 23 Excel) by mistake.",
        "ar": "راجع إعدادات الاتصال: Five-part check: the first report must show Neutrophils, Lymphocytes, Monocytes, Eosinophils and Basophils. If it shows Mid instead, you have picked the 3-part row (CounCell 23 Excel) by mistake."
      }
    ]
  },
  {
    "id": "u120_smart",
    "vendor": "U120 Smart",
    "displayName": "U120 Smart Urine Strip Analyser",
    "models": [
      "U120 Smart"
    ],
    "department": "microbiology",
    "category": "Urinalysis",
    "protocol": "text",
    "recommendedTransport": "serial",
    "transports": [
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 1500,
    "suppressedCodes": [],
    "codeMappings": {
      "LEU": "U_PUS",
      "NIT": "U_NIT",
      "URO": "U_URO",
      "PRO": "U_ALB",
      "PH": "ABG_PH",
      "BLO": "U_RBC",
      "SG": "U_SG",
      "KET": "U_ACET",
      "BIL": "U_BIL",
      "GLU": "U_GLU"
    },
    "notes": "Urine strip analyser, captured on COM3 at ASR Hospitals 2026-09-01 @ 9600 8-N-1 DTR/RTS OFF; the raw bytes are committed in test/fixtures/u120-capture-20260901.txt. NOT the same machine as urit_urine.json: this one does NOT speak ASTM. It mirrors its printed slip to RS-232 as whitespace-separated ASCII wrapped STX ... ETX, one pad per LINE, and a code arrives prefixed with '*' when the pad is abnormal - verified on the capture, where *BIL was the ONE starred pad on a slip that read '-' or '+-' everywhere else. EACH PAD LINE IS 'CODE  <symbol>  <value>  <unit>': the symbol is the semi-quantitat",
    "setupSteps": [
      {
        "en": "Nothing to set on the analyzer if it is already printing - the serial port mirrors whatever the printer gets. If it has a Communication menu, set Baud 9600, Data 8, Stop 1, Parity None.",
        "ar": "وصّل كابل السيريال (RS-232 أو محول USB) بجهاز الكمبيوتر واختر منفذ الـ COM الظاهر في فحص LabWise."
      },
      {
        "en": "Connect the RS-232 cable from the analyzer to the PC's COM port or a USB-to-serial adapter. Screw BOTH ends down - a loose DB9 gives clean data at first and garbage later.",
        "ar": "اضبط إعدادات الجهاز على البروتوكول TEXT والسرعة 9600 (8-N-1)."
      },
      {
        "en": "In LabWise pick the COM port the cable is actually on. If unsure, run tools/lis-serial-check.bat and type ALL; it listens on every port and reports which one carries clean data.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Run ONE strip and open Analyzer Records > Raw Packets. Check the sample number matches what the analyzer printed, and that every pad on the slip has a value in LabWise. Send that raw packet to support so the parser can be pinned against real bytes.",
        "ar": "راجع إعدادات الاتصال: Run ONE strip and open Analyzer Records > Raw Packets. Check the sample number matches what the analyzer printed, and that every pad on the slip has a value in LabWise. Send that raw packet to support so the parser can be pinned against real bytes."
      }
    ]
  },
  {
    "id": "unicorn",
    "vendor": "Unicorn",
    "displayName": "Unicorn CBC (Hematology)",
    "models": [
      "Unicorn CBC",
      "Unicorn 3-Part Hematology",
      "Unicorn 5-Part Hematology"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW": "RDW_CV",
      "RDW-CV": "RDW_CV",
      "RDW-SD": "RDW_SD",
      "MPV": "MPV",
      "PDW": "PDW",
      "PCT": "PCT_PLATELETCRIT",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRA%": "NEU_PCT",
      "GRAN%": "NEU_PCT",
      "LYM#": "LYMPH_ABS",
      "MID#": "MID_ABS",
      "GRA#": "GRAN_ABS",
      "GRAN#": "GRAN_ABS",
      "NEUT%": "NEU_PCT",
      "LYMPH%": "LYM_PCT",
      "MONO%": "MON_PCT",
      "EO%": "EOS_PCT",
      "BASO%": "BAS_PCT",
      "NEUT#": "NEUT_ABS",
      "LYMPH#": "LYMPH_ABS",
      "MONO#": "MONO_ABS",
      "EO#": "EOS_ABS",
      "BASO#": "BASO_ABS"
    },
    "notes": "Rebadged Chinese OEM CBC (commonly Genrui / Dirui lineage) sold under the Unicorn brand. HL7 v2.3.1 over MLLP on TCP port 5100. Covers both 3-part (LYM/MID/GRAN) and 5-part (NEUT/LYMPH/MONO/EO/BASO) result codes; the auto-mapping wizard fills any gaps on the first sample.",
    "setupSteps": [
      {
        "en": "On the analyzer, open Setup -> Communication (Host/LIS settings).",
        "ar": "افتح إعدادات Host / LIS على جهاز Unicorn CBC (Hematology) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Communication = Network, Protocol = HL7.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Host/Server IP = the IP shown by LabWise; Port = 5100.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Enable Auto Communicate / Auto-Send; turn OFF 'Transmit as Bitmap' if present.",
        "ar": "راجع إعدادات الاتصال: Enable Auto Communicate / Auto-Send; turn OFF 'Transmit as Bitmap' if present."
      },
      {
        "en": "Save and restart the analyzer's LIS connection, then run a sample.",
        "ar": "راجع إعدادات الاتصال: Save and restart the analyzer's LIS connection, then run a sample."
      }
    ]
  },
  {
    "id": "urit_biochem",
    "vendor": "URIT Medical",
    "displayName": "URIT Biochemistry Analyzers",
    "models": [
      "8021A",
      "8030",
      "8210",
      "8280"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5010,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "UREA": "UREA",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "ALT": "ALT",
      "AST": "AST",
      "GGT": "GGT",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "CA": "CA_TOT",
      "PHOS": "PHOS",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "AMY": "AMYLASE",
      "LIP": "LIPASE",
      "CK": "TOTAL_CK",
      "LDH": "LDH"
    },
    "notes": "Fully automated biochemistry. ASTM E1394 over TCP or serial. MEDIUM-HIGH reagent-waste risk — lamp warm-up cycle on wake flushes ~1.5 ml reagent. Internal mechanical idle timer is short (15-20 min), so aggressive keepalive (1 min) is recommended in addition to the analyzer-side Idle Sleep = Disable.",
    "setupSteps": [
      {
        "en": "On URIT biochem, open Service -> Comm Settings",
        "ar": "افتح إعدادات Host / LIS على جهاز URIT Biochemistry Analyzers واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Mode = ASTM, Direction = Bi-directional",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5010 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Network = LAN, IP = LabWise IP",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Port = 5010",
        "ar": "راجع إعدادات الاتصال: Port = 5010"
      },
      {
        "en": "Auto-send Result = Yes",
        "ar": "راجع إعدادات الاتصال: Auto-send Result = Yes"
      },
      {
        "en": "Save and restart",
        "ar": "راجع إعدادات الاتصال: Save and restart"
      },
      {
        "en": "POWER MANAGEMENT (reagent-waste fix): Service -> System -> Power Management -> Idle Sleep = Disable.",
        "ar": "راجع إعدادات الاتصال: POWER MANAGEMENT (reagent-waste fix): Service -> System -> Power Management -> Idle Sleep = Disable."
      },
      {
        "en": "In LabWise: Analyzer Status -> Keepalive = 1 min (aggressive, URIT's internal timer is short). Per-wake cost = Rs 12 (calibrate from lamp-flush reagent volume).",
        "ar": "راجع إعدادات الاتصال: In LabWise: Analyzer Status -> Keepalive = 1 min (aggressive, URIT's internal timer is short). Per-wake cost = Rs 12 (calibrate from lamp-flush reagent volume)."
      }
    ]
  },
  {
    "id": "urit_hema",
    "vendor": "URIT Medical",
    "displayName": "URIT 3-part / 5-part Hematology",
    "models": [
      "BF-7200",
      "U-3300",
      "BF-6500",
      "BC-2800Vet",
      "5160",
      "5500"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 5000,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW-CV": "RDW_CV",
      "MPV": "MPV",
      "PDW": "PDW",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRA%": "NEU_PCT",
      "LYM#": "LYMPH_ABS",
      "MID#": "MID_ABS",
      "GRA#": "GRAN_ABS",
      "NEUT%": "NEU_PCT",
      "MONO%": "MON_PCT",
      "EO%": "EOS_PCT",
      "BASO%": "BAS_PCT"
    },
    "notes": "Affordable Chinese 3-part / 5-part hematology. HL7 v2.3.1 over MLLP on LAN models; ASTM over serial on older units. MEDIUM reagent-waste risk on sleep-wake — diluent/cleanser prime cycle. Aggressive keepalive (1 min) recommended.",
    "setupSteps": [
      {
        "en": "On URIT screen press Setup -> Comm -> LIS",
        "ar": "افتح إعدادات Host / LIS على جهاز URIT 3-part / 5-part Hematology واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol = HL7 v2.3.1",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5000 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Network = LAN",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Host IP = the IP shown by LabWise",
        "ar": "راجع إعدادات الاتصال: Host IP = the IP shown by LabWise"
      },
      {
        "en": "Host Port = 5000",
        "ar": "راجع إعدادات الاتصال: Host Port = 5000"
      },
      {
        "en": "Auto-Send = ON",
        "ar": "راجع إعدادات الاتصال: Auto-Send = ON"
      },
      {
        "en": "Save and restart",
        "ar": "راجع إعدادات الاتصال: Save and restart"
      },
      {
        "en": "POWER MANAGEMENT (reagent-waste fix): Service -> Power -> Idle Sleep = Disable.",
        "ar": "راجع إعدادات الاتصال: POWER MANAGEMENT (reagent-waste fix): Service -> Power -> Idle Sleep = Disable."
      },
      {
        "en": "In LabWise: Analyzer Status -> Keepalive = 1 min. Per-wake cost = Rs 8 (diluent flush cost).",
        "ar": "راجع إعدادات الاتصال: In LabWise: Analyzer Status -> Keepalive = 1 min. Per-wake cost = Rs 8 (diluent flush cost)."
      }
    ]
  },
  {
    "id": "urit_urine",
    "vendor": "URIT Medical",
    "displayName": "URIT Urine Chemistry Analyser",
    "models": [
      "URIT-1600",
      "URIT-500B",
      "URIT-50",
      "URIT-31",
      "URIT-10"
    ],
    "department": "microbiology",
    "category": "Urinalysis",
    "protocol": "astm",
    "recommendedTransport": "tcp_server",
    "transports": [
      "SERIAL",
      "TCP"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "U_GLU",
      "PRO": "U_ALB",
      "BIL": "U_BIL",
      "URO": "U_URO",
      "PH": "U_PH",
      "BLD": "U_RBC",
      "KET": "U_ACET",
      "NIT": "U_NIT",
      "LEU": "U_PUS",
      "SG": "U_SG",
      "VC": "URO_VC",
      "CR": "URO_CR"
    },
    "notes": "URIT Medical urine chemistry strip analyser. Older models (URIT-10, URIT-31, URIT-50) use ASTM E1394 via RS-232 serial. Newer high-throughput models (URIT-500B, URIT-1600) support both ASTM serial and HL7 MLLP over LAN. Widely sold in Indian labs for routine urine analysis.",
    "setupSteps": [
      {
        "en": "On the analyzer, press Menu > Communication.",
        "ar": "افتح إعدادات Host / LIS على جهاز URIT Urine Chemistry Analyser واختر البروتوكول ASTM عبر شبكة TCP/IP."
      },
      {
        "en": "Set LIS to ON and Protocol to ASTM.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Set Baud Rate to 9600, Data Bits: 8, Stop Bits: 1, Parity: None.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "For LAN-capable models (URIT-500B/1600), alternatively set Protocol to HL7 and enter LabWise PC IP with Port 5100.",
        "ar": "راجع إعدادات الاتصال: For LAN-capable models (URIT-500B/1600), alternatively set Protocol to HL7 and enter LabWise PC IP with Port 5100."
      },
      {
        "en": "Save settings and run a urine strip to confirm results transfer to LabWise.",
        "ar": "راجع إعدادات الاتصال: Save settings and run a urine strip to confirm results transfer to LabWise."
      }
    ]
  },
  {
    "id": "Wondfo Biotech",
    "vendor": "Wondfo Biotech",
    "displayName": "Wondfo Finecare FIA Series",
    "models": [
      "Finecare FIA Meter Plus",
      "Finecare FIA II",
      "Finecare FS-113",
      "Finecare FS-205"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 6200,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "CRP": "CRP_QUANT",
      "HSCRP": "CRP_HS",
      "PCT": "PROCALCITONIN",
      "VITD": "VIT_D",
      "HBA1C": "HBA1C",
      "TROP-I": "TROP_I",
      "NT-PROBNP": "PRO_BNP",
      "D-DIMER": "D_DIMER",
      "BETA-HCG": "BETA_HCG",
      "TSH": "TSH",
      "FT3": "FT3",
      "FT4": "FT4",
      "FERRITIN": "FERRITIN",
      "MICROALB": "MICROALB"
    },
    "notes": "Point-of-care fluorescence immunoassay. HL7 v2.3.1 MLLP via LAN dongle.",
    "setupSteps": [
      {
        "en": "On Finecare press Settings -> LIS",
        "ar": "افتح إعدادات Host / LIS على جهاز Wondfo Finecare FIA Series واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Mode = HL7",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 6200 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Host IP = LabWise IP, Port = 6200",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto Upload = ON",
        "ar": "راجع إعدادات الاتصال: Auto Upload = ON"
      },
      {
        "en": "Save",
        "ar": "راجع إعدادات الاتصال: Save"
      }
    ]
  },
  {
    "id": "wondfo_accre8",
    "vendor": "Wondfo Biotech",
    "displayName": "Wondfo Accre Blood Gas + Electrolyte Analyser",
    "models": [
      "Accre 8",
      "Accre 8C",
      "Accre 9",
      "Accre TRE"
    ],
    "department": "endocrinology",
    "category": "Electrolytes / ISE",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "MLLP"
    ],
    "defaultTcpPort": 5500,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "PH": "ABG_PH",
      "PCO2": "ABG_PCO2",
      "PO2": "ABG_PO2",
      "HCO3": "ABG_HCO3",
      "BE": "ABG_BE",
      "SO2": "ABG_SO2",
      "LAC": "LAC",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "CA": "CA_TOT",
      "GLU": "RBS",
      "HCT": "HCT",
      "HGB": "HGB"
    },
    "notes": "POCT blood gas and electrolyte analyser from Wondfo Biotech. Used in ICU, emergency, and critical care settings. HL7 v2.3.1 MLLP over LAN. Measures full blood gas panel plus co-oximetry, electrolytes, lactate, and glucose. Accre 9 adds extended metabolite panel. Bidirectional LIS supported.",
    "setupSteps": [
      {
        "en": "On the analyzer touchscreen, go to Settings > LIS.",
        "ar": "افتح إعدادات Host / LIS على جهاز Wondfo Accre Blood Gas + Electrolyte Analyser واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Set Protocol to HL7.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5500 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Enter LabWise PC IP address in the Host IP field and set Port to 5500.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Set Enable to YES and save the configuration.",
        "ar": "راجع إعدادات الاتصال: Set Enable to YES and save the configuration."
      },
      {
        "en": "Verify LAN cable is connected to the hospital/lab network. Test with an emergency blood gas sample.",
        "ar": "راجع إعدادات الاتصال: Verify LAN cable is connected to the hospital/lab network. Test with an emergency blood gas sample."
      }
    ]
  },
  {
    "id": "zybio_exc",
    "vendor": "Zybio",
    "displayName": "Zybio EXC Series (Biochemistry)",
    "models": [
      "EXC 200",
      "EXC 220",
      "EXC 400",
      "EXC 610",
      "EXC710"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 6110,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "RBS",
      "UREA": "UREA",
      "BUN": "BUN",
      "CREA": "CREAT",
      "URIC": "URIC",
      "TBIL": "T_BIL",
      "DBIL": "D_BIL",
      "ALT": "ALT",
      "AST": "AST",
      "GGT": "GGT",
      "ALP": "ALP",
      "TP": "T_PROT",
      "ALB": "ALB",
      "CHOL": "CHOL",
      "TG": "TRIG",
      "HDL": "HDL",
      "LDL": "LDL",
      "CA": "CA_TOT",
      "PHOS": "PHOS",
      "NA": "NA",
      "K": "K",
      "CL": "CL",
      "AMY": "AMYLASE",
      "LIP": "LIPASE",
      "CK": "TOTAL_CK",
      "LDH": "LDH",
      "HBA1C": "HBA1C",
      "CRP": "CRP_QUANT"
    },
    "notes": "Fully automated biochemistry. HL7 v2.3.1 MLLP. Bidirectional. LOW-MEDIUM reagent-waste risk on sleep-wake. Standard 3 min keepalive recommended.",
    "setupSteps": [
      {
        "en": "On EXC analyzer, open Utility -> Communication",
        "ar": "افتح إعدادات Host / LIS على جهاز Zybio EXC Series (Biochemistry) واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol = HL7 v2.3.1",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 6110 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Host IP = LabWise IP, Port = 6110",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto-send = Enable",
        "ar": "راجع إعدادات الاتصال: Auto-send = Enable"
      },
      {
        "en": "Save and reboot",
        "ar": "راجع إعدادات الاتصال: Save and reboot"
      },
      {
        "en": "In LabWise: Analyzer Status -> Keepalive = 3 min. Per-wake cost = Rs 6.",
        "ar": "راجع إعدادات الاتصال: In LabWise: Analyzer Status -> Keepalive = 3 min. Per-wake cost = Rs 6."
      }
    ]
  },
  {
    "id": "zybio_rna_dna",
    "vendor": "Zybio",
    "displayName": "Zybio EXM Nucleic Acid Extraction Workstation",
    "models": [
      "EXM 3000",
      "EXM 6000",
      "EXM 48",
      "ZYB-NE96"
    ],
    "department": "biochemistry",
    "category": "Clinical Chemistry",
    "protocol": "auto",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP"
    ],
    "defaultTcpPort": 8080,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "SARS_COV2": "SARS2_PCR",
      "HBV_DNA": "HBV_DNA",
      "HCV_RNA": "HCV_RNA",
      "HIV_RNA": "HIV_RNA",
      "MTB": "MTB_PCR"
    },
    "notes": "Automated nucleic acid extraction workstation from Zybio. Uses a proprietary TCP/IP protocol for sample tracking and result export to LIS middleware. EXM 6000 handles 96 samples per run; EXM 3000 handles 32. Typically paired with Zybio or third-party real-time PCR systems. Requires LabWise middleware or NAT gateway configuration for result import.",
    "setupSteps": [
      {
        "en": "On the analyzer workstation software, go to System > Network.",
        "ar": "افتح إعدادات Host / LIS على جهاز Zybio EXM Nucleic Acid Extraction Workstation واختر البروتوكول AUTO عبر شبكة TCP/IP."
      },
      {
        "en": "Enter LabWise PC IP address in the LIS IP field.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 8080 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Set Port to 8080 and Protocol to TCP.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Set Enable to YES and save network settings.",
        "ar": "راجع إعدادات الاتصال: Set Enable to YES and save network settings."
      },
      {
        "en": "Ensure LabWise middleware listener is running on port 8080. Run an extraction batch and confirm sample tracking data flows to LabWise.",
        "ar": "راجع إعدادات الاتصال: Ensure LabWise middleware listener is running on port 8080. Run an extraction batch and confirm sample tracking data flows to LabWise."
      }
    ]
  },
  {
    "id": "zybio_urine",
    "vendor": "Zybio",
    "displayName": "Zybio H-Series Urine Chemistry / Sediment Analyser",
    "models": [
      "H-800",
      "H-500",
      "H-300U",
      "ZYB-UC100"
    ],
    "department": "microbiology",
    "category": "Urinalysis",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "MLLP"
    ],
    "defaultTcpPort": 5100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [],
    "codeMappings": {
      "GLU": "U_GLU",
      "PRO": "U_ALB",
      "BIL": "U_BIL",
      "URO": "U_URO",
      "PH": "U_PH",
      "BLD": "U_RBC",
      "KET": "U_ACET",
      "NIT": "U_NIT",
      "LEU": "U_PUS",
      "SG": "U_SG"
    },
    "notes": "Zybio H-series urine chemistry and sediment analyser. HL7 v2.3.1 MLLP over LAN. H-800 pairs strip reader with automated digital sediment microscopy. H-500 is a mid-throughput strip reader. ZYB-UC100 is an entry-level unit. Bidirectional LIS with worklist query support.",
    "setupSteps": [
      {
        "en": "On the analyzer, go to System > LIS Setup.",
        "ar": "افتح إعدادات Host / LIS على جهاز Zybio H-Series Urine Chemistry / Sediment Analyser واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Set Enable to YES and Protocol to HL7.",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 5100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Enter LabWise PC IP address in Host IP field and set Port to 5100.",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Enable bidirectional mode for sample query and result upload.",
        "ar": "راجع إعدادات الاتصال: Enable bidirectional mode for sample query and result upload."
      },
      {
        "en": "Save settings and run a test urine sample to verify results appear in LabWise.",
        "ar": "راجع إعدادات الاتصال: Save settings and run a test urine sample to verify results appear in LabWise."
      }
    ]
  },
  {
    "id": "zybio_z3",
    "vendor": "Zybio",
    "displayName": "Zybio Z3 / Z6 / Z50 Hematology",
    "models": [
      "Z3",
      "Z3 CRP",
      "Z6",
      "Z50",
      "Z50 CRP"
    ],
    "department": "hematology",
    "category": "Hematology (CBC)",
    "protocol": "hl7",
    "recommendedTransport": "tcp_server",
    "transports": [
      "TCP",
      "SERIAL"
    ],
    "defaultTcpPort": 6100,
    "serial": {
      "baud": 9600,
      "dataBits": 8,
      "stopBits": 1,
      "parity": "none"
    },
    "sampleIdField": "AUTO",
    "strictBarcodeOnly": false,
    "frameIdleMs": 650,
    "suppressedCodes": [
      "11001",
      "11002",
      "26477-0",
      "13046-8",
      "31525-0",
      "04001",
      "03001",
      "03002",
      "03003",
      "01001",
      "09001"
    ],
    "codeMappings": {
      "12003": "PCT_PLATELETCRIT",
      "WBC": "WBC",
      "RBC": "RBC",
      "HGB": "HGB",
      "HCT": "HCT",
      "MCV": "MCV",
      "MCH": "MCH",
      "MCHC": "MCHC",
      "PLT": "PLT",
      "RDW-CV": "RDW_CV",
      "MPV": "MPV",
      "PDW": "PDW",
      "LYM%": "LYM_PCT",
      "MID%": "MON_PCT",
      "GRA%": "NEU_PCT",
      "LYM#": "LYMPH_ABS",
      "MID#": "MID_ABS",
      "GRA#": "GRAN_ABS",
      "6790-2": "WBC",
      "789-8": "RBC",
      "718-7": "HGB",
      "4544-3": "HCT",
      "787-2": "MCV",
      "785-6": "MCH",
      "786-4": "MCHC",
      "788-0": "RDW_CV",
      "22000-5": "RDW_SD",
      "777-3": "PLT",
      "33623-1": "MPV",
      "33207-3": "PDW",
      "35167-7": "P_LCC",
      "49386-7": "P_LCR",
      "751-8": "NEUT_ABS",
      "731-0": "LYMPH_ABS",
      "742-7": "MONO_ABS",
      "711-2": "EOS_ABS",
      "704-7": "BASO_ABS",
      "770-8": "NEU_PCT",
      "736-9": "LYM_PCT",
      "5905-5": "MON_PCT",
      "713-8": "EOS_PCT",
      "706-2": "BAS_PCT"
    },
    "notes": "Compact 3-part / 5-part hematology. Pure HL7 v2.3.1 over MLLP, LAN preferred, serial supported on older Z3. LOW reagent-waste risk — design uses cuvette-reusable / lamp-on-demand. Standard 3 min keepalive is sufficient; no vendor service intervention typically needed.",
    "setupSteps": [
      {
        "en": "On Zybio Z3 press Menu -> Setup -> LIS",
        "ar": "افتح إعدادات Host / LIS على جهاز Zybio Z3 / Z6 / Z50 Hematology واختر البروتوكول HL7 عبر شبكة TCP/IP."
      },
      {
        "en": "Protocol = HL7",
        "ar": "اكتب IP الكمبيوتر (المعروض في خطوة 1. تجهيز الكمبيوتر) وبورت 6100 وفعّل الإرسال التلقائي (Uni-directional) واحفظ."
      },
      {
        "en": "Host IP = LabWise IP, Port = 6100",
        "ar": "امسح باركود LabWise على الأنبوبة ليتسجل في خانة رقم العينة للربط التلقائي بالمريض."
      },
      {
        "en": "Auto-transmit = ON",
        "ar": "راجع إعدادات الاتصال: Auto-transmit = ON"
      },
      {
        "en": "Save",
        "ar": "راجع إعدادات الاتصال: Save"
      },
      {
        "en": "In LabWise: Analyzer Status -> Keepalive = 3 min (default is fine). Per-wake cost = Rs 4 (Zybio is reagent-efficient).",
        "ar": "راجع إعدادات الاتصال: In LabWise: Analyzer Status -> Keepalive = 3 min (default is fine). Per-wake cost = Rs 4 (Zybio is reagent-efficient)."
      }
    ]
  }
];

export function findCatalogProfileById(id?: string | null): AnalyzerProfileTemplate | undefined {
  if (!id) return undefined;
  return UNIVERSAL_ANALYZER_CATALOG.find((p) => p.id === id);
}

export function matchCatalogProfilesForPort(port: number): AnalyzerProfileTemplate[] {
  return UNIVERSAL_ANALYZER_CATALOG.filter((p) => p.defaultTcpPort === port);
}
