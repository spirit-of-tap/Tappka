import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { FeedbackBoard } from '@/components/feedback/feedback-board';
import type { FeedbackCard } from '@/lib/feedback/cards';
import type { FeedbackWithAuthor } from '@/lib/feedback/types';

const fetchSpy = vi.spyOn(globalThis, 'fetch');

beforeEach(() => {
  fetchSpy.mockReset();
});

const NOW = '2026-11-23T12:00:00.000Z';
const ISSUE_URL = 'https://github.com/spirit-of-tap/Tappka/issues/1';

function okJson(body: unknown): Response {
  return { ok: true, json: async () => body } as Response;
}

function note(overrides: Partial<FeedbackWithAuthor> = {}): FeedbackWithAuthor {
  return {
    id: 'n1',
    author_profile_id: 'p1',
    body: 'Nový nápad',
    resolved_at: null,
    created_by_profile_id: 'p1',
    updated_by_profile_id: 'p1',
    github_issue_number: null,
    github_issue_url: null,
    created_at: '2026-11-23T11:00:00.000Z',
    updated_at: '2026-11-23T11:00:00.000Z',
    author: { id: 'p1', name: 'Jan', picture: null, role: 'student' },
    ...overrides,
  };
}

function card(overrides: Partial<FeedbackCard> = {}): FeedbackCard {
  return {
    id: 'issue:1',
    issueNumber: 1,
    noteId: null,
    title: 'Přidejte tmavý režim',
    body: '',
    stage: 'idea',
    isBug: false,
    isCommunity: true,
    isMine: false,
    issueUrl: ISSUE_URL,
    createdAt: '2026-11-01T10:00:00.000Z',
    closedAt: null,
    comments: 0,
    author: null,
    owner: null,
    ...overrides,
  };
}

function renderBoard(cards: FeedbackCard[], options: { isAdmin?: boolean } = {}) {
  return render(
    <FeedbackBoard initialCards={cards} viewerProfileId="p1" isAdmin={options.isAdmin ?? false} nowIso={NOW} />,
  );
}

function itemTitles(): string[] {
  return within(screen.getByRole('list', { name: 'Seznam nápadů' }))
    .getAllByRole('article')
    .map((article) => within(article).getByRole('heading').textContent ?? '');
}

describe('FeedbackBoard', () => {
  it('lists open items newest first with their kind, and finished ones under Hotovo', async () => {
    renderBoard([
      card({ id: 'issue:1', issueNumber: 1, title: 'Starší', createdAt: '2026-10-01T00:00:00Z' }),
      card({ id: 'issue:2', issueNumber: 2, title: 'Novější chyba', isBug: true, createdAt: '2026-11-10T00:00:00Z' }),
      card({ id: 'issue:3', issueNumber: 3, title: 'Hotová věc', stage: 'done', closedAt: '2026-11-20T00:00:00Z' }),
    ]);

    expect(itemTitles()).toEqual(['Novější chyba', 'Starší']);
    expect(screen.getAllByText('Chyba', { selector: '.sr-only' })).toHaveLength(1);

    await userEvent.click(screen.getByRole('tab', { name: /Hotovo/ }));
    expect(itemTitles()).toEqual(['Hotová věc']);
  });

  it('spells out the stage instead of an unlabeled track', () => {
    renderBoard([card({ stage: 'in_progress' })]);

    expect(screen.getByText('Pracujeme na tom')).toBeInTheDocument();
  });

  it('shows the owner avatar on the right of the card and in the detail', async () => {
    fetchSpy.mockResolvedValueOnce(okJson({ data: [] }));
    renderBoard([
      card({ owner: { name: 'Kulový Honza', picture: 'https://avatars.githubusercontent.com/u/9' } }),
    ]);

    const row = screen.getByTitle('Kulový Honza');
    expect(row).toBeInTheDocument();
    expect(within(row).getByText('KH')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Přidejte tmavý režim' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Kulový Honza, /)).toBeInTheDocument();
  });

  it('renders no avatar when the card has no owner', () => {
    renderBoard([card({ owner: null })]);

    expect(screen.queryByTitle('Kulový Honza')).not.toBeInTheDocument();
    expect(document.querySelector('[data-slot="avatar"]')).not.toBeInTheDocument();
  });

  it('shows the viewer’s own ideas under Moje with an empty state otherwise', async () => {
    renderBoard([card({ title: 'Cizí nápad' })]);

    await userEvent.click(screen.getByRole('tab', { name: /Moje/ }));

    expect(screen.queryByText('Cizí nápad')).not.toBeInTheDocument();
    expect(screen.getByText(/Zatím jsi nic nenapsal:a/)).toBeInTheDocument();
  });

  it('mentions ideas from people shipped in the last 30 days', () => {
    renderBoard([card({ id: 'issue:5', stage: 'done', closedAt: '2026-11-20T00:00:00Z' })]);

    expect(screen.getByText(/Za 30 dní hotovo/)).toHaveTextContent('1 nápad');
  });

  it('renders issue markdown in the detail', async () => {
    fetchSpy.mockResolvedValueOnce(okJson({ data: [] }));
    renderBoard([card({ body: '## Popis\n\nTo je **důležité**.' })]);

    await userEvent.click(screen.getByRole('button', { name: 'Přidejte tmavý režim' }));
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByRole('heading', { name: 'Popis' })).toBeInTheDocument();
    expect(within(dialog).getByText('důležité').tagName).toBe('STRONG');
  });

  it('expands the composer on typing, posts the idea and shows it under Moje', async () => {
    fetchSpy.mockResolvedValueOnce(
      okJson({ data: note({ body: 'Tmavý režim\n\nVečer to svítí.', github_issue_number: 9, github_issue_url: ISSUE_URL }) }),
    );
    renderBoard([]);
    expect(screen.queryByLabelText('Podrobnosti')).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Co by Tappce pomohlo'), 'Tmavý režim');
    await userEvent.type(screen.getByLabelText('Podrobnosti'), 'Večer to svítí.');
    await userEvent.click(screen.getByRole('radio', { name: /Chyba/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Odeslat' }));

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Tmavý režim' })).toBeInTheDocument());
    expect(JSON.parse(fetchSpy.mock.calls[0][1]?.body as string)).toEqual({
      title: 'Tmavý režim',
      details: 'Večer to svítí.',
      kind: 'bug',
      imageKeys: [],
    });
    expect(screen.getByRole('tab', { name: /Moje/, selected: true })).toBeInTheDocument();
    expect(screen.getByText('Od tebe')).toBeInTheDocument();
    expect(screen.getByLabelText('Co by Tappce pomohlo')).toHaveValue('');
  });

  it('keeps submit disabled until there is a title', () => {
    renderBoard([]);

    expect(screen.getByRole('button', { name: 'Odeslat' })).toBeDisabled();
  });

  it('opens the detail with the GitHub discussion and highlights the team', async () => {
    fetchSpy.mockResolvedValueOnce(
      okJson({
        data: [
          {
            id: 1,
            body: 'Dáváme do plánu.',
            author: 'kulo',
            avatarUrl: null,
            isTeam: true,
            createdAt: '2026-11-22T10:00:00Z',
            url: '',
          },
        ],
      }),
    );
    renderBoard([card({ comments: 1 })]);

    await userEvent.click(screen.getByRole('button', { name: 'Přidejte tmavý režim' }));

    const dialog = await screen.findByRole('dialog');
    expect(fetchSpy).toHaveBeenCalledWith('/api/feedback/issues/1/comments', expect.anything());
    expect(await within(dialog).findByText('Dáváme do plánu.')).toBeInTheDocument();
    expect(within(dialog).getByText('Tým Tappky')).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: /Otevřít na GitHubu/ })).toHaveAttribute('href', ISSUE_URL);
  });

  it('lets the author delete their note while the issue card stays', async () => {
    fetchSpy.mockResolvedValueOnce(okJson({ data: [] }));
    fetchSpy.mockResolvedValueOnce(okJson({ success: true }));
    renderBoard([card({ noteId: 'n1', isMine: true, author: note().author })]);

    await userEvent.click(screen.getByRole('button', { name: 'Přidejte tmavý režim' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: /Smazat poznámku/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Smazat' }));

    await waitFor(() => expect(fetchSpy).toHaveBeenCalledWith('/api/feedback/n1', { method: 'DELETE' }));
    await waitFor(() => expect(screen.queryByText('Od tebe')).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Přidejte tmavý režim' })).toBeInTheDocument();
  });

  it('hides delete for other people’s ideas', async () => {
    fetchSpy.mockResolvedValueOnce(okJson({ data: [] }));
    renderBoard([card({ noteId: 'n1', author: note().author })]);

    await userEvent.click(screen.getByRole('button', { name: 'Přidejte tmavý režim' }));
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).queryByRole('button', { name: /Smazat poznámku/ })).not.toBeInTheDocument();
  });
});
