import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CONTACT_REMINDER_DISMISSED_KEY, contactReminderDayKey } from '@/lib/profile/contact-reminder';

import { ContactReminderDialog } from './contact-reminder-dialog';

vi.mock('next/link', () => ({
  default: (props: React.ComponentProps<'a'>) => <a {...props} />,
}));

const PROFILE_ID = '00000000-0000-4000-8000-000000000001';

type MissingFields = React.ComponentProps<typeof ContactReminderDialog>['missingFields'];

async function renderAndWaitForDialog(missingFields: MissingFields) {
  render(<ContactReminderDialog profileId={PROFILE_ID} missingFields={missingFields} />);
  return screen.findByRole('dialog', {}, { timeout: 3000 });
}

function yesterdayKey(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return contactReminderDayKey(yesterday);
}

describe('ContactReminderDialog', () => {
  beforeEach(() => {
    window.localStorage.clear();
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

  it('stays hidden for the rest of the day once dismissed', () => {
    vi.useFakeTimers();
    window.localStorage.setItem(CONTACT_REMINDER_DISMISSED_KEY, contactReminderDayKey(new Date()));
    render(<ContactReminderDialog profileId={PROFILE_ID} missingFields={['phone_number']} />);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows again on a later day even if it was dismissed before', async () => {
    window.localStorage.setItem(CONTACT_REMINDER_DISMISSED_KEY, yesterdayKey());
    await renderAndWaitForDialog(['phone_number']);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('opens after a short delay and lists every missing field with its label', async () => {
    await renderAndWaitForDialog(['phone_number', 'personal_email', 'date_of_birth']);
    expect(screen.getByRole('heading', { name: 'Doplň svůj kontakt' })).toBeInTheDocument();
    expect(screen.getByText('Telefon')).toBeInTheDocument();
    expect(screen.getByText('Osobní e-mail')).toBeInTheDocument();
    expect(screen.getByText('Narozeniny')).toBeInTheDocument();
  });

  it('lists only the missing field when just one is empty', async () => {
    await renderAndWaitForDialog(['phone_number']);
    expect(screen.getByText('Telefon')).toBeInTheDocument();
    expect(screen.queryByText('Osobní e-mail')).toBeNull();
    expect(screen.queryByText('Narozeniny')).toBeNull();
  });

  it('links the CTA to the own profile with the edit deep link', async () => {
    await renderAndWaitForDialog(['personal_email']);
    const cta = screen.getByRole('link', { name: /Doplnit kontakt/i });
    expect(cta).toHaveAttribute('href', `/komunita/profil/${PROFILE_ID}?upravit=kontakt`);
  });

  it('closes on Později and remembers the dismissal for the rest of the day', async () => {
    const user = userEvent.setup();
    await renderAndWaitForDialog(['phone_number']);
    await user.click(screen.getByRole('button', { name: 'Později' }));
    expect(window.localStorage.getItem(CONTACT_REMINDER_DISMISSED_KEY)).toBe(contactReminderDayKey(new Date()));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
