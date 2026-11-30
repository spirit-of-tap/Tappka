import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PrehledContent } from './prehled-content';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { EssayWithDetails } from '@/lib/essays/types';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: vi.fn(),
  }),
}));

// The semester number and label render as separate text nodes inside one span.
const semesterLabel = (text: string) => (_: string, el: Element | null) =>
  el?.tagName === 'SPAN' && el.textContent === text;

describe('PrehledContent', () => {
  const defaultProps = {
    stats: {
      approved_points: 24,
      pending_points: 6,
      essay_count: 8,
      approved_points_this_semester: 12,
    },
    myEssays: [],
    votedEssayIds: new Set<string>(),
    loans: [],
  };

  it('shows only progress and essays — team and shelf live elsewhere', () => {
    render(
      <TooltipProvider>
        <PrehledContent {...defaultProps} />
      </TooltipProvider>,
    );

    expect(screen.getByRole('heading', { name: 'Moje eseje' })).toBeInTheDocument();
    expect(screen.getByText('Zatím žádná esej')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tým' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Chci si přečíst/ })).not.toBeInTheDocument();
  });

  it('reveals the team ranking when the progress bar is expanded', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <PrehledContent
          {...defaultProps}
          currentProfileId="me"
          teamStats={[
            { profile: { id: 'me', name: 'Ondřej Kulhavý', picture: null }, approved_points: 12, pending_points: 0 },
            { profile: { id: 'p2', name: 'Jan Novák', picture: null }, approved_points: 30, pending_points: 5 },
          ]}
        />
      </TooltipProvider>,
    );

    const cue = screen.getByText('Pořadí v týmu');
    const details = cue.closest('details');
    expect(details).not.toHaveAttribute('open');

    await user.click(cue);
    expect(details).toHaveAttribute('open');
    expect(screen.getByText('Jan N.')).toBeVisible();
    expect(screen.getByText('Ty')).toBeVisible();
  });

  it('has no team cue without a team', () => {
    render(
      <TooltipProvider>
        <PrehledContent {...defaultProps} />
      </TooltipProvider>,
    );

    expect(screen.queryByText('Pořadí v týmu')).not.toBeInTheDocument();
  });

  describe('semester number', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("derives the semester from the team's onboarding year", () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2026-10-15T12:00:00'));

      render(
        <TooltipProvider>
          <PrehledContent {...defaultProps} onboardingYear={2026} />
        </TooltipProvider>,
      );

      expect(screen.getAllByText(semesterLabel('1. semestr')).length).toBeGreaterThan(0);
      expect(screen.queryByText(semesterLabel('3. semestr'))).not.toBeInTheDocument();
    });
  });

  describe('my essays search', () => {
    const essay = (id: string, title: string): EssayWithDetails =>
      ({
        id,
        title,
        content_text: '',
        created_at: '2026-09-01T00:00:00Z',
        vote_count: 0,
        view_count: 0,
        comment_count: 0,
        book: null,
        content_source: null,
      }) as unknown as EssayWithDetails;

    const renderWithEssays = () =>
      render(
        <TooltipProvider>
          <PrehledContent
            {...defaultProps}
            myEssays={[essay('a', 'Vedení týmu'), essay('b', 'Úvaha o čase')]}
          />
        </TooltipProvider>,
      );

    it('keeps the search collapsed behind an icon until opened', async () => {
      const user = userEvent.setup();
      renderWithEssays();

      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Hledat v mých esejích' }));
      expect(screen.getByRole('searchbox')).toHaveFocus();
    });

    it('filters essays and shows an empty state when nothing matches', async () => {
      const user = userEvent.setup();
      renderWithEssays();

      await user.click(screen.getByRole('button', { name: 'Hledat v mých esejích' }));
      await user.type(screen.getByRole('searchbox'), 'tymu');
      expect(screen.getByText('Vedení týmu')).toBeInTheDocument();
      expect(screen.queryByText('Úvaha o čase')).not.toBeInTheDocument();

      await user.clear(screen.getByRole('searchbox'));
      await user.type(screen.getByRole('searchbox'), 'xyz');
      expect(screen.getByText('Nic nenalezeno')).toBeInTheDocument();

      await user.keyboard('{Escape}');
      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
      expect(screen.getByText('Úvaha o čase')).toBeInTheDocument();
    });
  });
  describe('koncepty', () => {
    const draft = {
      id: 'draft-1',
      title: '',
      updated_at: '2026-11-29T11:51:58Z',
      book: { title_cs: 'Atomové návyky' },
    } as unknown as EssayWithDetails;

    it('lists untitled drafts with a link back to the editor', () => {
      render(
        <TooltipProvider>
          <PrehledContent {...defaultProps} drafts={[draft]} />
        </TooltipProvider>,
      );

      expect(screen.getByRole('heading', { name: 'Koncepty (1)' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Bez názvu/ })).toHaveAttribute(
        'href',
        '/cteni/eseje/draft-1/upravit',
      );
      expect(screen.queryByText('Zatím žádná esej')).not.toBeInTheDocument();
    });

    it('renders no drafts section when there are none', () => {
      render(
        <TooltipProvider>
          <PrehledContent {...defaultProps} />
        </TooltipProvider>,
      );

      expect(screen.queryByRole('heading', { name: /Koncepty/ })).not.toBeInTheDocument();
    });
  });
});
