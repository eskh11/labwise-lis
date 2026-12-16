import React from 'react';

export interface HistoryOrderRecord {
  id: string;
  orderNumber: string;
  createdAt: string | Date;
  testResults: Array<{
    testDefinitionId: string;
    resultValue: string;
    testDefinition?: {
      id: string;
      code: string;
      name: string;
    };
  }>;
}

interface ReportHistoryTableProps {
  currentTests: Array<{ id: string; code: string; name: string }>;
  historyOrders: HistoryOrderRecord[];
  maxColumns?: number;
}

function shortTestLabel(code: string, name: string): string {
  const c = String(code || '').toUpperCase();
  const map: Record<string, string> = {
    FBG: 'FBG',
    PPBG: 'PPBG',
    RBS: 'RBS',
    HBA1C: 'HbA1c',
    HGB: 'Hgb',
    WBC: 'WBC',
    PLT: 'PLT',
    ALT: 'SGPT',
    AST: 'SGOT',
    CREAT: 'Creat',
    UREA: 'Urea',
    URIC: 'Uric A.',
    CHOL: 'Chol',
    TRIG: 'TG',
    HDL: 'HDL',
    LDL: 'LDL',
    TSH: 'TSH',
    FT3: 'FT3',
    FT4: 'FT4',
  };
  if (map[c]) return map[c];
  return name.length > 10 ? name.slice(0, 10) : name;
}

function formatHistoryDate(d: string | Date): string {
  try {
    return new Date(d).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).replace(/ /g, '-');
  } catch {
    return String(d);
  }
}

export default function ReportHistoryTable({
  currentTests,
  historyOrders,
  maxColumns = 8,
}: ReportHistoryTableProps) {
  if (!historyOrders || historyOrders.length === 0 || !currentTests || currentTests.length === 0) {
    return null;
  }

  // Keep only tests that actually appeared in at least one prior visit
  const matchedColumns = currentTests
    .filter((ct) =>
      historyOrders.some((ho) =>
        ho.testResults?.some((tr) => tr.testDefinitionId === ct.id && tr.resultValue?.trim())
      )
    )
    .slice(0, maxColumns);

  if (matchedColumns.length === 0) return null;

  const matchingVisits = historyOrders
    .filter((ho) =>
      matchedColumns.some((mc) =>
        ho.testResults?.some((tr) => tr.testDefinitionId === mc.id && tr.resultValue?.trim())
      )
    )
    .slice(0, 10);

  if (matchingVisits.length === 0) return null;

  return (
    <div
      data-pdf-atom="true"
      className="report-row-keep pt-4 print:pt-2.5 border-t border-slate-200 space-y-1.5"
      dir="ltr"
    >
      <div className="inline-block bg-slate-800 text-white text-[11.5px] font-bold px-3 py-0.5 rounded-t tracking-wide">
        Patient History In Our Lab.
      </div>
      <div className="overflow-x-auto">
        <table className="w-full max-w-2xl border-collapse text-[12px] print:text-[11.5px]">
          <thead>
            <tr className="bg-slate-200/90 text-slate-900 border-b border-slate-400">
              <th className="py-1.5 px-2 text-left font-bold border-r border-slate-300 w-28">Date</th>
              {matchedColumns.map((col) => (
                <th
                  key={col.id}
                  className="py-1.5 px-2 text-center font-bold border-r border-slate-300 last:border-r-0"
                >
                  {shortTestLabel(col.code, col.name)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 border border-slate-300">
            {matchingVisits.map((visit) => (
              <tr key={visit.id} className="hover:bg-slate-50">
                <td className="py-1 px-2 font-mono font-semibold text-slate-700 border-r border-slate-200 whitespace-nowrap">
                  {formatHistoryDate(visit.createdAt)}
                </td>
                {matchedColumns.map((col) => {
                  const hit = visit.testResults?.find((tr) => tr.testDefinitionId === col.id);
                  return (
                    <td
                      key={col.id}
                      className="py-1 px-2 text-center font-mono font-bold text-slate-900 border-r border-slate-200 last:border-r-0"
                    >
                      {hit?.resultValue?.trim() || ''}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
