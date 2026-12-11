"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { BookOpenCheck, Flag, Lock, PenLine, Plus, Target, Trash2, UserRound } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/responsive-alert-dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger, TabsTriggerCount } from "@/components/ui/tabs"
import {
  formatMissingParts,
  isPremotorolaDone,
  memberCardProgress,
  type MemberCardFields,
} from "@/lib/projects/card-progress"
import { POSTMOTOROLA_QUESTIONS, PREMOTOROLA_QUESTIONS, PROJECT_CARD_COPY, PROJECT_MESSAGES } from "@/lib/projects/constants"
import { formatCzk, formatSharePercent, formatTrackedHours } from "@/lib/projects/format"
import { deletePostmotorola } from "@/lib/projects/mutations"
import type { EssayRef, ProjectPostmotorola } from "@/lib/projects/types"
import { createClient } from "@/lib/supabase/client"

import { AtpTextDialog, EssayCover, EssayPickerDialog } from "./atp-dialogs"
import { MemberCardDialog } from "./member-card-dialog"
import { PostmotorolaDialog } from "./postmotorola-dialog"
import { PremotorolaDialog } from "./premotorola-dialog"

const DATE_FORMAT = new Intl.DateTimeFormat("cs-CZ", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

interface MyCardSectionProps {
  projectId: string
  projectName: string
  profileId: string
  card: MemberCardFields
  trackedMs: number
  postmotorolas: ProjectPostmotorola[]
  /** Own essays linked to this project (ATP). */
  linkedEssays: EssayRef[]
  /** All own published essays (to pick from). */
  myEssays: EssayRef[]
}

function CardField({ label, value, empty = "Zatím nevyplněno" }: { label: string; value: string | null; empty?: string }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className={value ? "text-sm leading-relaxed whitespace-pre-line" : "text-sm text-muted-foreground italic"}>
        {value ?? empty}
      </dd>
    </div>
  )
}

function PrivateNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
      <Lock className="size-3.5" aria-hidden />
      {children}
    </p>
  )
}

/**
 * The viewer's own work in the project: the portfolio card plus the playbook's learning cycle —
 * Premotorola before, Postmotorola after each milestone, ATP linked to their essays.
 */
export function MyCardSection({
  projectId,
  projectName,
  profileId,
  card,
  trackedMs,
  postmotorolas,
  linkedEssays,
  myEssays,
}: MyCardSectionProps) {
  const router = useRouter()
  const [dialog, setDialog] = React.useState<"card" | "pre" | "post" | "essays" | "atp" | null>(null)
  const [editingPost, setEditingPost] = React.useState<ProjectPostmotorola | null>(null)
  const progress = memberCardProgress(card)
  const complete = progress.missing.length === 0
  const preDone = isPremotorolaDone(card.premotorola)
  const share = [
    card.sharePercent !== null ? formatSharePercent(card.sharePercent) : null,
    card.shareCzk !== null ? formatCzk(card.shareCzk) : null,
  ]
    .filter((part): part is string => part !== null)
    .join(", ")
  // Start where the next step is: Premotorola first, then the card.
  const defaultTab = preDone ? "karta" : "premotorola"

  function openPost(postmotorola: ProjectPostmotorola | null) {
    setEditingPost(postmotorola)
    setDialog("post")
  }

  async function removePost(postmotorola: ProjectPostmotorola) {
    try {
      await deletePostmotorola(createClient(), postmotorola.id)
      toast.success("Postmotorola smazaná")
      router.refresh()
    } catch {
      toast.error(PROJECT_MESSAGES.generic)
    }
  }

  return (
    <section aria-labelledby="my-card-title" className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6">
      <div className="space-y-1">
        <h2 id="my-card-title" className="font-heading text-lg font-bold">
          Moje karta projektu
        </h2>
        <p className="text-sm text-muted-foreground">
          {complete
            ? "Karta je vyplněná. Po každém milníku přidej Postmotorolu."
            : `Vyplněno ${progress.filled} z ${progress.total}. ${formatMissingParts(progress.missing)}`}
        </p>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Vyplnění karty projektu"
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.filled}
      >
        <div
          className={complete ? "h-full rounded-full bg-success" : "h-full rounded-full bg-primary"}
          style={{ width: `${Math.round((progress.filled / progress.total) * 100)}%` }}
        />
      </div>

      <Tabs defaultValue={defaultTab} className="min-w-0">
        <TabsList className="no-scrollbar max-w-full overflow-x-auto">
          <TabsTrigger value="premotorola">
            <Target />
            Premotorola
          </TabsTrigger>
          <TabsTrigger value="karta">
            <UserRound />
            Karta
          </TabsTrigger>
          <TabsTrigger value="postmotorola">
            <Flag />
            Postmotorola
            <TabsTriggerCount count={postmotorolas.length} />
          </TabsTrigger>
          <TabsTrigger value="atp">
            <BookOpenCheck />
            ATP
            <TabsTriggerCount count={linkedEssays.length} />
          </TabsTrigger>
        </TabsList>

        <TabsContent value="premotorola" className="mt-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="max-w-prose text-sm text-muted-foreground">
              Co ti má projekt dát pro tvoje učení. Napiš ji na začátku a po milnících se k ní vracej v Postmotorole.
            </p>
            <Button size="sm" variant={preDone ? "outline" : "default"} onClick={() => setDialog("pre")}>
              <PenLine aria-hidden />
              {preDone ? "Upravit Premotorolu" : "Napsat Premotorolu"}
            </Button>
          </div>
          <dl className="grid gap-4 sm:grid-cols-2">
            {PREMOTOROLA_QUESTIONS.map((question) => (
              <CardField key={question.key} label={question.label} value={card.premotorola[question.key]} />
            ))}
          </dl>
          <PrivateNote>Vidíš jen ty a kouči</PrivateNote>
        </TabsContent>

        <TabsContent value="karta" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setDialog("card")}>
              <PenLine aria-hidden />
              Upravit kartu
            </Button>
          </div>
          <dl className="grid gap-4 sm:grid-cols-3">
            <CardField label={PROJECT_CARD_COPY.role.label} value={card.role} />
            <CardField label="Odpracováno (z Času)" value={formatTrackedHours(trackedMs)} />
            <CardField label="Vlastní podíl" value={share === "" ? null : share} />
          </dl>
          <dl>
            <CardField label={PROJECT_CARD_COPY.roleDescription.label} value={card.roleDescription} />
          </dl>
          <div className="space-y-4 rounded-xl border border-dashed p-4">
            <PrivateNote>Vidíš jen ty a kouči</PrivateNote>
            <dl className="grid gap-4 md:grid-cols-2">
              <CardField label={PROJECT_CARD_COPY.selfEvaluation.label} value={card.selfEvaluation} />
              <CardField label={PROJECT_CARD_COPY.peerFeedback.label} value={card.peerFeedback} />
            </dl>
          </div>
        </TabsContent>

        <TabsContent value="postmotorola" className="mt-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="max-w-prose text-sm text-muted-foreground">
              Po každém milníku: co šlo dobře, co špatně, co ti to dalo a co uděláš příště jinak.
            </p>
            <Button size="sm" onClick={() => openPost(null)}>
              <Plus aria-hidden />
              Nová Postmotorola
            </Button>
          </div>

          {postmotorolas.length === 0 ? (
            <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
              Zatím žádná. První napiš po nejbližší akci, dodávce nebo konci etapy projektu.
            </p>
          ) : (
            <ol className="space-y-3 border-l-2 border-border pl-4">
              {postmotorolas.map((post) => (
                <li key={post.id} className="relative space-y-3 rounded-xl border p-4">
                  <span
                    aria-hidden
                    className="absolute top-5 -left-[1.4rem] size-2.5 rounded-full bg-primary ring-4 ring-card"
                  />
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{post.milestone}</h3>
                      <p className="text-xs text-muted-foreground">
                        <time dateTime={post.occurred_on}>
                          {DATE_FORMAT.format(new Date(`${post.occurred_on}T00:00:00Z`))}
                        </time>
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openPost(post)}>
                        <PenLine aria-hidden />
                        Upravit
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="icon-sm" variant="ghost" aria-label={`Smazat Postmotorolu ${post.milestone}`}>
                            <Trash2 aria-hidden />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Smazat Postmotorolu „{post.milestone}“?</AlertDialogTitle>
                            <AlertDialogDescription>Reflexe se smaže a nepůjde obnovit.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Nechat</AlertDialogCancel>
                            <AlertDialogAction variant="destructive" onClick={() => void removePost(post)}>
                              Smazat
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                  <dl className="grid gap-3 sm:grid-cols-2">
                    {POSTMOTOROLA_QUESTIONS.filter((question) => post[question.key]).map((question) => (
                      <CardField key={question.key} label={question.label} value={post[question.key]} />
                    ))}
                  </dl>
                </li>
              ))}
            </ol>
          )}
          <PrivateNote>Vidíš jen ty a kouči</PrivateNote>
        </TabsContent>

        <TabsContent value="atp" className="mt-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="max-w-prose text-sm text-muted-foreground">
              Applying Theory to Practice: které eseje a knihy ses v projektu snažil:a převést do praxe a jak to
              dopadlo.
            </p>
            <Button size="sm" variant={linkedEssays.length > 0 ? "outline" : "default"} onClick={() => setDialog("essays")}>
              <Plus aria-hidden />
              Připojit eseje
            </Button>
          </div>

          {linkedEssays.length > 0 ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {linkedEssays.map((essay) => (
                <li key={essay.id}>
                  <Link
                    href={`/cteni/eseje/${essay.id}`}
                    className="focus-ring flex items-center gap-3 rounded-xl border p-2.5 transition-colors hover:bg-accent"
                  >
                    <EssayCover essay={essay} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{essay.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {essay.bookTitle ?? essay.sourceTitle ?? "Nad rámec četby"}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
              Zatím žádná esej. Připoj ty, jejichž teorii jsi v projektu zkoušel:a. Uvidí je všichni na stránce projektu.
            </p>
          )}

          <div className="space-y-2 rounded-xl border border-dashed p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <PrivateNote>Jak to dopadlo, vidíš jen ty a kouči</PrivateNote>
              <Button size="sm" variant="ghost" onClick={() => setDialog("atp")}>
                <PenLine aria-hidden />
                {card.atp ? "Upravit" : "Popsat"}
              </Button>
            </div>
            <p className={card.atp ? "text-sm leading-relaxed whitespace-pre-line" : "text-sm text-muted-foreground italic"}>
              {card.atp ?? "Co konkrétně jsi zkoušel:a, jak, s kým, co se stalo a proč."}
            </p>
          </div>
        </TabsContent>
      </Tabs>

      <MemberCardDialog
        open={dialog === "card"}
        onOpenChange={(open) => setDialog(open ? "card" : null)}
        projectId={projectId}
        projectName={projectName}
        profileId={profileId}
        card={card}
      />
      <PremotorolaDialog
        open={dialog === "pre"}
        onOpenChange={(open) => setDialog(open ? "pre" : null)}
        projectId={projectId}
        projectName={projectName}
        profileId={profileId}
        premotorola={card.premotorola}
      />
      <PostmotorolaDialog
        open={dialog === "post"}
        onOpenChange={(open) => setDialog(open ? "post" : null)}
        projectId={projectId}
        profileId={profileId}
        premotorola={card.premotorola}
        postmotorola={editingPost}
      />
      <EssayPickerDialog
        open={dialog === "essays"}
        onOpenChange={(open) => setDialog(open ? "essays" : null)}
        projectId={projectId}
        profileId={profileId}
        essays={myEssays}
        linkedIds={linkedEssays.map((essay) => essay.id)}
      />
      <AtpTextDialog
        open={dialog === "atp"}
        onOpenChange={(open) => setDialog(open ? "atp" : null)}
        projectId={projectId}
        profileId={profileId}
        atp={card.atp}
      />
    </section>
  )
}
