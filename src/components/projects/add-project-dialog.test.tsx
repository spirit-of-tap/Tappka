import { beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { AddProjectDialog, type ProjectOption } from "./add-project-dialog"

const push = vi.fn()
const joinProject = vi.fn()
const createProject = vi.fn()

vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }))
vi.mock("@/lib/projects/mutations", () => ({
  joinProject: (...args: unknown[]) => joinProject(...args),
  createProject: (...args: unknown[]) => createProject(...args),
}))

const ME = "p-me"
const TEAM = { id: "4bc61b18-310b-48fc-808e-73f161b42c57", name: "Tuuli", color: null, picture: null, ico: null }
const ILMA: ProjectOption = {
  id: "project-ilma",
  name: "Ilma Studio",
  logo: null,
  teamName: "Tuuli",
  teamColor: null,
  memberCount: 3,
  isMember: false,
}

function renderDialog() {
  const user = userEvent.setup()
  render(
    <AddProjectDialog
      open
      onOpenChange={vi.fn()}
      profileId={ME}
      projects={[ILMA]}
      teams={[TEAM]}
      defaultTeamId={TEAM.id}
    />,
  )
  return { user }
}

beforeEach(() => {
  push.mockReset()
  joinProject.mockReset().mockResolvedValue(undefined)
  createProject.mockReset().mockResolvedValue({ ok: true, projectId: "project-new" })
})

describe("AddProjectDialog", () => {
  it("offers to join a look-alike project instead of creating a duplicate", async () => {
    const { user } = renderDialog()
    await user.type(screen.getByLabelText("Název projektu"), "ilma studjo")

    expect(screen.getByText("Není to některý z těchhle?")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Připojit se" }))

    await waitFor(() => expect(joinProject).toHaveBeenCalledWith({}, ILMA.id, ME))
    expect(push).toHaveBeenCalledWith("/projekty/project-ilma")
    expect(createProject).not.toHaveBeenCalled()
  })

  it("does not let an existing name be created again", async () => {
    const { user } = renderDialog()
    await user.type(screen.getByLabelText("Název projektu"), " ILMA STUDIO")

    expect(screen.getByText("Tenhle projekt už existuje")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Založit projekt" })).toBeDisabled()
  })

  it("creates a new project under the person's team", async () => {
    const { user } = renderDialog()
    await user.type(screen.getByLabelText("Název projektu"), "Kafe na kolech")
    await user.click(screen.getByRole("button", { name: "Založit projekt" }))

    await waitFor(() =>
      expect(createProject).toHaveBeenCalledWith({}, ME, { name: "Kafe na kolech", accounting_team_id: TEAM.id }),
    )
    expect(push).toHaveBeenCalledWith("/projekty/project-new")
  })
})
