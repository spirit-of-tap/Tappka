"use client"

import { useCallback, useEffect, useRef } from "react"
import { toast } from "sonner"

import { stateBytes, type PreparationStateData } from "@/lib/training-sessions/interactive/state"

const SAVE_DEBOUNCE_MS = 1_000
/** Browsers cap keepalive request bodies at 64 KiB; bigger snapshots use a normal request. */
const KEEPALIVE_MAX_BYTES = 60_000
const SAVE_ERROR_MESSAGE = "Odpovědi se nepodařilo uložit"

export function preparationStateUrl(sessionId: string): string {
  return `/api/training-sessions/${sessionId}/preparation/state`
}

interface PreparationStateSaver {
  /** Queue the latest snapshot; saved after a short pause. */
  save: (data: PreparationStateData) => void
  /** "Začít znovu": cancel pending saves and delete the saved answers. */
  reset: () => Promise<boolean>
}

/**
 * Debounced bridge from the sandboxed page's localStorage to the database.
 * Flushes when the tab is hidden or closed, so answers are not lost.
 */
export function usePreparationStateSaver(sessionId: string): PreparationStateSaver {
  const pendingRef = useRef<PreparationStateData | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const failedRef = useRef(false)

  const flush = useCallback(
    async (options: { keepalive?: boolean } = {}) => {
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = null
      const data = pendingRef.current
      if (data === null) return
      pendingRef.current = null
      const body = JSON.stringify({ data })
      try {
        const res = await fetch(preparationStateUrl(sessionId), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: options.keepalive === true && stateBytes(data) < KEEPALIVE_MAX_BYTES,
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        failedRef.current = false
      } catch {
        // One toast per failure streak; the next change retries with the full snapshot.
        if (!failedRef.current) toast.error(SAVE_ERROR_MESSAGE)
        failedRef.current = true
      }
    },
    [sessionId],
  )

  const save = useCallback(
    (data: PreparationStateData) => {
      pendingRef.current = data
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => void flush(), SAVE_DEBOUNCE_MS)
    },
    [flush],
  )

  const reset = useCallback(async () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
    pendingRef.current = null
    try {
      const res = await fetch(preparationStateUrl(sessionId), { method: "DELETE" })
      return res.ok
    } catch {
      return false
    }
  }, [sessionId])

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush({ keepalive: true })
    }
    const onPageHide = () => void flush({ keepalive: true })
    document.addEventListener("visibilitychange", onHide)
    window.addEventListener("pagehide", onPageHide)
    return () => {
      document.removeEventListener("visibilitychange", onHide)
      window.removeEventListener("pagehide", onPageHide)
      // Client-side navigation away from the TS: save what is pending.
      void flush({ keepalive: true })
    }
  }, [flush])

  return { save, reset }
}
