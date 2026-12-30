import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { BibleStudyGroup } from "@/lib/supabase/bible-study";
import { HouseholdStudyCard } from "./household-study-card";

vi.mock(
  "@/app/(protected)/bible-study/_components/add-bible-group-dialog",
  () => ({
    AddBibleStudyGroupDialog: ({ children }: { children: React.ReactNode }) =>
      children,
  }),
);

vi.stubGlobal("React", React);

const group: BibleStudyGroup = {
  id: "study-1",
  householdId: "home-1",
  leaderPersonId: "person-1",
  meetingDay: "Wednesday",
  meetingTime: "7:00 PM",
  status: "active",
  startDate: "2026-06-11",
  completedAt: null,
  statusNotes: "",
};

function render(value: BibleStudyGroup | undefined) {
  return renderToStaticMarkup(
    createElement(HouseholdStudyCard, {
      group: value,
      householdId: "home-1",
    }),
  );
}

describe("HouseholdStudyCard", () => {
  it("features the stored schedule without a redundant Active label", () => {
    const html = render(group);
    expect(html).toContain("Wednesday at 7:00 PM");
    expect(html).not.toContain("Active");
  });
  it("offers to start a study when the household has none", () => {
    const html = render(undefined);
    expect(html).toContain("No study group yet");
    expect(html).toContain("Start Bible Study");
  });
  it("keeps paused status and its explanation visible with the schedule", () => {
    const html = render({
      ...group,
      status: "paused",
      statusNotes: "Resumes in January",
    });
    expect(html).toContain("Wednesday at 7:00 PM");
    expect(html).toContain("Paused");
    expect(html).toContain("Resumes in January");
  });
  it("explains when a group has no schedule set", () => {
    expect(render({ ...group, meetingDay: "", meetingTime: "" })).toContain(
      "Schedule not set",
    );
  });
});
