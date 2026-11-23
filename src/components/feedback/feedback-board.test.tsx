import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FeedbackBoard } from '@/components/feedback/feedback-board';
import type { FeedbackCard } from '@/lib/feedback/cards';
import type { FeedbackWithAuthor } from '@/lib/feedback/types';

const fetchSpy = vi.spyOn(globalThis, 'fetch');

beforeEach(() => {
  fetchSpy.mockReset();
  // The tab choice is persisted, so reset it between tests.
  window.localStorage.clear();
});

const ISSUE_URL = 'https://github.com/spirit-of-tap/Tappka/issues/5';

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
    created_at: '2026-07-09T10:00:00.000Z',
    updated_at: '2026-07-09T10:00:00.000Z',
    author: { id: 'p1', name: 'Jan', picture: null, role: 'student' },
    ...overrides,
  };
}

function card(overrides: Partial<FeedbackCard> = {}): FeedbackCard {
  return {
    id: 'issue:1',
    noteId: null,
    title: 'Přidejte tmavý režim',
    body: '',
    progress: 'idea',
    issueUrl: ISSUE_URL,
    createdAt: '2026-07-09T10:00:00.000Z',
    comments: 0,
    author: null,
    ...overrides,
  };
}

describe('FeedbackBoard', () => {
  it('renders active cards and the form', () => {
    render(<FeedbackBoard initialActive={[card()]} initialDone={[]} isAdmin={false} />);
    expect(screen.getByText('Přidejte tmavý režim')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Odeslat/i })).toBeInTheDocument();
  });

  it('shows empty state when there are no active cards', () => {
    render(<FeedbackBoard initialActive={[]} initialDone={[]} isAdmin={false} />);
    expect(screen.getByText(/Zatím tu není žádná zpětná vazba/i)).toBeInTheDocument();
  });

  it('lists finished issues in the Hotovo tab', async () => {
    render(
      <FeedbackBoard
        initialActive={[]}
        initialDone={[card({ title: 'Hotový nápad', progress: 'done' })]}
        isAdmin={false}
      />,
    );

    await userEvent.click(screen.getByRole('tab', { name: /Hotovo/i }));
    expect(await screen.findByText('Hotový nápad')).toBeInTheDocument();
  });

  it('shows a new note as Nápad with its issue link', async () => {
    const created = note({
      body: 'Nový nápad',
      github_issue_number: 5,
      github_issue_url: ISSUE_URL,
    });
    fetchSpy.mockResolvedValueOnce({ ok: true, json: async () => ({ data: created }) } as Response);

    render(<FeedbackBoard initialActive={[]} initialDone={[]} isAdmin={false} />);
    await userEvent.type(screen.getByRole('textbox'), 'Nový nápad');
    await userEvent.click(screen.getByRole('button', { name: /Odeslat/i }));

    await waitFor(() => expect(screen.getByText('Nový nápad')).toBeInTheDocument());
    expect(screen.getByText('Nápad')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Otevřít na GitHubu/i })).toHaveAttribute(
      'href',
      ISSUE_URL,
    );
  });

  it('shows Bez issue when the note got no issue', async () => {
    const created = note({ body: 'Nápad bez issue' });
    fetchSpy.mockResolvedValueOnce({ ok: true, json: async () => ({ data: created }) } as Response);

    render(<FeedbackBoard initialActive={[]} initialDone={[]} isAdmin={false} />);
    await userEvent.type(screen.getByRole('textbox'), 'Nápad bez issue');
    await userEvent.click(screen.getByRole('button', { name: /Odeslat/i }));

    await waitFor(() => expect(screen.getByText('Nápad bez issue')).toBeInTheDocument());
    expect(screen.getByText('Bez issue')).toBeInTheDocument();
  });

  it('keeps the issue card when its note is deleted, only dropping the attribution', async () => {
    fetchSpy.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) } as Response);

    render(
      <FeedbackBoard
        initialActive={[card({ noteId: 'n1', author: note().author })]}
        initialDone={[]}
        isAdmin
      />,
    );
    expect(screen.getByText('Jan')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Smazat/i }));

    await waitFor(() => expect(screen.queryByText('Jan')).not.toBeInTheDocument());
    expect(screen.getByText('Přidejte tmavý režim')).toBeInTheDocument();
  });
});
