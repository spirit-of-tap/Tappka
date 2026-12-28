import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import JSZip from "jszip"
import { afterEach, describe, expect, it, vi } from "vitest"

import { PortfolioUploader } from "./portfolio-uploader"

async function portfolioFile(sheetNames: string[]): Promise<File> {
  const zip = new JSZip()
  const sheets = sheetNames.map((name, i) => `<sheet name="${name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")
  zip.file(
    "xl/workbook.xml",
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
      `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets}</sheets></workbook>`,
  )
  const bytes = await zip.generateAsync({ type: "uint8array" })
  return new File([bytes], "portfolio.xlsx", {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  })
}

function mockGenerate(headers: Record<string, string>) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(new Blob(["xlsx"]), { status: 200, headers }))
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

async function upload(sheetNames: string[]) {
  const { container } = render(<PortfolioUploader />)
  const input = container.querySelector('input[type="file"]') as HTMLInputElement
  fireEvent.change(input, { target: { files: [await portfolioFile(sheetNames)] } })
  await screen.findByText("Listy, které Tappka umí vyplnit")
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("PortfolioUploader", () => {
  it("offers the Crossfertilizace sheet next to Eseje", async () => {
    await upload(["Přehled", "Crossfertilizace", "Eseje"])
    expect(screen.getByText("Crossfertilizace")).toBeInTheDocument()
    expect(screen.getByText("Eseje")).toBeInTheDocument()
    expect(screen.queryByText("Přehled")).not.toBeInTheDocument()
    expect(screen.getByText(/crossy z modulu Crossy/)).toBeInTheDocument()
  })

  it("sends only the ticked sheets and reports what was filled", async () => {
    const fetchMock = mockGenerate({ "X-Essay-Count": "0", "X-Cross-Count": "3", "X-Cross-Capacity": "22" })
    await upload(["Crossfertilizace", "Eseje"])

    fireEvent.click(screen.getByText("Eseje"))
    fireEvent.click(screen.getByRole("button", { name: /Vyplnit portfolio/ }))

    await screen.findByText("Portfolio je připraveno")
    const body = fetchMock.mock.calls[0][1].body as FormData
    expect(body.getAll("sheets")).toEqual(["Crossfertilizace"])
    expect(screen.getByText("Crossfertilizace (3)")).toBeInTheDocument()
    expect(screen.queryByText(/nejstarších/)).not.toBeInTheDocument()
  })

  it("warns when there are more crosses than rows in the sheet", async () => {
    mockGenerate({ "X-Essay-Count": "5", "X-Cross-Count": "25", "X-Cross-Capacity": "22" })
    await upload(["Crossfertilizace", "Eseje"])

    fireEvent.click(screen.getByRole("button", { name: /Vyplnit portfolio/ }))

    await waitFor(() => expect(screen.getByText(/Crossů máš 25/)).toBeInTheDocument())
    expect(screen.getByText(/Vyplnilo se 22 nejstarších/)).toBeInTheDocument()
  })
})
