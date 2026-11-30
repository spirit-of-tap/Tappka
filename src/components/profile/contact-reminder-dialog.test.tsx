import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ContactReminderDialog } from './contact-reminder-dialog';

vi.mock('next/link', () => ({
  default: (props: React.ComponentProps<'a'>) => <a {...props} />,
}));

const PROFILE_ID = '00000000-0000-4000-8000-000000000001';
const DISMISSED_KEY = 'tappka:profile:contact-reminder-dismissed';

async function renderAndWaitForDialog(props: { missingFields: Parameters<typeof ContactReminderDialog>[0]['missingFields'] }) {
  render(<ContactReminderDialog profileId={PROFILE_ID} {...props} />);
  return screen.findByRole('dialog', {}, { timeout: 3000 });
}

describe('ContactReminderDialog', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders nothing when the contact info is complete', () => {
    vi.useFakeTimers();
    render(<ContactReminderDialog profileId={PROFILE_ID} missingFields={[]} />);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('stays hidden for the session once dismissed', () => {
    vi.useFakeTimers();
    window.sessionStorage.setItem(DISMISSED_KEY, '1');
    render(<ContactReminderDialog profileId={PROFILE_ID} missingFields={['phone_number']} />);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens after a short delay and names every missing field', async () => {
    await renderAndWaitForDialog({ missingFields: ['phone_number', 'personal_email', 'date_of_birth'] });
    expect(screen.getByText(/Chybí ti telefon, osobní e-mail a narozeniny/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Doplň svůj kontakt' })).toBeInTheDocument();
  });

  it('names only the missing field when just one is empty', async () => {
    await renderAndWaitForDialog({ missingFields: ['phone_number'] });
    expect(screen.getByText(/Chybí ti telefon —/)).toBeInTheDocument();
  });

  it('links the CTA to the own profile with the edit deep link', async () => {
    await renderAndWaitForDialog({ missingFields: ['personal_email'] });
    const cta = screen.getByRole('link', { name: /Doplnit kontakt/i });
    expect(cta).toHaveAttribute('href', `/komunita/profil/${PROFILE_ID}?upravit=kontakt`);
  });

  it('closes on Později and remembers the dismissal for the session', async () => {
    const user = userEvent.setup();
    await renderAndWaitForDialog({ missingFields: ['phone_number'] });
    await user.click(screen.getByRole('button', { name: 'Později' }));
    expect(window.sessionStorage.getItem(DISMISSED_KEY)).toBe('1');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
