import { describe, expect, it } from 'vitest';

import {
  FEEDBACK_ISSUE_FOOTER,
  buildImageMarkdown,
  composeFeedbackBody,
  normalizeFeedbackMarkdown,
} from './content';

const IMG = 'https://x.supabase.co/storage/v1/object/public/images/feedback/p1/a.png';

describe('normalizeFeedbackMarkdown', () => {
  it('unquotes our issue body, drops the footer and the repeated title', () => {
    const body = `> Tmavý režim\n>\n> Večer to **svítí**.\n\n${FEEDBACK_ISSUE_FOOTER}`;

    expect(normalizeFeedbackMarkdown(body, 'Tmavý režim')).toBe('Večer to **svítí**.');
  });

  it('keeps markdown of team-written issues intact', () => {
    const body = '## Popis\n**Původní znění:**\n> citace\n\n- bod';

    expect(normalizeFeedbackMarkdown(body, 'Jiný titulek')).toBe(body);
  });

  it('turns GitHub <img> tags into markdown images and drops HTML comments', () => {
    const body = '<!-- šablona -->\nPodívej:\n<img width="300" alt="x" src="https://github.com/user-attachments/assets/abc">';

    expect(normalizeFeedbackMarkdown(body)).toBe('Podívej:\n![](https://github.com/user-attachments/assets/abc)');
  });

  it('collapses extra blank lines', () => {
    expect(normalizeFeedbackMarkdown('a\n\n\n\nb')).toBe('a\n\nb');
  });
});

describe('composeFeedbackBody', () => {
  it('joins title, details and screenshots', () => {
    expect(composeFeedbackBody(' Tmavý režim ', ' Večer to svítí. ', [IMG])).toBe(
      `Tmavý režim\n\nVečer to svítí.\n\n![Snímek 1](${IMG})`,
    );
  });

  it('skips empty parts and round-trips through the normalizer', () => {
    expect(composeFeedbackBody('Tmavý režim', '', [])).toBe('Tmavý režim');
    expect(normalizeFeedbackMarkdown(composeFeedbackBody('Titulek', 'Detail', [IMG]), 'Titulek')).toBe(
      `Detail\n\n![Snímek 1](${IMG})`,
    );
  });
});

describe('buildImageMarkdown', () => {
  it('numbers the screenshots', () => {
    expect(buildImageMarkdown(['a', 'b'])).toBe('![Snímek 1](a)\n![Snímek 2](b)');
  });
});
