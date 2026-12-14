import { describe, it, expect } from "vitest";
import { calculateStreak, computeHeatmap } from "@/app/(site)/(private)/utils";

describe("Streak & Activity Calculations", () => {
  it("returns 0 for empty or null dates", () => {
    expect(calculateStreak([])).toBe(0);
    expect(calculateStreak(null as unknown as string[])).toBe(0);
  });

  it("calculates streak correctly for consecutive days ending today", () => {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const twoDaysAgo = new Date();
    twoDaysAgo.setDate(today.getDate() - 2);

    const dates = [
      today.toISOString(),
      yesterday.toISOString(),
      twoDaysAgo.toISOString(),
    ];

    expect(calculateStreak(dates)).toBe(3);
  });

  it("returns 0 if the most recent entry is more than 1 day old", () => {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    expect(calculateStreak([threeDaysAgo.toISOString()])).toBe(0);
  });

  it("computes 20-cell heatmap with proper activity levels", () => {
    const today = new Date();
    const heatmap = computeHeatmap([today.toISOString(), today.toISOString()]);

    expect(heatmap).toHaveLength(20);
    // The last element (today) should have count 2 => level 2
    expect(heatmap[19]).toBe(2);
    // The first elements (no entries) should be level 0
    expect(heatmap[0]).toBe(0);
  });
});
