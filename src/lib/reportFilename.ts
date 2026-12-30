function stripUnsafeFilenameChars(raw: string): string {
  return raw
    .replace(/[\x00-\x1f\x7f]/g, '')
    .replace(/[\/\\:*?"<>|]/g, '')
    .replace(/\.\.+/g, '.')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/^\.+/, '');
}

export function buildSafeReportPdfFilename(
  orderNumber: string,
  patientName: string
): string {
  const safeOrder = stripUnsafeFilenameChars(orderNumber || 'ORDER').replace(/[^a-zA-Z0-9_-]/g, '') || 'ORDER';
  const safePatient = stripUnsafeFilenameChars(patientName || 'Patient').slice(0, 80) || 'Patient';
  return `El-Obour-Lab-${safeOrder}-${safePatient}.pdf`;
}

export function sanitizeUploadedPdfFilename(
  rawFilename: string,
  fallbackFilename: string
): string {
  const base = rawFilename.split(/[\/\\]/).pop() || '';
  const withoutExt = base.replace(/\.pdf$/i, '');
  const cleaned = stripUnsafeFilenameChars(withoutExt)
    .replace(/[^a-zA-Z0-9._\u0600-\u06FF-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 100)
    .replace(/^[.-]+|[.-]+$/g, '');
  if (!cleaned) return fallbackFilename;
  return `${cleaned}.pdf`;
}
