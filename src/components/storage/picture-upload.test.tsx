import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { PictureUpload } from "./picture-upload"

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

describe("PictureUpload", () => {
  it("never submits the form it sits in (e.g. the project edit dialog)", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <PictureUpload context="project" entityId="project-1" currentPictureKey="project/project-1/logo.webp" />
      </form>,
    )

    for (const button of screen.getAllByRole("button")) await user.click(button)

    expect(onSubmit).not.toHaveBeenCalled()
  })
})
