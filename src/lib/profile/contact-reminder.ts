/** localStorage key holding the day the contact reminder was last dismissed. */
export const CONTACT_REMINDER_DISMISSED_KEY = 'tappka:profile:contact-reminder:dismissed-day';

/** Local calendar day, so the reminder comes back once per day. */
export function contactReminderDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}
