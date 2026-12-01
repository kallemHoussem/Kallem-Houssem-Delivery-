"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { signIn, signUp, type AuthState } from "@/lib/auth-actions";

const input =
  "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200";

export default function AuthForm({
  mode,
  locale,
  next,
}: {
  mode: "login" | "signup";
  locale: string;
  next?: string;
}) {
  const t = useTranslations("Auth");
  const c = useTranslations("Common");
  const [state, action, pending] = useActionState<AuthState, FormData>(
    mode === "login" ? signIn : signUp,
    undefined,
  );

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h1 className="mb-6 text-2xl font-bold">
        {mode === "login" ? t("loginTitle") : t("signupTitle")}
      </h1>

      <form action={action} className="space-y-4">
        <input type="hidden" name="locale" value={locale} />
        {next && <input type="hidden" name="next" value={next} />}

        {mode === "signup" && (
          <>
            <label className="block text-sm font-medium">
              {c("fullName")}
              <input name="fullName" required minLength={2} autoComplete="name" className={`${input} mt-1`} />
            </label>
            <label className="block text-sm font-medium">
              {c("phone")}
              <input
                name="phone"
                type="tel"
                inputMode="tel"
                dir="ltr"
                placeholder={t("phoneHint")}
                autoComplete="tel"
                className={`${input} mt-1 text-start`}
              />
            </label>
          </>
        )}

        <label className="block text-sm font-medium">
          {c("email")}
          <input name="email" type="email" required dir="ltr" autoComplete="email" className={`${input} mt-1 text-start`} />
        </label>

        <label className="block text-sm font-medium">
          {c("password")}
          <input
            name="password"
            type="password"
            required
            minLength={mode === "signup" ? 8 : 1}
            dir="ltr"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className={`${input} mt-1 text-start`}
          />
          {mode === "signup" && <span className="mt-1 block text-xs text-stone-500">{t("passwordHint")}</span>}
        </label>

        {state?.error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {t(`errors.${state.error}`)}
          </p>
        )}
        {state?.notice && (
          <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
            {t("confirmEmail")}
          </p>
        )}

        <button
          disabled={pending}
          className="w-full rounded-xl bg-orange-600 px-4 py-3 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
        >
          {pending ? c("loading") : mode === "login" ? c("login") : c("signup")}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-stone-600">
        {mode === "login" ? t("noAccount") : t("haveAccount")}{" "}
        <Link href={mode === "login" ? "/signup" : "/login"} className="font-semibold text-orange-600">
          {mode === "login" ? c("signup") : c("login")}
        </Link>
      </p>
    </div>
  );
}
