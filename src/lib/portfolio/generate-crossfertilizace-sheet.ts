import { formatCrossDateTime } from '@/lib/crossfertilizations/rows';
import { CROSS_KIND_LABELS, type CrossRow } from '@/lib/crossfertilizations/types';

import { getStyle, textCell } from './sheet-xml';
import type { PortfolioCrossRow } from './types';

export const CROSS_SHEET_NAME = 'Crossfertilizace';

/** Table rows of the official template (row 8 is the header). */
const DATA_START_ROW = 9;
const DATA_END_ROW = 30;
export const CROSS_SHEET_CAPACITY = DATA_END_ROW - DATA_START_ROW + 1;

/** Sheet columns in order, B–I. */
const COLUMNS = [
  ['B', 'kind'],
  ['C', 'team'],
  ['D', 'dateTime'],
  ['E', 'coach'],
  ['F', 'topic'],
  ['G', 'goal'],
  ['H', 'takeaway'],
  ['I', 'learningContract'],
] as const satisfies readonly (readonly [string, keyof PortfolioCrossRow])[];

/** Crosses from the Crossy module as sheet rows, oldest first so numbering follows the study. */
export function toPortfolioCrossRows(rows: CrossRow[]): PortfolioCrossRow[] {
  return [...rows]
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .map((row) => ({
      kind: CROSS_KIND_LABELS[row.kind],
      team: row.hostTeam ?? '',
      dateTime: formatCrossDateTime(row.startsAt, row.endsAt),
      coach: row.coach ?? '',
      topic: row.topic ?? '',
      goal: row.goal ?? '',
      takeaway: row.takeaway ?? '',
      learningContract: row.learningContractLink ?? '',
    }));
}

/**
 * Rewrites the whole Crossfertilizace table (rows 9–30) with the given crosses.
 * Rows past the template's capacity are dropped; the caller reports them.
 * Everything outside the table stays untouched.
 */
export function patchCrossfertilizaceSheetXml(xml: string, rows: PortfolioCrossRow[]): string {
  const dateStr = new Date().toLocaleDateString('cs-CZ', { day: '2-digit', month: '2-digit', year: 'numeric' });
  // `[^/>]*` keeps a self-closing `<row r="1" .../>` from swallowing the next row.
  const banner = `<row r="1"$1><c r="B1" t="inlineStr"><is><t>Vyplněno automaticky z Tappky · ${dateStr}</t></is></c></row>`;
  xml = xml.replace(/<row r="1"([^/>]*)(?:\/>|>[\s\S]*?<\/row>)/, banner);

  for (let rowNum = DATA_START_ROW; rowNum <= DATA_END_ROW; rowNum++) {
    const rowRegex = new RegExp(`<row r="${rowNum}"([^>]*)>[\\s\\S]*?</row>`);
    const match = xml.match(rowRegex);
    if (!match) continue;

    const [orig, attrs] = match;
    const index = rowNum - DATA_START_ROW;
    const data = rows[index];
    const cells = COLUMNS.map(([col, field]) =>
      textCell(`${col}${rowNum}`, getStyle(orig, col, rowNum), data?.[field] ?? ''),
    );

    const newRow =
      `<row r="${rowNum}"${attrs}>` +
      `<c r="A${rowNum}" s="${getStyle(orig, 'A', rowNum)}"><v>${index + 1}</v></c>` +
      cells.join('') +
      `</row>`;
    xml = xml.replace(rowRegex, () => newRow);
  }

  return xml;
}
