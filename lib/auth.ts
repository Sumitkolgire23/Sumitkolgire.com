import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { User, SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";

export type OwnerResult =
  | { ok: true; user: User; supabase: SupabaseClient }
  | { ok: false; status: 401 | 403 };

function ownerEmails(): string[] {
  return (process.env.OWNER_EMAIL ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Never throws. Fails closed when OWNER_EMAIL is unset. */
export async function checkOwner(): Promise<OwnerResult> {
  try {
    const supabase = await createClient(await cookies());
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user?.email) return { ok: false, status: 401 };

    const owners = ownerEmails();
    if (owners.length === 0) {
      console.error("[auth] OWNER_EMAIL is not set; denying all owner access");
      return { ok: false, status: 403 };
    }
    if (!owners.includes(user.email.toLowerCase())) {
      return { ok: false, status: 403 };
    }

    return { ok: true, user, supabase };
  } catch (err) {
    console.error("[auth] checkOwner failed", err);
    return { ok: false, status: 401 };
  }
}

/** For route handlers: returns a ready-made 401/403 response, or null if allowed. */
export function ownerDenied(r: OwnerResult): NextResponse | null {
  if (r.ok) return null;
  return NextResponse.json(
    { error: r.status === 401 ? "Unauthorized" : "Forbidden" },
    { status: r.status }
  );
}
