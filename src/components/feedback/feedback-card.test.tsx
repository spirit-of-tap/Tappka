import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FeedbackBoardCard } from '@/components/feedback/feedback-card';
import type { FeedbackCard } from '@/lib/feedback/cards';

const fetchSpy = vi.spyOn(globalThis, 'fetch');

beforeEach(() => {
  fetchSpy.mockReset();
});

const ISSUE_URL = 'https://github.com/spirit-of-tap/Tappka/issues/123';

const author = { id: 'p1', name: 'Jan Novák', picture: null, role: 'student' as const };

function card(overrides: Partial<FeedbackCard> = {}): FeedbackCard {
  return {
    id: 'issue:123',
    noteId: 'n1',
    title: 'Přidejte tmavý režim',
    body: 'Přidejte tmavý režim prosím, večer to bolí.',
    progress: 'idea',
    issueUrl: ISSUE_URL,
    createdAt: '2026-07-09T10:00:00.000Z',
    comments: 0,
    author,
    ...overrides,
  };
}

describe('FeedbackBoardCard', () => {
  it('renders the issue title and note text', () => {
    render(<FeedbackBoardCard card={card()} isAdmin={false} onDeleted={vi.fn()} />);
    expect(screen.getByText('Přidejte tmavý režim')).toBeInTheDocument();
    expect(screen.getByText('Přidejte tmavý režim prosím, večer to bolí.')).toBeInTheDocument();
  });

  it('does not repeat the body when it is just the title', () => {
    render(
      <FeedbackBoardCard
        card={card({ body: 'Přidejte tmavý režim' })}
        isAdmin={false}
        onDeleted={vi.fn()}
      />,
    );
    expect(screen.getAllByText('Přidejte tmavý režim')).toHaveLength(1);
  });

  it.each([
    ['idea', 'Nápad'],
    ['in_progress', 'V přípravě'],
    ['bug', 'Chyba'],
    ['done', 'Hotovo'],
    ['unlinked', 'Bez issue'],
  ] as const)('shows the %s progress badge as %s', (progress, label) => {
    render(
      <FeedbackBoardCard card={card({ progress })} isAdmin={false} onDeleted={vi.fn()} />,
    );
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('shows the note author when known', () => {
    render(<FeedbackBoardCard card={card()} isAdmin={false} onDeleted={vi.fn()} />);
    expect(screen.getByText('Jan Novák')).toBeInTheDocument();
    expect(screen.getByText('Student:ka')).toBeInTheDocument();
  });

  it('shows issues without a note author without crashing', () => {
    render(
      <FeedbackBoardCard
        card={card({ noteId: null, author: null })}
        isAdmin={false}
        onDeleted={vi.fn()}
      />,
    );
    expect(screen.queryByText("Jan Novák")).not.toBeInTheDocument();
  });

  it('shows the comment count when the issue has comments', () => {
    render(
      <FeedbackBoardCard card={card({ comments: 3 })} isAdmin={false} onDeleted={vi.fn()} />,
    );
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('links to the GitHub issue', () => {
    render(<FeedbackBoardCard card={card()} isAdmin={false} onDeleted={vi.fn()} />);

    const link = screen.getByRole('link', { name: /Otevřít na GitHubu/i });
    expect(link).toHaveAttribute('href', ISSUE_URL);
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('has no link for a note that never reached GitHub', () => {
    render(
      <FeedbackBoardCard
        card={card({ issueUrl: null, progress: 'unlinked' })}
        isAdmin={false}
        onDeleted={vi.fn()}
      />,
    );
    expect(screen.queryByRole('link', { name: /Otevřít na GitHubu/i })).not.toBeInTheDocument();
  });

  it('hides delete from non-admins', () => {
    render(<FeedbackBoardCard card={card()} isAdmin={false} onDeleted={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /Smazat/i })).not.toBeInTheDocument();
  });

  it('does not offer delete for issues that have no note', () => {
    render(
      <FeedbackBoardCard
        card={card({ noteId: null, author: null })}
        isAdmin
        onDeleted={vi.fn()}
      />,
    );
    expect(screen.queryByRole('button', { name: /Smazat/i })).not.toBeInTheDocument();
  });

  it('lets admins delete the note behind a card', async () => {
    fetchSpy.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) } as Response);
    const onDeleted = vi.fn();

    render(<FeedbackBoardCard card={card()} isAdmin onDeleted={onDeleted} />);
    await userEvent.click(screen.getByRole('button', { name: /Smazat/i }));

    await waitFor(() => expect(onDeleted).toHaveBeenCalledWith('n1'));
    expect(fetchSpy).toHaveBeenCalledWith('/api/feedback/n1', expect.objectContaining({ method: 'DELETE' }));
  });

  it('shows an error toast when deleting fails', async () => {
    const toastModule = await import('sonner');
    const errorSpy = vi.spyOn(toastModule.toast, 'error').mockImplementation(() => '');
    fetchSpy.mockResolvedValueOnce({ ok: false, json: async () => ({}) } as Response);

    render(<FeedbackBoardCard card={card()} isAdmin onDeleted={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: /Smazat/i }));

    await waitFor(() => expect(errorSpy).toHaveBeenCalled());
  });
});
