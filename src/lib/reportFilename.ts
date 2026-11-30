export function buildSafeReportPdfFilename(
  orderNumber: string,
  patientName: string
): string {
  const safePatient = (patientName || 'Patient')
    .replace(/[\/\\:*?"<>|]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  return `El-Obour-Lab-${orderNumber}-${safePatient}.pdf`;
}
