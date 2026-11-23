import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FeedbackBoard } from "@/components/feedback/feedback-board";
import type { FeedbackProgress } from "@/lib/feedback/status";
import type { FeedbackWithAuthor } from "@/lib/feedback/types";

const fetchSpy = vi.spyOn(globalThis, "fetch");

beforeEach(() => {
  fetchSpy.mockReset();
});

const ISSUE_URL = "https://github.com/spirit-of-tap/Tappka/issues/5";

function note(id: string, overrides: Partial<FeedbackWithAuthor> = {}): FeedbackWithAuthor {
  return {
    id,
    author_profile_id: "p1",
    body: `note-${id}`,
    resolved_at: null,
    created_by_profile_id: "p1",
    updated_by_profile_id: "p1",
    github_issue_number: null,
    github_issue_url: null,
    created_at: "2026-07-09T10:00:00.000Z",
    updated_at: "2026-07-09T10:00:00.000Z",
    author: { id: "p1", name: "Jan", picture: null, role: "student" },
    ...overrides,
  };
}

function progress(entries: Record<string, FeedbackProgress>): Record<string, FeedbackProgress> {
  return entries;
}

describe("FeedbackBoard", () => {
  it("renders active notes and the form", () => {
    render(
      <FeedbackBoard
        initialActive={[note("a")]}
        initialArchived={[]}
        initialProgress={progress({ a: "idea" })}
        isAdmin={false}
      />,
    );
    expect(screen.getByText("note-a")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Odeslat/i })).toBeInTheDocument();
  });

  it("shows empty state when there are no active notes", () => {
    render(
      <FeedbackBoard initialActive={[]} initialArchived={[]} initialProgress={{}} isAdmin={false} />,
    );
    expect(screen.getByText(/Zatím tu není žádná zpětná vazba/i)).toBeInTheDocument();
  });

  it("renders the live progress of a note", () => {
    render(
      <FeedbackBoard
        initialActive={[note("a", { body: "Hotový nápad" })]}
        initialArchived={[]}
        initialProgress={progress({ a: "idea" })}
        isAdmin={false}
      />,
    );
    expect(screen.getByText("Nápad")).toBeInTheDocument();
  });

  it("shows Nápad immediately for a new note that got its issue", async () => {
    const created = note("new", {
      body: "Nový nápad",
      github_issue_number: 5,
      github_issue_url: ISSUE_URL,
    });
    fetchSpy.mockResolvedValueOnce({ ok: true, json: async () => ({ data: created }) } as Response);

    render(
      <FeedbackBoard initialActive={[]} initialArchived={[]} initialProgress={{}} isAdmin={false} />,
    );
    await userEvent.type(screen.getByRole("textbox"), "Nový nápad");
    await userEvent.click(screen.getByRole("button", { name: /Odeslat/i }));

    await waitFor(() => expect(screen.getByText("Nový nápad")).toBeInTheDocument());
    expect(screen.getByText("Nápad")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Otevřít na GitHubu/i })).toHaveAttribute(
      "href",
      ISSUE_URL,
    );
  });

  it("shows Bez issue for a new note whose issue could not be created", async () => {
    const created = note("new", { body: "Nápad bez issue" });
    fetchSpy.mockResolvedValueOnce({ ok: true, json: async () => ({ data: created }) } as Response);

    render(
      <FeedbackBoard initialActive={[]} initialArchived={[]} initialProgress={{}} isAdmin={false} />,
    );
    await userEvent.type(screen.getByRole("textbox"), "Nápad bez issue");
    await userEvent.click(screen.getByRole("button", { name: /Odeslat/i }));

    await waitFor(() => expect(screen.getByText("Nápad bez issue")).toBeInTheDocument());
    expect(screen.getByText("Bez issue")).toBeInTheDocument();
  });
});
