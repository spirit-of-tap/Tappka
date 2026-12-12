"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { useOptionalTimer } from "./timer-provider"

/** Query param the PWA manifest shortcut appends to `/cas`. */
export const TIMER_SHORTCUT_PARAM = "timer"
export const TIMER_SHORTCUT_VALUE = "start"

/**
 * Handles the PWA manifest shortcut (`/cas?timer=start`): opens the stop sheet
 * (running-timer detail) when a timer runs, otherwise the start sheet. The
 * param is stripped afterwards so a refresh does not reopen the sheet.
 */
export function TimerShortcut() {
  const timer = useOptionalTimer()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const handledQuery = React.useRef<string | null>(null)

  const query = searchParams.toString()

  React.useEffect(() => {
    if (!timer || searchParams.get(TIMER_SHORTCUT_PARAM) !== TIMER_SHORTCUT_VALUE) return
    if (handledQuery.current === query) return
    handledQuery.current = query

    if (timer.active) timer.openStopSheet()
    else timer.openStartSheet()

    const params = new URLSearchParams(query)
    params.delete(TIMER_SHORTCUT_PARAM)
    const rest = params.toString()
    router.replace(rest ? `${pathname}?${rest}` : pathname, { scroll: false })
  }, [timer, searchParams, query, pathname, router])

  return null
}
