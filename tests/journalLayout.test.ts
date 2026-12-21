import { describe, expect, it } from "vitest";
import { getJournalLayout } from "../src/ui/JournalLayout";

describe("journal layout", () => {
  it("moves writing into a dedicated overlay on mobile", () => {
    expect(getJournalLayout(true)).toEqual({
      mode: "mobile",
      showCalendar: true,
      composerPlacement: "overlay",
    });
  });

  it("uses the writing-only layout on desktop", () => {
    expect(getJournalLayout(false)).toEqual({
      mode: "desktop",
      showCalendar: false,
      composerPlacement: "top",
    });
  });
});
