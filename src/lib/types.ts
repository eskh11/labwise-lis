export type Role = 'admin' | 'doctor' | 'technician' | 'receptionist';

export interface User {
  id: string;
  username: string;
  fullName: string;
  fullNameAr?: string | null;
  role: Role;
  isActive: boolean;
}

export interface Patient {
  id: string;
  patientCode: string;
  name: string;
  nameAr?: string | null;
  ageYears?: number | null;
  ageValue?: number | null;
  ageUnit?: string | null;
  gender: 'male' | 'female';
  phone?: string | null;
  nationalId?: string | null;
  bloodGroup?: string | null;
  notes?: string | null;
  createdAt: string | Date;
}

export interface TestItem {
  id: string;
  code: string;
  name: string;
  nameAr?: string | null;
  unit?: string | null;
  resultType: string;
  price: number;
  selectOptions?: string[] | null;
  defaultValues?: string | null;
  referenceRanges?: {
    gender: string;
    lowValue?: number | null;
    highValue?: number | null;
    displayText: string;
  }[];
}

export interface TestCategory {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  department: string;
  reportTitle: string;
  sortOrder: number;
  tests: TestItem[];
}

export interface OrderItem {
  id: string;
  orderNumber: string;
  patientId: string;
  patient: Patient;
  status: 'registered' | 'in_progress' | 'completed' | 'verified' | 'delivered' | 'cancelled';
  priority: 'routine' | 'urgent' | 'stat';
  totalAmount: number;
  paidAmount: number;
  paymentStatus: 'unpaid' | 'partial' | 'paid';
  createdAt: string | Date;
  orderTests: {
    id: string;
    categoryId: string;
    category: TestCategory;
    status: string;
  }[];
  testResults: {
    id: string;
    testDefinitionId: string;
    testDefinition: {
      code: string;
      name: string;
      unit?: string | null;
    };
    resultValue: string;
    flag: string;
  }[];
}

export interface AnalyzerMessage {
  id: string;
  analyzerName: 'Cobas c311' | 'Cobas e411' | 'Sysmex XN-550' | 'Celltac G MEK-9100' | 'Tosoh HbA1c' | 'GEM Premier ABG';
  sampleBarcode?: string;
  status: 'received' | 'matched' | 'error';
  timestamp: string | Date;
  results: {
    testCode: string;
    value: string | number;
    unit?: string;
    flag?: string;
  }[];
}
