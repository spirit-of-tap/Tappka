import Link from 'next/link';
import type { ReactNode } from 'react';
import { SlidersHorizontal } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { SETTINGS_ROUTES } from '@/lib/settings/sections';

const TIME_ZONE = 'Europe/Prague';

/** Plain and short on purpose: the weekday wish read as AI-generated (#239–#241). */
const GREETING = 'Ahoj';

interface DashboardHeroProps {
  firstName: string;
  now: Date;
  /** Quick actions, shown on the right of the greeting. */
  children?: ReactNode;
}

/** Greeting straight on the page; quick actions and the layout settings sit top right. */
export function DashboardHero({ firstName, now, children }: DashboardHeroProps) {
  const date = now.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TIME_ZONE });

  return (
    <section className="relative flex flex-wrap items-end gap-x-6 gap-y-4 motion-safe:animate-rise">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{date}</p>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
          {firstName ? `${GREETING}, ${firstName}!` : `${GREETING}!`}
        </h1>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        <Button asChild variant="outline" size="icon" className="absolute top-0 right-0 rounded-full sm:static">
          <Link href={SETTINGS_ROUTES.dashboard} aria-label="Upravit dashboard" title="Upravit dashboard">
            <SlidersHorizontal className="size-4" aria-hidden />
          </Link>
        </Button>
      </div>
    </section>
  );
}
