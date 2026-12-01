"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "@/i18n/navigation";
import { roleHome, type AppRole } from "@/lib/roles";

export type AuthState =
  | { error?: "invalid" | "weak" | "generic"; notice?: "confirm_email" }
  | undefined;

const locale = z.enum(["ar", "fr"]);

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
  locale,
});

const signupSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
  fullName: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .regex(/^(\+216)?\s?\d{2}\s?\d{3}\s?\d{3}$/)
    .optional()
    .or(z.literal("")),
  locale,
});

/** Only allow same-site relative paths as post-login targets. */
function safeNext(next: FormDataEntryValue | null): string | null {
  if (typeof next !== "string") return null;
  return next.startsWith("/") && !next.startsWith("//") ? next : null;
}

function normalizePhone(raw?: string): string | undefined {
  if (!raw) return undefined;
  const compact = raw.replace(/\s/g, "");
  return compact.startsWith("+216") ? compact : `+216${compact}`;
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error || !data.user) return { error: "invalid" };

  const { data: rows } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id);
  const roles = (rows ?? []).map((r: { role: string }) => r.role as AppRole);

  redirect({
    href: safeNext(formData.get("next")) ?? roleHome(roles),
    locale: parsed.data.locale,
  });
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const weak = parsed.error.issues.some((i) => i.path[0] === "password");
    return { error: weak ? "weak" : "invalid" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
        phone: normalizePhone(parsed.data.phone),
        preferred_language: parsed.data.locale,
      },
    },
  });

  if (error) return { error: error.code === "weak_password" ? "weak" : "generic" };
  if (!data.session) return { notice: "confirm_email" };

  redirect({ href: "/", locale: parsed.data.locale });
}

export async function signOut(formData: FormData) {
  const parsed = locale.safeParse(formData.get("locale"));
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect({ href: "/", locale: parsed.success ? parsed.data : "fr" });
}
