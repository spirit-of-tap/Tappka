"use client"

import { useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore } from "react"

import {
  ARTIFACT_HEIGHT,
  ARTIFACT_MESSAGE,
  ARTIFACT_SANDBOX,
  type ArtifactTheme,
} from "@/lib/training-sessions/interactive/protocol"
import type { PreparationPerson } from "@/lib/training-sessions/interactive/people"
import { buildArtifactSrcdoc } from "@/lib/training-sessions/interactive/srcdoc"
import { preparationStateSchema, type PreparationStateData } from "@/lib/training-sessions/interactive/state"
import { readThemeTokens, THEME_ATTRIBUTES } from "@/lib/training-sessions/interactive/theme"
import { cn } from "@/lib/utils"

interface ArtifactFrameProps {
  html: string
  /** Seeds the page's localStorage. Only read when the page (re)loads — later saves never restart it. */
  initialState: PreparationStateData
  onStateChange?: (data: PreparationStateData) => void
  onOverflowChange?: (overflow: boolean) => void
  /** The page has per-person content and wants Tappka's "Příprava pro" switcher. */
  onPersonalized?: () => void
  /** Who is looking (key, first name, role only). */
  viewer?: PreparationPerson | null
  /** Everyone coming to the TS, same shape as `viewer`. */
  people?: PreparationPerson[]
  /** Whose version the page shows; changes are sent in without restarting the page. */
  perspective?: string | null
  /** Fixed preview width in px (mobile preview); full width otherwise. */
  width?: number
  className?: string
}

const NO_PEOPLE: PreparationPerson[] = []

function subscribeTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [...THEME_ATTRIBUTES] })
  return () => observer.disconnect()
}

// A string snapshot, so useSyncExternalStore sees a stable value between renders.
function readThemeJson(): string {
  return JSON.stringify(readThemeTokens(document.documentElement))
}

function clampHeight(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null
  return Math.min(ARTIFACT_HEIGHT.max, Math.max(ARTIFACT_HEIGHT.min, Math.ceil(value)))
}

/**
 * Renders an interactive preparation in a sandboxed iframe (opaque origin,
 * CSP, localStorage shim). Messages are accepted only from this frame's own
 * window and only of the known types.
 */
export function ArtifactFrame({
  html,
  initialState,
  onStateChange,
  onOverflowChange,
  onPersonalized,
  viewer = null,
  people = NO_PEOPLE,
  perspective = null,
  width,
  className,
}: ArtifactFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState<number>(ARTIFACT_HEIGHT.initial)
  const themeJson = useSyncExternalStore(subscribeTheme, readThemeJson, () => null)

  // The theme the page boots with, frozen on first client render; later changes go in by
  // message so the page is not restarted. (Adjusting state during render, not in an effect.)
  const [bootTheme, setBootTheme] = useState<string | null>(null)
  if (bootTheme === null && themeJson !== null) setBootTheme(themeJson)

  // People as a string so a parent re-render with equal arrays does not restart the page.
  const peopleJson = JSON.stringify({ viewer, people })
  // The perspective the page boots with; later switches go in by message.
  const [bootPerspective] = useState(perspective)

  const srcdoc = useMemo(() => {
    if (bootTheme === null) return null
    const who = JSON.parse(peopleJson) as { viewer: PreparationPerson | null; people: PreparationPerson[] }
    return buildArtifactSrcdoc({
      html,
      state: initialState,
      theme: JSON.parse(bootTheme) as ArtifactTheme,
      viewer: who.viewer,
      people: who.people,
      perspective: bootPerspective,
    })
  }, [html, initialState, bootTheme, peopleJson, bootPerspective])

  const onMessage = useEffectEvent((event: MessageEvent) => {
    const frameWindow = iframeRef.current?.contentWindow
    if (!frameWindow || event.source !== frameWindow) return
    const message: unknown = event.data
    if (message === null || typeof message !== "object") return
    const { type } = message as { type?: unknown }
    if (type === ARTIFACT_MESSAGE.resize) {
      const next = clampHeight((message as { height?: unknown }).height)
      if (next !== null) setHeight(next)
    } else if (type === ARTIFACT_MESSAGE.overflow) {
      onOverflowChange?.((message as { overflow?: unknown }).overflow === true)
    } else if (type === ARTIFACT_MESSAGE.personalized) {
      onPersonalized?.()
    } else if (type === ARTIFACT_MESSAGE.storage) {
      const parsed = preparationStateSchema.safeParse({ data: (message as { data?: unknown }).data })
      if (parsed.success) onStateChange?.(parsed.data.data)
    }
  })

  useEffect(() => {
    const listener = (event: MessageEvent) => onMessage(event)
    window.addEventListener("message", listener)
    return () => window.removeEventListener("message", listener)
  }, [])

  useEffect(() => {
    if (themeJson === null) return
    // The frame has an opaque origin, so "*" is the only target that reaches it.
    iframeRef.current?.contentWindow?.postMessage({ type: ARTIFACT_MESSAGE.theme, theme: JSON.parse(themeJson) }, "*")
  }, [themeJson])

  useEffect(() => {
    if (perspective === null) return
    iframeRef.current?.contentWindow?.postMessage({ type: ARTIFACT_MESSAGE.perspective, key: perspective }, "*")
  }, [perspective])

  if (srcdoc === null) {
    return <div className={cn("w-full animate-pulse rounded-lg bg-muted", className)} style={{ height: ARTIFACT_HEIGHT.initial }} />
  }

  return (
    <iframe
      ref={iframeRef}
      title="Interaktivní příprava"
      sandbox={ARTIFACT_SANDBOX}
      srcDoc={srcdoc}
      referrerPolicy="no-referrer"
      className={cn("block max-w-full rounded-lg border bg-background", className)}
      style={{ height, width: width ?? "100%" }}
    />
  )
}
