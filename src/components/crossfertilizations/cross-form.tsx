"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { formatCrossDateTime } from "@/lib/crossfertilizations/rows"
import { CROSS_KINDS, CROSS_KIND_LABELS, CROSS_SELECT } from "@/lib/crossfertilizations/types"
import type { CrossKind, CrossRow, Crossfertilization } from "@/lib/crossfertilizations/types"
import { createClient } from "@/lib/supabase/client"
import { toLocalInputValue } from "@/lib/utils/datetime-input"

const TEXT_MAX = 2_000
const SHORT_TEXT_MAX = 200

interface CrossFormProps {
  profileId: string
  /** Row being edited; absent means a new manual cross. */
  row?: CrossRow
  onSuccess: (entry: Crossfertilization) => void
  onCancel: () => void
}

function timeOf(iso: string | null): string {
  return iso ? toLocalInputValue(new Date(iso)).slice(11) : ""
}

/** Same calendar day as `startLocal` ("2026-12-02T12:00"), at `endTime` ("13:00"). */
function endIso(startLocal: string, endTime: string): string | null {
  if (!endTime) return null
  return new Date(`${startLocal.slice(0, 10)}T${endTime}`).toISOString()
}

function clean(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

/**
 * Add a manual cross, or edit one. On a TS cross only the student's own fields are
 * editable: team, date and topic belong to the TS and are shown read-only.
 */
export function CrossForm({ profileId, row, onSuccess, onCancel }: CrossFormProps) {
  const isSessionCross = row?.trainingSessionId != null
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [kind, setKind] = useState<CrossKind>(row?.kind ?? "training_session")
  const [hostTeam, setHostTeam] = useState(row?.hostTeam ?? "")
  const [startsAt, setStartsAt] = useState(row ? toLocalInputValue(new Date(row.startsAt)) : "")
  const [endTime, setEndTime] = useState(timeOf(row?.endsAt ?? null))
  const [topic, setTopic] = useState(row?.topic ?? "")
  const [coach, setCoach] = useState(row?.coach ?? "")
  const [goal, setGoal] = useState(row?.goal ?? "")
  const [takeaway, setTakeaway] = useState(row?.takeaway ?? "")
  const [learningContractLink, setLearningContractLink] = useState(row?.learningContractLink ?? "")

  function validate(): string | null {
    if (isSessionCross) return null
    if (!startsAt) return "Zadej datum a čas crossu"
    if (new Date(startsAt).getTime() > Date.now()) return "Cross nemůže být v budoucnu"
    if (!clean(topic)) return "Zadej téma"
    const end = endIso(startsAt, endTime)
    if (end && new Date(end) < new Date(startsAt)) return "Konec musí být po začátku"
    return null
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const problem = validate()
    setError(problem)
    if (problem) return

    setLoading(true)
    try {
      const supabase = createClient()
      const reflection = {
        coach: clean(coach),
        goal: clean(goal),
        takeaway: clean(takeaway),
        learning_contract_link: clean(learningContractLink),
        updated_at: new Date().toISOString(),
      }
      const fields = isSessionCross
        ? reflection
        : {
            ...reflection,
            kind,
            host_team: clean(hostTeam),
            starts_at: new Date(startsAt).toISOString(),
            ends_at: endIso(startsAt, endTime),
            topic: clean(topic),
          }

      const result = row?.entryId
        ? await supabase.from("crossfertilizations").update(fields).eq("id", row.entryId).select(CROSS_SELECT).single()
        : await supabase
            .from("crossfertilizations")
            .insert({
              ...fields,
              profile_id: profileId,
              ...(isSessionCross ? { training_session_id: row?.trainingSessionId, kind: "training_session" as const } : {}),
            })
            .select(CROSS_SELECT)
            .single()
      if (result.error) throw result.error

      toast.success(row ? "Cross uložen" : "Cross přidán")
      onSuccess(result.data)
    } catch {
      setError("Cross se nepodařilo uložit. Zkus to prosím znovu.")
      toast.error("Nepodařilo se uložit cross")
    } finally {
      setLoading(false)
    }
  }

  return (
    // noValidate: the inline error box owns all messaging.
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && (
        <div role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive-strong">
          {error}
        </div>
      )}

      {isSessionCross && row ? (
        <div className="rounded-lg border bg-muted/40 p-3 text-sm">
          <p className="font-medium">{row.topic}</p>
          <p className="text-muted-foreground">
            {[row.hostTeam, formatCrossDateTime(row.startsAt, row.endsAt)].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Tým, datum a téma se berou z TS.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cross-kind">Typ crossu</Label>
              <Select value={kind} onValueChange={(value) => setKind(value as CrossKind)}>
                <SelectTrigger id="cross-kind">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CROSS_KINDS.map((value) => (
                    <SelectItem key={value} value={value}>
                      {CROSS_KIND_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cross-team">Tým</Label>
              <Input
                id="cross-team"
                value={hostTeam}
                maxLength={SHORT_TEXT_MAX}
                onChange={(e) => setHostTeam(e.target.value)}
                placeholder="Např. Komunita"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[2fr_1fr]">
            <div className="space-y-2">
              <Label htmlFor="cross-starts-at">Datum a začátek *</Label>
              <Input
                id="cross-starts-at"
                type="datetime-local"
                value={startsAt}
                max={toLocalInputValue(new Date())}
                onChange={(e) => setStartsAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cross-ends-at">Konec</Label>
              <Input id="cross-ends-at" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="cross-topic">Téma *</Label>
            <Input
              id="cross-topic"
              value={topic}
              maxLength={SHORT_TEXT_MAX}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="O čem setkání bylo"
            />
          </div>
        </>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="cross-coach">Kouč:ka</Label>
          <Input
            id="cross-coach"
            value={coach}
            maxLength={SHORT_TEXT_MAX}
            onChange={(e) => setCoach(e.target.value)}
            placeholder="Kdo setkání koučoval"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cross-goal">Cíl</Label>
          <Input
            id="cross-goal"
            value={goal}
            maxLength={SHORT_TEXT_MAX}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Co mělo setkání přinést"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="cross-takeaway">Co jsem si odnesl:a</Label>
        <Textarea
          id="cross-takeaway"
          value={takeaway}
          maxLength={TEXT_MAX}
          onChange={(e) => setTakeaway(e.target.value)}
          placeholder="Poznatky, nápady a uvědomění z crossu"
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="cross-learning-contract">Propojení s Learning Contractem</Label>
        <Textarea
          id="cross-learning-contract"
          value={learningContractLink}
          maxLength={TEXT_MAX}
          onChange={(e) => setLearningContractLink(e.target.value)}
          placeholder="Ke kterému cíli z Learning Contractu se cross váže"
          rows={2}
        />
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Zrušit
        </Button>
        <Button type="submit" disabled={loading}>
          {loading && <Loader2 className="size-4 animate-spin" />}
          {row ? "Uložit" : "Přidat cross"}
        </Button>
      </div>
    </form>
  )
}
