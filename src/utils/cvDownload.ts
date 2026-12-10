/**
 * Pure utilities for Founder CV PDF filename normalization and validation.
 */

export function isPdfFileCandidate(file: { name?: string; type?: string }): boolean {
  const mime = (file.type || '').trim().toLowerCase();
  const name = (file.name || '').trim().toLowerCase();
  if (mime === 'application/pdf') return true;
  if ((!mime || mime === 'application/octet-stream') && name.endsWith('.pdf')) return true;
  return false;
}

export function normalizeCvFilename(rawName?: string | null, founderName?: string): string {
  const cleanedRaw = (rawName || '')
    .trim()
    .replace(/^.*[\\/]/, '')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  if (cleanedRaw) {
    const withPdf = cleanedRaw.toLowerCase().endsWith('.pdf')
      ? cleanedRaw
      : `${cleanedRaw}.pdf`;
    return withPdf.slice(0, 180);
  }

  const fallbackStem = (founderName || 'CV')
    .replace(/\([^)]*\)/g, '')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  return `${fallbackStem || 'Founder'}-CV.pdf`;
}
