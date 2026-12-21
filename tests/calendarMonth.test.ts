import { describe, expect, it } from "vitest";
import { CalendarMonth, visibleCalendarWeeks } from "../src/ui/CalendarMonth";

describe("CalendarMonth", () => {
  it("builds a Monday-first six-week calendar", () => {
    const days = CalendarMonth.build(2026, 10);
    expect(days).toHaveLength(42);
    expect(days[0]).toMatchObject({
      key: "2026-10-26",
      day: 26,
      inCurrentMonth: false,
    });
    expect(days.find((day) => day.key === "2026-11-14")).toMatchObject({
      inCurrentMonth: true,
      day: 14,
    });
  });

  it("supports Sunday-first calendars", () => {
    const days = CalendarMonth.build(2026, 10, "sunday");
    expect(days[0]?.key).toBe("2026-11-01");
  });

  it("shows only the selected week until the mobile calendar is expanded", () => {
    const weeks = ["w0", "w1", "w2", "w3", "w4", "w5"];
    expect(visibleCalendarWeeks(weeks, 2, false)).toEqual(["w2"]);
    expect(visibleCalendarWeeks(weeks, 2, true)).toEqual(weeks);
  });
});
