import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NewFeedbackForm } from "@/components/feedback/new-feedback-form";

const fetchSpy = vi.spyOn(globalThis, "fetch");

beforeEach(() => {
  fetchSpy.mockReset();
});

describe("NewFeedbackForm", () => {
  it("tells the author the note becomes a public GitHub issue", () => {
    render(<NewFeedbackForm onCreated={vi.fn()} />);
    expect(screen.getByText(/zveřejní jako issue na veřejném GitHubu/i)).toBeInTheDocument();
  });

  it("disables submit when empty", () => {
    render(<NewFeedbackForm onCreated={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Odeslat/i })).toBeDisabled();
  });

  it("posts body and calls onCreated, then clears", async () => {
    const created = { id: "f1", body: "Ahoj", author: { id: "p1", name: "Já", picture: null, role: "student" } };
    fetchSpy.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: created }),
    } as Response);
    const onCreated = vi.fn();

    render(<NewFeedbackForm onCreated={onCreated} />);
    const textarea = screen.getByRole("textbox");
    await userEvent.type(textarea, "Ahoj");
    await userEvent.click(screen.getByRole("button", { name: /Odeslat/i }));

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(created));
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/feedback",
      expect.objectContaining({ method: "POST" }),
    );
    expect((textarea as HTMLTextAreaElement).value).toBe("");
  });

  it("shows an error toast when the post fails", async () => {
    const toastModule = await import("sonner");
    const errorSpy = vi.spyOn(toastModule.toast, "error").mockImplementation(() => "");
    fetchSpy.mockResolvedValueOnce({ ok: false, json: async () => ({}) } as Response);

    render(<NewFeedbackForm onCreated={vi.fn()} />);
    await userEvent.type(screen.getByRole("textbox"), "Ahoj");
    await userEvent.click(screen.getByRole("button", { name: /Odeslat/i }));

    await waitFor(() => expect(errorSpy).toHaveBeenCalled());
  });
});
