import { describe, expect, it } from "vitest"

import { ARTIFACT_CSP, buildArtifactSrcdoc } from "./srcdoc"
import { BOOT_ELEMENT_ID } from "./shim"

const THEME = { mode: "light" as const, tokens: { background: "oklch(0.98 0.01 80)", primary: "oklch(0.5 0.1 40)" } }

describe("buildArtifactSrcdoc", () => {
  it("puts the CSP and shim before any of the page's own markup", () => {
    const html = "<!doctype html><html lang=\"cs\"><head><script>window.evil = 1</script></head><body>Kvíz</body></html>"
    const doc = buildArtifactSrcdoc({ html, state: {}, theme: THEME })
    expect(doc.startsWith("<!doctype html>")).toBe(true)
    const csp = doc.indexOf("Content-Security-Policy")
    const shim = doc.indexOf("window.tappka")
    const own = doc.indexOf("window.evil")
    expect(csp).toBeGreaterThan(0)
    expect(csp).toBeLessThan(shim)
    expect(shim).toBeLessThan(own)
    expect(doc.endsWith(html)).toBe(true)
  })

  it("works for a bare fragment without <html> or <head>", () => {
    const doc = buildArtifactSrcdoc({ html: "<div>Ahoj</div>", state: {}, theme: THEME })
    expect(doc.indexOf("Content-Security-Policy")).toBeLessThan(doc.indexOf("<div>Ahoj</div>"))
  })

  it("blocks network access from the page", () => {
    expect(ARTIFACT_CSP).toContain("connect-src 'none'")
    expect(ARTIFACT_CSP).toContain("form-action 'none'")
    expect(ARTIFACT_CSP).toContain("base-uri 'none'")
  })

  it("cannot be broken out of by saved answers", () => {
    const state = { a: "</script><script>alert(1)</script>", b: "<!-- x", c: "line\u2028sep\u2029end" }
    const doc = buildArtifactSrcdoc({ html: "<p>x</p>", state, theme: THEME })
    const bootStart = doc.indexOf(`id="${BOOT_ELEMENT_ID}">`)
    const bootEnd = doc.indexOf("</script>", bootStart)
    const boot = doc.slice(doc.indexOf(">", bootStart) + 1, bootEnd)
    expect(boot).not.toContain("<")
    expect(boot).not.toMatch(/[\u2028\u2029]/)
    expect(JSON.parse(boot).state).toEqual(state)
  })

  it("strips characters that could escape the theme style block", () => {
    const doc = buildArtifactSrcdoc({
      html: "<p>x</p>",
      state: {},
      theme: { mode: "dark", tokens: { background: "red;}</style><script>alert(1)</script>" } },
    })
    const style = doc.slice(doc.indexOf("<style"), doc.indexOf("</style>"))
    expect(style).not.toContain("<script")
    expect(style).toContain("--tappka-background:")
    expect(doc).toContain("color-scheme:dark")
  })
})

describe("buildArtifactSrcdoc people", () => {
  it("boots with the viewer as the shown perspective and only page-safe person fields", () => {
    const viewer = { key: "ondrej", firstName: "Ondřej", role: "facilitace" as const }
    const doc = buildArtifactSrcdoc({ html: "<p>x</p>", state: {}, theme: THEME, viewer, people: [viewer] })
    const start = doc.indexOf(`id="${BOOT_ELEMENT_ID}">`)
    const boot = JSON.parse(doc.slice(doc.indexOf(">", start) + 1, doc.indexOf("</script>", start)))
    expect(boot.viewer).toEqual(viewer)
    expect(boot.perspective).toBe("ondrej")
  })
})
