import { describe, expect, it } from 'vitest';

import { ISSUE_TITLE_MAX_LENGTH, buildIssueTitle } from './title';

describe('buildIssueTitle', () => {
  it('uses the first line verbatim', () => {
    expect(buildIssueTitle('Přidejte tmavý režim')).toBe('Přidejte tmavý režim');
  });

  it('skips empty leading lines', () => {
    expect(buildIssueTitle('\n\n  Až potom\nzbytek')).toBe('Až potom');
  });

  it('strips common markdown markers', () => {
    expect(buildIssueTitle('## Nadpis')).toBe('Nadpis');
    expect(buildIssueTitle('> citace')).toBe('citace');
    expect(buildIssueTitle('- položka')).toBe('položka');
    expect(buildIssueTitle('1. položka')).toBe('položka');
    expect(buildIssueTitle('**tučně** a `kód`')).toBe('tučně a kód');
  });

  it('collapses inner whitespace', () => {
    expect(buildIssueTitle('příliš    mnoho     mezer')).toBe('příliš mnoho mezer');
  });

  it('truncates long titles at a word boundary', () => {
    const title = buildIssueTitle(
      'Tohle je opravdu velmi dlouhý nadpis, který rozhodně přesahuje limit sedmdesáti dvou znaků',
    );

    expect([...title].length).toBeLessThanOrEqual(ISSUE_TITLE_MAX_LENGTH);
    expect(title.endsWith('…')).toBe(true);
    expect(title).not.toContain('  ');
  });

  it('falls back when the note has no usable text', () => {
    expect(buildIssueTitle('   \n\n  ')).toBe('Zpětná vazba z Tappky');
  });
});
