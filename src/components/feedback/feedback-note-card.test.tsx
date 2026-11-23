import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FeedbackNoteCard } from "@/components/feedback/feedback-note-card";
import type { FeedbackProgress } from "@/lib/feedback/status";
import type { FeedbackWithAuthor } from "@/lib/feedback/types";

const fetchSpy = vi.spyOn(globalThis, "fetch");

beforeEach(() => {
  fetchSpy.mockReset();
});

const base: FeedbackWithAuthor = {
  id: "f1",
  author_profile_id: "p1",
  body: "Přidejte tmavý režim",
  resolved_at: null,
  created_by_profile_id: "p1",
  updated_by_profile_id: "p1",
  github_issue_number: null,
  github_issue_url: null,
  created_at: "2026-07-09T10:00:00.000Z",
  updated_at: "2026-07-09T10:00:00.000Z",
  author: { id: "p1", name: "Jan Novák", picture: null, role: "student" },
};

const ISSUE_URL = "https://github.com/spirit-of-tap/Tappka/issues/123";

function renderCard(
  overrides: Partial<FeedbackWithAuthor> = {},
  progress: FeedbackProgress = "unlinked",
  isAdmin = false,
) {
  return render(
    <FeedbackNoteCard
      feedback={{ ...base, ...overrides }}
      progress={progress}
      isAdmin={isAdmin}
      onDeleted={vi.fn()}
    />,
  );
}

describe("FeedbackNoteCard", () => {
  it("renders body and author with role badge", () => {
    renderCard();
    expect(screen.getByText("Přidejte tmavý režim")).toBeInTheDocument();
    expect(screen.getByText("Jan Novák")).toBeInTheDocument();
    expect(screen.getByText("Student:ka")).toBeInTheDocument();
  });

  it.each([
    ["idea", "Nápad"],
    ["in_progress", "V přípravě"],
    ["bug", "Chyba"],
    ["done", "Hotovo"],
    ["unlinked", "Bez issue"],
  ] as const)("shows the %s progress badge as %s", (progress, label) => {
    renderCard({}, progress);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("links to the GitHub issue when one exists", () => {
    renderCard({ github_issue_number: 123, github_issue_url: ISSUE_URL }, "idea");

    const link = screen.getByRole("link", { name: /Otevřít na GitHubu/i });
    expect(link).toHaveAttribute("href", ISSUE_URL);
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("has no GitHub link when the note was never posted", () => {
    renderCard();
    expect(screen.queryByRole("link", { name: /Otevřít na GitHubu/i })).not.toBeInTheDocument();
  });

  it("never offers resolve or archive actions", () => {
    renderCard({}, "idea", true);
    expect(screen.queryByRole("button", { name: /Archivovat/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Obnovit/i })).not.toBeInTheDocument();
  });

  it("hides delete from non-admins", () => {
    renderCard();
    expect(screen.queryByRole("button", { name: /Smazat/i })).not.toBeInTheDocument();
  });

  it("lets admins delete a note", async () => {
    fetchSpy.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) } as Response);
    const onDeleted = vi.fn();

    render(
      <FeedbackNoteCard
        feedback={base}
        progress="unlinked"
        isAdmin
        onDeleted={onDeleted}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Smazat/i }));

    await waitFor(() => expect(onDeleted).toHaveBeenCalledWith("f1"));
  });

  it("shows an error toast when deleting fails", async () => {
    const toastModule = await import("sonner");
    const errorSpy = vi.spyOn(toastModule.toast, "error").mockImplementation(() => "");
    fetchSpy.mockResolvedValueOnce({ ok: false, json: async () => ({}) } as Response);

    render(
      <FeedbackNoteCard
        feedback={base}
        progress="unlinked"
        isAdmin
        onDeleted={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Smazat/i }));

    await waitFor(() => expect(errorSpy).toHaveBeenCalled());
  });
});
