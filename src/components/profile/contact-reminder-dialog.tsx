'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Pencil, PhoneCall } from 'lucide-react';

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
import { formatCzList } from '@/lib/utils/cz-list';

const REMINDER_DELAY_MS = 800;
const DISMISSED_STORAGE_KEY = 'tappka:profile:contact-reminder-dismissed';

interface ContactReminderDialogProps {
  profileId: string;
  missingFields: ContactField[];
}

export function ContactReminderDialog({ profileId, missingFields }: ContactReminderDialogProps) {
  const [open, setOpen] = useState(false);
  const incomplete = missingFields.length > 0;

  useEffect(() => {
    if (!incomplete || hasDismissed()) return;
    const timeout = setTimeout(() => setOpen(true), REMINDER_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [incomplete]);

  if (!incomplete) return null;

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) markDismissed();
  };

  const missingLabels = missingFields.map((field) => CONTACT_FIELD_LABELS[field]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary motion-safe:animate-rise">
            <PhoneCall className="size-6 motion-safe:animate-wiggle" aria-hidden />
          </div>
          <DialogTitle>Doplň svůj kontakt</DialogTitle>
          <DialogDescription>
            Chybí ti {formatCzList(missingLabels)} — ať se ti ostatní v Tappce můžou snadno ozvat, vyplň je na svém profilu.
          </DialogDescription>
        </DialogHeader>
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

function hasDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISSED_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

function markDismissed(): void {
  try {
    window.sessionStorage.setItem(DISMISSED_STORAGE_KEY, '1');
  } catch {
    return;
  }
}
