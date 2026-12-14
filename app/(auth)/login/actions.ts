"use server";

import { createClient } from "@/utils/supabase/server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIP, hashEmail, hashIP } from "@/lib/hash";

export async function loginAction(
  prevState: { error: string } | undefined,
  formData: FormData
) {
  const email = formData.get("email");
  const password = formData.get("password");

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password ||
    email.length > 320 ||
    password.length > 500
  ) {
    return { error: "Email and password are required." };
  }

  // Rate limit: 5 attempts per 15 minutes per IP hash and per email hash (fail closed)
  try {
    const reqHeaders = await headers();
    const ipHash = hashIP(getClientIP(reqHeaders));
    const emailHash = hashEmail(email);

    const [ipLimit, emailLimit] = await Promise.all([
      checkRateLimit("login", `ip:${ipHash}`, { max: 5, windowSec: 900 }),
      checkRateLimit("login", `email:${emailHash}`, { max: 5, windowSec: 900 }),
    ]);

    if (!ipLimit.success || !emailLimit.success) {
      return { error: "Too many login attempts. Please wait 15 minutes." };
    }
  } catch (err) {
    console.error("[loginAction] Rate limit check failed:", err);
    return { error: "Unable to process login right now. Please try again later." };
  }

  const cookieStore = await cookies();
  const supabase = await createClient(cookieStore);

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) return { error: "Invalid email or password." };

  redirect("/lab");
}
