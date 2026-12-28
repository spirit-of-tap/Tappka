import type JSZip from 'jszip';

/** Escapes text for use inside worksheet XML. */
export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** The style index of a cell in a row's XML, so rewritten cells keep the template formatting. */
export function getStyle(rowXml: string, col: string, rowNum: number): string {
  const m = rowXml.match(new RegExp(`<c r="${col}${rowNum}"[^>]*s="(\\d+)"[^>]*>`));
  return m?.[1] ?? '0';
}

/** An inline-string cell, or a styled empty cell when there is no text. */
export function textCell(ref: string, style: string, text: string): string {
  return text
    ? `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${esc(text)}</t></is></c>`
    : `<c r="${ref}" s="${style}"/>`;
}

/** Path of a worksheet inside the xlsx ZIP (e.g. `xl/worksheets/sheet5.xml`), or null if the sheet is missing. */
export async function resolveSheetPath(zip: JSZip, sheetName: string): Promise<string | null> {
  const wbXml = await zip.file('xl/workbook.xml')?.async('string');
  const wbRelsXml = await zip.file('xl/_rels/workbook.xml.rels')?.async('string');
  if (!wbXml || !wbRelsXml) return null;

  const name = esc(sheetName);
  const rid =
    wbXml.match(new RegExp(`name="${name}"[^>]*r:id="([^"]+)"`))?.[1] ??
    wbXml.match(new RegExp(`r:id="([^"]+)"[^>]*name="${name}"`))?.[1];
  if (!rid) return null;

  const target = wbRelsXml.match(new RegExp(`Id="${rid}"[^>]*Target="([^"]+)"`))?.[1];
  if (!target) return null;

  const path = target.startsWith('/') ? target.slice(1) : `xl/${target}`;
  return zip.file(path) ? path : null;
}
