import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DashboardHero } from "./dashboard-hero";

// Friday 4 December 2026, 9:00 in Prague — the day from the feedback in #240.
const FRIDAY = new Date("2026-12-04T08:00:00Z");

describe("DashboardHero", () => {
  it("greets with a plain „Ahoj, <name>!“ — no weekday wish (#239–#241)", () => {
    render(<DashboardHero firstName="Lauro" now={FRIDAY} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^Ahoj, Lauro!$/);
    expect(screen.queryByText(/Hezk/)).not.toBeInTheDocument();
  });

  it("falls back to „Ahoj!“ without a name", () => {
    render(<DashboardHero firstName="" now={FRIDAY} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^Ahoj!$/);
  });

  it("keeps the date above the greeting", () => {
    render(<DashboardHero firstName="Lauro" now={FRIDAY} />);

    expect(screen.getByText("pátek 4. prosince")).toBeInTheDocument();
  });
});
