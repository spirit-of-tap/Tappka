'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cake, Mail, Pencil, Phone, type LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/responsive-dialog';
import { CONTACT_FIELD_LABELS, type ContactField } from '@/lib/profile/contact-validation';

const REMINDER_DELAY_MS = 800;
const STAGGER_MS = 120;
export const CONTACT_REMINDER_DISMISSED_KEY = 'tappka:profile:contact-reminder:dismissed-day';

const CONTACT_FIELD_ICONS: Record<ContactField, LucideIcon> = {
  phone_number: Phone,
  personal_email: Mail,
  date_of_birth: Cake,
};

export function contactReminderDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

interface ContactReminderDialogProps {
  profileId: string;
  missingFields: ContactField[];
}

export function ContactReminderDialog({ profileId, missingFields }: ContactReminderDialogProps) {
  const [open, setOpen] = useState(false);
  const incomplete = missingFields.length > 0;

  useEffect(() => {
    if (!incomplete || hasDismissedToday()) return;
    const timeout = setTimeout(() => setOpen(true), REMINDER_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [incomplete]);

  if (!incomplete) return null;

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) markDismissedToday();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Doplň svůj kontakt</DialogTitle>
          <DialogDescription>Ať se ti ostatní v Tappce můžou snadno ozvat, doplň si na profilu:</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2">
          {missingFields.map((field, index) => {
            const Icon = CONTACT_FIELD_ICONS[field];
            const delay = `${index * STAGGER_MS}ms`;
            return (
              <li
                key={field}
                className="flex items-center gap-3 rounded-xl border bg-card px-3 py-2.5 motion-safe:animate-rise"
                style={{ animationDelay: delay }}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Icon className="size-4 motion-safe:animate-wiggle" style={{ animationDelay: delay }} aria-hidden />
                </span>
                <span className="text-sm font-medium text-foreground">{CONTACT_FIELD_LABELS[field]}</span>
              </li>
            );
          })}
        </ul>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            Později
          </Button>
          <Button asChild onClick={() => setOpen(false)}>
            <Link href={`/komunita/profil/${profileId}?upravit=kontakt`}>
              <Pencil />
              Doplnit kontakt
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function hasDismissedToday(): boolean {
  try {
    return window.localStorage.getItem(CONTACT_REMINDER_DISMISSED_KEY) === contactReminderDayKey(new Date());
  } catch {
    return false;
  }
}

function markDismissedToday(): void {
  try {
    window.localStorage.setItem(CONTACT_REMINDER_DISMISSED_KEY, contactReminderDayKey(new Date()));
  } catch {
    return;
  }
}
