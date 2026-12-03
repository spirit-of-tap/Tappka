import { act, render } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { ARTIFACT_HEIGHT, ARTIFACT_MESSAGE } from "@/lib/training-sessions/interactive/protocol"

import { ArtifactFrame } from "./artifact-frame"

function renderFrame(props: Partial<Parameters<typeof ArtifactFrame>[0]> = {}) {
  const view = render(<ArtifactFrame html="<p>Kvíz</p>" initialState={{ a: "1" }} {...props} />)
  const iframe = view.container.querySelector("iframe")
  if (!iframe) throw new Error("iframe not rendered")
  return iframe
}

function send(source: MessageEventSource | null, data: unknown) {
  act(() => {
    window.dispatchEvent(new MessageEvent("message", { data, source }))
  })
}

describe("ArtifactFrame", () => {
  it("sandboxes the page without same-origin access", () => {
    const iframe = renderFrame()
    expect(iframe.getAttribute("sandbox")).toBe("allow-scripts allow-popups allow-popups-to-escape-sandbox")
    expect(iframe.getAttribute("srcdoc")).toContain("<p>Kvíz</p>")
  })

  it("resizes to the reported height, clamped", () => {
    const iframe = renderFrame()
    send(iframe.contentWindow, { type: ARTIFACT_MESSAGE.resize, height: 900 })
    expect(iframe.style.height).toBe("900px")
    send(iframe.contentWindow, { type: ARTIFACT_MESSAGE.resize, height: 10_000_000 })
    expect(iframe.style.height).toBe(`${ARTIFACT_HEIGHT.max}px`)
  })

  it("passes valid storage snapshots on", () => {
    const onStateChange = vi.fn()
    const iframe = renderFrame({ onStateChange })
    send(iframe.contentWindow, { type: ARTIFACT_MESSAGE.storage, data: { "kviz:q1": "b" } })
    expect(onStateChange).toHaveBeenCalledWith({ "kviz:q1": "b" })
    send(iframe.contentWindow, { type: ARTIFACT_MESSAGE.storage, data: { bad: 1 } })
    expect(onStateChange).toHaveBeenCalledTimes(1)
  })

  it("ignores messages from any other window", () => {
    const onStateChange = vi.fn()
    const iframe = renderFrame({ onStateChange })
    send(window, { type: ARTIFACT_MESSAGE.storage, data: { a: "x" } })
    send(null, { type: ARTIFACT_MESSAGE.resize, height: 900 })
    expect(onStateChange).not.toHaveBeenCalled()
    expect(iframe.style.height).toBe(`${ARTIFACT_HEIGHT.initial}px`)
  })
})
