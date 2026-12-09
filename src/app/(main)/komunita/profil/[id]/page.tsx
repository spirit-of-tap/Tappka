import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Users, BookOpen, Sparkles, Pin, UserRound, Gift, FolderKanban } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getProfileById, getTeamPictureUrl } from '@/lib/komunita/queries';
import { getCurrentUserProfile } from '@/lib/auth-helpers';
import { getAllEssays, getUserBookPointsStats } from '@/lib/essays/queries';
import { countCustomerMeetings } from '@/lib/customer-meetings/queries';
import { countIndividualCoachingSessions } from '@/lib/individual-coaching-sessions/queries';
import { countProfileBirthGivingParticipations, listProfileBirthGivingHistory } from '@/lib/birth-giving/queries';
import { pluralizeCz } from '@/lib/utils/pluralize-cz';
import { listProfileProjects } from '@/lib/projects/queries';
import { ProfileProjects } from '@/components/projects/profile-projects';
import { ProfilePictureSection } from '@/components/komunita/profile-picture-section';
import { ProfilePicture } from '@/components/profile-picture';
import { EssayVoteButton } from '@/components/essays/essay-vote-button';
import { StorageImage } from '@/components/storage/storage-image';
import { BookStatusBadges } from '@/components/books/book-status-badges';
import { ContentSourceIllustration } from '@/components/content-sources/content-source-illustration';
import { BirthGivingProfileHistory } from '@/components/birth-giving/profile-history';
import { BioSection } from '@/components/profile/bio-section';
import { ProfileContactList } from '@/components/profile/profile-contact-list';
import { Badge } from '@/components/ui/badge';
import { PageBack } from '@/components/ui/page-back';
import { PageShell } from '@/components/ui/page-shell';
import { LegacyPointsBadge } from '@/components/essays/legacy-points-badge';

export const metadata = {
  title: 'Profil',
};
import { Tabs, TabsContent, TabsList, TabsTrigger, TabsTriggerCount } from '@/components/ui/tabs';
import { ROLE_COLORS, ROLE_LABELS, type ProfileWithTeam } from '@/lib/komunita/types';
import { cn } from '@/lib/utils';
import { formatPoints, formatPointsWithLabel, pointsLabel } from '@/lib/books/points';
import type { AccessProfile } from '@/lib/feature-access';
import { getVisibleGatedStats } from '@/lib/profile/profile-stats';
import { getEssaySourceDisplay } from '@/lib/essays/source-display';

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string; tab?: string; upravit?: string }>;
}

export default async function ProfilePage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { from, tab, upravit } = await searchParams;
  const supabase = await createClient();

  const [profile, currentUserProfile] = await Promise.all([
    getProfileById(supabase, id),
    getCurrentUserProfile(supabase),
  ]);

  if (!profile) notFound();

  const toAccessProfile = (p: Pick<ProfileWithTeam, 'role' | 'beta_access_granted_at' | 'beta_cohort' | 'team_id'>): AccessProfile => ({
    role: p.role,
    beta_access_granted_at: p.beta_access_granted_at,
    beta_cohort: p.beta_cohort,
    teamId: p.team_id,
  });
  // Feature-backed stats (meetings, coaching, Birth Giving) only show when
  // both the viewer and the profile owner have that beta feature.
  const visibleStats = getVisibleGatedStats(
    currentUserProfile ? toAccessProfile(currentUserProfile) : null,
    toAccessProfile(profile),
  );

  const [essays, stats, meetingCount, coachingSessionCount, birthGivingHistory, birthGivingCount, projects] = await Promise.all([
    getAllEssays(supabase, { authorProfileId: id, sort: 'best' }),
    getUserBookPointsStats(supabase, id),
    visibleStats.customerMeetings ? countCustomerMeetings(supabase, id).catch(() => 0) : 0,
    visibleStats.coachingSessions ? countIndividualCoachingSessions(supabase, id).catch(() => 0) : 0,
    visibleStats.birthGiving ? listProfileBirthGivingHistory(supabase, id).catch(() => []) : [],
    visibleStats.birthGiving ? countProfileBirthGivingParticipations(supabase, id).catch(() => 0) : 0,
    listProfileProjects(supabase, id).catch(() => []),
  ]);

  const votedIds = new Set<string>();
  if (currentUserProfile && essays.length > 0) {
    const { data } = await supabase
      .from('essay_votes')
      .select('essay_id')
      .in('essay_id', essays.map((e) => e.id))
      .eq('voter_profile_id', currentUserProfile.id);
    data?.forEach((v: { essay_id: string }) => votedIds.add(v.essay_id));
  }

  const totalVotes = essays.reduce((s, e) => s + (e.vote_count ?? 0), 0);
  const isOwnProfile = currentUserProfile?.id === profile.id;
  // Frozen credit is author-private: on someone else's profile show live
  // book points (and hide legacy-only essays with the topic ones).
  const viewerCanSeeFrozen = isOwnProfile;
  // "Nad rámec četby" means no source at all; a content-source essay earns
  // points and belongs in the sourced bucket alongside book essays.
  const bookEssays = essays.filter((e) => getEssaySourceDisplay(e, { viewerCanSeeFrozen }).kind !== 'none');
  const topicEssays = essays.filter((e) => getEssaySourceDisplay(e, { viewerCanSeeFrozen }).kind === 'none');
  const teamPictureUrl = profile.team ? getTeamPictureUrl(supabase, profile.team) : null;
  const teamColor = profile.team?.color ?? null;
  const activeTab =
    tab === 'eseje' || tab === 'projekty' || (tab === 'birth-giving' && visibleStats.birthGiving) ? tab : 'prehled';

  const statItems = [
    { key: 'points', value: formatPoints(stats.approved_points), label: pointsLabel(stats.approved_points) },
    { key: 'essays', value: String(stats.essay_count), label: pluralizeCz(stats.essay_count, ['esej', 'eseje', 'esejí']) },
    { key: 'votes', value: String(totalVotes), label: pluralizeCz(totalVotes, ['hlas', 'hlasy', 'hlasů']) },
    visibleStats.customerMeetings && {
      key: 'meetings',
      value: String(meetingCount),
      label: pluralizeCz(meetingCount, ['schůzka', 'schůzky', 'schůzek']),
    },
    visibleStats.coachingSessions && { key: 'coaching', value: String(coachingSessionCount), label: 'sezení' },
    visibleStats.birthGiving && {
      key: 'birth-giving',
      value: String(birthGivingCount),
      label: pluralizeCz(birthGivingCount, ['participace', 'participace', 'participací']),
    },
  ].filter((item) => item !== false);
  const birthday = profile.date_of_birth
    ? new Date(profile.date_of_birth).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  return (
    <>
      {/* break out of the parent <main>'s p-4 so the banner is full-bleed */}
      <div className="-mt-4 -mx-4">
        {/* ── Banner ── */}
        <div
          className="relative h-32 sm:h-40 bg-muted"
          style={teamColor ? { background: `linear-gradient(135deg, ${teamColor}55 0%, ${teamColor}20 70%, transparent 100%)` } : undefined}
        >
          <PageBack
            href={from ?? '/komunita'}
            label="Zpět"
            className="absolute top-4 left-4 rounded-full bg-background/70 px-3 backdrop-blur-sm hover:bg-background/90"
          />
        </div>
      </div>

      <PageShell size="wide" className="min-w-0 overflow-x-clip">
        {/* ── Profile header ── */}
        {/* Avatar row — overlaps banner */}
        <div className="-mt-10 mb-4 flex items-end gap-4 sm:gap-5">
          <ProfilePictureSection
            profileId={profile.id}
            profileName={profile.name}
            pictureKey={profile.picture}
            isOwnProfile={isOwnProfile}
            teamColor={teamColor ?? undefined}
            size="2xl"
          />
          {/* Name + badges float next to avatar, aligned to bottom */}
          <div className="min-w-0 flex-1 pb-1 space-y-1.5">
            <h1 className="font-heading text-2xl font-bold leading-tight tracking-tight sm:text-3xl break-words">{profile.name}</h1>
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <Badge
                variant="outline"
                className={cn('h-7 sm:h-8 px-2.5 sm:px-3 text-xs font-medium shrink-0 inline-flex items-center', ROLE_COLORS[profile.role])}
              >
                {ROLE_LABELS[profile.role]}
              </Badge>
              {profile.team && (
                <Link
                  href={`/komunita/tymy/${profile.team.id}`}
                  className="group inline-flex min-w-0 max-w-full items-center gap-2 h-7 sm:h-8 pl-2 sm:pl-2.5 pr-3 text-xs font-medium text-foreground hover:bg-muted/80 hover:border-border transition-all border border-border/80 rounded-full bg-card/60 shadow-2xs"
                >
                  {teamPictureUrl ? (
                    <ProfilePicture
                      src={teamPictureUrl}
                      alt={profile.team.name}
                      size={48}
                      className="h-5 sm:h-5.5 w-auto max-w-[56px] sm:max-w-[64px] object-contain shrink-0"
                      fallback={
                        profile.team.color ? (
                          <span
                            className="size-2.5 rounded-full shrink-0 ring-1 ring-inset ring-black/10"
                            style={{ backgroundColor: profile.team.color }}
                          />
                        ) : (
                          <Users className="size-3.5 shrink-0 text-muted-foreground" />
                        )
                      }
                    />
                  ) : profile.team.color ? (
                    <span
                      className="size-2.5 rounded-full shrink-0 ring-1 ring-inset ring-black/10"
                      style={{ backgroundColor: profile.team.color }}
                    />
                  ) : (
                    <Users className="size-3.5 shrink-0 text-muted-foreground" />
                  )}
                  <span className="truncate">{profile.team.name}</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        <BioSection bioJson={(profile.bio_json ?? null) as object | null} isOwnProfile={isOwnProfile} />

        <Tabs defaultValue={activeTab} className="mt-4 min-w-0">
          <TabsList>
            <TabsTrigger value="prehled">
              <UserRound />
              Přehled
            </TabsTrigger>
            <TabsTrigger value="projekty">
              <FolderKanban />
              Projekty
              <TabsTriggerCount count={projects.length} />
            </TabsTrigger>
            <TabsTrigger value="eseje">
              <BookOpen />
              Eseje
              <TabsTriggerCount count={essays.length} />
            </TabsTrigger>
            {visibleStats.birthGiving && (
              <TabsTrigger value="birth-giving">
                <Gift />
                Birth Giving
                <TabsTriggerCount count={birthGivingCount} />
              </TabsTrigger>
            )}
          </TabsList>

          {/* Stats + contact */}
          <TabsContent value="prehled">
            <div className="space-y-4 py-4">
              <dl className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2">
                {statItems.map(({ key, value, label }) => (
                  <div key={key} className="flex flex-col-reverse items-center rounded-lg border bg-card px-2 py-3 text-center">
                    <dt className="mt-0.5 text-xs text-muted-foreground">{label}</dt>
                    <dd className="text-xl font-bold tabular-nums leading-none">{value}</dd>
                  </div>
                ))}
              </dl>

              <ProfileContactList
                key={upravit === 'kontakt' ? 'edit-kontakt' : 'kontakt'}
                workEmail={profile.work_email}
                personalEmail={profile.personal_email}
                phoneNumber={profile.phone_number}
                birthday={birthday}
                dateOfBirth={profile.date_of_birth}
                isOwnProfile={isOwnProfile}
                autoOpenEdit={isOwnProfile && upravit === 'kontakt'}
              />
            </div>
          </TabsContent>

          {/* Projects */}
          <TabsContent value="projekty" className="mt-4 min-w-0">
            <ProfileProjects projects={projects} isOwnProfile={isOwnProfile} />
          </TabsContent>

          {/* Essays */}
          <TabsContent value="eseje" className="mt-4 min-w-0">
            <div className="space-y-4 min-w-0">
          <h2 className="font-semibold text-base">
            Eseje
            {essays.length > 0 && <span className="ml-2 font-normal text-muted-foreground text-sm">{essays.length}</span>}
          </h2>

          {essays.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">Zatím žádné eseje</p>
          ) : (
            <>
              {bookEssays.length > 0 && (
                <div className="grid min-w-0 grid-cols-1 sm:grid-cols-2 gap-3">
                  {[...bookEssays].sort((a, b) => {
                    if (a.pinned_at && !b.pinned_at) return -1;
                    if (!a.pinned_at && b.pinned_at) return 1;
                    return 0;
                  }).map((essay) => {
                    const excerpt = essay.content_text?.trim().replace(/\s+/g, ' ').slice(0, 120);
                    const source = getEssaySourceDisplay(essay, { viewerCanSeeFrozen });
                    return (
                      <div key={essay.id} className="flex min-w-0 gap-3 rounded-xl border bg-card px-3.5 py-3 group hover:shadow-sm transition-shadow overflow-hidden">
                        <Link href={`/cteni/eseje/${essay.id}`} className="focus-ring shrink-0 w-11 h-15 rounded-md overflow-hidden bg-muted flex items-center justify-center mt-0.5">
                          {essay.book?.google_books_cover_url ? (
                            <StorageImage storageKey={essay.book.google_books_cover_url} alt={essay.book.title_cs} width={44} height={60} className="w-full h-full object-cover" />
                          ) : essay.content_source ? (
                            <ContentSourceIllustration kind={essay.content_source.kind} className="size-full" />
                          ) : (
                            <BookOpen className="size-4 text-muted-foreground/30" />
                          )}
                        </Link>
                        <div className="flex-1 min-w-0 space-y-1">
                          <Link href={`/cteni/eseje/${essay.id}`} className="focus-ring flex min-w-0 items-center gap-1.5 rounded-sm">
                            {essay.pinned_at && <Pin className="size-3 shrink-0 text-primary fill-primary" />}
                            <span className="min-w-0 flex-1 font-semibold text-sm leading-snug truncate group-hover:text-primary transition-colors">
                              {essay.title}
                            </span>
                          </Link>
                          <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="min-w-0 flex-1 truncate">{source.title}</span>
                            <span className="flex shrink-0 items-center gap-1.5">
                              {essay.book && <BookStatusBadges book={essay.book} />}
                              {source.points > 0 && (
                                source.isFrozen ? (
                                  <span className="ml-1 whitespace-nowrap">
                                    <LegacyPointsBadge points={source.points} />
                                  </span>
                                ) : (
                                  <span className="ml-1 font-medium text-foreground whitespace-nowrap">
                                    · {formatPointsWithLabel(source.points)}
                                  </span>
                                )
                              )}
                            </span>
                          </p>
                          {excerpt && excerpt.length > 20 && (
                            <p className="text-xs text-muted-foreground/60 line-clamp-2 leading-relaxed break-words">{excerpt}…</p>
                          )}
                          <EssayVoteButton essayId={essay.id} initialVoteCount={essay.vote_count} initialVoted={votedIds.has(essay.id)} size="sm" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {topicEssays.length > 0 && (
                <section className="space-y-3 min-w-0">
                  <div className="flex items-center gap-2 pt-2">
                    <Sparkles className="size-4 shrink-0 text-warning-strong" />
                    <h3 className="font-semibold text-sm text-warning-strong truncate">
                      Nad rámec četby
                    </h3>
                  </div>
                  <p className="text-xs text-muted-foreground/60 leading-relaxed -mt-1 break-words">
                    Myšlenky, postřehy a záznamy, které nevznikly z přečtené knihy, ale z vlastní potřeby sdílet — bez nároku na body.
                  </p>
                  <div className="grid min-w-0 grid-cols-1 sm:grid-cols-2 gap-3">
                    {[...topicEssays].sort((a, b) => {
                      if (a.pinned_at && !b.pinned_at) return -1;
                      if (!a.pinned_at && b.pinned_at) return 1;
                      return 0;
                    }).map((essay) => {
                      const excerpt = essay.content_text?.trim().replace(/\s+/g, ' ').slice(0, 120);
                      return (
                        <div key={essay.id} className="flex min-w-0 gap-3 rounded-xl border border-warning/20 bg-warning/10 px-3.5 py-3 group hover:shadow-sm transition-shadow overflow-hidden">
                          <Link href={`/cteni/eseje/${essay.id}`} className="focus-ring shrink-0 w-11 h-15 rounded-md overflow-hidden bg-warning/10 flex items-center justify-center mt-0.5">
                            <Sparkles className="size-4 text-warning/40" />
                          </Link>
                          <div className="flex-1 min-w-0 space-y-1">
                            <Link href={`/cteni/eseje/${essay.id}`} className="focus-ring flex min-w-0 items-center gap-1.5 rounded-sm">
                              {essay.pinned_at && <Pin className="size-3 shrink-0 text-primary fill-primary" />}
                              <span className="min-w-0 flex-1 font-semibold text-sm leading-snug truncate group-hover:text-warning-strong transition-colors">
                                {essay.title}
                              </span>
                            </Link>
                            <p className="text-xs text-warning-strong flex items-center gap-1 min-w-0">
                              <Sparkles className="size-3 shrink-0" />
                              <span className="truncate">Nad rámec četby</span>
                            </p>
                            {excerpt && excerpt.length > 20 && (
                              <p className="text-xs text-muted-foreground/60 line-clamp-2 leading-relaxed break-words">{excerpt}…</p>
                            )}
                            <EssayVoteButton essayId={essay.id} initialVoteCount={essay.vote_count} initialVoted={votedIds.has(essay.id)} size="sm" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}
            </div>
          </TabsContent>

          {/* Birth Giving */}
          {visibleStats.birthGiving && (
            <TabsContent value="birth-giving" className="mt-4">
              <BirthGivingProfileHistory items={birthGivingHistory} />
            </TabsContent>
          )}
        </Tabs>
      </PageShell>
    </>
  );
}
