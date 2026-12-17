import { NextResponse } from "next/server";

export const revalidate = 1800; // Cache for 30 minutes

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const yearParam = searchParams.get("year");
  const currentYear = new Date().getFullYear();
  const year = yearParam ? parseInt(yearParam, 10) : currentYear;

  try {
    let url = "https://github-contributions-api.deno.dev/Sumitkolgire23.json";
    if (year && year < currentYear) {
      url = `https://github-contributions-api.deno.dev/Sumitkolgire23.json?from=${year}-01-01&to=${year}-12-31`;
    }

    const res = await fetch(url, {
      signal: AbortSignal.timeout(6000),
      headers: {
        "User-Agent": "SumitKolgire-Portfolio/1.0",
      },
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch contributions: ${res.statusText}`);
    }

    const data = await res.json();
    if (!data.contributions || !Array.isArray(data.contributions)) {
      throw new Error("Invalid contributions data format");
    }

    // Compute total contributions in the specified range
    let total = 0;
    for (const week of data.contributions) {
      for (const day of week) {
        total += day.contributionCount || 0;
      }
    }

    return NextResponse.json({
      total,
      weeks: data.contributions,
      isFallback: false,
    });
  } catch (err) {
    console.warn(`[GitHub Contributions API Warning for year ${year}]`, err);
    // Return honest neutral grid instead of fabricating fake commits
    return NextResponse.json(getEmptyContributionsGrid(year, currentYear));
  }
}

/**
 * Generates an empty contribution grid aligned to Sundays for clean layout rendering.
 * Does NOT fabricate synthetic commits to ensure metric integrity.
 */
function getEmptyContributionsGrid(year: number, currentYear: number) {
  const weeks = [];
  let startDate: Date;

  if (year >= currentYear) {
    const today = new Date();
    startDate = new Date(today);
    startDate.setDate(today.getDate() - 364 - today.getDay());
  } else {
    startDate = new Date(year, 0, 1);
    startDate.setDate(1 - startDate.getDay());
  }

  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(startDate.getDate() + w * 7 + d);
      const dateStr = currentDate.toISOString().split("T")[0];

      days.push({
        color: "rgba(255, 255, 255, 0.04)",
        contributionCount: 0,
        contributionLevel: "NONE",
        date: dateStr,
      });
    }
    weeks.push(days);
  }

  return { total: 0, weeks, isFallback: true };
}
