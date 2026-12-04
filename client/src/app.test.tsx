import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { TutorialCard } from "./components/TutorialCard";
import { ApiError } from "./lib/api";
import { periodLabel } from "./lib/billing";
import { Lessons } from "./pages/Lessons";
import { Membership } from "./pages/Membership";
import { TutorialPage } from "./pages/TutorialPage";
import { baseMe, renderWithStudio } from "./test-utils";
import type { Tutorial } from "./lib/types";

const premium: Tutorial = {
  id: "kaleidoscope", title: "The Kaleidoscope bag", summary: "Square beads", level: "Intermediate",
  duration: "48 min", image: "/images/kaleidoscope.jpg", premium: true,
};

describe("TutorialCard", () => {
  it("shows a lock on premium tutorials for non-members", async () => {
    renderWithStudio(<TutorialCard tutorial={premium} unlocked={false} />);
    await act(async () => {});
    expect(screen.getByText("🔒 Members")).toBeInTheDocument();
  });

  it("shows unlocked for members", async () => {
    renderWithStudio(<TutorialCard tutorial={premium} unlocked />);
    await act(async () => {});
    expect(screen.getByText("✓ Unlocked")).toBeInTheDocument();
  });
});

describe("periodLabel", () => {
  it("turns ISO durations into words", () => {
    expect(periodLabel("P1M")).toBe("month");
    expect(periodLabel("P1Y")).toBe("year");
    expect(periodLabel(null)).toBeNull();
  });
});

describe("TutorialPage", () => {
  const renderAt = (api: object) =>
    renderWithStudio(
      <Routes><Route path="/tutorials/:id" element={<TutorialPage />} /></Routes>,
      { route: "/tutorials/kaleidoscope", api },
    );

  it("shows the members-only panel when the server says 403", async () => {
    renderAt({ tutorial: vi.fn().mockRejectedValue(new ApiError(403, { error: "membership_required", tutorial: premium })) });
    expect(await screen.findByText(/This tutorial is for members/)).toBeInTheDocument();
  });

  it("shows the steps when the server allows it", async () => {
    renderAt({ tutorial: vi.fn().mockResolvedValue({ ...premium, steps: ["Plan your colours"] }) });
    expect(await screen.findByText("Plan your colours")).toBeInTheDocument();
  });
});

describe("Membership paywall", () => {
  it("lists only membership packages, with the yearly one highlighted", async () => {
    renderWithStudio(<Membership />);
    expect(await screen.findByText("Monthly membership")).toBeInTheDocument();
    expect(screen.getByText("Yearly membership")).toBeInTheDocument();
    expect(screen.getByText("Best value")).toBeInTheDocument();
    expect(screen.queryByText("1:1 lesson with Adunni")).not.toBeInTheDocument();
  });

  it("purchases the chosen package and refreshes membership", async () => {
    const me = vi.fn().mockResolvedValueOnce(baseMe()).mockResolvedValue(baseMe({ isMember: true }));
    const { billing } = renderWithStudio(<Membership />, { api: { me } });
    await userEvent.click((await screen.findAllByRole("button", { name: "Join" }))[0]);
    expect(billing.purchase).toHaveBeenCalledWith(expect.objectContaining({ identifier: "$rc_monthly" }));
    expect(await screen.findByText(/You're a member/)).toBeInTheDocument();
  });

  it("tells the customer they weren't charged when they cancel", async () => {
    renderWithStudio(<Membership />, { billing: { purchase: vi.fn().mockResolvedValue("cancelled") } });
    await userEvent.click((await screen.findAllByRole("button", { name: "Join" }))[0]);
    expect(await screen.findByText(/haven't been charged/)).toBeInTheDocument();
  });
});

describe("Lessons", () => {
  it("hides the booking form until there's a credit", async () => {
    renderWithStudio(<Lessons />);
    expect(await screen.findByText("1:1 lesson with Adunni")).toBeInTheDocument();
    expect(screen.queryByText("Book your lesson")).not.toBeInTheDocument();
  });

  it("books a lesson using a credit", async () => {
    const me = vi.fn().mockResolvedValueOnce(baseMe({ lessonCredits: 1 })).mockResolvedValue(baseMe({ lessonCredits: 0 }));
    const bookLesson = vi.fn().mockResolvedValue({ bookingUrl: "https://example.com/book", lessonCredits: 0 });
    renderWithStudio(<Lessons />, { api: { me, bookLesson } });

    await userEvent.type(await screen.findByLabelText(/What would you like/), "Handles");
    const date = screen.getByLabelText(/Preferred date/);
    await userEvent.type(date, "2026-12-12");
    await userEvent.click(screen.getByRole("button", { name: /Use 1 credit/ }));

    await waitFor(() => expect(bookLesson).toHaveBeenCalledWith("Handles", "2026-12-12"));
    expect(await screen.findByText(/Booked/)).toBeInTheDocument();
  });
});
